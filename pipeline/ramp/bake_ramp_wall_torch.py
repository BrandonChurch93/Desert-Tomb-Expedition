#!/usr/bin/env python3
"""
Deterministic generator for Entry Ramp C6 (`ramp.wall-torches-in-holders`).

Generates:
  - public/assets/ramp/ramp_wall_torch.glb        (forged iron sconce, charred cedar shaft,
                                                   hammered antique-bronze fire cup, glowing embers)
  - public/assets/ramp/ramp_wall_torch_flame.glb  (sculpted 3D multi-vane flame & inner glow core
                                                   UV-mapped for /assets/shared/flame/flame_{tongue,glow}.png)
  - public/assets/ramp/ramp_wall_torch_albedo.webp
  - public/assets/ramp/ramp_wall_torch_normal.webp
  - public/assets/ramp/ramp_wall_torch_roughness.webp
  - public/assets/ramp/ramp_wall_torch_emissive.webp

Two consecutive runs produce byte-identical outputs (verified via SHA-256).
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
OUT_DIR = REPO_ROOT / "public" / "assets" / "ramp"

# UV horizontal atlas bands (u in [0, 1]) so one compact 512x512 PBR set serves all 4 parts cleanly:
#   [0.00, 0.25) -> forged wrought-iron wall bracket & collar
#   [0.25, 0.50) -> turned & charred cedar wood shaft + linen grip wraps
#   [0.50, 0.80) -> hammered antique-bronze fire cup
#   [0.80, 1.00] -> charred pitch/resin coal & glowing ember crown
U_IRON = (0.01, 0.24)
U_WOOD = (0.26, 0.49)
U_BRONZE = (0.51, 0.79)
U_EMBER = (0.81, 0.99)


def _pad4(data: bytes, pad_byte: bytes = b"\x00") -> bytes:
    rem = len(data) % 4
    return data if rem == 0 else data + pad_byte * (4 - rem)


class MeshBuilder:
    def __init__(self, name: str) -> None:
        self.name = name
        self.positions: list[tuple[float, float, float]] = []
        self.normals: list[tuple[float, float, float]] = []
        self.uvs: list[tuple[float, float]] = []
        self.indices: list[int] = []

    def add_lathe(
        self,
        profile: list[tuple[float, float, float]],  # (radius, y, v_coord)
        segments: int,
        u_band: tuple[float, float],
        cx: float = 0.0,
        cz: float = 0.0,
        flute_amp: float = 0.0,
        flute_freq: int = 12,
        dimple_amp: float = 0.0,
        flip_winding: bool = False,
    ) -> None:
        u0, u1 = u_band
        n_rings = len(profile)
        base = len(self.positions)

        ring_pts: list[list[tuple[float, float, float]]] = []
        for ri, (r, y, v) in enumerate(profile):
            row: list[tuple[float, float, float]] = []
            for si in range(segments + 1):
                t = si / segments
                ang = t * 2.0 * math.pi
                mod = 1.0
                if flute_amp > 0.0 and r > 1e-4:
                    mod += flute_amp * math.cos(flute_freq * ang)
                if dimple_amp > 0.0 and r > 1e-4:
                    mod += dimple_amp * math.sin(ang * 7.0 + y * 58.0) * math.cos(ang * 5.0 - y * 43.0)
                rr = max(0.0, r * mod)
                x = cx + rr * math.cos(ang)
                z = cz + rr * math.sin(ang)
                row.append((x, y, z))
                u = u0 + (u1 - u0) * t
                self.positions.append((x, y, z))
                self.uvs.append((u, v))
            ring_pts.append(row)

        # Compute smooth normals per vertex
        for ri in range(n_rings):
            r_prev = max(0, ri - 1)
            r_next = min(n_rings - 1, ri + 1)
            for si in range(segments + 1):
                s_prev = (si - 1) % segments
                s_next = (si + 1) % segments
                p_dn = ring_pts[r_prev][si]
                p_up = ring_pts[r_next][si]
                p_l = ring_pts[ri][s_prev]
                p_r = ring_pts[ri][s_next]
                ty = (p_up[0] - p_dn[0], p_up[1] - p_dn[1], p_up[2] - p_dn[2])
                tx = (p_r[0] - p_l[0], p_r[1] - p_l[1], p_r[2] - p_l[2])
                # Outward normal = ty x tx (for CCW around +Y)
                nx = ty[1] * tx[2] - ty[2] * tx[1]
                ny = ty[2] * tx[0] - ty[0] * tx[2]
                nz = ty[0] * tx[1] - ty[1] * tx[0]
                if flip_winding:
                    nx, ny, nz = -nx, -ny, -nz
                length = math.sqrt(nx * nx + ny * ny + nz * nz)
                if length < 1e-8:
                    nx, ny, nz = (0.0, 1.0 if ri == n_rings - 1 else -1.0, 0.0)
                else:
                    nx, ny, nz = nx / length, ny / length, nz / length
                self.normals.append((nx, ny, nz))

        stride = segments + 1
        for ri in range(n_rings - 1):
            for si in range(segments):
                a = base + ri * stride + si
                b = base + ri * stride + (si + 1)
                c = base + (ri + 1) * stride + si
                d = base + (ri + 1) * stride + (si + 1)
                if flip_winding:
                    self.indices.extend([a, b, d, a, d, c])
                else:
                    self.indices.extend([a, d, b, a, c, d])

    def add_box(
        self,
        cx: float,
        cy: float,
        cz: float,
        sx: float,
        sy: float,
        sz: float,
        u_band: tuple[float, float],
        v_band: tuple[float, float] = (0.1, 0.9),
        bevel: float = 0.0,
    ) -> None:
        hx, hy, hz = sx * 0.5, sy * 0.5, sz * 0.5
        u0, u1 = u_band
        v0, v1 = v_band
        faces = [
            # (+X)
            ((1, 0, 0), [
                (cx + hx, cy - hy, cz - hz),
                (cx + hx, cy - hy, cz + hz),
                (cx + hx, cy + hy, cz + hz),
                (cx + hx, cy + hy, cz - hz),
            ]),
            # (-X)
            ((-1, 0, 0), [
                (cx - hx, cy - hy, cz + hz),
                (cx - hx, cy - hy, cz - hz),
                (cx - hx, cy + hy, cz - hz),
                (cx - hx, cy + hy, cz + hz),
            ]),
            # (+Y)
            ((0, 1, 0), [
                (cx - hx, cy + hy, cz - hz),
                (cx + hx, cy + hy, cz - hz),
                (cx + hx, cy + hy, cz + hz),
                (cx - hx, cy + hy, cz + hz),
            ]),
            # (-Y)
            ((0, -1, 0), [
                (cx - hx, cy - hy, cz + hz),
                (cx + hx, cy - hy, cz + hz),
                (cx + hx, cy - hy, cz - hz),
                (cx - hx, cy - hy, cz - hz),
            ]),
            # (+Z)
            ((0, 0, 1), [
                (cx + hx, cy - hy, cz + hz),
                (cx - hx, cy - hy, cz + hz),
                (cx - hx, cy + hy, cz + hz),
                (cx + hx, cy + hy, cz + hz),
            ]),
            # (-Z)
            ((0, 0, -1), [
                (cx - hx, cy - hy, cz - hz),
                (cx + hx, cy - hy, cz - hz),
                (cx + hx, cy + hy, cz - hz),
                (cx - hx, cy + hy, cz - hz),
            ]),
        ]
        uvs_quad = [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]
        for n, pts in faces:
            base = len(self.positions)
            for idx_p, p in enumerate(pts):
                px, py, pz = p
                if bevel > 0.0 and abs(n[0]) > 0.5:
                    # slight chamfer pull inward on front face corners
                    py = cy + (py - cy) * (1.0 - bevel)
                    pz = cz + (pz - cz) * (1.0 - bevel)
                self.positions.append((px, py, pz))
                self.normals.append(n)
                self.uvs.append(uvs_quad[idx_p])
            self.indices.extend([base, base + 2, base + 1, base, base + 3, base + 2])

    def add_sphere(
        self,
        cx: float,
        cy: float,
        cz: float,
        rx: float,
        ry: float,
        rz: float,
        u_band: tuple[float, float],
        v_band: tuple[float, float] = (0.2, 0.8),
        segs_u: int = 12,
        segs_v: int = 8,
    ) -> None:
        u0, u1 = u_band
        v0, v1 = v_band
        base = len(self.positions)
        for iv in range(segs_v + 1):
            tv = iv / segs_v
            phi = tv * math.pi  # 0 (top) .. pi (bottom)
            sp = math.sin(phi)
            cp = math.cos(phi)
            for iu in range(segs_u + 1):
                tu = iu / segs_u
                theta = tu * 2.0 * math.pi
                ct = math.cos(theta)
                st = math.sin(theta)
                nx, ny, nz = sp * ct, cp, sp * st
                self.positions.append((cx + rx * nx, cy + ry * ny, cz + rz * nz))
                # ellipsoid normal
                enx, eny, enz = nx / max(rx, 1e-5), ny / max(ry, 1e-5), nz / max(rz, 1e-5)
                el = math.sqrt(enx * enx + eny * eny + enz * enz)
                self.normals.append((enx / el, eny / el, enz / el))
                self.uvs.append((u0 + (u1 - u0) * tu, v0 + (v1 - v0) * (1.0 - tv)))
        stride = segs_u + 1
        for iv in range(segs_v):
            for iu in range(segs_u):
                a = base + iv * stride + iu
                b = base + iv * stride + (iu + 1)
                c = base + (iv + 1) * stride + iu
                d = base + (iv + 1) * stride + (iu + 1)
                self.indices.extend([a, d, c, a, b, d])

    def add_tube(
        self,
        points: list[tuple[float, float, float]],
        radius_x: float,
        radius_z: float,
        u_band: tuple[float, float],
        segs: int = 10,
    ) -> None:
        """Sweep an elliptical bar along a 3D curve in the XY plane (z = 0)."""
        u0, u1 = u_band
        n_pts = len(points)
        base = len(self.positions)
        for pi, (px, py, pz) in enumerate(points):
            p_prev = points[max(0, pi - 1)]
            p_next = points[min(n_pts - 1, pi + 1)]
            tx, ty = p_next[0] - p_prev[0], p_next[1] - p_prev[1]
            tl = math.hypot(tx, ty) or 1.0
            tx, ty = tx / tl, ty / tl
            # Normal in XY plane perpendicular to tangent
            nx_p, ny_p = -ty, tx
            v = pi / max(1, n_pts - 1)
            for si in range(segs + 1):
                t = si / segs
                ang = t * 2.0 * math.pi
                ca, sa = math.cos(ang), math.sin(ang)
                ox = nx_p * ca * radius_x
                oy = ny_p * ca * radius_x
                oz = sa * radius_z
                self.positions.append((px + ox, py + oy, pz + oz))
                nl = math.sqrt(ox * ox + oy * oy + oz * oz) or 1.0
                self.normals.append((ox / nl, oy / nl, oz / nl))
                self.uvs.append((u0 + (u1 - u0) * t, v))
        stride = segs + 1
        for pi in range(n_pts - 1):
            for si in range(segs):
                a = base + pi * stride + si
                b = base + pi * stride + (si + 1)
                c = base + (pi + 1) * stride + si
                d = base + (pi + 1) * stride + (si + 1)
                self.indices.extend([a, d, b, a, c, d])

    def add_flame_vane(
        self,
        angle_rad: float,
        height: float,
        half_width: float,
        y_base: float,
        twist_rad: float,
        lean_x: float,
        lean_z: float,
        segs_u: int = 8,
        segs_v: int = 14,
    ) -> None:
        """Sculpted gently-curved 3D flame ribbon with clean [0,1]x[0,1] UVs."""
        base = len(self.positions)
        ca0, sa0 = math.cos(angle_rad), math.sin(angle_rad)
        for iv in range(segs_v + 1):
            v = iv / segs_v
            # Organic teardrop width profile: full near base-mid, tapering smoothly to tip
            w_scale = math.sin(v * math.pi) ** 0.72 * (1.0 - 0.18 * v) + 0.12 * (1.0 - v)
            w_scale = min(1.0, max(0.05, w_scale))
            ang = angle_rad + twist_rad * v
            ca, sa = math.cos(ang), math.sin(ang)
            cx = lean_x * (v ** 1.6)
            cz = lean_z * (v ** 1.6)
            y = y_base + v * height
            for iu in range(segs_u + 1):
                u = iu / segs_u
                s = (u - 0.5) * 2.0  # -1..+1 across vane
                # Slight cup curvature perpendicular to the ribbon
                bow = (1.0 - s * s) * half_width * 0.16 * math.sin(v * math.pi)
                x = cx + ca * (s * half_width * w_scale) - sa * bow
                z = cz + sa * (s * half_width * w_scale) + ca * bow
                self.positions.append((x, y, z))
                self.normals.append((-sa0, 0.15, ca0))
                self.uvs.append((u, v))
        stride = segs_u + 1
        for iv in range(segs_v):
            for iu in range(segs_u):
                a = base + iv * stride + iu
                b = base + iv * stride + (iu + 1)
                c = base + (iv + 1) * stride + iu
                d = base + (iv + 1) * stride + (iu + 1)
                self.indices.extend([a, b, d, a, d, c])


def write_glb(path: Path, meshes: list[MeshBuilder]) -> None:
    """Write a deterministic binary glTF 2.0 (.glb) with named nodes/meshes."""
    bin_chunks: list[bytes] = []
    buffer_views: list[dict] = []
    accessors: list[dict] = []
    gltf_meshes: list[dict] = []
    gltf_nodes: list[dict] = []
    byte_offset = 0

    def append_buffer(raw: bytes, target: int) -> int:
        nonlocal byte_offset
        padded = _pad4(raw)
        bv_idx = len(buffer_views)
        buffer_views.append(
            {
                "buffer": 0,
                "byteOffset": byte_offset,
                "byteLength": len(raw),
                "target": target,
            }
        )
        bin_chunks.append(padded)
        byte_offset += len(padded)
        return bv_idx

    for mb in meshes:
        pos_arr = np.array(mb.positions, dtype="<f4")
        nrm_arr = np.array(mb.normals, dtype="<f4")
        uv_arr = np.array(mb.uvs, dtype="<f4")
        idx_arr = np.array(mb.indices, dtype="<u4")

        bv_pos = append_buffer(pos_arr.tobytes(), 34962)
        bv_nrm = append_buffer(nrm_arr.tobytes(), 34962)
        bv_uv = append_buffer(uv_arr.tobytes(), 34962)
        bv_idx = append_buffer(idx_arr.tobytes(), 34963)

        acc_pos = len(accessors)
        accessors.append(
            {
                "bufferView": bv_pos,
                "componentType": 5126,
                "count": len(mb.positions),
                "type": "VEC3",
                "min": [float(x) for x in pos_arr.min(axis=0)],
                "max": [float(x) for x in pos_arr.max(axis=0)],
            }
        )
        acc_nrm = len(accessors)
        accessors.append(
            {
                "bufferView": bv_nrm,
                "componentType": 5126,
                "count": len(mb.normals),
                "type": "VEC3",
            }
        )
        acc_uv = len(accessors)
        accessors.append(
            {
                "bufferView": bv_uv,
                "componentType": 5126,
                "count": len(mb.uvs),
                "type": "VEC2",
            }
        )
        acc_idx = len(accessors)
        accessors.append(
            {
                "bufferView": bv_idx,
                "componentType": 5125,
                "count": len(mb.indices),
                "type": "SCALAR",
            }
        )

        mesh_idx = len(gltf_meshes)
        gltf_meshes.append(
            {
                "name": mb.name,
                "primitives": [
                    {
                        "attributes": {
                            "POSITION": acc_pos,
                            "NORMAL": acc_nrm,
                            "TEXCOORD_0": acc_uv,
                        },
                        "indices": acc_idx,
                        "material": 0,
                    }
                ],
            }
        )
        gltf_nodes.append({"name": mb.name, "mesh": mesh_idx})

    bin_data = b"".join(bin_chunks)
    gltf = {
        "asset": {"version": "2.0", "generator": "bake_ramp_wall_torch.py"},
        "scene": 0,
        "scenes": [{"nodes": list(range(len(gltf_nodes)))}],
        "nodes": gltf_nodes,
        "meshes": gltf_meshes,
        "materials": [{"name": "default"}],
        "accessors": accessors,
        "bufferViews": buffer_views,
        "buffers": [{"byteLength": len(bin_data)}],
    }

    json_bytes = _pad4(json.dumps(gltf, separators=(",", ":")).encode("utf-8"), b" ")
    total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_data)
    header = struct.pack("<III", 0x46546C67, 2, total_len)
    chunk_json = struct.pack("<II", len(json_bytes), 0x4E4F534A) + json_bytes
    chunk_bin = struct.pack("<II", len(bin_data), 0x004E4942) + bin_data

    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(header + chunk_json + chunk_bin)


def build_wall_torch_glb() -> None:
    """
    Build the complete sculpted wall-torch assembly in local coordinates:
      - Origin (0, 0, 0) = RAMP_WALL_TORCHES[i].centre
      - Wall plane is at x = -0.100 (left wall); for right wall, runtime rotates Y by PI.
      - Bronze fire cup sits at y = +0.095 .. +0.258, radius up to 0.108 m.
      - Wood shaft runs y = -0.320 .. +0.115 through the snug forged-iron collar at y = -0.050.
      - Forged wrought-iron backplate mounts flush at x = -0.104 (5 mm embedded into mural wall).
    """
    iron = MeshBuilder("torch_iron_bracket")
    wood = MeshBuilder("torch_wood_shaft")
    bronze = MeshBuilder("torch_bronze_cup")
    embers = MeshBuilder("torch_embers")

    # 1. Forged wrought-iron wall backplate (escutcheon strap flush against mural wall at x = -0.104)
    iron.add_box(cx=-0.098, cy=-0.085, cz=0.0, sx=0.016, sy=0.450, sz=0.068, u_band=U_IRON, bevel=0.08)
    # Embossed central vertical forged ridge along backplate
    iron.add_box(cx=-0.089, cy=-0.085, cz=0.0, sx=0.008, sy=0.390, sz=0.032, u_band=U_IRON, bevel=0.12)
    # Top & bottom lancet finial diamonds on backplate
    iron.add_box(cx=-0.097, cy=0.155, cz=0.0, sx=0.014, sy=0.042, sz=0.044, u_band=U_IRON, bevel=0.25)
    iron.add_box(cx=-0.097, cy=-0.325, cz=0.0, sx=0.014, sy=0.042, sz=0.044, u_band=U_IRON, bevel=0.25)
    # Two domed forged wall rivets (top & bottom)
    iron.add_sphere(cx=-0.084, cy=0.105, cz=0.0, rx=0.009, ry=0.011, rz=0.011, u_band=U_IRON)
    iron.add_sphere(cx=-0.084, cy=-0.275, cz=0.0, rx=0.009, ry=0.011, rz=0.011, u_band=U_IRON)

    # Upper horizontal forged-iron arm connecting backplate to snug collar ring
    iron.add_box(cx=-0.064, cy=-0.045, cz=0.0, sx=0.056, sy=0.030, sz=0.026, u_band=U_IRON)
    # Snug hammered iron collar ring wrapping around wooden torch shaft (shaft r ~ 0.037 at y = -0.045)
    collar_profile = [
        (0.038, -0.066, 0.20),
        (0.046, -0.066, 0.26),
        (0.050, -0.062, 0.34),
        (0.047, -0.056, 0.42),
        (0.048, -0.045, 0.50),
        (0.047, -0.034, 0.58),
        (0.050, -0.028, 0.66),
        (0.046, -0.024, 0.74),
        (0.038, -0.024, 0.80),
        (0.038, -0.066, 0.20),
    ]
    iron.add_lathe(collar_profile, segments=24, u_band=U_IRON, dimple_amp=0.015)
    # Rivet studs on collar sides & front
    for ang in (0.0, math.pi * 0.5, -math.pi * 0.5):
        iron.add_sphere(
            cx=math.cos(ang) * 0.050,
            cy=-0.045,
            cz=math.sin(ang) * 0.050,
            rx=0.006,
            ry=0.006,
            rz=0.006,
            u_band=U_IRON,
            segs_u=8,
            segs_v=6,
        )

    # Lower retaining iron collar ring around tapered shaft base (y = -0.195, shaft r ~ 0.025)
    lower_collar_profile = [
        (0.025, -0.210, 0.25),
        (0.034, -0.210, 0.35),
        (0.036, -0.196, 0.50),
        (0.034, -0.182, 0.65),
        (0.025, -0.182, 0.75),
        (0.025, -0.210, 0.25),
    ]
    iron.add_lathe(lower_collar_profile, segments=20, u_band=U_IRON, dimple_amp=0.012)
    iron.add_box(cx=-0.060, cy=-0.196, cz=0.0, sx=0.062, sy=0.020, sz=0.018, u_band=U_IRON)

    # Curved S-scroll forged-iron diagonal support strut from lower backplate up to upper collar
    scroll_pts = [
        (-0.092, -0.255, 0.0),
        (-0.072, -0.240, 0.0),
        (-0.050, -0.205, 0.0),
        (-0.036, -0.155, 0.0),
        (-0.028, -0.105, 0.0),
        (-0.034, -0.062, 0.0),
    ]
    iron.add_tube(scroll_pts, radius_x=0.009, radius_z=0.011, u_band=U_IRON, segs=10)

    # Forged iron butt finial cap at bottom of wood shaft
    butt_profile = [
        (0.001, -0.335, 0.05),
        (0.012, -0.318, 0.20),
        (0.018, -0.295, 0.45),
        (0.021, -0.285, 0.60),
        (0.019, -0.280, 0.70),
    ]
    iron.add_lathe(butt_profile, segments=16, u_band=U_IRON)

    # 2. Turned & charred cedar wood torch shaft (with carved grip wrap bands below the bronze cup)
    wood_profile = [
        (0.018, -0.286, 0.04),
        (0.022, -0.250, 0.14),
        (0.025, -0.205, 0.24),
        (0.029, -0.150, 0.36),
        (0.034, -0.095, 0.48),
        (0.037, -0.045, 0.58),
        (0.040, 0.005, 0.68),
        # Pitch-soaked linen binding wrap ridges
        (0.044, 0.020, 0.73),
        (0.041, 0.032, 0.76),
        (0.045, 0.046, 0.80),
        (0.042, 0.058, 0.84),
        (0.046, 0.072, 0.88),
        (0.043, 0.086, 0.92),
        (0.046, 0.105, 0.98),
    ]
    wood.add_lathe(wood_profile, segments=24, u_band=U_WOOD, flute_amp=0.025, flute_freq=10)

    # 3. Sculpted hammered antique-bronze fire cup (smooth 32-segment lathe with flared beaded lip)
    bronze_profile = [
        (0.042, 0.092, 0.02),
        (0.052, 0.098, 0.08),
        (0.055, 0.108, 0.14),
        (0.049, 0.118, 0.20),
        (0.056, 0.135, 0.30),
        (0.070, 0.162, 0.44),
        (0.086, 0.195, 0.60),
        (0.098, 0.225, 0.74),
        # Rolled beaded upper lip
        (0.108, 0.238, 0.84),
        (0.110, 0.248, 0.90),
        (0.104, 0.256, 0.96),
        (0.093, 0.254, 0.99),
        # Inner cup cavity
        (0.086, 0.238, 0.78),
        (0.072, 0.215, 0.55),
        (0.002, 0.208, 0.30),
    ]
    bronze.add_lathe(bronze_profile, segments=32, u_band=U_BRONZE, flute_amp=0.012, flute_freq=16, dimple_amp=0.014)

    # 4. Sculpted glowing pitch-soaked coal & ember crown inside the bronze cup
    ember_profile = [
        (0.086, 0.222, 0.10),
        (0.084, 0.240, 0.35),
        (0.072, 0.256, 0.62),
        (0.048, 0.266, 0.82),
        (0.020, 0.270, 0.94),
        (0.001, 0.272, 1.00),
    ]
    embers.add_lathe(ember_profile, segments=20, u_band=U_EMBER, dimple_amp=0.085)

    write_glb(OUT_DIR / "ramp_wall_torch.glb", [iron, wood, bronze, embers])


def build_wall_torch_flame_glb() -> None:
    """
    Build sculpted 3D multi-vane flame & inner core meshes mapped to the shared hosted
    /assets/shared/flame/flame_tongue.png and flame_glow.png maps (0 new shaders).
    Local origin (0, 0, 0) sits right inside the bronze cup's glowing ember crown.
    """
    tongues = MeshBuilder("torch_flame_tongues")
    core = MeshBuilder("torch_flame_core")

    # 3 crossed curved 3D flame ribbons for volumetric silhouette from every angle
    for i in range(3):
        ang = i * (math.pi / 3.0) + 0.18
        tongues.add_flame_vane(
            angle_rad=ang,
            height=0.36 + 0.025 * (i % 2),
            half_width=0.118,
            y_base=-0.025,
            twist_rad=0.22 * (1 if i % 2 == 0 else -1),
            lean_x=0.012 * math.cos(ang),
            lean_z=0.012 * math.sin(ang),
        )

    # 2 crossed inner incandescent glow vanes
    for i in range(2):
        ang = i * (math.pi * 0.5) + 0.42
        core.add_flame_vane(
            angle_rad=ang,
            height=0.22,
            half_width=0.082,
            y_base=-0.015,
            twist_rad=0.08,
            lean_x=0.0,
            lean_z=0.0,
            segs_u=6,
            segs_v=10,
        )

    write_glb(OUT_DIR / "ramp_wall_torch_flame.glb", [tongues, core])


def _fbm(u: np.ndarray, v: np.ndarray, seed: int) -> np.ndarray:
    """Deterministic smooth trigonometric multi-octave noise in [0, 1]."""
    out = np.zeros_like(u, dtype=np.float32)
    amp = 0.5
    freq = 1.0
    for k in range(4):
        ph1 = (seed * 1.73 + k * 2.41) % 6.283185
        ph2 = (seed * 3.11 + k * 1.37) % 6.283185
        val = (
            np.sin(u * (6.283185 * freq * 3.0) + ph1)
            * np.cos(v * (6.283185 * freq * 3.0) + ph2)
            + 0.5 * np.sin((u + v) * (6.283185 * freq * 4.0) + ph1 * 0.7)
        )
        out += amp * (0.5 + 0.33 * val)
        amp *= 0.5
        freq *= 2.0
    return np.clip(out, 0.0, 1.0)


def build_pbr_textures() -> None:
    size = 512
    xs = np.linspace(0.0, 1.0, size, endpoint=False, dtype=np.float32)
    ys = np.linspace(0.0, 1.0, size, endpoint=False, dtype=np.float32)
    uu, vv = np.meshgrid(xs, ys)
    # PIL row 0 is top (v=1 in OpenGL UV when flipY=true), so invert vv for UV-space v
    v_uv = 1.0 - vv

    n1 = _fbm(uu * 2.0, v_uv * 2.0, seed=17)
    n2 = _fbm(uu * 5.0, v_uv * 5.0, seed=41)
    n3 = _fbm(uu * 9.0, v_uv * 9.0, seed=83)

    albedo = np.zeros((size, size, 3), dtype=np.float32)
    rough = np.full((size, size), 0.5, dtype=np.float32)
    height = np.full((size, size), 0.5, dtype=np.float32)
    emissive = np.zeros((size, size, 3), dtype=np.float32)

    # Band masks
    m_iron = uu < 0.25
    m_wood = (uu >= 0.25) & (uu < 0.50)
    m_bronze = (uu >= 0.50) & (uu < 0.80)
    m_ember = uu >= 0.80

    # --- 1. Forged wrought iron: warm hammered charcoal-iron with copper-amber firelight catchlights ---
    iron_ham = 0.78 + 0.22 * n2
    albedo[m_iron, 0] = (0.28 + 0.11 * n1[m_iron]) * iron_ham[m_iron]
    albedo[m_iron, 1] = (0.23 + 0.09 * n1[m_iron]) * iron_ham[m_iron]
    albedo[m_iron, 2] = (0.19 + 0.07 * n1[m_iron]) * iron_ham[m_iron]
    rough[m_iron] = np.clip(0.38 + 0.14 * n2[m_iron] - 0.08 * n3[m_iron], 0.24, 0.58)
    height[m_iron] = 0.5 + 0.24 * (n2[m_iron] - 0.5) + 0.12 * (n3[m_iron] - 0.5)
    # Warm firelit edge catchlight across forged iron bracket, rivets, S-scroll, & snug collars
    iron_glow = np.clip(0.28 + 0.72 * np.clip(v_uv[m_iron], 0.0, 1.0), 0.0, 1.0) * (0.52 + 0.34 * n2[m_iron])
    emissive[m_iron, 0] = np.clip(0.54 * iron_glow, 0.0, 1.0)
    emissive[m_iron, 1] = np.clip(0.35 * iron_glow, 0.0, 1.0)
    emissive[m_iron, 2] = np.clip(0.18 * iron_glow, 0.0, 1.0)

    # --- 2. Turned & charred cedar wood shaft + dark pitch-soaked linen wrap at top ---
    wood_grain = 0.5 + 0.5 * np.sin((uu * 4.0) * 62.83 + n1 * 4.5)
    char_top = np.clip((v_uv - 0.68) / 0.28, 0.0, 1.0)
    wrap_band = (v_uv > 0.71) & (v_uv < 0.94)
    w_r = (0.44 + 0.14 * wood_grain - 0.06 * n2) * (1.0 - 0.42 * char_top)
    w_g = (0.28 + 0.09 * wood_grain - 0.04 * n2) * (1.0 - 0.48 * char_top)
    w_b = (0.15 + 0.05 * wood_grain - 0.02 * n2) * (1.0 - 0.52 * char_top)
    # Linen wrap tint (warm darkened ochre-taupe twine)
    w_r = np.where(wrap_band, 0.36 + 0.08 * n3, w_r)
    w_g = np.where(wrap_band, 0.26 + 0.06 * n3, w_g)
    w_b = np.where(wrap_band, 0.16 + 0.04 * n3, w_b)
    albedo[m_wood, 0] = np.clip(w_r[m_wood], 0.08, 0.75)
    albedo[m_wood, 1] = np.clip(w_g[m_wood], 0.05, 0.55)
    albedo[m_wood, 2] = np.clip(w_b[m_wood], 0.03, 0.34)
    rough[m_wood] = np.clip(0.76 + 0.12 * n2[m_wood], 0.64, 0.94)
    height[m_wood] = 0.5 + 0.22 * (wood_grain[m_wood] - 0.5) + 0.08 * (n3[m_wood] - 0.5)
    # Warm firelight grazing down the wood shaft from the cup above
    wood_fire = np.clip(0.30 + 0.70 * (v_uv[m_wood] ** 1.15), 0.0, 1.0) * (0.52 + 0.24 * wood_grain[m_wood])
    emissive[m_wood, 0] = np.clip(0.56 * wood_fire, 0.0, 1.0)
    emissive[m_wood, 1] = np.clip(0.34 * wood_fire, 0.0, 1.0)
    emissive[m_wood, 2] = np.clip(0.14 * wood_fire, 0.0, 1.0)

    # --- 3. Hammered antique-bronze fire cup: burnished bronze with gleaming golden firelit rim ---
    bronze_ham = 0.80 + 0.20 * n2
    rim_band = np.clip((v_uv - 0.62) / 0.34, 0.0, 1.0)
    b_r = (0.48 + 0.18 * n1 + 0.22 * rim_band) * bronze_ham
    b_g = (0.33 + 0.12 * n1 + 0.16 * rim_band) * bronze_ham
    b_b = (0.15 + 0.06 * n1 + 0.06 * rim_band) * bronze_ham
    albedo[m_bronze, 0] = np.clip(b_r[m_bronze], 0.14, 0.90)
    albedo[m_bronze, 1] = np.clip(b_g[m_bronze], 0.09, 0.72)
    albedo[m_bronze, 2] = np.clip(b_b[m_bronze], 0.04, 0.40)
    rough[m_bronze] = np.clip(0.28 + 0.12 * n2[m_bronze] - 0.10 * rim_band[m_bronze], 0.16, 0.48)
    height[m_bronze] = 0.5 + 0.20 * (n2[m_bronze] - 0.5) + 0.10 * (n3[m_bronze] - 0.5)
    # Molten-gold firelight rim catchlight along upper flared bronze lip & hammered belly sheen
    b_lip = 0.28 + 0.72 * (rim_band[m_bronze] ** 1.25) + 0.22 * np.clip(v_uv[m_bronze], 0.0, 1.0)
    emissive[m_bronze, 0] = np.clip(0.92 * b_lip * bronze_ham[m_bronze], 0.0, 1.0)
    emissive[m_bronze, 1] = np.clip(0.58 * b_lip * bronze_ham[m_bronze], 0.0, 1.0)
    emissive[m_bronze, 2] = np.clip(0.20 * b_lip * bronze_ham[m_bronze], 0.0, 1.0)

    # --- 4. Glowing pitch-soaked coals & incandescent ember crown ---
    coal_cracks = np.clip((n2 * 0.65 + n3 * 0.35 - 0.28) * 2.2, 0.0, 1.0)
    heat = np.clip(coal_cracks * (0.45 + 0.75 * v_uv), 0.0, 1.0)
    albedo[m_ember, 0] = 0.08 + 0.38 * heat[m_ember]
    albedo[m_ember, 1] = 0.04 + 0.14 * heat[m_ember]
    albedo[m_ember, 2] = 0.03 + 0.03 * heat[m_ember]
    rough[m_ember] = np.clip(0.88 + 0.08 * n3[m_ember], 0.78, 0.98)
    height[m_ember] = 0.5 + 0.35 * (n2[m_ember] - 0.5) + 0.20 * (n3[m_ember] - 0.5)
    emissive[m_ember, 0] = np.clip(0.38 + 0.62 * heat[m_ember], 0.0, 1.0)
    emissive[m_ember, 1] = np.clip(0.10 + 0.54 * (heat[m_ember] ** 1.3), 0.0, 1.0)
    emissive[m_ember, 2] = np.clip(0.02 + 0.16 * (heat[m_ember] ** 2.0), 0.0, 1.0)

    # Tangent-space normal map from height field
    gx = np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)
    gy = np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)
    strength = 2.4
    nx = -gx * strength
    ny = gy * strength
    nz = np.ones_like(height)
    inv_l = 1.0 / np.sqrt(nx * nx + ny * ny + nz * nz)
    normal_rgb = np.stack(
        [
            np.clip((nx * inv_l * 0.5 + 0.5) * 255.0, 0, 255),
            np.clip((ny * inv_l * 0.5 + 0.5) * 255.0, 0, 255),
            np.clip((nz * inv_l * 0.5 + 0.5) * 255.0, 0, 255),
        ],
        axis=-1,
    ).astype(np.uint8)

    def save_webp(arr_u8: np.ndarray, filename: str, quality: int = 86) -> None:
        img = Image.fromarray(arr_u8)
        img.save(OUT_DIR / filename, format="WEBP", quality=quality, method=6)

    save_webp(np.clip(albedo * 255.0, 0, 255).astype(np.uint8), "ramp_wall_torch_albedo.webp", quality=86)
    save_webp(normal_rgb, "ramp_wall_torch_normal.webp", quality=88)
    rough_u8 = np.clip(rough * 255.0, 0, 255).astype(np.uint8)
    save_webp(np.stack([rough_u8, rough_u8, rough_u8], axis=-1), "ramp_wall_torch_roughness.webp", quality=84)
    save_webp(np.clip(emissive * 255.0, 0, 255).astype(np.uint8), "ramp_wall_torch_emissive.webp", quality=86)


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    build_wall_torch_glb()
    build_wall_torch_flame_glb()
    build_pbr_textures()

    files = [
        "ramp_wall_torch.glb",
        "ramp_wall_torch_flame.glb",
        "ramp_wall_torch_albedo.webp",
        "ramp_wall_torch_normal.webp",
        "ramp_wall_torch_roughness.webp",
        "ramp_wall_torch_emissive.webp",
    ]
    total = 0
    for fn in files:
        p = OUT_DIR / fn
        data = p.read_bytes()
        total += len(data)
        sha = hashlib.sha256(data).hexdigest()
        print(f"{fn:34s} {len(data):8d} B  sha256={sha}")
    print(f"TOTAL: {total} B")


if __name__ == "__main__":
    main()
