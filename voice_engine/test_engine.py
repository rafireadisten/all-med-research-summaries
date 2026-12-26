import json
import shutil
import tempfile
import unittest
import wave
from pathlib import Path
from engine import run, sha

class EngineTests(unittest.TestCase):
    def test_reject_empty_input(self):
        with tempfile.TemporaryDirectory() as d:
            source=Path(d)/"text.txt"
            source.write_text("")
            with self.assertRaises(ValueError):
                run(source,Path(d)/"output.mp3")

    @unittest.skipUnless(shutil.which("ffmpeg"),"ffmpeg required")
    def test_mock_adapter_and_manifest(self):
        with tempfile.TemporaryDirectory() as d:
            source=Path(d)/"text.txt"
            target=Path(d)/"output.mp3"
            source.write_text("Synthetic evaluation.")
            def adapter(text,wav,voice,speed):
                self.assertEqual(text,"Synthetic evaluation.")
                with wave.open(str(wav),"wb") as f:
                    f.setnchannels(1)
                    f.setsampwidth(2)
                    f.setframerate(24000)
                    f.writeframes(b"\x00\x00"*24000)
            report=run(source,target,adapter=adapter)
            self.assertEqual(report["source_sha256"],sha(source))
            self.assertEqual(report["audio_sha256"],sha(target))
            self.assertEqual(json.loads(target.with_suffix(".json").read_text()),report)
            self.assertEqual(report["duration_seconds"],1)
            self.assertEqual(report["clinical_listening_review"],"pending")
            with self.assertRaises(FileExistsError):
                run(source,target,adapter=adapter)

if __name__=="__main__":
    unittest.main()
