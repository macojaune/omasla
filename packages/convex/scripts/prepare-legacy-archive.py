#!/usr/bin/env python3
"""Prepare two additive Convex JSONL imports from jointly inventoried historical sources."""

import argparse
import hashlib
import json
import os
import re
import shutil
import sys
import tempfile
from contextlib import ExitStack
from pathlib import Path
from zipfile import BadZipFile, ZipFile

BATCHES = "legacyArchiveBatches"
SOURCES = "legacyArchiveSources"
MAX_ROWS = 128
# Leave headroom below the Convex document limit, including field and array overhead.
MAX_BYTES = 512 * 1024
TABLE_NAME = re.compile(r"[A-Za-z][A-Za-z0-9_]*\Z")
SOURCE_KEY = re.compile(r"[A-Za-z0-9][A-Za-z0-9_-]{0,79}\Z")


class ArchiveError(ValueError):
    pass


def encode(value):
    return json.dumps(value, ensure_ascii=False, allow_nan=False, separators=(",", ":")).encode("utf-8")


def fingerprint(doc):
    canonical = json.dumps(doc, ensure_ascii=False, allow_nan=False, sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(canonical.encode("utf-8")).digest()


def decode_row(line, location):
    try:
        raw = line.decode("utf-8")
        row = json.loads(raw)
        if not isinstance(row, dict):
            raise ValueError()
    except (ValueError, UnicodeError):
        raise ArchiveError(f"Invalid JSON document at {location}") from None
    return raw, row


class Source:
    def __init__(self, key, path, stack):
        if not SOURCE_KEY.fullmatch(key):
            raise ArchiveError("Invalid source key")
        self.key = key
        self.path = path
        self.files = {}
        if path.is_dir():
            self.format = "jsonl_directory"
            self.zip = None
            for file in sorted(path.glob("*.jsonl")):
                self.add_file(file.stem, file)
        else:
            self.format = "convex_snapshot"
            self.zip = stack.enter_context(ZipFile(path))
            for entry in self.zip.infolist():
                if entry.filename.endswith("/documents.jsonl"):
                    table = entry.filename.removesuffix("/documents.jsonl")
                    self.add_file(table, entry)
        if not self.files:
            raise ArchiveError(f"No business tables in {key}")

    def add_file(self, table, file):
        if table.startswith("_"):
            return
        if not TABLE_NAME.fullmatch(table) or table in self.files:
            raise ArchiveError(f"Invalid or duplicate business table in {self.key}")
        self.files[table] = file

    def open(self, table):
        file = self.files[table]
        return self.zip.open(file) if self.zip else file.open("rb")


def collect_references(sources):
    by_source = {}
    union = {"groups": set(), "users": set()}
    digests = {}
    for source in sources:
        local = {"groups": set(), "users": set()}
        for table, ids in local.items():
            if table not in source.files:
                continue
            sha = hashlib.sha256()
            with source.open(table) as stream:
                for n, line in enumerate(stream, 1):
                    location = f"{source.key}/{table} row {n}"
                    _, row = decode_row(line, location)
                    if not isinstance(row.get("_id"), str):
                        raise ArchiveError(f"Missing document id at {location}")
                    ids.add(row["_id"])
                    sha.update(line)
            digests[source.key, table] = sha.hexdigest()
            union[table].update(ids)
        by_source[source.key] = local
    return by_source, union, digests


def row_flags(table, row, local, union, location):
    flags = []
    references = []
    if table in ("positions", "users"):
        references.append(("group", "groups"))
    if table == "positions":
        references.append(("owner", "users"))
    for field, target in references:
        ref = row.get(field)
        if ref is None:
            continue
        if not isinstance(ref, str):
            raise ArchiveError(f"Invalid {field} reference at {location}")
        if ref not in local[target]:
            flags.append(f"{field}_not_in_source")
        if ref not in union[target]:
            flags.append(f"{field}_not_in_archives")
    if table == "positions" and row.get("observedAt") is None:
        flags.append("observation_time_unknown")
    return flags


def read_destination(snapshot, table, source_keys):
    path = table + "/documents.jsonl"
    present = {}
    names = snapshot.namelist()
    if names.count(path) > 1:
        raise ArchiveError(f"Duplicate table file in destination: {table}")
    if path not in names:
        return present
    with snapshot.open(path) as stream:
        for n, line in enumerate(stream, 1):
            _, doc = decode_row(line, f"destination/{table} row {n}")
            source = doc.get("sourceKey")
            if not isinstance(source, str):
                raise ArchiveError(f"Invalid source key in destination/{table}")
            if source not in source_keys:
                continue
            if table == BATCHES:
                name, index = doc.get("tableName"), doc.get("batchIndex")
                if not isinstance(name, str) or type(index) not in (int, float) or index < 0 or int(index) != index:
                    raise ArchiveError(f"Invalid batch key in destination/{table}")
                # Convex exports number fields with integral values as floats on some versions.
                key = source, name, int(index)
                doc["batchIndex"] = int(index)
            else:
                key = source
                for entry in doc.get("files", []):
                    for field in ("rowCount", "batchCount"):
                        count = entry.get(field)
                        if type(count) not in (int, float) or count < 0 or int(count) != count:
                            raise ArchiveError("Invalid count in destination manifest")
                        entry[field] = int(count)
            if key in present:
                raise ArchiveError(f"Duplicate archive key in destination/{table}")
            doc.pop("_id", None)
            doc.pop("_creationTime", None)
            present[key] = fingerprint(doc)
    return present


def prepare_table(source, table, local, union, existing, finalized, out):
    file_sha = hashlib.sha256()
    batch_sha = hashlib.sha256()
    rows = []
    index = count = size = 0

    def flush():
        nonlocal index, size, batch_sha
        batch = dict(sourceKey=source.key, tableName=table, batchIndex=index, rows=rows, sha256=batch_sha.hexdigest())
        key = source.key, table, index
        stored = existing.pop(key, None)
        if stored is None:
            if finalized:
                raise ArchiveError(f"Missing finalized batch at {source.key}/{table}/{index}")
            data = encode(batch)
            if len(data) > MAX_BYTES:
                raise ArchiveError(f"Oversized batch at {source.key}/{table}/{index}")
            out.write(data + b"\n")
        elif stored != fingerprint(batch):
            raise ArchiveError(f"Archive batch conflict at {source.key}/{table}/{index}")
        rows.clear()
        size = 0
        batch_sha = hashlib.sha256()
        index += 1

    with source.open(table) as stream:
        for count, line in enumerate(stream, 1):
            location = f"{source.key}/{table} row {count}"
            raw, row = decode_row(line, location)
            entry = dict(raw=raw, flags=row_flags(table, row, local, union, location))
            entry_size = len(encode(entry)) + 1
            # Worst-case envelope (including source key, table name, index and SHA) is reserved separately.
            envelope = 256 + len(source.key) + len(table)
            if entry_size + envelope > MAX_BYTES:
                raise ArchiveError(f"Single row exceeds the batch limit at {location}")
            if rows and (len(rows) >= MAX_ROWS or size + entry_size + envelope > MAX_BYTES):
                flush()
            rows.append(entry)
            size += entry_size
            batch_sha.update(line)
            file_sha.update(line)
        if rows:
            flush()
    return dict(tableName=table, rowCount=count, batchCount=index, sha256=file_sha.hexdigest())


def private_output(directory, name):
    path = directory / (name + ".jsonl")
    fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    return os.fdopen(fd, "wb")


def prepare(snapshot_path, output, inputs):
    if output.exists():
        raise ArchiveError("Output path already exists; provide a new directory")
    keys = sorted(key for key, _ in inputs)
    if len(keys) != 2 or len(set(keys)) != 2:
        raise ArchiveError("Provide the two historical sources together, with distinct keys")
    if len({path.resolve() for _, path in inputs}) != 2:
        raise ArchiveError("Provide two different historical source paths")
    stage = Path(tempfile.mkdtemp(dir=output.parent, prefix=".legacy-archive-"))
    counts = {}
    try:
        with ExitStack() as stack:
            sources = sorted((Source(key, path, stack) for key, path in inputs), key=lambda src: src.key)
            snapshot = stack.enter_context(ZipFile(snapshot_path))
            batches = read_destination(snapshot, BATCHES, keys)
            manifests = read_destination(snapshot, SOURCES, keys)
            local, union, digests = collect_references(sources)
            batch_out = stack.enter_context(private_output(stage, BATCHES))
            source_out = stack.enter_context(private_output(stage, SOURCES))
            for source in sources:
                files = []
                for table in sorted(source.files):
                    file = prepare_table(source, table, local[source.key], union, batches, source.key in manifests, batch_out)
                    expected_sha = digests.get((source.key, table))
                    if expected_sha is not None and file["sha256"] != expected_sha:
                        raise ArchiveError(f"Source changed during preparation at {source.key}/{table}")
                    files.append(file)
                manifest = dict(sourceKey=source.key, format=source.format, coverage="unknown", referenceSources=keys, files=files)
                if source.key in manifests:
                    if fingerprint(manifest) != manifests[source.key]:
                        raise ArchiveError(f"Archive manifest conflict at {source.key}")
                else:
                    source_out.write(encode(manifest) + b"\n")
                counts[source.key] = {file["tableName"]: file["rowCount"] for file in files}
            if batches:
                raise ArchiveError("Destination contains unexpected batches for a requested source")
        if output.exists():
            raise ArchiveError("Output path already exists")
        stage.rename(output)
    finally:
        if stage.exists():
            shutil.rmtree(stage)
    return counts


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("destination_snapshot", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--source", action="append", nargs=2, required=True, metavar=("KEY", "ZIP_OR_DIR"))
    args = parser.parse_args()
    try:
        counts = prepare(args.destination_snapshot, args.output, [(key, Path(path)) for key, path in args.source])
    except (ArchiveError, BadZipFile, OSError) as error:
        sys.exit(str(error))
    print(json.dumps(counts, sort_keys=True))


if __name__ == "__main__":
    main()
