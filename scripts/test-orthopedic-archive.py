"""Offline, no renderer or network: same-byte archive aliases only."""
import ast
from pathlib import Path
import re
import tempfile
import unittest
import os

source = Path(__file__).with_name("specialty-batch.py").read_text()
parsed = ast.parse(source)
names = {"orthopedic_archive_path", "archive_orthopedic_recording"}
selected = [node for node in parsed.body if
    isinstance(node, ast.Assign) and any(isinstance(t, ast.Name) and t.id == "ORTHOPEDIC_FOLDERS" for t in node.targets)
    or isinstance(node, ast.FunctionDef) and node.name in names]
class CPU:
    PATTERN = re.compile(r"departmental-(\d{4}-\d{2}-\d{2})-([a-z0-9-]+)")
env = {"cpu": CPU, "Path": Path}
exec(compile(ast.Module(body=selected, type_ignores=[]), "orthopedic archive helper", "exec"), env)

class ArchiveTest(unittest.TestCase):
    def test_aliases(self):
        original = Path.cwd()
        with tempfile.TemporaryDirectory() as tmp:
            try:
                os.chdir(tmp)
                for track, folder in env["ORTHOPEDIC_FOLDERS"].items():
                    ident = "departmental-2027-01-02-" + track
                    target = Path("dist/audio") / (ident + "-kokoro-0123456789abcdef.mp3")
                    target.parent.mkdir(parents=True, exist_ok=True)
                    target.write_bytes(b"approved source matched media")
                    alias = env["archive_orthopedic_recording"](ident, target, target.read_bytes())
                    self.assertEqual(alias, Path("dist/audio/orthopedics") / folder / target.name)
                    self.assertEqual(alias.read_bytes(), target.read_bytes())
                    self.assertEqual(alias, env["archive_orthopedic_recording"](ident, target, target.read_bytes()))
                    with self.assertRaises(RuntimeError):
                        env["archive_orthopedic_recording"](ident, target, b"conflicting")
                    self.assertEqual(alias.read_bytes(), target.read_bytes())
                self.assertIsNone(env["orthopedic_archive_path"]("departmental-2027-01-02-hematology", "dist/audio/unrelated.mp3"))
                with self.assertRaises(ValueError):
                    env["orthopedic_archive_path"]("departmental-2027-01-02-orthopedic-trauma", "dist/audio/other.mp3")
            finally:
                os.chdir(original)

if __name__ == "__main__":
    unittest.main()
