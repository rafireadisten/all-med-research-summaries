"""Generate approved narration only; never modify written briefs."""
import hashlib, json, os, re, subprocess, tempfile, urllib.request, urllib.error
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
def digest(data):
    return hashlib.sha256(data).hexdigest()

def run(root=ROOT, synth=None):
    queue = json.loads((root/'audio_engine/approved.json').read_text())
    out = root/'dist/audio'
    out.mkdir(parents=True, exist_ok=True)
    index = out/'index.json'
    records = json.loads(index.read_text())
    voice = os.getenv('ELEVENLABS_VOICE_ID', '')
    model = 'eleven_flash_v2_5'
    budget = min(5000, int(os.getenv('AUDIO_MAX_CHARS', '5000')))
    if budget < 1:
        raise ValueError('AUDIO_MAX_CHARS must be positive')
    # Validate every approval before making any billable requests.
    for item in queue:
        if item.get('approved') is not True:
            continue
        if not re.fullmatch(r'[a-zA-Z0-9_-]{1,80}', item['id']):
            raise ValueError('Invalid brief ID')
        source = (root/'dist/briefs'/item['source']).resolve()
        if source.parent != (root/'dist/briefs').resolve():
            raise ValueError('Invalid source')
        if digest(source.read_bytes()) != item['source_sha256']:
            raise ValueError('Source changed; review again')
        if not isinstance(item.get('narration'), str) or not item['narration'].strip():
            raise ValueError('Empty narration')
    generated = 0
    for item in queue:
        if item.get('approved') is not True:
            continue
        ident = item['id']
        if not re.fullmatch(r'[a-zA-Z0-9_-]{1,80}', ident):
            raise ValueError('Invalid brief ID')
        source = (root/'dist/briefs'/item['source']).resolve()
        if source.parent != (root/'dist/briefs').resolve():
            raise ValueError('Invalid source')
        if digest(source.read_bytes()) != item['source_sha256']:
            raise ValueError('Source changed; review again')
        script = item['narration']
        if not isinstance(script, str) or not script.strip():
            raise ValueError('Empty narration')
        fingerprint = digest(json.dumps([item['source_sha256'], script, voice, model], ensure_ascii=False).encode())
        filename = ident+'-'+fingerprint[:16]+'.mp3'
        target = out/filename
        if records.get(ident, {}).get('fingerprint') == fingerprint and target.is_file():
            print('Already generated:', ident)
            continue
        if len(script) > budget:
            print('Deferred:', ident)
            continue
        if not re.fullmatch(r'[a-zA-Z0-9_-]+', voice):
            raise ValueError('Set ELEVENLABS_VOICE_ID')
        if synth is None and not os.getenv('ELEVENLABS_API_KEY'):
            raise ValueError('Set ELEVENLABS_API_KEY')
        budget -= len(script)
        data = (synth or generate)(script, voice, model)
        with tempfile.NamedTemporaryFile(dir=out, suffix='.mp3', delete=False) as tmp:
            tmp.write(data)
            temp = Path(tmp.name)
        try:
            subprocess.run(['ffmpeg','-v','error','-xerror','-i',str(temp),'-f','null','-'],check=True)
            temp.replace(target)
        finally:
            temp.unlink(missing_ok=True)
        records[ident] = {'file':'audio/'+filename,'fingerprint':fingerprint,'source_sha256':item['source_sha256'],'provider':'ElevenLabs'}
        pending = index.with_suffix('.tmp')
        pending.write_text(json.dumps(records, indent=2)+'\n')
        pending.replace(index)
        generated += 1
        print('Generated:', ident)
    print('Audio run complete:', generated, 'new recording(s)')

def generate(text, voice, model):
    req = urllib.request.Request('https://api.elevenlabs.io/v1/text-to-speech/'+voice+'?output_format=mp3_44100_128',
        data=json.dumps({'text':text,'model_id':model}).encode(),
        headers={'xi-api-key':os.environ['ELEVENLABS_API_KEY'],'Content-Type':'application/json','Accept':'audio/mpeg'})
    try:
        with urllib.request.urlopen(req, timeout=120) as response:
            if response.headers.get_content_type() != 'audio/mpeg':
                raise ValueError('Unexpected audio response')
            return response.read(20_000_001)
    except urllib.error.HTTPError as exc:
        try:
            detail = json.loads(exc.read(8192)).get('detail', {})
            status = detail.get('status', 'unknown')
            message = str(detail.get('message', ''))
        except (ValueError, AttributeError):
            status = 'unknown'
            message = 'No structured error details'
        for value in (os.getenv('ELEVENLABS_API_KEY', ''), voice, text):
            if value:
                message = message.replace(value, '[REDACTED]')
                status = str(status).replace(value, '[REDACTED]')
        raise RuntimeError(
            f'ElevenLabs HTTP {exc.code}: '
            f'{json.dumps(str(status)[:100])} — '
            f'{json.dumps(message[:500])}'
        ) from None

if __name__ == '__main__':
    run()
