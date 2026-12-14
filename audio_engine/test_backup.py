import importlib.util
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

spec = importlib.util.spec_from_file_location("backup", Path(__file__).resolve().parents[1]/"scripts/fallback-audio.py")
backup = importlib.util.module_from_spec(spec)
spec.loader.exec_module(backup)

class BackupTests(unittest.TestCase):
    def test_always_record_and_keep_premium(self):
        with tempfile.TemporaryDirectory() as d:
            root = Path(d)
            out = root/"dist/audio"
            out.mkdir(parents=True)
            (root/"dist/briefs").mkdir()
            day = "2026-12-14"
            source = b"Approved fixture"
            (root/"dist/briefs"/(day+".txt")).write_bytes(source)
            premium = out/(day+"-0123456789abcdef.mp3")
            premium.write_bytes(b"premium fixture")
            record = {"file":"audio/"+premium.name, "provider":"ElevenLabs",
                      "source_sha256":backup.digest(source), "publication_status":"approved"}
            (out/"index.json").write_text(json.dumps({day:record}))
            calls = []
            def synth(script, target):
                calls.append(script)
                target.write_bytes(b"backup fixture")
                return 10.0
            with patch.object(backup,"eligible_dates",return_value=[day]):
                backup.run(root,synth)
                backup.run(root,synth)
                self.assertEqual(len(calls),1)
                self.assertEqual(json.loads((out/"index.json").read_text())[day],record)
                entry=json.loads((out/"backup-index.json").read_text())[day]
                self.assertEqual(entry["audio_sha256"],backup.digest(b"backup fixture"))
                premium.unlink()
                backup.run(root,synth)
                self.assertEqual(json.loads((out/"index.json").read_text())[day],entry)
                self.assertEqual(len(calls),1)
