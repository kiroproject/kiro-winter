"""Verify the shipped release or build one using an external signing key."""
import argparse
import base64
import hashlib
import json
import zipfile
from pathlib import Path

from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PublicKey


def sha(data):
    return hashlib.sha256(data).hexdigest()


def check(condition, message):
    if not condition:
        raise ValueError(message)


parser = argparse.ArgumentParser()
parser.add_argument("--sign", type=Path)
args = parser.parse_args()
manifest = json.loads(Path("manifest.json").read_text())
version = manifest["version"]
out = Path(f"dist/kiro-winter-{version}.zip")
index = Path("minishop-plugin.json")
files = {p: Path(p).read_bytes() for p in (
    "backend/kiro_winter/__init__.py", "frontend/index.js", "frontend/admin.js",
    "frontend/admin.css", "frontend/customer.css", "frontend/preview.webp",
    "locales/en.json", "locales/ru.json"
)}
check(f'version = "{version}"'.encode() in files["backend/kiro_winter/__init__.py"], "backend version")
signature = "signatures/ed25519.sig"
if args.sign:
    key = serialization.load_pem_private_key(args.sign.read_bytes(), password=None)
    pub = key.public_key().public_bytes(serialization.Encoding.Raw, serialization.PublicFormat.Raw)
    manifest.update(publisher_public_key=base64.b64encode(pub).decode(), publisher_fingerprint=sha(pub),
                    files={name: sha(data) for name, data in files.items()})
    raw = json.dumps(manifest, ensure_ascii=False, sort_keys=True, separators=(",", ":")).encode()
    out.parent.mkdir(exist_ok=True)
    with zipfile.ZipFile(out, "x", zipfile.ZIP_DEFLATED) as z:
        z.writestr("plugin.json", raw)
        z.writestr(signature, key.sign(raw))
        for name, data in files.items():
            z.writestr(name, data)
    index.write_text(json.dumps(dict(schema_version=1, artifact=str(out), sha256=sha(out.read_bytes()),
                                     version=version), indent=2) + "\n")

release = json.loads(index.read_text())
check(release["version"] == version and release["artifact"] == str(out), "release index")
check(sha(out.read_bytes()) == release["sha256"], "archive hash")
with zipfile.ZipFile(out) as z:
    check(sorted(z.namelist()) == sorted([*files, "plugin.json", signature]), "archive contents")
    raw = z.read("plugin.json")
    data = json.loads(raw)
    pub = base64.b64decode(data["publisher_public_key"])
    Ed25519PublicKey.from_public_bytes(pub).verify(z.read(signature), raw)
    check(sha(pub) == data["publisher_fingerprint"], "publisher fingerprint")
    check(all(data[k] == v for k, v in manifest.items()), "manifest")
    for name, content in files.items():
        check(z.read(name) == content and sha(content) == data["files"][name], name)
print("Verified", out, release["sha256"])
