import json
import os
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from engine import run
from full_text import eligible_dates, speech_text, split_speech


class TestFullText(unittest.TestCase):
    def fixture(self, root):
        for folder in ('audio_engine', 'dist/briefs', 'dist/audio'):
            (root / folder).mkdir(parents=True, exist_ok=True)
        (root / 'audio_engine/approved.json').write_text('[]')
        (root / 'dist/audio/index.json').write_text('{}')

    def add_brief(self, root, day, text):
        (root / f'dist/briefs/{day}.txt').write_text(text)
        return dict(id=day, date=day, type='Daily brief', file=f'briefs/{day}.txt')

    def set_index(self, root, items):
        (root / 'dist/briefs.js').write_text('window.BRIEFS = ' + json.dumps(items))

    def test_gate_and_narration_content(self):
        with tempfile.TemporaryDirectory() as d:
            root = Path(d)
            self.fixture(root)
            approved = 'BLUF: Monitor.\n\nPICOT: P; I; C; O; T.\n\nClinical takeaway: 3.5 mg. [Trial](https://example.com).\n\nPublication approval: AUTO-APPROVED'
            rows = [
                self.add_brief(root, '2026-12-10', approved),
                self.add_brief(root, '2026-12-11', approved),
                self.add_brief(root, '2026-12-12', 'Publication approval: HOLD\n' + approved),
                self.add_brief(root, '2026-12-13', 'Clinical takeaway: pending verification.'),
            ]
            self.set_index(root, rows)
            self.assertEqual(eligible_dates(root), ['2026-12-11'])
            script = speech_text(approved)
            chunks = split_speech(script, 55)
            self.assertTrue(all(0 < len(c) <= 55 for c in chunks))
            self.assertEqual(' '.join(' '.join(chunks).split()), ' '.join(script.split()))
            for expected in ('BLUF: Monitor.', 'PICOT: P; I; C; O; T.', 'Clinical takeaway: 3.5 mg. Trial.'):
                self.assertIn(expected, script)

    @unittest.skipUnless(shutil.which('ffmpeg'), 'ffmpeg is required to assemble audio')
    def test_resumes_and_only_indexes_complete_mp3(self):
        with tempfile.TemporaryDirectory() as d, patch.dict(
            os.environ, {'ELEVENLABS_VOICE_ID': 'fixture', 'AUDIO_MAX_CHARS': '500'},
        ):
            root = Path(d)
            self.fixture(root)
            day = '2026-12-11'
            brief = ('BLUF: Synthetic fixture.\nPICOT: Synthetic test design.\n' +
                     '\n'.join('Clinical takeaway: Test sentence.' for _ in range(19)) +
                     '\nPublication approval: AUTO-APPROVED')
            self.set_index(root, [self.add_brief(root, day, brief)])
            mp3 = subprocess.check_output([
                'ffmpeg', '-v', 'error', '-f', 'lavfi', '-i',
                'anullsrc=r=44100:cl=mono', '-t', '0.1', '-f', 'mp3', '-',
            ])
            calls = []

            def synth(text, *_):
                calls.append(text)
                return mp3

            index = root / 'dist/audio/index.json'
            run(root, synth)
            self.assertEqual(json.loads(index.read_text()), {})
            self.assertEqual(len(calls), 1)
            run(root, synth)
            entry = json.loads(index.read_text())[day]
            self.assertEqual(entry['narration_mode'], 'full-text')
            self.assertTrue((root / 'dist' / entry['file']).is_file())
            self.assertEqual(calls, split_speech(speech_text(brief), 500))
            run(root, synth)
            self.assertEqual(len(calls), 2)
