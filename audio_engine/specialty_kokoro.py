"""Single-edition Kokoro synthesis. No paid provider calls."""
import argparse, hashlib, json, os, re, subprocess, tempfile, time
from pathlib import Path
from full_text import REFERENCE_CLOSE

ROOT=Path(__file__).resolve().parents[1]
MODEL_REV="f3ff3571791e39611d31c381e3a41a3af07b4987"
HASHES={"config.json":"5abb01e2403b072bf03d04fde160443e209d7a0dad49a423be15196b9b43c17f","kokoro-v1_0.pth":"496dba118d1a58f5f3db2efc88dbdc216e0483fc89fe6e47ee1f2c53f18ad1e4","voices/af_heart.pt":"0ab5709b8ffab19bfd849cd11d98f75b60af7733253ad0d67b12382a102cb4ff"}
def digest(data): return hashlib.sha256(data).hexdigest()
def run(ident,modeldir):
    if not re.fullmatch(r"departmental-\d{4}-\d{2}-\d{2}-[a-z0-9-]+",ident): raise ValueError("Invalid edition")
    out=ROOT/"dist/audio"
    index=out/"index.json"
    rows=json.loads(index.read_text())
    if ident in rows: raise ValueError("Existing primary recording preserved")
    source=(ROOT/"dist/briefs"/(ident+".md")).read_bytes()
    script=(ROOT/"audio_engine/specialty-narrations"/(ident+".txt")).read_text().strip()
    queue=json.loads((ROOT/"audio_engine/specialty-queue.json").read_text())
    item=next(x for x in queue["entries"] if x["id"]==ident)
    if item["status"]!="validated" or item["source_sha256"]!=digest(source) or item["script_sha256"]!=digest(script.encode()): raise ValueError("Unvalidated or changed input")
    if not re.search(r"(?m)^Publication approval: AUTO-APPROVED\s*$",source.decode().replace("**","")): raise ValueError("Approval missing")
    if not item.get("script_review") or item.get("verification",{}).get("level") not in ("V1","V2","V3","V4") or not script.startswith("Audio draft.") or not re.search(r"\bAI\b",script[:600]): raise ValueError("Verification or disclosure missing")
    if len(script)>12600 or len(script.split())>2100: raise ValueError("Script exceeds budget")
    for name,expected in HASHES.items():
        if digest((modeldir/name).read_bytes())!=expected: raise ValueError("Model checksum mismatch")
    os.environ["HF_HUB_OFFLINE"]="1"
    os.environ["TRANSFORMERS_OFFLINE"]="1"
    import numpy as np
    import soundfile as sf
    from kokoro import KModel,KPipeline
    model=KModel(config=str(modeldir/"config.json"),model=str(modeldir/"kokoro-v1_0.pth"),disable_complex=True)
    pipeline=KPipeline(lang_code="a",model=model,device="cpu")
    spoken=script+"\n\n"+REFERENCE_CLOSE
    start=time.monotonic()
    chunks=[np.asarray(a) for _,_,a in pipeline(spoken,voice=str(modeldir/"voices/af_heart.pt"),speed=1.0) if a is not None]
    audio=np.concatenate(chunks)
    seconds=len(audio)/24000
    if audio.ndim!=1 or not np.isfinite(audio).all() or not 780<=seconds<=960 or np.max(np.abs(audio))<.003: raise ValueError("Audio validation failed")
    fp=digest((digest(source)+digest(spoken.encode())+MODEL_REV+"af_heart").encode())
    target=out/(ident+"-kokoro-"+fp[:16]+".mp3")
    with tempfile.TemporaryDirectory() as d:
        wav=Path(d)/"speech.wav"
        sf.write(wav,audio,24000,subtype="PCM_16")
        subprocess.run(["ffmpeg","-nostdin","-v","error","-i",str(wav),"-b:a","64k",str(target)],check=True)
        subprocess.run(["ffmpeg","-nostdin","-v","error","-xerror","-i",str(target),"-f","null","-"],check=True)
    rows[ident]=dict(file="audio/"+target.name,fingerprint=fp,source_sha256=digest(source),script_sha256=digest(spoken.encode()),audio_sha256=digest(target.read_bytes()),provider="Kokoro-82M",publication_status="draft",verification=item["verification"],date=item["date"],type="Departmental weekly",department=item["department"],title=item["title"],duration_seconds=round(seconds,2),duration_status="target_met",model_revision=MODEL_REV,inference_seconds=round(time.monotonic()-start,2),narration_mode="kokoro")
    index.write_text(json.dumps(rows,indent=2)+"\n")
if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("--edition",required=True)
    p.add_argument("--model",type=Path,required=True)
    a=p.parse_args()
    run(a.edition,a.model)
