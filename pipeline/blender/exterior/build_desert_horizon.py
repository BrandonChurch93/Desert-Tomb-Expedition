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


def eval_valley_y(wx: np.ndarray | float, wz: np.ndarray | float) -> np.ndarray:
    """Evaluates the exact 360-degree desert valley floor height at world (wx, wz).

    Shared between `build_valley_ring()` and `build_sculpted_mesa()` so every mesa
    base conforms seamlessly to the local dune/ridge surface without floating or
    burying its talus apron.
    """
    dx = np.asarray(wx, dtype=np.float64) - CENTER_X
    dz = np.asarray(wz, dtype=np.float64) - CENTER_Z
    rr = np.hypot(dx, dz)
    tt = np.arctan2(dz, dx) % (2.0 * math.pi)
    v = np.clip((rr - INNER_R) / (OUTER_R - INNER_R), 0.0, 1.0)
    deg = np.degrees(tt) % 360.0

    # Gentle distant ridge (rises gently behind left side at 28..46 deg for multi-layer depth,
    # then drops low behind the Milky Way gap at 52..68 deg so the hero mesas stand out clearly)
    far_ridge = 17.5 + _fbm_angle(
        tt,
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

    # Rising far ridge only beyond v > 0.25 so the valley floor around camp stays broad and flat
    radial_env = np.clip((v - 0.25) / 0.75, 0.0, 1.0) ** 1.65
    y = -1.6 * (1.0 - v) + (far_ridge * night_gap * sunset_dip) * radial_env
    y = np.where(v > 0.95, y - 5.5 * ((v - 0.95) / 0.05), y)
    return y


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

    x = CENTER_X + RR * np.cos(TT)
    z = CENTER_Z + RR * np.sin(TT)
    y = eval_valley_y(x, z)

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
    shoulder_ang: float = 0.6,
    shoulder_amp: float = 0.28,
    shoulder_h: float = 0.34,
    lean_x: float = 0.0,
    lean_z: float = 0.0,
    cap_overhang_ang: float = 0.5,
) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    """Builds an asymmetric, grounded 3D sculpted Monument-Valley-style flat-topped desert
    butte with a broad flaring talus skirt (widest at the base, tapering monotonically up),
    asymmetric rock shoulders, and a subtle one-sided caprock overhang (no lathed hourglass)."""
    # 12 vertical profile rings (h_frac, radial_scale):
    # Broad, heavy grounded talus skirt tapering monotonically into stepped sandstone cliffs,
    # with only a subtle caprock lip at the very top (NO mid-height hourglass pinch).
    profile = [
        (0.00, 2.08),  # Wide grounded talus foot tucked 0.85 m below local valley floor
        (0.08, 1.74),  # Sand-draped lower talus collar emerging cleanly onto local dune slope
        (0.18, 1.48),  # Upper talus apron flaring smoothly into sandstone cliff foot
        (0.30, 1.28),  # Lower sandstone cliff apron
        (0.42, 1.14),  # Lower-mid stepped cliff bench
        (0.55, 1.04),  # Mid-cliff rock face
        (0.68, 0.96),  # Upper-mid sandstone wall
        (0.79, 0.91),  # Subtle wind-eroded neck below caprock
        (0.87, 0.93),  # Caprock underside transition
        (0.94, 0.95),  # Subtle caprock slab edge
        (1.00, 0.91),  # Crisp flat plateau rim
        (1.00, 0.55),  # Flat inner plateau ring
    ]
    n_h = len(profile)

    rng = np.random.default_rng(mesa_seed)
    p1 = float(rng.uniform(0, 2 * math.pi))
    p2 = float(rng.uniform(0, 2 * math.pi))
    p3 = float(rng.uniform(0, 2 * math.pi))

    cx = CENTER_X + radius_m * math.cos(math.radians(angle_deg))
    cz = CENTER_Z + radius_m * math.sin(math.radians(angle_deg))
    foot_tuck_m = 0.85

    cos_y = math.cos(yaw_rad)
    sin_y = math.sin(yaw_rad)

    verts: list[list[float]] = []
    uv_list: list[list[float]] = []

    for i in range(n_ang + 1):
        u_frac = i / n_ang
        ang = u_frac * 2.0 * math.pi
        # Broad, low-frequency irregular rock planform (NO high-freq vertical ribs!)
        planform = (
            1.0
            + 0.14 * math.cos(ang + p1)
            + 0.12 * math.cos(2.0 * ang + p2)
            + 0.06 * math.sin(3.0 * ang + p3)
        )
        for j, (hf, r_scale) in enumerate(profile):
            # Asymmetric lower/mid rock buttress shoulder on one side of the mesa
            sh_env = math.exp(-0.5 * ((hf - shoulder_h) / 0.24) ** 2)
            sh_dir = max(0.0, math.cos(ang - shoulder_ang)) ** 1.4
            shoulder = shoulder_amp * sh_env * sh_dir

            # Secondary smaller opposite-side talus spur near base
            spur_env = math.exp(-0.5 * ((hf - 0.18) / 0.18) ** 2)
            spur_dir = max(0.0, math.cos(ang - (shoulder_ang + 2.3))) ** 1.6
            spur = 0.20 * spur_env * spur_dir

            # Subtle, asymmetric one-sided caprock overhang only near the top
            cap_env = max(0.0, (hf - 0.80) / 0.20)
            cap_overhang = 0.06 * cap_env * math.cos(ang - cap_overhang_ang)

            # Gentle irregular stepped ledge shift (diagonal in ang + hf, not vertical)
            ledge_step = 0.018 * math.sin(2.0 * ang + hf * 6.5 + p3) * (1.0 - 0.5 * hf)

            rad_mul = r_scale * planform + shoulder + spur + cap_overhang + ledge_step

            # Progressive asymmetric center shift with height so left/right slopes differ
            dx_lean = lean_x * (hf ** 1.15)
            dz_lean = lean_z * (hf ** 1.15)

            lx = rx_m * rad_mul * math.cos(ang) + dx_lean
            lz = rz_m * rad_mul * math.sin(ang) + dz_lean
            wx = cx + lx * cos_y - lz * sin_y
            wz = cz + lx * sin_y + lz * cos_y

            # Conform mesa base directly to the local valley surface at (wx, wz):
            # tucked 0.85 m below local ground at hf=0 so no foot floats or buries its talus,
            # while rising cleanly to the unchanged flat caprock plateau at height_m.
            local_ground_y = float(eval_valley_y(wx, wz))
            y_anchor = min(local_ground_y - foot_tuck_m, height_m - 6.0)
            top_tilt = 0.30 * math.cos(ang - cap_overhang_ang) + 0.10 * math.sin(2.0 * ang + p2)
            wy = y_anchor + hf * (height_m - y_anchor) + (top_tilt if hf >= 0.90 else 0.0)

            verts.append([wx, wy, wz])
            # Start base UV in the valley sand band (0.14..0.26) so the talus skirt blends
            # seamlessly into the dune surface before transitioning to stratified sandstone rock.
            uv_list.append([0.01 + 0.98 * u_frac, 0.14 + 0.84 * hf])

    # Center cap vertex for the flat mesa plateau
    cap_idx = len(verts)
    cap_wx = cx + lean_x * cos_y - lean_z * sin_y
    cap_wz = cz + lean_x * sin_y + lean_z * cos_y
    verts.append([cap_wx, height_m, cap_wz])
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

    # 10 freestanding asymmetric sculpted mesas around the 360-degree horizon
    # (angle_deg, radius_m, height_m, rx_m, rz_m, yaw_rad, mesa_seed, n_ang,
    #  shoulder_ang, shoulder_amp, shoulder_h, lean_x, lean_z, cap_overhang_ang)
    mesa_specs = [
        # Two hero mesas framed by the tomb mouth in escape.s13b, standing IN FRONT of the far ridge:
        # Left hero: massive broad butte with heavy right-side stepped shoulder & subtle right cap overhang
        (47.4, 111.0, 22.8, 10.8, 8.6, 0.35, SEED + 101, 32, 0.95, 0.38, 0.30, -1.6, 0.9, 1.15),
        # Right hero: distinct narrower asymmetric butte with sloping left talus ridge toward Milky Way gap
        (69.2, 119.0, 21.6, 9.0, 7.6, 1.05, SEED + 102, 32, 3.65, 0.42, 0.25, 1.4, -0.8, 3.90),
        # Surrounding 360-degree desert buttes & mesas:
        (23.0, 126.0, 24.0, 10.5, 7.5, 0.20, SEED + 103, 20, 0.8, 0.30, 0.32, 1.0, -0.5, 0.6),
        (96.0, 124.0, 28.0, 9.5, 7.0, 0.80, SEED + 104, 20, 2.1, 0.28, 0.36, -1.1, 0.7, 2.3),
        (120.0, 126.0, 36.0, 11.5, 8.0, 1.60, SEED + 105, 20, 1.4, 0.34, 0.28, 1.2, 0.6, 1.1),
        (143.0, 122.0, 38.0, 12.0, 8.5, 2.10, SEED + 106, 20, 3.2, 0.30, 0.34, -0.9, -1.0, 3.0),
        (171.0, 124.0, 34.0, 10.5, 7.5, 0.50, SEED + 107, 20, 0.4, 0.32, 0.30, 0.8, 0.9, 0.7),
        (214.0, 124.0, 32.0, 12.0, 8.0, 1.30, SEED + 108, 20, 2.7, 0.28, 0.35, -1.3, 0.4, 2.5),
        (252.0, 122.0, 37.0, 11.5, 8.0, 2.40, SEED + 109, 20, 1.9, 0.34, 0.30, 0.7, -1.1, 1.8),
        (282.0, 128.0, 31.0, 11.5, 8.0, 0.90, SEED + 110, 20, 4.1, 0.30, 0.32, -0.8, 0.8, 3.8),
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

    # Smooth rotated/diagonal geological fBm waves (seamless in U, ZERO vertical grid ribs,
    # and clean PNG compressibility to stay well under the 6.6 MB total budget)
    diag_mottle = (
        0.38 * np.sin(2.0 * math.pi * (1.0 * UU + 3.5 * VV) + 0.7)
        + 0.28 * np.sin(2.0 * math.pi * (-2.0 * UU + 5.0 * VV) + 1.9)
        + 0.18 * np.sin(2.0 * math.pi * (3.0 * UU + 8.5 * VV) + 0.3)
        + 0.12 * np.sin(2.0 * math.pi * (-4.0 * UU + 11.0 * VV) + 2.6)
        + 0.08 * np.sin(2.0 * math.pi * (5.0 * UU - 14.0 * VV) + 1.2)
    ).astype(np.float32)

    # Gently dipping & organically warped horizontal/diagonal sandstone bedding planes
    # (NO vertical flute sine waves, NO grid-aligned column noise)
    warp = (
        0.048 * np.sin(2.0 * math.pi * UU + 0.4)
        + 0.024 * np.sin(2.0 * math.pi * (2.0 * UU) + 1.7)
        + 0.012 * np.sin(2.0 * math.pi * (3.0 * UU) + 2.5)
        + 0.022 * diag_mottle
    ).astype(np.float32)
    sv = VV + warp

    # Natural irregular horizontal/diagonal rock strata with recessed bedding seams
    strata_broad = (
        0.48 * np.sin(2.0 * math.pi * 8.5 * sv)
        + 0.28 * np.sin(2.0 * math.pi * 19.0 * sv + 1.2)
        + 0.16 * np.sin(2.0 * math.pi * 37.0 * sv + 2.4)
        + 0.08 * np.sin(2.0 * math.pi * 71.0 * sv + 0.6)
    ).astype(np.float32)
    seam_wave = np.abs(np.sin(math.pi * 11.5 * sv + 0.30 * diag_mottle))
    seams = (np.clip((0.15 - seam_wave) / 0.15, 0.0, 1.0) ** 1.6).astype(np.float32)

    # Soft low-entropy mineral grain (keeps PNG maps compact while adding natural sandstone tooth)
    rng = np.random.default_rng(SEED)
    coarse_noise = rng.normal(0.0, 1.0, (128, 128)).astype(np.float32)
    grain_im = Image.fromarray(((np.clip(coarse_noise, -3, 3) + 3) / 6 * 255).astype(np.uint8))
    grain = (np.asarray(grain_im.resize((size, size), Image.BILINEAR), dtype=np.float32) / 255.0 - 0.5) * 1.4

    # Valley sand occupies lower v (<0.30); sculpted stratified mesa rock occupies upper v (>=0.30)
    rock_blend = np.clip((VV - 0.26) / 0.18, 0.0, 1.0)

    sand_r, sand_g, sand_b = 204.0, 165.0, 114.0
    rock_r = 186.0 + 25.0 * strata_broad - 38.0 * seams + 14.0 * diag_mottle + 6.0 * grain
    rock_g = 141.0 + 20.0 * strata_broad - 31.0 * seams + 11.0 * diag_mottle + 5.0 * grain
    rock_b = 99.0 + 15.0 * strata_broad - 24.0 * seams + 9.0 * diag_mottle + 4.0 * grain

    ripples = 5.0 * np.sin(2.0 * math.pi * 44.0 * VV + 1.2 * np.sin(2.0 * math.pi * 3.0 * UU))
    r = np.clip((1.0 - rock_blend) * (sand_r + ripples + 3.0 * grain) + rock_blend * rock_r, 0, 255).astype(np.uint8)
    g = np.clip((1.0 - rock_blend) * (sand_g + ripples * 0.8 + 2.5 * grain) + rock_blend * rock_g, 0, 255).astype(np.uint8)
    b = np.clip((1.0 - rock_blend) * (sand_b + ripples * 0.6 + 2.0 * grain) + rock_blend * rock_b, 0, 255).astype(np.uint8)
    albedo_img = Image.fromarray(np.stack([r, g, b], axis=-1), mode="RGB")

    # Organic horizontal/diagonal rock ledge normal relief (zero vertical ribs)
    height = (1.0 - rock_blend) * (0.09 * np.sin(2.0 * math.pi * 44.0 * VV)) + rock_blend * (
        0.64 * strata_broad - 0.56 * seams + 0.28 * diag_mottle + 0.10 * grain
    )
    dh_du = (np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)) * 8.5
    dh_dv = (np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)) * 11.5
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
