#!/usr/bin/env python3
"""Analyse a private Convex archive export. Optionally compare every byte with its sources."""

import argparse
import hashlib
import json
import math
import os
import sys
import tempfile
import zipfile
from collections import Counter, defaultdict
from contextlib import contextmanager
from datetime import datetime, timezone
from itertools import zip_longest
from pathlib import Path


class VerificationError(ValueError):
    pass


def require(ok, message):
    if not ok:
        raise VerificationError(message)


def natural(value, label):
    require(
        type(value) in (int, float)
        and math.isfinite(value)
        and value == int(value)
        and value >= 0,
        "Invalid " + label,
    )
    return int(value)


def sha(data):
    return hashlib.sha256(data).hexdigest()


def version(doc):
    return sha(json.dumps(doc, sort_keys=True, separators=(",", ":")).encode())


@contextmanager
def archive(path):
    # Convex exports in database creation order. Index lots on disk instead of assuming
    # this order or keeping several hundred thousand sensitive documents in memory.
    with zipfile.ZipFile(path) as z, tempfile.TemporaryFile() as spool:
        files = {}
        sources = {}
        offsets = defaultdict(dict)
        for raw in z.open("legacyArchiveSources/documents.jsonl"):
            manifest = json.loads(raw)
            key = manifest["sourceKey"]
            require(
                manifest["format"] in ("jsonl_directory", "convex_snapshot"),
                "Invalid manifest format",
            )
            require(key not in sources, "Duplicate source manifest")
            sources[key] = manifest
            for f in manifest["files"]:
                name = (key, f["tableName"])
                require(name not in files, "Duplicate table in a source manifest")
                files[name] = {
                    **f,
                    "batchCount": natural(f["batchCount"], "batch count"),
                    "rowCount": natural(f["rowCount"], "row count"),
                }
        require(sources, "No archived sources")
        for m in sources.values():
            require(m["coverage"] == "unknown", "Unexpected historical coverage claim")
            require(m["referenceSources"] == sorted(sources), "Wrong reference cohort")
        for raw in z.open("legacyArchiveBatches/documents.jsonl"):
            batch = json.loads(raw)
            name = (batch["sourceKey"], batch["tableName"])
            index = natural(batch["batchIndex"], "batch index")
            require(name in files, "Batch without table manifest")
            require(index not in offsets[name], "Invalid or duplicate batch index")
            offsets[name][index] = spool.tell()
            spool.write(raw if raw.endswith(b"\n") else raw + b"\n")

        def rows(key, table):
            name = (key, table)
            meta = files[name]
            require(
                sorted(offsets[name]) == list(range(meta["batchCount"])),
                "Missing or extra batch",
            )
            total = 0
            digest = hashlib.sha256()
            for i in range(meta["batchCount"]):
                spool.seek(offsets[name][i])
                batch = json.loads(spool.readline())
                batch_digest = hashlib.sha256()
                for row in batch["rows"]:
                    line = row["raw"].encode("utf-8")
                    flags = row["flags"]
                    require(
                        isinstance(flags, list) and len(flags) == len(set(flags)),
                        "Invalid archive flags",
                    )
                    digest.update(line)
                    batch_digest.update(line)
                    total += 1
                    yield line, set(flags)
                require(
                    batch_digest.hexdigest() == batch["sha256"],
                    "Invalid batch checksum",
                )
            require(
                total == meta["rowCount"] and digest.hexdigest() == meta["sha256"],
                "Invalid source file count or checksum",
            )

        yield (
            {k: sorted(t for s, t in files if s == k) for k in sources},
            rows,
            {k: m["format"] for k, m in sources.items()},
        )


def sources(inputs):
    paths = {key: Path(path) for key, path in inputs}
    require(len(paths) == len(inputs), "Duplicate source key")
    tables = {}
    for key, path in paths.items():
        if path.is_dir():
            tables[key] = sorted(
                f.stem for f in path.glob("*.jsonl") if not f.stem.startswith("_")
            )
        else:
            with zipfile.ZipFile(path) as z:
                tables[key] = sorted(
                    n.split("/")[0]
                    for n in z.namelist()
                    if n.count("/") == 1
                    and n.endswith("/documents.jsonl")
                    and not n.startswith("_")
                )

    def rows(key, table):
        path = paths[key]
        if path.is_dir():
            with (path / (table + ".jsonl")).open("rb") as src:
                for line in src:
                    yield line, None
        else:
            with zipfile.ZipFile(path) as z, z.open(table + "/documents.jsonl") as src:
                for line in src:
                    yield line, None

    return tables, rows


def utc(ms):
    return datetime.fromtimestamp(int(ms) // 1000, timezone.utc)


def increment(counts, key, order):
    # The original statistics use a stable descending count sort after the
    # ascending Convex creation-time scan. Preserve the first occurrence on ties.
    n, first = counts.get(key, (0, order))
    counts[key] = n + 1, min(first, order)


class Stats:
    def __init__(self):
        self.groups = defaultdict(dict)
        self.owners = set()
        self.positions = 0
        self.app = 0
        self.by_group = {}
        self.by_cell = {}
        self.hours = [0] * 24
        self.days = Counter()

    def group(self, doc):
        self.groups[doc["_id"]][version(doc)] = doc

    def position(self, doc):
        self.positions += 1
        self.app += bool(doc["fromApp"])
        if doc.get("owner") is not None:
            self.owners.add(doc["owner"])
        date = utc(doc["_creationTime"])
        self.hours[date.hour] += 1
        self.days[date.date().isoformat()] += 1
        order = (doc["_creationTime"], doc["_id"])
        increment(self.by_group, doc["group"], order)

        # JS Math.round(x) resolves half-cells toward positive infinity.
        def grid(value):
            scaled = value / 0.001
            lower = math.floor(scaled)
            return (lower + (scaled - lower >= 0.5)) * 0.001

        increment(self.by_cell, (grid(doc["latitude"]), grid(doc["longitude"])), order)

    def aggregates(self):
        def top(counts, n):
            return sorted(counts, key=lambda k: (-counts[k][0], counts[k][1]))[:n]

        def daily(counts):
            return [{"date": day, "count": counts[day]} for day in sorted(counts)]

        creations = Counter()
        for variants in self.groups.values():
            dates = {
                utc(d["_creationTime"]).date().isoformat() for d in variants.values()
            }
            require(
                len(dates) == 1,
                "A group has conflicting creation dates across snapshots",
            )
            creations[dates.pop()] += 1
        top_groups = []
        for gid in top(self.by_group, 10):
            # Preserve all observed titles. An orphan remains unlabelled (historically
            # shown as "Unknown"); a renamed group has no invented canonical title.
            titles = sorted({d["title"] for d in self.groups.get(gid, {}).values()})
            group = {
                "id": gid,
                "count": self.by_group[gid][0],
                "title": titles[0]
                if len(titles) == 1
                else "Unknown"
                if not titles
                else None,
            }
            if len(titles) > 1:
                group["historicalTitles"] = titles
            top_groups.append(group)
        return {
            "getStats": {
                "totalGroups": len(self.groups),
                "totalPositions": self.positions,
                "appPositions": self.app,
                "webPositions": self.positions - self.app,
                "uniqueTrackers": len(self.owners),
            },
            "getTopGroups": top_groups,
            "getHotspots": [
                {"lat": k[0], "lng": k[1], "count": self.by_cell[k][0]}
                for k in top(self.by_cell, 20)
            ],
            "getActivityByHour": [
                {"hour": h, "count": n} for h, n in enumerate(self.hours)
            ],
            "getActivityByDay": daily(self.days),
            "getGroupCreationsByDay": daily(creations),
        }


def analyse(tables, rows):
    keys = sorted(tables)
    groups = {k: set() for k in keys}
    users = {k: set() for k in keys}
    stats = {k: Stats() for k in keys}
    union = Stats()
    for k in keys:
        for t, index in [("groups", groups[k]), ("users", users[k])]:
            if t not in tables[k]:
                continue
            for raw, _ in rows(k, t):
                doc = json.loads(raw)
                require(doc["_id"] not in index, "Duplicate source account or group ID")
                index.add(doc["_id"])
                if t == "groups":
                    stats[k].group(doc)
                    union.group(doc)
    all_groups = set.union(*groups.values())
    all_users = set.union(*users.values())
    positions = {}
    group_version_counts = Counter()
    for st in stats.values():
        for gid, versions in st.groups.items():
            for digest in versions:
                group_version_counts[gid, digest] += 1
    summary = {}
    for k in keys:
        counts = Counter()
        totals = Counter()
        distinct = defaultdict(set)
        flags_count = Counter()
        source_position_ids = set()
        for table in tables[k]:
            counts[table] = 0
            for line_number, (raw, stored) in enumerate(rows(k, table), 1):
                doc = json.loads(raw)
                counts[table] += 1
                flags = set()
                if table == "positions" and doc.get("observedAt") is None:
                    flags.add("observation_time_unknown")
                for field, local, cohort in [
                    ("group", groups[k], all_groups),
                    ("owner", users[k], all_users),
                ]:
                    if field == "group" and table not in ("positions", "users"):
                        continue
                    if field == "owner" and table != "positions":
                        continue
                    ref = doc.get(field)
                    if ref is None:
                        continue
                    for kind, matched in [
                        ("referenced", True),
                        ("not_in_source", ref not in local),
                        ("not_in_archives", ref not in cohort),
                    ]:
                        metric = f"{table}.{field}.{kind}"
                        totals[metric] += int(matched)
                        ids = distinct[metric]
                        if matched:
                            ids.add(ref)
                            if kind != "referenced":
                                flags.add(f"{field}_{kind}")
                if stored is not None:
                    require(
                        stored == flags,
                        f"Incorrect flags in {k}/{table} at line {line_number}",
                    )
                flags_count.update(flags)
                if table == "positions":
                    stats[k].position(doc)
                    pid = doc["_id"]
                    require(
                        pid not in source_position_ids,
                        "Duplicate position within a source",
                    )
                    source_position_ids.add(pid)
                    fingerprint = version(doc)
                    if pid in positions:
                        old_source, old_version = positions[pid]
                        require(
                            old_source != k and old_version == fingerprint,
                            "Duplicate position within a source or conflicting position across archives",
                        )
                    else:
                        positions[pid] = k, fingerprint
                        union.position(doc)
        summary[k] = {
            "rows": dict(counts),
            "references": {
                m: {"rows": n, "distinctIds": len(distinct[m])}
                for m, n in sorted(totals.items())
            },
            "flags": dict(sorted(flags_count.items())),
        }
    summary["groupReconciliation"] = {
        "distinctIds": len(all_groups),
        "distinctVersions": len(group_version_counts),
        "repeatedVersionRows": sum(n - 1 for n in group_version_counts.values()),
        "idsInMultipleSources": sum(
            sum(gid in groups[k] for k in keys) > 1 for gid in all_groups
        ),
        "idsWithSeveralVersions": sum(len(v) > 1 for v in union.groups.values()),
    }
    return summary, {
        "sources": {k: st.aggregates() for k, st in stats.items()},
        "union": union.aggregates(),
    }


def run():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("export", type=Path)
    p.add_argument("--source", action="append", nargs=2, metavar=("KEY", "ZIP_OR_DIR"))
    p.add_argument(
        "--private-stats",
        type=Path,
        help="New private file for aggregate series including IDs and geographic cells",
    )
    args = p.parse_args()
    with archive(args.export) as (tables, archived_rows, formats):
        summary, stats = analyse(tables, archived_rows)
        if args.source:
            source_tables, source_rows = sources(args.source)
            require(
                source_tables == tables, "Archive and source table inventories differ"
            )
            for key, path in args.source:
                expected_format = (
                    "jsonl_directory" if Path(path).is_dir() else "convex_snapshot"
                )
                require(
                    formats[key] == expected_format, "Archive and source formats differ"
                )
            for k, names in tables.items():
                for table in names:
                    originals = (raw for raw, _ in source_rows(k, table))
                    actual = (raw for raw, _ in archived_rows(k, table))
                    for n, (left, right) in enumerate(
                        zip_longest(originals, actual), 1
                    ):
                        require(
                            left == right,
                            f"Original bytes differ in {k}/{table} at line {n}",
                        )
            expected_summary, expected = analyse(source_tables, source_rows)
            require(
                summary == expected_summary and stats == expected,
                "Source and archive reconciliation or aggregate mismatch",
            )
    public = {
        "archive": summary,
        "sourceBytesAndFieldsVerified": bool(args.source),
        "aggregatesComputed": list(stats["union"]),
        "aggregatesVerifiedAgainstSources": bool(args.source),
        "totals": {
            "sources": {k: v["getStats"] for k, v in stats["sources"].items()},
            "union": stats["union"]["getStats"],
        },
    }
    if args.private_stats:
        with os.fdopen(
            os.open(args.private_stats, os.O_WRONLY | os.O_EXCL | os.O_CREAT, 0o600),
            "w",
        ) as out:
            json.dump(stats, out, ensure_ascii=False, indent=2)
            out.write("\n")
    print(json.dumps(public, ensure_ascii=False, indent=2, sort_keys=True))


if __name__ == "__main__":
    try:
        run()
    except (KeyError, TypeError, OSError, ValueError, zipfile.BadZipFile) as e:
        # Never echo archived document values, raw exception payloads or paths containing IDs.
        if isinstance(e, VerificationError):
            sys.exit(str(e))
        sys.exit(f"Invalid or unreadable archive/source ({type(e).__name__})")
