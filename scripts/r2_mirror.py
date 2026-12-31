"""Mirror approved, checksum-bound Pages narrations into R2."""
import hashlib
import json
import os
from pathlib import Path
import re
import tempfile

BUCKET = "allmedicine-audio"


def digest(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def inventory(root, kokoro_only=False):
    files = {}
    skipped = 0
    for name in ("index.json", "backup-index.json"):
        for row in json.loads((root / "audio" / name).read_text()).values():
            if kokoro_only and row.get("provider") != "Kokoro":
                skipped += 1
                continue
            sha = row.get("audio_sha256")
            if row.get("publication_status") != "approved" or not sha:
                skipped += 1
                continue
            key = row["file"]
            if not re.fullmatch(r"audio/[\w-]+-[a-f0-9]{16}\.mp3", key, re.ASCII):
                raise ValueError("Unexpected audio path")
            path = root / key
            if (path.resolve() != root.resolve() / key or not path.stat().st_size
                    or digest(path) != sha or files.setdefault(key, sha) != sha):
                raise ValueError(f"Invalid local asset {key}")
    size = sum((root / key).stat().st_size for key in files)
    print(f"{len(files)} eligible objects, {size} bytes, {skipped} excluded entries")
    if not files:
        raise ValueError("No eligible audio")
    return files


def mirror(client, root, files, incremental=False):
    for key, sha in sorted(files.items()):
        args = dict(Bucket=BUCKET, Key=key)
        try:
            meta = client.head_object(**args)
            if incremental and meta.get("ContentLength") == (root / key).stat().st_size:
                print("Already present", key)
                continue
        except client.exceptions.ClientError as exc:
            if exc.response["ResponseMetadata"]["HTTPStatusCode"] != 404:
                raise
            with (root / key).open("rb") as body:
                client.put_object(**args, Body=body, ContentType="audio/mpeg", IfNoneMatch="*")
        with tempfile.TemporaryDirectory() as directory:
            copy = Path(directory) / "verify.mp3"
            client.download_file(BUCKET, key, str(copy))
            if digest(copy) != sha:
                raise ValueError(f"R2 checksum mismatch for {key}")
        print("Verified", key)


if __name__ == "__main__":
    root = Path("pages-ready")
    automatic = os.environ.get("KOKORO_ONLY") == "true"
    files = inventory(root, automatic)
    if os.environ.get("COPY_AUDIO") == "true":
        import boto3
        account = os.environ["R2_ACCOUNT_ID"]
        if not re.fullmatch("[a-f0-9]{32}", account) or not all(
            os.environ.get(k) for k in ("AWS_ACCESS_KEY_ID", "AWS_SECRET_ACCESS_KEY")
        ):
            raise ValueError("Configure R2 credentials first")
        mirror(boto3.client("s3", region_name="auto",
                            endpoint_url=f"https://{account}.r2.cloudflarestorage.com"), root, files,
               automatic and os.environ.get("INCREMENTAL") == "true")
