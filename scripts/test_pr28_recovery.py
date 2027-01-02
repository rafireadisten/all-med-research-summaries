"""Offline tests only. No workflow entry points or model calls."""
import importlib.util
import json
import os
import shutil
import tempfile
import unittest
from datetime import date
from pathlib import Path
from unittest.mock import patch

spec = importlib.util.spec_from_file_location("batch", Path(__file__).with_name("specialty-batch.py"))
b = importlib.util.module_from_spec(spec)
spec.loader.exec_module(b)
ROOT = Path(__file__).resolve().parents[1]
DAY = date(2027, 1, 2)
EXCLUDED = "departmental-2026-12-18-orthopedic-trauma"


class Recovery(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.addCleanup(os.chdir, Path.cwd())
        os.chdir(tmp.name)
        shutil.copy(ROOT / "EDITORIAL_POLICY.md", ".")
        shutil.copytree(ROOT / b.PR28_DIR, b.PR28_DIR)
        self.m = b.PR28_DIR / "candidates.json"
        self.entries = json.loads(self.m.read_bytes())
        self.k = min(self.entries)
        self.state = {"queue": {}}
        self.rows = []
        for k, entry in self.entries.items():
            row = dict(entry["row"], publication_status="approved")
            self.rows.append(row)
            for field in ("file", "narration_file"):
                target = Path("dist") / row[field]
                target.parent.mkdir(exist_ok=True, parents=True)
                shutil.copy(b.PR28_DIR / target.name, target)
        b.INDEX.parent.mkdir()
        for name in ("index.json", "backup-index.json", b.INDEX.name, "in-depth-index.json"):
            (b.INDEX.parent / name).write_text("{}")
        self.due = b.assignments(b.cpu.policy(Path(".")), DAY)
        b.INDEX.write_text(json.dumps(dict.fromkeys(self.due, {})))
        self.enterContext(patch.object(b.cpu, "get_rows", return_value=self.rows))
        self.enterContext(patch.object(b, "PR28_APPROVED", set(self.entries)))

    def job(self):
        return b.recovery_job(self.k, DAY, self.state)

    def test_shipped_lock(self):
        with patch.object(b, "PR28_APPROVED", frozenset()):
            self.assertEqual(b.enroll(self.state,DAY), [])
            self.assertEqual(self.state["queue"], {})

    def test_recheck(self):
        b.idle_recovery(self.state, DAY)
        b.STATE.write_text(json.dumps(self.state))
        with patch.object(b, "eastern_date", return_value=DAY):
            item = self.state["queue"][self.k]
            self.assertEqual(b.validate(self.k,item)[0]["id"],self.k)
            b.INDEX.write_text("{}")
            with self.assertRaises(ValueError):
                b.validate(self.k,item)

    def test_calendar(self):
        config = b.cpu.policy(Path("."))
        self.assertEqual(set(self.due), {"departmental-2027-01-02-"+k for k in ("nephrology","hematology")})
        for n in range(1,32):
            ids = {k[24:] for k in b.assignments(config, date(2027,1,n))}
            self.assertEqual("spine-neurosurgery-orthopedics" in ids, n in (7,14,21,28))
            self.assertEqual("pmr-rehabilitation-pt-ot" in ids, n in (1,8,15,22,29))
            self.assertEqual("hand-surgery" in ids, n == 15)
            self.assertFalse(ids & {"spine-surgery","rehabilitation-medicine","orthopedic-foot-ankle","hand-upper-extremity"})

    def test_default_hold(self):
        with patch.object(b, "PR28_APPROVED", frozenset()):
            self.assertEqual(b.idle_recovery(self.state,DAY), [])
            self.assertEqual(self.state, {"queue": {}})

    def test_all_pairs_and_exclusion(self):
        self.assertEqual(len(self.entries),7)
        self.assertNotIn(EXCLUDED,self.entries)
        for k, entry in self.entries.items():
            self.assertEqual(entry["row"]["publication_status"], "hold")
            self.assertEqual(b.recovery_job(k,DAY,self.state)[1:3], (entry["source"],entry["script"]))

    def test_missing_due(self):
        b.INDEX.write_text("{}")
        self.assertIsNone(self.job())

    def test_current_preempts(self):
        self.assertEqual(b.idle_recovery(self.state, DAY), [self.k])
        other = next(iter(self.due))
        self.state["queue"][other] = dict(tries=0, admitted=str(DAY))
        self.assertEqual(b.select(self.state,DAY,set()), [other])
        self.assertFalse(b.permitted(self.state,self.k,DAY))
        self.state["queue"][other]["tries"] = 3
        self.assertIsNone(self.job())

    def test_retry_and_midnight(self):
        b.idle_recovery(self.state,DAY)
        self.assertFalse(b.permitted(self.state,self.k,date(2027,1,3)))
        self.state["queue"][self.k]["tries"] = 3
        self.assertEqual(b.idle_recovery(self.state, DAY), [])

    def test_recorded_or_missing_index(self):
        for name in ("index.json","backup-index.json",b.INDEX.name,"in-depth-index.json"):
            p = b.INDEX.parent/name
            old = p.read_bytes()
            p.write_text(json.dumps({**json.loads(old), self.k:{}}))
            self.assertIsNone(self.job())
            p.write_bytes(old)
        backup = b.INDEX.parent / "backup-index.json"
        backup.unlink()
        with patch("builtins.print"):
            self.assertIsNone(self.job())
        backup.write_text("{}")
        (b.INDEX.parent/(self.k+"-other.mp3")).touch()
        self.assertIsNone(self.job())

    def test_hash_drift(self):
        for field in ("file","narration_file"):
            p = Path("dist")/self.rows[0][field]
            old = p.read_bytes()
            p.write_bytes(old+b"\n")
            self.assertIsNone(self.job())
            p.write_bytes(old)
        self.m.write_bytes(self.m.read_bytes()+b" ")
        self.assertIsNone(self.job())

    def test_registration_and_overlap(self):
        self.rows[0]["publication_status"]="hold"
        self.assertIsNone(self.job())
        self.rows[0]["publication_status"]="approved"
        self.rows.append(dict(id="new",file="new.txt"))
        Path("dist/new.txt").write_text(self.entries[self.k]["doi"].upper())
        self.assertIsNone(self.job())

    def test_busy_limits(self):
        order = [str(i) for i in range(10)]
        q = {k:dict(busy_day=str(DAY),rank=i,tries=0,admitted=str(DAY)) for i,k in enumerate(order)}
        state = dict(queue=q,priority={str(DAY):order})
        self.assertEqual(b.select(state,DAY,set()),order[:3])
        self.assertEqual(b.select(state,DAY,set(order[:5]),True),[])
        self.assertEqual(b.select(state,date(2027,1,3),set(order[:5])),order[5:7])
