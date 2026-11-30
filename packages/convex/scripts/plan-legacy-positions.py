"""Prepare a private JSONL delta for a legacy-position rehearsal from a local snapshot."""

import argparse
import json
import math
import os
from pathlib import Path
from zipfile import ZipFile


def documents(snapshot, table):
    name = f"{table}/documents.jsonl"
    if name not in snapshot.namelist():
        return {}
    with snapshot.open(name) as rows:
        return {row["_id"]: row for row in map(json.loads, rows)}


def finite(value):
    return type(value) in (float, int) and math.isfinite(value)


def plan(source, snapshot, mapping):
    groups = documents(snapshot, "groups")
    positions = documents(snapshot, "positions")
    users = documents(snapshot, "users")
    group_ids = {}
    target_ids = set()
    for pair in mapping:
        source_id, target_id = pair["prodId"], pair["targetId"]
        target = groups.get(target_id)
        if (source_id in group_ids or target_id in target_ids or target is None
                or target["title"] != pair["title"]
                or target["_creationTime"] != pair["creationTime"]):
            raise ValueError("Group mapping conflicts with the destination snapshot")
        group_ids[source_id] = target_id
        target_ids.add(target_id)

    seen, missing_owners, pending = set(), set(), []
    required = {"_id", "_creationTime", "group", "latitude", "longitude", "fromApp"}
    for i, line in enumerate(source, 1):
        row = json.loads(line)
        if (set(row) not in (required, required | {"owner"})
                or type(row["fromApp"]) is not bool
                or not finite(row["_creationTime"]) or row["_creationTime"] <= 0
                or not finite(row["latitude"]) or abs(row["latitude"]) > 90
                or not finite(row["longitude"]) or abs(row["longitude"]) > 180
                or not isinstance(row["_id"], str) or not row["_id"]
                or ("owner" in row and (not isinstance(row["owner"], str) or not row["owner"]))
                or row["group"] not in group_ids or row["_id"] in seen):
            raise ValueError(f"Invalid, duplicated or unmapped source row at line {i}")
        seen.add(row["_id"])
        if "owner" in row and row["owner"] not in users:
            missing_owners.add(row["owner"])
        target = dict(row, group=group_ids[row["group"]])
        existing = positions.get(row["_id"])
        if existing is None:
            pending.append(target)
        elif existing != target:
            raise ValueError(f"Destination position conflicts with source line {i}")

    return pending, {"source": len(seen), "existing": len(seen) - len(pending),
                     "toImport": len(pending), "unresolvedOwners": len(missing_owners)}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path, help="Original positions JSONL")
    parser.add_argument("snapshot", type=Path, help="Fresh Convex destination export ZIP")
    parser.add_argument("group_mapping", type=Path, help="Source-to-destination group mapping")
    parser.add_argument("--output", type=Path, help="Create a new private JSONL of missing positions")
    args = parser.parse_args()
    with args.source.open() as source, ZipFile(args.snapshot) as snapshot:
        rows, report = plan(source, snapshot, json.loads(args.group_mapping.read_text()))
    if args.output:
        fd = os.open(args.output, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
        try:
            with os.fdopen(fd, "w") as out:
                for row in rows:
                    out.write(json.dumps(row, allow_nan=False) + "\n")
        except BaseException:
            args.output.unlink()
            raise
    print(json.dumps(report))


if __name__ == "__main__":
    main()
