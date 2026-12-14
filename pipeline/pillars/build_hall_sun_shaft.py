#!/usr/bin/env python3
"""
Deterministic, Blender-free offline builder for Area 4 (Hall of Pillars) sun shaft
and sunlit dust motes (`pillars.hole-in-the-roof-with-its-sun-shaft`).

Outputs under public/assets/pillars_treasury/:
  - hall_sun_shaft.glb          (meshes: sun_shaft_cone, dust_mote_unit)
  - hall_sun_shaft_alpha.png    (512x512 RGB baked volumetric god-ray & dust density map)
  - hall_sun_dust_atlas.png     (256x256 RGBA baked sunlit dust-mote sprite texture)

Zero `bpy` imports. Pure Python + NumPy + Pillow. Byte-identical across runs.
"""
from __future__ import annotations

import hashlib
import json
import math
import os
import struct
from pathlib import Path

import numpy as np
from PIL import Image

REPO_ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = REPO_ROOT / "public" / "assets" / "pillars_treasury"

# Exact roof-hole sun shaft coordinates matching src/world/pillars/spec.ts (PILLARS_LIGHTING.roofShaft)
SHAFT_ORIGIN = np.array([0.0, 5.45, -40.0], dtype=np.float64)
SHAFT_TARGET = np.array([2.0, -2.32, -32.337], dtype=np.float64)
RADIUS_ORIGIN = 0.54
RADIUS_TARGET = 1.24
RADIAL_SEGMENTS = 32
AXIAL_RINGS = 8

# Matching src/world/shared/softMotes.ts: SOFT_MOTE_SPREAD = 2.4 for radius = 1.0 -> half-extent = 2.4
MOTE_HALF_EXTENT = 2.4


def build_sun_shaft_cone() -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    """
    Build a smooth, multi-ring volumetric shaft frustum from SHAFT_ORIGIN (v=0)
    to SHAFT_TARGET (v=1) with subtle organic trumpet flare and outward normals.
    Matches the exact orientation and UV convention of makeBeamPart + SHAFT_VERTEX/FRAGMENT.
    """
    axis = SHAFT_TARGET - SHAFT_ORIGIN
    length = float(np.linalg.norm(axis))
    t_dir = axis / length

    # Orthonormal basis (u_dir, w_dir) perpendicular to t_dir matching Three.js CylinderGeometry
    up = np.array([0.0, 1.0, 0.0], dtype=np.float64)
    # Quaternion rotation from +Y to t_dir
    dot_ut = float(np.clip(np.dot(up, t_dir), -1.0, 1.0))
    cross_ut = np.cross(up, t_dir)
    c_len = float(np.linalg.norm(cross_ut))
    if c_len < 1e-8:
        rot = np.eye(3, dtype=np.float64) if dot_ut > 0 else np.diag([1.0, -1.0, -1.0])
    else:
        k = cross_ut / c_len
        angle = math.acos(dot_ut)
        K = np.array([
            [0.0, -k[2], k[1]],
            [k[2], 0.0, -k[0]],
            [-k[1], k[0], 0.0],
        ], dtype=np.float64)
        rot = np.eye(3) + math.sin(angle) * K + (1.0 - math.cos(angle)) * (K @ K)

    positions = []
    normals = []
    uvs = []

    for iy in range(AXIAL_RINGS + 1):
        v = iy / AXIAL_RINGS  # 0 at origin (roof hole), 1 at target (near-right mirror)
        # Gentle natural atmospheric trumpet flare as light scatters through dusty air
        flare = 0.92 * v + 0.08 * (v * v)
        r = RADIUS_ORIGIN + (RADIUS_TARGET - RADIUS_ORIGIN) * flare
        dr_dv = (RADIUS_TARGET - RADIUS_ORIGIN) * (0.92 + 0.16 * v)
        slope_y = -dr_dv / length  # outward frustum normal component along local +Y
        local_y = (v - 0.5) * length

        for ix in range(RADIAL_SEGMENTS + 1):
            u = ix / RADIAL_SEGMENTS
            theta = u * 2.0 * math.pi
            # Match Three.js CylinderGeometry: x = r * sin(theta), z = r * cos(theta)
            sx = math.sin(theta)
            cz = math.cos(theta)
            local_p = np.array([r * sx, local_y, r * cz], dtype=np.float64)
            local_n = np.array([sx, slope_y, cz], dtype=np.float64)
            local_n /= np.linalg.norm(local_n)

            mid = 0.5 * (SHAFT_ORIGIN + SHAFT_TARGET)
            wp = mid + rot @ local_p
            wn = rot @ local_n
            wn /= np.linalg.norm(wn)

            positions.append(wp)
            normals.append(wn)
            uvs.append([u, v])

    stride = RADIAL_SEGMENTS + 1
    indices = []
    for iy in range(AXIAL_RINGS):
        for ix in range(RADIAL_SEGMENTS):
            a = iy * stride + ix
            b = a + 1
            c = (iy + 1) * stride + ix
            d = c + 1
            # CCW outward-facing winding (matching Three.js FrontSide)
            indices.extend([a, b, d, a, d, c])

    return (
        np.asarray(positions, dtype=np.float32),
        np.asarray(normals, dtype=np.float32),
        np.asarray(uvs, dtype=np.float32),
        np.asarray(indices, dtype=np.uint16),
    )


def build_dust_mote_unit() -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    """Single soft-billboard 2-triangle quad matching createSoftMoteGeometry(1.0)."""
    h = MOTE_HALF_EXTENT
    pos = np.array([
        [-h, -h, 0.0],
        [h, -h, 0.0],
        [h, h, 0.0],
        [-h, h, 0.0],
    ], dtype=np.float32)
    nor = np.array([
        [0.0, 0.0, 1.0],
        [0.0, 0.0, 1.0],
        [0.0, 0.0, 1.0],
        [0.0, 0.0, 1.0],
    ], dtype=np.float32)
    uv = np.array([
        [0.0, 0.0],
        [1.0, 0.0],
        [1.0, 1.0],
        [0.0, 1.0],
    ], dtype=np.float32)
    idx = np.array([0, 1, 2, 0, 2, 3], dtype=np.uint16)
    return pos, nor, uv, idx


def pack_glb(
    meshes: list[tuple[str, np.ndarray, np.ndarray, np.ndarray, np.ndarray]],
    out_path: Path,
) -> None:
    """Pack one or more indexed triangle meshes into a clean, deterministic glTF 2.0 GLB."""
    bin_chunks: list[bytes] = []
    buffer_views: list[dict] = []
    accessors: list[dict] = []
    gltf_meshes: list[dict] = []
    nodes: list[dict] = []
    byte_offset = 0

    def append_buf(raw: bytes, target: int) -> int:
        nonlocal byte_offset
        pad = (4 - (len(raw) % 4)) % 4
        chunk = raw + (b"\x00" * pad)
        bv_idx = len(buffer_views)
        buffer_views.append({
            "buffer": 0,
            "byteLength": len(raw),
            "byteOffset": byte_offset,
            "target": target,
        })
        bin_chunks.append(chunk)
        byte_offset += len(chunk)
        return bv_idx

    for name, pos, nor, uv, idx in meshes:
        pos = np.ascontiguousarray(pos, dtype="<f4")
        nor = np.ascontiguousarray(nor, dtype="<f4")
        uv = np.ascontiguousarray(uv, dtype="<f4")
        idx = np.ascontiguousarray(idx, dtype="<u2")

        bv_pos = append_buf(pos.tobytes(), 34962)
        bv_nor = append_buf(nor.tobytes(), 34962)
        bv_uv = append_buf(uv.tobytes(), 34962)
        bv_idx = append_buf(idx.tobytes(), 34963)

        acc_pos = len(accessors)
        accessors.append({
            "bufferView": bv_pos,
            "componentType": 5126,
            "count": int(pos.shape[0]),
            "max": [float(x) for x in pos.max(axis=0)],
            "min": [float(x) for x in pos.min(axis=0)],
            "type": "VEC3",
        })
        acc_nor = len(accessors)
        accessors.append({
            "bufferView": bv_nor,
            "componentType": 5126,
            "count": int(nor.shape[0]),
            "type": "VEC3",
        })
        acc_uv = len(accessors)
        accessors.append({
            "bufferView": bv_uv,
            "componentType": 5126,
            "count": int(uv.shape[0]),
            "type": "VEC2",
        })
        acc_idx = len(accessors)
        accessors.append({
            "bufferView": bv_idx,
            "componentType": 5123,
            "count": int(idx.shape[0]),
            "type": "SCALAR",
        })

        mesh_idx = len(gltf_meshes)
        gltf_meshes.append({
            "name": name,
            "primitives": [{
                "attributes": {
                    "NORMAL": acc_nor,
                    "POSITION": acc_pos,
                    "TEXCOORD_0": acc_uv,
                },
                "indices": acc_idx,
                "mode": 4,
            }],
        })
        nodes.append({"mesh": mesh_idx, "name": name})

    bin_blob = b"".join(bin_chunks)
    gltf = {
        "accessors": accessors,
        "asset": {
            "generator": "Desert-Tomb-Expedition build_hall_sun_shaft.py",
            "version": "2.0",
        },
        "bufferViews": buffer_views,
        "buffers": [{"byteLength": len(bin_blob)}],
        "meshes": gltf_meshes,
        "nodes": nodes,
        "scene": 0,
        "scenes": [{"name": "HallSunShaft", "nodes": list(range(len(nodes)))}],
    }

    json_bytes = json.dumps(gltf, separators=(",", ":"), sort_keys=True).encode("utf-8")
    json_pad = (4 - (len(json_bytes) % 4)) % 4
    json_chunk = json_bytes + (b" " * json_pad)

    total_len = 12 + 8 + len(json_chunk) + 8 + len(bin_blob)
    header = struct.pack("<III", 0x46546C67, 2, total_len)
    c0 = struct.pack("<II", len(json_chunk), 0x4E4F534A) + json_chunk
    c1 = struct.pack("<II", len(bin_blob), 0x004E4942) + bin_blob
    out_path.write_bytes(header + c0 + c1)


def _periodic_fbm(theta: np.ndarray, v: np.ndarray, seed: int) -> np.ndarray:
    """Seamless cylindrical fBm over angle theta (periodic 2*pi) and axial v in [0, 1]."""
    rng = np.random.default_rng(seed)
    acc = np.zeros_like(theta, dtype=np.float64)
    amp = 0.50
    for freq_u, freq_v in ((3, 2.0), (5, 3.5), (9, 6.0), (15, 9.5)):
        ph_u = rng.uniform(0.0, 2.0 * math.pi)
        ph_v = rng.uniform(0.0, 2.0 * math.pi)
        ph_c = rng.uniform(0.0, 2.0 * math.pi)
        wave = (
            np.sin(freq_u * theta + ph_u) * np.cos(freq_v * math.pi * v + ph_v)
            + 0.5 * np.cos((freq_u + 2) * theta - freq_v * 0.7 * math.pi * v + ph_c)
        )
        acc += amp * (0.5 + 0.35 * wave)
        amp *= 0.55
    return acc


def build_shaft_alpha_map(out_path: Path, size: int = 512) -> None:
    """
    Bake 512x512 RGB volumetric god-ray striation & dusty-beam density map.
    Seamless in U (circumference); V=0 is roof breach (sharper rays), V=1 is floor spill (softer diffusion).
    """
    u = (np.arange(size, dtype=np.float64) + 0.5) / size
    v = (np.arange(size, dtype=np.float64) + 0.5) / size
    uu, vv = np.meshgrid(u, v)  # shape (size, size)
    theta = uu * 2.0 * math.pi

    # Coherent limestone-breach god-ray bands (sharper near oculus, softly dispersing downward)
    sharpness = 1.0 - 0.52 * np.clip(vv, 0.0, 1.0)
    rays = (
        0.48
        + 0.24 * np.sin(theta * 4.0 + 0.45 * np.sin(theta * 2.0) + 0.18 * vv)
        + 0.16 * np.sin(theta * 7.0 - 0.35 + 0.22 * np.cos(theta * 3.0))
        + 0.10 * np.sin(theta * 11.0 + 1.15 - 0.30 * vv)
        + 0.06 * np.cos(theta * 17.0 + 0.65)
    )
    rays = np.clip(rays, 0.0, 1.0)
    rays_diffused = (1.0 - sharpness) * 0.74 + sharpness * (0.52 + 0.58 * rays)

    # Organic suspended dust veil along the beam
    dust = _periodic_fbm(theta, vv, seed=40490)
    dust_norm = (dust - dust.min()) / max(1e-6, dust.max() - dust.min())
    dust_mod = 0.80 + 0.34 * dust_norm

    # Subtle oculus brilliance boost at top (v near 0) tapering smoothly into dusty amber spill
    oculus_hot = 1.0 + 0.16 * np.exp(-((vv / 0.28) ** 2))

    density = rays_diffused * dust_mod * oculus_hot
    # Normalize mean to ~0.78 in [0, 1] so shader modulation preserves balanced luminance
    density = density * (0.78 / float(density.mean()))
    density = np.clip(density, 0.08, 1.0)

    # Encode subtle warm-to-ivory spectral tint across R/G/B (still near-neutral so uColor controls day/night)
    r_ch = np.clip(density * 1.00, 0.0, 1.0)
    g_ch = np.clip(density * (0.975 + 0.025 * (1.0 - vv)), 0.0, 1.0)
    b_ch = np.clip(density * (0.935 + 0.055 * (1.0 - vv)), 0.0, 1.0)

    rgb = np.stack([r_ch, g_ch, b_ch], axis=-1)
    img = Image.fromarray(np.round(rgb * 255.0).astype(np.uint8), mode="RGB")
    img.save(out_path, format="PNG", optimize=True)


def build_dust_atlas_map(out_path: Path, size: int = 256) -> None:
    """
    Bake 256x256 RGBA sunlit dust-mote sprite texture: warm luminous pinpoint core
    with soft airy Gaussian halo and subtle organic dust-grain modulation, zero hard edge.
    """
    coords = ((np.arange(size, dtype=np.float64) + 0.5) / size) * 2.0 - 1.0
    xx, yy = np.meshgrid(coords, coords)
    r2 = xx * xx + yy * yy
    r = np.sqrt(r2)
    ang = np.arctan2(yy, xx)

    # Slight organic non-circular dust speck eccentricity + warm atmospheric halo
    ecc = 1.0 + 0.08 * np.sin(ang * 2.0 + 0.6) + 0.05 * np.cos(ang * 3.0 - 1.1)
    re2 = (r * ecc) ** 2

    core = np.exp(-re2 * 9.5)
    halo = 0.42 * np.exp(-re2 * 2.8)
    edge_fade = np.clip(1.0 - np.clip((r - 0.55) / 0.37, 0.0, 1.0) ** 2, 0.0, 1.0)
    alpha = np.clip((core + halo) * edge_fade, 0.0, 1.0)

    # Warm ivory core fading into soft sunlit gold halo
    core_mix = np.clip(core * 1.15, 0.0, 1.0)
    r_ch = np.full_like(r, 1.0)
    g_ch = 0.92 + 0.08 * core_mix
    b_ch = 0.78 + 0.20 * core_mix

    rgba = np.stack([r_ch, g_ch, b_ch, alpha], axis=-1)
    img = Image.fromarray(np.round(rgba * 255.0).astype(np.uint8), mode="RGBA")
    img.save(out_path, format="PNG", optimize=True)


def sha256_file(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    glb_path = OUT_DIR / "hall_sun_shaft.glb"
    alpha_path = OUT_DIR / "hall_sun_shaft_alpha.png"
    dust_path = OUT_DIR / "hall_sun_dust_atlas.png"

    shaft_mesh = ("sun_shaft_cone", *build_sun_shaft_cone())
    mote_mesh = ("dust_mote_unit", *build_dust_mote_unit())
    pack_glb([shaft_mesh, mote_mesh], glb_path)
    build_shaft_alpha_map(alpha_path, size=512)
    build_dust_atlas_map(dust_path, size=256)

    for p in (glb_path, alpha_path, dust_path):
        rel = p.relative_to(REPO_ROOT)
        print(f"{rel}: {p.stat().st_size:,} B  sha256={sha256_file(p)}")


if __name__ == "__main__":
    main()
