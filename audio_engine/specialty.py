"""Bounded specialty synthesis using the existing ElevenLabs account."""
import argparse, hashlib, json, os, re, shutil, subprocess, sys, tempfile
from pathlib import Path
from engine import generate, narration_limits, write_index, mp3_duration
from full_text import split_speech, record_full_text, validate_mp3, REFERENCE_CLOSE

ROOT = Path(__file__).resolve().parents[1]
MODEL = "eleven_flash_v2_5"
VOICE_BACKUP = "en-us"
BACKUP_PROVIDER = "eSpeak NG (offline fallback)"
VERSION = "specialty-v1"
ID = re.compile(r"departmental-\d{4}-\d{2}-\d{2}-[a-z0-9-]+")
def sha(data):
    return hashlib.sha256(data).hexdigest()

def load_jobs(root):
    queue = json.loads((root/"audio_engine/specialty-queue.json").read_text())
    seen = set()
    jobs = []
    for item in queue["entries"]:
        ident = item["id"]
        if not ID.fullmatch(ident) or ident in seen or ident[13:23] != item["date"]:
            raise ValueError("Invalid or duplicate departmental ID: "+ident)
        seen.add(ident)
        if item["source"] != "briefs/"+ident+".md" or item["script"] != "specialty-narrations/"+ident+".txt":
            raise ValueError("Unexpected departmental path: "+ident)
        source = (root/"dist"/item["source"]).read_bytes()
        if item["status"] != "validated":
            print("HOLD — awaiting validated narration:", ident)
            continue
        if sha(source) != item["source_sha256"]:
            print("HOLD — written source changed:", ident)
            continue
        text = source.decode("utf-8").replace("**","")
        if not re.search(r"(?m)^Publication approval: AUTO-APPROVED\s*$",text) or re.search(r"(?mi)^Publication approval: HOLD\b",text):
            print("HOLD — written approval missing:", ident)
            continue
        script = (root/"audio_engine"/item["script"]).read_text().strip()
        if sha(script.encode()) != item["script_sha256"]:
            print("HOLD — script changed:", ident)
            continue
        verify = item.get("verification",{})
        if verify.get("level") not in {"V1","V2","V3","V4"} or not all(verify.get(k) for k in ("source_access","review_date","reviewer","references")):
            raise ValueError("Missing verification: "+ident)
        if not item.get("script_review") or not script.startswith("Audio draft.") or not re.search(r"(?i)\bAI\b",script[:600]):
            raise ValueError("Missing script review or spoken disclosure: "+ident)
        if re.search(r"https?://|www\.|10\.\d{4,9}/|\b(?:p\s*[<=>]|(?:95|99)\s*%\s*CI|(?:HR|OR|RR)\s*[=:])",script,re.I):
            raise ValueError("Written-only statistical notation or URL: "+ident)
        if re.search(r"(?i)(?:references?|source links?)\s+(?:are available|are listed|can be found)",script):
            raise ValueError("Duplicate reference notice: "+ident)
        if len(script.split()) > 2100 or len(script) > 12600:
            print("HOLD — exceeds 15-minute script budget:", ident)
            continue
        jobs.append((item,script+"\n\n"+REFERENCE_CLOSE))
    if queue.get("pilot_authorized") is not True or len(jobs) > 6 or sum(len(script) for _,script in jobs) > 90000:
        raise ValueError("Six-edition pilot authorization or character cap failed")
    return jobs

def inspect_audio(target):
    validate_mp3(target)
    seconds = mp3_duration(target)
    if not 0 < seconds <= 1800 or target.stat().st_size == 0:
        raise ValueError("Empty or grossly overlong audio")
    p = subprocess.run(["ffmpeg","-nostdin","-i",str(target),"-af","volumedetect","-f","null","-"],capture_output=True,text=True,check=True)
    m = re.search(r"max_volume:\s*(-?[\d.]+|-\s*inf)\s*dB",p.stderr)
    if not m or "inf" in m.group(1) or float(m.group(1)) < -50:
        raise ValueError("Silent or near-silent audio")
    return round(seconds,2)

def offline(script,target):
    with tempfile.TemporaryDirectory(dir=target.parent) as d:
        txt,wav,mp3=[Path(d)/x for x in ("script.txt","speech.wav","speech.mp3")]
        txt.write_text(script)
        subprocess.run(["espeak-ng","-v",VOICE_BACKUP,"-s","155","-f",str(txt),"-w",str(wav)],check=True)
        subprocess.run(["ffmpeg","-nostdin","-v","error","-xerror","-i",str(wav),"-ac","1","-ar","22050","-b:a","48k",str(mp3)],check=True)
        inspect_audio(mp3)
        mp3.replace(target)

def record(item,script,fp,target,provider,duration):
    return {"file":"audio/"+target.name,"fingerprint":fp,"source_sha256":item["source_sha256"],
            "script_sha256":sha(script.encode()),"audio_sha256":sha(target.read_bytes()),
            "provider":provider,"publication_status":"draft","verification":item["verification"],
            "date":item["date"],"type":"Departmental weekly","department":item["department"],
            "title":item["title"],"duration_seconds":duration,"narration_mode":"specialty-pilot",
            "duration_status":"target_met" if 780 <= duration <= 960 else "outside_target"}

def run(root=ROOT,check_only=False,primary_enabled=True,backup_enabled=True,synth=generate):
    jobs=load_jobs(root)
    print("Eligible scripts:",len(jobs))
    if check_only and len(jobs) != 6:
        raise ValueError("Expected exactly six eligible pilot scripts")
    if check_only or not jobs:
        return
    out=root/"dist/audio"
    out.mkdir(parents=True,exist_ok=True)
    primary_path=out/"index.json"
    backup_path=out/"backup-index.json"
    primary=json.loads(primary_path.read_text())
    backup=json.loads(backup_path.read_text()) if backup_path.exists() else {}
    chunk,budget=narration_limits()
    voice=os.getenv("ELEVENLABS_VOICE_ID","")
    def current(index,item,fp,target):
        row=index.get(item["id"],{})
        return row.get("fingerprint")==fp and target.is_file() and row.get("audio_sha256")==sha(target.read_bytes())
    # Independent fallback is never labeled GPT or ElevenLabs.
    if backup_enabled:
        for item,script in jobs:
            fp=sha(json.dumps([VERSION,item["source_sha256"],script,BACKUP_PROVIDER,VOICE_BACKUP,155]).encode())
            target=out/(item["id"]+"-fallback-"+fp[:16]+".mp3")
            if current(backup,item,fp,target):
                continue
            offline(script,target)
            backup[item["id"]]=record(item,script,fp,target,BACKUP_PROVIDER,inspect_audio(target))
            write_index(backup_path,backup)
    if not primary_enabled:
        return
    if not re.fullmatch(r"[A-Za-z0-9_-]+",voice) or not os.getenv("ELEVENLABS_API_KEY"):
        raise ValueError("Existing ElevenLabs credentials unavailable")
    for item,script in jobs:
        fp=sha(json.dumps([VERSION,item["source_sha256"],script,voice,MODEL,chunk]).encode())
        target=out/(item["id"]+"-"+fp[:16]+".mp3")
        if current(primary,item,fp,target):
            continue
        progress=out/".narration-progress"/fp
        budget,complete=record_full_text(split_speech(script,chunk),target,progress,budget,lambda part:synth(part,voice,MODEL))
        if not complete:
            print("Resumable specialty job pending:",item["id"])
            break
        duration=inspect_audio(target)
        primary[item["id"]]=record(item,script,fp,target,"ElevenLabs",duration)
        write_index(primary_path,primary)
        shutil.rmtree(progress)
        print("Generated specialty:",item["id"],duration)
if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--check",action="store_true")
    parser.add_argument("--backup-only",action="store_true")
    parser.add_argument("--primary-only",action="store_true")
    args=parser.parse_args()
    run(check_only=args.check,primary_enabled=not args.backup_only,backup_enabled=not args.primary_only)
