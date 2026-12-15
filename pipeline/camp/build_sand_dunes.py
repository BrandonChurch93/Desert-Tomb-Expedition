"""
Build Dig Camp terrain `camp.dunes-and-sand-ground` via pure Python + NumPy + Pillow.

Generates:
  public/assets/camp/camp_sand_dunes.glb
  public/assets/camp/camp_sand_dunes_albedo.png
  public/assets/camp/camp_sand_dunes_normal.png
  public/assets/camp/camp_sand_dunes_orm.png

Fixes Judge Status 485 Order 3 item 4:
  Replaces uniform mid-ground corduroy striping and noisy foreground speckling with
  organic, gently curved, multi-scale wind-rippled Sahara sand matching a760263d's feel.
"""

import json
import math
import os
import struct
import numpy as np
from PIL import Image, ImageFilter

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT_DIR = os.path.join(REPO_ROOT, "public", "assets", "camp")
os.makedirs(OUT_DIR, exist_ok=True)

GLB_PATH = os.path.join(OUT_DIR, "camp_sand_dunes.glb")
ALBEDO_PATH = os.path.join(OUT_DIR, "camp_sand_dunes_albedo.png")
NORMAL_PATH = os.path.join(OUT_DIR, "camp_sand_dunes_normal.png")
ORM_PATH = os.path.join(OUT_DIR, "camp_sand_dunes_orm.png")

FLOOR_Y = -1.2
SAND_CX, SAND_CZ = 20.362, 51.08
SAND_SX, SAND_SZ = 64.0, 55.0
SAND_ROT_Y = math.radians(35.0)
COS_Y = math.cos(SAND_ROT_Y)
SIN_Y = math.sin(SAND_ROT_Y)
CANYON_X, CANYON_Z = 4.589, 28.553
PHASE_A = 2.18
PHASE_B = 4.62

MOUTH_CLIFFS = [
    (9.0, 32.0, 14.0, 12.0, math.radians(35.0)),
    (22.5, 22.0, 14.0, 12.0, math.radians(35.0)),
]


def smoothstep(e0: float, e1: float, x: float) -> float:
    t = max(0.0, min(1.0, (x - e0) / max(1e-6, e1 - e0)))
    return t * t * (3.0 - 2.0 * t)


def dist_to_segment_2d(px: float, pz: float, ax: float, az: float, bx: float, bz: float) -> float:
    dx, dz = bx - ax, bz - az
    len2 = dx * dx + dz * dz
    if len2 < 1e-8:
        return math.hypot(px - ax, pz - az)
    t = max(0.0, min(1.0, ((px - ax) * dx + (pz - az) * dz) / len2))
    return math.hypot(px - (ax + t * dx), pz - (az + t * dz))


def eval_sand_height_offset(wx: float, wz: float) -> float:
    d_camp = math.hypot(wx - 21.2, wz - 52.8)
    d_path = dist_to_segment_2d(wx, wz, 22.0, 53.0, CANYON_X, CANYON_Z)
    camp_blend = smoothstep(5.8, 12.8, d_camp)
    path_blend = smoothstep(3.4, 8.2, d_path)
    dune_mask = camp_blend * path_blend

    dune_wave = (
        math.sin(wx * 0.14 + wz * 0.10 + PHASE_A) * 0.72
        + math.cos(wx * 0.09 - wz * 0.15 + PHASE_B) * 0.58
        + math.sin((wx + wz) * 0.26 + PHASE_A * 0.5) * 0.28
    )
    ripple = math.sin(wx * 1.1 + wz * 0.7 + PHASE_B) * 0.016 * dune_mask
    base_h = max(0.0, (dune_wave + 0.65) * 0.92) * dune_mask + ripple

    # Subtle expedition trail along approach corridor (12.1, 38.6)
    trail_cx, trail_cz = 12.1, 38.6
    trail_yaw = math.atan2(6.2 - 17.8, 30.8 - 46.2)
    tc, ts = math.cos(trail_yaw), math.sin(trail_yaw)
    rel_x = (wx - trail_cx) * tc - (wz - trail_cz) * ts
    rel_z = (wx - trail_cx) * ts + (wz - trail_cz) * tc
    u = (rel_x + 1.3) / 2.6
    v = (rel_z + 9.8) / 19.6
    if 0.0 < u < 1.0 and 0.0 < v < 1.0:
        curve = math.sin(v * math.pi * 1.35 + 0.4) * 0.13
        uc = u - curve
        ef = smoothstep(0.0, 0.22, uc) * smoothstep(1.0, 0.78, uc)
        vf = smoothstep(0.0, 0.14, v) * smoothstep(1.0, 0.86, v)
        trough = math.exp(-(((uc - 0.32) / 0.06) ** 2)) + math.exp(-(((uc - 0.68) / 0.06) ** 2))
        base_h -= trough * 0.014 * ef * vf
    return base_h


def eval_vertex_color(wx: float, wz: float, h: float) -> tuple[float, float, float]:
    d_gap = math.hypot(wx - CANYON_X, wz - CANYON_Z)
    gap_shade = 0.76 + 0.24 * smoothstep(1.5, 9.5, d_gap)

    d_cliff = 999.0
    for cx, cz, sx, sz, yaw in MOUTH_CLIFFS:
        cc, cs = math.cos(yaw), math.sin(yaw)
        dx, dz = wx - cx, wz - cz
        clx = dx * cc - dz * cs
        clz = dx * cs + dz * cc
        d = math.hypot(max(0.0, abs(clx) - sx * 0.5), max(0.0, abs(clz) - sz * 0.5))
        if d < d_cliff:
            d_cliff = d
    cliff_foot = 0.74 + 0.26 * smoothstep(0.0, 9.0, d_cliff)
    shade = gap_shade * cliff_foot

    # Subtle warm sunlit dune crest variation + broad organic desert ground tone variation
    broad = 0.035 * math.sin(wx * 0.19 + wz * 0.13) + 0.025 * math.cos(wx * 0.11 - wz * 0.22)
    crest = smoothstep(0.15, 1.35, h) * 0.07
    r = min(1.0, max(0.45, shade * (0.98 + crest + broad)))
    g = min(1.0, max(0.42, shade * (0.95 + crest * 0.78 + broad * 0.85)))
    b = min(1.0, max(0.38, shade * (0.91 + crest * 0.45 + broad * 0.65)))
    return (r, g, b)


def build_geometry():
    seg_x, seg_z = 64, 56
    # Wider organic UV tile (~8m per tile) so wind ripples never look like tight uniform corduroy!
    uv_rep_u = 8.0
    uv_rep_v = 7.0

    positions = []
    uvs = []
    colors = []
    indices = []

    for iz in range(seg_z + 1):
        v_frac = iz / seg_z
        lz = (v_frac - 0.5) * SAND_SZ
        for ix in range(seg_x + 1):
            u_frac = ix / seg_x
            lx = (u_frac - 0.5) * SAND_SX
            wx = SAND_CX + lx * COS_Y + lz * SIN_Y
            wz = SAND_CZ - lx * SIN_Y + lz * COS_Y
            h = eval_sand_height_offset(wx, wz)
            wy = FLOOR_Y + h
            positions.append((wx, wy, wz))
            uvs.append((u_frac * uv_rep_u, v_frac * uv_rep_v))
            colors.append(eval_vertex_color(wx, wz, h))

    stride = seg_x + 1
    for iz in range(seg_z):
        for ix in range(seg_x):
            a = iz * stride + ix
            b = a + 1
            c = a + stride + 1
            d = a + stride
            # Upward (+Y) CCW winding in Three.js Y-up
            indices.extend((a, d, c, a, c, b))

    pos_arr = np.asarray(positions, dtype=np.float32)
    uv_arr = np.asarray(uvs, dtype=np.float32)
    col_arr = np.asarray(colors, dtype=np.float32)
    idx_arr = np.asarray(indices, dtype=np.uint32)

    v0 = pos_arr[idx_arr[0::3]]
    v1 = pos_arr[idx_arr[1::3]]
    v2 = pos_arr[idx_arr[2::3]]
    fn = np.cross(v1 - v0, v2 - v0)
    nrm_arr = np.zeros_like(pos_arr)
    np.add.at(nrm_arr, idx_arr[0::3], fn)
    np.add.at(nrm_arr, idx_arr[1::3], fn)
    np.add.at(nrm_arr, idx_arr[2::3], fn)
    nlen = np.linalg.norm(nrm_arr, axis=1, keepdims=True)
    nrm_arr = np.divide(nrm_arr, np.maximum(nlen, 1e-8), dtype=np.float32)

    # Write glTF 2.0 binary (.glb)
    chunks = [idx_arr.tobytes(), pos_arr.tobytes(), nrm_arr.tobytes(), uv_arr.tobytes(), col_arr.tobytes()]
    offsets, lengths, bin_parts = [], [], []
    cursor = 0
    for ch in chunks:
        offsets.append(cursor)
        lengths.append(len(ch))
        bin_parts.append(ch)
        cursor += len(ch)
        pad = (4 - (cursor % 4)) % 4
        if pad:
            bin_parts.append(b"\x00" * pad)
            cursor += pad
    bin_blob = b"".join(bin_parts)

    gltf = {
        "asset": {"version": "2.0", "generator": "build_sand_dunes.py"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"name": "camp_sand_dunes_hero", "mesh": 0}],
        "materials": [{"name": "camp_sand_dunes_pbr", "pbrMetallicRoughness": {"baseColorFactor": [0.85, 0.72, 0.48, 1.0], "metallicFactor": 0.0, "roughnessFactor": 0.90}}],
        "meshes": [{
            "name": "camp_sand_dunes_hero_mesh",
            "primitives": [{
                "attributes": {"POSITION": 1, "NORMAL": 2, "TEXCOORD_0": 3, "COLOR_0": 4},
                "indices": 0,
                "material": 0,
            }],
        }],
        "buffers": [{"byteLength": len(bin_blob)}],
        "bufferViews": [
            {"buffer": 0, "byteOffset": offsets[0], "byteLength": lengths[0], "target": 34963},
            {"buffer": 0, "byteOffset": offsets[1], "byteLength": lengths[1], "target": 34962},
            {"buffer": 0, "byteOffset": offsets[2], "byteLength": lengths[2], "target": 34962},
            {"buffer": 0, "byteOffset": offsets[3], "byteLength": lengths[3], "target": 34962},
            {"buffer": 0, "byteOffset": offsets[4], "byteLength": lengths[4], "target": 34962},
        ],
        "accessors": [
            {"bufferView": 0, "componentType": 5125, "count": int(idx_arr.shape[0]), "type": "SCALAR"},
            {"bufferView": 1, "componentType": 5126, "count": int(pos_arr.shape[0]), "type": "VEC3", "min": pos_arr.min(axis=0).tolist(), "max": pos_arr.max(axis=0).tolist()},
            {"bufferView": 2, "componentType": 5126, "count": int(pos_arr.shape[0]), "type": "VEC3"},
            {"bufferView": 3, "componentType": 5126, "count": int(pos_arr.shape[0]), "type": "VEC2"},
            {"bufferView": 4, "componentType": 5126, "count": int(pos_arr.shape[0]), "type": "VEC3"},
        ],
    }
    json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    json_bytes += b" " * ((4 - (len(json_bytes) % 4)) % 4)
    total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_blob)
    with open(GLB_PATH, "wb") as f:
        f.write(struct.pack("<III", 0x46546C67, 2, total_len))
        f.write(struct.pack("<II", len(json_bytes), 0x4E4F534A))
        f.write(json_bytes)
        f.write(struct.pack("<II", len(bin_blob), 0x004E4942))
        f.write(bin_blob)
    return int(idx_arr.shape[0]) // 3


def build_maps():
    """
    Synthesise seamless 512x512 wind-rippled golden Sahara desert sand PBR maps
    matching 3d068223's crisp asymmetric wind-carved ripples, leeward micro-shadows,
    sunlit crest highlights, and fine desert mineral grit.
    """
    size = 512
    u = np.linspace(0.0, 1.0, size, endpoint=False, dtype=np.float32)
    v = np.linspace(0.0, 1.0, size, endpoint=False, dtype=np.float32)
    uu, vv = np.meshgrid(u, v)
    tau = 2.0 * math.pi

    # Organic tileable domain warp so wind ripples curve and bifurcate naturally
    warp = (
        0.16 * np.sin(tau * (1.0 * uu + 0.0) + 0.5 * np.cos(tau * 1.0 * vv))
        + 0.10 * np.cos(tau * (2.0 * uu - 1.0 * vv) + 1.1)
        + 0.06 * np.sin(tau * (3.0 * uu + 2.0 * vv) - 0.6)
        + 0.03 * np.cos(tau * (5.0 * uu - 3.0 * vv) + 1.9)
    )
    cross_warp = (
        0.09 * np.cos(tau * (1.0 * uu + 1.0 * vv) + 0.8)
        + 0.05 * np.sin(tau * (3.0 * uu + 2.0 * vv) - 1.4)
    )

    # Primary crisp wind-carved sand ripples (~24-28 cm wavelength on 8m tile -> ~28 waves/tile)
    fine_phase = np.mod(vv * 26.0 + uu * 5.0 + warp * 4.8 + cross_warp * 2.2, 1.0)
    fine_asym = np.where(fine_phase < 0.74, fine_phase / 0.74, (1.0 - fine_phase) / 0.26)
    fine_ridge = fine_asym ** 1.25

    # Soft sunlit crest highlight hugging the upper windward lip of each ripple
    crest_lip = np.clip(1.0 - np.abs(fine_phase - 0.71) / 0.17, 0.0, 1.0) ** 2.1
    # Leeward trough micro-shadow just past the slip-face
    lee_shadow = np.clip(1.0 - np.abs(fine_phase - 0.88) / 0.14, 0.0, 1.0) ** 1.8

    # Broader secondary wind-swept sand undulation (~9 waves/tile)
    broad_phase = np.mod(vv * 9.0 + uu * 2.0 + warp * 3.2 + cross_warp * 1.5, 1.0)
    broad_asym = np.where(broad_phase < 0.70, broad_phase / 0.70, (1.0 - broad_phase) / 0.30)
    broad_ridge = broad_asym ** 1.1

    # Deterministic fine desert sand grain & occasional dark mineral grit flecks
    rng = np.random.default_rng(192201)
    grain_raw = rng.uniform(0.0, 1.0, (256, 256)).astype(np.float32)
    grain = np.asarray(Image.fromarray((grain_raw * 255).astype(np.uint8)).resize((size, size), Image.BILINEAR), dtype=np.float32) / 255.0
    grit_raw = rng.uniform(0.0, 1.0, (128, 128)).astype(np.float32)
    grit = np.asarray(Image.fromarray((grit_raw * 255).astype(np.uint8)).resize((size, size), Image.BILINEAR), dtype=np.float32) / 255.0
    pebble_fleck = np.clip((grit - 0.86) / 0.14, 0.0, 1.0)

    # S01 palette matching 3d068223: dusty warm apricot-beige trough -> sun-baked desert tan -> crisp sunlit crest
    crest = fine_ridge * 0.60 + broad_ridge * 0.40
    r = np.clip((211.0 + crest * 20.0 + crest_lip * 19.0 - lee_shadow * 16.0 + (grain - 0.5) * 16.0 - pebble_fleck * 50.0) / 255.0, 0.0, 1.0)
    g = np.clip((177.0 + crest * 18.0 + crest_lip * 16.0 - lee_shadow * 17.0 + (grain - 0.5) * 14.0 - pebble_fleck * 42.0) / 255.0, 0.0, 1.0)
    b = np.clip((150.0 + crest * 16.0 + crest_lip * 13.0 - lee_shadow * 16.0 + (grain - 0.5) * 12.0 - pebble_fleck * 34.0) / 255.0, 0.0, 1.0)
    albedo = np.stack([r, g, b], axis=-1)
    Image.fromarray(np.clip(albedo * 255.0, 0, 255).astype(np.uint8), mode="RGB").save(ALBEDO_PATH, optimize=True)

    # Crisp tangent-space normal map with strong wind-ripple relief & fine sand tooth
    h = np.clip(0.22 + fine_ridge * 0.40 + broad_ridge * 0.22 + crest_lip * 0.05 + (grain - 0.5) * 0.08, 0.02, 0.98)
    dh_du = (np.roll(h, -1, axis=1) - np.roll(h, 1, axis=1)) * 0.5
    dh_dv = (np.roll(h, -1, axis=0) - np.roll(h, 1, axis=0)) * 0.5
    nx = -dh_du * 4.2
    ny = -dh_dv * 5.0
    nz = np.ones_like(h)
    nlen = np.sqrt(nx * nx + ny * ny + nz * nz)
    nrm_rgb = np.stack([(nx / nlen) * 0.5 + 0.5, (ny / nlen) * 0.5 + 0.5, (nz / nlen) * 0.5 + 0.5], axis=-1)
    Image.fromarray(np.clip(nrm_rgb * 255.0, 0, 255).astype(np.uint8), mode="RGB").save(NORMAL_PATH, optimize=True)

    # ORM: ripple trough AO, matte dry sand troughs (~0.96) with subtle sunlit crest sheen (~0.78), 0 metallic
    ao = np.clip(0.76 + 0.24 * crest - lee_shadow * 0.10, 0.65, 1.0)
    rough = np.clip(0.95 - crest_lip * 0.16 - fine_ridge * 0.04 + pebble_fleck * 0.04, 0.74, 0.98)
    metal = np.zeros_like(h)
    orm_rgb = np.stack([ao, rough, metal], axis=-1)
    Image.fromarray(np.clip(orm_rgb * 255.0, 0, 255).astype(np.uint8), mode="RGB").save(ORM_PATH, optimize=True)


def main():
    tris = build_geometry()
    build_maps()
    sizes = {os.path.basename(p): os.path.getsize(p) for p in (GLB_PATH, ALBEDO_PATH, NORMAL_PATH, ORM_PATH)}
    print(f"BUILT camp_sand_dunes: {tris} tris, total={sum(sizes.values()):,} B")
    for k, v in sizes.items():
        print(f"  {k}: {v:,} B")


if __name__ == "__main__":
    main()
