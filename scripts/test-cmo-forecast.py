"""Offline, no renderer, network, commit or dispatch."""
from datetime import date, timedelta
from pathlib import Path
import unittest
from unittest.mock import patch
import runpy

ns = runpy.run_path(str(Path(__file__).with_name("cmo-forecast.py")))
b = ns["b"]
day = date(2027,1,4)


def config(n):
    return {"departmentals":{"tracks":[{"day":1,"id":str(i),"group":str(i%5)}
                                       for i in range(n)]}}


def admit(n, subset=None, recorded=None):
    c = config(n)
    ids = list(b.assignments(c, day))
    state = {}
    rows = [({"id":k},"source","script","") for k in (ids if subset is None else subset)]
    with patch.object(b.cpu,"policy",return_value=c), patch.object(b.cpu,"plan",return_value=rows), \
         patch.object(b,"indexed",return_value=recorded or set()), patch.object(b,"evidence_history",return_value=[]):
        b.enroll(state, day)
    return state


def drain(state, today, done):
    result = []
    while batch := b.select(state,today,done):
        assert len(batch)<=3
        for ident in batch:
            assert ident not in done
            b.completed(state,ident,today)
            done.add(ident)
            result.append(ident)
    return result


class Test(unittest.TestCase):
    def test_threshold(self):
        self.assertEqual(len(drain(admit(9),day,set())),9)
        state, done = admit(10), set()
        counts = [len(drain(state,day+timedelta(days=i),done)) for i in range(5)]
        self.assertEqual(counts,[5,2,2,1,0])
        self.assertEqual(len(done),10)

    def test_diversity(self):
        due = b.assignments(config(12),day)
        order = b.priority(day,due,[("2027-01-03","0","0","audio")])
        self.assertEqual(len({due[k]["group"] for k in order[:5]}),5)
        self.assertNotIn("departmental-2027-01-04-0",order[:5])

    def test_hold_and_late_substitution(self):
        baseline = admit(10)
        order = baseline["priority"][str(day)]
        state = admit(10,order[5:])
        self.assertEqual(b.select(state,day,set()),[])
        self.assertEqual(b.select(state,day,set(),True),order[5:8])
        state["queue"][order[5]]["tries"]=3
        self.assertNotIn(order[5],b.select(state,day,set(),True))

    def test_existing_and_midnight(self):
        state = admit(10)
        first = state["priority"][str(day)][0]
        state["queue"].pop(first)
        done = {first}
        self.assertEqual(len(drain(state,day,done)),4)
        tomorrow = day+timedelta(days=1)
        self.assertEqual(len(drain(state,tomorrow,done)),2)
        key = next(iter(state["queue"]))
        self.assertFalse(b.permitted(state,key,tomorrow))
        self.assertTrue(b.permitted(state,key,tomorrow+timedelta(days=1)))

    def test_january_overlap(self):
        with patch.object(b.cpu,"read_json",return_value={}), patch.object(b,"evidence_history",return_value=[]):
            rows = ns["forecast"](date(2027,1,1),date(2027,1,31))
        expected = [k for v in rows.values() for k in v["due"]]
        actual = [k for v in rows.values() for k in v["first"]+v["ordinary"]+v["carry"]]
        self.assertEqual(sorted(expected),sorted(actual))
        self.assertEqual(len(set(actual)),209)
        self.assertEqual(sum(len(v["carry"]) for v in rows.values()),26)
        self.assertTrue(all(len(v["carry"])<=2 for v in rows.values()))
        self.assertTrue(all(k.startswith("departmental-2027-01-04-") for k in rows["2027-01-06"]["carry"]))
        for n in (11,25):
            self.assertFalse(rows[f"2027-01-{n}"]["pending"])
            self.assertTrue(rows[f"2027-01-{n-1}"]["pending"])


if __name__=="__main__":
    unittest.main()
