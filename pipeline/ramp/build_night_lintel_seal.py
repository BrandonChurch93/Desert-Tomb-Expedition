#!/usr/bin/env python3
"""Deterministic pure-Python builder for the Entry Ramp's night seal over the bottom doorway (lead order 538mx).
It writes to files what `loadRampArchitecture()` in `src/world/ramp/loader.ts` drew in code until now as the mesh
`ramp_night_lintel_seal`, in the same place, of the same size and of the same colour: one flat strip of shadowed
stone between the top of the bottom doorway's lintel and the sloped ceiling, shown only in the night escape.

Outputs:
  - public/assets/ramp/ramp_night_lintel_seal.glb  (1 node `ramp_night_lintel_seal`: 4 points, 2 triangles,
                                                    normals, 1 UV set; the strip lies around its own middle,
                                                    the loader sets it at (0, 0.72, -27.48) as before)
  - public/assets/ramp/ramp_night_lintel_seal.png  (8x8 RGBA PNG, sRGB; every texel 27,16,8,255, the code's
                                                    colour 0x1b1008: the seal is a shadow, it had no pattern)

Zero bpy. The map is read back after writing and compared value for value with what was computed.
Run twice: both files are byte-identical.
"""

from __future__ import annotations

import hashlib
import json
import struct
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = ROOT / "public" / "assets" / "ramp"
OUT_GLB = OUT_DIR / "ramp_night_lintel_seal.glb"
OUT_MAP = OUT_DIR / "ramp_night_lintel_seal.png"

# src/world/ramp/spec.ts: RAMP_BOUNDS.width = 4.5 (world/layout.json, area 3: the ramp is 4.5 m wide)
RAMP_WIDTH_M = 4.5
# src/world/ramp/loader.ts until this order: new THREE.PlaneGeometry(RAMP_BOUNDS.width + 0.06, 0.24) at (0, 0.72, -27.48)
SEAL_WIDTH_M = RAMP_WIDTH_M + 0.06
SEAL_HEIGHT_M = 0.24
# The strip's place stays where it was, in src/world/ramp/nightLintelSealMade.ts: (0, 0.72, -27.48) in the ramp's space.
# the code's colour: new THREE.MeshBasicMaterial({ color: 0x1b1008 })
SEAL_COLOUR_SRGB = (0x1B, 0x10, 0x08)
MAP_SIZE = 8


def save_exact(img: np.ndarray, out_path: Path) -> None:
    """RGBA PNG with nothing but the picture in it (no time, no text), then read back and compared."""
    Image.fromarray(img, mode="RGBA").save(out_path, format="PNG", optimize=True, compress_level=9)
    back = np.asarray(Image.open(out_path).convert("RGBA"))
    if back.shape != img.shape or not np.array_equal(back, img):
        raise SystemExit(f"{out_path.name}: the written file does not read back as computed")


def build_seal_map(out_path: Path) -> None:
    """One colour, the code's: 27,16,8 in sRGB, opaque."""
    img = np.zeros((MAP_SIZE, MAP_SIZE, 4), dtype=np.uint8)
    img[:, :, 0] = SEAL_COLOUR_SRGB[0]
    img[:, :, 1] = SEAL_COLOUR_SRGB[1]
    img[:, :, 2] = SEAL_COLOUR_SRGB[2]
    img[:, :, 3] = 255
    save_exact(img, out_path)


def seal_strip():
    """THREE.PlaneGeometry(width, height), point for point and in the same order: it faces +z, up the ramp."""
    hw, hh = SEAL_WIDTH_M / 2, SEAL_HEIGHT_M / 2
    pos = [(-hw, hh, 0.0), (hw, hh, 0.0), (-hw, -hh, 0.0), (hw, -hh, 0.0)]
    nor = [(0.0, 0.0, 1.0)] * 4
    uv = [(0.0, 1.0), (1.0, 1.0), (0.0, 0.0), (1.0, 0.0)]
    idx = [0, 2, 1, 2, 3, 1]
    return pos, nor, uv, idx


def write_glb(out_path: Path, generator: str, scene_name: str, meshes_in: list[dict]) -> dict[str, tuple[int, int]]:
    """A small glTF 2.0 binary: one node per mesh, float32 attributes, uint16 indices, no material."""
    bin_blob = bytearray()
    views: list[dict] = []
    accessors: list[dict] = []

    def view(data: bytes, target: int) -> int:
        offset = len(bin_blob)
        bin_blob.extend(data)
        while len(bin_blob) % 4 != 0:
            bin_blob.append(0)
        views.append({"buffer": 0, "byteOffset": offset, "byteLength": len(data), "target": target})
        return len(views) - 1

    def accessor(values, kind: str, with_bounds: bool = False) -> int:
        arr = np.array(values, dtype=np.float32)
        acc = {"bufferView": view(arr.tobytes(), 34962), "componentType": 5126, "count": len(values), "type": kind}
        if with_bounds:
            acc["min"] = [float(x) for x in arr.min(axis=0)]
            acc["max"] = [float(x) for x in arr.max(axis=0)]
        accessors.append(acc)
        return len(accessors) - 1

    def index_accessor(values: list[int]) -> int:
        arr = np.array(values, dtype=np.uint16)
        accessors.append({"bufferView": view(arr.tobytes(), 34963), "componentType": 5123, "count": len(values), "type": "SCALAR"})
        return len(accessors) - 1

    meshes: list[dict] = []
    counts: dict[str, tuple[int, int]] = {}
    for m in meshes_in:
        attrs = {"POSITION": accessor(m["pos"], "VEC3", True)}
        if m.get("nor") is not None:
            attrs["NORMAL"] = accessor(m["nor"], "VEC3")
        attrs["TEXCOORD_0"] = accessor(m["uv"], "VEC2")
        if m.get("col") is not None:
            attrs["COLOR_0"] = accessor(m["col"], "VEC4")
        meshes.append({"name": m["name"], "primitives": [{"attributes": attrs, "indices": index_accessor(m["idx"]), "mode": 4}]})
        counts[m["name"]] = (len(m["pos"]), len(m["idx"]) // 3)

    gltf = {
        "asset": {"version": "2.0", "generator": generator},
        "scene": 0,
        "scenes": [{"name": scene_name, "nodes": list(range(len(meshes)))}],
        "nodes": [{"name": m["name"], "mesh": i} for i, m in enumerate(meshes)],
        "meshes": meshes,
        "accessors": accessors,
        "bufferViews": views,
        "buffers": [{"byteLength": len(bin_blob)}],
    }
    json_bytes = json.dumps(gltf, separators=(",", ":"), sort_keys=False).encode("utf-8")
    while len(json_bytes) % 4 != 0:
        json_bytes += b" "
    total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_blob)
    header = struct.pack("<III", 0x46546C67, 2, total_len)
    json_chunk = struct.pack("<II", len(json_bytes), 0x4E4F534A) + json_bytes
    bin_chunk = struct.pack("<II", len(bin_blob), 0x004E4942) + bytes(bin_blob)
    out_path.write_bytes(header + json_chunk + bin_chunk)
    return counts


def sha256_file(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    build_seal_map(OUT_MAP)
    pos, nor, uv, idx = seal_strip()
    counts = write_glb(
        OUT_GLB,
        "pipeline/ramp/build_night_lintel_seal.py",
        "ramp_night_lintel_seal",
        [{"name": "ramp_night_lintel_seal", "pos": pos, "nor": nor, "uv": uv, "idx": idx}],
    )
    nodes = ", ".join(f"{name} {v} verts {t} tris" for name, (v, t) in counts.items())
    print(f"wrote {OUT_GLB.relative_to(ROOT)} ({OUT_GLB.stat().st_size} B; {nodes}) sha256={sha256_file(OUT_GLB)}")
    print(
        f"wrote {OUT_MAP.relative_to(ROOT)} ({OUT_MAP.stat().st_size} B, {MAP_SIZE}x{MAP_SIZE} RGBA PNG, read back equal) "
        f"sha256={sha256_file(OUT_MAP)}"
    )


if __name__ == "__main__":
    main()
