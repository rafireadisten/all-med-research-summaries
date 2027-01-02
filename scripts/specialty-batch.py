"""Durable Departmental queue. Run from a clean, single-writer main checkout."""
import argparse
import importlib.util
import json
import os
import subprocess
import sys
import tempfile
from datetime import date, datetime
from pathlib import Path
from zoneinfo import ZoneInfo

spec = importlib.util.spec_from_file_location("specialty", Path(__file__).with_name("specialty-kokoro.py"))
cpu = importlib.util.module_from_spec(spec)
spec.loader.exec_module(cpu)
bite_spec = importlib.util.spec_from_file_location("research_bites", Path(__file__).with_name("research-bites-kokoro.py"))
bites = importlib.util.module_from_spec(bite_spec)
bite_spec.loader.exec_module(bites)
BITE_INDEX = Path("dist/audio/index.json")
STATE = Path("departmentals/kokoro-queue.json")
INDEX = Path("dist/audio/specialty-kokoro-index.json")
LIMIT = 3
MAX_TRIES = 3


def eastern_date():
    return datetime.now(ZoneInfo("America/New_York")).date()


def git(*args):
    subprocess.run(["git", *map(str, args)], check=True)


def save(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, indent=2, ensure_ascii=False) + "\n")


def checkpoint(state, message, *files):
    save(STATE, state)
    git("add", "--sparse", "--", STATE, *files)
    git("commit", "-m", message)
    # Never force or rebase a stale publication. A racing push leaves the
    # last remote checkpoint intact for the next scheduled run.
    git("push", "origin", "HEAD:main")


def indexed():
    return set().union(*(cpu.read_json(INDEX.parent / name) for name in
                         ("index.json", "backup-index.json", INDEX.name)))


# Quotas are per Eastern date across all hourly runs and push events.
BUSY, FIRST, CARRY = 10, 5, 2


def assignments(config, day):
    dept = config["departmentals"]
    rev = dept.get("revision")
    tracks = rev["tracks"] if rev and day.isoformat() >= rev["effective"] else dept["tracks"]
    due = cpu.planned_ids(config, day)
    return {f"departmental-{day}-{t['id']}": t for t in tracks
            if f"departmental-{day}-{t['id']}" in due}


def evidence_history():
    # One observation per edition per medium. Never count backup audio twice.
    history = []
    audio = {}
    for name in ("backup-index.json", "index.json", INDEX.name):
        audio.update(cpu.read_json(INDEX.parent / name))
    seen = set()
    for row in cpu.get_rows(Path(".")):
        ident = row["id"]
        match = cpu.PATTERN.fullmatch(ident)
        if not match or ident in seen or row.get("publication_status", "approved") != "approved":
            continue
        seen.add(ident)
        track = match[2]
        group = row.get("department_id") or track
        history.append((row["date"], track, group, "text"))
        if ident in audio and audio[ident].get("file") and audio[ident].get("publication_status", "approved") == "approved":
            history.append((audio[ident].get("narrated_et", row["date"]), track, group, "audio"))
    return history


def priority(day, due, history):
    # Round-robin across groups, then least exposure and longest absence.
    from datetime import timedelta
    history = [r for r in history if (day-timedelta(days=90)).isoformat() <= r[0] < str(day)]
    def score(ident):
        t = due[ident]
        g = t.get("group", t["id"])
        hits = [r for r in history if r[1] == t["id"]]
        return (len(hits), sum(r[2] == g for r in history),
                max((r[0] for r in hits), default=""), ident)
    order, counts = [], {}
    remaining = set(due)
    def group(k):
        return due[k].get("group", due[k]["id"])
    scores = {k: score(k) for k in due}
    while remaining:
        k = min(remaining, key=lambda i: (counts.get(group(i), 0), scores[i]))
        counts[group(k)] = counts.get(group(k), 0) + 1
        remaining.remove(k)
        order.append(k)
    return order


# Historical IDs only. No authorization is inherited from PR 28 or its footers.
# A separate owner-reviewed change must allow exact IDs after editorial clearance,
# written registration, synthesis and publication consent. No priority override.
PR28_APPROVED = frozenset()
PR28_DIR = Path("departmentals/recovery-pr28")
PR28_SHA = "e83c0fce748242c367d77d229ba3a8c5911b027501d4bdc19a20b0e600a55a57"


def recovery_job(ident, day, state):
    if ident not in PR28_APPROVED or day < date(2027, 1, 2):
        return None
    try:
        raw = (PR28_DIR / "candidates.json").read_bytes()
        if cpu.digest(raw) != PR28_SHA:
            return None
        entry = json.loads(raw)[ident]
        # Do not consume capacity reserved for delayed, missing or blocked work.
        if set(state["queue"]) - {ident} or state.get("refresh"):
            return None
        if set(assignments(cpu.policy(Path(".")), day)) - indexed():
            return None
        if ident in indexed() or any(INDEX.parent.glob(ident + "*.mp3")):
            return None
        for name in ("index.json", "backup-index.json", INDEX.name, "in-depth-index.json"):
            registry = json.loads((INDEX.parent / name).read_bytes())
            if not isinstance(registry, dict) or any(
                    v in json.dumps(registry) for v in (ident, entry["source"], entry["script"])):
                return None
        rows = cpu.get_rows(Path("."))
        expected = dict(entry["row"], publication_status="approved")
        if [r for r in rows if r["id"] == ident] != [expected]:
            return None
        for row in rows:
            if row["id"] == ident:
                continue
            text = (Path("dist") / row["file"]).read_text().lower()
            if entry["doi"].lower() in text or str(entry["pmid"]) in text:
                return None
        for key in ("file", "narration_file"):
            if (Path("dist") / expected[key]).is_symlink():
                return None
        data = cpu.input_data(Path("."), expected)
        if data[:2] == (entry["source"], entry["script"]):
            return (expected, *data)
    except (KeyError, ValueError, TypeError, OSError, subprocess.SubprocessError) as error:
        print(f"Held PR28 {ident}: {error}")
    return None


def idle_recovery(state, today):
    for ident in sorted(PR28_APPROVED):
        job = recovery_job(ident, today, state)
        if job:
            item = state["queue"].setdefault(ident, dict(source=job[1], script=job[2],
                admitted=str(today), tries=0, recovery="pr28"))
            if (item.get("recovery") == "pr28" and item["tries"] < MAX_TRIES
                    and (item["source"], item["script"]) == job[1:3]):
                return [ident]
    return []


def select(state, day, recorded, late=False):
    # Reserve high-priority slots until late evening. No new enrollment here.
    q = state["queue"]
    active = [k for k, v in q.items() if not v.get("recovery") and k not in recorded and v["tries"] < MAX_TRIES
              and v["admitted"] <= str(day)]
    ordinary = [k for k in active if "busy_day" not in q[k] and not bites.is_bite(k)]
    retrospective = sorted(k for k in active if bites.is_bite(k))
    fresh = [k for k in active if q[k].get("busy_day") == str(day)]
    carry = [k for k in active if q[k].get("busy_day", "9999") < str(day)]
    order = state.get("priority", {}).get(str(day), [])
    available = max(0, FIRST - len(set(order) & recorded))
    if not late:
        fresh = [k for k in fresh if k in order[:FIRST]]
    fresh.sort(key=lambda k: (q[k]["tries"], q[k]["rank"], k))
    carry.sort(key=lambda k: (q[k]["busy_day"], q[k]["tries"], q[k]["rank"], k))
    ordinary.sort(key=lambda k: (q[k]["tries"], q[k]["admitted"], k))
    left = max(0, CARRY - len(state.get("carried", {}).get(str(day), [])))
    prospective = (carry[:left] + fresh[:available] + ordinary)[:LIMIT]
    # Retrospective work never consumes a slot while Departmentals are pending.
    return prospective or (retrospective[:LIMIT] if not any(not bites.is_bite(k) for k in active) else [])


def completed(state, ident, day):
    item = state["queue"].pop(ident)
    if item.get("busy_day", "9999") < str(day):
        state.setdefault("carried", {}).setdefault(str(day), []).append(ident)


def permitted(state, ident, day):
    # A midnight crossing must requalify against the new day's remaining slots.
    item = state["queue"][ident]
    if item.get("recovery"):
        return item["recovery"] == "pr28" and recovery_job(ident, day, state) is not None
    if "busy_day" not in item:
        return True
    if item["busy_day"] < str(day):
        return len(state.get("carried", {}).get(str(day), [])) < CARRY
    order = state["priority"][str(day)]
    return item["busy_day"] == str(day) and len(set(order) & indexed()) < FIRST


def enroll(state, today):
    due = assignments(cpu.policy(Path(".")), today)
    order = []
    if len(due) >= BUSY:
        plans = state.setdefault("priority", {})
        if str(today) not in plans:
            plans[str(today)] = priority(today, due, evidence_history())
        order = plans[str(today)]
        if set(order) != set(due):
            raise ValueError("CMO review required: due list changed after ranking")

    queue = state.setdefault("queue", {})
    for ident in indexed():
        queue.pop(ident, None)
    for row, source, script, _ in cpu.plan(Path("."), today) + bites.plan(Path("."), today, cpu):
        ident = row["id"]
        old = queue.get(ident, {})
        if (old.get("source"), old.get("script")) != (source, script):
            queue[ident] = dict(source=source, script=script, admitted=today.isoformat(), tries=0)
        if ident in order:
            queue[ident].update(busy_day=str(today), rank=order.index(ident))
    for ident, item in queue.items():
        if item["tries"] >= MAX_TRIES:
            print(f"::warning::Manual review required for {ident}")
    late = datetime.now(ZoneInfo("America/New_York")).hour >= 20
    return select(state, today, indexed(), late) or idle_recovery(state, today)


def validate(ident, item):
    # Reapply schedule and exact historical exceptions as of admission.
    # A missed day alone never authorizes a historical recording.
    admitted = date.fromisoformat(item["admitted"])
    if admitted > eastern_date():
        raise ValueError("Future admission")
    if item.get("recovery") == "pr28":
        job = recovery_job(ident, eastern_date(), cpu.read_json(STATE))
        if job and job[1:3] == (item["source"], item["script"]):
            return job
        raise ValueError("PR28 recovery no longer eligible")
    for job in (bites.plan(Path("."), admitted, cpu) if bites.is_bite(ident) else cpu.plan(Path("."), admitted)):
        if job[0]["id"] == ident and job[1:3] == (item["source"], item["script"]):
            return job
    raise ValueError("Approval, schedule, registry or input hashes changed")


def render(ident, directory):
    item = cpu.read_json(STATE)["queue"][ident]
    job = validate(ident, item)
    engine = cpu.renderer.model_from_cache(Path(os.environ["RUNNER_TEMP"]) / "allmed-kokoro")
    record, _ = (bites.render_one(engine, directory, job, cpu) if bites.is_bite(ident) else cpu.render_one(engine, directory, job))
    save(directory / "record.json", record)


def process(ident):
    git("pull", "--ff-only", "origin", "main")
    state = cpu.read_json(STATE)
    item = state["queue"].get(ident)
    if not item or item["tries"] >= MAX_TRIES or ident in indexed():
        return True
    if not permitted(state, ident, eastern_date()):
        return True
    with tempfile.TemporaryDirectory() as tmp:
        directory = Path(tmp)
        try:
            subprocess.run([sys.executable, __file__, "--render", ident, tmp],
                           timeout=900, check=True)
            record = cpu.read_json(directory / "record.json")
            audio = (directory / (ident + ".mp3")).read_bytes()
            digest = cpu.digest(audio)
            if (record["audio_sha256"] != digest or
                    record["file"] != (f"audio/{ident}-{digest[:16]}.mp3" if bites.is_bite(ident) else f"audio/{ident}-kokoro-{digest[:16]}.mp3") or
                    (record["source_sha256"], record["script_sha256"]) !=
                    (item["source"], item["script"])):
                raise ValueError("Recording integrity check failed")
        except (subprocess.SubprocessError, OSError, ValueError, KeyError) as exc:
            failure = str(exc)
        else:
            failure = None
        git("pull", "--ff-only", "origin", "main")
        if cpu.read_json(STATE) != state:
            raise RuntimeError("Concurrent queue change")
        if ident in indexed():
            return True
        if not failure:
            try:
                validate(ident, item)
            except ValueError as exc:
                failure = str(exc)
        if failure:
            item["tries"] += 1
            print(f"::error::{ident} attempt {item['tries']}: {failure}")
            checkpoint(state, "Record specialty retry " + ident)
            return False
        day = eastern_date()
        if not permitted(state, ident, day):
            return True
        record["narrated_et"] = str(day)
        target = Path("dist") / record["file"]
        if subprocess.check_output(["git", "ls-files", "--", str(target)]):
            raise RuntimeError("Existing unindexed MP3 requires reconciliation")
        with target.open("xb") as output:
            output.write(audio)
        index_path = BITE_INDEX if bites.is_bite(ident) else INDEX
        index = cpu.read_json(index_path)
        index[ident] = record
        save(index_path, index)
        completed(state, ident, day)
        state["refresh"] = True
        checkpoint(state, "Publish approved Kokoro " + ident, target, index_path)
        return True


def main():
    parser = argparse.ArgumentParser()
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--plan", action="store_true")
    mode.add_argument("--render", nargs=2)
    mode.add_argument("--batch", action="store_true")
    mode.add_argument("--refresh", action="store_true")
    args = parser.parse_args()
    if args.render:
        render(args.render[0], Path(args.render[1]))
    elif args.plan:
        state = cpu.read_json(STATE)
        batch = enroll(state, eastern_date())
        if state != (cpu.read_json(STATE) or {"queue": {}}):
            checkpoint(state, "Checkpoint validated specialty queue")
        print("Selected:", batch, "Outstanding:", len(state["queue"]))
        save(Path(os.environ["RUNNER_TEMP"]) / "batch.json", batch)
        with open(os.environ["GITHUB_OUTPUT"], "a") as out:
            print("pending=" + str(bool(batch)).lower(), file=out)
    elif args.batch:
        batch = cpu.read_json(Path(os.environ["RUNNER_TEMP"]) / "batch.json")
        results = [process(ident) for ident in batch[:LIMIT]]
        if not all(results):
            sys.exit(1)
    elif args.refresh:
        if not cpu.read_json(STATE).get("refresh"):
            return
        # A rejected push must not accidentally publish local-only files.
        if subprocess.check_output(["git", "rev-parse", "HEAD"]).strip() != subprocess.check_output(
                ["git", "ls-remote", "origin", "refs/heads/main"]).split()[0]:
            raise RuntimeError("Remote moved; refresh will resume from main")
        state = cpu.read_json(STATE)
        if state.pop("refresh", False):
            subprocess.run(["gh", "api", "repos/" + os.environ["GITHUB_REPOSITORY"] + "/dispatches",
                            "-f", "event_type=specialty-kokoro-published"], check=True)
            checkpoint(state, "Acknowledge specialty Pages dispatch")


if __name__ == "__main__":
    main()
