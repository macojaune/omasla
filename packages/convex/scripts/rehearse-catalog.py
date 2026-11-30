"""Repeat the legacy group catalogue import on a local Convex rehearsal instance."""

import argparse
import json
import math
import subprocess
import tempfile
import unicodedata
from pathlib import Path


def unique_index(rows, key):
    index = {}
    for row in rows:
        value = key(row)
        if not isinstance(value, str) or not value or value in index:
            raise ValueError(f"Empty or duplicate key: {value!r}")
        index[value] = row
    return index


def title_key(row):
    return unicodedata.normalize("NFC", row["title"]).strip().casefold()


def reconcile(source, target, previous):
    source_ids = unique_index(source, lambda r: r["_id"])
    unique_index(source, title_key)
    target_ids = unique_index(target, lambda r: r["_id"])
    targets = unique_index(target, title_key)
    mapped = unique_index(previous, lambda r: r["prodId"])
    unique_index(previous, lambda r: r["targetId"])
    if mapped.keys() - source_ids.keys():
        raise ValueError("The source is missing groups from the saved mapping")

    pending = []
    mapping = []
    for sid, row in sorted(source_ids.items()):
        title, created = row["title"], row["_creationTime"]
        if (set(row) != {"_id", "_creationTime", "isLive", "title"}
                or type(row["isLive"]) is not bool
                or type(created) not in (float, int) or not math.isfinite(created) or created <= 0):
            raise ValueError(f"Unexpected legacy group: {sid}")
        existing = targets.get(title_key(row))
        same_id = target_ids.get(sid)
        if same_id is not None and same_id is not existing:
            raise ValueError(f"Source ID belongs to another destination group: {sid}")
        if existing is None:
            if sid in mapped:
                raise ValueError(f"Mapped group disappeared: {sid}")
            pending.append({"title": title, "_creationTime": created, "isLive": False})
            continue
        if (existing["title"], existing["_creationTime"]) != (title, created):
            raise ValueError(f"Destination title or creation time conflicts: {sid}")
        pair = {"prodId": sid, "targetId": existing["_id"], "title": title, "creationTime": created}
        if sid in mapped and mapped[sid] != pair:
            raise ValueError(f"Saved mapping conflicts: {sid}")
        mapping.append(pair)
    return pending, mapping


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path, help="Archived public groups response (JSON)")
    parser.add_argument("mapping", type=Path, help="Persistent source/destination ID mapping")
    parser.add_argument("--apply", action="store_true", help="Import missing groups and save the mapping")
    args = parser.parse_args()
    response = json.loads(args.source.read_text())
    if response.get("status") != "success" or not isinstance(response.get("value"), list) or not response["value"]:
        raise ValueError("Expected a nonempty successful public groups response")
    source = response["value"]
    local = Path(".convex/local/default")
    config = json.loads((local / "config.json").read_text())
    if type(config["ports"]["cloud"]) is not int or not config["adminKey"]:
        raise ValueError("Invalid local Convex configuration")
    url = f'http://127.0.0.1:{config["ports"]["cloud"]}'

    with tempfile.TemporaryDirectory() as temp:
        scratch = Path(temp)
        environment = scratch / "target.env"
        environment.write_text(f'CONVEX_SELF_HOSTED_URL={url}\nCONVEX_SELF_HOSTED_ADMIN_KEY={config["adminKey"]}\n')

        def convex(*command):
            return subprocess.check_output(["convex", *command, "--env-file", str(environment)], text=True)

        def groups():
            return json.loads(convex("run", "--inline-query", 'await ctx.db.query("groups").collect()'))

        # An interrupted CLI import may still run on the backend. Keep this marker on error.
        marker = local / "catalog-rehearsal.lock"
        marker.touch(exist_ok=False)
        import_in_flight = False
        try:
            previous = json.loads(args.mapping.read_text()) if args.mapping.exists() else []
            before = groups()
            pending, mapping = reconcile(source, before, previous)
            print(f"{url}: {len(source)} source, {len(before)} destination, {len(pending)} to import", flush=True)
            if args.apply:
                if pending:
                    backup = Path(tempfile.mkdtemp(dir=args.mapping.parent, prefix="catalog-backup-")) / "before.zip"
                    convex("export", "--path", str(backup))
                    print(f"Rollback snapshot: {backup}", flush=True)
                    inputs = scratch / "groups.jsonl"
                    inputs.write_text("".join(json.dumps(row) + "\n" for row in pending))
                    import_in_flight = True
                    convex("import", "--append", "--yes", "--table", "groups", str(inputs))
                    import_in_flight = False
                    after = groups()
                    remaining, mapping = reconcile(source, after, mapping)
                    original = {r["_id"]: r for r in before}
                    preserved = {r["_id"]: r for r in after if r["_id"] in original}
                    if remaining or original != preserved or len(after) != len(before) + len(pending):
                        raise ValueError("Imported catalogue did not match the plan")
                with tempfile.NamedTemporaryFile(mode="w", dir=args.mapping.parent, delete=False) as out:
                    json.dump(mapping, out, indent=2, ensure_ascii=False)
                    out.write("\n")
                Path(out.name).replace(args.mapping)
        finally:
            if not import_in_flight:
                marker.unlink()


if __name__ == "__main__":
    main()
