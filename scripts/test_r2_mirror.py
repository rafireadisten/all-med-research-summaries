import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import Mock

from r2_mirror import digest, inventory, mirror


class Missing(Exception):
    response = {"ResponseMetadata": {"HTTPStatusCode": 404}}


class MirrorTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        (self.root / "audio").mkdir()
        self.key = "audio/test-0123456789abcdef.mp3"
        path = self.root / self.key
        path.write_bytes(b"sample")
        self.row = dict(file=self.key, audio_sha256=digest(path), publication_status="approved")
        (self.root / "audio/backup-index.json").write_text("{}")
        self.index = self.root / "audio/index.json"
        self.index.write_text(json.dumps(dict(a=self.row, b=dict(self.row, publication_status="draft",
                                                               file="invalid"), c=dict(self.row, audio_sha256=None))))
        self.client = Mock()
        self.client.exceptions.ClientError = Missing
        self.client.download_file.side_effect = lambda b, k, p: Path(p).write_bytes(b"sample")

    def test_resume(self):
        files = inventory(self.root)
        self.assertEqual(list(files), [self.key])
        self.client.head_object.side_effect = [Missing(), {}]
        for _ in range(2):
            mirror(self.client, self.root, files)
        self.client.put_object.assert_called_once()
        self.assertEqual(self.client.put_object.call_args.kwargs["IfNoneMatch"], "*")
        self.assertEqual(self.client.download_file.call_count, 2)

    def test_remote_conflict(self):
        self.client.download_file.side_effect = lambda b, k, p: Path(p).write_bytes(b"bad")
        with self.assertRaises(ValueError):
            mirror(self.client, self.root, inventory(self.root))
        self.client.put_object.assert_not_called()

    def test_local_conflict(self):
        (self.root / self.key).write_bytes(b"bad")
        with self.assertRaises(ValueError):
            inventory(self.root)

    def test_path_escape(self):
        self.index.write_text(json.dumps(dict(a=dict(self.row, file="../outside.mp3"))))
        with self.assertRaises(ValueError):
            inventory(self.root)


if __name__ == "__main__":
    unittest.main()
