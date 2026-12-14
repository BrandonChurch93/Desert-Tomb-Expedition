#!/usr/bin/env python3
"""Deterministic numpy + Pillow generator for the 360-degree Desert Valley Horizon
& Distant Stratified Mesas (`exterior.desert-horizon`).

Fixed seed (1922), zero network calls, byte-identical output across runs.
Writes:
  - public/assets/exterior/desert_horizon.glb
  - public/assets/exterior/maps/desert_horizon_albedo.png  (2048x2048 RGB)
  - public/assets/exterior/maps/desert_horizon_normal.png  (2048x2048 RGB tangent-space)
  - public/assets/exterior/maps/desert_horizon_orm.png     (2048x2048 RGB: R=AO, G=Roughness, B=Metalness=0)
  - public/assets/exterior/manifest.json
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
N_THETA = 144
N_RADIAL = 35  # 144 * 34 * 2 = 9,792 tris (<= maxTriangles 14,000)
MAP_SIZE = 2048


def _fbm_angle(theta: np.ndarray, freqs: list[tuple[int, float, float]]) -> np.ndarray:
    out = np.zeros_like(theta)
    for k, amp, phase in freqs:
        out += amp * np.sin(k * theta + phase)
    return out


def build_horizon_mesh() -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    """Builds the 360-degree desert valley floor + stratified flat-topped mesa ring."""
    thetas = np.linspace(0.0, 2.0 * math.pi, N_THETA + 1, dtype=np.float64)
    t_rad = np.linspace(0.0, 1.0, N_RADIAL, dtype=np.float64)
    r_vals = INNER_R + (OUTER_R - INNER_R) * (t_rad ** 1.12)

    TT, RR = np.meshgrid(thetas, r_vals, indexing="ij")  # (N_THETA+1, N_RADIAL)
    u = TT / (2.0 * math.pi)
    v = (RR - INNER_R) / (OUTER_R - INNER_R)
    deg = np.degrees(TT) % 360.0

    # Rolling outer valley ridge (low near sunset corridor 330..10 deg)
    base_ridge = 15.0 + _fbm_angle(
        TT,
        [
            (2, 4.0, 0.5),
            (3, 3.2, 2.0),
            (5, 2.2, 0.8),
            (9, 1.3, 2.1),
            (15, 0.7, 1.3),
        ],
    )

    # Steep-walled flat-topped stratified mesas around the 360-degree valley rim
    # (center_deg, half_width_deg, height_m, r_inner_m, r_outer_m)
    mesas = [
        (24.0, 10.0, 15.0, 110.0, 146.0),   # Northeast ridge mesa
        (43.5, 3.4, 18.0, 108.0, 140.0),    # Hero left-of-center night mesa (escape.s13b, behind lamp table)
        (66.5, 3.0, 17.0, 110.0, 142.0),    # Hero right-of-center night mesa (escape.s13b, behind tent)
        (94.0, 9.0, 18.0, 112.0, 145.0),    # Distant south mesa
        (119.0, 7.0, 32.0, 112.0, 142.0),   # South-southwest mesa
        (142.0, 7.5, 34.0, 110.0, 140.0),   # Southwest mesa
        (169.0, 7.5, 30.0, 112.0, 142.0),   # West-southwest mesa
        (212.0, 13.0, 26.0, 112.0, 144.0),  # West ridge mesa
        (250.0, 9.0, 33.0, 112.0, 142.0),   # Tall northwest butte
        (276.0, 12.0, 28.0, 114.0, 145.0),  # North-northwest plateau
        (308.0, 11.0, 19.0, 114.0, 145.0),  # North ridge
    ]
    mesa_h = np.zeros_like(TT)
    for c_deg, hw, h_m, r_in, r_out in mesas:
        d = ((deg - c_deg + 180.0) % 360.0) - 180.0
        # Super-Gaussian angular profile -> crisp flat-topped mesa silhouette
        ang_lobe = np.exp(-0.5 * (d / hw) ** 6)
        # Radial mesa escarpment rising sharply at r_in and tapering gently past r_out
        rad_rise = 1.0 / (1.0 + np.exp(-0.22 * (RR - r_in)))
        rad_fall = 1.0 / (1.0 + np.exp(0.18 * (RR - r_out)))
        mesa_h = np.maximum(mesa_h, h_m * ang_lobe * rad_rise * rad_fall)

    # Keep the sunset corridor (330..10 deg) low so camp.test sunset sky remains completely open
    sunset_d = ((deg - 350.0 + 180.0) % 360.0) - 180.0
    sunset_dip = 1.0 - 0.72 * np.exp(-0.5 * (sunset_d / 20.0) ** 4)

    # Valley floor sits gently below y=0 near inner radius and rises smoothly into outer rim
    radial_env = np.clip((v - 0.12) / 0.88, 0.0, 1.0) ** 1.45
    y = -1.2 * (1.0 - v) + (base_ridge * sunset_dip) * radial_env + mesa_h * sunset_dip

    # Subtle horizontal sedimentary benching on cliff slopes
    bench = 0.65 * np.sin(y * 0.95) * np.clip((y - 6.0) / 14.0, 0.0, 1.0)
    y = y + bench

    # Gentle outer skirt drop on the last ring so there is no floating outer lip
    y = np.where(v > 0.96, y - 6.0 * ((v - 0.96) / 0.04), y)

    x = CENTER_X + RR * np.cos(TT)
    z = CENTER_Z + RR * np.sin(TT)

    positions = np.stack([x, y, z], axis=-1).reshape(-1, 3).astype(np.float32)
    uvs = np.stack([u, v], axis=-1).reshape(-1, 2).astype(np.float32)

    # CCW triangle winding facing UPWARD (+Y) and INWARD toward the camp/tomb camera
    idx_list: list[int] = []
    for i in range(N_THETA):
        for j in range(N_RADIAL - 1):
            a = i * N_RADIAL + j
            b = (i + 1) * N_RADIAL + j
            c = (i + 1) * N_RADIAL + (j + 1)
            d = i * N_RADIAL + (j + 1)
            idx_list.extend([a, b, c, a, c, d])
    indices = np.array(idx_list, dtype=np.uint32)

    # Smooth vertex normals
    normals = np.zeros_like(positions, dtype=np.float64)
    p0 = positions[indices[0::3]].astype(np.float64)
    p1 = positions[indices[1::3]].astype(np.float64)
    p2 = positions[indices[2::3]].astype(np.float64)
    fn = np.cross(p1 - p0, p2 - p0)
    np.add.at(normals, indices[0::3], fn)
    np.add.at(normals, indices[1::3], fn)
    np.add.at(normals, indices[2::3], fn)

    # Weld seam normals between i=0 and i=N_THETA
    for j in range(N_RADIAL):
        avg = normals[j] + normals[N_THETA * N_RADIAL + j]
        normals[j] = avg
        normals[N_THETA * N_RADIAL + j] = avg

    nlen = np.linalg.norm(normals, axis=1, keepdims=True)
    normals = (normals / np.maximum(nlen, 1e-8)).astype(np.float32)

    assert float(normals[:, 1].mean()) > 0.3, f"Inverted normals detected: mean Y={normals[:, 1].mean()}"
    return positions, normals, uvs, indices


def build_pbr_maps(size: int = MAP_SIZE) -> tuple[Image.Image, Image.Image, Image.Image]:
    """Synthesizes deterministic 2048x2048 horizontal sedimentary sandstone Albedo, Normal, and ORM maps."""
    u = np.linspace(0.0, 1.0, size, endpoint=False, dtype=np.float32)
    v = np.linspace(0.0, 1.0, size, endpoint=False, dtype=np.float32)
    UU, VV = np.meshgrid(u, v)

    warp = (
        0.012 * np.sin(2.0 * math.pi * (2.0 * UU) + 0.5)
        + 0.007 * np.sin(2.0 * math.pi * (5.0 * UU) + 1.8)
        + 0.004 * np.sin(2.0 * math.pi * (11.0 * UU) + 2.9)
    )
    sv = VV + warp

    strata = (
        0.48 * np.sin(2.0 * math.pi * 14.0 * sv)
        + 0.28 * np.sin(2.0 * math.pi * 31.0 * sv + 1.1)
        + 0.16 * np.sin(2.0 * math.pi * 67.0 * sv + 2.3)
        + 0.08 * np.sin(2.0 * math.pi * 130.0 * sv + 0.4)
    )

    rng = np.random.default_rng(SEED)
    coarse_noise = rng.normal(0.0, 1.0, (256, 256)).astype(np.float32)
    grain_im = Image.fromarray(((np.clip(coarse_noise, -3, 3) + 3) / 6 * 255).astype(np.uint8))
    grain = (np.asarray(grain_im.resize((size, size), Image.BILINEAR), dtype=np.float32) / 255.0 - 0.5) * 2.0

    rock_blend = np.clip((VV - 0.18) / 0.42, 0.0, 1.0)

    sand_r, sand_g, sand_b = 204.0, 165.0, 114.0
    rock_r = 186.0 + 22.0 * strata + 10.0 * grain
    rock_g = 141.0 + 18.0 * strata + 8.0 * grain
    rock_b = 98.0 + 14.0 * strata + 6.0 * grain

    ripples = 5.0 * np.sin(2.0 * math.pi * 48.0 * VV + 1.5 * np.sin(2.0 * math.pi * 6.0 * UU))
    r = np.clip((1.0 - rock_blend) * (sand_r + ripples + 5.0 * grain) + rock_blend * rock_r, 0, 255).astype(np.uint8)
    g = np.clip((1.0 - rock_blend) * (sand_g + ripples * 0.8 + 4.0 * grain) + rock_blend * rock_g, 0, 255).astype(np.uint8)
    b = np.clip((1.0 - rock_blend) * (sand_b + ripples * 0.6 + 3.0 * grain) + rock_blend * rock_b, 0, 255).astype(np.uint8)
    albedo_img = Image.fromarray(np.stack([r, g, b], axis=-1), mode="RGB")

    height = (1.0 - rock_blend) * (0.12 * np.sin(2.0 * math.pi * 48.0 * VV)) + rock_blend * (0.55 * strata + 0.18 * grain)
    dh_du = (np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)) * 6.0
    dh_dv = (np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)) * 6.0
    nx = -dh_du
    ny = -dh_dv
    nz = np.ones_like(height)
    inv_len = 1.0 / np.sqrt(nx * nx + ny * ny + nz * nz)
    nr = np.clip((nx * inv_len * 0.5 + 0.5) * 255.0, 0, 255).astype(np.uint8)
    ng = np.clip((ny * inv_len * 0.5 + 0.5) * 255.0, 0, 255).astype(np.uint8)
    nb = np.clip((nz * inv_len * 0.5 + 0.5) * 255.0, 0, 255).astype(np.uint8)
    normal_img = Image.fromarray(np.stack([nr, ng, nb], axis=-1), mode="RGB")

    ao = np.clip(225.0 + 22.0 * strata - 10.0 * rock_blend + 6.0 * grain, 140, 255).astype(np.uint8)
    rough = np.clip(218.0 + 14.0 * rock_blend - 10.0 * strata + 6.0 * grain, 185, 245).astype(np.uint8)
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
    print(f"Built {glb_path.name}: {tris} tris, {verts} verts, {glb_bytes:,} B; maps={maps_bytes:,} B; mean_ny={normals[:,1].mean():.3f}")


if __name__ == "__main__":
    main()
