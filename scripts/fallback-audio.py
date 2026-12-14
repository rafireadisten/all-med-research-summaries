"""Always archive offline audio independently; prefer a matching premium recording on the main site."""
import hashlib
import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "audio_engine"))
from full_text import eligible_dates, validate_mp3, narration_for_day, HUMANIZED_START
from engine import write_index

PROVIDER = "eSpeak NG (offline fallback)"
VOICE = "en-us"
RATE = "155"
VERSION = "offline-full-text-v1"

def digest(data):
    return hashlib.sha256(data).hexdigest()

def speech(source):
    source = re.sub(r'^\s{0,3}#{1,6}\s+', '', source, flags=re.M)
    source = re.sub(r'\[([^\]\n]+)\]\((https?://[^\s)]+)\)', r'\1', source)
    source = re.sub(r'https?://[^\s<>]+', '', source)
    source = source.replace('**', '').strip()
    return (
        "All Medicine. Backup computer-generated narration of the AI-written evidence brief. "
        "Publication approval does not imply independent clinical review.\n\n"
        + source + "\n\nReference source links for all cited and reviewed articles "
        "are available in the AI-written brief text.\n"
    )

def synthesize(script, target):
    with tempfile.TemporaryDirectory(dir=target.parent) as tmp:
        tmp = Path(tmp)
        txt, wav, mp3 = tmp/"speech.txt", tmp/"speech.wav", tmp/"speech.mp3"
        txt.write_text(script, encoding="utf-8")
        subprocess.run(["espeak-ng", "-v", VOICE, "-s", RATE, "-f", str(txt), "-w", str(wav)], check=True)
        subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-xerror", "-i", str(wav),
                        "-map", "0:a:0", "-ac", "1", "-ar", "22050", "-c:a", "libmp3lame",
                        "-b:a", "48k", str(mp3)], check=True)
        validate_mp3(mp3)
        duration = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries",
                        "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", str(mp3)], text=True))
        if not duration > 0 or mp3.stat().st_size == 0:
            raise ValueError("Empty fallback recording")
        mp3.replace(target)
        return duration

def valid_record(root, record, source_hash):
    filename = record.get("file", "")
    if (record.get("source_sha256") != source_hash
        or record.get("publication_status") != "approved"
        or not re.fullmatch(r"audio/[\w-]+-[a-f0-9]{16}\.mp3", filename)):
        return False
    path = root/"dist"/filename
    if not path.is_file() or not path.stat().st_size:
        return False
    checksum = record.get("audio_sha256")
    return not checksum or digest(path.read_bytes()) == checksum

def run(root=ROOT, generator=synthesize):
    out = root/"dist/audio"
    out.mkdir(parents=True, exist_ok=True)
    index = out/"index.json"
    backup_index = out/"backup-index.json"
    records = json.loads(index.read_text(encoding="utf-8"))
    backups = json.loads(backup_index.read_text(encoding="utf-8")) if backup_index.exists() else {}
    errors = []
    for day in sorted(eligible_dates(root), reverse=True):
        blob = (root/"dist/briefs"/f"{day}.txt").read_bytes()
        source_hash = digest(blob)
        current = records.get(day, {})
        backup = backups.get(day, {})
        try:
            script = (narration_for_day(day, blob.decode("utf-8")) if day >= HUMANIZED_START else speech(blob.decode("utf-8")))
            fingerprint = digest(json.dumps([VERSION, source_hash, script, VOICE, RATE], ensure_ascii=False).encode())
            target = out/f"{day}-fallback-{fingerprint[:16]}.mp3"
            if not (backup.get("provider") == PROVIDER and backup.get("fingerprint") == fingerprint
                    and valid_record(root, backup, source_hash)):
                if (current.get("provider") == PROVIDER and current.get("fingerprint") == fingerprint
                        and valid_record(root, current, source_hash)):
                    backup = dict(current)
                    validate_mp3(root/"dist"/backup["file"])
                    backup["audio_sha256"] = digest((root/"dist"/backup["file"]).read_bytes())
                else:
                    duration = generator(script, target)
                    backup = {
                        "file": "audio/"+target.name,
                        "fingerprint": fingerprint,
                        "source_sha256": source_hash,
                        "audio_sha256": digest(target.read_bytes()),
                        "provider": PROVIDER,
                        "publication_status": "approved",
                        "narration_mode": ("offline-fallback-humanized" if day >= HUMANIZED_START else "offline-fallback-full-text"),
                        "duration_seconds": round(duration, 2)
                    }
                backups[day] = backup
                write_index(backup_index, backups)
                print("Archived independent offline backup:", day, backup["file"])
            else:
                print("Backup already available:", day)
            if not valid_record(root, current, source_hash) or current.get("provider") == PROVIDER:
                if current != backup:
                    records[day] = backup
                    write_index(index, records)
        except Exception as exc:
            errors.append(day)
            print(f"Backup failed for {day}: {type(exc).__name__}: {exc}", file=sys.stderr)
    if errors:
        raise RuntimeError("Backup incomplete for: " + ", ".join(errors))

if __name__ == "__main__":
    run()
