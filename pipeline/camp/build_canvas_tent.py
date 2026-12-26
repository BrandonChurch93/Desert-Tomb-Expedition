"""
Build Dig Camp weathered canvas ridge tent (camp.canvas-ridge-tent) via pure Python + NumPy + Pillow.

Generates:
  public/assets/camp/camp_canvas_tent.glb
  public/assets/camp/camp_canvas_tent_albedo.png
  public/assets/camp/camp_canvas_tent_normal.png
  public/assets/camp/camp_canvas_tent_orm.png

Matches CAMP_TENT in src/world/camp/spec.ts (centre=[17.497, 0.0, 52.397], size=[3.5, 2.4, 3.0], turnYDeg=10).
ORDER 495fl: sculpted draped canvas folds, diagonal guy-rope tension wrinkles, hanging side-wall pleats,
gathered tied-back front entrance flaps with wrapped tie-bands, and high-contrast dusty weathered linen PBR maps.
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

GLB_PATH = os.path.join(OUT_DIR, "camp_canvas_tent.glb")
ALBEDO_PATH = os.path.join(OUT_DIR, "camp_canvas_tent_albedo.png")
NORMAL_PATH = os.path.join(OUT_DIR, "camp_canvas_tent_normal.png")
ORM_PATH = os.path.join(OUT_DIR, "camp_canvas_tent_orm.png")

CENTRE = (17.497, 0.0, 52.397)
SIZE = (3.5, 2.4, 3.0)
TURN_Y_RAD = math.radians(10.0)


def cloth_pleat(phase: float) -> float:
    """Asymmetric pinched cloth-fold profile: sharper fold crests and soft rounded valleys."""
    return math.sin(phase) + 0.36 * math.sin(2.0 * phase - 0.55) + 0.14 * math.cos(3.0 * phase + 0.4)


def build_geometry():
    mb = MeshBuilder(use_vertex_colors=False)
    cx, cy, cz = CENTRE
    w, h, d = SIZE
    half_w, half_h, half_d = w * 0.5, h * 0.5, d * 0.5
    eave_y = -half_h + 0.72
    ridge_y = half_h - 0.05
    T = make_transform(cx, cy, cz, 0.0, TURN_Y_RAD, 0.0)

    def xform_pts(pts):
        arr = np.asarray(pts, dtype=np.float64)
        orig_shape = arr.shape
        flat = arr.reshape(-1, 3)
        out = (flat @ T[:3, :3].T) + T[:3, 3]
        return out.reshape(orig_shape)

    # UV atlas regions (kept compatible with existing tent UV layout):
    # Roof outer canvas (v: 0.01..0.33): sun-bleached woven canvas with draped folds, seams & ridge wear
    # Side/gable/flap outer canvas (v: 0.34..0.68): woven canvas with deep drapery & sand-stained lower hem
    # Inner liner (v: 0.70..0.83): shadowed warm ochre interior canvas
    # Wood poles & stakes (u: 0.01..0.52, v: 0.85..0.99): seasoned cedar
    # Hemp ropes & tie-bands (u: 0.55..0.99, v: 0.85..0.99): twisted hemp / weathered canvas cord
    UV_ROOF = (0.01, 0.01, 0.99, 0.33)
    UV_WALL = (0.01, 0.34, 0.99, 0.68)
    UV_INNER = (0.01, 0.70, 0.99, 0.83)
    UV_WOOD = (0.01, 0.85, 0.52, 0.99)
    UV_ROPE = (0.55, 0.85, 0.99, 0.99)

    # 1. Two pitched roof slopes with deep catenary sag, eave scallops, and radiating diagonal tension wrinkles
    seg_z = 24
    seg_s = 14
    for side in (-1.0, 1.0):
        outer = np.zeros((seg_z + 1, seg_s + 1, 3), dtype=np.float64)
        inner = np.zeros((seg_z + 1, seg_s + 1, 3), dtype=np.float64)
        for iz in range(seg_z + 1):
            fz = iz / seg_z
            z = -half_d + fz * d
            # Natural ridge dip between front & back king poles
            ridge_sag = -0.075 * math.sin(fz * math.pi)
            # Noticeable eave scallop sag between the 3 guy-line anchor points (fz = 0, 0.5, 1.0)
            eave_sag = -0.058 * (abs(math.sin(fz * 2.0 * math.pi)) ** 1.15)
            for is_ in range(seg_s + 1):
                fs = is_ / seg_s  # 0=ridge, 1=eave
                x = side * (0.02 + fs * (half_w - 0.02))
                y = (ridge_y + ridge_sag) * (1.0 - fs) + (eave_y + eave_sag * fs) * fs

                # Deep organic catenary cloth sag between ridge and eave
                sag = -0.135 * (math.sin(fs * math.pi) ** 0.92) * (0.55 + 0.45 * math.sin(fz * math.pi))

                # Broad organic sunlit canvas billows & pinched tension creases radiating from ridge ends & eave anchors
                # (avoid uniform parallel stripes; mix low-frequency asymmetric drapes with localized anchor fans)
                env_mid = math.sin(fs * math.pi) ** 0.80
                broad_drape = cloth_pleat(fz * math.pi * 2.4 + fs * 2.1 + 0.35 * math.sin(fz * 4.5)) * env_mid
                cross_billow = cloth_pleat(fz * math.pi * 3.7 - fs * 2.8 + 1.15) * (fs ** 0.55) * (1.0 - fs * 0.20)
                soft_rumple = math.sin(fz * math.pi * 6.5 + fs * 3.4 + 0.8 * math.cos(fz * 3.0)) * env_mid
                # Localized tension ripples fanning upward from the 3 eave grommet points (fz = 0, 0.5, 1.0)
                eave_pull = 0.0
                for z_anchor in (0.0, 0.5, 1.0):
                    dz = fz - z_anchor
                    dist = math.hypot(dz * 2.0, (1.0 - fs) * 1.05)
                    ang = math.atan2(dz * 2.0, max(0.05, 1.0 - fs))
                    eave_pull += 0.030 * math.sin(ang * 3.8 + z_anchor * 1.7) * math.exp(-dist * 2.2) * (fs ** 1.05)

                # Displace along the roof surface normal so broad folds catch raking sunset light cleanly
                disp = 0.058 * broad_drape + 0.032 * cross_billow + 0.012 * soft_rumple + eave_pull
                x += side * disp * 0.48
                y += sag + disp * 0.88

                outer[iz, is_] = (x, y, z)
                inner[iz, is_] = (x - side * 0.018, y - 0.022, z)
        if side < 0:
            outer = outer[:, ::-1, :]
            inner = inner[:, ::-1, :]
        outer_uv = np.transpose(outer, (1, 0, 2))
        inner_uv = np.transpose(inner[:, ::-1, :], (1, 0, 2))
        mb.add_grid(xform_pts(outer_uv), uv_rect=UV_ROOF, double_sided=False)
        mb.add_grid(xform_pts(inner_uv), uv_rect=UV_INNER, double_sided=False)

    # 2. Two vertical side walls with deep hanging draped pleats & softly rumpled flared sand hem
    seg_w = 10
    for side in (-1.0, 1.0):
        outer = np.zeros((seg_z + 1, seg_w + 1, 3), dtype=np.float64)
        inner = np.zeros((seg_z + 1, seg_w + 1, 3), dtype=np.float64)
        for iz in range(seg_z + 1):
            fz = iz / seg_z
            z = -half_d + fz * d
            eave_sag = -0.058 * (abs(math.sin(fz * 2.0 * math.pi)) ** 1.15)
            for iw in range(seg_w + 1):
                fw = iw / seg_w  # 0=eave, 1=floor
                y = (eave_y + eave_sag) * (1.0 - fw) + (-half_h) * fw
                # Deep hanging vertical pleats + secondary diagonal wind-wrinkles
                pleat_env = 0.28 + 0.72 * math.sin(fw * math.pi * 0.85)
                drape = (
                    0.054 * cloth_pleat(fz * math.pi * 5.5 + fw * 0.65 + 0.3) * pleat_env
                    + 0.026 * cloth_pleat(fz * math.pi * 11.0 - fw * 1.9 + 0.8) * (0.25 + 0.75 * fw)
                    + 0.014 * math.sin(fz * math.pi * 17.0 + fw * 3.1) * fw
                )
                # Outward skirt flare at the sand hem, kept compact so layout bounds stay clean
                flare = 0.062 * (fw ** 1.45) + drape
                x = side * (half_w + flare)
                outer[iz, iw] = (x, y, z)
                inner[iz, iw] = (x - side * 0.018, y, z)
        if side < 0:
            outer = outer[:, ::-1, :]
            inner = inner[:, ::-1, :]
        outer_uv = np.transpose(outer, (1, 0, 2))
        inner_uv = np.transpose(inner[:, ::-1, :], (1, 0, 2))
        mb.add_grid(xform_pts(outer_uv), uv_rect=UV_WALL, double_sided=False)
        mb.add_grid(xform_pts(inner_uv), uv_rect=UV_INNER, double_sided=False)

    # 3. Closed back gable wall (-Z) with draped hanging canvas folds
    gb_x, gb_y = 12, 8
    back = np.zeros((gb_y + 1, gb_x + 1, 3), dtype=np.float64)
    for iy in range(gb_y + 1):
        fy = 1.0 - (iy / gb_y)  # 1=top, 0=bottom
        for ix in range(gb_x + 1):
            fx = (ix / gb_x) * 2.0 - 1.0  # -1..1
            x = fx * half_w
            top_y = ridge_y * (1.0 - abs(fx)) + eave_y * abs(fx)
            y = -half_h + fy * (top_y - (-half_h))
            fold = (
                0.048 * cloth_pleat(fx * math.pi * 3.2 + fy * 0.9) * math.sin(fy * math.pi)
                + 0.020 * cloth_pleat(fx * math.pi * 7.5 - fy * 1.6) * (1.0 - fy * 0.45)
            )
            z = -half_d - 0.055 * math.sin(fy * math.pi) * (1.0 - abs(fx) * 0.40) - fold
            back[iy, ix] = (x, y, z)
    mb.add_grid(xform_pts(back), uv_rect=UV_WALL, double_sided=True)

    # 4. Lush gathered / tied-back front entrance flaps (+Z) with deep radiating pleats & wrapped tie-cord
    fl_y, fl_x = 16, 10
    tie_fy = 0.36  # height fraction where the flap is cinched/tied back
    for side in (-1.0, 1.0):
        flap = np.zeros((fl_y + 1, fl_x + 1, 3), dtype=np.float64)
        tie_ring_pts = []
        for iy in range(fl_y + 1):
            fy = 1.0 - (iy / fl_y)  # row 0 = top (ridge/eave), row fl_y = bottom (sand hem)
            # Hourglass gathered silhouette: cinched widest open around tie_fy, flaring back toward peak & ground
            cinch = math.exp(-((fy - tie_fy) / 0.24) ** 2)
            # Inner opening edge pulled strongly outward at the tie-back waist
            open_frac = 0.24 + 0.56 * cinch + 0.16 * (1.0 - fy) * (1.0 - cinch)
            open_frac = min(0.84, open_frac * (1.0 - 0.72 * (fy ** 1.6)))
            for ix in range(fl_x + 1):
                fx = ix / fl_x  # 0=outer tent corner, 1=inner gathered edge
                # Non-linear gathering compresses cloth folds toward the inner tied edge
                fx_gath = fx ** (1.0 - 0.30 * cinch)
                x_edge = side * (half_w * (1.0 - (1.0 - open_frac) * fx_gath))
                top_y = ridge_y * (1.0 - abs(x_edge) / half_w) + eave_y * (abs(x_edge) / half_w)
                y = -half_h + fy * (top_y - (-half_h))

                # 5 deep radiating 3D pleats fanning from the tie-back waist up to the peak and down to the sand skirt
                pleat_phase = fx * math.pi * 5.2 + (fy - tie_fy) * 2.2
                pleat_amp = (0.048 + 0.036 * (1.0 - 0.45 * cinch)) * (0.22 + 0.78 * fx) * math.sin(fy * math.pi * 0.92 + 0.12)
                pleat_z = pleat_amp * cloth_pleat(pleat_phase)
                # Forward billowing curl of the gathered curtain + hem flare
                curl_z = half_d + 0.19 * fx * (0.35 + 0.65 * cinch + 0.30 * (1.0 - fy)) + pleat_z
                flap[iy, ix] = (x_edge, y, curl_z)
                if iy == int(round((1.0 - tie_fy) * fl_y)) and ix >= int(fl_x * 0.45):
                    tie_ring_pts.append((x_edge, y, curl_z))
        if side < 0:
            flap = flap[:, ::-1, :]
        mb.add_grid(xform_pts(flap), uv_rect=UV_WALL, double_sided=True)

        # Physical wrapped canvas tie-band cinching the gathered flap at tie_fy
        if len(tie_ring_pts) >= 2:
            p_inner = np.array(tie_ring_pts[-1], dtype=np.float64)
            p_outer = np.array(tie_ring_pts[0], dtype=np.float64)
            p_mid = 0.5 * (p_inner + p_outer)
            p_front = p_mid + np.array([0.0, 0.0, 0.065])
            p_back = p_mid + np.array([0.0, 0.0, -0.045])
            loop = [p_outer, p_front, p_inner, p_back, p_outer]
            for k in range(len(loop) - 1):
                mb.add_tube(xform_pts(loop[k]), xform_pts(loop[k + 1]), 0.015, segs=6, uv_rect=UV_ROPE)

    # 5. Wooden ridge pole, front/back king poles, 6 eave corner poles
    mb.add_cylinder(0.034, 0.034, d + 0.34, segs=8, matrix=T @ make_transform(0.0, ridge_y + 0.015, 0.0, math.pi * 0.5, 0.0, 0.0), uv_rect=UV_WOOD)
    for z_end in (-half_d - 0.06, half_d + 0.06):
        mb.add_cylinder(0.036, 0.042, h + 0.12, segs=8, matrix=T @ make_transform(0.0, 0.04, z_end), uv_rect=UV_WOOD)
    for side in (-1.0, 1.0):
        for zp in (-half_d + 0.04, 0.0, half_d - 0.04):
            mb.add_cylinder(0.022, 0.025, eave_y - (-half_h) + 0.08, segs=6,
                            matrix=T @ make_transform(side * (half_w - 0.025), (-half_h + eave_y) * 0.5, zp), uv_rect=UV_WOOD)

    # 6. Taut hemp guy-lines anchored directly at the exact eave corners & mid-eave with grommet rings + stakes
    for side in (-1.0, 1.0):
        for zp in (-half_d + 0.03, 0.0, half_d - 0.03):
            p_eave_local = [side * half_w, eave_y, zp]
            p_eave = xform_pts(p_eave_local)
            mb.add_box(0.045, 0.045, 0.045, matrix=T @ make_transform(side * half_w, eave_y, zp), uv_rect=UV_ROPE)
            stake_z = zp * 1.06
            p_stake = xform_pts([side * (half_w + 0.72), -half_h + 0.08, stake_z])
            mb.add_tube(p_eave, p_stake, 0.0085, segs=6, uv_rect=UV_ROPE)
            mb.add_cylinder(0.015, 0.010, 0.26, segs=6,
                            matrix=T @ make_transform(side * (half_w + 0.74), -half_h + 0.06, stake_z, 0.0, 0.0, -side * 0.34),
                            uv_rect=UV_WOOD)

    return mb.write_glb(GLB_PATH, name="camp_canvas_tent_mesh")


def build_maps():
    size = 512
    u = np.linspace(0.0, 1.0, size, endpoint=False, dtype=np.float32)
    v = np.linspace(0.0, 1.0, size, endpoint=False, dtype=np.float32)
    uu, vv = np.meshgrid(u, v)
    tau = 2.0 * math.pi

    albedo = np.zeros((size, size, 3), dtype=np.float32)
    height = np.full((size, size), 0.5, dtype=np.float32)
    rough = np.full((size, size), 0.94, dtype=np.float32)
    ao = np.full((size, size), 0.92, dtype=np.float32)
    metal = np.full((size, size), 0.0, dtype=np.float32)

    rng = np.random.default_rng(192203)

    def smooth_n(grid_n):
        raw = rng.uniform(0.0, 1.0, (grid_n, grid_n)).astype(np.float32)
        return np.asarray(
            Image.fromarray((raw * 255).astype(np.uint8)).resize((size, size), Image.BILINEAR),
            dtype=np.float32,
        ) / 255.0

    patch = 0.55 * smooth_n(8) + 0.45 * smooth_n(16)
    dirt = 0.50 * smooth_n(16) + 0.50 * smooth_n(32)
    streak = smooth_n(28)
    rumple_n = smooth_n(12)

    # Fine expedition cotton-duck canvas grain (NO coarse burlap/waffle grid)
    fine_grain = smooth_n(128)
    weave_u = np.sin(uu * 240.0 * tau) * 0.5 + 0.5
    weave_v = np.sin(vv * 240.0 * tau) * 0.5 + 0.5
    weave = (weave_u + weave_v) * 0.5
    weave_var = (fine_grain - 0.5) * 0.032 + (weave - 0.5) * 0.012

    # Organic broad draped cloth folds & diagonal tension creases radiating from ridge & tie-points
    warp_u = (rumple_n - 0.5) * 0.72 + (patch - 0.5) * 0.44
    ph_a = (uu * 2.1 + vv * 1.65 + warp_u) * tau
    ph_b = (uu * 3.4 - vv * 2.35 + (dirt - 0.5) * 0.62) * tau
    ph_c = (uu * 5.8 + vv * 3.4 + (patch - 0.5) * 0.88) * tau

    drape_a = np.sin(ph_a) + 0.38 * np.sin(2.0 * ph_a - 0.5)
    drape_b = np.sin(ph_b) + 0.32 * np.sin(2.0 * ph_b + 0.4)
    wind_crease = np.sin(ph_c)

    fold_crease = (
        np.clip(-drape_a / 1.38, 0.0, 1.0) ** 1.75 * 0.42
        + np.clip(-drape_b / 1.32, 0.0, 1.0) ** 1.85 * 0.26
        + np.clip(-wind_crease, 0.0, 1.0) ** 2.0 * 0.12
    )
    fold_ridge = (
        np.clip(drape_a / 1.38, 0.0, 1.0) ** 1.15 * 0.36
        + np.clip(drape_b / 1.32, 0.0, 1.0) ** 1.2 * 0.22
        + np.clip(wind_crease, 0.0, 1.0) * 0.10
    )

    # Felled stitched canvas panel seams (4 panels along tent length)
    panel_pos = np.mod(uu * 4.0, 1.0)
    seam_off = panel_pos - 0.5
    seam_shadow = np.exp(-((seam_off + 0.016) / 0.015) ** 2) * 0.38
    seam_hl = np.exp(-((seam_off - 0.014) / 0.016) ** 2) * 0.20
    stitch = (
        np.exp(-((seam_off - 0.022) / 0.006) ** 2) * 0.24 * (0.5 + 0.5 * np.sin(vv * 84.0 * tau))
        + np.exp(-((seam_off + 0.004) / 0.006) ** 2) * 0.20 * (0.5 + 0.5 * np.sin(vv * 84.0 * tau))
    )
    panel_idx = np.floor(uu * 4.0).astype(np.int32) % 4
    panel_tint = np.where(panel_idx % 2 == 0, 0.016, -0.016)

    # 1. Outer ROOF canvas (v < 0.34): natural dusty warm cream-linen (less yellow, deeper fold contrast)
    m_roof = vv < 0.34
    v_roof = np.clip(vv / 0.34, 0.0, 1.0)  # 0=ridge, 1=eave
    eave_dust = np.clip((v_roof - 0.54) / 0.46, 0.0, 1.0) ** 1.30 * (0.62 + 0.38 * patch)
    ridge_wear = np.clip((0.18 - v_roof) / 0.18, 0.0, 1.0) * 0.36
    grime = np.clip((patch - 0.34) * 1.95, 0.0, 1.0) ** 1.35 * 0.52
    stain_r = (
        (dirt - 0.42) * 0.42
        + grime
        + (streak - 0.46) * 0.26
        + eave_dust * 0.78
        + ridge_wear * 0.34
        + seam_shadow
        + stitch * 0.65
        + fold_crease * 0.78
    )
    bleach_r = fold_ridge * 0.12 - fold_crease * 0.11 + seam_hl * 0.06 + panel_tint + weave_var + (patch - 0.5) * 0.06
    # Reference-matched sun-bleached dusty oatmeal-linen cotton canvas (smooth fine grain, deep fold shadow)
    r_r = np.clip(0.85 * (1.0 - stain_r * 0.34) + bleach_r + eave_dust * 0.02, 0.24, 0.94)
    r_g = np.clip(0.83 * (1.0 - stain_r * 0.36) + bleach_r * 0.98 + eave_dust * 0.01, 0.21, 0.92)
    r_b = np.clip(0.79 * (1.0 - stain_r * 0.38) + bleach_r * 0.96 - eave_dust * 0.02, 0.18, 0.88)
    albedo[m_roof] = np.stack([r_r, r_g, r_b], axis=-1)[m_roof]
    height[m_roof] = np.clip(
        0.50 + fold_ridge * 0.40 - fold_crease * 0.44 + (fine_grain - 0.5) * 0.045 + (weave - 0.5) * 0.022 + seam_hl * 0.14 - seam_shadow * 0.16 - stitch * 0.08 + (dirt - 0.5) * 0.08,
        0.02,
        0.98,
    )[m_roof]
    ao[m_roof] = np.clip(0.93 - seam_shadow * 0.32 - eave_dust * 0.20 - fold_crease * 0.46, 0.32, 1.0)[m_roof]
    rough[m_roof] = np.clip(0.91 + eave_dust * 0.05 + (fine_grain - 0.5) * 0.04, 0.88, 0.99)[m_roof]

    # 2. Outer WALL, GABLE & GATHERED FLAP canvas (0.34 <= v < 0.69)
    m_wall = (vv >= 0.34) & (vv < 0.69)
    v_wall = np.clip((vv - 0.34) / 0.35, 0.0, 1.0)
    # Natural hanging gravity folds on walls & gathered entrance flaps (no harsh stripe frequency)
    v_pleat = np.sin((uu * 7.5 + (patch - 0.5) * 0.65) * tau) + 0.36 * np.sin((uu * 14.5 + (dirt - 0.5) * 0.75) * tau)
    wall_crease = np.clip(-v_pleat / 1.36, 0.0, 1.0) ** 1.65 * 0.46 + fold_crease * 0.52
    wall_ridge = np.clip(v_pleat / 1.36, 0.0, 1.0) ** 1.15 * 0.36 + fold_ridge * 0.48

    hem_wave = 0.10 * np.sin(uu * tau * 3.0 + 0.8) + 0.06 * np.cos(uu * tau * 7.0 - 0.3) + 0.09 * (patch - 0.5)
    sand_stain = np.clip((v_wall - 0.40 + hem_wave) / 0.60, 0.0, 1.0) ** 1.25
    deep_hem = np.clip((v_wall - 0.76 + hem_wave * 0.6) / 0.24, 0.0, 1.0)
    stain_w = (
        (dirt - 0.42) * 0.36
        + grime * 0.90
        + (streak - 0.46) * 0.22
        + sand_stain * 0.72
        + seam_shadow * 0.85
        + stitch * 0.45
        + wall_crease * 0.80
    )
    bleach_w = wall_ridge * 0.13 - wall_crease * 0.11 + seam_hl * 0.05 + panel_tint + weave_var + (patch - 0.5) * 0.05
    w_r = np.clip(0.85 * (1.0 - stain_w * 0.34) + bleach_w + sand_stain * 0.02 - deep_hem * 0.06, 0.22, 0.94)
    w_g = np.clip(0.83 * (1.0 - stain_w * 0.36) + bleach_w * 0.98 + sand_stain * 0.01 - deep_hem * 0.06, 0.20, 0.91)
    w_b = np.clip(0.79 * (1.0 - stain_w * 0.38) + bleach_w * 0.96 - sand_stain * 0.03 - deep_hem * 0.05, 0.17, 0.87)
    albedo[m_wall] = np.stack([w_r, w_g, w_b], axis=-1)[m_wall]
    height[m_wall] = np.clip(
        0.50 + wall_ridge * 0.40 - wall_crease * 0.44 + (fine_grain - 0.5) * 0.045 + (weave - 0.5) * 0.022 + seam_hl * 0.14 - seam_shadow * 0.16 - stitch * 0.08 + (dirt - 0.5) * 0.08,
        0.02,
        0.98,
    )[m_wall]
    ao[m_wall] = np.clip(0.91 - seam_shadow * 0.32 - sand_stain * 0.28 - deep_hem * 0.16 - wall_crease * 0.48, 0.28, 1.0)[m_wall]
    rough[m_wall] = np.clip(0.92 + sand_stain * 0.06 + (fine_grain - 0.5) * 0.04, 0.88, 0.99)[m_wall]

    # 3. Inner liner region (0.69 <= v < 0.84): deep dark shaded tent cavity (high contrast behind sunlit flap)
    m_inner = (vv >= 0.69) & (vv < 0.84)
    albedo[m_inner] = np.stack([
        np.clip(0.18 + weave_var * 0.4 + (patch - 0.5) * 0.03, 0.07, 0.28),
        np.clip(0.13 + weave_var * 0.3 + (patch - 0.5) * 0.02, 0.05, 0.22),
        np.clip(0.09 + weave_var * 0.25 + (patch - 0.5) * 0.02, 0.03, 0.16),
    ], axis=-1)[m_inner]
    height[m_inner] = np.clip(0.45 + (fine_grain - 0.5) * 0.06, 0.0, 1.0)[m_inner]
    rough[m_inner] = 0.97
    ao[m_inner] = 0.34

    # 4. Wood poles & stakes (v >= 0.84, u < 0.54): weathered sun-bleached expedition driftwood
    grain = np.sin(uu * 95.0 * math.pi + np.sin(vv * 18.0 * math.pi) * 1.8) * 0.06
    m_wood = (vv >= 0.84) & (uu < 0.54)
    albedo[m_wood] = np.stack([
        np.clip(0.60 + grain, 0.34, 0.78),
        np.clip(0.51 + grain * 0.85, 0.28, 0.68),
        np.clip(0.41 + grain * 0.70, 0.21, 0.56),
    ], axis=-1)[m_wood]
    height[m_wood] = np.clip(0.5 + grain * 4.0, 0.0, 1.0)[m_wood]
    rough[m_wood] = 0.86
    ao[m_wood] = 0.82

    # 5. Hemp ropes & gathered flap tie-bands (v >= 0.84, u >= 0.54)
    twist = np.sin((uu * 75.0 + vv * 75.0) * math.pi) * 0.08
    m_rope = (vv >= 0.84) & (uu >= 0.54)
    albedo[m_rope] = np.stack([
        np.clip(0.58 + twist, 0.32, 0.76),
        np.clip(0.47 + twist * 0.85, 0.24, 0.64),
        np.clip(0.30 + twist * 0.65, 0.14, 0.44),
    ], axis=-1)[m_rope]
    height[m_rope] = np.clip(0.5 + twist * 3.5, 0.0, 1.0)[m_rope]
    rough[m_rope] = 0.95
    ao[m_rope] = 0.82

    save_png_rgb(albedo, ALBEDO_PATH)
    # Crisp 512x512 normal map with strong drape-fold relief
    save_png_rgb(normal_from_height(height, 6.8, 6.8), NORMAL_PATH)
    orm_512 = np.stack([ao, rough, metal], axis=-1)
    save_png_rgb(orm_512, ORM_PATH)


def main():
    tris = build_geometry()
    build_maps()
    sizes = {os.path.basename(p): os.path.getsize(p) for p in (GLB_PATH, ALBEDO_PATH, NORMAL_PATH, ORM_PATH)}
    print(f"BUILT camp_canvas_tent: {tris} tris, total={sum(sizes.values()):,} B")
    for k, v in sizes.items():
        print(f"  {k}: {v:,} B")


if __name__ == "__main__":
    main()
