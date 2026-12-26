"""AM Voice v0.1: local experimental TTS adapter, not production-approved."""
import argparse
import hashlib
import json
import math
import os
from pathlib import Path
import subprocess
import tempfile
import time
import wave

RATE = 24000
MODEL = "hexgrad/Kokoro-82M"

def sha(path):
    h = hashlib.sha256()
    with path.open("rb") as f:
        for block in iter(lambda: f.read(1024 * 1024), b""):
            h.update(block)
    return h.hexdigest()

def synthesize(text, wav_path, voice="af_heart", speed=1.0):
    # No implicit network downloads. Provision model weights separately.
    os.environ["HF_HUB_OFFLINE"] = "1"
    os.environ["TRANSFORMERS_OFFLINE"] = "1"
    import numpy as np
    from kokoro import KPipeline
    pipeline = KPipeline(lang_code="a", device="cpu")
    samples = 0
    with wave.open(str(wav_path), "wb") as out:
        out.setnchannels(1)
        out.setsampwidth(2)
        out.setframerate(RATE)
        for _, _, audio in pipeline(text, voice=voice, speed=speed):
            if hasattr(audio, "detach"):
                audio = audio.detach().cpu().numpy()
            data = np.asarray(audio, dtype=np.float32).reshape(-1)
            if not len(data) or not np.isfinite(data).all():
                raise ValueError("Empty or nonfinite synthesis segment")
            if float(np.max(np.abs(data))) > 1.05:
                raise ValueError("Unexpected clipping")
            out.writeframes((np.clip(data, -1, 1) * 32767).astype("<i2").tobytes())
            samples += len(data)
    if not samples:
        raise ValueError("No audio generated")

def run(source, target, voice="af_heart", speed=1.0, adapter=synthesize):
    source, target = Path(source), Path(target)
    if not math.isfinite(speed) or not .75 <= speed <= 1.25:
        raise ValueError("Speed outside prototype range")
    if target.suffix.lower() != ".mp3":
        raise ValueError("Target must be MP3")
    if target.exists() or target.with_suffix(".json").exists():
        raise FileExistsError("Choose an unused output path")
    text = source.read_text(encoding="utf-8").strip()
    if not text:
        raise ValueError("Empty input")
    target.parent.mkdir(parents=True, exist_ok=True)
    start = time.monotonic()
    with tempfile.TemporaryDirectory(dir=target.parent) as d:
        wav, mp3 = Path(d)/"speech.wav", Path(d)/"speech.mp3"
        adapter(text, wav, voice, speed)
        with wave.open(str(wav), "rb") as audio:
            duration = audio.getnframes()/audio.getframerate()
        if duration <= 0:
            raise ValueError("No decoded audio duration")
        subprocess.run(["ffmpeg","-nostdin","-v","error","-xerror","-i",str(wav),
                        "-c:a","libmp3lame","-b:a","64k",str(mp3)],check=True)
        subprocess.run(["ffmpeg","-nostdin","-v","error","-xerror","-i",str(mp3),
                        "-f","null","-"],check=True)
        elapsed = time.monotonic()-start
        report = {"status":"experimental", "model":MODEL, "voice":voice,
                  "speed":speed, "source_sha256":sha(source), "audio_sha256":sha(mp3),
                  "duration_seconds":round(duration,3), "elapsed_seconds":round(elapsed,3),
                  "real_time_factor":round(elapsed/duration,3),
                  "model_weight_checksum":None, "clinical_listening_review":"pending"}
        manifest = Path(d)/"report.json"
        manifest.write_text(json.dumps(report,indent=2)+"\n",encoding="utf-8")
        mp3.replace(target)
        manifest.replace(target.with_suffix(".json"))
    return report

if __name__ == "__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source",type=Path)
    parser.add_argument("output",type=Path)
    parser.add_argument("--voice",default="af_heart")
    parser.add_argument("--speed",type=float,default=1.0)
    args=parser.parse_args()
    print(json.dumps(run(args.source,args.output,args.voice,args.speed),indent=2))
