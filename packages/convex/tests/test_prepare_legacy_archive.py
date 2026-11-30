import copy
import hashlib
import importlib.util
import json
import stat
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from zipfile import ZipFile

SCRIPT = Path(__file__).resolve().parents[1] / "scripts" / "prepare-legacy-archive.py"
spec = importlib.util.spec_from_file_location("archive", SCRIPT)
archive = importlib.util.module_from_spec(spec)
spec.loader.exec_module(archive)


def lines(rows):
    return b"".join(json.dumps(row).encode() + b"\n" for row in rows)


def snapshot(path, tables):
    with ZipFile(path, "w") as target:
        for table, contents in tables.items():
            target.writestr(f"{table}/documents.jsonl", contents)
        target.writestr("README.md", "Test snapshot")


def docs(path, name):
    return [json.loads(line) for line in (path / f"{name}.jsonl").read_bytes().splitlines()]


class LegacyArchiveTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.base = Path(tmp.name)
        self.old = self.base / "old.zip"
        self.recent = self.base / "recent"
        self.recent.mkdir()
        self.dest = self.base / "dest.zip"
        snapshot(self.dest, {"_tables": b""})
        self.old_tables = {
            "_tables": b'{"_id":"system-metadata"}\n',
            "extra": b' { "unexpected" : "Archive aussi" } \r\n{"future":true}',
            "empty": b"",
            "groups": b'{"_id":"shared","title":"D\xc3\xa9part"}\r\n',
            "users": lines([{"_id": "archived", "group": "unresolved", "pushToken": "synthetic-push", "isActive": False}]),
            "positions": lines([{"_id": "duplicate-id", "group": "recent-group", "observedAt": 0}]),
        }
        snapshot(self.old, self.old_tables)
        (self.recent / "groups.jsonl").write_bytes(lines([{"_id": "shared"}, {"_id": "recent-group"}]))
        self.positions = [
            {"_id": "duplicate-id", "group": "shared", "owner": "archived", "observedAt": None},
            {"_id": "other", "group": "unresolved", "owner": "nowhere"},
            {"_id": "owner-optional", "_creationTime": 30},
        ]
        (self.recent / "positions.jsonl").write_bytes(lines(self.positions))
        self.inputs = [("old", self.old), ("recent", self.recent)]

    def prepare(self, name):
        out = self.base / name
        archive.prepare(self.dest, out, self.inputs)
        return out

    def destination_from(self, batches, manifests):
        # A real Convex export adds system metadata and can serialize integral numbers as floats.
        def exported(row, i):
            return dict(row, _id=f"dest-{i}", _creationTime=5.0)
        snapshot(self.dest, {
            archive.BATCHES: lines([exported(row, i) for i, row in enumerate(batches)]),
            archive.SOURCES: lines([exported(row, i) for i, row in enumerate(manifests)]),
        })

    def test_cli_preserves_bytes_manifest_and_scoped_flags(self):
        out = self.base / "cli"
        result = subprocess.run([sys.executable, SCRIPT, self.dest, out,
                                 "--source", "recent", self.recent, "--source", "old", self.old],
                                check=True, capture_output=True)
        self.assertEqual(json.loads(result.stdout)["old"], {"empty": 0, "extra": 2, "groups": 1, "users": 1, "positions": 1})
        self.assertNotIn(b"synthetic-push", result.stdout + result.stderr)
        for file in out.iterdir():
            self.assertEqual(stat.S_IMODE(file.stat().st_mode), 0o600)
        self.assertEqual(stat.S_IMODE(out.stat().st_mode), 0o700)
        batches = docs(out, archive.BATCHES)
        catalogs = docs(out, archive.SOURCES)
        self.assertEqual([doc["sourceKey"] for doc in catalogs], ["old", "recent"])
        for catalog in catalogs:
            self.assertEqual(catalog["referenceSources"], ["old", "recent"])
            self.assertEqual(catalog["coverage"], "unknown")
            key = catalog["sourceKey"]
            self.assertEqual(catalog["format"], "convex_snapshot" if key == "old" else "jsonl_directory")
            for file in catalog["files"]:
                table = file["tableName"]
                self.assertNotEqual(table, "_tables")
                original = self.old_tables[table] if key == "old" else (self.recent / (table + ".jsonl")).read_bytes()
                parts = [b for b in batches if b["sourceKey"] == key and b["tableName"] == table]
                data = b""
                for i, batch in enumerate(parts):
                    self.assertEqual(batch["batchIndex"], i)
                    raw = b"".join(row["raw"].encode() for row in batch["rows"])
                    self.assertEqual(batch["sha256"], hashlib.sha256(raw).hexdigest())
                    data += raw
                self.assertEqual(data, original)
                self.assertEqual(file["sha256"], hashlib.sha256(original).hexdigest())
                self.assertEqual(file["batchCount"], len(parts))
                self.assertEqual(file["rowCount"], len(original.splitlines()))

        flags = {(b["sourceKey"], b["tableName"]): [r["flags"] for r in b["rows"]] for b in batches}
        self.assertEqual(flags["old", "positions"], [["group_not_in_source"]])
        self.assertEqual(flags["old", "users"], [["group_not_in_source", "group_not_in_archives"]])
        self.assertEqual(flags["old", "extra"], [[], []])
        self.assertEqual(flags["recent", "positions"], [
            ["owner_not_in_source", "observation_time_unknown"],
            ["group_not_in_source", "group_not_in_archives", "owner_not_in_source", "owner_not_in_archives", "observation_time_unknown"],
            ["observation_time_unknown"],
        ])
        repeated = [r for b in batches if b["tableName"] == "positions" for r in b["rows"]
                    if json.loads(r["raw"])["_id"] == "duplicate-id"]
        self.assertEqual(len(repeated), 2)

    def test_batch_bounds_and_determinism(self):
        rows = [{"n": i} for i in range(archive.MAX_ROWS + 1)] + [{"payload": "a" * 300000}] * 2
        (self.recent / "more.jsonl").write_bytes(lines(rows))
        out = self.prepare("one")
        self.inputs.reverse()
        again = self.prepare("two")
        self.assertEqual((out / (archive.BATCHES + ".jsonl")).read_bytes(), (again / (archive.BATCHES + ".jsonl")).read_bytes())
        batches = [b for b in docs(out, archive.BATCHES) if b["tableName"] == "more"]
        self.assertEqual([len(b["rows"]) for b in batches], [archive.MAX_ROWS, 2, 1])
        self.assertTrue(all(len(archive.encode(b)) <= archive.MAX_BYTES for b in batches))

    def test_partial_resume_then_empty_delta(self):
        out = self.prepare("initial")
        batches = docs(out, archive.BATCHES)
        manifests = docs(out, archive.SOURCES)
        for b in batches:
            b["batchIndex"] = float(b["batchIndex"])
        for m in manifests:
            for file in m["files"]:
                file["rowCount"] = float(file["rowCount"])
                file["batchCount"] = float(file["batchCount"])
        self.destination_from(batches[1:], [])
        resume = self.prepare("resume")
        self.assertEqual(docs(resume, archive.BATCHES), batches[:1])
        self.assertEqual(docs(resume, archive.SOURCES), manifests)
        self.destination_from(batches, manifests[:1])
        pending = self.prepare("manifest-pending")
        self.assertEqual(docs(pending, archive.BATCHES), [])
        self.assertEqual(docs(pending, archive.SOURCES), manifests[1:])
        self.destination_from(batches + [dict(batches[0], sourceKey="outside")], manifests)
        again = self.prepare("done")
        self.assertTrue(all(file.read_bytes() == b"" for file in again.iterdir()))

    def test_conflicts_leave_no_delta(self):
        out = self.prepare("initial")
        batches = docs(out, archive.BATCHES)
        manifests = docs(out, archive.SOURCES)
        altered_flags = copy.deepcopy(batches)
        altered_flags[0]["rows"][0]["flags"].append("owner_not_in_source")
        altered_rows = copy.deepcopy(batches)
        altered_rows[0]["rows"][0]["raw"] += " "
        bad_source = dict(manifests[0], coverage="full")
        for batches_in, manifests_in in [
                (altered_flags, []), (altered_rows, []), (batches[1:], manifests), (batches + [batches[0]], []),
                (batches + [dict(batches[0], batchIndex=999)], []), (batches, [bad_source]), (batches, manifests * 2)]:
            with self.subTest(rows=len(batches_in), sources=len(manifests_in)):
                self.destination_from(batches_in, manifests_in)
                with self.assertRaises(archive.ArchiveError):
                    self.prepare("failed")
                self.assertFalse((self.base / "failed").exists())
                self.assertFalse(list(self.base.glob(".legacy-archive-*")))

    def test_invalid_or_oversized_rows_fail_privately(self):
        for invalid in [b"\xffnot-utf8 SECRET", b'["SECRET"]', lines([{"value": "SECRET" * 100000}]),
                        lines([{"owner": ["SECRET"]}])]:
            (self.recent / "positions.jsonl").write_bytes(invalid)
            with self.assertRaises(archive.ArchiveError) as error:
                self.prepare("failed")
            self.assertNotIn("SECRET", str(error.exception))
            self.assertFalse((self.base / "failed").exists())

    def test_requires_two_distinct_sources_and_new_output(self):
        out = self.prepare("expected")
        for inputs in [self.inputs[:1], self.inputs[:1] * 2, [("a", self.old), ("b", self.old)]]:
            with self.assertRaises(archive.ArchiveError):
                archive.prepare(self.dest, self.base / "failed", inputs)
        with self.assertRaises(archive.ArchiveError):
            archive.prepare(self.dest, out, self.inputs)


if __name__ == "__main__":
    unittest.main()
