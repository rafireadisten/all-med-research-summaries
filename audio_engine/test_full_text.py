import json
import os
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from engine import digest, run
from full_text import eligible_dates, speech_text, split_speech, narration_for_day, REFERENCE_CLOSE


class TestFullText(unittest.TestCase):
    def test_humanized_narration(self):
        body = 'About 700 adults participated. About five in ten improved. The difference was statistically significant.'
        source = ('Exact quantitative data: 672 participants; P=.0014.\n'
                  'Direct references: https://example.com\n'
                  'BEGIN AUDIO NARRATION\n' + body + '\nEND AUDIO NARRATION\n'
                  'Publication approval: AUTO-APPROVED')
        actual = narration_for_day('2026-12-15', source)
        self.assertEqual(actual, body + '\n\n' + REFERENCE_CLOSE)
        self.assertEqual(actual.count(REFERENCE_CLOSE), 1)
        for bad in ('P=.001', '95% CI', 'https://example.com', 'References are available in the written brief.'):
            with self.assertRaises(ValueError):
                narration_for_day('2026-12-15', source.replace(body, bad))
        with self.assertRaises(ValueError):
            narration_for_day('2026-12-15', 'No approved narration')
        self.assertEqual(narration_for_day('2026-12-14', source), speech_text(source))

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
            os.environ, {'ELEVENLABS_VOICE_ID': 'fixture', 'AUDIO_MAX_CHARS': '500',
                         'AUDIO_RUN_MAX_CHARS': ''},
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


    @unittest.skipUnless(shutil.which('ffmpeg'), 'ffmpeg is required to assemble audio')
    def test_higher_run_budget_reuses_legacy_parts_and_completed_mp3(self):
        with tempfile.TemporaryDirectory() as d, patch.dict(
            os.environ, {'ELEVENLABS_VOICE_ID': 'fixture', 'AUDIO_MAX_CHARS': '5000',
                         'AUDIO_RUN_MAX_CHARS': ''},
        ):
            root = Path(d)
            self.fixture(root)
            day = '2026-12-12'
            brief = ('BLUF: Synthetic fixture.\n\n' +
                     '\n\n'.join(f'Finding {i}: ' + 'a' * 80 for i in range(145)) +
                     '\n\nPublication approval: AUTO-APPROVED')
            self.set_index(root, [self.add_brief(root, day, brief)])
            script = speech_text(brief)
            chunks = split_speech(script, 5_000)
            self.assertEqual(len(chunks), 3)
            mp3 = subprocess.check_output([
                'ffmpeg', '-v', 'error', '-f', 'lavfi', '-i',
                'anullsrc=r=44100:cl=mono', '-t', '0.1', '-f', 'mp3', '-',
            ])
            calls = []

            def synth(text, *_):
                calls.append(text)
                return mp3

            source_hash = digest((root / f'dist/briefs/{day}.txt').read_bytes())
            legacy = digest(json.dumps(
                ['full-text-v1', source_hash, script, 'fixture', 'eleven_flash_v2_5', 5_000],
                ensure_ascii=False,
            ).encode())
            out = root / 'dist/audio'
            index = out / 'index.json'
            progress = out / '.narration-progress' / legacy

            # The unset/empty new setting preserves the legacy one-run behavior.
            run(root, synth)
            self.assertEqual(json.loads(index.read_text()), {})
            self.assertEqual(calls, chunks[:1])
            self.assertEqual((progress / '00000.mp3').read_bytes(), mp3)

            # Raise only the run budget. The two missing parts fit in one run.
            with patch.dict(os.environ, {'AUDIO_RUN_MAX_CHARS': '10000'}):
                run(root, synth)
            self.assertEqual(calls, chunks)
            entry = json.loads(index.read_text())[day]
            self.assertEqual(entry['fingerprint'], legacy)
            self.assertEqual(entry['source_sha256'], source_hash)
            final = root / 'dist' / entry['file']
            self.assertTrue(final.is_file())
            self.assertFalse(progress.exists())
            self.assertEqual(final.name, f'{day}-{legacy[:16]}.mp3')
            previous = final.read_bytes()

            # Another budget change neither regenerates nor renames the output.
            with patch.dict(os.environ, {'AUDIO_RUN_MAX_CHARS': '15000'}):
                run(root, synth)
            self.assertEqual(calls, chunks)
            self.assertEqual(entry, json.loads(index.read_text())[day])
            self.assertEqual(final.read_bytes(), previous)
