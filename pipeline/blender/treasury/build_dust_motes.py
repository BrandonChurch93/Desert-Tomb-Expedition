#!/usr/bin/env python3
"""Deterministic pure-Python builder for the Entry Ramp's hanging dust motes (Ruling 538mi, item 5).
Until now one mote was a card made in code (`createSoftMoteGeometry(0.0058)`, a THREE.PlaneGeometry) whose round
falloff was worked out in the shader of `src/world/shared/softMotes.ts`. This script writes the same card and the
same falloff to files:

Outputs:
  - public/assets/ramp/ramp_dust_mote_card.glb   (1 node `ramp_dust_mote_card`: ONE card, 4 points, 2 triangles,
                                                  normals, 1 UV set; side = radius x 2 x 2.4 = 0.02784 m)
  - public/assets/ramp/ramp_dust_mote.png        (64x64 RGBA PNG, linear values, no colour space:
                                                  alpha = exp(-r2 * 4.5) * (1 - smoothstep(0.55, 1, r2)),
                                                  grey  = (1 + 0.6 * exp(-r2 * 16)) / 1.6, each at its texel's centre;
                                                  the app multiplies its mote colour by 1.6. It reads the same
                                                  turned over, so the row order is free.)

The file holds ONE card. The app draws it many times (its own instanced mesh, its own seeds and motion): the
ramp's motes move every tick and their number changes with the tier, so their places are not in the file.

Another room can write its own card and map without editing this file:
  python3 pipeline/ramp/build_dust_motes.py --out-dir public/assets/<room> --name <room>_dust_mote --radius <metres>
writes <out-dir>/<name>_card.glb (node `<name>_card`) and <out-dir>/<name>.png. With no arguments it writes the
ramp's two files above. The map does not depend on the radius.

Zero bpy. The map is read back after writing and compared value for value with what was computed.
Run twice: both files are byte-identical.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import math
import struct
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[3]
DEFAULT_OUT_DIR = ROOT / "public" / "assets" / "ramp"
DEFAULT_NAME = "ramp_dust_mote"

# src/world/ramp/geometry.ts: createSoftMoteGeometry(0.0058); src/world/shared/softMotes.ts: SOFT_MOTE_SPREAD = 2.4
DEFAULT_RADIUS = 0.0058
SOFT_MOTE_SPREAD = 2.4
# The brightest the shader made a mote's core: 1 + 0.6 * exp(0). The map stores brightness over this.
MOTE_CORE_GAIN = 1.6

Vec = tuple[float, float, float]


def js_round(val: float) -> int:
    """Match JavaScript Math.round() (round half toward +infinity)."""
    return int(math.floor(val + 0.5))


def clamp01(v: float) -> float:
    return 0.0 if v < 0.0 else 1.0 if v > 1.0 else v


def plane(w: float, h: float):
    """THREE.PlaneGeometry(w, h): 4 points, normal +Z, uv (0,1) (1,1) (0,0) (1,0), triangles 0-2-1 and 2-3-1."""
    hw, hh = w * 0.5, h * 0.5
    pos: list[Vec] = [(-hw, hh, 0.0), (hw, hh, 0.0), (-hw, -hh, 0.0), (hw, -hh, 0.0)]
    nor: list[Vec] = [(0.0, 0.0, 1.0)] * 4
    uv = [(0.0, 1.0), (1.0, 1.0), (0.0, 0.0), (1.0, 0.0)]
    idx = [0, 2, 1, 2, 3, 1]
    return pos, nor, uv, idx


def mote_falloff(r2: float) -> tuple[float, float]:
    """src/world/shared/softMotes.ts: alpha and brightness of a mote at squared distance r2 from its centre."""
    t = clamp01((r2 - 0.55) / (1.0 - 0.55))
    smooth = t * t * (3.0 - 2.0 * t)
    alpha = math.exp(-r2 * 4.5) * (1.0 - smooth)
    gain = 1.0 + 0.6 * math.exp(-r2 * 16.0)
    return alpha, gain


def build_mote_map(out_path: Path) -> None:
    """One hanging mote: the round falloff softMotes.ts drew in its shader, sampled at each texel's centre.
    Linear values. The grey is the brightness over MOTE_CORE_GAIN; the app's colour is multiplied back up."""
    n = 64
    img = np.zeros((n, n, 4), dtype=np.uint8)
    for y in range(n):
        my = ((y + 0.5) / n) * 2 - 1
        for x in range(n):
            mx = ((x + 0.5) / n) * 2 - 1
            alpha, gain = mote_falloff(mx * mx + my * my)
            grey = js_round(255 * gain / MOTE_CORE_GAIN)
            img[y, x] = (grey, grey, grey, js_round(255 * alpha))
    save_exact(img, out_path)


def save_exact(img: np.ndarray, out_path: Path) -> None:
    """RGBA PNG with nothing but the picture in it (no time, no text), then read back and compared."""
    Image.fromarray(img, mode="RGBA").save(out_path, format="PNG", optimize=True, compress_level=9)
    back = np.asarray(Image.open(out_path).convert("RGBA"))
    if back.shape != img.shape or not np.array_equal(back, img):
        raise SystemExit(f"{out_path.name}: the written file does not read back as computed")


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


def shown(path: Path) -> str:
    """The path as the repo names it, or whole when it lies outside the repo."""
    try:
        return str(path.relative_to(ROOT))
    except ValueError:
        return str(path)


def main() -> None:
    parser = argparse.ArgumentParser(description="Writes one made dust-mote card and its baked map.")
    parser.add_argument("--out-dir", type=Path, default=DEFAULT_OUT_DIR, help="folder for the two files")
    parser.add_argument("--name", default=DEFAULT_NAME, help="file stem: <name>_card.glb and <name>.png")
    parser.add_argument("--radius", type=float, default=DEFAULT_RADIUS, help="the mote's radius in metres")
    args = parser.parse_args()
    if not (args.radius > 0.0) or not math.isfinite(args.radius):
        raise SystemExit("--radius must be a positive number of metres")

    out_dir = args.out_dir if args.out_dir.is_absolute() else ROOT / args.out_dir
    out_dir.mkdir(parents=True, exist_ok=True)
    out_glb = out_dir / f"{args.name}_card.glb"
    out_map = out_dir / f"{args.name}.png"

    build_mote_map(out_map)
    size = args.radius * 2 * SOFT_MOTE_SPREAD
    pos, nor, uv, idx = plane(size, size)
    node = f"{args.name}_card"
    counts = write_glb(
        out_glb,
        "pipeline/ramp/build_dust_motes.py",
        node,
        [{"name": node, "pos": pos, "nor": nor, "uv": uv, "idx": idx}],
    )
    nodes = ", ".join(f"{name} {v} verts {t} tris" for name, (v, t) in counts.items())
    print(f"wrote {shown(out_glb)} ({out_glb.stat().st_size} B; {nodes}) sha256={sha256_file(out_glb)}")
    print(
        f"wrote {shown(out_map)} ({out_map.stat().st_size} B, 64x64 RGBA PNG, read back equal) "
        f"sha256={sha256_file(out_map)}"
    )


if __name__ == "__main__":
    main()
