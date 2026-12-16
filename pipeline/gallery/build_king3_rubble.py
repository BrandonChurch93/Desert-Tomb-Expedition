#!/usr/bin/env python3
"""Deterministic offline builder for Gallery King 3 broken-plinth rubble GLB.

Generates `public/assets/gallery/kings/king3/king3_rubble.glb` (glTF 2.0 binary, 1 draw call,
indexed POSITION + uint8 normalized COLOR_0 + TEXCOORD_0) matching the exact
KING3_RUBBLE placement, fractured cleavage planes, warm firelight vertex shading,
sand-dust contact, and box-projected UVs from `src/world/gallery/kings/spec.ts`.

Zero `bpy` imports; 100% deterministic byte-for-byte across repeated runs.
"""

from __future__ import annotations

import hashlib
import json
import math
import os
import struct
from pathlib import Path
from typing import List, Tuple

import numpy as np

# Exact constants from src/world/gallery/kings/spec.ts (KING3_RUBBLE)
SEED = 30803
FLOOR_CENTRE = (-2.2, -81.55)
FLOOR_HALF = (0.62, 0.75)
FLOOR_Y = -3.5
FLOOR_COUNT = 20
FLOOR_SIZE = (0.094, 0.283)
CHUNKS = [
    (-2.42, -81.62, 0.35),
    (-2.3, -82.4, 0.31),
    (-2.8, -81.3, 0.28),
    (-1.95, -81.95, 0.23),
]
PLINTH_TOP_Y = -2.8
WEDGES = [
    (-3.02, -81.9, 0.1),
    (-2.82, -82.25, 0.085),
    (-3.5, -81.85, 0.075),
    (-2.9, -82.62, 0.07),
    (-3.40, -82.32, 0.195),
    (-3.14, -82.42, 0.135),
]
SETTLE = (0.3, 0.85)
BOXINESS = 0.95
PIT = 0.085
GRAVEL_COUNT = 760
GRAVEL_CENTRE = (-2.25, -81.65)
GRAVEL_SIGMA = (0.52, 0.66)
GRAVEL_X_RANGE = (-2.95, -1.0)
GRAVEL_Z_RANGE = (-83.25, -80.15)
GRAVEL_SIZE = (0.016, 0.062)
GRAVEL_SETTLE = (0.35, 0.9)
GRAVEL_DUST = (0.4, 0.85)

LIT_SRGB = (0.95, 0.68, 0.50)
SHADE_SRGB = (0.36, 0.21, 0.14)
CONTACT_SRGB = (0.14, 0.085, 0.055)
DUST_SRGB = (0.96, 0.72, 0.53)
CONTACT_FADE_M = 0.3
FIRE_M = np.array([-3.4, -1.0, -80.85], dtype=np.float64)
BLOCK_DUST = 0.62


def _imul(a: int, b: int) -> int:
    return ((a & 0xFFFFFFFF) * (b & 0xFFFFFFFF)) & 0xFFFFFFFF


def _mulberry32(seed: int):
    state = seed & 0xFFFFFFFF

    def rnd() -> float:
        nonlocal state
        state = (state + 0x6D2B79F5) & 0xFFFFFFFF
        t = state
        t = _imul(t ^ (t >> 15), t | 1)
        t = (t ^ (t + _imul(t ^ (t >> 7), t | 61))) & 0xFFFFFFFF
        return ((t ^ (t >> 14)) & 0xFFFFFFFF) / 4294967296.0

    return rnd


def _rubble_hash(a: int, b: int, c: int, seed: int) -> float:
    h = (
        _imul(a, 374761393)
        + _imul(b, 668265263)
        + _imul(c, 2147483647)
        + _imul(seed, 1274126177)
    ) & 0xFFFFFFFF
    h = _imul(h ^ (h >> 13), 1274126177)
    return ((h ^ (h >> 16)) & 0xFFFFFFFF) / 4294967296.0


def _srgb_to_linear(c: float) -> float:
    if c <= 0.04045:
        return c / 12.92
    return ((c + 0.055) / 1.055) ** 2.4


def _srgb_vec_to_linear(rgb: Tuple[float, float, float]) -> np.ndarray:
    return np.array([_srgb_to_linear(v) for v in rgb], dtype=np.float64)


def _euler_yxz_matrix(rx: float, ry: float, rz: float) -> np.ndarray:
    cx, sx = math.cos(rx), math.sin(rx)
    cy, sy = math.cos(ry), math.sin(ry)
    cz, sz = math.cos(rz), math.sin(rz)
    # Ry * Rx * Rz (Three.js 'YXZ')
    ry_m = np.array([[cy, 0.0, sy], [0.0, 1.0, 0.0], [-sy, 0.0, cy]], dtype=np.float64)
    rx_m = np.array([[1.0, 0.0, 0.0], [0.0, cx, -sx], [0.0, sx, cx]], dtype=np.float64)
    rz_m = np.array([[cz, -sz, 0.0], [sz, cz, 0.0], [0.0, 0.0, 1.0]], dtype=np.float64)
    return ry_m @ rx_m @ rz_m


def _make_icosahedron(subdiv: int = 1) -> Tuple[np.ndarray, np.ndarray]:
    phi = (1.0 + math.sqrt(5.0)) / 2.0
    verts = [
        (-1.0, phi, 0.0), (1.0, phi, 0.0), (-1.0, -phi, 0.0), (1.0, -phi, 0.0),
        (0.0, -1.0, phi), (0.0, 1.0, phi), (0.0, -1.0, -phi), (0.0, 1.0, -phi),
        (phi, 0.0, -1.0), (phi, 0.0, 1.0), (-phi, 0.0, -1.0), (-phi, 0.0, 1.0),
    ]
    verts = [tuple(np.array(v, dtype=np.float64) / np.linalg.norm(v)) for v in verts]
    faces = [
        (0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11),
        (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6), (7, 1, 8),
        (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9),
        (4, 9, 5), (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1),
    ]
    for _ in range(subdiv):
        mid_cache = {}
        new_faces = []

        def midpoint(i: int, j: int) -> int:
            key = (i, j) if i < j else (j, i)
            if key in mid_cache:
                return mid_cache[key]
            m = np.array(verts[i], dtype=np.float64) + np.array(verts[j], dtype=np.float64)
            m /= np.linalg.norm(m)
            idx = len(verts)
            verts.append(tuple(m))
            mid_cache[key] = idx
            return idx

        for a, b, c in faces:
            ab = midpoint(a, b)
            bc = midpoint(b, c)
            ca = midpoint(c, a)
            new_faces.extend([(a, ab, ca), (b, bc, ab), (c, ca, bc), (ab, bc, ca)])
        faces = new_faces
    return np.array(verts, dtype=np.float64), np.array(faces, dtype=np.int32)


def _make_octahedron() -> Tuple[np.ndarray, np.ndarray]:
    verts = np.array([
        [1.0, 0.0, 0.0], [-1.0, 0.0, 0.0],
        [0.0, 1.0, 0.0], [0.0, -1.0, 0.0],
        [0.0, 0.0, 1.0], [0.0, 0.0, -1.0],
    ], dtype=np.float64)
    faces = np.array([
        [0, 2, 4], [4, 2, 1], [1, 2, 5], [5, 2, 0],
        [4, 3, 0], [1, 3, 4], [5, 3, 1], [0, 3, 5],
    ], dtype=np.int32)
    return verts, faces


def _king3_rubble_blocks():
    rnd = _mulberry32(SEED)
    blocks = []

    def on_floor(x: float, z: float, size: float):
        half = (
            size * (0.8 + 0.45 * rnd()),
            size * (0.5 + 0.35 * rnd()),
            size * (0.75 + 0.45 * rnd()),
        )
        settle = SETTLE[0] + (SETTLE[1] - SETTLE[0]) * rnd()
        blocks.append({
            "position": (x, FLOOR_Y + half[1] * (1.0 - settle), z),
            "halfSize": half,
            "turn": ((rnd() - 0.5) * 0.6, rnd() * math.pi * 2.0, (rnd() - 0.5) * 0.6),
            "baseY": FLOOR_Y,
        })

    for x, z, size in CHUNKS:
        on_floor(x, z, size)
    for _ in range(FLOOR_COUNT):
        far = rnd()
        size = FLOOR_SIZE[1] - (FLOOR_SIZE[1] - FLOOR_SIZE[0]) * (far ** 0.6) * (0.6 + 0.4 * rnd())
        x = FLOOR_CENTRE[0] - FLOOR_HALF[0] + 2.0 * FLOOR_HALF[0] * far * (0.5 + 0.5 * rnd())
        z = FLOOR_CENTRE[1] + (rnd() * 2.0 - 1.0) * FLOOR_HALF[1]
        on_floor(x, z, size)
    for x, z, size in WEDGES:
        half = (size * 1.2, size * 0.6, size)
        blocks.append({
            "position": (x, PLINTH_TOP_Y + half[1] * 0.8, z),
            "halfSize": half,
            "turn": ((rnd() - 0.5) * 0.4, rnd() * math.pi * 2.0, (rnd() - 0.5) * 0.4),
            "baseY": PLINTH_TOP_Y,
        })
    return blocks


def _king3_gravel_chips():
    rnd = _mulberry32(SEED ^ 0x5BD1E995)

    def bell() -> float:
        return (rnd() + rnd() + rnd() - 1.5) * 2.0

    def clamp(v: float, lo: float, hi: float) -> float:
        return max(lo, min(hi, v))

    chips = []
    for _ in range(GRAVEL_COUNT):
        x = clamp(GRAVEL_CENTRE[0] + bell() * GRAVEL_SIGMA[0], GRAVEL_X_RANGE[0], GRAVEL_X_RANGE[1])
        z = clamp(GRAVEL_CENTRE[1] + bell() * GRAVEL_SIGMA[1], GRAVEL_Z_RANGE[0], GRAVEL_Z_RANGE[1])
        if x < -2.62 and z < -81.78 and z > -83.02:
            x = -2.6 + rnd() * 0.3
        size = GRAVEL_SIZE[0] + (GRAVEL_SIZE[1] - GRAVEL_SIZE[0]) * (rnd() ** 1.8)
        half = (
            size * (0.8 + 0.6 * rnd()),
            size * (0.35 + 0.35 * rnd()),
            size * (0.7 + 0.6 * rnd()),
        )
        settle = GRAVEL_SETTLE[0] + (GRAVEL_SETTLE[1] - GRAVEL_SETTLE[0]) * rnd()
        chips.append({
            "position": (x, FLOOR_Y + half[1] * (1.0 - settle), z),
            "halfSize": half,
            "turn": ((rnd() - 0.5) * 0.9, rnd() * math.pi * 2.0, (rnd() - 0.5) * 0.9),
            "baseY": FLOOR_Y,
            "dust": GRAVEL_DUST[0] + (GRAVEL_DUST[1] - GRAVEL_DUST[0]) * rnd(),
        })
    return chips


def build_geometry() -> Tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    lit = _srgb_vec_to_linear(LIT_SRGB)
    shade_col = _srgb_vec_to_linear(SHADE_SRGB)
    contact = _srgb_vec_to_linear(CONTACT_SRGB)
    dust = _srgb_vec_to_linear(DUST_SRGB)

    ico_verts, ico_faces = _make_icosahedron(subdiv=1)
    oct_verts, oct_faces = _make_octahedron()

    blocks = _king3_rubble_blocks()
    chips = _king3_gravel_chips()

    pos_list: List[np.ndarray] = []
    col_list: List[np.ndarray] = []
    uv_list: List[np.ndarray] = []
    idx_list: List[np.ndarray] = []
    vert_offset = 0

    def shade_vertex(
        p: np.ndarray,
        n: np.ndarray,
        base_y: float,
        fade: float,
        dust_share: float,
        noise: float,
        noise2: float,
        uv_offset: float,
        on_plinth_top: bool = False,
    ) -> Tuple[np.ndarray, np.ndarray]:
        to_fire = FIRE_M - p
        ln = np.linalg.norm(to_fire)
        if ln > 1e-9:
            to_fire = to_fire / ln
        ndotf = max(0.0, float(np.dot(n, to_fire)))
        ny = max(0.0, float(n[1]))
        if on_plinth_top:
            shade = min(1.0, 0.34 + 0.48 * ndotf + 0.28 * ny)
        else:
            shade = min(1.0, 0.02 + 0.72 * ndotf + 0.28 * ny)
        col = shade_col + (lit - shade_col) * shade
        up = min(1.0, max(0.0, (float(n[1]) - 0.3) / 0.55))
        dust_lit = dust * (0.5 + 0.5 * shade)
        dust_t = min(1.0, dust_share * (0.35 + 0.65 * up) * (0.7 + 0.6 * noise2))
        col = col + (dust_lit - col) * dust_t
        col = col * (0.76 + 0.32 * noise)
        k = min(1.0, max(0.0, (float(p[1]) - base_y) / max(1e-6, fade)))
        contact_mix = (0.52 + 0.48 * k) if on_plinth_top else (0.06 + 0.94 * k * k)
        col = contact + (col - contact) * contact_mix
        col = np.clip(col, 0.0, 1.0)

        ax, ay, az = abs(float(n[0])), abs(float(n[1])), abs(float(n[2]))
        uv_scale = 1.85
        if ay >= ax and ay >= az:
            uv = np.array([p[0] * uv_scale + uv_offset, p[2] * uv_scale + uv_offset * 0.7], dtype=np.float32)
        elif ax >= az:
            uv = np.array([p[2] * uv_scale + uv_offset, p[1] * uv_scale + uv_offset * 0.7], dtype=np.float32)
        else:
            uv = np.array([p[0] * uv_scale + uv_offset, p[1] * uv_scale + uv_offset * 0.7], dtype=np.float32)
        return col, uv

    # 30 fractured limestone blocks
    for bi, blk in enumerate(blocks):
        rot = _euler_yxz_matrix(*blk["turn"])
        slab = (bi % 3 == 1)
        hs = blk["halfSize"]
        pos_c = np.array([blk["position"][0], blk["position"][1] - (hs[1] * 0.58 if slab else 0.0), blk["position"][2]], dtype=np.float64)
        scale_v = np.array([hs[0] * 1.3, hs[1] * 0.42, hs[2] * 1.15] if slab else hs, dtype=np.float64)

        cut = np.array([
            _rubble_hash(bi, 1, 0, SEED) - 0.5,
            _rubble_hash(bi, 2, 0, SEED) * 0.6,
            _rubble_hash(bi, 3, 0, SEED) - 0.5,
        ], dtype=np.float64)
        cut /= max(1e-9, np.linalg.norm(cut))
        cut_at = 0.48 + 0.28 * _rubble_hash(bi, 4, 0, SEED)

        cut2 = np.array([
            _rubble_hash(bi, 5, 0, SEED) - 0.5,
            0.2 + _rubble_hash(bi, 6, 0, SEED) * 0.5,
            _rubble_hash(bi, 7, 0, SEED) - 0.5,
        ], dtype=np.float64)
        cut2 /= max(1e-9, np.linalg.norm(cut2))
        cut_at2 = 0.54 + 0.26 * _rubble_hash(bi, 8, 0, SEED)
        uv_offset = _rubble_hash(bi, 9, 0, SEED) * 3.7

        wverts = np.zeros_like(ico_verts)
        for vi in range(len(ico_verts)):
            dx, dy, dz = ico_verts[vi]
            cube = 1.0 / max(abs(dx), abs(dy), abs(dz))
            h_pit = _rubble_hash(round(dx * 997), round(dy * 997), round(dz * 997), SEED + bi)
            sc = (1.0 - BOXINESS + BOXINESS * cube * 0.82) * (1.0 + PIT * (h_pit * 2.0 - 1.0))
            w = np.array([dx * sc, dy * sc, dz * sc], dtype=np.float64)
            over = float(np.dot(w, cut)) - cut_at
            if over > 0.0:
                w = w - cut * (over * 0.94)
            over2 = float(np.dot(w, cut2)) - cut_at2
            if over2 > 0.0:
                w = w - cut2 * (over2 * 0.88)
            wverts[vi] = rot @ (w * scale_v) + pos_c

        # Accumulate smooth vertex normals from faces
        vnorms = np.zeros_like(wverts)
        for a, b, c in ico_faces:
            fn = np.cross(wverts[b] - wverts[a], wverts[c] - wverts[a])
            vnorms[a] += fn
            vnorms[b] += fn
            vnorms[c] += fn
        lens = np.linalg.norm(vnorms, axis=1, keepdims=True)
        vnorms = np.divide(vnorms, np.maximum(lens, 1e-9))

        on_plinth_top = blk["baseY"] >= PLINTH_TOP_Y - 0.01
        block_fade = min(CONTACT_FADE_M, hs[1] * 0.9) if on_plinth_top else CONTACT_FADE_M

        b_cols = np.zeros((len(wverts), 3), dtype=np.uint8)
        b_uvs = np.zeros((len(wverts), 2), dtype=np.float32)
        for vi in range(len(wverts)):
            col, uv = shade_vertex(
                wverts[vi],
                vnorms[vi],
                blk["baseY"],
                block_fade,
                BLOCK_DUST,
                _rubble_hash(vi, bi, 11, SEED),
                _rubble_hash(vi, bi, 23, SEED),
                uv_offset,
                on_plinth_top,
            )
            b_cols[vi] = np.round(col * 255.0).astype(np.uint8)
            b_uvs[vi] = uv

        pos_list.append(wverts.astype(np.float32))
        col_list.append(b_cols)
        uv_list.append(b_uvs)
        idx_list.append((ico_faces + vert_offset).astype(np.uint16).reshape(-1))
        vert_offset += len(wverts)

    # 760 gravel chips
    for ci, chip in enumerate(chips):
        rot = _euler_yxz_matrix(*chip["turn"])
        pos_c = np.array(chip["position"], dtype=np.float64)
        scale_v = np.array(chip["halfSize"], dtype=np.float64)
        uv_offset = _rubble_hash(ci, 13, 0, SEED) * 4.1

        wverts = (oct_verts * scale_v) @ rot.T + pos_c
        vnorms = np.zeros_like(wverts)
        for a, b, c in oct_faces:
            fn = np.cross(wverts[b] - wverts[a], wverts[c] - wverts[a])
            vnorms[a] += fn
            vnorms[b] += fn
            vnorms[c] += fn
        lens = np.linalg.norm(vnorms, axis=1, keepdims=True)
        vnorms = np.divide(vnorms, np.maximum(lens, 1e-9))

        c_cols = np.zeros((len(wverts), 3), dtype=np.uint8)
        c_uvs = np.zeros((len(wverts), 2), dtype=np.float32)
        for vi in range(len(wverts)):
            col, uv = shade_vertex(
                wverts[vi],
                vnorms[vi],
                chip["baseY"],
                chip["halfSize"][1] * 1.2,
                chip["dust"],
                _rubble_hash(ci, vi, 31, SEED),
                _rubble_hash(ci, vi, 47, SEED),
                uv_offset,
                False,
            )
            c_cols[vi] = np.round(col * 255.0).astype(np.uint8)
            c_uvs[vi] = uv

        pos_list.append(wverts.astype(np.float32))
        col_list.append(c_cols)
        uv_list.append(c_uvs)
        idx_list.append((oct_faces + vert_offset).astype(np.uint16).reshape(-1))
        vert_offset += len(wverts)

    positions = np.concatenate(pos_list, axis=0)
    colors = np.concatenate(col_list, axis=0)
    uvs = np.concatenate(uv_list, axis=0)
    indices = np.concatenate(idx_list, axis=0)
    return positions, colors, uvs, indices


def write_glb(out_path: Path, positions: np.ndarray, colors: np.ndarray, uvs: np.ndarray, indices: np.ndarray) -> None:
    pos_bytes = positions.astype("<f4").tobytes()
    # Pad RGB uint8 to 4-byte stride (RGBA with A=255 or tightly packed RGB; glTF 2.0 requires 4-byte aligned stride for vertex attributes -> RGBA uint8 is cleanest & 100% spec-compliant)
    rgba = np.concatenate([colors, np.full((len(colors), 1), 255, dtype=np.uint8)], axis=1)
    col_bytes = rgba.astype("u1").tobytes()
    uv_bytes = uvs.astype("<f4").tobytes()
    idx_bytes = indices.astype("<u2").tobytes()

    def pad4(b: bytes) -> bytes:
        rem = len(b) % 4
        return b if rem == 0 else b + b"\x00" * (4 - rem)

    pos_b = pad4(pos_bytes)
    col_b = pad4(col_bytes)
    uv_b = pad4(uv_bytes)
    idx_b = pad4(idx_bytes)

    o_pos = 0
    o_col = o_pos + len(pos_b)
    o_uv = o_col + len(col_b)
    o_idx = o_uv + len(uv_b)
    bin_chunk = pos_b + col_b + uv_b + idx_b

    pmin = [float(x) for x in positions.min(axis=0)]
    pmax = [float(x) for x in positions.max(axis=0)]

    gltf = {
        "asset": {"version": "2.0", "generator": "pipeline/gallery/build_king3_rubble.py"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"name": "gallery_king3_rubble", "mesh": 0}],
        "meshes": [{
            "name": "gallery_king3_rubble",
            "primitives": [{
                "attributes": {"POSITION": 0, "COLOR_0": 1, "TEXCOORD_0": 2},
                "indices": 3,
                "mode": 4,
            }],
        }],
        "buffers": [{"byteLength": len(bin_chunk)}],
        "bufferViews": [
            {"buffer": 0, "byteOffset": o_pos, "byteLength": len(pos_bytes), "target": 34962},
            {"buffer": 0, "byteOffset": o_col, "byteLength": len(col_bytes), "target": 34962},
            {"buffer": 0, "byteOffset": o_uv, "byteLength": len(uv_bytes), "target": 34962},
            {"buffer": 0, "byteOffset": o_idx, "byteLength": len(idx_bytes), "target": 34963},
        ],
        "accessors": [
            {"bufferView": 0, "componentType": 5126, "count": int(len(positions)), "type": "VEC3", "min": pmin, "max": pmax},
            {"bufferView": 1, "componentType": 5121, "normalized": True, "count": int(len(colors)), "type": "VEC4"},
            {"bufferView": 2, "componentType": 5126, "count": int(len(uvs)), "type": "VEC2"},
            {"bufferView": 3, "componentType": 5123, "count": int(len(indices)), "type": "SCALAR"},
        ],
    }

    json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    while len(json_bytes) % 4 != 0:
        json_bytes += b" "

    total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_chunk)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    with open(out_path, "wb") as fh:
        fh.write(struct.pack("<III", 0x46546C67, 2, total_len))
        fh.write(struct.pack("<II", len(json_bytes), 0x4E4F534A))
        fh.write(json_bytes)
        fh.write(struct.pack("<II", len(bin_chunk), 0x004E4942))
        fh.write(bin_chunk)


def main() -> None:
    root = Path(__file__).resolve().parents[2]
    out_path = root / "public/assets/gallery/kings/king3/king3_rubble.glb"
    positions, colors, uvs, indices = build_geometry()
    write_glb(out_path, positions, colors, uvs, indices)
    raw = out_path.read_bytes()
    sha = hashlib.sha256(raw).hexdigest()
    print(f"wrote {out_path.relative_to(root)}: {len(raw)} B, {len(positions)} verts, {len(indices) // 3} tris, sha256={sha}")


if __name__ == "__main__":
    main()
