"""Render verified Specialty Weeklies using the existing Kokoro CPU renderer only."""
from datetime import date, datetime, timedelta
from zoneinfo import ZoneInfo
import argparse, hashlib, importlib.util, json, os, re, subprocess
from pathlib import Path
from tempfile import TemporaryDirectory

spec = importlib.util.spec_from_file_location("kokoro_renderer", Path(__file__).with_name("in-depth-kokoro.py"))
renderer = importlib.util.module_from_spec(spec)
spec.loader.exec_module(renderer)
NOTICE = "Reference source links for all cited and reviewed articles are available in the AI-written brief text."
EXCEPTION = {"departmental-2026-12-24-pulmonary-sleep", "departmental-2026-12-24-interventional-thoracic"}
PATTERN = re.compile(r"departmental-(\d{4}-\d{2}-\d{2})-([a-z0-9-]+)")
def digest(b): return hashlib.sha256(b).hexdigest()
def read_json(path): return json.loads(path.read_text()) if path.exists() else {}
def policy(root):
    text=(root/"EDITORIAL_POLICY.md").read_text()
    chunk=text.split("<!-- BEGIN EDITORIAL SCHEDULE -->")[1].split("<!-- END EDITORIAL SCHEDULE -->")[0]
    return json.loads(re.search(r"```json\s*([\s\S]+?)```",chunk)[1])
def planned_ids(config, today):
    # Owner authorized all current-day approved specialties, Kokoro only.
    return {f"departmental-{today.isoformat()}-{t['id']}" for t in config["departmentals"]["tracks"]
            if t["day"] == (today.weekday()+1)%7
            and today.isoformat() >= t.get("from", "0001-01-01")
            and ("onlyDates" not in t or today.isoformat() in t["onlyDates"])
            and (not t.get("ordinals") or (today.day+6)//7 in t["ordinals"])}
def get_rows(root):
    js="const fs=require('fs'),vm=require('vm');const c={window:{}};vm.runInNewContext(fs.readFileSync('dist/briefs.js','utf8'),c,{timeout:1000});console.log(JSON.stringify(c.window.BRIEFS));"
    return json.loads(subprocess.check_output(["node","-e",js], cwd=root))
def input_data(root,row):
    ident=row["id"]; date_str,track=PATTERN.fullmatch(ident).groups()
    if row.get("date")!=date_str or row.get("publication_status")!="approved": raise ValueError("Written release not approved")
    if row.get("file") not in (f"briefs/{ident}.txt", f"briefs/{ident}.md") or row.get("narration_file")!=f"briefs/{ident}-narration.txt":
        raise ValueError("Missing exact narration path")
    src=root/"dist"/row["file"]; script=root/"dist"/row["narration_file"]
    source=src.read_bytes(); spoken_bytes=script.read_bytes()
    lines=source.decode().replace("**","").splitlines()
    if lines.count("BEGIN AUDIO NARRATION")!=1 or lines.count("END AUDIO NARRATION")!=1: raise ValueError("Invalid markers")
    begin,end=lines.index("BEGIN AUDIO NARRATION"),lines.index("END AUDIO NARRATION")
    if begin>=end or lines[-16:].count("Publication approval: AUTO-APPROVED")!=1 or any(re.match(r"^Publication approval:\s*HOLD",l) for l in lines): raise ValueError("Written approval missing")
    body=spoken_bytes.decode().strip()
    # Compare using original lines; no rewriting of spoken material.
    raw_lines=source.decode().splitlines()
    if "\n".join(raw_lines[begin+1:end]).strip()!=body: raise ValueError("Script mismatch")
    if not re.search(r"\bV[1-4]\b",source.decode()) or "AI" not in body[:800] or "This concludes the All Medicine Specialty Weekly Research Review from the Department of" not in body[-300:]:
        raise ValueError("Missing verification or department disclosure")
    if NOTICE in body or re.search(r"https?://|All Med Influence Score|p\s*[=<]\s*\d",body,re.I): raise ValueError("Narration contains written-only details")
    if not 1500<=len(body.split())<=3000: raise ValueError("Outside 15-minute narration target envelope")
    return digest(source),digest(spoken_bytes),body
# Explicit, one-time owner-authorized December 13–16 audio-only backfill.
# All other retrospective editions remain excluded.
BACKFILL_IDS = {
    "departmental-2026-12-13-oncology",
    "departmental-2026-12-13-hematology",
    "departmental-2026-12-14-hospital-medicine",
    "departmental-2026-12-15-cardiovascular",
    "departmental-2026-12-16-cerebrovascular",
    "departmental-2026-12-16-hepatopancreatobiliary",
}
# Separate exact source-bound owner-approved audio-only recovery of five new written editions.
NEW_BACKFILL_IDS = frozenset({
    "departmental-2026-12-20-general-medicine",
    "departmental-2026-12-21-hospital-medicine",
    "departmental-2026-12-22-cardiovascular",
    "departmental-2026-12-23-colorectal-surgery",
    "departmental-2026-12-23-outpatient-neurology",
})
# One-time, source-bound orthopedic recovery. Other dates stay excluded.
ORTHOPEDIC_IDS = frozenset({
    "departmental-2026-12-18-orthopedic-trauma",
    "departmental-2026-12-18-rehabilitation-medicine",
    "departmental-2026-12-18-hand-upper-extremity",
    "departmental-2026-12-24-spine-surgery",
    "departmental-2026-12-25-orthopedic-trauma",
    "departmental-2026-12-25-rehabilitation-medicine",
    "departmental-2026-12-25-orthopedic-foot-ankle",
    "departmental-2026-12-31-spine-surgery",
})
def orthopedic_backfill(root, today):
    path = root/"dist/briefs/specialty-kokoro-orthopedics-2026-12-31.json"
    if today < date(2026, 12, 31) or not path.exists():
        return {}
    raw = path.read_bytes()
    if digest(raw) != "c1cf027d3cca47e28eca11d7e99c911a18bcbc58961bdcb63516ba21efef101a":
        print("Held orthopedic recovery: manifest mismatch")
        return {}
    records = json.loads(raw)["entries"]
    return records if set(records) == ORTHOPEDIC_IDS else {}

def authorized_backfill(root, today):
    if today < date(2026, 12, 26):
        return {}
    manifest = read_json(root/"dist/briefs/specialty-kokoro-backfill-2026-12-26.json")
    if manifest.get("authorized_on") != "2026-12-26":
        return {}
    entries = {ident: record for ident, record in manifest.get("entries", {}).items()
               if ident in BACKFILL_IDS}
    if today >= date(2026, 12, 30):
        new = read_json(root/"dist/briefs/specialty-kokoro-backfill-2026-12-30.json")
        if (new.get("schema") == 1 and new.get("authorized_on") == "2026-12-30"
                and new.get("source_commit") == "8c6f33b01b9d00c2a66adf35ee97e47ea7c1c056"
                and set(new.get("entries", {})) == NEW_BACKFILL_IDS):
            entries.update(new["entries"])
    return entries
def validate_backfill(root, row, record, source_hash, script_hash):
    ident = row["id"]
    if ident in ORTHOPEDIC_IDS:
        if (row.get("retrospective") is not True
                or row.get("prepared_date") != "2026-12-31"
                or row.get("file") != record["source_file"]
                or row.get("narration_file") != record["script_file"]
                or source_hash != record["source_sha256"]
                or script_hash != record["script_sha256"]):
            raise ValueError("Orthopedic backfill source or script mismatch")
        return
    if ident in NEW_BACKFILL_IDS:
        if (row.get("retrospective") is not True
                or row.get("prepared_date") != "2026-12-30"
                or record.get("prepared_date") != "2026-12-30"
                or row.get("original_file") is not None
                or row.get("file") != f"briefs/{ident}.txt"
                or row.get("file") != record.get("source_file")
                or row.get("narration_file") != record.get("script_file")
                or source_hash != record.get("source_sha256")
                or script_hash != record.get("script_sha256")):
            raise ValueError("New one-time backfill source or script authorization mismatch")
        return
    original = f"briefs/{ident}.md"
    if (row.get("retrospective") is not True
            or row.get("original_file") != original
            or record.get("original_file") != original
            or row.get("file") != record.get("source_file")
            or row.get("narration_file") != record.get("script_file")
            or source_hash != record.get("source_sha256")
            or script_hash != record.get("script_sha256")
            or digest((root/"dist"/original).read_bytes()) != record.get("original_sha256")):
        raise ValueError("One-time backfill source or script authorization mismatch")

def plan(root,today):
    config=policy(root); allowed=planned_ids(config,today)
    allowed -= ORTHOPEDIC_IDS
    backfill=authorized_backfill(root,today) | orthopedic_backfill(root,today)
    audio=root/"dist/audio"
    current=read_json(audio/"index.json")|read_json(audio/"backup-index.json")|read_json(audio/"specialty-kokoro-index.json")
    jobs=[]
    for row in get_rows(root):
        ident=row.get("id")
        if (ident not in allowed and ident not in backfill) or ident in current or ident in {j[0]["id"] for j in jobs}: continue
        try:
            data=input_data(root,row)
            if ident in backfill:
                validate_backfill(root,row,backfill[ident],data[0],data[1])
        except (ValueError,OSError) as exc:
            print(f"Held {ident}: {exc}"); continue
        jobs.append((row,*data))
    return jobs

class OrthopedicVoice:
    """Allow time for clinical numbers and case discussions in this series."""
    def __init__(self, engine):
        self.engine = engine

    def create(self, paragraph, **kwargs):
        kwargs["speed"] = 0.86
        return self.engine.create(paragraph, **kwargs)

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--root",type=Path,default=Path("."))
    parser.add_argument("--plan",action="store_true")
    parser.add_argument("--model-cache",type=Path)
    args=parser.parse_args(); root=args.root.resolve()
    today=datetime.now(ZoneInfo("America/New_York")).date()
    jobs=plan(root,today)
    if args.plan:
        print(f"Pending validated specialty editions: {[j[0]['id'] for j in jobs]}")
        if os.getenv("GITHUB_OUTPUT"):
            with open(os.environ["GITHUB_OUTPUT"],"a") as f: f.write(f"pending={'true' if jobs else 'false'}\n")
        return
    if not jobs: return
    engine=renderer.model_from_cache(args.model_cache)
    audio=root/"dist/audio"; index_path=audio/"specialty-kokoro-index.json"; index=read_json(index_path)
    with TemporaryDirectory(dir=audio) as d:
        for row,source_hash,script_hash,body in jobs:
            ident=row["id"]; output=Path(d)/(ident+".mp3")
            paragraphs=[" ".join(p.split()) for p in re.split(r"\n\s*\n",body)]+[NOTICE]
            voice = OrthopedicVoice(engine) if ident in ORTHOPEDIC_IDS else engine
            renderer.render_mp3(voice, paragraphs, output)
            duration=float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","default=noprint_wrappers=1:nokey=1",str(output)]))
            if not 600<=duration<=1500: raise ValueError(f"Unexpected duration {duration}")
            ah=digest(output.read_bytes()); name=f"{ident}-kokoro-{ah[:16]}.mp3"
            index[ident]={"file":"audio/"+name,"date":row["date"],"type":"Departmental weekly","title":row["title"],"department":row["department"],"department_id":row.get("department_id"),"source_sha256":source_hash,"script_sha256":script_hash,"audio_sha256":ah,"provider":"Kokoro","voice":renderer.VOICE,"publication_status":"approved","duration_seconds":round(duration,2),"verification":{"level":"V1","review_date":row.get("prepared_date",row["date"]),"reviewer":"AI source review; see written edition for actual verification and sources"}}
            output.replace(audio/name)
            print(f"Rendered and decoded {ident}, {duration:.1f} seconds")
        index_path.write_text(json.dumps(index,indent=2,ensure_ascii=False)+"\n")
if __name__=="__main__": main()
