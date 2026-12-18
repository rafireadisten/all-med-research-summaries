import json, tempfile, unittest, os
from unittest.mock import patch
from pathlib import Path
from engine import run, digest, narration_limits
from prepare import stage
class Tests(unittest.TestCase):
    def fixture(self, root):
        (root/'audio_engine').mkdir()
        (root/'dist/audio').mkdir(parents=True)
        (root/'dist/briefs').mkdir()
        (root/'dist/briefs/test.md').write_text('Exact reviewed source')
        (root/'dist/audio/index.json').write_text('{}')
        item=dict(id='test',source='test.md',source_sha256=digest((root/'dist/briefs/test.md').read_bytes()),narration='Reviewed narration',approved=True)
        (root/'audio_engine/approved.json').write_text(json.dumps([item]))
        return item

    def test_generate_and_skip_existing_recording(self):
        with tempfile.TemporaryDirectory() as d, patch.dict(os.environ, {'ELEVENLABS_VOICE_ID':'testvoice', 'AUDIO_MAX_CHARS':'5000', 'AUDIO_RUN_MAX_CHARS':''}), patch('full_text.subprocess.run'):
            root=Path(d)
            self.fixture(root)
            synth=unittest.mock.Mock(return_value=b'mp3-fixture')
            run(root,synth)
            run(root,synth)
            synth.assert_called_once()
            entry=json.loads((root/'dist/audio/index.json').read_text())['test']
            self.assertEqual((root/'dist'/entry['file']).read_bytes(),b'mp3-fixture')

    def test_source_change_blocks_generation(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d)
            self.fixture(root)
            (root/'dist/briefs/test.md').write_text('Changed')
            with self.assertRaisesRegex(ValueError,'Source changed'):
                run(root,lambda *args:self.fail('Unexpected synthesis'))

    def test_budget_defers_without_call(self):
        with tempfile.TemporaryDirectory() as d, patch.dict(os.environ, {'AUDIO_MAX_CHARS':'1', 'AUDIO_RUN_MAX_CHARS':''}):
            root=Path(d)
            self.fixture(root)
            run(root,lambda *args:self.fail('Unexpected synthesis'))
            self.assertEqual(json.loads((root/'dist/audio/index.json').read_text()),{})

    def test_staging_never_grants_approval(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d)
            self.fixture(root)
            script=root/'narration.txt'
            script.write_text('Candidate narration')
            stage('next','test.md',script,root)
            item=json.loads((root/'audio_engine/approved.json').read_text())[-1]
            self.assertFalse(item['approved'])
            self.assertEqual(item['source_sha256'],digest((root/'dist/briefs/test.md').read_bytes()))
    def test_unapproved(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d)
            (root/'audio_engine').mkdir()
            (root/'dist/audio').mkdir(parents=True)
            (root/'dist/audio/index.json').write_text('{}')
            (root/'audio_engine/approved.json').write_text(json.dumps([{'approved':False}]))
            run(root, lambda *args: self.fail('Unexpected synthesis'))
    def test_invalid_id(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d)
            (root/'audio_engine').mkdir()
            (root/'dist/audio').mkdir(parents=True)
            (root/'dist/audio/index.json').write_text('{}')
            (root/'audio_engine/approved.json').write_text(json.dumps([{'approved':True,'id':'../bad'}]))
            with self.assertRaises(ValueError):
                run(root, lambda *args: self.fail('Unexpected synthesis'))


    def test_invalid_run_budget_fails_before_synthesis(self):
        with tempfile.TemporaryDirectory() as d:
            root = Path(d)
            self.fixture(root)
            for value in ('4999', '50001', 'not-an-integer'):
                with self.subTest(value=value), patch.dict(os.environ, {
                    'AUDIO_MAX_CHARS': '5000', 'AUDIO_RUN_MAX_CHARS': value,
                }):
                    with self.assertRaisesRegex(ValueError, 'AUDIO_RUN_MAX_CHARS'):
                        run(root, lambda *args: self.fail('Unexpected synthesis'))
            self.assertEqual(json.loads((root/'dist/audio/index.json').read_text()), {})

    def test_run_budget_does_not_change_legacy_custom_chunk_size(self):
        with patch.dict(os.environ, {'AUDIO_MAX_CHARS': '900', 'AUDIO_RUN_MAX_CHARS': ''}):
            self.assertEqual(narration_limits(), (900, 900))
            with patch.dict(os.environ, {'AUDIO_RUN_MAX_CHARS': '1800'}):
                self.assertEqual(narration_limits(), (900, 1800))

    def test_run_budget_is_shared_but_does_not_raise_manual_request_limit(self):
        with tempfile.TemporaryDirectory() as d, patch.dict(os.environ, {
            'ELEVENLABS_VOICE_ID': 'fixture', 'AUDIO_MAX_CHARS': '5000',
            'AUDIO_RUN_MAX_CHARS': '6500',
        }), patch('full_text.subprocess.run'):
            root = Path(d)
            item = self.fixture(root)
            queue = [
                dict(item, id='too-long', narration='a' * 5001),
                dict(item, id='first', narration='b' * 4500),
                dict(item, id='over-budget', narration='c' * 2500),
                dict(item, id='fits', narration='d' * 2000),
            ]
            (root/'audio_engine/approved.json').write_text(json.dumps(queue))
            synth = unittest.mock.Mock(return_value=b'mp3-fixture')
            run(root, synth)
            self.assertEqual([c.args[0] for c in synth.call_args_list],
                             ['b' * 4500, 'd' * 2000])
            self.assertEqual(set(json.loads((root/'dist/audio/index.json').read_text())),
                             {'first', 'fits'})

    def test_long_form_narration_uses_file_chunks_and_records_duration(self):
        def fake_ffmpeg(args, **kwargs):
            if args[-1].endswith('.mp3'):
                Path(args[-1]).write_bytes(b'mp3-fixture')
            return unittest.mock.Mock(returncode=0)
        with tempfile.TemporaryDirectory() as d, patch.dict(os.environ, {
            'ELEVENLABS_VOICE_ID': 'fixture', 'AUDIO_MAX_CHARS': '5000',
            'AUDIO_RUN_MAX_CHARS': '10000',
        }), patch('full_text.subprocess.run', side_effect=fake_ffmpeg), patch('engine.mp3_duration', return_value=2520.4):
            root = Path(d)
            item = self.fixture(root)
            (root/'dist/monthly/2026-12').mkdir(parents=True)
            script = 'Monthly narration. ' * 400
            (root/'dist/monthly/2026-12/narration.txt').write_text(script)
            item.update(id='monthly-2026-12', narration_file='monthly/2026-12/narration.txt',
                        long_form=True, max_duration_seconds=3000)
            item.pop('narration')
            (root/'audio_engine/approved.json').write_text(json.dumps([item]))
            synth = unittest.mock.Mock(return_value=b'mp3-fixture')
            run(root, synth)
            record = json.loads((root/'dist/audio/index.json').read_text())['monthly-2026-12']
            self.assertEqual(record['duration_seconds'], 2520.4)
            self.assertEqual(record['narration_mode'], 'monthly-composite')
            calls = synth.call_count
            self.assertGreater(calls, 1)
            run(root, synth)
            record = json.loads((root/'dist/audio/index.json').read_text())['monthly-2026-12']
            self.assertEqual(record['duration_seconds'], 2520.4)
            self.assertEqual(record['narration_mode'], 'monthly-composite')
            self.assertEqual(synth.call_count, calls)
