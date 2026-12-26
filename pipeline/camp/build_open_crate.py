"""
Build Dig Camp open straw-lined wooden crate (camp.open-crate-lined-with-straw) via pure Python + NumPy + Pillow.

Generates:
  public/assets/camp/camp_open_crate.glb
  public/assets/camp/camp_open_crate_albedo.png
  public/assets/camp/camp_open_crate_normal.png
  public/assets/camp/camp_open_crate_orm.png

Matches CAMP_OPEN_CRATE in src/world/camp/spec.ts (centre=[22.225, -1.05, 54.381], size=[1.1, 0.3, 0.6], turnYDeg=62.2).
ORDER 495fl: rugged deeply weathered dark-brown 3-slat crate with wider shadow gaps, side hand-hold slots,
contoured golden straw nest, and 220 fine realistic straw wisps keeping the upper cavity clear for the 3 hero tools.
"""

import math
import os
import sys
import numpy as np
from PIL import Image, ImageDraw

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

# 4 distinct plank UV strips (v < 0.50) + straw (v >= 0.50, u < 0.75) + iron/shadow liner (v >= 0.50, u >= 0.75)
UV_PLANKS = [
    (0.01, 0.01, 0.99, 0.12),
    (0.01, 0.13, 0.99, 0.24),
    (0.01, 0.25, 0.99, 0.36),
    (0.01, 0.37, 0.99, 0.48),
]
UV_STRAW = (0.01, 0.51, 0.74, 0.99)
UV_IRON = (0.76, 0.51, 0.99, 0.99)


def build_geometry():
    mb = MeshBuilder(use_vertex_colors=False)
    cx, cy, cz = CENTRE
    w, h, d = SIZE
    wall = 0.032
    T = make_transform(cx, cy, cz, 0.0, TURN_Y_RAD, 0.0)

    # 1. Dark recessed shadow-backing liner inside the 4 slatted walls (creates deep dark plank-gap shadow)
    liner_h = h - 0.044
    for sz in (-1.0, 1.0):
        mb.add_box(w - 0.060, liner_h, 0.007, matrix=T @ make_transform(0.0, -0.012, sz * (d * 0.5 - wall - 0.004)), uv_rect=UV_IRON)
    for sx in (-1.0, 1.0):
        mb.add_box(0.007, liner_h, d - wall * 2.0 - 0.018, matrix=T @ make_transform(sx * (w * 0.5 - wall - 0.004), -0.012, 0.0), uv_rect=UV_IRON)

    # 2. Bottom floor board + 3 bold thick rough-sawn planks per wall with wide 13 mm dark shadow gaps
    mb.add_box(w - 0.02, 0.026, d - 0.02, matrix=T @ make_transform(0.0, -h * 0.5 + 0.013, 0.0), uv_rect=UV_PLANKS[0])
    n_slats = 3
    gap = 0.013
    slat_h = (h - 0.012 - gap * (n_slats - 1)) / n_slats
    offsets = (-0.0022, 0.0034, -0.0014)
    tilt_z = (0.005, -0.004, 0.003)
    for s in range(n_slats):
        sy = -h * 0.5 + 0.006 + slat_h * 0.5 + s * (slat_h + gap)
        uv_p = UV_PLANKS[s % len(UV_PLANKS)]
        out_bias = offsets[s]
        for sz in (-1.0, 1.0):
            mb.add_box(
                w - 0.010,
                slat_h,
                wall + out_bias,
                matrix=T @ make_transform(0.0, sy, sz * (d * 0.5 - (wall + out_bias) * 0.5 + out_bias * 0.4), 0.0, 0.0, tilt_z[s] * sz),
                uv_rect=uv_p,
            )
        # Short end walls: middle slat (s == 1) split around a recessed hand-hold cutout like the reference crate!
        for sx in (-1.0, 1.0):
            px = sx * (w * 0.5 - (wall + out_bias) * 0.5 + out_bias * 0.4)
            end_len = d - wall * 2.0
            uv_end = UV_PLANKS[(s + 1) % len(UV_PLANKS)]
            if s == 1:
                slot_w = 0.14
                slot_h = 0.036
                side_w = (end_len - slot_w) * 0.5
                # Left & right pieces flanking the hand-hold cutout
                for sz_seg in (-1.0, 1.0):
                    mb.add_box(
                        wall + out_bias,
                        slat_h,
                        side_w,
                        matrix=T @ make_transform(px, sy, sz_seg * (slot_w * 0.5 + side_w * 0.5)),
                        uv_rect=uv_end,
                    )
                # Top & bottom strips framing the hand-hold cutout
                strip_h = (slat_h - slot_h) * 0.5
                for sy_seg in (-1.0, 1.0):
                    mb.add_box(
                        wall + out_bias,
                        strip_h,
                        slot_w + 0.004,
                        matrix=T @ make_transform(px, sy + sy_seg * (slot_h * 0.5 + strip_h * 0.5), 0.0),
                        uv_rect=uv_end,
                    )
            else:
                mb.add_box(
                    wall + out_bias,
                    slat_h,
                    end_len,
                    matrix=T @ make_transform(px, sy, 0.0),
                    uv_rect=uv_end,
                )

    # 3. Heavy proud corner vertical wooden posts + double forged iron nail heads on each plank end
    for sx in (-1.0, 1.0):
        for sz in (-1.0, 1.0):
            mb.add_box(
                0.050,
                h + 0.010,
                0.050,
                matrix=T @ make_transform(sx * (w * 0.5 - 0.016), 0.002, sz * (d * 0.5 - 0.016)),
                uv_rect=UV_PLANKS[3],
            )
            for s in range(n_slats):
                sy = -h * 0.5 + 0.006 + slat_h * 0.5 + s * (slat_h + gap)
                for dy_n in (-0.018, 0.018):
                    mb.add_box(
                        0.010,
                        0.010,
                        0.006,
                        matrix=T @ make_transform(sx * (w * 0.5 - 0.022), sy + dy_n, sz * (d * 0.5 + 0.008)),
                        uv_rect=UV_IRON,
                    )

    # 4. Sculpted golden-wheat straw nest cushion inside crate (14x9 = 208 faces, kept for crateLids.ts straw cuts)
    gx, gz = 14, 9
    straw_grid = np.zeros((gz, gx, 3), dtype=np.float64)
    iw = w - wall * 2.0 - 0.016
    id_ = d - wall * 2.0 - 0.016
    for iz in range(gz):
        fz = iz / (gz - 1)
        lz = (fz - 0.5) * id_
        for ix in range(gx):
            fx = ix / (gx - 1)
            lx = (fx - 0.5) * iw
            edge = max(abs(fx * 2.0 - 1.0), abs(fz * 2.0 - 1.0))
            # Lush high straw nest around perimeter & center, gently cradled so raised tools sit right on top
            mound = 0.092 * (0.62 + 0.52 * (edge ** 1.6)) + 0.016 * math.sin(lx * 16.0 + lz * 13.0) + 0.009 * math.cos(lx * 29.0 - lz * 21.0)
            ly = -h * 0.5 + 0.072 + mound
            ly = min(ly, h * 0.5 - 0.018)
            straw_grid[iz, ix] = (lx, ly, lz)
    flat = straw_grid.reshape(-1, 3)
    straw_world = ((flat @ T[:3, :3].T) + T[:3, 3]).reshape(gz, gx, 3)
    mb.add_grid(straw_world, uv_rect=UV_STRAW, double_sided=False)

    # 5. 220 fine, crisp, realistic criss-crossing golden straw wisps tucked around the nest & inner rim
    rng = np.random.default_rng(1922)
    for _ in range(220):
        sx = rng.uniform(-iw * 0.46, iw * 0.46)
        sz = rng.uniform(-id_ * 0.46, id_ * 0.46)
        edge = max(abs(sx) / (iw * 0.5), abs(sz) / (id_ * 0.5))
        sy = -h * 0.5 + 0.145 + 0.068 * (edge ** 1.5) + rng.uniform(-0.012, 0.016)
        sy = min(sy, h * 0.5 - 0.008)
        yaw = rng.uniform(0.0, math.pi)
        pitch = rng.uniform(-0.26, 0.26)
        slen = rng.uniform(0.11, 0.22)
        thick = rng.uniform(0.0032, 0.0048)
        mb.add_box(slen, thick, thick * 1.3, matrix=T @ make_transform(sx, sy, sz, pitch, yaw, 0.0), uv_rect=UV_STRAW)

    return mb.write_glb(GLB_PATH, name="camp_open_crate_mesh")


def build_maps():
    """
    Synthesise crisp 512x512 deeply weathered dark rustic expedition-wood & rich golden-straw PBR maps
    matching the approved SR1 01 Dig Camp reference crate.
    """
    size = 512
    u = np.linspace(0.0, 1.0, size, endpoint=False, dtype=np.float32)
    v = np.linspace(0.0, 1.0, size, endpoint=False, dtype=np.float32)
    uu, vv = np.meshgrid(u, v)
    tau = 2.0 * math.pi

    rng = np.random.default_rng(192206)

    def smooth_n(gx, gy):
        raw = rng.uniform(0.0, 1.0, (gy, gx)).astype(np.float32)
        return np.asarray(
            Image.fromarray((raw * 255).astype(np.uint8)).resize((size, size), Image.BILINEAR),
            dtype=np.float32,
        ) / 255.0

    albedo = np.zeros((size, size, 3), dtype=np.float32)
    height = np.full((size, size), 0.55, dtype=np.float32)
    ao = np.full((size, size), 0.88, dtype=np.float32)
    rough = np.full((size, size), 0.90, dtype=np.float32)
    metal = np.full((size, size), 0.01, dtype=np.float32)

    # 1. Deeply weathered dark drift-brown / rustic aged-umber rough-sawn planks (v < 0.50)
    m_wood = vv < 0.50
    v_norm = np.clip(vv / 0.50, 0.0, 1.0)
    band_idx = np.floor(v_norm * 4.0).astype(np.int32)
    v_local = np.mod(v_norm * 4.0, 1.0)
    seam_dist = np.minimum(v_local, 1.0 - v_local)
    seam = np.where(seam_dist < 0.065, np.maximum(0.0, 1.0 - seam_dist / 0.065) ** 1.4, 0.0)
    bevel = np.where((seam_dist >= 0.065) & (seam_dist < 0.13), 1.0 - (seam_dist - 0.065) / 0.065, 0.0)

    plank_tones = np.array([0.07, -0.09, 0.05, -0.08], dtype=np.float32)
    tone = plank_tones[np.clip(band_idx, 0, 3)]
    phase = band_idx.astype(np.float32) * 1.73
    warp = (smooth_n(6, 16) - 0.5) * 0.28 + 0.07 * np.sin(uu * 3.0 * tau + phase)
    fibers = 0.5 + 0.5 * np.sin((v_local * 15.0 + warp * 9.0 + phase) * tau)
    fine_fibers = 0.5 + 0.5 * np.sin((v_local * 44.0 + warp * 14.0 - phase) * tau)
    grain_n = smooth_n(14, 112)
    dust_n = smooth_n(12, 12)
    split_n = smooth_n(8, 112)
    split = np.clip(1.0 - np.abs(split_n - 0.5) * 16.0, 0.0, 1.0) ** 2.0 * 0.34
    knot1 = np.exp(-(((uu - 0.28) / 0.048) ** 2 + ((v_local - 0.45) / 0.17) ** 2)) * 0.34
    knot2 = np.exp(-(((uu - 0.74) / 0.042) ** 2 + ((v_local - 0.60) / 0.15) ** 2)) * 0.28
    knot = knot1 + knot2

    # Sun-bleached rustic driftwood-umber (reference-matched dusty grey-brown desert timber, crisp plank cracks)
    wood_val = 0.72 + tone + (fibers - 0.5) * 0.34 + (fine_fibers - 0.5) * 0.18 + (grain_n - 0.5) * 0.22
    shade = np.clip(wood_val * (1.0 - seam * 0.78 - split * 0.48 - knot * 0.52) + bevel * 0.15, 0.08, 1.08)
    dust = np.clip((dust_n - 0.42) * 0.95 + seam * 0.18, 0.0, 0.32)
    albedo[m_wood] = np.stack([
        np.clip((128.0 * shade + dust * 54.0) / 255.0, 0.06, 0.74),
        np.clip((111.0 * shade + dust * 48.0) / 255.0, 0.05, 0.66),
        np.clip((90.0 * shade + dust * 40.0) / 255.0, 0.04, 0.57),
    ], axis=-1)[m_wood]
    height[m_wood] = np.clip(
        0.56 + (fibers - 0.5) * 0.28 + (fine_fibers - 0.5) * 0.14 + (grain_n - 0.5) * 0.14 - seam * 0.56 - split * 0.30 - knot * 0.22,
        0.03,
        0.97,
    )[m_wood]
    ao[m_wood] = np.clip(0.90 - seam * 0.58 - split * 0.28 - knot * 0.30, 0.24, 1.0)[m_wood]
    rough[m_wood] = np.clip(0.89 + seam * 0.09 + dust * 0.11 - fibers * 0.05, 0.78, 0.99)[m_wood]

    # 2. Fine crisscrossed dry desert hay/straw wisps over deep shadowed cavity bed (v >= 0.50, u < 0.75)
    sw, sh = int(size * 0.75), size - int(size * 0.50)
    straw_col_img = Image.new("RGB", (sw, sh), (48, 36, 20))
    straw_h_img = Image.new("L", (sw, sh), 42)
    straw_ao_img = Image.new("L", (sw, sh), 64)
    dc = ImageDraw.Draw(straw_col_img)
    dh = ImageDraw.Draw(straw_h_img)
    da = ImageDraw.Draw(straw_ao_img)
    # Layer 4 depth passes of crisp crisscrossed straw stalks from dark shaded base to sun-caught wisps
    for layer, (count, width_px, base_rgb, h_val, ao_val) in enumerate([
        (900, 2, (82, 63, 34), 96, 118),
        (1100, 2, (118, 92, 50), 152, 165),
        (1200, 1, (158, 127, 72), 205, 208),
        (750, 1, (196, 162, 98), 242, 238),
    ]):
        for _ in range(count):
            cx = float(rng.uniform(-16, sw + 16))
            cy = float(rng.uniform(-16, sh + 16))
            ang = float(rng.uniform(0.0, math.pi))
            length = float(rng.uniform(14.0, 44.0))
            dx = math.cos(ang) * length * 0.5
            dy = math.sin(ang) * length * 0.5
            tint = float(rng.uniform(0.84, 1.16))
            rgb = tuple(int(np.clip(c * tint, 18, 238)) for c in base_rgb)
            pts = [(cx - dx, cy - dy), (cx + dx, cy + dy)]
            dc.line(pts, fill=rgb, width=width_px)
            dh.line(pts, fill=int(np.clip(h_val * rng.uniform(0.88, 1.08), 20, 252)), width=width_px)
            da.line(pts, fill=int(np.clip(ao_val * rng.uniform(0.88, 1.08), 30, 248)), width=width_px)

    straw_rgb = np.asarray(straw_col_img, dtype=np.float32) / 255.0
    straw_h = np.asarray(straw_h_img, dtype=np.float32) / 255.0
    straw_ao = np.asarray(straw_ao_img, dtype=np.float32) / 255.0
    # Darken perimeter near the 4 inner crate walls so the straw nest sits deep inside the wooden box
    su = np.linspace(0.0, 1.0, sw, dtype=np.float32)[None, :]
    sv = np.linspace(0.0, 1.0, sh, dtype=np.float32)[:, None]
    edge_d = np.minimum(np.minimum(su, 1.0 - su), np.minimum(sv, 1.0 - sv))
    cavity = np.clip(edge_d / 0.14, 0.0, 1.0) ** 0.75 * 0.42 + 0.58
    straw_rgb = np.clip(straw_rgb * cavity[..., None], 0.04, 0.88)
    straw_ao = np.clip(straw_ao * cavity, 0.20, 0.96)

    y0 = size - sh
    albedo[y0:size, 0:sw] = straw_rgb
    height[y0:size, 0:sw] = straw_h
    rough[y0:size, 0:sw] = 0.96
    ao[y0:size, 0:sw] = straw_ao

    # 3. Dark interior shadow liner & forged iron nail heads (v >= 0.50, u >= 0.75)
    m_iron = (vv >= 0.50) & (uu >= 0.75)
    albedo[m_iron] = np.array([0.08, 0.06, 0.04], dtype=np.float32)
    height[m_iron] = 0.42
    rough[m_iron] = 0.78
    ao[m_iron] = 0.52
    metal[m_iron] = 0.30

    save_png_rgb(albedo, ALBEDO_PATH)
    save_png_rgb(normal_from_height(height, 4.6, 4.6), NORMAL_PATH)
    save_png_rgb(np.clip(np.stack([ao, rough, metal], axis=-1), 0.0, 1.0), ORM_PATH)


def main():
    tris = build_geometry()
    build_maps()
    sizes = {os.path.basename(p): os.path.getsize(p) for p in (GLB_PATH, ALBEDO_PATH, NORMAL_PATH, ORM_PATH)}
    print(f"BUILT camp_open_crate: {tris} tris, total={sum(sizes.values()):,} B")
    for k, v in sizes.items():
        print(f"  {k}: {v:,} B")


if __name__ == "__main__":
    main()
