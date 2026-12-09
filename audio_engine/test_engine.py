import json, tempfile, unittest
from pathlib import Path
from engine import run
class Tests(unittest.TestCase):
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
