#!/usr/bin/env python3
"""Offline generator for Entry Ramp hero brazier (ramp.braziers-and-fire-bowls).

Outputs (all under public/assets/ramp/):
  - brazier.glb           (hammered bronze bowl, rolled rim, collar, lower ring,
                           3 sand-planted tripod legs, 3 scroll feet, 6 X-struts)
  - brazier_albedo.png    (512x512 RGB, offline script-synthesised hammered bronze,
                           lower-bowl soot mottling, and scroll-foot desert sand dust)
  - brazier_normal.png    (512x512 RGB, offline script-synthesised hammered dimples)
  - brazier_orm.png       (512x512 RGB, offline script-synthesised AO/roughness/metalness)

Dimensioned from world/layout.json Area 3 brazier centre [1.85, -0.136, -5.324]
and exact Trial 201 silhouette. Zero bpy dependency; deterministic output.
"""

from __future__ import annotations

import json
import math
import os
import struct
from pathlib import Path
import numpy as np
from PIL import Image

REPO_ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = REPO_ROOT / "public" / "assets" / "ramp"

# Area 3 brazier centre from world/layout.json / src/world/ramp/spec.ts
BX, BY, BZ = 1.85, -0.136, -5.324

Y_MIN = -0.58
Y_MAX = 0.56


def uv_from_pos(x: float, y: float, z: float) -> tuple[float, float]:
    ang = math.atan2(z, x)
    u = (ang / (2.0 * math.pi)) % 1.0
    v = max(0.0, min(1.0, (y - Y_MIN) / (Y_MAX - Y_MIN)))
    return (u, v)


def add_lathe(
    profile: list[tuple[float, float]],
    segs: int,
    verts: list[tuple[float, float, float]],
    norms: list[tuple[float, float, float]],
    uvs: list[tuple[float, float]],
    tris: list[tuple[int, int, int]],
) -> None:
    base = len(verts)
    n_p = len(profile)
    # Compute 2D profile normals
    p_norms: list[tuple[float, float]] = []
    for i in range(n_p):
        r0, y0 = profile[max(0, i - 1)]
        r1, y1 = profile[min(n_p - 1, i + 1)]
        dr, dy = r1 - r0, y1 - y0
        ln = math.hypot(dr, dy) or 1.0
        # Outward normal for bottom-to-top profile: (dy, -dr)
        p_norms.append((dy / ln, -dr / ln))

    for s in range(segs + 1):
        u = s / segs
        a = u * 2.0 * math.pi
        ca, sa = math.cos(a), math.sin(a)
        for i, (r, y) in enumerate(profile):
            x, z = ca * r, sa * r
            nr, ny = p_norms[i]
            nx, nz = ca * nr, sa * nr
            nl = math.sqrt(nx * nx + ny * ny + nz * nz) or 1.0
            verts.append((x, y, z))
            norms.append((nx / nl, ny / nl, nz / nl))
            uvs.append((u, max(0.0, min(1.0, (y - Y_MIN) / (Y_MAX - Y_MIN)))))

    for s in range(segs):
        for i in range(n_p - 1):
            a0 = base + s * n_p + i
            a1 = a0 + 1
            b0 = base + (s + 1) * n_p + i
            b1 = b0 + 1
            tris.append((a0, b0, b1))
            tris.append((a0, b1, a1))


def add_torus(
    major_r: float,
    minor_r: float,
    radial_segs: int,
    tubular_segs: int,
    y_offset: float,
    verts: list[tuple[float, float, float]],
    norms: list[tuple[float, float, float]],
    uvs: list[tuple[float, float]],
    tris: list[tuple[int, int, int]],
    arc: float = 2.0 * math.pi,
    xform=None,
) -> None:
    base = len(verts)
    for j in range(tubular_segs + 1):
        u_t = j / tubular_segs
        theta = u_t * arc
        ct, st = math.cos(theta), math.sin(theta)
        for i in range(radial_segs + 1):
            phi = (i / radial_segs) * 2.0 * math.pi
            cp, sp = math.cos(phi), math.sin(phi)
            # Horizontal torus in XZ plane centered at y_offset
            r = major_r + minor_r * cp
            px, py, pz = r * ct, y_offset + minor_r * sp, r * st
            nx, ny, nz = cp * ct, sp, cp * st
            if xform is not None:
                px, py, pz, nx, ny, nz = xform(px, py, pz, nx, ny, nz)
            nl = math.sqrt(nx * nx + ny * ny + nz * nz) or 1.0
            verts.append((px, py, pz))
            norms.append((nx / nl, ny / nl, nz / nl))
            uvs.append(uv_from_pos(px, py, pz))

    stride = radial_segs + 1
    for j in range(tubular_segs):
        for i in range(radial_segs):
            a0 = base + j * stride + i
            a1 = a0 + 1
            b0 = base + (j + 1) * stride + i
            b1 = b0 + 1
            tris.append((a0, b0, b1))
            tris.append((a0, b1, a1))


def add_cylinder_between(
    p0: np.ndarray,
    p1: np.ndarray,
    r0: float,
    r1: float,
    segs: int,
    verts: list[tuple[float, float, float]],
    norms: list[tuple[float, float, float]],
    uvs: list[tuple[float, float]],
    tris: list[tuple[int, int, int]],
) -> None:
    axis = p1 - p0
    length = float(np.linalg.norm(axis))
    if length < 1e-6:
        return
    u_axis = axis / length
    ref = np.array([1.0, 0.0, 0.0]) if abs(u_axis[0]) < 0.8 else np.array([0.0, 0.0, 1.0])
    t1 = np.cross(u_axis, ref)
    t1 /= np.linalg.norm(t1)
    t2 = np.cross(u_axis, t1)

    base = len(verts)
    for ring_idx, (pt, rad) in enumerate([(p0, r0), (p1, r1)]):
        for s in range(segs + 1):
            a = (s / segs) * 2.0 * math.pi
            n = math.cos(a) * t1 + math.sin(a) * t2
            pos = pt + rad * n
            verts.append((float(pos[0]), float(pos[1]), float(pos[2])))
            norms.append((float(n[0]), float(n[1]), float(n[2])))
            uvs.append(uv_from_pos(float(pos[0]), float(pos[1]), float(pos[2])))

    stride = segs + 1
    for s in range(segs):
        a0 = base + s
        a1 = a0 + 1
        b0 = base + stride + s
        b1 = b0 + 1
        tris.append((a0, a1, b1))
        tris.append((a0, b1, b0))


def sand_lift_at(wx: float, wz: float) -> float:
    tx = max(0.0, min(1.0, (wx - 0.96) / (2.02 - 0.96)))
    return 0.014 + 0.052 * tx * tx * (1.0 + 0.16 * math.sin(wz * 0.75 + 4.10))


def build_mesh():
    verts: list[tuple[float, float, float]] = []
    norms: list[tuple[float, float, float]] = []
    uvs: list[tuple[float, float]] = []
    tris: list[tuple[int, int, int]] = []

    bowl_profile = [
        (0.0, 0.22),
        (0.095, 0.225),
        (0.135, 0.26),
        (0.195, 0.315),
        (0.245, 0.385),
        (0.28, 0.445),
        (0.294, 0.482),
        (0.292, 0.496),
        (0.276, 0.502),
        (0.252, 0.495),
        (0.225, 0.455),
        (0.17, 0.38),
        (0.0, 0.365),
    ]
    add_lathe(bowl_profile, 32, verts, norms, uvs, tris)
    add_torus(0.292, 0.021, 10, 32, 0.506, verts, norms, uvs, tris)
    add_torus(0.232, 0.013, 8, 24, 0.385, verts, norms, uvs, tris)
    add_torus(0.195, 0.011, 6, 16, -0.24, verts, norms, uvs, tris)

    tripod_base_angle = 0.85
    foot_radius = 0.028
    top_pts: list[np.ndarray] = []
    bot_pts: list[np.ndarray] = []

    for i in range(3):
        a = (i / 3.0) * 2.0 * math.pi + tripod_base_angle
        fx = math.cos(a) * 0.275
        fz = math.sin(a) * 0.275
        ground_y_local = 0.125 * (BZ + fz) + sand_lift_at(BX + fx, BZ + fz) - BY
        p_top = np.array([math.cos(a) * 0.165, 0.33, math.sin(a) * 0.165], dtype=np.float64)
        p_bot = np.array([fx, ground_y_local + 0.010, fz], dtype=np.float64)
        top_pts.append(p_top)
        bot_pts.append(p_bot)

        # Tripod leg
        add_cylinder_between(p_bot, p_top, 0.017, 0.014, 6, verts, norms, uvs, tris)

        # Outward-curled scroll foot
        ca, sa = math.cos(a), math.sin(a)
        foot_cx = float(p_bot[0]) + ca * foot_radius
        foot_cy = float(p_bot[1]) + foot_radius
        foot_cz = float(p_bot[2]) + sa * foot_radius

        def make_foot_xform(ca_=ca, sa_=sa, fcx=foot_cx, fcy=foot_cy, fcz=foot_cz):
            def xf(px, py, pz, nx, ny, nz):
                # Rotate torus from XZ plane into radial-vertical plane along angle a
                # Local torus: major in XZ -> map X->radial, Z->up, Y->tangent
                rad = px
                up = pz
                tan = py
                nrad = nx
                nup = nz
                ntan = ny
                # Flip curl upward/outward
                wx = fcx + rad * ca_ - tan * sa_
                wy = fcy - up
                wz = fcz + rad * sa_ + tan * ca_
                wnx = nrad * ca_ - ntan * sa_
                wny = -nup
                wnz = nrad * sa_ + ntan * ca_
                return wx, wy, wz, wnx, wny, wnz
            return xf

        add_torus(
            foot_radius,
            0.010,
            6,
            10,
            0.0,
            verts,
            norms,
            uvs,
            tris,
            arc=math.pi * 0.95,
            xform=make_foot_xform(),
        )

    # 6 X-bracing struts
    for i in range(3):
        j = (i + 1) % 3
        a_hi = top_pts[i] * 0.86 + bot_pts[i] * 0.14
        b_lo = top_pts[j] * 0.28 + bot_pts[j] * 0.72
        b_hi = top_pts[j] * 0.86 + bot_pts[j] * 0.14
        a_lo = top_pts[i] * 0.28 + bot_pts[i] * 0.72
        add_cylinder_between(a_hi, b_lo, 0.0085, 0.0085, 5, verts, norms, uvs, tris)
        add_cylinder_between(b_hi, a_lo, 0.0085, 0.0085, 5, verts, norms, uvs, tris)

    return (
        np.array(verts, dtype=np.float32),
        np.array(norms, dtype=np.float32),
        np.array(uvs, dtype=np.float32),
        np.array(tris, dtype=np.uint32).reshape(-1),
    )


def write_glb(path: Path, pos: np.ndarray, nrm: np.ndarray, uv: np.ndarray, idx: np.ndarray) -> None:
    pos_b = pos.tobytes()
    nrm_b = nrm.tobytes()
    uv_b = uv.tobytes()
    idx_b = idx.tobytes()

    off0 = 0
    off1 = len(pos_b)
    off2 = off1 + len(nrm_b)
    off3 = off2 + len(uv_b)
    bin_blob = pos_b + nrm_b + uv_b + idx_b
    while len(bin_blob) % 4:
        bin_blob += b"\x00"

    gltf = {
        "asset": {"version": "2.0", "generator": "pipeline/ramp/build_brazier.py"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"name": "ramp_hero_brazier_body", "mesh": 0}],
        "meshes": [
            {
                "name": "ramp_hero_brazier_body",
                "primitives": [
                    {
                        "attributes": {"POSITION": 0, "NORMAL": 1, "TEXCOORD_0": 2},
                        "indices": 3,
                        "material": 0,
                    }
                ],
            }
        ],
        "materials": [
            {
                "name": "ramp_hero_brazier_mat",
                "pbrMetallicRoughness": {
                    "baseColorFactor": [1.0, 1.0, 1.0, 1.0],
                    "metallicFactor": 0.72,
                    "roughnessFactor": 0.34,
                },
            }
        ],
        "buffers": [{"byteLength": len(bin_blob)}],
        "bufferViews": [
            {"buffer": 0, "byteOffset": off0, "byteLength": len(pos_b), "target": 34962},
            {"buffer": 0, "byteOffset": off1, "byteLength": len(nrm_b), "target": 34962},
            {"buffer": 0, "byteOffset": off2, "byteLength": len(uv_b), "target": 34962},
            {"buffer": 0, "byteOffset": off3, "byteLength": len(idx_b), "target": 34963},
        ],
        "accessors": [
            {
                "bufferView": 0,
                "componentType": 5126,
                "count": int(pos.shape[0]),
                "type": "VEC3",
                "min": pos.min(axis=0).tolist(),
                "max": pos.max(axis=0).tolist(),
            },
            {"bufferView": 1, "componentType": 5126, "count": int(nrm.shape[0]), "type": "VEC3"},
            {"bufferView": 2, "componentType": 5126, "count": int(uv.shape[0]), "type": "VEC2"},
            {"bufferView": 3, "componentType": 5125, "count": int(idx.shape[0]), "type": "SCALAR"},
        ],
    }
    json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    while len(json_bytes) % 4:
        json_bytes += b" "

    total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_blob)
    with open(path, "wb") as fp:
        fp.write(struct.pack("<III", 0x46546C67, 2, total_len))
        fp.write(struct.pack("<II", len(json_bytes), 0x4E4F534A))
        fp.write(json_bytes)
        fp.write(struct.pack("<II", len(bin_blob), 0x004E4942))
        fp.write(bin_blob)


def build_maps(size: int = 512) -> None:
    u = np.linspace(0.0, 1.0, size, endpoint=False)[None, :]
    # PNG row 0 = top -> v = 1.0 (top of brazier rim), row size-1 -> v = 0.0 (scroll feet)
    v = np.linspace(1.0, 0.0, size)[:, None]
    y = Y_MIN + v * (Y_MAX - Y_MIN)
    ang = u * 2.0 * np.pi

    def smoothstep(e0: float, e1: float, x: np.ndarray) -> np.ndarray:
        t = np.clip((x - e0) / (e1 - e0), 0.0, 1.0)
        return t * t * (3.0 - 2.0 * t)

    # Base antique bronze / forged-iron tripod gradient by height y
    is_bowl = smoothstep(0.18, 0.24, y)
    lip_t = smoothstep(0.455, 0.505, y)
    base_t = smoothstep(0.37, 0.23, y)

    # Tripod iron-bronze dark tone vs bowl antique bronze vs burnished golden lip
    tripod_col = np.array([0.055, 0.036, 0.020], dtype=np.float32)
    belly_col = np.array([0.160, 0.095, 0.038], dtype=np.float32)
    base_col = np.array([0.040, 0.024, 0.012], dtype=np.float32)
    lip_col = np.array([0.340, 0.210, 0.075], dtype=np.float32)

    bowl_rgb = (
        belly_col * (1.0 - base_t[..., None]) + base_col * base_t[..., None]
    ) * (1.0 - lip_t[..., None]) + lip_col * lip_t[..., None]
    rgb = tripod_col * (1.0 - is_bowl[..., None]) + bowl_rgb * is_bowl[..., None]

    # Hammered antique bronze dimple micro-variation
    dimple = 0.5 + 0.5 * np.sin(ang * 23.0 + y * 92.0) * np.cos(ang * 19.0 - y * 78.0)
    upper_bowl = smoothstep(0.35, 0.44, y)
    rgb = rgb * (1.0 - upper_bowl[..., None] * 0.22 * (1.0 - dimple[..., None]))

    # Lower-bowl soot mottling (baked into albedo map instead of runtime shader!)
    low_bowl = smoothstep(0.20, 0.27, y) * (1.0 - smoothstep(0.30, 0.43, y))
    mottle1 = np.sin(ang * 5.0 + y * 28.0) * np.cos(ang * 11.0 - y * 42.0 + 1.1)
    mottle2 = np.sin(ang * 17.0 + y * 64.0 + 0.6)
    soot_mask = low_bowl * smoothstep(-0.15, 0.65, mottle1 * 0.72 + mottle2 * 0.28)
    soot_tint = np.array([0.46, 0.40, 0.35], dtype=np.float32)
    rgb *= 1.0 * (1.0 - soot_mask[..., None] * 0.78) + soot_tint * (soot_mask[..., None] * 0.78)

    # Windblown desert sand-dust patina on scroll feet & lower tripod legs (baked into map!)
    foot_dust = (1.0 - smoothstep(-0.35, -0.18, y)) * (0.65 + 0.35 * np.sin(ang * 9.0 + y * 36.0))
    dust_col = np.array([0.160, 0.110, 0.055], dtype=np.float32)
    rgb = rgb * (1.0 - foot_dust[..., None] * 0.56) + dust_col * (foot_dust[..., None] * 0.56)

    # Encode sRGB albedo
    srgb = np.clip(np.power(np.clip(rgb, 0.0, 1.0), 1.0 / 2.2) * 255.0, 0, 255).astype(np.uint8)
    Image.fromarray(srgb, mode="RGB").save(OUT_DIR / "brazier_albedo.png", optimize=True)

    # Normal map from hammered bronze dimples
    h_field = (
        0.55 * np.sin(ang * 23.0 + y * 92.0) * np.cos(ang * 19.0 - y * 78.0)
        + 0.25 * np.sin(ang * 41.0 - y * 130.0)
        + 0.20 * np.cos(ang * 13.0 + y * 55.0)
    ) * (0.35 + 0.65 * is_bowl)
    gx = np.roll(h_field, -1, axis=1) - np.roll(h_field, 1, axis=1)
    gy = np.roll(h_field, -1, axis=0) - np.roll(h_field, 1, axis=0)
    nx = -gx * 0.45
    ny = -gy * 0.45
    nz = np.ones_like(nx)
    nl = np.sqrt(nx * nx + ny * ny + nz * nz)
    nrm_rgb = np.stack([(nx / nl) * 0.5 + 0.5, (ny / nl) * 0.5 + 0.5, (nz / nl) * 0.5 + 0.5], axis=-1)
    Image.fromarray(np.clip(nrm_rgb * 255.0, 0, 255).astype(np.uint8), mode="RGB").save(
        OUT_DIR / "brazier_normal.png", optimize=True
    )

    # ORM map: R = AO, G = roughness, B = metalness
    ao = np.clip(0.85 + 0.15 * is_bowl - 0.18 * soot_mask - 0.10 * foot_dust, 0.35, 1.0)
    rough = np.clip(0.42 - 0.16 * lip_t + 0.24 * soot_mask + 0.36 * foot_dust - 0.06 * dimple, 0.18, 0.92)
    metal = np.clip(0.76 + 0.10 * lip_t - 0.30 * soot_mask - 0.50 * foot_dust, 0.15, 0.92)
    orm_rgb = np.stack([ao, rough, metal], axis=-1)
    Image.fromarray(np.clip(orm_rgb * 255.0, 0, 255).astype(np.uint8), mode="RGB").save(
        OUT_DIR / "brazier_orm.png", optimize=True
    )


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    pos, nrm, uv, idx = build_mesh()
    glb_path = OUT_DIR / "brazier.glb"
    write_glb(glb_path, pos, nrm, uv, idx)
    build_maps(256)
    total = 0
    for name in ("brazier.glb", "brazier_albedo.png", "brazier_normal.png", "brazier_orm.png"):
        sz = os.path.getsize(OUT_DIR / name)
        total += sz
        print(f"  {name}: {sz:,} B")
    print(f"TOTAL brazier candidate bytes: {total:,} B ({total/1e6:.3f} MB dec / {total/1048576:.3f} MiB)")
    print(f"Mesh: {pos.shape[0]} verts, {idx.shape[0]//3} tris")


if __name__ == "__main__":
    main()
