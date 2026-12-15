"""
Build Dig Camp sandstone pebbles, spall & cobbles scatter (camp_desert_pebbles sub-element of
camp.dunes-and-sand-ground) via pure Python + NumPy + Pillow.

Generates:
  public/assets/camp/camp_desert_pebbles.glb
  public/assets/camp/camp_desert_pebbles_albedo.png
  public/assets/camp/camp_desert_pebbles_normal.png
  public/assets/camp/camp_desert_pebbles_orm.png

Scatters faceted sandstone pebbles & cobbles around the camp ground and canyon mouth toe, matching
the world-space distribution in src/world/camp/geometry.ts.
"""

import math
import os
import sys
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(__file__))
from glb_writer import MeshBuilder, make_transform, normal_from_height, save_png_rgb

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT_DIR = os.path.join(REPO_ROOT, "public", "assets", "camp")

GLB_PATH = os.path.join(OUT_DIR, "camp_desert_pebbles.glb")
ALBEDO_PATH = os.path.join(OUT_DIR, "camp_desert_pebbles_albedo.png")
NORMAL_PATH = os.path.join(OUT_DIR, "camp_desert_pebbles_normal.png")
ORM_PATH = os.path.join(OUT_DIR, "camp_desert_pebbles_orm.png")


def add_faceted_pebble(mb, cx, cy, cz, rx, ry, rz, yaw, pitch, roll, uv_rect):
    """Build a crisp 8-triangle faceted sandstone pebble/cobble octahedron."""
    M = make_transform(cx, cy, cz, pitch, yaw, roll)
    local_v = np.array([
        [0.0, ry, 0.0],
        [rx, 0.0, 0.0],
        [0.0, 0.0, rz],
        [-rx, 0.0, 0.0],
        [0.0, 0.0, -rz],
        [0.0, -ry * 0.65, 0.0],
    ], dtype=np.float64)
    world_v = (local_v @ M[:3, :3].T) + M[:3, 3]
    u0, v0, u1, v1 = uv_rect
    um, vm = (u0 + u1) * 0.5, (v0 + v1) * 0.5
    uvs = [
        (um, v0),
        (u1, vm),
        (um, v1),
        (u0, vm),
        (um, v0),
        (um, vm),
    ]
    faces = [
        (0, 2, 1), (0, 3, 2), (0, 4, 3), (0, 1, 4),
        (5, 1, 2), (5, 2, 3), (5, 3, 4), (5, 4, 1),
    ]
    for a, b, c in faces:
        mb.add_tri(world_v[a], world_v[b], world_v[c], uvs[a], uvs[b], uvs[c])


def build_geometry():
    mb = MeshBuilder(use_vertex_colors=False)
    rng = np.random.default_rng(192208)
    sand_y = -1.20

    # Four distinct sandstone tonal quadrants in the albedo atlas
    quads = [
        (0.04, 0.04, 0.46, 0.46),  # warm terracotta
        (0.54, 0.04, 0.96, 0.46),  # ochre buff
        (0.04, 0.54, 0.46, 0.96),  # ironstone red-brown
        (0.54, 0.54, 0.96, 0.96),  # pale wind-scoured tan
    ]

    # 1. Camp clearing pebble clusters (around crates, tent edge, table foot, path)
    camp_clusters = [
        (21.4, 53.2, 2.6, 26),
        (19.2, 50.8, 2.4, 22),
        (23.8, 51.2, 2.2, 20),
        (16.6, 54.4, 2.5, 20),
        (20.6, 55.4, 2.8, 24),
    ]
    for clx, clz, clr, count in camp_clusters:
        for _ in range(count):
            ang = rng.uniform(0.0, math.tau)
            dist = (rng.uniform(0.0, 1.0) ** 0.72) * clr
            px = clx + math.cos(ang) * dist
            pz = clz + math.sin(ang) * dist
            is_slab = rng.uniform(0.0, 1.0) > 0.74
            rx = rng.uniform(0.036, 0.068) if is_slab else rng.uniform(0.016, 0.038)
            ry = rng.uniform(0.014, 0.024) if is_slab else rng.uniform(0.009, 0.016)
            rz = rx * rng.uniform(0.62, 1.35)
            uv_q = quads[int(rng.integers(0, 4))]
            add_faceted_pebble(
                mb, px, sand_y + ry * 0.45, pz, rx, ry, rz,
                rng.uniform(0.0, math.tau), rng.uniform(-0.14, 0.14), rng.uniform(-0.14, 0.14), uv_q,
            )

    # 2. Canyon-mouth talus cobble & spall scatter fanning onto the approach sand
    canyon_patches = [
        (1.3, 34.4, 2.2, 18),
        (9.4, 28.6, 2.2, 16),
        (6.8, 36.2, 3.0, 18),
        (12.2, 41.5, 3.4, 18),
    ]
    for clx, clz, clr, count in canyon_patches:
        for _ in range(count):
            ang = rng.uniform(0.0, math.tau)
            dist = (rng.uniform(0.0, 1.0) ** 0.72) * clr
            px = clx + math.cos(ang) * dist
            pz = clz + math.sin(ang) * dist
            is_cobble = rng.uniform(0.0, 1.0) > 0.55
            rx = rng.uniform(0.09, 0.19) if is_cobble else rng.uniform(0.036, 0.082)
            ry = rng.uniform(0.032, 0.060) if is_cobble else rng.uniform(0.015, 0.028)
            rz = rx * rng.uniform(0.62, 1.30)
            uv_q = quads[int(rng.integers(0, 4))]
            add_faceted_pebble(
                mb, px, sand_y + ry * 0.42, pz, rx, ry, rz,
                rng.uniform(0.0, math.tau), rng.uniform(-0.15, 0.15), rng.uniform(-0.15, 0.15), uv_q,
            )

    return mb.write_glb(GLB_PATH, name="camp_desert_pebbles_mesh")


def build_maps():
    size = 256
    u = np.linspace(0.0, 1.0, size, endpoint=False, dtype=np.float32)
    v = np.linspace(0.0, 1.0, size, endpoint=False, dtype=np.float32)
    uu, vv = np.meshgrid(u, v)

    grain = np.sin(uu * 64.0 * math.pi) * np.sin(vv * 58.0 * math.pi) * 0.045 + np.sin((uu - vv) * 32.0 * math.pi) * 0.03
    albedo = np.zeros((size, size, 3), dtype=np.float32)

    q0 = (uu < 0.5) & (vv < 0.5)
    q1 = (uu >= 0.5) & (vv < 0.5)
    q2 = (uu < 0.5) & (vv >= 0.5)
    q3 = (uu >= 0.5) & (vv >= 0.5)

    albedo[q0] = np.stack([0.64 + grain, 0.36 + grain * 0.7, 0.22 + grain * 0.5], axis=-1)[q0]
    albedo[q1] = np.stack([0.72 + grain, 0.52 + grain * 0.8, 0.32 + grain * 0.6], axis=-1)[q1]
    albedo[q2] = np.stack([0.48 + grain, 0.26 + grain * 0.6, 0.18 + grain * 0.4], axis=-1)[q2]
    albedo[q3] = np.stack([0.78 + grain, 0.62 + grain * 0.8, 0.42 + grain * 0.6], axis=-1)[q3]
    albedo = np.clip(albedo, 0.08, 0.92)

    height = np.clip(0.55 + grain * 3.8, 0.0, 1.0)
    ao = np.full((size, size), 0.88, dtype=np.float32)
    rough = np.full((size, size), 0.92, dtype=np.float32)
    metal = np.full((size, size), 0.0, dtype=np.float32)

    save_png_rgb(albedo, ALBEDO_PATH)
    save_png_rgb(normal_from_height(height, 2.4, 2.4), NORMAL_PATH)
    save_png_rgb(np.stack([ao, rough, metal], axis=-1), ORM_PATH)


def main():
    tris = build_geometry()
    build_maps()
    sizes = {os.path.basename(p): os.path.getsize(p) for p in (GLB_PATH, ALBEDO_PATH, NORMAL_PATH, ORM_PATH)}
    print(f"BUILT camp_desert_pebbles: {tris} tris, total={sum(sizes.values()):,} B")
    for k, v in sizes.items():
        print(f"  {k}: {v:,} B")


if __name__ == "__main__":
    main()
