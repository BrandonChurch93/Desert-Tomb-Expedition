#!/usr/bin/env python3
"""Deterministic pure-Python builder for the Entry Ramp's shafts of daylight in the air (Ruling 538mi, item 5).
It writes to files what `createRampDayShafts()` in `src/world/ramp/loader.ts` drew in code until now, with the
same shape and the same numbers: three sheets of lit air from the roof breach down to the trap stone.

Outputs:
  - public/assets/ramp/ramp_day_shafts.glb   (1 node `ramp_day_shafts_baked`: 3 sheets, 12 points, 6 triangles, 1 UV set)
  - public/assets/ramp/ramp_day_shaft.png   (128x128 RGBA PNG; linear values, no colour space;
                                              row 0 of the file is v = 0, the roof end: load with flipY = false)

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
OUT_GLB = OUT_DIR / "ramp_day_shafts.glb"
OUT_MAP = OUT_DIR / "ramp_day_shaft.png"

# src/world/ramp/loader.ts, RAMP_DAY_SHAFT
SHAFT_SOURCE = (1.82, 3.38, -5.65)
SHAFT_TARGET = (-0.05, -0.96, -7.85)
SHAFT_SHEETS = 3


def js_round(val: float) -> int:
    """Match JavaScript Math.round() (round half toward +infinity)."""
    return int(math.floor(val + 0.5))


def clamp01(v: float) -> float:
    return 0.0 if v < 0.0 else 1.0 if v > 1.0 else v


def ramp_shaft_profile(u: float, v: float) -> float:
    """src/world/ramp/loader.ts, rampShaftProfile, line for line."""
    uc = clamp01(u)
    vc = clamp01(v)
    top_soft = 1.0 - min(1.0, vc / 0.30)
    top_soft2 = top_soft * top_soft
    edge = math.sin(math.pi * uc) ** (1.15 + 0.75 * top_soft2)
    w_spread = 1.0 + 0.24 * vc
    drift = 0.010 * math.sin(vc * 4.6 + 0.7) + 0.006 * math.cos(vc * 8.2 - 1.1)

    def g(c: float, w: float, sway: float) -> float:
        return math.exp(-(((uc - (c + drift * sway)) / (w * w_spread)) ** 2))

    bands = (
        0.58 * g(0.20, 0.044, 0.7)
        + 0.90 * g(0.35, 0.048, -0.5)
        + 0.98 * g(0.50, 0.050, 0.4)
        + 0.88 * g(0.66, 0.046, -0.6)
        + 0.60 * g(0.81, 0.042, 0.5)
    )
    turb = 0.90 + 0.06 * math.sin(vc * 8.4 + uc * 5.2 + 0.4) + 0.04 * math.cos(vc * 13.5 - uc * 8.8 + 1.3)
    base_bloom = 0.07 + 0.06 * top_soft2
    rays = min(1.0, (base_bloom + (1.0 - base_bloom) * min(1.0, bands) ** 1.08) * turb)
    top_intensity = 1.0 - 0.42 * vc**0.85
    rise = clamp01(vc / 0.18)
    fall = clamp01((1.0 - vc) / 0.40)
    rise_sm = rise * rise * (3.0 - 2.0 * rise)
    fall_sm = fall * fall * (3.0 - 2.0 * fall)
    floor_feather = fall_sm * (0.65 + 0.35 * fall_sm)
    return clamp01(edge * rays * top_intensity * rise_sm * floor_feather)


def save_exact(img: np.ndarray, out_path: Path) -> None:
    """RGBA PNG with nothing but the picture in it (no time, no text), then read back and compared."""
    Image.fromarray(img, mode="RGBA").save(out_path, format="PNG", optimize=True, compress_level=9)
    back = np.asarray(Image.open(out_path).convert("RGBA"))
    if back.shape != img.shape or not np.array_equal(back, img):
        raise SystemExit(f"{out_path.name}: the written file does not read back as computed")


def build_shaft_map(out_path: Path) -> None:
    """The 128x128 map of createRampDayShafts: row y of the file is v = y/127 (flipY = false in the app)."""
    nw = nh = 128
    img = np.zeros((nh, nw, 4), dtype=np.uint8)
    for y in range(nh):
        vf = y / (nh - 1)
        r_tint = 1.0
        g_tint = 0.91 - 0.05 * vf
        b_tint = 0.72 - 0.10 * vf
        for x in range(nw):
            uf = x / (nw - 1)
            p = ramp_shaft_profile(uf, vf)
            img[y, x, 0] = js_round(255 * p * r_tint)
            img[y, x, 1] = js_round(255 * p * g_tint)
            img[y, x, 2] = js_round(255 * p * b_tint)
            img[y, x, 3] = 255
    save_exact(img, out_path)


Vec = tuple[float, float, float]


def add(p: Vec, q: Vec) -> Vec:
    return (p[0] + q[0], p[1] + q[1], p[2] + q[2])


def scaled(p: Vec, k: float) -> Vec:
    return (p[0] * k, p[1] * k, p[2] * k)


def normalized(p: Vec) -> Vec:
    n = math.sqrt(p[0] * p[0] + p[1] * p[1] + p[2] * p[2])
    return (p[0] / n, p[1] / n, p[2] / n)


def axis_angle(p: Vec, axis: Vec, angle: float) -> Vec:
    """THREE.Vector3.applyAxisAngle (Rodrigues)."""
    c, s = math.cos(angle), math.sin(angle)
    d = p[0] * axis[0] + p[1] * axis[1] + p[2] * axis[2]
    cr = (axis[1] * p[2] - axis[2] * p[1], axis[2] * p[0] - axis[0] * p[2], axis[0] * p[1] - axis[1] * p[0])
    return (
        p[0] * c + cr[0] * s + axis[0] * d * (1 - c),
        p[1] * c + cr[1] * s + axis[1] * d * (1 - c),
        p[2] * c + cr[2] * s + axis[2] * d * (1 - c),
    )


def shaft_sheets():
    """createRampDayShafts: the sheets of lit air."""
    axis = normalized(add(SHAFT_TARGET, scaled(SHAFT_SOURCE, -1.0)))
    pos: list[Vec] = []
    uv: list[tuple[float, float]] = []
    idx: list[int] = []
    for k in range(SHAFT_SHEETS):
        t = k - (SHAFT_SHEETS - 1) / 2
        side = normalized(axis_angle((1.0, 0.0, 0.0), axis, t * 0.10))
        a = add(SHAFT_SOURCE, scaled(side, t * 0.02))
        b = add(SHAFT_TARGET, scaled(side, t * 0.05))
        wa, wb = 0.40, 1.08
        base = len(pos)
        for p, w, v in ((a, -wa, 0.0), (a, wa, 0.0), (b, wb, 1.0), (b, -wb, 1.0)):
            pos.append(add(p, scaled(side, w)))
            uv.append((0.0 if w < 0 else 1.0, v))
        idx.extend([base, base + 1, base + 2, base, base + 2, base + 3])
    return pos, uv, idx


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
    build_shaft_map(OUT_MAP)
    pos, uv, idx = shaft_sheets()
    counts = write_glb(
        OUT_GLB,
        "pipeline/ramp/build_day_shafts.py",
        "ramp_day_shafts",
        [{"name": "ramp_day_shafts_baked", "pos": pos, "uv": uv, "idx": idx}],
    )
    nodes = ", ".join(f"{name} {v} verts {t} tris" for name, (v, t) in counts.items())
    print(f"wrote {OUT_GLB.relative_to(ROOT)} ({OUT_GLB.stat().st_size} B; {nodes}) sha256={sha256_file(OUT_GLB)}")
    print(
        f"wrote {OUT_MAP.relative_to(ROOT)} ({OUT_MAP.stat().st_size} B, 128x128 RGBA PNG, read back equal) "
        f"sha256={sha256_file(OUT_MAP)}"
    )


if __name__ == "__main__":
    main()
