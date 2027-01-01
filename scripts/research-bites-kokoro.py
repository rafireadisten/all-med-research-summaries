"""Research Bites admission and rendering using the shared CPU Kokoro engine."""
import math
import re
import subprocess
from datetime import date
from pathlib import Path

PATTERN = re.compile(r"research-bite-[a-z0-9-]+")
def is_bite(ident):
    return isinstance(ident, str) and PATTERN.fullmatch(ident) is not None

def input_data(root, row, cpu):
    ident = row["id"]
    if not is_bite(ident) or row.get("type") != "Research Bite" or row.get("publication_status") != "approved":
        raise ValueError("Research Bite written release not approved")
    date.fromisoformat(row["date"])
    if row.get("file") != f"briefs/{ident}.txt" or row.get("narration_file") != f"briefs/{ident}-narration.txt":
        raise ValueError("Incorrect canonical paths")
    paths = [root/"dist"/row[k] for k in ("file", "narration_file")]
    if any(p.is_symlink() for p in paths):
        raise ValueError("Symlink input")
    source, script = [p.read_bytes() for p in paths]
    lines = source.decode("utf-8").splitlines()
    if lines.count("BEGIN AUDIO NARRATION") != 1 or lines.count("END AUDIO NARRATION") != 1:
        raise ValueError("Invalid narration markers")
    begin, end = lines.index("BEGIN AUDIO NARRATION"), lines.index("END AUDIO NARRATION")
    if begin >= end or lines.count("Publication approval: AUTO-APPROVED") != 1 or any(re.match(r"^Publication approval:\s*HOLD", l, re.I) for l in lines):
        raise ValueError("Written approval missing or conflicting")
    body = script.decode("utf-8").strip()
    if not body or "\n".join(lines[begin+1:end]).strip() != body:
        raise ValueError("Narration mismatch")
    footer = "\n".join(lines[end+1:]).replace("**", "")
    # Actual disclosure, not an incidental V-code in research prose.
    levels = re.findall(r"\bVerification:\s*(V[1-4])\b", footer)
    if len(levels) != 1:
        raise ValueError("Missing actual V1-V4 verification footer")
    for field in ("Source access:", "References:", "Review date:", "Reviewer type:"):
        if field not in footer:
            raise ValueError("Missing disclosure " + field)
    if not re.search(r"Review date:\s*\d{4}-\d{2}-\d{2}", footer):
        raise ValueError("Missing review date")
    if re.search(r"https?://|All Med Influence Score|p\s*[=<]\s*\d", body, re.I):
        raise ValueError("Written-only details in narration")
    return cpu.digest(source), cpu.digest(script), body

def plan(root, today, cpu):
    index = cpu.read_json(root/"dist/audio/index.json")
    jobs = []
    seen = set()
    for row in cpu.get_rows(root):
        ident = row.get("id")
        if not is_bite(ident) or ident in seen or ident in index:
            continue
        seen.add(ident)
        try:
            if date.fromisoformat(row["date"]) > today:
                continue
            jobs.append((row, *input_data(root, row, cpu)))
        except (ValueError, OSError, KeyError) as exc:
            print(f"Held {ident}: {exc}")
    return jobs

def render_one(engine, directory, job, cpu):
    row, source_hash, script_hash, body = job
    ident = row["id"]
    output = Path(directory)/(ident+".mp3")
    paragraphs = [" ".join(p.split()) for p in re.split(r"\n\s*\n", body) if p.strip()]
    cpu.renderer.render_mp3(engine, paragraphs, output)
    duration = float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","default=noprint_wrappers=1:nokey=1",str(output)]))
    if not math.isfinite(duration) or not 0 < round(duration,2) < 300:
        raise ValueError(f"Research Bite duration outside limit: {duration}")
    digest = cpu.digest(output.read_bytes())
    footer = (Path("dist")/row["file"]).read_text().split("END AUDIO NARRATION",1)[1].replace("**","")
    level = re.search(r"\bVerification:\s*(V[1-4])\b",footer)[1]
    review_date = re.search(r"Review date:\s*(\d{4}-\d{2}-\d{2})",footer)[1]
    return {"file":f"audio/{ident}-{digest[:16]}.mp3","date":row["date"],"type":"Research Bite","title":row["title"],"specialty":row.get("specialty",row.get("department","General")),"source_sha256":source_hash,"script_sha256":script_hash,"audio_sha256":digest,"provider":"Kokoro","voice":cpu.renderer.VOICE,"publication_status":"approved","duration_seconds":round(duration,2),"verification":{"level":level,"review_date":review_date,"reviewer":"AI source review; see exact written verification footer"}}, output
