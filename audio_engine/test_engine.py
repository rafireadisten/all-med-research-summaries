import json, tempfile, unittest, os
from unittest.mock import patch
from pathlib import Path
from engine import run, digest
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
        with tempfile.TemporaryDirectory() as d, patch.dict(os.environ, {'ELEVENLABS_VOICE_ID':'testvoice'}), patch('full_text.subprocess.run'):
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
        with tempfile.TemporaryDirectory() as d, patch.dict(os.environ, {'AUDIO_MAX_CHARS':'1'}):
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
