#!/usr/bin/env python3
"""Deterministic pure-Python builder for the Entry Ramp's sunlit patches (Ruling 538mi, item 5).
It writes to files what `createRampDayShafts()` in `src/world/ramp/loader.ts` drew in code until now as the mesh
`ramp_sun_highlights`, with the same shape and the same numbers: five flat patches of daylight (the glow in the
ceiling coffer under the roof breach, the bounce on the right-hand cornice, the pool and its bright core on the
floor round the trap stone, and the spill in from the tomb door) and the one soft round map they share.

Outputs:
  - public/assets/ramp/ramp_sun_highlights.glb   (1 node `ramp_sun_highlights`: 5 patches, 20 points, 10 triangles,
                                                  normals, 1 UV set, colour and strength for each point as COLOR_0,
                                                  linear RGB + strength in alpha)
  - public/assets/ramp/ramp_sun_highlight.png    (64x64 RGBA PNG, sRGB colour 255,244,210 with the soft round
                                                  falloff in alpha; the same turned over, so the row order is free)

Zero bpy. The map is read back after writing and compared value for value with what was computed.
Run twice: both files are byte-identical.
"""

from __future__ import annotations

import hashlib
import json
import math
import struct
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = ROOT / "public" / "assets" / "ramp"
OUT_GLB = OUT_DIR / "ramp_sun_highlights.glb"
OUT_MAP = OUT_DIR / "ramp_sun_highlight.png"

# src/world/ramp/spec.ts: RAMP_TILT_X_DEG = -7.125 (the floor falls 1 in 8)
RAMP_TILT_X_RAD = (-7.125 * math.pi) / 180

Vec = tuple[float, float, float]


def f32(v: float) -> float:
    """three.js keeps a geometry's points as 32-bit floats and turns or moves them in place: every step is rounded
    to 32 bits before the next one. The same is done here, so the file's points equal the code's to the last bit."""
    return float(np.float32(v))


def f32v(p: Vec) -> Vec:
    return (f32(p[0]), f32(p[1]), f32(p[2]))


def add(p: Vec, q: Vec) -> Vec:
    return (p[0] + q[0], p[1] + q[1], p[2] + q[2])


def js_round(val: float) -> int:
    """Match JavaScript Math.round() (round half toward +infinity)."""
    return int(math.floor(val + 0.5))


def srgb_to_linear(c: float) -> float:
    """three.js SRGBToLinear."""
    return c * 0.0773993808 if c < 0.04045 else math.pow(c * 0.9478672986 + 0.0521327014, 2.4)


def hex_linear(hex_rgb: int) -> tuple[float, float, float]:
    """new THREE.Color(hex): the hex is sRGB, the working values are linear."""
    return tuple(srgb_to_linear(((hex_rgb >> s) & 255) / 255.0) for s in (16, 8, 0))  # type: ignore[return-value]


def rot_x(p: Vec, a: float) -> Vec:
    c, s = math.cos(a), math.sin(a)
    return (p[0], p[1] * c - p[2] * s, p[1] * s + p[2] * c)


def rot_y(p: Vec, a: float) -> Vec:
    c, s = math.cos(a), math.sin(a)
    return (p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c)


def plane(w: float, h: float):
    """THREE.PlaneGeometry(w, h): 4 points, normal +Z, uv (0,1) (1,1) (0,0) (1,0), triangles 0-2-1 and 2-3-1."""
    hw, hh = w * 0.5, h * 0.5
    pos: list[Vec] = [f32v(q) for q in ((-hw, hh, 0.0), (hw, hh, 0.0), (-hw, -hh, 0.0), (hw, -hh, 0.0))]
    nor: list[Vec] = [(0.0, 0.0, 1.0)] * 4
    uv = [(0.0, 1.0), (1.0, 1.0), (0.0, 0.0), (1.0, 0.0)]
    idx = [0, 2, 1, 2, 3, 1]
    return pos, nor, uv, idx


def sun_highlights():
    """The five patches merged by loader.ts into `ramp_sun_highlights`, in its order."""
    tilt = RAMP_TILT_X_RAD
    patches = [
        # size, turns (in order), move, colour, strength
        ((1.18, 1.48), [("x", math.pi / 2 + tilt)], (1.68, 3.365, -6.25), 0xFFF0D2, 0.30),
        ((2.10, 0.96), [("y", -math.pi / 2), ("x", tilt)], (2.242, 2.74, -6.55), 0xFFECD0, 0.40),
        ((3.55, 3.05), [("x", -math.pi / 2 + tilt)], (0.14, 0.125 * -7.55 + 0.006, -7.55), 0xFFE9C2, 0.28),
        ((2.35, 1.88), [("x", -math.pi / 2 + tilt)], (0.24, 0.125 * -7.62 + 0.008, -7.62), 0xFFEEC0, 0.34),
        ((3.65, 5.40), [("x", -math.pi / 2 + tilt)], (0.0, 0.125 * -2.80 + 0.012, -2.80), 0xFFE5AE, 0.78),
    ]
    pos: list[Vec] = []
    nor: list[Vec] = []
    uv: list[tuple[float, float]] = []
    col: list[tuple[float, float, float, float]] = []
    idx: list[int] = []
    for (w, h), turns, move, hex_rgb, strength in patches:
        p_pos, p_nor, p_uv, p_idx = plane(w, h)
        for axis_name, angle in turns:
            turn = rot_x if axis_name == "x" else rot_y
            p_pos = [f32v(turn(p, angle)) for p in p_pos]
            p_nor = [f32v(turn(n, angle)) for n in p_nor]
        base = len(pos)
        pos.extend(f32v(add(p, move)) for p in p_pos)
        nor.extend(p_nor)
        uv.extend(p_uv)
        r, g, b = hex_linear(hex_rgb)
        col.extend([(r, g, b, strength)] * 4)
        idx.extend(i + base for i in p_idx)
    return pos, nor, uv, col, idx


def save_exact(img: np.ndarray, out_path: Path) -> None:
    """RGBA PNG with nothing but the picture in it (no time, no text), then read back and compared."""
    Image.fromarray(img, mode="RGBA").save(out_path, format="PNG", optimize=True, compress_level=9)
    back = np.asarray(Image.open(out_path).convert("RGBA"))
    if back.shape != img.shape or not np.array_equal(back, img):
        raise SystemExit(f"{out_path.name}: the written file does not read back as computed")


def build_highlight_map(out_path: Path) -> None:
    """The 64x64 soft glow of the sun patches (skTex in loader.ts). It reads the same turned over."""
    n = 64
    img = np.zeros((n, n, 4), dtype=np.uint8)
    for y in range(n):
        ny = (y / (n - 1)) * 2 - 1
        for x in range(n):
            nx = (x / (n - 1)) * 2 - 1
            dist = math.hypot(nx, ny)
            edge = max(0.0, 1.0 - dist)
            val = min(1.0, math.exp(-dist * dist * 3.4) * edge * edge * (3 - 2 * edge) * 1.18)
            img[y, x] = (255, 244, 210, js_round(255 * val))
    save_exact(img, out_path)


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
    build_highlight_map(OUT_MAP)
    pos, nor, uv, col, idx = sun_highlights()
    counts = write_glb(
        OUT_GLB,
        "pipeline/ramp/build_sun_highlights.py",
        "ramp_sun_highlights",
        [{"name": "ramp_sun_highlights", "pos": pos, "nor": nor, "uv": uv, "col": col, "idx": idx}],
    )
    nodes = ", ".join(f"{name} {v} verts {t} tris" for name, (v, t) in counts.items())
    print(f"wrote {OUT_GLB.relative_to(ROOT)} ({OUT_GLB.stat().st_size} B; {nodes}) sha256={sha256_file(OUT_GLB)}")
    print(
        f"wrote {OUT_MAP.relative_to(ROOT)} ({OUT_MAP.stat().st_size} B, 64x64 RGBA PNG, read back equal) "
        f"sha256={sha256_file(OUT_MAP)}"
    )


if __name__ == "__main__":
    main()
