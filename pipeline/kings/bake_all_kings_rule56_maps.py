#!/usr/bin/env python3
"""Offline Rule 56 map bake for all Gallery Kings (Kings 1..8).

Replaces the run-time applyKingSatinGold() surface-tuning pass across all 8
king designs by baking each king's surface terms (cavity patina, hammered UV
micro-grain, antique gold warm/metal tint, enamel saturation/gain/blueTint/lapis
lift, roughness floor & enamel roughness cap, metalness multiplier, foot
limestone dust patina) offline into its albedo and ORM PNGs, and baking its
per-slot exposure, north/south-flank exposure, belt-chamfer lift, outSaturation,
and local contrast/knee shaping offline into its RGBM pow4 firelight PNGs.

Reads unbaked source inputs from git ref a760263d (join/candidate-480) by
default so re-running the script is 100% deterministic and idempotent.
"""

from __future__ import annotations

import argparse
import hashlib
import io
import json
import math
import struct
import subprocess
from dataclasses import dataclass
from pathlib import Path
from typing import Optional

import numpy as np
from PIL import Image

DEFAULT_SRC_REF = "a760263d"

# Shared constants for burnished antique gold (Kings 2..8 polish toward S08)
SATIN_METALNESS = 0.92
SATIN_ROUGHNESS_FLOOR = 0.23
SATIN_WARM_TINT = np.array([0.96, 1.32, 2.15], dtype=np.float32)
SATIN_CAVITY_FLOOR = 0.50
SATIN_CAVITY_ROUGHNESS = 0.30
SATIN_RIDGE_GAIN = 1.12
SATIN_GRAIN_CELLS = (240.0, 900.0)
SATIN_GRAIN_ROUGHNESS = 0.06
SATIN_GRAIN_COLOUR = 0.06
SATIN_OUT_SATURATION = 0.92
SATIN_LAPIS_LIFT = np.array([0.55, 1.0, 2.8], dtype=np.float32)
SATIN_KNEE_START = 0.35
SATIN_KNEE_CEILING = 0.82


@dataclass(frozen=True)
class KingBakeSpec:
    king_id: str
    slot: str
    glb: str
    albedo: str
    orm: str
    fires: tuple[tuple[str, str], ...]
    manifest: str
    exposure: float
    enamel_sat: float
    enamel_gain: float
    enamel_rough_cap: float
    contrast: float
    blue_lift: float
    saturation: float
    metal_tint: tuple[float, float, float] = (1.0, 1.0, 1.0)
    metal_rough_scale: float = 1.0
    blue_tint: Optional[tuple[float, float, float]] = None
    belt_chamfer: float = 0.0
    south_face_exposure: Optional[float] = None
    north_face_exposure: Optional[float] = None
    local_base_y: Optional[float] = None
    local_turn_y_deg: float = 0.0


KINGS: dict[str, KingBakeSpec] = {
    "king1": KingBakeSpec(
        king_id="king1",
        slot="left_1",
        glb="public/assets/gallery/bay1/king_left1.glb",
        albedo="public/assets/gallery/bay1/maps/king_left1_albedo.png",
        orm="public/assets/gallery/bay1/maps/king_left1_orm.png",
        fires=(
            ("public/assets/gallery/bay1/fires_left2_king1.png", "public/assets/gallery/bay1/fires_left2_king1.json"),
            ("public/assets/gallery/bay1/fires_left3_king1.png", "public/assets/gallery/bay1/fires_left3_king1.json"),
            ("public/assets/gallery/bay1/fires_left4_king1.png", "public/assets/gallery/bay1/fires_left4_king1.json"),
            ("public/assets/gallery/bay1/fires_right2_king1.png", "public/assets/gallery/bay1/fires_right2_king1.json"),
            ("public/assets/gallery/bay1/fires_right3_king1.png", "public/assets/gallery/bay1/fires_right3_king1.json"),
        ),
        manifest="public/assets/gallery/bay1/manifest.json",
        exposure=1.0,
        enamel_sat=1.22,
        enamel_gain=0.92,
        enamel_rough_cap=0.48,
        contrast=1.0,
        blue_lift=0.50,
        saturation=1.05,
        metal_tint=(1.05, 1.00, 0.86),
        metal_rough_scale=0.88,
    ),
    "king2": KingBakeSpec(
        king_id="king2",
        slot="right_2",
        glb="public/assets/gallery/kings/king2/king2.glb",
        albedo="public/assets/gallery/kings/king2/king2_albedo.png",
        orm="public/assets/gallery/kings/king2/king2_orm.png",
        fires=(
            ("public/assets/gallery/kings/king2/king2_fire_right2.png", "public/assets/gallery/kings/king2/king2_fire_right2.json"),
            ("public/assets/gallery/kings/king2/king2_fire_right3.png", "public/assets/gallery/kings/king2/king2_fire_right3.json"),
        ),
        manifest="public/assets/gallery/kings/king2/manifest.json",
        exposure=0.88,
        enamel_sat=1.50,
        enamel_gain=1.06,
        enamel_rough_cap=0.38,
        contrast=1.18,
        blue_lift=1.0,
        blue_tint=(0.38, 0.72, 1.15),
        saturation=1.15,
        metal_tint=(1.04, 1.00, 0.88),
    ),
    "king3": KingBakeSpec(
        king_id="king3",
        slot="left_3",
        glb="public/assets/gallery/kings/king3/king3.glb",
        albedo="public/assets/gallery/kings/king3/maps/king3_albedo.png",
        orm="public/assets/gallery/kings/king3/maps/king3_orm.png",
        fires=(
            ("public/assets/gallery/kings/king3/fires_left_3.png", "public/assets/gallery/kings/king3/fires_left_3.json"),
            ("public/assets/gallery/kings/king3/fires_left_4.png", "public/assets/gallery/kings/king3/fires_left_4.json"),
            ("public/assets/gallery/kings/king3/fires_right_3.png", "public/assets/gallery/kings/king3/fires_right_3.json"),
            ("public/assets/gallery/kings/king3/fires_right_4.png", "public/assets/gallery/kings/king3/fires_right_4.json"),
        ),
        manifest="public/assets/gallery/kings/king3/manifest.json",
        exposure=0.74,
        enamel_sat=1.56,
        enamel_gain=1.14,
        enamel_rough_cap=0.36,
        contrast=1.18,
        blue_lift=0.60,
        saturation=1.16,
        metal_tint=(1.07, 1.02, 0.84),
        metal_rough_scale=0.82,
        local_base_y=-2.80,
        local_turn_y_deg=90.0,
    ),
    "king4": KingBakeSpec(
        king_id="king4",
        slot="left_4",
        glb="public/assets/gallery/kings/king4/king4.glb",
        albedo="public/assets/gallery/kings/king4/maps/king4_albedo.png",
        orm="public/assets/gallery/kings/king4/maps/king4_orm.png",
        fires=(
            ("public/assets/gallery/kings/king4/fires_left_4.png", "public/assets/gallery/kings/king4/fires_left_4.json"),
            ("public/assets/gallery/kings/king4/fires_left_5.png", "public/assets/gallery/kings/king4/fires_left_5.json"),
            ("public/assets/gallery/kings/king4/fires_right_4.png", "public/assets/gallery/kings/king4/fires_right_4.json"),
            ("public/assets/gallery/kings/king4/fires_right_5.png", "public/assets/gallery/kings/king4/fires_right_5.json"),
        ),
        manifest="public/assets/gallery/kings/king4/manifest.json",
        exposure=0.68,
        enamel_sat=1.48,
        enamel_gain=1.08,
        enamel_rough_cap=0.38,
        contrast=1.18,
        blue_lift=0.92,
        blue_tint=(0.45, 0.95, 2.15),
        saturation=1.14,
        metal_tint=(1.04, 1.01, 0.88),
        north_face_exposure=0.70,
        local_base_y=-2.80,
        local_turn_y_deg=90.0,
    ),
    "king5": KingBakeSpec(
        king_id="king5",
        slot="right_4",
        glb="public/assets/gallery/kings/king5/king5.glb",
        albedo="public/assets/gallery/kings/king5/maps/king5_albedo.png",
        orm="public/assets/gallery/kings/king5/maps/king5_orm.png",
        fires=(
            ("public/assets/gallery/kings/king5/fires_right_4.png", "public/assets/gallery/kings/king5/fires_right_4.json"),
            ("public/assets/gallery/kings/king5/fires_right_5.png", "public/assets/gallery/kings/king5/fires_right_5.json"),
            ("public/assets/gallery/kings/king5/fires_left_4.png", "public/assets/gallery/kings/king5/fires_left_4.json"),
            ("public/assets/gallery/kings/king5/fires_left_5.png", "public/assets/gallery/kings/king5/fires_left_5.json"),
        ),
        manifest="public/assets/gallery/kings/king5/manifest.json",
        exposure=0.66,
        enamel_sat=1.50,
        enamel_gain=1.18,
        enamel_rough_cap=0.38,
        contrast=1.18,
        blue_lift=0.82,
        saturation=1.14,
        metal_tint=(1.04, 1.01, 0.88),
        local_base_y=-2.80,
        local_turn_y_deg=-90.0,
    ),
    "king6": KingBakeSpec(
        king_id="king6",
        slot="left_2",
        glb="public/assets/gallery/kings/king6/king6.glb",
        albedo="public/assets/gallery/kings/king6/king6_albedo.png",
        orm="public/assets/gallery/kings/king6/king6_orm.png",
        fires=(
            ("public/assets/gallery/kings/king6/king6_fires_left2.png", "public/assets/gallery/kings/king6/king6_fires_left2.json"),
            ("public/assets/gallery/kings/king6/king6_fires_left3.png", "public/assets/gallery/kings/king6/king6_fires_left3.json"),
        ),
        manifest="public/assets/gallery/kings/king6/manifest.json",
        exposure=0.74,
        enamel_sat=1.56,
        enamel_gain=1.28,
        enamel_rough_cap=0.38,
        contrast=1.22,
        blue_lift=1.0,
        blue_tint=(1.05, 1.42, 2.38),
        saturation=1.16,
        metal_tint=(1.07, 1.00, 0.82),
        metal_rough_scale=0.62,
    ),
    "king7": KingBakeSpec(
        king_id="king7",
        slot="right_1",
        glb="public/assets/gallery/kings/king7/king7.glb",
        albedo="public/assets/gallery/kings/king7/king7_albedo.png",
        orm="public/assets/gallery/kings/king7/king7_orm.png",
        fires=(
            ("public/assets/gallery/kings/king7/king7_fires_left2.png", "public/assets/gallery/kings/king7/king7_fires_left2.json"),
            ("public/assets/gallery/kings/king7/king7_fires_right2.png", "public/assets/gallery/kings/king7/king7_fires_right2.json"),
        ),
        manifest="public/assets/gallery/kings/king7/manifest.json",
        exposure=0.96,
        enamel_sat=1.64,
        enamel_gain=1.36,
        enamel_rough_cap=0.36,
        contrast=1.16,
        blue_lift=0.50,
        saturation=1.08,
        metal_tint=(1.01, 1.00, 0.94),
        belt_chamfer=0.70,
        south_face_exposure=0.78,
    ),
    "king8": KingBakeSpec(
        king_id="king8",
        slot="right_3",
        glb="public/assets/gallery/kings/king8/king8.glb",
        albedo="public/assets/gallery/kings/king8/king8_albedo.png",
        orm="public/assets/gallery/kings/king8/king8_orm.png",
        fires=(
            ("public/assets/gallery/kings/king8/king8_fires_left3.png", "public/assets/gallery/kings/king8/king8_fires_left3.json"),
            ("public/assets/gallery/kings/king8/king8_fires_left4.png", "public/assets/gallery/kings/king8/king8_fires_left4.json"),
            ("public/assets/gallery/kings/king8/king8_fires_right3.png", "public/assets/gallery/kings/king8/king8_fires_right3.json"),
            ("public/assets/gallery/kings/king8/king8_fires_right4.png", "public/assets/gallery/kings/king8/king8_fires_right4.json"),
        ),
        manifest="public/assets/gallery/kings/king8/manifest.json",
        exposure=0.68,
        enamel_sat=1.58,
        enamel_gain=0.86,
        enamel_rough_cap=0.44,
        contrast=1.18,
        blue_lift=0.85,
        blue_tint=(0.32, 0.64, 1.50),
        saturation=1.16,
        metal_tint=(1.05, 1.00, 0.87),
    ),
}


def git_read_bytes(ref: str, rel_path: str) -> bytes:
    return subprocess.check_output(["git", "show", f"{ref}:{rel_path}"])


def srgb_to_linear(c: np.ndarray) -> np.ndarray:
    return np.where(c <= 0.04045, c / 12.92, np.power((c + 0.055) / 1.055, 2.4)).astype(np.float32)


def linear_to_srgb(c: np.ndarray) -> np.ndarray:
    c = np.clip(c, 0.0, 1.0)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * np.power(c, 1.0 / 2.4) - 0.055).astype(np.float32)


def smoothstep(e0: float, e1: float, x: np.ndarray) -> np.ndarray:
    t = np.clip((x - e0) / (e1 - e0), 0.0, 1.0)
    return (t * t * (3.0 - 2.0 * t)).astype(np.float32)


def king_hash(p: np.ndarray) -> np.ndarray:
    d = p[..., 0] * 127.1 + p[..., 1] * 311.7
    v = np.sin(d) * 43758.5453
    return (v - np.floor(v)).astype(np.float32)


def king_grain(width: int, height: int) -> np.ndarray:
    ys = (np.arange(height, dtype=np.float32) + 0.5) / height
    xs = (np.arange(width, dtype=np.float32) + 0.5) / width
    u, v = np.meshgrid(xs, ys)
    uv = np.stack([u, v], axis=-1)
    c0 = np.floor(uv * SATIN_GRAIN_CELLS[0])
    c1 = np.floor(uv * SATIN_GRAIN_CELLS[1])
    h0 = king_hash(c0) - 0.5
    h1 = king_hash(c1) - 0.5
    return (h0 * 1.2 + h1 * 0.8).astype(np.float32)


def load_glb_mesh(glb_bytes: bytes) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    magic, _version, _length = struct.unpack_from("<4sII", glb_bytes, 0)
    if magic != b"glTF":
        raise ValueError("Invalid GLB magic")
    offset = 12
    json_chunk = None
    bin_chunk = None
    while offset < len(glb_bytes):
        chunk_len, chunk_type = struct.unpack_from("<I4s", glb_bytes, offset)
        offset += 8
        chunk_data = glb_bytes[offset : offset + chunk_len]
        offset += chunk_len
        if chunk_type == b"JSON":
            json_chunk = json.loads(chunk_data.decode("utf-8"))
        elif chunk_type == b"BIN\x00":
            bin_chunk = chunk_data
    assert json_chunk is not None and bin_chunk is not None

    comp_dtype = {
        5120: np.int8,
        5121: np.uint8,
        5122: np.int16,
        5123: np.uint16,
        5125: np.uint32,
        5126: np.float32,
    }
    type_count = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}

    def read_accessor(idx: int) -> np.ndarray:
        acc = json_chunk["accessors"][idx]
        bv = json_chunk["bufferViews"][acc["bufferView"]]
        byte_off = bv.get("byteOffset", 0) + acc.get("byteOffset", 0)
        dt = np.dtype(comp_dtype[acc["componentType"]])
        n_comp = type_count[acc["type"]]
        count = acc["count"]
        stride = bv.get("byteStride")
        if stride and stride != dt.itemsize * n_comp:
            out = np.empty((count, n_comp), dtype=dt)
            for i in range(count):
                start = byte_off + i * stride
                out[i] = np.frombuffer(bin_chunk, dtype=dt, count=n_comp, offset=start)
            return out
        arr = np.frombuffer(bin_chunk, dtype=dt, count=count * n_comp, offset=byte_off)
        return arr.reshape((count, n_comp)) if n_comp > 1 else arr

    all_pos, all_nrm, all_uv, all_idx = [], [], [], []
    vert_offset = 0
    for mesh in json_chunk["meshes"]:
        for prim in mesh["primitives"]:
            attrs = prim["attributes"]
            pos = read_accessor(attrs["POSITION"]).astype(np.float32)
            nrm = read_accessor(attrs["NORMAL"]).astype(np.float32)
            uv = read_accessor(attrs["TEXCOORD_0"]).astype(np.float32)
            if "indices" in prim:
                idx = read_accessor(prim["indices"]).astype(np.int32)
            else:
                idx = np.arange(len(pos), dtype=np.int32)
            all_pos.append(pos)
            all_nrm.append(nrm)
            all_uv.append(uv)
            all_idx.append(idx + vert_offset)
            vert_offset += len(pos)

    return (
        np.concatenate(all_pos, axis=0),
        np.concatenate(all_nrm, axis=0),
        np.concatenate(all_uv, axis=0),
        np.concatenate(all_idx, axis=0).reshape(-1, 3),
    )


def rasterize_uv_attributes(
    pos: np.ndarray,
    nrm: np.ndarray,
    uv: np.ndarray,
    tris: np.ndarray,
    size: int,
) -> tuple[np.ndarray, np.ndarray]:
    world_y = np.zeros((size, size), dtype=np.float32)
    world_n = np.zeros((size, size, 3), dtype=np.float32)
    covered = np.zeros((size, size), dtype=bool)

    px = uv[:, 0] * size - 0.5
    py = uv[:, 1] * size - 0.5

    x0, y0 = px[tris[:, 0]], py[tris[:, 0]]
    x1, y1 = px[tris[:, 1]], py[tris[:, 1]]
    x2, y2 = px[tris[:, 2]], py[tris[:, 2]]

    wy0, wy1, wy2 = pos[tris[:, 0], 1], pos[tris[:, 1], 1], pos[tris[:, 2], 1]
    wn0, wn1, wn2 = nrm[tris[:, 0]], nrm[tris[:, 1]], nrm[tris[:, 2]]

    min_x = np.maximum(0, np.floor(np.minimum(np.minimum(x0, x1), x2)).astype(np.int32))
    max_x = np.minimum(size - 1, np.ceil(np.maximum(np.maximum(x0, x1), x2)).astype(np.int32))
    min_y = np.maximum(0, np.floor(np.minimum(np.minimum(y0, y1), y2)).astype(np.int32))
    max_y = np.minimum(size - 1, np.ceil(np.maximum(np.maximum(y0, y1), y2)).astype(np.int32))

    denom = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2)
    valid = np.abs(denom) > 1e-8

    for i in np.flatnonzero(valid):
        lx, hx = int(min_x[i]), int(max_x[i])
        ly, hy = int(min_y[i]), int(max_y[i])
        if lx > hx or ly > hy:
            continue
        inv_d = 1.0 / denom[i]
        gx = np.arange(lx, hx + 1, dtype=np.float32)[None, :]
        gy = np.arange(ly, hy + 1, dtype=np.float32)[:, None]
        w0 = ((y1[i] - y2[i]) * (gx - x2[i]) + (x2[i] - x1[i]) * (gy - y2[i])) * inv_d
        w1 = ((y2[i] - y0[i]) * (gx - x2[i]) + (x0[i] - x2[i]) * (gy - y2[i])) * inv_d
        w2 = 1.0 - w0 - w1
        inside = (w0 >= -1e-4) & (w1 >= -1e-4) & (w2 >= -1e-4)
        if not np.any(inside):
            continue
        sub_y = world_y[ly : hy + 1, lx : hx + 1]
        sub_n = world_n[ly : hy + 1, lx : hx + 1]
        sub_c = covered[ly : hy + 1, lx : hx + 1]
        sub_y[inside] = (w0 * wy0[i] + w1 * wy1[i] + w2 * wy2[i])[inside]
        nn = w0[..., None] * wn0[i] + w1[..., None] * wn1[i] + w2[..., None] * wn2[i]
        nlen = np.maximum(np.linalg.norm(nn, axis=-1, keepdims=True), 1e-6)
        sub_n[inside] = (nn / nlen)[inside]
        sub_c[inside] = True

    for _ in range(4):
        missing = ~covered
        if not np.any(missing):
            break
        acc_y = np.zeros_like(world_y)
        acc_n = np.zeros_like(world_n)
        cnt = np.zeros((size, size), dtype=np.float32)
        for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            sy0, sy1 = max(0, -dy), min(size, size - dy)
            sx0, sx1 = max(0, -dx), min(size, size - dx)
            ty0, ty1 = max(0, dy), min(size, size + dy)
            tx0, tx1 = max(0, dx), min(size, size + dx)
            c_src = covered[sy0:sy1, sx0:sx1]
            acc_y[ty0:ty1, tx0:tx1] += np.where(c_src, world_y[sy0:sy1, sx0:sx1], 0.0)
            acc_n[ty0:ty1, tx0:tx1] += np.where(c_src[..., None], world_n[sy0:sy1, sx0:sx1], 0.0)
            cnt[ty0:ty1, tx0:tx1] += c_src.astype(np.float32)
        fill = missing & (cnt > 0)
        world_y[fill] = acc_y[fill] / cnt[fill]
        nn = acc_n[fill]
        nlen = np.maximum(np.linalg.norm(nn, axis=-1, keepdims=True), 1e-6)
        world_n[fill] = nn / nlen
        covered[fill] = True

    return world_y, world_n


def decode_rgbm_pow4(rgba_u8: np.ndarray, peak_range: float) -> np.ndarray:
    f = rgba_u8.astype(np.float32) / 255.0
    m = f[..., 3:4]
    return f[..., :3] * (m * m * m * m) * peak_range


def encode_rgbm_pow4(rgb_lin: np.ndarray, peak_range: float) -> np.ndarray:
    rgb = np.maximum(rgb_lin, 0.0) / max(peak_range, 1e-6)
    max_c = np.max(rgb, axis=-1, keepdims=True)
    m = np.clip(np.power(np.maximum(max_c, 0.0), 0.25), 0.0, 1.0)
    m_u8 = np.clip(np.ceil(m * 255.0), 0.0, 255.0)
    m_q = m_u8 / 255.0
    denom = np.maximum(m_q * m_q * m_q * m_q, 1e-12)
    rgb_q = np.where(m_u8 > 0, np.clip(rgb / denom, 0.0, 1.0), 0.0)
    out = np.empty((*rgb.shape[:2], 4), dtype=np.uint8)
    out[..., :3] = np.clip(np.floor(rgb_q * 255.0 + 0.5), 0, 255).astype(np.uint8)
    out[..., 3] = m_u8[..., 0].astype(np.uint8)
    return out


def sync_manifest(manifest_path: Path) -> None:
    manifest = json.loads(manifest_path.read_text())
    entries = manifest.get("files") if isinstance(manifest, dict) else None
    if not isinstance(entries, list):
        return
    base_dir = manifest_path.parent
    for entry in entries:
        rel = entry.get("path") or entry.get("file")
        if not rel:
            continue
        p = Path(rel)
        if not p.exists():
            p = base_dir / rel
        if not p.exists():
            continue
        data = p.read_bytes()
        entry["bytes"] = len(data)
        entry["sha256"] = hashlib.sha256(data).hexdigest()
        if isinstance(entry.get("size"), int) and str(p).endswith(".png"):
            with Image.open(p) as im:
                entry["size"] = [im.width, im.height]
    manifest_path.write_text(json.dumps(manifest, indent=2) + "\n")


def sync_parts_json(paths: list[Path]) -> None:
    parts_path = Path("parts/PARTS.json")
    if not parts_path.exists():
        return
    sha_by_rel = {
        p.as_posix(): hashlib.sha256(p.read_bytes()).hexdigest()
        for p in paths
        if p.exists()
    }
    if not sha_by_rel:
        return
    data = json.loads(parts_path.read_text())

    def walk(obj: object) -> None:
        if isinstance(obj, dict):
            rel = obj.get("path")
            if isinstance(rel, str) and rel in sha_by_rel and "sha256" in obj:
                obj["sha256"] = sha_by_rel[rel]
            for v in obj.values():
                walk(v)
        elif isinstance(obj, list):
            for v in obj:
                walk(v)

    walk(data)
    parts_path.write_text(json.dumps(data, indent=2) + "\n")


def bake_one(spec: KingBakeSpec, src_ref: str) -> None:
    print(f"[bake] {spec.king_id} ({spec.slot}) from {src_ref}...")
    glb_bytes = git_read_bytes(src_ref, spec.glb)
    albedo_img = Image.open(io.BytesIO(git_read_bytes(src_ref, spec.albedo))).convert("RGB")
    orm_img = Image.open(io.BytesIO(git_read_bytes(src_ref, spec.orm))).convert("RGB")
    aw, ah = albedo_img.size

    pos, nrm, uv, tris = load_glb_mesh(glb_bytes)
    if spec.local_base_y is not None:
        rad = math.radians(spec.local_turn_y_deg)
        c, s = math.cos(rad), math.sin(rad)
        rot_y = np.array([[c, 0.0, s], [0.0, 1.0, 0.0], [-s, 0.0, c]], dtype=np.float32)
        pos = pos @ rot_y.T
        nrm = nrm @ rot_y.T
        pos[:, 1] += spec.local_base_y

    wy_1024, wn_1024 = rasterize_uv_attributes(pos, nrm, uv, tris, 1024)
    wy_alb = np.array(Image.fromarray(wy_1024, mode="F").resize((aw, ah), resample=Image.BILINEAR), dtype=np.float32)
    wn_alb_z = np.array(Image.fromarray(wn_1024[..., 2], mode="F").resize((aw, ah), resample=Image.BILINEAR), dtype=np.float32)

    albedo_srgb = np.asarray(albedo_img, dtype=np.float32) / 255.0
    diff_lin = srgb_to_linear(albedo_srgb)
    orm_u8 = np.asarray(orm_img, dtype=np.uint8)
    orm_f = orm_u8.astype(np.float32) / 255.0
    ao, rough, metal = orm_f[..., 0], orm_f[..., 1], orm_f[..., 2]

    king_cavity = 1.0 - smoothstep(0.05, 0.60, ao)
    grain = king_grain(aw, ah)

    king_blue_raw = smoothstep(0.0, 0.03, diff_lin[..., 2] - np.maximum(diff_lin[..., 0], diff_lin[..., 1]))
    king_paint = np.maximum(1.0 - metal, king_blue_raw)
    king_luma = diff_lin[..., 0] * 0.2126 + diff_lin[..., 1] * 0.7152 + diff_lin[..., 2] * 0.0722
    king_enamel = (
        np.maximum(king_luma[..., None] + (diff_lin - king_luma[..., None]) * spec.enamel_sat, 0.0)
        * spec.enamel_gain
    )
    king_blue = king_blue_raw * (1.0 - metal)
    lapis_base = np.array(spec.blue_tint, dtype=np.float32) if spec.blue_tint else SATIN_LAPIS_LIFT
    lapis_mul = 1.0 + (lapis_base - 1.0) * spec.blue_lift
    king_enamel = king_enamel * (1.0 + (lapis_mul[None, None, :] - 1.0) * king_blue[..., None])

    gold_tint = SATIN_WARM_TINT * np.array(spec.metal_tint, dtype=np.float32)
    cavity_scale = SATIN_RIDGE_GAIN + (SATIN_CAVITY_FLOOR - SATIN_RIDGE_GAIN) * king_cavity
    king_gold = (
        diff_lin
        * gold_tint[None, None, :]
        * cavity_scale[..., None]
        * (1.0 + SATIN_GRAIN_COLOUR * grain)[..., None]
    )

    baked_diff = king_gold * (1.0 - king_paint[..., None]) + king_enamel * king_paint[..., None]

    metal_rough_base = rough * (spec.metal_rough_scale + (1.0 - spec.metal_rough_scale) * king_paint)
    baked_rough = np.clip(
        metal_rough_base + king_cavity * SATIN_CAVITY_ROUGHNESS + grain * SATIN_GRAIN_ROUGHNESS,
        SATIN_ROUGHNESS_FLOOR,
        1.0,
    )
    baked_rough = baked_rough * (1.0 - king_paint) + np.minimum(baked_rough, spec.enamel_rough_cap) * king_paint

    # Foot limestone dust patina (worldY < -2.64)
    foot_dust = np.where(
        wy_alb < -2.64,
        smoothstep(-2.64, -2.86, wy_alb) * (0.42 + 0.30 * king_cavity),
        0.0,
    )
    dust_col = np.array([0.18, 0.13, 0.085], dtype=np.float32)
    baked_diff = baked_diff * (1.0 - 0.56 * foot_dust[..., None]) + dust_col[None, None, :] * (0.56 * foot_dust[..., None])
    baked_rough = baked_rough * (1.0 - 0.72 * foot_dust) + 0.88 * (0.72 * foot_dust)
    baked_metal = metal * (1.0 - 0.68 * foot_dust) * SATIN_METALNESS

    # Split exposure + directional face exposure across albedo (scales metallic F0 specular) and fire sheets
    face_alb_mul = np.ones((ah, aw), dtype=np.float32)
    if spec.south_face_exposure is not None:
        st = smoothstep(0.05, 0.50, -wn_alb_z)
        face_alb_mul *= 1.0 + (math.sqrt(spec.south_face_exposure) - 1.0) * st
    if spec.north_face_exposure is not None:
        nt = smoothstep(0.05, 0.50, wn_alb_z)
        face_alb_mul *= 1.0 + (math.sqrt(spec.north_face_exposure) - 1.0) * nt
    baked_diff = baked_diff * (math.sqrt(spec.exposure) * face_alb_mul)[..., None]

    albedo_out_u8 = np.clip(np.floor(linear_to_srgb(baked_diff) * 255.0 + 0.5), 0, 255).astype(np.uint8)
    orm_out_u8 = np.empty((ah, aw, 3), dtype=np.uint8)
    orm_out_u8[..., 0] = orm_u8[..., 0]
    orm_out_u8[..., 1] = np.clip(np.floor(np.clip(baked_rough, 0.0, 1.0) * 255.0 + 0.5), 0, 255).astype(np.uint8)
    orm_out_u8[..., 2] = np.clip(np.floor(np.clip(baked_metal, 0.0, 1.0) * 255.0 + 0.5), 0, 255).astype(np.uint8)

    albedo_dst = Path(spec.albedo).with_suffix(".webp")
    orm_dst = Path(spec.orm).with_suffix(".webp")
    Image.fromarray(albedo_out_u8, mode="RGB").save(
        albedo_dst, format="WEBP", lossless=True, exact=True, quality=100, method=6
    )
    Image.fromarray(orm_out_u8, mode="RGB").save(
        orm_dst, format="WEBP", lossless=True, exact=True, quality=100, method=6
    )
    written_paths = [albedo_dst, orm_dst]

    # Bake firelight maps (remaining sqrt(exposure), directional flank, belt chamfer, outSaturation, contrast/knee)
    fire_data = []
    fw, fh = 0, 0
    for f_png, f_json in spec.fires:
        im = Image.open(io.BytesIO(git_read_bytes(src_ref, f_png))).convert("RGBA")
        fw, fh = im.size
        meta = json.loads(git_read_bytes(src_ref, f_json))
        rng = float(meta["range"])
        lin = decode_rgbm_pow4(np.asarray(im, dtype=np.uint8), rng)
        fire_data.append((f_png, rng, lin))

    wy_f = wy_1024 if (fw, fh) == (1024, 1024) else np.array(Image.fromarray(wy_1024, mode="F").resize((fw, fh), resample=Image.BILINEAR), dtype=np.float32)
    wn_f_y = wn_1024[..., 1] if (fw, fh) == (1024, 1024) else np.array(Image.fromarray(wn_1024[..., 1], mode="F").resize((fw, fh), resample=Image.BILINEAR), dtype=np.float32)
    wn_f_z = wn_1024[..., 2] if (fw, fh) == (1024, 1024) else np.array(Image.fromarray(wn_1024[..., 2], mode="F").resize((fw, fh), resample=Image.BILINEAR), dtype=np.float32)

    face_f_mul = np.ones((fh, fw), dtype=np.float32)
    if spec.south_face_exposure is not None:
        st = smoothstep(0.05, 0.50, -wn_f_z)
        face_f_mul *= 1.0 + (math.sqrt(spec.south_face_exposure) - 1.0) * st
    if spec.north_face_exposure is not None:
        nt = smoothstep(0.05, 0.50, wn_f_z)
        face_f_mul *= 1.0 + (math.sqrt(spec.north_face_exposure) - 1.0) * nt
    slot_exp = math.sqrt(spec.exposure) * face_f_mul

    belt_boost = np.ones((fh, fw), dtype=np.float32)
    if spec.belt_chamfer > 0.0:
        belt_y = smoothstep(-0.62, -0.44, wy_f) * (1.0 - smoothstep(-0.34, -0.18, wy_f))
        belt_up = smoothstep(0.10, 0.65, wn_f_y)
        belt_boost = 1.0 + (spec.belt_chamfer * 0.45) * belt_y * belt_up

    out_sat = SATIN_OUT_SATURATION * spec.saturation

    def apply_out_sat(rgb: np.ndarray) -> np.ndarray:
        luma = rgb[..., 0] * 0.2126 + rgb[..., 1] * 0.7152 + rgb[..., 2] * 0.0722
        return np.maximum(luma[..., None] + (rgb - luma[..., None]) * out_sat, 0.0)

    sat_fires = [(f_png, rng, apply_out_sat(lin)) for (f_png, rng, lin) in fire_data]
    total_lin = np.zeros((fh, fw, 3), dtype=np.float32)
    for _, _, lin in sat_fires:
        total_lin += lin
    total_lin *= (slot_exp * belt_boost)[..., None]

    approx_out = np.max(total_lin, axis=-1) * 0.48
    nz = approx_out > 1e-4
    c_val = np.where(nz, SATIN_KNEE_START * np.power(np.maximum(approx_out, 1e-4) / SATIN_KNEE_START, spec.contrast), 0.0)
    span = SATIN_KNEE_CEILING - SATIN_KNEE_START
    k_val = np.where(
        c_val > SATIN_KNEE_START,
        SATIN_KNEE_START + span * (1.0 - np.exp(-(c_val - SATIN_KNEE_START) / span)),
        c_val,
    )
    curve_gain = np.where(nz, np.clip(k_val / np.maximum(approx_out, 1e-4), 0.15, 1.8), 1.0)
    final_scale = (slot_exp * belt_boost * curve_gain)[..., None]

    for f_png, rng, lin in sat_fires:
        out_u8 = encode_rgbm_pow4(lin * final_scale, rng)
        f_dst = Path(f_png).with_suffix(".webp")
        Image.fromarray(out_u8, mode="RGBA").save(
            f_dst, format="WEBP", lossless=True, exact=True, quality=100, method=6
        )
        written_paths.append(f_dst)

    sync_manifest(Path(spec.manifest))
    sync_parts_json(written_paths)
    print(f"[bake] DONE {spec.king_id}: albedo={albedo_dst.stat().st_size} B, orm={orm_dst.stat().st_size} B")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--src-ref", default=DEFAULT_SRC_REF)
    parser.add_argument("--king", default="all", help="king1..king8 or 'all' (or comma-separated list)")
    args = parser.parse_args()

    if args.king == "all":
        targets = list(KINGS.keys())
    else:
        targets = [k.strip() for k in args.king.split(",") if k.strip()]

    for k in targets:
        bake_one(KINGS[k], args.src_ref)


if __name__ == "__main__":
    main()
