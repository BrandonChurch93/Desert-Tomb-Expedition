#!/usr/bin/env python3
"""
Deterministic pure-Python GLB builder for Hall of Pillars sandstone block walls
and ceiling stone (`public/assets/pillars_treasury/hall_walls.glb`).

Zero bpy imports. Outputs a single glTF 2.0 binary (.glb) containing two named meshes:
  - `hall_walls_relief`: Left, right (with Treasury doorway opening, unseen exterior +x=5.60
    face omitted), far (with Bridge doorway opening), and near entry walls, plus 4 carved
    hieroglyphic pilasters and subtle 3D bevelled sandstone ashlar block relief courses
    on the interior faces.
  - `hall_ceiling_stone`: 4 ceiling slabs framing the 1.5x1.5 m roof hole, 4 transverse
    beams with bevelled lower soffit trim, and 2 longitudinal architrave beams.

World-space triplanar UVs match `src/world/pillars/geometry.ts` so `materials.sandstoneWallRelief`
and `materials.ceilingStone` (and later the shared Hall atlas) map seamlessly.
"""

from __future__ import annotations

import hashlib
import json
import math
import os
import struct
from pathlib import Path
from typing import List, Tuple

Vec3 = Tuple[float, float, float]
Vec2 = Tuple[float, float]


def det_hash(a: int, b: int, c: int) -> float:
    """Deterministic pseudo-random float in [0, 1)."""
    n = (a * 374761393 + b * 668265263 + c * 2147483647) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    n = n ^ (n >> 16)
    return (n & 0xFFFFFF) / float(0x1000000)


class MeshBuilder:
    def __init__(self, name: str) -> None:
        self.name = name
        self.positions: List[float] = []
        self.normals: List[float] = []
        self.uvs: List[float] = []
        self.indices: List[int] = []

    def add_quad(
        self,
        p0: Vec3,
        p1: Vec3,
        p2: Vec3,
        p3: Vec3,
        normal: Vec3,
        uv0: Vec2,
        uv1: Vec2,
        uv2: Vec2,
        uv3: Vec2,
    ) -> None:
        base = len(self.positions) // 3
        for p, uv in ((p0, uv0), (p1, uv1), (p2, uv2), (p3, uv3)):
            self.positions.extend(p)
            self.normals.extend(normal)
            self.uvs.extend(uv)
        self.indices.extend((base, base + 1, base + 2, base, base + 2, base + 3))

    def add_box(
        self,
        cx: float,
        cy: float,
        cz: float,
        sx: float,
        sy: float,
        sz: float,
        uv_mode: str = "wall",
        skip_faces: Tuple[str, ...] = (),
    ) -> None:
        hx, hy, hz = sx * 0.5, sy * 0.5, sz * 0.5
        x0, x1 = cx - hx, cx + hx
        y0, y1 = cy - hy, cy + hy
        z0, z1 = cz - hz, cz + hz

        def wall_uv(p: Vec3, n: Vec3) -> Vec2:
            wx, wy, wz = p
            nx, ny, nz = abs(n[0]), abs(n[1]), abs(n[2])
            if uv_mode == "wall":
                v = (wy + 3.5) / 9.0
                if nx >= ny and nx >= nz:
                    return ((wz + 53.0) / 25.0, v)
                if nz >= ny:
                    return ((wx + 5.0) / 25.0, v)
                return ((wx + 5.0) / 25.0, (wz + 53.0) / 9.0)
            # ceiling mode: uniform world scale ~0.125 repeats/m
            if ny >= nx and ny >= nz:
                return ((wx + 5.0) * 0.12, (wz + 53.0) * 0.12)
            if nx >= nz:
                return ((wz + 53.0) * 0.12, (wy + 3.5) * 0.12)
            return ((wx + 5.0) * 0.12, (wy + 3.5) * 0.12)

        faces = [
            ("+x", (1.0, 0.0, 0.0), (x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1)),
            ("-x", (-1.0, 0.0, 0.0), (x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0)),
            ("+y", (0.0, 1.0, 0.0), (x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0)),
            ("-y", (0.0, -1.0, 0.0), (x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)),
            ("+z", (0.0, 0.0, 1.0), (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)),
            ("-z", (0.0, 0.0, -1.0), (x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0)),
        ]
        for fname, n, p0, p1, p2, p3 in faces:
            if fname in skip_faces:
                continue
            self.add_quad(
                p0,
                p1,
                p2,
                p3,
                n,
                wall_uv(p0, n),
                wall_uv(p1, n),
                wall_uv(p2, n),
                wall_uv(p3, n),
            )

    def add_bevelled_block_on_x_wall(
        self,
        x_face: float,
        inward_dir: float,
        y0: float,
        y1: float,
        z0: float,
        z1: float,
        depth: float,
        bevel: float,
    ) -> None:
        """Adds a subtle 3D bevelled sandstone ashlar block protruding inward from an X wall."""
        xb = x_face
        xf = x_face + inward_dir * depth
        yb0, yb1 = y0 + bevel, y1 - bevel
        zb0, zb1 = z0 + bevel, z1 - bevel
        if yb1 <= yb0 or zb1 <= zb0:
            return

        def wuv(p: Vec3) -> Vec2:
            return ((p[2] + 53.0) / 25.0, (p[1] + 3.5) / 9.0)

        # Front face (facing inward along +x or -x)
        n_front = (inward_dir, 0.0, 0.0)
        if inward_dir > 0:
            f0, f1, f2, f3 = (xf, yb0, zb1), (xf, yb0, zb0), (xf, yb1, zb0), (xf, yb1, zb1)
            b0, b1, b2, b3 = (xb, y0, z1), (xb, y0, z0), (xb, y1, z0), (xb, y1, z1)
        else:
            f0, f1, f2, f3 = (xf, yb0, zb0), (xf, yb0, zb1), (xf, yb1, zb1), (xf, yb1, zb0)
            b0, b1, b2, b3 = (xb, y0, z0), (xb, y0, z1), (xb, y1, z1), (xb, y1, z0)

        self.add_quad(f0, f1, f2, f3, n_front, wuv(f0), wuv(f1), wuv(f2), wuv(f3))

        # 4 chamfered bevel strips around the ashlar block (catch grazing torch & trough light)
        inv = 1.0 / math.sqrt(depth * depth + bevel * bevel)
        nx_b = inward_dir * bevel * inv
        nyz_b = depth * inv
        # Bottom bevel (b0 -> b1 -> f1 -> f0)
        n_bot = (nx_b, -nyz_b, 0.0)
        self.add_quad(b0, b1, f1, f0, n_bot, wuv(b0), wuv(b1), wuv(f1), wuv(f0))
        # Top bevel (f3 -> f2 -> b2 -> b3)
        n_top = (nx_b, nyz_b, 0.0)
        self.add_quad(f3, f2, b2, b3, n_top, wuv(f3), wuv(f2), wuv(b2), wuv(b3))
        # Side bevel 1 (b1 -> b2 -> f2 -> f1)
        n_s1 = (nx_b, 0.0, -nyz_b if inward_dir > 0 else nyz_b)
        self.add_quad(b1, b2, f2, f1, n_s1, wuv(b1), wuv(b2), wuv(f2), wuv(f1))
        # Side bevel 2 (f0 -> f3 -> b3 -> b0)
        n_s2 = (nx_b, 0.0, nyz_b if inward_dir > 0 else -nyz_b)
        self.add_quad(f0, f3, b3, b0, n_s2, wuv(f0), wuv(f3), wuv(b3), wuv(b0))


def build_hall_walls_mesh() -> MeshBuilder:
    m = MeshBuilder("hall_walls_relief")

    # 1. Left wall (solid): centre [-5.25, 1.0, -40.5], size [0.5, 9.0, 25.0]
    # Interior face at x = -5.00
    m.add_box(-5.25, 1.0, -40.5, 0.5, 9.0, 25.0, uv_mode="wall")

    # 2. Right wall split around Treasury doorway (z in [-40.35, -39.15], y in [-3.5, -1.5])
    # Omit unseen exterior +x face at x = 5.60 so it never z-fights Treasury's interior west wall (Trial 215).
    m.add_box(5.3, 1.0, -33.575, 0.6, 9.0, 11.15, uv_mode="wall", skip_faces=("+x",))
    m.add_box(5.3, 2.0, -39.75, 0.6, 7.0, 1.2, uv_mode="wall", skip_faces=("+x",))
    m.add_box(5.3, 1.0, -46.675, 0.6, 9.0, 12.65, uv_mode="wall", skip_faces=("+x",))

    # 3. Far wall split around Bridge doorway (opening x in [-1.4, 1.4], y in [-3.5, 1.4])
    m.add_box(-3.2, 1.0, -53.5, 3.6, 9.0, 1.0, uv_mode="wall")
    m.add_box(0.0, 3.45, -53.5, 2.8, 4.1, 1.0, uv_mode="wall")
    m.add_box(3.2, 1.0, -53.5, 3.6, 9.0, 1.0, uv_mode="wall")

    # 4. Near entry wall framing 4.5 x 4.2 m ramp opening at z = -28.0 (inside z in [-28.25, -28.0])
    m.add_box(-3.625, 1.0, -28.125, 2.75, 9.0, 0.25, uv_mode="wall")
    m.add_box(0.0, 3.1, -28.125, 4.5, 4.8, 0.25, uv_mode="wall")
    m.add_box(3.625, 1.0, -28.125, 2.75, 9.0, 0.25, uv_mode="wall")

    # 5. Four recessed carved hieroglyphic relief pilasters along left and right walls
    # Plus subtle outer stepped stone frame rails around each pilaster
    for sx in (-1.0, 1.0):
        for pz in (-34.25, -45.25):
            m.add_box(sx * 4.94, -0.3, pz, 0.14, 4.6, 3.2, uv_mode="wall")
            # Top and bottom carved cornice moulding strips on each pilaster (18 mm proud)
            m.add_box(sx * 4.87, 1.94, pz, 0.036, 0.12, 3.24, uv_mode="wall")
            m.add_box(sx * 4.87, -2.54, pz, 0.036, 0.12, 3.24, uv_mode="wall")

    # 6. Real 3D bevelled sandstone ashlar block relief courses along visible interior side walls
    # (y in [-3.40, 4.60], keeping clear of pilasters and Treasury doorway opening)
    course_h = 0.625
    block_l = 1.25
    n_courses = 12  # -3.40 .. +4.10
    pilaster_z_ranges = ((-35.90, -32.60), (-46.90, -43.60))

    for side_idx, (x_face, inward) in enumerate(((-5.0, 1.0), (5.0, -1.0))):
        for r in range(n_courses):
            y0 = -3.40 + r * course_h
            y1 = y0 + course_h - 0.018
            z_off = (r % 2) * (block_l * 0.5)
            z = -52.80 + z_off
            c = 0
            while z < -28.40:
                zb0 = max(-52.80, z)
                zb1 = min(-28.40, z + block_l - 0.018)
                z += block_l
                c += 1
                if zb1 - zb0 < 0.35:
                    continue
                # Skip Treasury doorway on right wall (z in [-40.75, -38.75], y < -0.60)
                if side_idx == 1 and zb1 > -40.75 and zb0 < -38.75 and y0 < -0.60:
                    continue
                # Skip recessed pilaster zones (y in [-2.65, 2.05])
                if y1 > -2.65 and y0 < 2.05:
                    if any(zb1 > p0 and zb0 < p1 for p0, p1 in pilaster_z_ranges):
                        continue
                # Deterministic subtle relief depth 7..16 mm (proud enough for grazing light, zero walk intrusion)
                h = det_hash(side_idx + 1, r + 7, c + 13)
                # Only place proud blocks on ~45% of ashlar cells to stay compact (~85 KB GLB) & varied
                if h < 0.55:
                    continue
                depth = 0.008 + (h - 0.55) / 0.45 * 0.010
                m.add_bevelled_block_on_x_wall(x_face, inward, y0, y1, zb0, zb1, depth, 0.018)

    return m


def build_hall_ceiling_mesh() -> MeshBuilder:
    m = MeshBuilder("hall_ceiling_stone")
    ceil_y = 5.5 + 0.15  # 5.65 (underside at +5.5)
    # 4 ceiling slabs framing the 1.5 x 1.5 m roof hole at z = -40.0
    m.add_box(0.0, ceil_y, -28.0 - 11.25 * 0.5, 10.0, 0.3, 11.25, uv_mode="ceiling")
    m.add_box(0.0, ceil_y, -53.0 + 12.25 * 0.5, 10.0, 0.3, 12.25, uv_mode="ceiling")
    m.add_box(-5.0 + 4.25 * 0.5, ceil_y, -40.0, 4.25, 0.3, 1.5, uv_mode="ceiling")
    m.add_box(5.0 - 4.25 * 0.5, ceil_y, -40.0, 4.25, 0.3, 1.5, uv_mode="ceiling")

    # 4 carved transverse ceiling beams spanning across each column pair
    for bz in (-31.5, -37.0, -42.5, -48.0):
        m.add_box(0.0, 5.5 - 0.275, bz, 9.96, 0.55, 0.92, uv_mode="ceiling")
        m.add_box(0.0, 5.5 - 0.58, bz, 9.60, 0.12, 0.64, uv_mode="ceiling")

    # 2 longitudinal architrave beams along both column rows (x = +-3.9)
    for sx in (-3.9, 3.9):
        m.add_box(sx, 5.5 - 0.25, -40.5, 1.15, 0.5, 24.9, uv_mode="ceiling")

    return m


def pack_glb(meshes: List[MeshBuilder], out_path: Path) -> None:
    bin_chunks = bytearray()
    buffer_views = []
    accessors = []
    gltf_meshes = []
    nodes = []

    def append_bytes(raw: bytes, target: int) -> int:
        # 4-byte align
        while len(bin_chunks) % 4 != 0:
            bin_chunks.append(0)
        offset = len(bin_chunks)
        bin_chunks.extend(raw)
        bv_idx = len(buffer_views)
        buffer_views.append(
            {
                "buffer": 0,
                "byteOffset": offset,
                "byteLength": len(raw),
                "target": target,
            }
        )
        return bv_idx

    for m in meshes:
        vcount = len(m.positions) // 3
        icount = len(m.indices)

        # Positions (VEC3 float32)
        pos_bytes = struct.pack(f"<{len(m.positions)}f", *m.positions)
        xs = m.positions[0::3]
        ys = m.positions[1::3]
        zs = m.positions[2::3]
        pos_bv = append_bytes(pos_bytes, 34962)
        pos_acc = len(accessors)
        accessors.append(
            {
                "bufferView": pos_bv,
                "componentType": 5126,
                "count": vcount,
                "type": "VEC3",
                "min": [min(xs), min(ys), min(zs)],
                "max": [max(xs), max(ys), max(zs)],
            }
        )

        # Normals (VEC3 float32)
        nor_bytes = struct.pack(f"<{len(m.normals)}f", *m.normals)
        nor_bv = append_bytes(nor_bytes, 34962)
        nor_acc = len(accessors)
        accessors.append(
            {
                "bufferView": nor_bv,
                "componentType": 5126,
                "count": vcount,
                "type": "VEC3",
            }
        )

        # UVs (VEC2 float32)
        uv_bytes = struct.pack(f"<{len(m.uvs)}f", *m.uvs)
        uv_bv = append_bytes(uv_bytes, 34962)
        uv_acc = len(accessors)
        accessors.append(
            {
                "bufferView": uv_bv,
                "componentType": 5126,
                "count": vcount,
                "type": "VEC2",
            }
        )

        # Indices (SCALAR uint16 if vcount < 65536 else uint32)
        if vcount < 65536:
            idx_bytes = struct.pack(f"<{icount}H", *m.indices)
            idx_comp = 5123
        else:
            idx_bytes = struct.pack(f"<{icount}I", *m.indices)
            idx_comp = 5125
        idx_bv = append_bytes(idx_bytes, 34963)
        idx_acc = len(accessors)
        accessors.append(
            {
                "bufferView": idx_bv,
                "componentType": idx_comp,
                "count": icount,
                "type": "SCALAR",
            }
        )

        mesh_idx = len(gltf_meshes)
        gltf_meshes.append(
            {
                "name": m.name,
                "primitives": [
                    {
                        "attributes": {
                            "POSITION": pos_acc,
                            "NORMAL": nor_acc,
                            "TEXCOORD_0": uv_acc,
                        },
                        "indices": idx_acc,
                        "mode": 4,
                    }
                ],
            }
        )
        nodes.append({"name": m.name, "mesh": mesh_idx})

    while len(bin_chunks) % 4 != 0:
        bin_chunks.append(0)

    gltf = {
        "asset": {"version": "2.0", "generator": "pipeline/pillars/build_hall_walls.py"},
        "scene": 0,
        "scenes": [{"nodes": list(range(len(nodes)))}],
        "nodes": nodes,
        "meshes": gltf_meshes,
        "buffers": [{"byteLength": len(bin_chunks)}],
        "bufferViews": buffer_views,
        "accessors": accessors,
    }

    json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    while len(json_bytes) % 4 != 0:
        json_bytes += b" "

    total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_chunks)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    with out_path.open("wb") as f:
        f.write(struct.pack("<III", 0x46546C67, 2, total_len))
        f.write(struct.pack("<II", len(json_bytes), 0x4E4F534A))
        f.write(json_bytes)
        f.write(struct.pack("<II", len(bin_chunks), 0x004E4942))
        f.write(bin_chunks)

    sha = hashlib.sha256(out_path.read_bytes()).hexdigest()
    tris = sum(len(m.indices) // 3 for m in meshes)
    verts = sum(len(m.positions) // 3 for m in meshes)
    print(f"Wrote {out_path} ({out_path.stat().st_size} B, {verts} verts, {tris} tris, sha256={sha})")


def main() -> None:
    repo_root = Path(__file__).resolve().parents[2]
    out_path = repo_root / "public/assets/pillars_treasury/hall_walls.glb"
    walls = build_hall_walls_mesh()
    ceiling = build_hall_ceiling_mesh()
    pack_glb([walls, ceiling], out_path)


if __name__ == "__main__":
    main()
