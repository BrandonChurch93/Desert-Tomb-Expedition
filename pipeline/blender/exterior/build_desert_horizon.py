#!/usr/bin/env python3
"""Deterministic numpy + Pillow generator for the 360-degree Desert Valley Horizon
& Freestanding Sculpted Stratified Mesas (`exterior.desert-horizon`).

Fixed seed (1922), zero network calls, byte-identical output across runs.
Architecture:
  1. Low 360-degree desert valley floor & distant horizon rim (r = 68..154 m)
     with a low open-sky sunset dip (camp.test) and low distant night ridge
     behind the hero mesas for clear depth separation (escape.s13b).
  2. Ten freestanding 3D sculpted flat-topped mesas with flared talus aprons,
     layered horizontal sandstone ledges, eroded undercut flanks, and
     overhanging caprock slabs, merged into a single `desert_horizon_mesh`
     (8,800 tris <= 9,744 baseline, 1 draw call).
  3. Deterministic 2048x2048 stratified sandstone Albedo, Normal, and ORM maps.
"""

from __future__ import annotations

import json
import math
import struct
from pathlib import Path

import numpy as np
from PIL import Image

REPO_ROOT = Path(__file__).resolve().parents[3]
OUT_DIR = REPO_ROOT / "public" / "assets" / "exterior"
MAPS_DIR = OUT_DIR / "maps"

SEED = 1922
CENTER_X = 14.0
CENTER_Z = 46.0
INNER_R = 68.0
OUTER_R = 154.0
MAP_SIZE = 2048


def _fbm_angle(theta: np.ndarray, freqs: list[tuple[int, float, float]]) -> np.ndarray:
    out = np.zeros_like(theta)
    for k, amp, phase in freqs:
        out += amp * np.sin(k * theta + phase)
    return out


def build_valley_ring() -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    """Builds the 360-degree desert valley floor and low distant horizon ridge."""
    n_theta = 96
    n_radial = 20  # 96 * 19 * 2 = 3,648 tris
    thetas = np.linspace(0.0, 2.0 * math.pi, n_theta + 1, dtype=np.float64)
    t_rad = np.linspace(0.0, 1.0, n_radial, dtype=np.float64)
    r_vals = INNER_R + (OUTER_R - INNER_R) * (t_rad ** 1.15)

    TT, RR = np.meshgrid(thetas, r_vals, indexing="ij")
    u = TT / (2.0 * math.pi)
    v = (RR - INNER_R) / (OUTER_R - INNER_R)
    deg = np.degrees(TT) % 360.0

    # Gentle distant ridge (rises gently behind left side at 28..46 deg for multi-layer depth,
    # then drops low behind the Milky Way gap at 52..68 deg so the hero mesas stand out clearly)
    far_ridge = 17.5 + _fbm_angle(
        TT,
        [
            (2, 3.8, 0.6),
            (3, 3.0, 2.1),
            (5, 2.0, 0.9),
            (9, 1.2, 1.7),
            (13, 0.6, 0.4),
        ],
    )

    # Low valley gap behind the Milky Way in escape.s13b (52..68 deg) for clear depth separation
    night_gap_d = ((deg - 60.0 + 180.0) % 360.0) - 180.0
    night_gap = 1.0 - 0.72 * np.exp(-0.5 * (night_gap_d / 11.5) ** 2)

    # Low sunset corridor (332..10 deg) so camp.test sunset sky remains open
    sunset_d = ((deg - 350.0 + 180.0) % 360.0) - 180.0
    sunset_dip = 1.0 - 0.72 * np.exp(-0.5 * (sunset_d / 20.0) ** 4)

    # Rising far ridge only beyond v > 0.35 so the valley floor around camp stays broad and flat
    radial_env = np.clip((v - 0.25) / 0.75, 0.0, 1.0) ** 1.65
    y = -1.6 * (1.0 - v) + (far_ridge * night_gap * sunset_dip) * radial_env
    y = np.where(v > 0.95, y - 5.5 * ((v - 0.95) / 0.05), y)

    x = CENTER_X + RR * np.cos(TT)
    z = CENTER_Z + RR * np.sin(TT)

    positions = np.stack([x, y, z], axis=-1).reshape(-1, 3).astype(np.float32)
    uvs = np.stack([u * 2.0, v * 0.42], axis=-1).reshape(-1, 2).astype(np.float32)

    idx_list: list[int] = []
    for i in range(n_theta):
        for j in range(n_radial - 1):
            a = i * n_radial + j
            b = (i + 1) * n_radial + j
            c = (i + 1) * n_radial + (j + 1)
            d = i * n_radial + (j + 1)
            idx_list.extend([a, b, c, a, c, d])
    indices = np.array(idx_list, dtype=np.uint32)

    normals = _compute_smooth_normals(positions, indices)
    # Weld seam normals
    for j in range(n_radial):
        avg = normals[j] + normals[n_theta * n_radial + j]
        nrm = avg / max(float(np.linalg.norm(avg)), 1e-8)
        normals[j] = nrm
        normals[n_theta * n_radial + j] = nrm

    return positions, normals, uvs, indices


def build_sculpted_mesa(
    angle_deg: float,
    radius_m: float,
    height_m: float,
    rx_m: float,
    rz_m: float,
    yaw_rad: float,
    mesa_seed: int,
    n_ang: int = 20,
) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    """Builds a freestanding 3D sculpted Monument-Valley-style flat-topped desert butte
    with broad flaring talus apron, stepped sandstone cliff ledges, subtle wind-carved
    undercut below the caprock, and a crisp flat overhanging caprock slab."""
    # 12 vertical profile rings (h_frac, radial_scale): sturdy broad base -> stepped vertical
    # sandstone cliff -> subtle undercut below caprock -> crisp flat overhanging table top
    profile = [
        (0.00, 1.42),  # Broad talus apron buried in valley floor
        (0.10, 1.22),  # Lower talus slope
        (0.22, 1.09),  # Lower sandstone cliff base
        (0.36, 1.05),  # Lower-mid sandstone bench
        (0.50, 0.99),  # Mid-cliff stepped ledge
        (0.63, 0.94),  # Upper cliff face
        (0.75, 0.87),  # Wind-carved undercut just below caprock
        (0.83, 0.91),  # Underside of overhanging caprock
        (0.90, 0.99),  # Overhanging caprock rim
        (0.96, 0.97),  # Upper caprock cliff edge
        (1.00, 0.93),  # Crisp flat plateau rim
        (1.00, 0.60),  # Flat inner plateau ring
    ]
    n_h = len(profile)

    rng = np.random.default_rng(mesa_seed)
    # Deterministic angular buttress & fracture harmonics for organic craggy rock silhouette
    p2 = float(rng.uniform(0, 2 * math.pi))
    p3 = float(rng.uniform(0, 2 * math.pi))
    p4 = float(rng.uniform(0, 2 * math.pi))
    p5 = float(rng.uniform(0, 2 * math.pi))
    p7 = float(rng.uniform(0, 2 * math.pi))

    cx = CENTER_X + radius_m * math.cos(math.radians(angle_deg))
    cz = CENTER_Z + radius_m * math.sin(math.radians(angle_deg))
    y_base = -2.2

    cos_y = math.cos(yaw_rad)
    sin_y = math.sin(yaw_rad)

    verts: list[list[float]] = []
    uv_list: list[list[float]] = []

    for i in range(n_ang + 1):
        u_frac = i / n_ang
        ang = u_frac * 2.0 * math.pi
        # Craggy rocky buttresses + subtle angular faceting around the perimeter
        buttress = (
            1.0
            + 0.11 * math.cos(2.0 * ang + p2)
            + 0.08 * math.sin(3.0 * ang + p3)
            + 0.06 * math.cos(4.0 * ang + p4)
            + 0.04 * math.sin(5.0 * ang + p5)
            + 0.03 * math.cos(7.0 * ang + p7)
        )
        for j, (hf, r_scale) in enumerate(profile):
            # Vary ledge protrusion slightly around the perimeter so strata feel fractured
            strata_shift = 0.025 * math.sin(3.0 * ang + j * 1.4 + p4) * (1.0 - abs(hf - 0.5))
            # Subtle asymmetric overhang on the caprock
            cap_asym = 1.0 + (0.04 * math.sin(2.0 * ang + p3) if hf >= 0.83 else 0.0)
            rad_mul = r_scale * buttress * cap_asym + strata_shift

            lx = rx_m * rad_mul * math.cos(ang)
            lz = rz_m * rad_mul * math.sin(ang)
            wx = cx + lx * cos_y - lz * sin_y
            wz = cz + lx * sin_y + lz * cos_y
            # Flat mesa table top with only very subtle rim micro-variation (no dome)
            top_var = 0.14 * math.sin(2.0 * ang + p2) + 0.08 * math.cos(3.0 * ang + p5)
            wy = y_base + hf * (height_m - y_base) + (top_var if hf >= 0.90 else 0.0)

            verts.append([wx, wy, wz])
            uv_list.append([u_frac * 2.0, 0.28 + 0.70 * hf])

    # Center cap vertex for the flat mesa plateau (flat, not domed)
    cap_idx = len(verts)
    verts.append([cx, height_m, cz])
    uv_list.append([0.5, 0.99])

    idx_list: list[int] = []
    # Side wall quads (CCW outward-facing)
    for i in range(n_ang):
        for j in range(n_h - 1):
            a = i * n_h + j
            b = (i + 1) * n_h + j
            c = (i + 1) * n_h + (j + 1)
            d = i * n_h + (j + 1)
            idx_list.extend([a, c, b, a, d, c])

    # Flat plateau cap fan (CCW upward-facing)
    top_j = n_h - 1
    for i in range(n_ang):
        a = i * n_h + top_j
        b = (i + 1) * n_h + top_j
        idx_list.extend([a, cap_idx, b])

    positions = np.array(verts, dtype=np.float32)
    uvs = np.array(uv_list, dtype=np.float32)
    indices = np.array(idx_list, dtype=np.uint32)
    normals = _compute_smooth_normals(positions, indices)

    # Weld seam normals between i=0 and i=n_ang
    for j in range(n_h):
        avg = normals[j] + normals[n_ang * n_h + j]
        nrm = avg / max(float(np.linalg.norm(avg)), 1e-8)
        normals[j] = nrm
        normals[n_ang * n_h + j] = nrm

    return positions, normals, uvs, indices


def _compute_smooth_normals(positions: np.ndarray, indices: np.ndarray) -> np.ndarray:
    normals = np.zeros_like(positions, dtype=np.float64)
    p0 = positions[indices[0::3]].astype(np.float64)
    p1 = positions[indices[1::3]].astype(np.float64)
    p2 = positions[indices[2::3]].astype(np.float64)
    fn = np.cross(p1 - p0, p2 - p0)
    np.add.at(normals, indices[0::3], fn)
    np.add.at(normals, indices[1::3], fn)
    np.add.at(normals, indices[2::3], fn)
    nlen = np.linalg.norm(normals, axis=1, keepdims=True)
    return (normals / np.maximum(nlen, 1e-8)).astype(np.float32)


def build_horizon_mesh() -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    """Merges the valley ring and 10 freestanding sculpted mesas into one mesh."""
    parts = [build_valley_ring()]

    # 10 freestanding sculpted mesas around the 360-degree horizon
    # (angle_deg, radius_m, height_m, rx_m, rz_m, yaw_rad, mesa_seed, n_ang)
    mesa_specs = [
        # Two hero mesas framed by the tomb mouth in escape.s13b, standing IN FRONT of the far ridge:
        (47.8, 111.0, 22.8, 10.6, 8.2, 0.45, SEED + 101, 32),  # Left hero mesa (broad flat-topped butte)
        (68.4, 119.0, 21.8, 9.2, 7.4, 1.15, SEED + 102, 32),   # Right hero mesa (broad flat-topped butte)
        # Surrounding 360-degree desert buttes & mesas:
        (23.0, 126.0, 24.0, 10.5, 7.5, 0.20, SEED + 103, 20),
        (96.0, 124.0, 28.0, 9.5, 7.0, 0.80, SEED + 104, 20),
        (120.0, 126.0, 36.0, 11.5, 8.0, 1.60, SEED + 105, 20),
        (143.0, 122.0, 38.0, 12.0, 8.5, 2.10, SEED + 106, 20),
        (171.0, 124.0, 34.0, 10.5, 7.5, 0.50, SEED + 107, 20),
        (214.0, 124.0, 32.0, 12.0, 8.0, 1.30, SEED + 108, 20),
        (252.0, 122.0, 37.0, 11.5, 8.0, 2.40, SEED + 109, 20),
        (282.0, 128.0, 31.0, 11.5, 8.0, 0.90, SEED + 110, 20),
    ]
    for spec in mesa_specs:
        parts.append(build_sculpted_mesa(*spec))

    all_pos = []
    all_nrm = []
    all_uv = []
    all_idx = []
    v_offset = 0
    for pos, nrm, uv, idx in parts:
        all_pos.append(pos)
        all_nrm.append(nrm)
        all_uv.append(uv)
        all_idx.append(idx + v_offset)
        v_offset += len(pos)

    positions = np.concatenate(all_pos, axis=0)
    normals = np.concatenate(all_nrm, axis=0)
    uvs = np.concatenate(all_uv, axis=0)
    indices = np.concatenate(all_idx, axis=0)

    # Sanity check: valley floor normals point upward (+Y)
    valley_ny = float(parts[0][1][:, 1].mean())
    assert valley_ny > 0.5, f"Inverted valley normals: mean Y={valley_ny}"
    return positions, normals, uvs, indices


def build_pbr_maps(size: int = MAP_SIZE) -> tuple[Image.Image, Image.Image, Image.Image]:
    """Synthesizes deterministic 2048x2048 high-relief sedimentary sandstone Albedo, Normal, and ORM maps."""
    u = np.linspace(0.0, 1.0, size, endpoint=False, dtype=np.float32)
    v = np.linspace(0.0, 1.0, size, endpoint=False, dtype=np.float32)
    UU, VV = np.meshgrid(u, v)

    # Gently undulating sedimentary bedding planes (seamless in U)
    warp = (
        0.010 * np.sin(2.0 * math.pi * (2.0 * UU) + 0.5)
        + 0.006 * np.sin(2.0 * math.pi * (5.0 * UU) + 1.8)
        + 0.003 * np.sin(2.0 * math.pi * (11.0 * UU) + 2.9)
    )
    sv = VV + warp

    # Multi-frequency horizontal rock strata with crisp dark bedding seams
    strata_broad = (
        0.46 * np.sin(2.0 * math.pi * 12.0 * sv)
        + 0.28 * np.sin(2.0 * math.pi * 27.0 * sv + 1.1)
        + 0.17 * np.sin(2.0 * math.pi * 59.0 * sv + 2.3)
        + 0.09 * np.sin(2.0 * math.pi * 118.0 * sv + 0.4)
    )
    # Sharp horizontal recessed fracture seams between strata ledges
    seam_wave = np.abs(np.sin(math.pi * 18.0 * sv + 0.2 * np.sin(2.0 * math.pi * 4.0 * UU)))
    seams = np.clip((0.18 - seam_wave) / 0.18, 0.0, 1.0) ** 1.6

    # Vertical cliff erosion striations (subtle weathered flutes)
    flutes = (
        0.35 * np.sin(2.0 * math.pi * 19.0 * UU + 0.8 * np.sin(2.0 * math.pi * 6.0 * VV))
        + 0.20 * np.sin(2.0 * math.pi * 43.0 * UU + 1.4)
    )

    rng = np.random.default_rng(SEED)
    coarse_noise = rng.normal(0.0, 1.0, (256, 256)).astype(np.float32)
    grain_im = Image.fromarray(((np.clip(coarse_noise, -3, 3) + 3) / 6 * 255).astype(np.uint8))
    grain = (np.asarray(grain_im.resize((size, size), Image.BILINEAR), dtype=np.float32) / 255.0 - 0.5) * 2.0

    # Valley sand occupies lower v (<0.30); sculpted stratified mesa rock occupies upper v (>=0.30)
    rock_blend = np.clip((VV - 0.26) / 0.18, 0.0, 1.0)

    sand_r, sand_g, sand_b = 204.0, 165.0, 114.0
    rock_r = 188.0 + 30.0 * strata_broad - 46.0 * seams + 8.0 * flutes + 11.0 * grain
    rock_g = 143.0 + 24.0 * strata_broad - 38.0 * seams + 6.0 * flutes + 9.0 * grain
    rock_b = 100.0 + 18.0 * strata_broad - 28.0 * seams + 5.0 * flutes + 7.0 * grain

    ripples = 5.0 * np.sin(2.0 * math.pi * 48.0 * VV + 1.5 * np.sin(2.0 * math.pi * 6.0 * UU))
    r = np.clip((1.0 - rock_blend) * (sand_r + ripples + 5.0 * grain) + rock_blend * rock_r, 0, 255).astype(np.uint8)
    g = np.clip((1.0 - rock_blend) * (sand_g + ripples * 0.8 + 4.0 * grain) + rock_blend * rock_g, 0, 255).astype(np.uint8)
    b = np.clip((1.0 - rock_blend) * (sand_b + ripples * 0.6 + 3.0 * grain) + rock_blend * rock_b, 0, 255).astype(np.uint8)
    albedo_img = Image.fromarray(np.stack([r, g, b], axis=-1), mode="RGB")

    # Strong tangent-space normal relief for horizontal rock ledges & vertical cliff flutes
    height = (1.0 - rock_blend) * (0.10 * np.sin(2.0 * math.pi * 48.0 * VV)) + rock_blend * (
        0.72 * strata_broad - 0.65 * seams + 0.16 * flutes + 0.20 * grain
    )
    dh_du = (np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)) * 10.5
    dh_dv = (np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)) * 12.0
    nx = -dh_du
    ny = -dh_dv
    nz = np.ones_like(height)
    inv_len = 1.0 / np.sqrt(nx * nx + ny * ny + nz * nz)
    nr = np.clip((nx * inv_len * 0.5 + 0.5) * 255.0, 0, 255).astype(np.uint8)
    ng = np.clip((ny * inv_len * 0.5 + 0.5) * 255.0, 0, 255).astype(np.uint8)
    nb = np.clip((nz * inv_len * 0.5 + 0.5) * 255.0, 0, 255).astype(np.uint8)
    normal_img = Image.fromarray(np.stack([nr, ng, nb], axis=-1), mode="RGB")

    # ORM: deep AO in horizontal bedding crevices, matte sandstone roughness (~0.86), metalness = 0
    ao = np.clip(232.0 + 18.0 * strata_broad - 70.0 * seams * rock_blend + 6.0 * grain, 115, 255).astype(np.uint8)
    rough = np.clip(218.0 + 14.0 * rock_blend + 12.0 * seams - 8.0 * strata_broad + 6.0 * grain, 185, 248).astype(np.uint8)
    metal = np.zeros_like(ao, dtype=np.uint8)
    orm_img = Image.fromarray(np.stack([ao, rough, metal], axis=-1), mode="RGB")

    return albedo_img, normal_img, orm_img


def write_glb(path: Path, positions: np.ndarray, normals: np.ndarray, uvs: np.ndarray, indices: np.ndarray) -> None:
    """Writes a deterministic glTF 2.0 binary (.glb) with node `desert_horizon` and mesh `desert_horizon_mesh`."""
    pos_bytes = positions.tobytes()
    nrm_bytes = normals.tobytes()
    uv_bytes = uvs.tobytes()
    idx_bytes = indices.tobytes()

    def pad4(b: bytes) -> bytes:
        rem = len(b) % 4
        return b if rem == 0 else b + b"\x00" * (4 - rem)

    off0 = 0
    b0 = pad4(pos_bytes)
    off1 = off0 + len(b0)
    b1 = pad4(nrm_bytes)
    off2 = off1 + len(b1)
    b2 = pad4(uv_bytes)
    off3 = off2 + len(b2)
    b3 = pad4(idx_bytes)
    bin_blob = b0 + b1 + b2 + b3

    gltf = {
        "asset": {"version": "2.0", "generator": "pipeline/blender/exterior/build_desert_horizon.py"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"name": "desert_horizon", "mesh": 0}],
        "meshes": [
            {
                "name": "desert_horizon_mesh",
                "primitives": [
                    {
                        "attributes": {"POSITION": 0, "NORMAL": 1, "TEXCOORD_0": 2},
                        "indices": 3,
                        "mode": 4,
                    }
                ],
            }
        ],
        "buffers": [{"byteLength": len(bin_blob)}],
        "bufferViews": [
            {"buffer": 0, "byteOffset": off0, "byteLength": len(pos_bytes), "target": 34962},
            {"buffer": 0, "byteOffset": off1, "byteLength": len(nrm_bytes), "target": 34962},
            {"buffer": 0, "byteOffset": off2, "byteLength": len(uv_bytes), "target": 34962},
            {"buffer": 0, "byteOffset": off3, "byteLength": len(idx_bytes), "target": 34963},
        ],
        "accessors": [
            {
                "bufferView": 0,
                "componentType": 5126,
                "count": int(len(positions)),
                "type": "VEC3",
                "min": [float(v) for v in positions.min(axis=0)],
                "max": [float(v) for v in positions.max(axis=0)],
            },
            {"bufferView": 1, "componentType": 5126, "count": int(len(normals)), "type": "VEC3"},
            {"bufferView": 2, "componentType": 5126, "count": int(len(uvs)), "type": "VEC2"},
            {
                "bufferView": 3,
                "componentType": 5125,
                "count": int(len(indices)),
                "type": "SCALAR",
                "min": [0],
                "max": [int(indices.max())],
            },
        ],
    }

    json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    while len(json_bytes) % 4 != 0:
        json_bytes += b" "

    total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_blob)
    header = struct.pack("<III", 0x46546C67, 2, total_len)
    json_chunk = struct.pack("<II", len(json_bytes), 0x4E4F534A) + json_bytes
    bin_chunk = struct.pack("<II", len(bin_blob), 0x004E4942) + bin_blob

    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(header + json_chunk + bin_chunk)


def main() -> None:
    MAPS_DIR.mkdir(parents=True, exist_ok=True)
    positions, normals, uvs, indices = build_horizon_mesh()
    glb_path = OUT_DIR / "desert_horizon.glb"
    write_glb(glb_path, positions, normals, uvs, indices)

    albedo_img, normal_img, orm_img = build_pbr_maps(MAP_SIZE)
    albedo_path = MAPS_DIR / "desert_horizon_albedo.png"
    normal_path = MAPS_DIR / "desert_horizon_normal.png"
    orm_path = MAPS_DIR / "desert_horizon_orm.png"
    albedo_img.save(albedo_path, optimize=True)
    normal_img.save(normal_path, optimize=True)
    orm_img.save(orm_path, optimize=True)

    glb_bytes = glb_path.stat().st_size
    maps_bytes = sum(p.stat().st_size for p in (albedo_path, normal_path, orm_path))
    tris = int(len(indices) // 3)
    verts = int(len(positions))

    manifest = {
        "unit": "exterior",
        "builtBy": "blender",
        "asset": {
            "id": "desert_horizon",
            "glb": "desert_horizon.glb",
            "albedo": "maps/desert_horizon_albedo.png",
            "normal": "maps/desert_horizon_normal.png",
            "orm": "maps/desert_horizon_orm.png",
            "centerThree": [CENTER_X, 0.0, CENTER_Z],
            "innerRadiusM": INNER_R,
            "outerRadiusM": OUTER_R,
            "metrics": {
                "triangles": tris,
                "vertices": verts,
                "drawCalls": 1,
                "emissive": False,
                "glbBytes": glb_bytes,
                "mapsBytes": maps_bytes,
                "resolution": MAP_SIZE,
            },
        },
        "totals": {
            "assets": 1,
            "triangles": tris,
            "drawCalls": 1,
            "emissive": False,
            "glbMb": round(glb_bytes / (1024 * 1024), 3),
            "textureMb": round(maps_bytes / (1024 * 1024), 3),
        },
    }
    (OUT_DIR / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    print(f"Built {glb_path.name}: {tris} tris, {verts} verts, {glb_bytes:,} B; maps={maps_bytes:,} B")


if __name__ == "__main__":
    main()
