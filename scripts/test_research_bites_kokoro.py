import hashlib
import importlib.util
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace

spec = importlib.util.spec_from_file_location("bites", Path(__file__).with_name("research-bites-kokoro.py"))
bites = importlib.util.module_from_spec(spec)
spec.loader.exec_module(bites)
class Admission(unittest.TestCase):
    def test_exact_script_and_approval(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            folder = root/"dist/briefs"
            folder.mkdir(parents=True)
            ident = "research-bite-test"
            row = dict(id=ident,type="Research Bite",date="2026-06-01",publication_status="approved",file=f"briefs/{ident}.txt",narration_file=f"briefs/{ident}-narration.txt")
            text = "BEGIN AUDIO NARRATION\nOriginal commentary.\nEND AUDIO NARRATION\nVerification: V1 | Source access: abstract | References: checked | Review date: 2027-01-01 | Reviewer type: AI\nPublication approval: AUTO-APPROVED\n"
            source = folder/(ident+".txt")
            script = folder/(ident+"-narration.txt")
            source.write_text(text)
            script.write_text("Original commentary.\n")
            cpu = SimpleNamespace(digest=lambda b: hashlib.sha256(b).hexdigest())
            self.assertEqual(bites.input_data(root,row,cpu)[2],"Original commentary.")
            script.write_text("Changed text")
            with self.assertRaises(ValueError): bites.input_data(root,row,cpu)
            script.write_text("Original commentary.\n")
            source.write_text(text+"Publication approval: HOLD\n")
            with self.assertRaises(ValueError): bites.input_data(root,row,cpu)
            source.write_text(text.replace("Verification: V1","Verification: V0"))
            with self.assertRaises(ValueError): bites.input_data(root,row,cpu)
            source.write_text(text)
            row["publication_status"]="draft"
            with self.assertRaises(ValueError): bites.input_data(root,row,cpu)
