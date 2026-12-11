"""Generate one approved original music track. No retries or publication."""
import argparse
import json
import os
import pathlib
import subprocess
import urllib.request
import urllib.error

PROMPT = """Original five-minute instrumental lo-fi jazz-hop for a quiet medical research library. Warm electric piano, mellow jazz harmonies, upright bass, brushed hip-hop drums, subtle vinyl texture and muted guitar. Approximately 82 BPM with humanized swing. Intimate introduction, gradual groove, contrasting melodic sections, atmospheric breakdown and gentle outro. Consistent soft dynamics for spoken narration. No vocals, speech, recognizable melodies, existing samples or artist imitation. Professional stereo production."""
def main():
    p = argparse.ArgumentParser()
    p.add_argument("--approve", action="store_true")
    p.add_argument("--output-dir", required=True)
    args = p.parse_args()
    if not args.approve:
        p.error("Explicit generation approval required")
    key = os.environ.get("ELEVENLABS_API_KEY")
    if not key:
        p.error("ELEVENLABS_API_KEY not configured")
    out = pathlib.Path(args.output_dir).resolve()
    out.mkdir(parents=True, exist_ok=True, mode=0o700)
    # Reserve the request before sending it; ambiguous failures must not be retried.
    marker = out / "request-001-attempted.json"
    with marker.open("x") as f:
        json.dump({"duration_ms":300000,"model":"music_v2_5","estimated_usd":0.75,"publication":"review-only"}, f)
    body = json.dumps({"prompt":PROMPT,"music_length_ms":300000,"model_id":"music_v2_5","force_instrumental":True}).encode()
    req = urllib.request.Request("https://api.elevenlabs.io/v1/music?output_format=mp3_44100_128", data=body, headers={"xi-api-key":key,"Content-Type":"application/json","Accept":"audio/mpeg"}, method="POST")
    # Do not follow redirects with credentials or repeat a POST.
    class NoRedirect(urllib.request.HTTPRedirectHandler):
        def redirect_request(self, req, fp, code, msg, headers, newurl):
            return None
    opener = urllib.request.build_opener(NoRedirect)
    try:
        with opener.open(req, timeout=900) as response:
            audio = response.read(30_000_001)
    except urllib.error.HTTPError as e:
        raise SystemExit(f"Music request failed (HTTP {e.code}); do not retry automatically.")
    if not audio or len(audio)>30_000_000:
        raise SystemExit("Invalid audio size; no automatic retry.")
    target = out / "midnight-at-the-library.mp3"
    with target.open("xb") as f:
        f.write(audio)
    subprocess.run(["ffmpeg","-v","error","-i",str(target),"-f","null","-"],check=True)
    duration = float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","default=noprint_wrappers=1:nokey=1",str(target)],text=True))
    if not 285 <= duration <= 315:
        raise SystemExit(f"Unexpected duration {duration:.1f}s; retain for review, do not retry.")
    print(f"Validated {duration:.1f}s MP3; review only.")
if __name__ == "__main__":
    main()
