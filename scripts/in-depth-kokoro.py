"""Render approved In-Depth chapters on a GitHub Actions CPU runner."""
import argparse
from datetime import datetime
import hashlib
import json
from pathlib import Path
import re
import subprocess
from tempfile import TemporaryDirectory
from zoneinfo import ZoneInfo

START_DATE = "2026-12-24"
VOICE = "af_heart"
# One-time, checksum-bound exception for existing owner-authorized historical chapters.
BACKFILL_MANIFEST = "kokoro-backfill-2026-12-30.json"
BACKFILL_DATES = frozenset((
    "2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04",
    "2026-12-05", "2026-12-06", "2026-12-07", "2026-12-08", "2026-12-09",
    "2026-12-10", "2026-12-11", "2026-12-12", "2026-12-13", "2026-12-19",
    "2026-12-20",
))


def backfill_entries(chapters, today):
    path = chapters / BACKFILL_MANIFEST
    if today < "2026-12-30" or not path.is_file() or path.is_symlink():
        return {}
    manifest = json.loads(path.read_text(encoding="utf-8"))
    if (manifest.get("schema") != 1 or manifest.get("authorized_on") != "2026-12-30"
            or manifest.get("range_start") != "2026-11-30"
            or manifest.get("range_end") != "2026-12-20"
            or set(manifest.get("editions", {})) != BACKFILL_DATES):
        raise ValueError("Invalid historical In-Depth backfill manifest")
    return manifest["editions"]
LEGACY_END = "--- END OF SPOKEN SCRIPT; EDITORIAL METADATA (DO NOT NARRATE) ---"
DATE_PATTERN = r"\d{4}-\d{2}-\d{2}"
SCRIPT_NAME = re.compile(rf"({DATE_PATTERN})-narration\.txt")


def digest(data):
    return hashlib.sha256(data).hexdigest()


def spoken_paragraphs(source):
    lines = source.decode("utf-8-sig").splitlines()
    if "BEGIN AUDIO NARRATION" in lines:
        if lines.count("BEGIN AUDIO NARRATION") != 1 or lines.count("END AUDIO NARRATION") != 1:
            raise ValueError("Missing or duplicate narration markers")
        begin = lines.index("BEGIN AUDIO NARRATION") + 1
        end = lines.index("END AUDIO NARRATION")
        metadata_begin = end + 1
    elif lines.count(LEGACY_END) == 1:
        begin, end = 0, lines.index(LEGACY_END)
        metadata_begin = end + 1
    else:
        raise ValueError("Missing narration markers")
    body = "\n".join(lines[begin:end]).strip()
    if not body:
        raise ValueError("Empty narration")
    metadata = lines[metadata_begin:]
    approvals = [line.strip() for line in lines if line.strip().startswith("Publication approval:")]
    if approvals != ["Publication approval: AUTO-APPROVED"] or approvals[0] not in metadata:
        raise ValueError("Narration needs a single editorial approval after the spoken section")
    verification = next((re.match(r"Verification: (V[1-4])\b", line) for line in metadata
                         if line.startswith("Verification:")), None)
    if not verification:
        raise ValueError("Missing source verification")
    return [" ".join(p.split()) for p in re.split(r"\n\s*\n", body)], verification[1]


def existing_record(dist, item, source_hash, date):
    if item.get("provider") != "Kokoro" or item.get("source_sha256") != source_hash:
        return False
    match = re.fullmatch(rf"audio/in-depth-{date}-([a-f0-9]{{16}})\.mp3", item.get("file", ""))
    if not match or item.get("publication_status") != "approved":
        return False
    media = dist / item["file"]
    return media.is_file() and not media.is_symlink() and digest(media.read_bytes()) == item.get("audio_sha256")


def plan(dist, index, today):
    chapters = dist / "in-depth"
    catalog = (chapters / "index.html").read_text(encoding="utf-8")
    backfill = backfill_entries(chapters, today)
    for script in sorted(chapters.glob("*-narration.txt")):
        match = SCRIPT_NAME.fullmatch(script.name)
        if not match or script.is_symlink():
            continue
        date = match[1]
        if not START_DATE <= date <= today and date not in backfill:
            continue
        chapter = chapters / (date + ".html")
        if not chapter.is_file() or chapter.is_symlink():
            continue
        if not re.search(rf'<li\b[^>]*\bid="{date}"[^>]*>[^<]*(?:<time\b[^>]*>[^<]*</time>\s*)?<a href="{date}\.html">', catalog):
            continue
        source = script.read_bytes()
        ident = "in-depth-" + date
        source_hash = digest(source)
        if date in backfill:
            entry = backfill[date]
            if (entry.get("script") != script.name or entry.get("script_sha256") != source_hash
                    or entry.get("chapter_sha256") != digest(chapter.read_bytes())
                    or entry.get("verification") != "V1"
                    or not re.fullmatch(DATE_PATTERN, entry.get("review_date", ""))):
                print(f"Held {ident}: historical chapter or script differs from the authorized manifest")
                continue
        if existing_record(dist, index.get(ident, {}), source_hash, date):
            continue
        try:
            paragraphs, level = spoken_paragraphs(source)
        except ValueError as error:
            print(f"Held {ident}: {error}")
            continue
        title = re.search(r"<h1>([^<]+)</h1>", chapter.read_text(encoding="utf-8"))
        if not title:
            raise ValueError(f"Missing chapter title: {ident}")
        yield ident, date, title[1], source_hash, paragraphs, level


def render_mp3(engine, paragraphs, output):
    import numpy as np
    import soundfile as sf

    chunks, rate = [], None
    for paragraph in paragraphs:
        audio, sample_rate = engine.create(paragraph, voice=VOICE, speed=0.97, lang="en-us")
        if not len(audio) or not np.isfinite(audio).all() or not np.any(audio):
            raise ValueError("Invalid speech samples")
        if rate is not None:
            if rate != sample_rate:
                raise ValueError("Inconsistent speech sample rate")
            chunks.append(np.zeros(round(rate * 0.42), dtype=np.float32))
        rate = sample_rate
        chunks.append(audio)
    wav = output.with_suffix(".wav")
    sf.write(wav, np.concatenate(chunks), rate, subtype="PCM_16")
    subprocess.run(["ffmpeg", "-v", "error", "-xerror", "-i", str(wav), "-c:a", "libmp3lame",
                    "-b:a", "96k", str(output)], check=True)
    subprocess.run(["ffmpeg", "-v", "error", "-xerror", "-i", str(output), "-f", "null", "-"], check=True)


def model_from_cache(cache):
    from kokoro_onnx import Kokoro
    import onnxruntime as ort

    options = ort.SessionOptions()
    options.intra_op_num_threads = 2
    options.inter_op_num_threads = 1
    session = ort.InferenceSession(str(cache / "kokoro.onnx"), sess_options=options,
                                   providers=["CPUExecutionProvider"])
    return Kokoro.from_session(session, str(cache / "voices.bin"))


def main():
    from html import unescape

    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dist", default=Path("dist"), type=Path)
    parser.add_argument("--model-cache", type=Path)
    parser.add_argument("--plan", action="store_true")
    parser.add_argument("--smoke", action="store_true")
    args = parser.parse_args()
    audio = args.dist / "audio"
    index_path = audio / "in-depth-index.json"
    index = json.loads(index_path.read_text(encoding="utf-8")) if index_path.exists() else {}
    existing = json.loads((audio / "index.json").read_text(encoding="utf-8")) | index
    today = datetime.now(ZoneInfo("America/New_York")).date().isoformat()
    jobs = list(plan(args.dist, existing, today))
    if args.plan:
        import os
        output = os.getenv("GITHUB_OUTPUT")
        if output:
            with Path(output).open("a", encoding="utf-8") as stream:
                stream.write(f"pending={'true' if jobs else 'false'}\n")
        print(f"{len(jobs)} approved In-Depth chapter(s) pending")
        return
    if not jobs and not args.smoke:
        return
    if not args.model_cache:
        parser.error("--model-cache is required to render")
    engine = model_from_cache(args.model_cache)
    with TemporaryDirectory(dir=index_path.parent) as temp:
        temp = Path(temp)
        if args.smoke:
            render_mp3(engine, ["All Medicine In Depth. Kokoro narration system check."], temp / "smoke.mp3")
            print("Kokoro CPU synthesis and MP3 decode succeeded")
            return
        staged = []
        historical = backfill_entries(args.dist / "in-depth", today)
        for ident, date, title, source_hash, paragraphs, level in jobs:
            track = temp / (ident + ".mp3")
            render_mp3(engine, paragraphs, track)
            audio_hash = digest(track.read_bytes())
            name = ident + "-" + audio_hash[:16] + ".mp3"
            index[ident] = {
                "file": "audio/" + name, "date": date, "type": "In-Depth", "title": unescape(title),
                "source_sha256": source_hash, "audio_sha256": audio_hash, "provider": "Kokoro",
                "voice": VOICE, "publication_status": "approved",
                "verification": {"level": level, "review_date": historical.get(date, {}).get("review_date", date), "reviewer": "See narration script"},
            }
            staged.append((track, index_path.parent / name))
            print(f"Rendered and verified {ident}")
        staged_index = temp / "index.json"
        staged_index.write_text(json.dumps(index, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        for source, target in staged:
            source.replace(target)
        staged_index.replace(index_path)


if __name__ == "__main__":
    main()
