"""Read-only planning scenario. Run at repo root. No model, writes, dispatches or admissions."""
import importlib.util
import json
import sys
from datetime import date, timedelta
from pathlib import Path

spec = importlib.util.spec_from_file_location("batch", Path(__file__).with_name("specialty-batch.py"))
b = importlib.util.module_from_spec(spec)
spec.loader.exec_module(b)


def forecast(start, end):
    config = b.cpu.policy(Path("."))
    history = b.evidence_history()
    recorded = b.indexed()
    state = b.cpu.read_json(b.STATE) or {"queue": {}}
    rows = {}
    day = start
    while day <= end:
        due = b.assignments(config, day)
        order = []
        if len(due) >= b.BUSY:
            order = state.setdefault("priority", {}).setdefault(str(day), b.priority(day, due, history))
            if set(order) != set(due):
                raise ValueError("Changed assignments for " + str(day))
        for ident, track in due.items():
            if ident not in recorded:
                item = state["queue"].setdefault(ident, dict(admitted=str(day), tries=0))
                if order:
                    item.update(busy_day=str(day), rank=order.index(ident))
            history.append((str(day), track["id"], track["group"], "text"))
        result = rows[str(day)] = dict(due=list(due), first=[], carry=[], ordinary=[])
        while batch := b.select(state, day, recorded):
            for ident in batch:
                item = state["queue"][ident]
                bucket = ("ordinary" if "busy_day" not in item else
                          "first" if item["busy_day"] == str(day) else "carry")
                result[bucket].append(ident)
                recorded.add(ident)
                b.completed(state, ident, day)
                match = b.cpu.PATTERN.fullmatch(ident)
                if match:
                    track = b.assignments(config, date.fromisoformat(match[1])).get(ident)
                    if track:
                        history.append((str(day), track["id"], track["group"], "audio"))
        result["pending"] = [k for k,v in state["queue"].items() if k not in recorded and "busy_day" in v]
        day += timedelta(days=1)
    return rows


if __name__ == "__main__":
    start = date.fromisoformat(sys.argv[1]) if len(sys.argv)>1 else b.eastern_date()
    next_month = (start.replace(day=28)+timedelta(days=4)).replace(day=1)
    end = (date.fromisoformat(sys.argv[2]) if len(sys.argv)>2 else
           (next_month.replace(day=28)+timedelta(days=4)).replace(day=1)-timedelta(days=1))
    if start > end:
        raise ValueError("End before start")
    print(json.dumps(forecast(start, end), indent=2))
