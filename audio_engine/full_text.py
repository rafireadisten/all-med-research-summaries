"""Prepare complete speech text and persist validated parts until a brief is ready."""
import json
import re
import shutil
import subprocess
import tempfile
from pathlib import Path

RELEASE_SCRIPT = Path(__file__).resolve().parents[1] / 'scripts/brief-release.mjs'
INTRO = (
    'Full text narration of the All Medicine evidence brief. '
    'Publication approval does not imply independent clinical review. '
    'Original source links are available in the written brief.'
)


def eligible_dates(root):
    if not (root / 'dist/briefs.js').is_file():
        return []
    result = subprocess.run(
        ['node', str(RELEASE_SCRIPT), str(root / 'dist')], check=True,
        capture_output=True, text=True,
    )
    return json.loads(result.stdout)


def speech_text(source):
    # Leave clinical words, numbers, and section order intact. Omit only URL
    # addresses and presentation markers; a Markdown link retains its label.
    source = re.sub(r'^\s{0,3}#{1,6}\s+', '', source, flags=re.M)
    source = re.sub(r'\[([^\]\n]+)\]\((https?://[^\s)]+)\)', r'\1', source)
    source = re.sub(r'https?://[^\s<>]+', 'source link in the written brief', source)
    return INTRO + '\n\n' + source.replace('**', '').strip()



# New editions carry an editorially checked, listener-friendly script in the
# approved TXT itself. Do not infer significance or round clinical data in code.
HUMANIZED_START = '2026-12-15'
AUDIO_BEGIN = 'BEGIN AUDIO NARRATION'
AUDIO_END = 'END AUDIO NARRATION'
REFERENCE_CLOSE = 'Reference source links for all cited and reviewed articles are available in the AI-written brief text.'

def narration_for_day(day, source):
    if day < HUMANIZED_START:
        return speech_text(source)
    lines = source.splitlines()
    if lines.count(AUDIO_BEGIN) != 1 or lines.count(AUDIO_END) != 1:
        raise ValueError(f'{day}: missing or duplicate approved audio narration block')
    begin, end = lines.index(AUDIO_BEGIN), lines.index(AUDIO_END)
    if begin >= end:
        raise ValueError(f'{day}: malformed audio narration block')
    body = '\n'.join(lines[begin+1:end]).strip()
    if not body:
        raise ValueError(f'{day}: empty audio narration block')
    if re.search(r'https?://|www\.|10\.\d{4,9}/|(?im:^\s*(?:Direct references|Verification|Exact quantitative data|All Med Influence Score|PICO-T)\s*:)', body, re.I):
        raise ValueError(f'{day}: written-only fields or URLs in audio narration')
    if re.search(r'\b(?:p\s*(?:value\s*)?[<>=≤≥]|confidence intervals?|(?:90|95|99)\s*%\s*CI|(?:adjusted\s+)?(?:HR|OR|RR)\s*[=:])', body, re.I):
        raise ValueError(f'{day}: detailed statistical notation in audio narration')
    if re.search(r'(?:references?|source links?|sources?)\s+(?:are available|can be found|can be reviewed|are listed)|(?:refer to|consult|see)\s+(?:the\s+)?(?:written|text)\s+brief\s+for\s+(?:the\s+)?(?:references|sources)', body, re.I):
        raise ValueError(f'{day}: repeated reference announcement in audio narration')
    return body + '\n\n' + REFERENCE_CLOSE


def split_speech(script, limit):
    if not script or limit < 1:
        raise ValueError('Expected narration and a positive character limit')
    chunks = []
    while len(script) > limit:
        prefix = script[:limit + 1]
        # Prefer section, line, sentence, and then word boundaries. Keep a
        # no-whitespace fallback so even a long token is never truncated.
        candidates = [prefix.rfind(sep, limit // 2) + (1 if sep == '. ' else 0)
                      for sep in ('\n\n', '\n', '. ', ' ')]
        cut = next((i for i in candidates if 0 < i <= limit), limit)
        chunks.append(script[:cut].rstrip())
        script = script[cut:].lstrip()
    if script:
        chunks.append(script)
    return chunks


def validate_mp3(path):
    subprocess.run(['ffmpeg', '-v', 'error', '-xerror', '-i', str(path),
                    '-f', 'null', '-'], check=True)


def write_validated_audio(target, data):
    with tempfile.NamedTemporaryFile(dir=target.parent, suffix='.mp3', delete=False) as tmp:
        tmp.write(data)
        path = Path(tmp.name)
    try:
        validate_mp3(path)
        path.replace(target)
    finally:
        path.unlink(missing_ok=True)


def record_full_text(chunks, target, progress, budget, synth):
    """Return the remaining budget and whether a complete MP3 was installed."""
    progress.mkdir(parents=True, exist_ok=True)
    names = [f'{i:05}.mp3' for i in range(len(chunks))]
    for name, chunk in zip(names, chunks):
        part = progress / name
        if part.is_file():
            continue
        if len(chunk) > budget:
            return budget, False
        write_validated_audio(part, synth(chunk))
        budget -= len(chunk)
    if len(names) == 1:
        shutil.copyfile(progress / names[0], target)
        return budget, True
    with tempfile.TemporaryDirectory(dir=target.parent) as temp:
        combined = Path(temp) / 'full.mp3'
        manifest = progress / 'parts.txt'
        manifest.write_text(''.join(f'file {name}\n' for name in names))
        subprocess.run(
            ['ffmpeg', '-nostdin', '-v', 'error', '-xerror', '-protocol_whitelist',
             'file', '-f', 'concat', '-safe', '1', '-i', str(manifest),
             '-c', 'copy', str(combined)],
            check=True,
        )
        validate_mp3(combined)
        combined.replace(target)
    return budget, True
