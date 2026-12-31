"""Offline integration tests using disposable Git remotes and synthetic speech fixtures."""
import importlib.util
import json
import os
from datetime import date, timedelta
from pathlib import Path
import subprocess
import tempfile
import unittest

scripts = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location("batch", scripts / "specialty-batch.py")
batch = importlib.util.module_from_spec(spec)
spec.loader.exec_module(batch)


class BatchTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.addCleanup(os.chdir, Path.cwd())
        os.chdir(tmp.name)
        subprocess.run(["git", "init", "-q", "--bare", "origin"], check=True)
        Path("work").mkdir()
        os.chdir("work")
        git = batch.git
        git("init", "-q", "-b", "main")
        git("config", "user.name", "Test")
        git("config", "user.email", "test@example.org")
        git("remote", "add", "origin", "../origin")
        Path("dist/briefs").mkdir(parents=True)
        batch.save(batch.INDEX, {})
        self.day = batch.eastern_date() - timedelta(days=1)
        self.ids = [f"departmental-{self.day}-{i}" for i in range(6)]
        tracks = [{"day":(self.day.weekday()+1)%7, "id":str(i)} for i in range(6)]
        Path("EDITORIAL_POLICY.md").write_text("<!-- BEGIN EDITORIAL SCHEDULE -->\n```json\n" +
            json.dumps({"departmentals":{"tracks":tracks}}) + "\n```\n<!-- END EDITORIAL SCHEDULE -->")
        rows = []
        for ident in self.ids:
            source = f"briefs/{ident}.txt"
            script = f"briefs/{ident}-narration.txt"
            body = "AI " + "test " * 1510 + "This concludes the All Medicine Specialty Weekly Research Review from the Department of Tests."
            (Path("dist") / source).write_text("V1\nBEGIN AUDIO NARRATION\n"+body+
                "\nEND AUDIO NARRATION\nPublication approval: AUTO-APPROVED\n")
            (Path("dist") / script).write_text(body)
            rows.append(dict(id=ident, date=self.day.isoformat(), title="Test", department="Test",
                             publication_status="approved", file=source, narration_file=script))
        Path("dist/briefs.js").write_text("window.BRIEFS="+json.dumps(rows))
        git("add", ".")
        git("commit", "-qm", "base")
        git("push", "-qu", "origin", "main")
        git("sparse-checkout", "set", "--no-cone", "/dist/audio/*.json", "/dist/briefs/", "/dist/briefs.js", "/EDITORIAL_POLICY.md", "/departmentals/kokoro-queue.json")
        # Run a private copy of the worker, replacing model inference only.
        for name in ("specialty-batch.py","specialty-kokoro.py","in-depth-kokoro.py"):
            Path(name).write_bytes((scripts/name).read_bytes())
        with open("in-depth-kokoro.py","a") as out:
            out.write("""
def model_from_cache(cache): return None
def render_mp3(engine, paragraphs, output):
    if output.stem.endswith('-0'): raise ValueError('simulated failure')
    subprocess.run(['ffmpeg','-loglevel','error','-f','lavfi','-i','anullsrc=r=8000:cl=mono',
                    '-t','601','-b:a','16k', str(output)],check=True)
""")
        batch.__file__ = str(Path("specialty-batch.py").resolve())
        os.environ["RUNNER_TEMP"] = tmp.name

    def test_recovery(self):
        state = {}
        self.assertEqual(batch.enroll(state, self.day + timedelta(days=1)), [])
        self.assertEqual(batch.enroll(state, self.day), self.ids[:3])
        batch.checkpoint(state, "admit")
        self.assertFalse(batch.process(self.ids[0]))
        self.assertTrue(batch.process(self.ids[1]))
        remote = json.loads(subprocess.check_output(["git","--git-dir=../origin","show","main:"+str(batch.INDEX)]))
        self.assertEqual(list(remote), self.ids[1:2])
        self.assertTrue(batch.process(self.ids[1]))
        state = batch.cpu.read_json(batch.STATE)
        self.assertTrue(state["refresh"])
        self.assertEqual(batch.enroll(state, self.day + timedelta(days=1)), self.ids[2:5])
        self.assertEqual(state["queue"][self.ids[0]]["tries"], 1)
        state["queue"][self.ids[0]]["tries"] = 3
        self.assertNotIn(self.ids[0], batch.enroll(state, self.day))

    def test_stale_or_duplicate(self):
        state = {}
        batch.save(batch.INDEX.parent / "backup-index.json", {self.ids[0]:{}})
        batch.enroll(state, self.day)
        self.assertNotIn(self.ids[0], state["queue"])
        item = state["queue"][self.ids[1]]
        batch.validate(self.ids[1],item)
        source = Path("dist/briefs") / (self.ids[1] + ".txt")
        source.write_text("Edited\n"+source.read_text())
        with self.assertRaises(ValueError):
            batch.validate(self.ids[1],item)
        source.write_text("Publication approval: HOLD\n"+source.read_text())
        self.assertNotIn(self.ids[1],batch.enroll({},self.day))


if __name__ == "__main__":
    unittest.main()
