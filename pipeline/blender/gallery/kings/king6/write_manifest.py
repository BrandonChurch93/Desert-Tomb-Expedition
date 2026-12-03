"""King 6: write public/assets/gallery/kings/king6/manifest.json (bytes and sha256 of the model and its three maps).

Plain Python, no Blender. Run after every build and every bake:
    python3 pipeline/blender/gallery/kings/king6/write_manifest.py
"""
import hashlib
import json
import struct
from pathlib import Path

REPO = Path(__file__).resolve().parents[5]
DIR = REPO / "public/assets/gallery/kings/king6"
PART_ID = "gallery.gold-kings-eight-designs"


def glb_triangles(path):
    data = path.read_bytes()
    length = struct.unpack_from("<I", data, 12)[0]
    doc = json.loads(data[20:20 + length].decode("utf8"))
    return sum(doc["accessors"][p["indices"]]["count"] // 3 for m in doc["meshes"] for p in m["primitives"])


def entry(name, kind):
    path = DIR / name
    raw = path.read_bytes()
    out = {"path": str(path.relative_to(REPO)), "partId": PART_ID, "kind": kind}
    if kind == "model":
        out["triangles"] = glb_triangles(path)
    out["bytes"] = len(raw)
    out["sha256"] = hashlib.sha256(raw).hexdigest()
    return out


manifest = {
    "unit": "gallery",
    "king": "King 6",
    "areaId": "7",
    "plinth": "left 2",
    "textureFormatNote": "PNG; albedo sRGB, normal and orm linear; orm = occlusion, roughness, metal in R, G, B.",
    "files": [
        entry("king6.glb", "model"),
        entry("king6_albedo.png", "albedo"),
        entry("king6_normal.png", "normal"),
        entry("king6_orm.png", "orm"),
    ],
}
(DIR / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n")
print(json.dumps(manifest, indent=2))
