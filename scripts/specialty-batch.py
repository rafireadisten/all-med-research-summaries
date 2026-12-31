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


def enroll(state, today):
    queue = state.setdefault("queue", {})
    for ident in indexed():
        queue.pop(ident, None)
    for row, source, script, _ in cpu.plan(Path("."), today):
        ident = row["id"]
        old = queue.get(ident, {})
        if (old.get("source"), old.get("script")) != (source, script):
            queue[ident] = dict(source=source, script=script, admitted=today.isoformat(), tries=0)
    active = []
    for ident, item in queue.items():
        if item["tries"] >= MAX_TRIES:
            print(f"::warning::Manual review required for {ident}")
        else:
            active.append(ident)
    return sorted(active, key=lambda key: (queue[key]["tries"], queue[key]["admitted"], key))[:LIMIT]


def validate(ident, item):
    # Reapply schedule and exact historical exceptions as of admission.
    # A missed day alone never authorizes a historical recording.
    admitted = date.fromisoformat(item["admitted"])
    if admitted > eastern_date():
        raise ValueError("Future admission")
    for job in cpu.plan(Path("."), admitted):
        if job[0]["id"] == ident and job[1:3] == (item["source"], item["script"]):
            return job
    raise ValueError("Approval, schedule, registry or input hashes changed")


def render(ident, directory):
    item = cpu.read_json(STATE)["queue"][ident]
    job = validate(ident, item)
    engine = cpu.renderer.model_from_cache(Path(os.environ["RUNNER_TEMP"]) / "allmed-kokoro")
    record, _ = cpu.render_one(engine, directory, job)
    save(directory / "record.json", record)


def process(ident):
    git("pull", "--ff-only", "origin", "main")
    state = cpu.read_json(STATE)
    item = state["queue"].get(ident)
    if not item or item["tries"] >= MAX_TRIES or ident in indexed():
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
                    record["file"] != f"audio/{ident}-kokoro-{digest[:16]}.mp3" or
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
        target = Path("dist") / record["file"]
        if subprocess.check_output(["git", "ls-files", "--", str(target)]):
            raise RuntimeError("Existing unindexed MP3 requires reconciliation")
        with target.open("xb") as output:
            output.write(audio)
        index = cpu.read_json(INDEX)
        index[ident] = record
        save(INDEX, index)
        del state["queue"][ident]
        state["refresh"] = True
        checkpoint(state, "Publish approved Kokoro " + ident, target, INDEX)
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
