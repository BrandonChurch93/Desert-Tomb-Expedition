#!/usr/bin/env python3
"""
Deterministic generator for the Side Treasury (Area 4a) sculpted rough-limestone
rock ceiling (`public/assets/pillars_treasury/treasury_rock_ceiling.glb` + PBR maps
`treasury_rock_ceiling_albedo.png`, `treasury_rock_ceiling_normal.png`, `treasury_rock_ceiling_orm.png`).

Replaces ONLY the 8 flat plank-textured ceiling triangles inside
`public/assets/pillars_treasury/treasury.glb` (y = -0.90, x in [5.6, 11.6],
z in [-42.25, -37.25]) with sculpted rough-hewn dusty grey-tan limestone slabs
matching `references/approved/Desert Tomb Expedition - SR2 05 Treasury - 2720x1530.png`.

Usage:
  python3 pipeline/blender/treasury/build_rock_ceiling.py
"""

from __future__ import annotations

import json
import math
import struct
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[3]
OUT_DIR = ROOT / "public" / "assets" / "pillars_treasury"

# Exact Treasury ceiling bounds with a buried outer skirt (0.08 m outside walls,
# dropped to y = -0.98) plus a wall-line seal ring at y = -0.904 so wall-to-ceiling
# junctions have zero physical slit from any player eye height or camera angle.
X_MIN_ROOM, X_MAX_ROOM = 5.60, 11.60
Z_MIN_ROOM, Z_MAX_ROOM = -42.25, -37.25
SKIRT_OUT = 0.08
SKIRT_Y = -0.98
WALL_SEAL_Y = -0.904
CEIL_Y = -0.90

# Interior mesh grid resolution (plus 1 buried skirt ring on each side -> 38x32 quads)
NX_IN, NZ_IN = 36, 30
NX, NZ = NX_IN + 2, NZ_IN + 2
TEX_SIZE = 384


def _hash2(ix: np.ndarray, iz: np.ndarray, seed: int) -> np.ndarray:
    with np.errstate(over="ignore"):
        h = (ix.astype(np.uint32) * np.uint32(374761393)
             + iz.astype(np.uint32) * np.uint32(668265263)
             + np.uint32(seed) * np.uint32(1442695041))
        h = (h ^ (h >> np.uint32(13))) * np.uint32(1274126177)
        h = h ^ (h >> np.uint32(16))
    return (h & np.uint32(0x00FFFFFF)).astype(np.float32) / float(0x01000000)


def value_noise_2d(u: np.ndarray, v: np.ndarray, freq_u: float, freq_v: float, seed: int) -> np.ndarray:
    x = u * freq_u
    y = v * freq_v
    ix = np.floor(x).astype(np.int32)
    iy = np.floor(y).astype(np.int32)
    fx = x - ix
    fy = y - iy
    sx = fx * fx * (3.0 - 2.0 * fx)
    sy = fy * fy * (3.0 - 2.0 * fy)
    n00 = _hash2(ix, iy, seed)
    n10 = _hash2(ix + 1, iy, seed)
    n01 = _hash2(ix, iy + 1, seed)
    n11 = _hash2(ix + 1, iy + 1, seed)
    nx0 = n00 * (1.0 - sx) + n10 * sx
    nx1 = n01 * (1.0 - sx) + n11 * sx
    return nx0 * (1.0 - sy) + nx1 * sy


def fbm_2d(u: np.ndarray, v: np.ndarray, base_fu: float, base_fv: float, octaves: int, seed: int) -> np.ndarray:
    acc = np.zeros_like(u, dtype=np.float32)
    amp = 0.5
    norm = 0.0
    fu, fv = base_fu, base_fv
    for o in range(octaves):
        acc += amp * value_noise_2d(u, v, fu, fv, seed + o * 97)
        norm += amp
        amp *= 0.5
        fu *= 2.03
        fv *= 2.01
    return acc / norm


def evaluate_limestone_slabs(u: np.ndarray, v: np.ndarray) -> dict[str, np.ndarray]:
    """
    Evaluate shared procedural rough-hewn limestone slab field for both the 3D
    mesh displacement and the 512x512 PBR maps so geometry & textures lock 1:1.

    u in [0, 1] maps X from X_MIN_ROOM (5.6, west/doorway) to X_MAX_ROOM (11.6, east).
    v in [0, 1] maps Z from Z_MIN_ROOM (-42.25, north/carved wall) to Z_MAX_ROOM (-37.25, south).
    """
    # Organic domain warp so stone slab edges feel hand-hewn & weathered
    warp_u = (fbm_2d(u, v, 5.0, 4.0, 3, 101) - 0.5) * 0.022
    warp_v = (fbm_2d(u, v, 4.5, 5.5, 3, 211) - 0.5) * 0.026
    uw = np.clip(u + warp_u, 0.0, 1.0)
    vw = np.clip(v + warp_v, 0.0, 1.0)

    # 5 broad stone courses across X (~1.2 m each) with staggered ~1.25 m blocks along Z
    n_courses = 5.0
    cx_f = uw * n_courses
    course_idx = np.clip(np.floor(cx_f).astype(np.int32), 0, int(n_courses) - 1)
    course_local = cx_f - course_idx

    # Stagger transverse Z joints per course (ancient running-bond ceiling slabs)
    stagger_table = np.array([0.12, 0.58, 0.27, 0.71, 0.40], dtype=np.float32)
    n_blocks_z = 4.0
    cz_f = vw * n_blocks_z + stagger_table[course_idx]
    block_idx = np.floor(cz_f).astype(np.int32)
    block_local = cz_f - block_idx

    # Distance to nearest slab edge in world-normalized meters
    dist_x = np.minimum(course_local, 1.0 - course_local) * (6.0 / n_courses)
    dist_z = np.minimum(block_local, 1.0 - block_local) * (5.0 / n_blocks_z)
    dist_edge = np.minimum(dist_x, dist_z)

    # Chipped edge roughness along joints (organic weathered mortar/fissure seams)
    chip_noise = fbm_2d(u, v, 22.0, 18.0, 3, 307)
    joint_width = 0.022 + 0.020 * chip_noise
    bevel_width = 0.070 + 0.035 * chip_noise

    # joint_mask: 1.0 deep inside recessed mortar/fissure seam, 0.0 on slab face
    joint_mask = np.clip(1.0 - dist_edge / np.maximum(joint_width, 1e-4), 0.0, 1.0)
    joint_mask = joint_mask * joint_mask * (3.0 - 2.0 * joint_mask)

    # Spalled bevel shoulder next to joints
    bevel_mask = np.clip(1.0 - dist_edge / np.maximum(bevel_width, 1e-4), 0.0, 1.0)
    bevel_mask = bevel_mask * bevel_mask

    # Per-slab height step, subtle tilt, and stone color tone variation
    slab_h_rand = _hash2(course_idx, block_idx, 409) - 0.5
    slab_tilt_x = (_hash2(course_idx, block_idx, 521) - 0.5) * 0.010
    slab_tilt_z = (_hash2(course_idx, block_idx, 631) - 0.5) * 0.010
    slab_tone = _hash2(course_idx, block_idx, 743)  # [0, 1] per-slab tint

    # Multi-scale rough-hewn limestone relief (quarry-pick facets, sedimentary layers, pockmarks)
    macro_rock = fbm_2d(u, v, 7.5, 6.5, 4, 853) - 0.5
    med_rock = fbm_2d(u, v, 20.0, 17.0, 4, 967) - 0.5
    fine_grit = fbm_2d(u, v, 52.0, 44.0, 3, 1087) - 0.5
    # Ridged craggy rock facets (natural fractured limestone ledges, never closed contour loops)
    ridge_a = 1.0 - 2.0 * np.abs(fbm_2d(u, v, 9.0, 8.0, 3, 1297) - 0.5)
    ridge_b = 1.0 - 2.0 * np.abs(fbm_2d(u + 0.31, v + 0.17, 18.0, 15.0, 3, 1361) - 0.5)
    rock_facets = (ridge_a * 0.60 + ridge_b * 0.40) - 0.5
    # Subtle sedimentary limestone bedding & hand-chisel quarry marks
    strata = value_noise_2d(u * 0.90 + v * 0.30, v * 1.5 - u * 0.22, 20.0, 5.0, 1193) - 0.5

    # Short discontinuous stress fractures gated to slab shoulders (no closed amoeba rings)
    crack_gate = np.clip((fbm_2d(u, v, 5.0, 4.5, 2, 1301) - 0.58) * 4.5, 0.0, 1.0) * bevel_mask
    crack_line = np.clip(1.0 - np.abs(value_noise_2d(u, v, 14.0, 12.0, 1319) - 0.5) / 0.045, 0.0, 1.0)
    crack_mask = (crack_line ** 2.0) * crack_gate * (1.0 - joint_mask)

    # Spalled limestone pockets & chipped shoulders near slab corners
    corner_prox = np.clip(1.0 - np.hypot(dist_x, dist_z) / 0.24, 0.0, 1.0)
    spall_noise = fbm_2d(u, v, 14.0, 12.0, 3, 1423)
    spall_mask = np.clip((spall_noise - 0.46) * 2.8, 0.0, 1.0) * (corner_prox ** 1.25)

    # Heightfield in meters: POSITIVE = recessed upward into roof slab (+Y),
    # NEGATIVE = slightly protruding downward (-Y) rock lip.
    height_m = (
        slab_h_rand * 0.018
        + (course_local - 0.5) * slab_tilt_x
        + (block_local - 0.5) * slab_tilt_z
        + macro_rock * 0.030
        + rock_facets * 0.026
        + med_rock * 0.020
        + strata * 0.011
        + fine_grit * 0.008
        + joint_mask * 0.032
        + bevel_mask * 0.009
        + crack_mask * 0.012
        + spall_mask * 0.020
    )

    return {
        "height_m": height_m.astype(np.float32),
        "joint_mask": joint_mask.astype(np.float32),
        "bevel_mask": bevel_mask.astype(np.float32),
        "crack_mask": crack_mask.astype(np.float32),
        "spall_mask": spall_mask.astype(np.float32),
        "slab_tone": slab_tone.astype(np.float32),
        "macro_rock": macro_rock.astype(np.float32),
        "med_rock": med_rock.astype(np.float32),
        "fine_grit": fine_grit.astype(np.float32),
        "strata": strata.astype(np.float32),
    }


def build_glb(out_path: Path) -> tuple[int, int]:
    xs_in = np.linspace(X_MIN_ROOM, X_MAX_ROOM, NX_IN + 1, dtype=np.float32)
    zs_in = np.linspace(Z_MIN_ROOM, Z_MAX_ROOM, NZ_IN + 1, dtype=np.float32)
    xs = np.concatenate(
        [
            np.array([X_MIN_ROOM - SKIRT_OUT], dtype=np.float32),
            xs_in,
            np.array([X_MAX_ROOM + SKIRT_OUT], dtype=np.float32),
        ]
    )
    zs = np.concatenate(
        [
            np.array([Z_MIN_ROOM - SKIRT_OUT], dtype=np.float32),
            zs_in,
            np.array([Z_MAX_ROOM + SKIRT_OUT], dtype=np.float32),
        ]
    )
    gx, gz = np.meshgrid(xs, zs, indexing="xy")  # shape (NZ+1, NX+1)

    u = np.clip((gx - X_MIN_ROOM) / (X_MAX_ROOM - X_MIN_ROOM), 0.0, 1.0)
    v = np.clip((gz - Z_MIN_ROOM) / (Z_MAX_ROOM - Z_MIN_ROOM), 0.0, 1.0)

    field = evaluate_limestone_slabs(u, v)

    # Smooth perimeter seal: wall-line ring pins at WALL_SEAL_Y (-0.904, 4 mm tucked
    # into the wall top at y = -0.900), and interior relief ramps gently inward over
    # 0.28 m so wall junctions have zero physical slit and vertex normals stay < 10 deg.
    edge_dx = np.minimum(gx - X_MIN_ROOM, X_MAX_ROOM - gx)
    edge_dz = np.minimum(gz - Z_MIN_ROOM, Z_MAX_ROOM - gz)
    edge_dist = np.minimum(edge_dx, edge_dz)
    seal = np.clip((edge_dist - 0.02) / 0.26, 0.0, 1.0)
    seal = seal * seal * (3.0 - 2.0 * seal)

    # Keep interior displacement cleanly upward/slightly proud (-0.012..+0.058 m)
    # so vertex slopes stay gentle (< 10 deg from downward -Y).
    dy = np.clip(field["height_m"] * 0.72 + 0.010, -0.012, 0.058) * seal
    gy = WALL_SEAL_Y + (CEIL_Y - WALL_SEAL_Y) * seal + dy

    # Drop the outer buried skirt ring (0.08 m outside all 4 walls) down to SKIRT_Y (-0.98)
    # so no grazing ray from any eye height can ever leak over the wall tops.
    is_skirt = (
        (gx < X_MIN_ROOM - 1e-4)
        | (gx > X_MAX_ROOM + 1e-4)
        | (gz < Z_MIN_ROOM - 1e-4)
        | (gz > Z_MAX_ROOM + 1e-4)
    )
    gy = np.where(is_skirt, np.float32(SKIRT_Y), gy)

    positions = np.stack([gx, gy, gz], axis=-1).reshape((-1, 3)).astype(np.float32)
    uvs = np.stack([u, v], axis=-1).reshape((-1, 2)).astype(np.float32)

    # Build downward-facing (-Y) triangle indices
    tris = []
    interior_tri_flags = []
    stride = NX + 1
    for iz in range(NZ):
        for ix in range(NX):
            i00 = iz * stride + ix
            i10 = i00 + 1
            i01 = i00 + stride
            i11 = i01 + 1
            is_int = (1 <= ix <= NX_IN) and (1 <= iz <= NZ_IN)
            # (+X) x (+Z) = (0, -1, 0) downward normal
            tris.append((i00, i10, i11))
            tris.append((i00, i11, i01))
            interior_tri_flags.append(is_int)
            interior_tri_flags.append(is_int)
    indices = np.array(tris, dtype=np.uint16).reshape((-1,))
    int_mask = np.array(interior_tri_flags, dtype=bool)

    # Compute smooth area-weighted vertex normals using ONLY interior ceiling faces
    # for interior/wall-line vertices so the buried outer skirt never tilts wall-line normals.
    v0 = positions[indices[0::3]]
    v1 = positions[indices[1::3]]
    v2 = positions[indices[2::3]]
    fn = np.cross(v1 - v0, v2 - v0)
    normals = np.zeros_like(positions, dtype=np.float32)
    np.add.at(normals, indices[0::3][int_mask], fn[int_mask])
    np.add.at(normals, indices[1::3][int_mask], fn[int_mask])
    np.add.at(normals, indices[2::3][int_mask], fn[int_mask])
    # Give buried skirt-only vertices clean downward -Y normals
    skirt_flat = is_skirt.reshape((-1,))
    normals[skirt_flat] = np.array([0.0, -1.0, 0.0], dtype=np.float32)
    nlen = np.linalg.norm(normals, axis=1, keepdims=True)
    normals = normals / np.maximum(nlen, 1e-8)

    assert float(normals[:, 1].mean()) < -0.95, f"Expected downward -Y normals, got mean {normals[:, 1].mean()}"

    # Pack GLB binary buffer (4-byte aligned chunks)
    def pad4(b: bytes) -> bytes:
        rem = len(b) % 4
        return b + (b"\x00" * (4 - rem) if rem else b"")

    pos_bytes = pad4(positions.tobytes())
    nrm_bytes = pad4(normals.tobytes())
    uv0_bytes = pad4(uvs.tobytes())
    idx_bytes = pad4(indices.tobytes())

    off_pos = 0
    off_nrm = off_pos + len(pos_bytes)
    off_uv0 = off_nrm + len(nrm_bytes)
    off_idx = off_uv0 + len(uv0_bytes)
    bin_blob = pos_bytes + nrm_bytes + uv0_bytes + idx_bytes

    pos_min = positions.min(axis=0).tolist()
    pos_max = positions.max(axis=0).tolist()

    gltf = {
        "asset": {"version": "2.0", "generator": "build_rock_ceiling.py"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"name": "treasury_rock_ceiling", "mesh": 0}],
        "meshes": [
            {
                "name": "treasury_rock_ceiling",
                "primitives": [
                    {
                        "attributes": {
                            "POSITION": 0,
                            "NORMAL": 1,
                            "TEXCOORD_0": 2,
                            "TEXCOORD_1": 2,
                        },
                        "indices": 3,
                        "mode": 4,
                    }
                ],
            }
        ],
        "buffers": [{"byteLength": len(bin_blob)}],
        "bufferViews": [
            {"buffer": 0, "byteOffset": off_pos, "byteLength": len(pos_bytes), "target": 34962},
            {"buffer": 0, "byteOffset": off_nrm, "byteLength": len(nrm_bytes), "target": 34962},
            {"buffer": 0, "byteOffset": off_uv0, "byteLength": len(uv0_bytes), "target": 34962},
            {"buffer": 0, "byteOffset": off_idx, "byteLength": len(idx_bytes), "target": 34963},
        ],
        "accessors": [
            {
                "bufferView": 0,
                "componentType": 5126,
                "count": len(positions),
                "type": "VEC3",
                "min": pos_min,
                "max": pos_max,
            },
            {"bufferView": 1, "componentType": 5126, "count": len(normals), "type": "VEC3"},
            {"bufferView": 2, "componentType": 5126, "count": len(uvs), "type": "VEC2"},
            {"bufferView": 3, "componentType": 5123, "count": len(indices), "type": "SCALAR"},
        ],
    }

    json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    if len(json_bytes) % 4:
        json_bytes += b" " * (4 - (len(json_bytes) % 4))

    total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_blob)
    header = struct.pack("<4sII", b"glTF", 2, total_len)
    chunk0 = struct.pack("<I4s", len(json_bytes), b"JSON") + json_bytes
    chunk1 = struct.pack("<I4s", len(bin_blob), b"BIN\x00") + bin_blob

    out_path.write_bytes(header + chunk0 + chunk1)
    return len(positions), len(indices) // 3


def _save_compact_png(arr_u8: np.ndarray, path: Path, quantize_colors: int | None = None, resize_to: int | None = None) -> int:
    img = Image.fromarray(arr_u8, mode="RGB")
    if resize_to is not None and img.size[0] != resize_to:
        img = img.resize((resize_to, resize_to), Image.Resampling.LANCZOS)
    if quantize_colors is not None:
        # Clean palette without Floyd-Steinberg noise keeps PNG crisp & compact
        img = img.quantize(colors=quantize_colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    img.save(path, format="PNG", optimize=True, compress_level=9)
    return path.stat().st_size


def build_maps(out_dir: Path) -> dict[str, int]:
    # Pixel centers u in [0, 1] left->right (+X), v in [0, 1] top->bottom (+Z)
    lin = (np.arange(TEX_SIZE, dtype=np.float32) + 0.5) / TEX_SIZE
    u, v = np.meshgrid(lin, lin, indexing="xy")

    f = evaluate_limestone_slabs(u, v)
    h = f["height_m"]
    joint = f["joint_mask"]
    bevel = f["bevel_mask"]
    crack = f["crack_mask"]
    spall = f["spall_mask"]
    tone = f["slab_tone"]
    macro = f["macro_rock"]
    med = f["med_rock"]
    grit = f["fine_grit"]
    strata = f["strata"]

    # High-frequency micro-pitting for crisp limestone normal & albedo texture
    micro = value_noise_2d(u, v, 115.0, 96.0, 1543) - 0.5
    h_detail = h + micro * 0.0042

    # World-space coordinates for subtle archaeological patina & perimeter cove AO
    wx = X_MIN_ROOM + u * (X_MAX_ROOM - X_MIN_ROOM)
    wz = Z_MIN_ROOM + v * (Z_MAX_ROOM - Z_MIN_ROOM)

    # Subtle doorway torch-soot darkening near west doorway (x ~ 5.6..6.7, z ~ -39.4..-38.0)
    soot_dx = np.clip((wx - 5.60) / 1.35, 0.0, 1.0)
    soot_dz = np.clip(np.abs(wz + 38.65) / 1.10, 0.0, 1.0)
    soot_mask = ((1.0 - soot_dx) ** 1.6) * ((1.0 - soot_dz) ** 1.5) * (0.75 + 0.25 * (macro + 0.5))

    # Perimeter wall-ceiling cove shadow (subtle AO frame along all 4 walls)
    edge_u = np.minimum(u, 1.0 - u)
    edge_v = np.minimum(v, 1.0 - v)
    cove = np.clip(1.0 - np.minimum(edge_u, edge_v) / 0.11, 0.0, 1.0)
    cove = cove * cove

    # Atmospheric tomb shadow falloff toward the deep east/back-right ceiling above the chests
    deep_shadow = np.clip((u - 0.25) / 0.75, 0.0, 1.0) * 0.28 + np.clip((v - 0.35) / 0.65, 0.0, 1.0) * 0.16

    # --- 1. ALBEDO: Cool-neutral dusty slate-grey rough limestone ---
    # Calibrated cooler (B > R) and darker so under the Treasury's warm amber torchlight
    # it renders as weathered dusty grey-tan limestone matching SR2 05 & the carved walls
    # (never warm orange-brown timber or terracotta).
    rock_var = (tone - 0.5) * 14.0 + macro * 18.0 + med * 14.0 + strata * 9.0 + grit * 9.0 + micro * 7.0
    base_r = 68.0 + rock_var * 0.90
    base_g = 73.0 + rock_var * 0.95
    base_b = 82.0 + rock_var * 1.05

    # Dusty pale-grey limestone chalkiness on chipped/beveled slab shoulders
    chalk = np.clip(bevel * (1.0 - joint) * 0.42 + spall * 0.30, 0.0, 1.0)
    base_r += chalk * 10.0
    base_g += chalk * 11.0
    base_b += chalk * 12.0

    # Recessed mortar seams, cracks, cove shadow, doorway torch soot, and deep-room falloff
    crevice_dark = np.clip(joint * 0.86 + crack * 0.64 + spall * 0.22 + cove * 0.28 + soot_mask * 0.32 + deep_shadow, 0.0, 0.90)
    scale = 1.0 - crevice_dark
    alb_r = np.clip(base_r * scale, 8.0, 150.0)
    alb_g = np.clip(base_g * scale, 9.0, 155.0)
    alb_b = np.clip(base_b * scale, 10.0, 165.0)
    albedo_u8 = np.stack([alb_r, alb_g, alb_b], axis=-1).astype(np.uint8)

    # --- 2. NORMAL: Tangent-space normal map for downward-facing (-Y) ceiling ---
    # Surface moves downward (-Y) when height_m decreases; recessed seams (+height_m)
    # go into the ceiling (+Y = -N). So outward height along N=(-Y) is H_out = -h_detail.
    # For T=(+1,0,0), B=(0,0,+1), N=(0,-1,0): dH_out/dx = -dh/dx, dH_out/dz = -dh/dz.
    # Tangent normal = normalize(-dH_out/dx, -dH_out/dz, 1) = normalize(+dh/dx, +dh/dz, 1).
    # Clamp & attenuate seam-bevel slopes so ceiling normals never tilt past 22 deg from
    # straight down (eliminates overhead directional sun light leaking into recessed mortar
    # seams while keeping crisp rough-limestone relief under warm underground torchlight).
    dx_m = (X_MAX_ROOM - X_MIN_ROOM) / TEX_SIZE
    dz_m = (Z_MAX_ROOM - Z_MIN_ROOM) / TEX_SIZE
    dh_du = (np.roll(h_detail, -1, axis=1) - np.roll(h_detail, 1, axis=1)) / (2.0 * dx_m)
    dh_dv = (np.roll(h_detail, -1, axis=0) - np.roll(h_detail, 1, axis=0)) / (2.0 * dz_m)
    # Clamp boundary derivatives cleanly
    dh_du[:, 0] = dh_du[:, 1]
    dh_du[:, -1] = dh_du[:, -2]
    dh_dv[0, :] = dh_dv[1, :]
    dh_dv[-1, :] = dh_dv[-2, :]

    seam_atten = 1.0 - 0.72 * np.clip(joint + 0.5 * bevel * joint, 0.0, 1.0)
    strength = 0.55
    raw_nx = dh_du * strength * seam_atten
    raw_ny = dh_dv * strength * seam_atten
    # Softly cap horizontal tangent-normal magnitude to <= 0.36 (max ~20 deg tilt)
    horiz_mag = np.sqrt(raw_nx * raw_nx + raw_ny * raw_ny)
    max_horiz = 0.36
    cap_scale = np.where(horiz_mag > 1e-6, (max_horiz * np.tanh(horiz_mag / max_horiz)) / np.maximum(horiz_mag, 1e-6), 1.0)
    nx = raw_nx * cap_scale
    ny = raw_ny * cap_scale
    nz = np.sqrt(np.maximum(1.0 - nx * nx - ny * ny, 0.01))
    normal_u8 = np.stack(
        [
            np.clip((nx * 0.5 + 0.5) * 255.0, 0.0, 255.0),
            np.clip((ny * 0.5 + 0.5) * 255.0, 0.0, 255.0),
            np.clip((nz * 0.5 + 0.5) * 255.0, 128.0, 255.0),
        ],
        axis=-1,
    ).astype(np.uint8)

    # --- 3. ORM: R = AO, G = Roughness (matte rough limestone 0.85..0.98), B = Metalness (0) ---
    ao = np.clip(1.0 - joint * 0.80 - crack * 0.52 - spall * 0.24 - cove * 0.32 - np.clip(h * 2.2, 0.0, 0.16), 0.14, 1.0)
    rough = np.clip(0.87 + joint * 0.09 + crack * 0.06 + spall * 0.05 + grit * 0.06 + micro * 0.04, 0.82, 0.99)
    metal = np.zeros_like(ao, dtype=np.float32)
    orm_u8 = np.stack([ao * 255.0, rough * 255.0, metal * 255.0], axis=-1).astype(np.uint8)

    sizes = {
        "albedo": _save_compact_png(albedo_u8, out_dir / "treasury_rock_ceiling_albedo.png", quantize_colors=80),
        "normal": _save_compact_png(normal_u8, out_dir / "treasury_rock_ceiling_normal.png", quantize_colors=80),
        "orm": _save_compact_png(orm_u8, out_dir / "treasury_rock_ceiling_orm.png", quantize_colors=40, resize_to=256),
    }
    return sizes


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    glb_path = OUT_DIR / "treasury_rock_ceiling.glb"
    n_verts, n_tris = build_glb(glb_path)
    map_sizes = build_maps(OUT_DIR)
    glb_size = glb_path.stat().st_size
    total = glb_size + sum(map_sizes.values())
    print(f"treasury_rock_ceiling.glb: {n_verts} verts, {n_tris} tris, {glb_size:,} B")
    for k, sz in map_sizes.items():
        print(f"  treasury_rock_ceiling_{k}.png: {sz:,} B")
    print(f"  Subtotal (GLB + 3 PNGs): {total:,} B")


if __name__ == "__main__":
    main()
