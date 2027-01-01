"""Generate reviewed recordings or explicitly labeled audio drafts."""
import hashlib, json, os, re, shutil, subprocess, urllib.request, urllib.error
from pathlib import Path
from full_text import eligible_dates, narration_for_day, HUMANIZED_START, split_speech, record_full_text, write_validated_audio

ROOT = Path(__file__).resolve().parents[1]
MAX_CHUNK_CHARS = 5_000
MAX_RUN_CHARS = 50_000


def narration_limits():
    # Preserve the legacy chunk boundary: it is part of each audio fingerprint.
    chunk_limit = min(MAX_CHUNK_CHARS, int(os.getenv('AUDIO_MAX_CHARS', str(MAX_CHUNK_CHARS))))
    if chunk_limit < 1:
        raise ValueError('AUDIO_MAX_CHARS must be positive')
    # GitHub Actions passes an empty string when its repository variable is unset.
    configured = os.getenv('AUDIO_RUN_MAX_CHARS')
    if not configured:
        return chunk_limit, chunk_limit
    try:
        budget = int(configured)
    except ValueError:
        raise ValueError('AUDIO_RUN_MAX_CHARS must be an integer') from None
    if not chunk_limit <= budget <= MAX_RUN_CHARS:
        raise ValueError(f'AUDIO_RUN_MAX_CHARS must be between {chunk_limit} and {MAX_RUN_CHARS}')
    return chunk_limit, budget

def digest(data):
    return hashlib.sha256(data).hexdigest()

def publication_status(item):
    if item.get('approved') is True:
        return 'reviewed'
    if item.get('release_as_draft') is not True:
        return None
    verification = item.get('verification') or {}
    if verification.get('level') not in {'V0','V1','V2','V3','V4'} or not all(
        verification.get(key) for key in ('source_access','review_date','reviewer')
    ) or not isinstance(verification.get('references'),list):
        raise ValueError('Audio drafts need verification metadata')
    script = item.get('narration')
    if not isinstance(script,str) or not script.lower().startswith('audio draft.') or f"Verification: {verification['level']}" not in script:
        raise ValueError('Audio drafts need a spoken draft label and verification level')
    return 'draft'

def narration_script(item, root):
    script = item.get('narration')
    if isinstance(script, str) and script.strip():
        return script
    relative = item.get('narration_file')
    if not isinstance(relative, str) or not re.fullmatch(r'monthly/\d{4}-\d{2}/narration\.txt', relative):
        raise ValueError('Empty narration')
    source = (root / 'dist' / relative).resolve()
    monthly = (root / 'dist' / 'monthly').resolve()
    if monthly not in source.parents:
        raise ValueError('Invalid narration file')
    return source.read_text().strip()

def mp3_duration(path):
    result = subprocess.run(
        ['ffprobe', '-v', 'error', '-show_entries', 'format=duration',
         '-of', 'default=noprint_wrappers=1:nokey=1', str(path)],
        check=True, capture_output=True, text=True,
    )
    return float(result.stdout.strip())

def run(root=ROOT, synth=None):
    queue = json.loads((root/'audio_engine/approved.json').read_text())
    out = root/'dist/audio'
    out.mkdir(parents=True, exist_ok=True)
    index = out/'index.json'
    records = json.loads(index.read_text())
    voice = os.getenv('ELEVENLABS_VOICE_ID', '')
    model = 'eleven_flash_v2_5'
    chunk_limit, budget = narration_limits()
    # Validate all eligible records before making any billable requests.
    dates = eligible_dates(root)
    full_items = []
    for day in dates:
        blob = (root/'dist/briefs'/f'{day}.txt').read_bytes()
        full_items.append((day, digest(blob), narration_for_day(day, blob.decode('utf-8'))))
    pending_items = []
    for item in queue:
        if any(re.search(r"research[-_ ]bite", str(item.get(key, "")), re.I)
               for key in ("id", "type", "source", "narration_file")):
            print("Skipped Research Bite: Kokoro only")
            continue
        # In-Depth scripts are reserved for the Kokoro runner, including inline queue entries.
        if any(re.search(r"in[-_ ]?depth", str(item.get(key, "")), re.I)
               for key in ("id", "type", "source", "narration_file")):
            print("Skipped In-Depth entry: Kokoro only")
            continue
        status = publication_status(item)
        if status is None or item.get('id') in dates:
            continue
        if not re.fullmatch(r'[a-zA-Z0-9_-]{1,80}', item['id']):
            raise ValueError('Invalid brief ID')
        source = (root/'dist/briefs'/item['source']).resolve()
        if source.parent != (root/'dist/briefs').resolve():
            raise ValueError('Invalid source')
        if digest(source.read_bytes()) != item['source_sha256']:
            raise ValueError('Source changed; review again')
        narration_script(item, root)
        pending_items.append((item,status))
    def synthesize(script):
        if not re.fullmatch(r'[a-zA-Z0-9_-]+', voice):
            raise ValueError('Set ELEVENLABS_VOICE_ID')
        if synth is None and not os.getenv('ELEVENLABS_API_KEY'):
            raise ValueError('Set ELEVENLABS_API_KEY')
        return (synth or generate)(script, voice, model)

    generated = 0
    pending_primary = False
    for ident, source_hash, script in full_items:
        fingerprint = digest(json.dumps(
            [('humanized-v1' if ident >= HUMANIZED_START else 'full-text-v1'), source_hash, script, voice, model, chunk_limit],
            ensure_ascii=False,
        ).encode())
        filename = ident+'-'+fingerprint[:16]+'.mp3'
        target = out/filename
        progress = out/'.narration-progress'/fingerprint
        record = {'file':'audio/'+filename, 'fingerprint':fingerprint,
                  'source_sha256':source_hash, 'provider':'ElevenLabs',
                  'publication_status':'approved', 'narration_mode':('humanized-summary' if ident >= HUMANIZED_START else 'full-text')}
        if records.get(ident) == record and target.is_file():
            print('Already generated:', ident)
            continue
        budget, complete = record_full_text(
            split_speech(script, chunk_limit), target, progress, budget, synthesize,
        )
        if not complete:
            pending_primary = True
            print('Full text pending:', ident)
            break
        records[ident] = record
        write_index(index, records)
        shutil.rmtree(progress)
        generated += 1
        print('Generated full text:', ident)
    # Admit the archived October review last, once only. Leave current releases
    # and their character budget untouched if the archive is missing or stale.
    def with_october_review():
        yield from pending_items
        manifest = root/'audio_engine/october-2026.json'
        key = '2026-10-monthly'
        if (pending_primary or budget <= 0 or key in records or not manifest.is_file()
                or any(item.get('id') == key for item in queue)):
            return
        try:
            item = json.loads(manifest.read_text())
            if (not isinstance(item, dict) or item.get('id') != key
                    or item.get('source') != '2026-10-monthly-review.md'
                    or item.get('narration_file') != 'monthly/2026-10/narration.txt'
                    or item.get('approved') is not True or item.get('long_form') is not True
                    or item.get('max_duration_seconds') != 3000
                    or 'narration' in item
                    or digest((root/'dist/briefs'/item['source']).read_bytes()) != item.get('source_sha256')
                    or digest((root/'dist'/item['narration_file']).read_bytes()) != item.get('script_sha256')):
                raise ValueError('October review manifest mismatch')
            narration_script(item, root)
        except (OSError, ValueError) as exc:
            print('October review held:', exc)
            return
        yield item, publication_status(item)

    for item,status in with_october_review():
        ident = item['id']
        if not re.fullmatch(r'[a-zA-Z0-9_-]{1,80}', ident):
            raise ValueError('Invalid brief ID')
        source = (root/'dist/briefs'/item['source']).resolve()
        if source.parent != (root/'dist/briefs').resolve():
            raise ValueError('Invalid source')
        if digest(source.read_bytes()) != item['source_sha256']:
            raise ValueError('Source changed; review again')
        script = narration_script(item, root)
        fingerprint = digest(json.dumps([item['source_sha256'], script, voice, model], ensure_ascii=False).encode())
        filename = ident+'-'+fingerprint[:16]+'.mp3'
        target = out/filename
        record = {'file':'audio/'+filename,'fingerprint':fingerprint,'source_sha256':item['source_sha256'],
                  'provider':'ElevenLabs','publication_status':status}
        if status == 'draft':
            record['verification'] = item['verification']
        if item.get('long_form') is True and target.is_file():
            duration = mp3_duration(target)
            maximum = float(item.get('max_duration_seconds', 3000))
            if duration >= maximum:
                raise ValueError(f'{ident}: duration {duration:.2f}s must be below {maximum:.2f}s')
            record['duration_seconds'] = round(duration, 2)
            record['narration_mode'] = 'monthly-composite'
        if records.get(ident, {}).get('fingerprint') == fingerprint and target.is_file():
            print('Already generated:', ident)
            if records[ident] != record:
                records[ident] = record
                write_index(index, records)
            continue
        if item.get('long_form') is True:
            progress = out/'.narration-progress'/fingerprint
            budget, complete = record_full_text(
                split_speech(script, chunk_limit), target, progress, budget, synthesize,
            )
            if not complete:
                print('Long-form narration pending:', ident)
                break
            duration = mp3_duration(target)
            maximum = float(item.get('max_duration_seconds', 3000))
            if duration >= maximum:
                target.unlink(missing_ok=True)
                raise ValueError(f'{ident}: duration {duration:.2f}s must be below {maximum:.2f}s')
            record['duration_seconds'] = round(duration, 2)
            record['narration_mode'] = 'monthly-composite'
            shutil.rmtree(progress)
        elif len(script) > chunk_limit or len(script) > budget:
            pending_primary = True
            print('Deferred:', ident)
            continue
        else:
            budget -= len(script)
            write_validated_audio(target, synthesize(script))
        records[ident] = record
        write_index(index, records)
        generated += 1
        print('Generated:', ident)
    print('Audio run complete:', generated, 'new recording(s)')

def write_index(index, records):
    pending = index.with_suffix('.tmp')
    pending.write_text(json.dumps(records, indent=2)+'\n')
    pending.replace(index)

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
