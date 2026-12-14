"""
Build Dig Camp open straw-lined wooden crate (camp.open-crate-lined-with-straw) via pure Python + NumPy + Pillow.

Generates:
  public/assets/camp/camp_open_crate.glb
  public/assets/camp/camp_open_crate_albedo.png
  public/assets/camp/camp_open_crate_normal.png
  public/assets/camp/camp_open_crate_orm.png

Matches CAMP_OPEN_CRATE in src/world/camp/spec.ts (centre=[22.225, -1.05, 54.381], size=[1.1, 0.3, 0.6], turnYDeg=62.2).
Keeps the upper interior cavity clear for the 3 interactive hero tools (torch, prybar, sun disc).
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

GLB_PATH = os.path.join(OUT_DIR, "camp_open_crate.glb")
ALBEDO_PATH = os.path.join(OUT_DIR, "camp_open_crate_albedo.png")
NORMAL_PATH = os.path.join(OUT_DIR, "camp_open_crate_normal.png")
ORM_PATH = os.path.join(OUT_DIR, "camp_open_crate_orm.png")

CENTRE = (22.225, -1.05, 54.381)
SIZE = (1.1, 0.3, 0.6)
TURN_Y_RAD = math.radians(62.2)

UV_WOOD = (0.02, 0.02, 0.98, 0.48)
UV_STRAW = (0.02, 0.52, 0.72, 0.98)
UV_IRON = (0.76, 0.52, 0.98, 0.98)


def build_geometry():
    mb = MeshBuilder(use_vertex_colors=False)
    cx, cy, cz = CENTRE
    w, h, d = SIZE
    wall = 0.036
    T = make_transform(cx, cy, cz, 0.0, TURN_Y_RAD, 0.0)

    # 1. Bottom floor board + 4 slatted wooden side walls (3 horizontal planks per wall)
    mb.add_box(w - 0.02, 0.028, d - 0.02, matrix=T @ make_transform(0.0, -h * 0.5 + 0.014, 0.0), uv_rect=UV_WOOD)
    slat_h = (h - 0.032) / 3.0
    for s in range(3):
        sy = -h * 0.5 + 0.024 + slat_h * (s + 0.5)
        for sz in (-1.0, 1.0):
            mb.add_box(w, slat_h - 0.005, wall, matrix=T @ make_transform(0.0, sy, sz * (d * 0.5 - wall * 0.5)), uv_rect=UV_WOOD)
        for sx in (-1.0, 1.0):
            mb.add_box(wall, slat_h - 0.005, d - wall * 2.0, matrix=T @ make_transform(sx * (w * 0.5 - wall * 0.5), sy, 0.0), uv_rect=UV_WOOD)

    # 2. Corner vertical battens + forged iron corner brackets
    for sx in (-1.0, 1.0):
        for sz in (-1.0, 1.0):
            mb.add_box(0.044, h + 0.006, 0.044, matrix=T @ make_transform(sx * (w * 0.5 - 0.018), 0.0, sz * (d * 0.5 - 0.018)), uv_rect=UV_WOOD)
            mb.add_box(0.056, 0.024, 0.056, matrix=T @ make_transform(sx * (w * 0.5 - 0.014), h * 0.5 - 0.010, sz * (d * 0.5 - 0.014)), uv_rect=UV_IRON)

    # 3. Sculpted golden-straw bedding cushion inside bottom of crate (higher lush nest around perimeter,
    #    gently cradled center below the interactive tools so torch/prybar/disc sit visibly on straw)
    gx, gz = 14, 9
    straw_grid = np.zeros((gz, gx, 3), dtype=np.float64)
    iw = w - wall * 2.0 - 0.02
    id_ = d - wall * 2.0 - 0.02
    for iz in range(gz):
        fz = iz / (gz - 1)
        lz = (fz - 0.5) * id_
        for ix in range(gx):
            fx = ix / (gx - 1)
            lx = (fx - 0.5) * iw
            edge = max(abs(fx * 2.0 - 1.0), abs(fz * 2.0 - 1.0))
            mound = 0.072 * (0.55 + 0.65 * (edge * edge)) + 0.018 * math.sin(lx * 14.0 + lz * 11.0)
            ly = -h * 0.5 + 0.055 + mound
            straw_grid[iz, ix] = (lx, ly, lz)
    flat = straw_grid.reshape(-1, 3)
    straw_world = ((flat @ T[:3, :3].T) + T[:3, 3]).reshape(gz, gx, 3)
    mb.add_grid(straw_world, uv_rect=UV_STRAW, double_sided=False)

    # 4. Individual criss-crossing loose straw stalks tucked around the inner rim & bedding
    rng = np.random.default_rng(1922)
    for i in range(68):
        sx = rng.uniform(-iw * 0.45, iw * 0.45)
        sz = rng.uniform(-id_ * 0.45, id_ * 0.45)
        edge = max(abs(sx) / (iw * 0.5), abs(sz) / (id_ * 0.5))
        sy = -h * 0.5 + 0.115 + 0.055 * (edge * edge) + rng.uniform(-0.010, 0.018)
        yaw = rng.uniform(0.0, math.pi)
        pitch = rng.uniform(-0.22, 0.22)
        slen = rng.uniform(0.16, 0.30)
        mb.add_box(slen, 0.010, 0.014, matrix=T @ make_transform(sx, sy, sz, pitch, yaw, 0.0), uv_rect=UV_STRAW)

    return mb.write_glb(GLB_PATH, name="camp_open_crate_mesh")


def build_maps():
    size = 384
    u = np.linspace(0.0, 1.0, size, endpoint=False, dtype=np.float32)
    v = np.linspace(0.0, 1.0, size, endpoint=False, dtype=np.float32)
    uu, vv = np.meshgrid(u, v)

    albedo = np.zeros((size, size, 3), dtype=np.float32)
    height = np.full((size, size), 0.55, dtype=np.float32)
    ao = np.full((size, size), 0.90, dtype=np.float32)
    rough = np.full((size, size), 0.88, dtype=np.float32)
    metal = np.full((size, size), 0.02, dtype=np.float32)

    # Sun-baked warm pine crate slats (v < 0.50)
    grain = np.sin(vv * 105.0 * math.pi + np.sin(uu * 14.0 * math.pi) * 1.3) * 0.055
    m_wood = vv < 0.50
    albedo[m_wood] = np.stack([
        np.clip(0.58 + grain, 0.24, 0.78),
        np.clip(0.43 + grain * 0.75, 0.16, 0.60),
        np.clip(0.24 + grain * 0.50, 0.08, 0.38),
    ], axis=-1)[m_wood]
    height[m_wood] = np.clip(0.56 + grain * 3.0, 0.0, 1.0)[m_wood]

    # Golden dry wheat straw (v >= 0.50, u < 0.74)
    stalks = (
        np.sin((uu * 42.0 + vv * 28.0) * math.pi) * 0.07
        + np.sin((uu * 24.0 - vv * 52.0) * math.pi) * 0.06
    )
    m_straw = (vv >= 0.50) & (uu < 0.74)
    albedo[m_straw] = np.stack([
        np.clip(0.80 + stalks, 0.48, 0.95),
        np.clip(0.67 + stalks * 0.85, 0.38, 0.84),
        np.clip(0.32 + stalks * 0.55, 0.16, 0.50),
    ], axis=-1)[m_straw]
    height[m_straw] = np.clip(0.55 + stalks * 3.6, 0.0, 1.0)[m_straw]
    rough[m_straw] = 0.94
    ao[m_straw] = np.clip(0.84 + stalks * 1.2, 0.50, 1.0)[m_straw]

    # Forged dark iron corner brackets (v >= 0.50, u >= 0.74)
    m_iron = (vv >= 0.50) & (uu >= 0.74)
    albedo[m_iron] = np.array([0.16, 0.14, 0.12], dtype=np.float32)
    height[m_iron] = 0.65
    rough[m_iron] = 0.52
    metal[m_iron] = 0.82

    save_png_rgb(albedo, ALBEDO_PATH)
    h_256 = np.asarray(Image.fromarray((height * 255).astype(np.uint8)).resize((256, 256), Image.BILINEAR), dtype=np.float32) / 255.0
    save_png_rgb(normal_from_height(h_256, 2.4, 2.4), NORMAL_PATH)
    orm_256 = Image.fromarray((np.clip(np.stack([ao, rough, metal], axis=-1), 0, 1) * 255).astype(np.uint8), mode="RGB").resize((256, 256), Image.BILINEAR)
    orm_256.save(ORM_PATH, optimize=True)


def main():
    tris = build_geometry()
    build_maps()
    sizes = {os.path.basename(p): os.path.getsize(p) for p in (GLB_PATH, ALBEDO_PATH, NORMAL_PATH, ORM_PATH)}
    print(f"BUILT camp_open_crate: {tris} tris, total={sum(sizes.values()):,} B")
    for k, v in sizes.items():
        print(f"  {k}: {v:,} B")


if __name__ == "__main__":
    main()
