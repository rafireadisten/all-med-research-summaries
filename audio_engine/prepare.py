"""Stage a reviewed narration candidate, without granting clinical approval."""
import argparse
import json
import re
from pathlib import Path
from engine import ROOT, digest


def stage(ident, source_name, script_path, root=ROOT):
    if not re.fullmatch(r'[a-zA-Z0-9_-]{1,80}', ident):
        raise ValueError('Invalid brief ID')
    source = (root/'dist/briefs'/source_name).resolve()
    if source.parent != (root/'dist/briefs').resolve():
        raise ValueError('Invalid source')
    narration = Path(script_path).read_text().strip()
    if not narration or len(narration) > 5000:
        raise ValueError('Narration must contain 1–5000 characters')
    path = root/'audio_engine/approved.json'
    queue = json.loads(path.read_text())
    if any(item['id'] == ident for item in queue):
        raise ValueError('ID already queued; edit its existing record and review again')
    queue.append(dict(id=ident, source=source_name, source_sha256=digest(source.read_bytes()),
                      narration=narration, approved=False))
    path.write_text(json.dumps(queue, indent=2, ensure_ascii=False)+'\n')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('id', help='Matching ID in dist/briefs.js')
    parser.add_argument('source', help='Filename under dist/briefs')
    parser.add_argument('script', type=Path, help='Plain-text narration file')
    args = parser.parse_args()
    stage(args.id, args.source, args.script)
    print('Narration staged with approved=false. Complete review before enabling it.')
