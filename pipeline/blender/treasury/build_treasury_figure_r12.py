"""Build Round 10 Treasury Fallen Figure (`r10_cloth`) — independent cloth-only pass on R9.

Preserves R9's exact body pose (`apply_r9_collapsed_pose`), world orientation, crown, beard,
collar, belt, sleeves, installed `dustFallenGold` finish, and room/props untouched.

Cloth-only changes on the lower robe below the waist (actual 3D form, no baked stripes, no busy hem):
1. Doubles vertical ring density through the knee bend and lower skirt (20 rings hip-to-hem).
2. Compresses the robe taut over the flexed knees (z ~ 0.43 m) with an infrapatellar tuck just
   below the knee crest (z ~ 0.35 m) and popliteal hollow behind the knee (z ~ 0.44 m).
3. Progressively damps the ruler-straight 14-fold/26-fold vertical fluting below mid-thigh and
   introduces 4 broad sculptural diagonal folds that turn the corner from the bent knee into
   a quiet, weighted hem without lifting the settled sole.

Usage:
  .tools/blender-4.5.17-linux-x64/blender --background --python \
      pipeline/blender/treasury/build_treasury_figure_r10.py
"""

from __future__ import annotations

import hashlib
import json
import math
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

SCRIPT_DIR = Path(__file__).resolve().parent
REPO_ROOT = SCRIPT_DIR.parents[2]
sys.path.insert(0, str(SCRIPT_DIR))

import build_treasury_figure_r4 as r4  # noqa: E402
import build_treasury_figure_r6 as r6  # noqa: E402
from build_treasury_figure_r8 import (  # noqa: E402
    FLOOR_Y,
    LOADER_FOOT_PIVOT,
    LOADER_ROT_XYZ,
    M_GLTF_FROM_BLENDER,
    WALL_Z,
    bake_intrinsic_loader_and_export,
    solve_world_pose_intrinsic,
    three_euler_xyz_mat4,
)
from build_treasury_figure_r9 import apply_r9_collapsed_pose  # noqa: E402

TRIALS_DIR = REPO_ROOT / "out/work/treasury_figure_r12_collar/trials"
BASE_ROOM_TRIS = 17951
UNIT_MAX_TRIS = 35000
TARGET_ROUGH_TRIS = 13000


def smoothstep(edge0: float, edge1: float, x: float) -> float:
    if edge0 == edge1:
        return 0.0
    t = max(0.0, min(1.0, (x - edge0) / (edge1 - edge0)))
    return t * t * (3.0 - 2.0 * t)


def build_r10_cloth_robe(basemesh: bpy.types.Object, lm: dict[str, tuple[float, float, float]]) -> bpy.types.Object:
    """R9 robe with R10 cloth-only lower skirt: compressed flexed knees, broken lower fluting, broad turning folds."""
    neck_z = lm["neck01_head"][2]
    chest_z = neck_z - 0.14
    waist_z = neck_z - 0.34
    hip_z = neck_z - 0.45
    ankle_z = 0.095

    bm = bmesh.new()
    torso_segs = 96

    # Upper torso (indices 0..8) identical to R4/R9; denser 20-ring lower skirt (indices 9..28)
    # so actual 3D folds turn smoothly around the flexed knees and into the quiet hem.
    z_upper = [
        neck_z - 0.022,  # 0: neck base
        neck_z - 0.060,  # 1: clavicle / shoulder slope
        neck_z - 0.115,  # 2: upper pectorals
        chest_z - 0.025, # 3: lower pectorals
        chest_z - 0.085, # 4: ribcage taper
        waist_z + 0.055, # 5: upper waist
        waist_z + 0.015, # 6: belt top
        waist_z - 0.020, # 7: belt mid
        waist_z - 0.055, # 8: belt bottom
    ]
    z_skirt = [
        hip_z + 0.030,   # 9: upper hip swell
        hip_z - 0.030,   # 10: full hip curve
        0.65,
        0.59,
        0.53,            # upper knee transition
        0.48,            # upper patella
        0.43,            # flexed knee crest
        0.39,            # lower patella
        0.35,            # infrapatellar hollow / corner turn start
        0.31,
        0.27,
        0.23,
        0.19,
        0.155,
        0.125,
        ankle_z + 0.014, # hem upper roll
        ankle_z,         # quiet weighted hem edge
    ]
    z_levels = z_upper + z_skirt
    skirt_count = len(z_skirt)

    cx_hip, _, _, _, ym_hip = r4.slice_torso_profile(basemesh, hip_z, 0.05)
    robe_rings = []
    hem_center_x, hem_center_y = cx_hip, ym_hip

    for zi, zl in enumerate(z_levels):
        cx, hx, yf, yb, ym = r4.slice_torso_profile(basemesh, zl, 0.04)
        is_skirt = zi >= 9
        t_skirt = (zi - 8) / float(skirt_count) if is_skirt else 0.0

        leg_min_x, leg_max_x = -0.14, 0.14
        leg_min_y, leg_max_y = ym_hip - 0.09, ym_hip + 0.09
        if is_skirt:
            cx = cx_hip
            ym = ym_hip
            leg_pts = [
                v.co
                for v in basemesh.data.vertices
                if abs(v.co.z - zl) <= 0.045
                and abs(v.co.x) < (0.175 if zl > 0.48 else 0.22)
                and v.co.y > (-0.105 if zl > 0.48 else -0.16)
            ]
            if leg_pts:
                leg_min_x = min(p.x for p in leg_pts)
                leg_max_x = max(p.x for p in leg_pts)
                leg_min_y = min(p.y for p in leg_pts)
                leg_max_y = max(p.y for p in leg_pts)

        # Gravity drift below knee turns softly downhill (-X) and slightly back (+Y)
        grav_dx = -0.022 * (t_skirt ** 1.35)
        grav_dy = +0.013 * (t_skirt ** 1.25)

        if zi == 0:
            rx, ry = 0.072, 0.066
        elif zi == 1:
            rx, ry = 0.156, 0.098
        elif zi in (2, 3):
            rx = max(hx + 0.022, 0.160 if zi == 2 else 0.150)
            ry = max(0.5 * (yb - yf) + 0.020, 0.116 if zi == 2 else 0.110)
        elif zi in (4, 5):
            t_w = 0.45 if zi == 4 else 0.90
            rx = max(hx + 0.016, 0.146 - 0.022 * t_w)
            ry = max(0.5 * (yb - yf) + 0.014, 0.106 - 0.014 * t_w)
        elif zi in (6, 7, 8):
            rx = max(hx + 0.014, 0.126)
            ry = max(0.5 * (yb - yf) + 0.014, 0.094)
        elif zi == 9:
            rx = max(hx + 0.016, 0.142)
            ry = max(0.5 * (yb - yf) + 0.014, 0.106)
        elif zi == 10:
            rx = max(hx + 0.024, 0.160)
            ry = max(0.5 * (yb - yf) + 0.018, 0.118)
        elif zl >= 0.43:
            t_th = smoothstep(hip_z - 0.03, 0.43, zl)
            rx = 0.162 - 0.005 * t_th
            ry = 0.118 - 0.005 * t_th
        else:
            t_low = smoothstep(0.43, ankle_z, zl)
            rx = 0.157 + 0.052 * (t_low ** 1.15)
            ry = 0.113 + 0.024 * (t_low ** 1.12)

        if zi == 9:
            rx_pos = rx
            rx_neg = rx + 0.004
            ry_front = ry
            ry_back = min(max(ry, (leg_max_y - (ym + grav_dy)) + 0.010), 0.116)
        elif zi >= 10:
            rx_pos = max(rx * (1.0 - 0.02 * t_skirt), (leg_max_x - (cx + grav_dx)) + 0.025)
            rx_neg = max(rx * (1.0 + 0.12 * t_skirt), ((cx + grav_dx) - leg_min_x) + 0.030)
            # Tighter clearance over the flexed knee so cloth visibly compresses over anatomy
            knee_tight = 0.015 if 0.34 <= zl <= 0.49 else 0.023
            ry_front = max(ry, ((ym + grav_dy) - leg_min_y) + knee_tight)
            ry_back = min(max(ry, (leg_max_y - (ym + grav_dy)) + 0.018), 0.152)
        else:
            rx_pos = rx_neg = rx
            ry_front = ry_back = ry

        if zi == len(z_levels) - 1:
            hem_center_x = cx + grav_dx
            hem_center_y = ym + grav_dy

        row = []
        for s in range(torso_segs):
            th = (2.0 * math.pi * s) / torso_segs
            c_th = math.cos(th)
            s_th = math.sin(th)
            front_w = max(0.0, -s_th)
            back_w = max(0.0, s_th)
            side_w = abs(c_th)

            back_pad = 0.012 * back_w if zi in (2, 3) else 0.0
            chest_relief = 0.0
            if zi in (2, 3):
                pec = (math.sin(2.0 * th) ** 2) * front_w
                chest_relief = 0.012 * pec - 0.005 * (front_w ** 4) * (1.0 - side_w)
            elif zi in (4, 5):
                phase = (th + 0.5 * math.pi) * 9.0 + (0.45 if zi == 5 else 0.0)
                chest_relief = 0.009 * math.cos(phase) * (0.45 + 0.55 * front_w)

            fold = 0.0
            knee_compress = 0.0
            hem_wave_z = 0.0

            if is_skirt:
                u = (th + 0.5 * math.pi + math.pi) % (2.0 * math.pi) - math.pi
                waist_ramp = min(1.0, (t_skirt / 0.16) ** 0.85)
                vis_mask = min(1.0, 0.32 + 0.68 * (front_w ** 0.75 + 0.45 * side_w))

                # 1. Ruler-straight upper pleats emerge cleanly from the belt, then progressively
                #    BREAK & DAMP across the flexed knee (0.56 -> 0.30 m) so lower flutes are NOT straight.
                flute_keep = 1.0 - 0.82 * smoothstep(0.58, 0.32, zl)
                diag_upper = 0.34 * (t_skirt ** 1.15)
                g_pleat = 0.50 * math.cos(u * 14.0 + 0.45 * diag_upper) * flute_keep
                apron_env = math.exp(-((u / 0.42) ** 2))
                apron_panel = apron_env * (0.0075 + 0.0055 * math.cos(u * 26.0) * flute_keep) * waist_ramp

                # 2. Flexed-knee compression: pull cloth taut over knee cap (z ~ 0.43 m),
                #    carve infrapatellar tuck right under the knee bend (z ~ 0.35 m), and
                #    carve popliteal crease behind the knee (z ~ 0.44 m).
                knee_cap_env = math.exp(-(((zl - 0.435) / 0.068) ** 2))
                under_knee_env = math.exp(-(((zl - 0.345) / 0.058) ** 2))
                popliteal_env = math.exp(-(((zl - 0.440) / 0.065) ** 2))
                # Damp remaining pleats right over the taut knee cap
                cap_damp = 1.0 - 0.70 * knee_cap_env * (front_w ** 1.2)
                knee_compress = (
                    -0.011 * knee_cap_env * (front_w ** 1.5)
                    - 0.017 * under_knee_env * (front_w ** 1.35)
                    - 0.015 * popliteal_env * (back_w ** 1.4)
                )

            # 3. Three broad sculptural folds separated by two deep rounded shadow valleys
                #    that emerge from the compressed bent knee and sweep organically toward the hem,
                #    so the front reads as 2-3 bold broad folds at 1.65 m player walking height
                #    (zero ruler-straight pipes, zero busy hem).
                below_knee = smoothstep(0.56, 0.34, zl)
                sweep = smoothstep(0.50, ankle_z, zl) ** 1.15

                def gauss(ang: float, center: float, sigma: float) -> float:
                    d = ((ang - center + math.pi) % (2.0 * math.pi)) - math.pi
                    return math.exp(-0.5 * ((d / sigma) ** 2))

                # Three broad curved ridges + two deep rounded valleys across the visible front/3-4
                ridge_a = 0.025 * gauss(u, -0.68 + 0.22 * sweep, 0.20)
                valley_1 = -0.022 * gauss(u, -0.35 + 0.24 * sweep, 0.15)
                ridge_b = 0.028 * gauss(u, -0.02 + 0.26 * sweep, 0.21)
                valley_2 = -0.022 * gauss(u, 0.34 + 0.24 * sweep, 0.15)
                ridge_c = 0.024 * gauss(u, 0.68 + 0.20 * sweep, 0.21)
                # Subtle side-to-back broad wrap so side view also turns cleanly
                side_wrap = 0.011 * math.cos(u * 2.0 + 0.65 * sweep) * (1.0 - 0.65 * front_w)

                # Keep strong fold definition down to the hem without jitter
                hem_keep = 1.0 - 0.14 * smoothstep(0.14, ankle_z, zl)
                # Gentle outward radial lift in lower shin zone so deep valleys stay clear of legs
                shin_pad = 0.012 * smoothstep(0.42, 0.26, zl) * front_w
                broad_fold = (
                    (ridge_a + valley_1 + ridge_b + valley_2 + ridge_c + side_wrap)
                    * below_knee
                    * hem_keep
                    + shin_pad
                )

                # Combine damped upper pleats + three broad folds + flexed-knee compression
                upper_amp = (0.0085 + 0.011 * (t_skirt ** 0.85)) * waist_ramp * vis_mask * cap_damp
                fold = upper_amp * g_pleat + apron_panel * cap_damp + broad_fold + knee_compress

                # Quiet, broad weighted hem edge (follows the 3 broad folds gently, zero busy scallops)
                if zi >= len(z_levels) - 2:
                    downhill_drop = -0.009 * max(0.0, -c_th)
                    hem_wave_z = downhill_drop + 0.12 * (ridge_a + ridge_b + ridge_c + valley_1 + valley_2)

            rx_eff = rx_pos if c_th >= 0.0 else rx_neg
            ry_eff = ry_back if s_th >= 0.0 else ry_front
            x = cx + grav_dx + (rx_eff + fold * 0.82) * c_th
            y = ym + grav_dy + (ry_eff + chest_relief + back_pad + fold) * s_th
            row.append(bm.verts.new((x, y, zl + hem_wave_z)))
        robe_rings.append(row)

    for r in range(len(robe_rings) - 1):
        for s in range(torso_segs):
            sn = (s + 1) % torso_segs
            bm.faces.new((robe_rings[r][s], robe_rings[r][sn], robe_rings[r + 1][sn], robe_rings[r + 1][s]))

    # Clean, separate underside hem cap (zero dark hem dent)
    hem_outer_dup = [bm.verts.new(v.co.copy()) for v in robe_rings[-1]]
    hem_inner = [
        bm.verts.new((
            hem_center_x + (v.co.x - hem_center_x) * 0.86,
            hem_center_y + (v.co.y - hem_center_y) * 0.86,
            v.co.z + 0.004,
        ))
        for v in robe_rings[-1]
    ]
    for s in range(torso_segs):
        sn = (s + 1) % torso_segs
        bm.faces.new((hem_outer_dup[s], hem_outer_dup[sn], hem_inner[sn], hem_inner[s]))

    # Reuse the exact R4/R9 broad collar, triple waist belt, and sleeves by building them on a temporary
    # R4 robe and stripping only its skirt? Even cleaner: copy the collar/belt/sleeve code directly from r4
    # by building the exact same collar, belt, and sleeves into `bm`!
    # 2. Exact installed R4/R5 13-ring stepped semicircular broad pectoral collar (Usekh)
    collar_segs = 56
    cx_c, _, _, _, ym_c = r4.slice_torso_profile(basemesh, neck_z - 0.06, 0.05)
    collar_profile = [
        (neck_z - 0.010, 0.068, 0.066, 0.000, False),
        (neck_z - 0.016, 0.084, 0.075, 0.008, True),
        (neck_z - 0.032, 0.100, 0.084, 0.008, True),
        (neck_z - 0.036, 0.106, 0.088, 0.002, False),
        (neck_z - 0.044, 0.122, 0.096, 0.010, True),
        (neck_z - 0.062, 0.136, 0.104, 0.010, True),
        (neck_z - 0.067, 0.144, 0.108, 0.003, False),
        (neck_z - 0.076, 0.156, 0.114, 0.012, True),
        (neck_z - 0.096, 0.166, 0.119, 0.012, True),
        (neck_z - 0.101, 0.170, 0.120, 0.004, False),
        (neck_z - 0.110, 0.172, 0.121, 0.013, True),
        (neck_z - 0.132, 0.166, 0.118, 0.013, True),
        (neck_z - 0.140, 0.154, 0.111, 0.000, False),
    ]
    c_rings = []
    for idx_c, (cz, rx, ry, relief, is_crest) in enumerate(collar_profile):
        t_c = idx_c / (len(collar_profile) - 1)
        row = []
        for s in range(collar_segs):
            th = (2.0 * math.pi * s) / collar_segs
            front_w = max(0.0, -math.sin(th))
            side_w = abs(math.cos(th))
            grav_tilt = -0.008 * math.cos(th) * t_c
            front_drop = -0.056 * (front_w ** 1.2) * t_c
            shoulder_slope = -0.022 * (side_w ** 2) * t_c
            bead = 0.0028 * math.sin(th * 28.0) if is_crest else 0.0
            scallop = -0.007 * abs(math.sin(th * 14.0)) if idx_c == len(collar_profile) - 2 else 0.0
            x = cx_c + (rx + relief + bead) * math.cos(th)
            y = ym_c + (ry + relief + bead) * math.sin(th)
            row.append(bm.verts.new((x, y, cz + front_drop + shoulder_slope + scallop + grav_tilt)))
        c_rings.append(row)
    for r in range(len(c_rings) - 1):
        for s in range(collar_segs):
            sn = (s + 1) % collar_segs
            bm.faces.new((c_rings[r][s], c_rings[r][sn], c_rings[r + 1][sn], c_rings[r + 1][s]))

    # 3. Triple-band sculpted royal waist belt (identical to R4/R9)
    belt_segs = 56
    cx_b, _, _, _, ym_b = r4.slice_torso_profile(basemesh, waist_z - 0.02, 0.04)
    belt_profile = [
        (waist_z + 0.022, 0.130, 0.098, 0.000),
        (waist_z + 0.012, 0.135, 0.102, 0.013),
        (waist_z + 0.000, 0.132, 0.099, 0.005),
        (waist_z - 0.018, 0.138, 0.104, 0.016),
        (waist_z - 0.036, 0.135, 0.101, 0.005),
        (waist_z - 0.048, 0.141, 0.105, 0.013),
        (waist_z - 0.060, 0.138, 0.102, 0.000),
    ]
    b_rings = []
    for cz, rx, ry, relief in belt_profile:
        row = []
        for s in range(belt_segs):
            th = (2.0 * math.pi * s) / belt_segs
            front_w = max(0.0, -math.sin(th))
            v_dip = -0.014 * (front_w ** 3)
            clasp = 0.009 * (front_w ** 8) if relief > 0.012 else 0.0
            x = cx_b + (rx + relief + clasp) * math.cos(th)
            y = ym_b + (ry + relief + clasp) * math.sin(th)
            row.append(bm.verts.new((x, y, cz + v_dip)))
        b_rings.append(row)
    for r in range(len(b_rings) - 1):
        for s in range(belt_segs):
            sn = (s + 1) % belt_segs
            bm.faces.new((b_rings[r][s], b_rings[r][sn], b_rings[r + 1][sn], b_rings[r + 1][s]))

    # 4. Asymmetric short pleated royal sleeves (identical to R4/R9)
    for side in ("L", "R"):
        ua_h = Vector(lm[f"upperarm01.{side}_head"])
        la_h = Vector(lm[f"lowerarm01.{side}_head"])
        axis = (la_h - ua_h).normalized()
        ref = Vector((0.0, 1.0, 0.0))
        u_vec = axis.cross(ref).normalized()
        v_vec = u_vec.cross(axis).normalized()
        sl_segs = 32
        len_s = 1.08 if side == "R" else 0.96
        sl_profile = [
            (-0.026, 0.036, 0.000),
            (-0.010, 0.046, 0.001),
            (0.008 * len_s, 0.052, 0.002),
            (0.026 * len_s, 0.053, 0.003),
            (0.052 * len_s, 0.051, 0.0045),
            (0.082 * len_s, 0.048, 0.005),
            (0.104 * len_s, 0.045, 0.0035),
            (0.112 * len_s, 0.046, 0.002),
            (0.120 * len_s, 0.045, 0.0015),
        ]
        sl_rings = []
        for dist, rad, pleat_a in sl_profile:
            c = ua_h + axis * dist
            row = []
            for s in range(sl_segs):
                th = (2.0 * math.pi * s) / sl_segs
                skew = dist * 7.5 * (1.0 if side == "L" else -1.0)
                flute = pleat_a * (0.65 * math.sin(th * 5.0 + skew) + 0.35 * math.cos(th * 9.0 - 0.5 * skew))
                outer_drop = 0.006 * (dist / (0.120 * len_s)) * math.cos(th) * (1.0 if side == "L" else -1.0)
                p = c + axis * outer_drop + (u_vec * math.cos(th) + v_vec * math.sin(th)) * (rad + flute)
                row.append(bm.verts.new(p))
            sl_rings.append(row)
        for r in range(len(sl_rings) - 1):
            for s in range(sl_segs):
                sn = (s + 1) % sl_segs
                bm.faces.new((sl_rings[r][s], sl_rings[r][sn], sl_rings[r + 1][sn], sl_rings[r + 1][s]))
        cuff_outer_dup = [bm.verts.new(v.co.copy()) for v in sl_rings[-1]]
        cuff_c = ua_h + axis * (0.118 * len_s)
        cuff_inner = [bm.verts.new(cuff_c + (v.co - cuff_c) * 0.84) for v in sl_rings[-1]]
        for s in range(sl_segs):
            sn = (s + 1) % sl_segs
            bm.faces.new((cuff_outer_dup[s], cuff_outer_dup[sn], cuff_inner[sn], cuff_inner[s]))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("RoyalRobeR10Mesh")
    bm.to_mesh(me)
    bm.free()
    obj = bpy.data.objects.new("RoyalRobeR10", me)
    bpy.context.collection.objects.link(obj)
    for p in me.polygons:
        p.use_smooth = True
    return obj


def build_r10_film(room_bvh: BVHTree) -> dict:
    r4.clear_scene()
    basemesh, rig, lm = r6.build_rigged_r4_base()

    crown = r4.build_hand_forged_sun_crown(basemesh, lm)
    beard = r4.build_royal_false_beard(basemesh, lm)
    robe = build_r10_cloth_robe(basemesh, lm)

    r6.bind_rigid_to_bone(crown, "head")
    r6.bind_rigid_to_bone(beard, "head")
    r6.transfer_body_weights_to_robe(robe, basemesh)
    r4.cull_hidden_under_robe_faces(basemesh, lm)

    for part in (basemesh, crown, beard, robe):
        mod = part.modifiers.new("R10Armature", "ARMATURE")
        mod.object = rig
        mod.use_vertex_groups = True

    # 100% IDENTICAL R9 BODY POSE (cloth-only pass!)
    apply_r9_collapsed_pose(rig)

    for part in (basemesh, crown, beard, robe):
        r4.set_active_only(part)
        bpy.ops.object.modifier_apply(modifier="R10Armature")

    bpy.data.objects.remove(rig, do_unlink=True)

    clay_mat = r4.create_clay_material()
    statue = r4.join_and_finalize([basemesh, crown, beard, robe], clay_mat)
    statue.name = "treasury_fallen_figure_r12_collar"

    # 100% IDENTICAL R9/R10/R11 WORLD ROTATION & X
    target_rot = (-0.34, -0.09, 0.34)
    target_x = 9.82

    m_world_gltf, metrics = solve_world_pose_intrinsic(statue, room_bvh, target_rot, target_x)
    out_path = TRIALS_DIR / "treasury_fallen_figure_r12_collar_film.glb"
    exp = bake_intrinsic_loader_and_export(statue, m_world_gltf, out_path)
    metrics.update(exp)
    metrics["variant"] = "r12_collar_film"
    print(f"[R12-FILM] {json.dumps(metrics)}")
    return metrics


def build_r12_rough(room_bvh: BVHTree) -> dict:
    r4.clear_scene()
    film_src = TRIALS_DIR / "treasury_fallen_figure_r12_collar_film.glb"
    rough_out = TRIALS_DIR / "treasury_fallen_figure_r12_collar_rough_13k.glb"

    bpy.ops.import_scene.gltf(filepath=str(film_src))
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    assert len(meshes) == 1, f"Expected 1 mesh, got {len(meshes)}"
    obj = meshes[0]
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)

    m_loader = three_euler_xyz_mat4(*LOADER_ROT_XYZ, LOADER_FOOT_PIVOT)
    mw = m_loader @ M_GLTF_FROM_BLENDER @ obj.matrix_world
    me = obj.data

    # Weld glTF-split coincident vertices & clear imported custom split normals
    # so DECIMATE collapses smoothly and Blender recomputes clean smooth vertex normals
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.remove_doubles(threshold=0.0001)
    bpy.ops.object.mode_set(mode="OBJECT")
    if hasattr(bpy.ops.mesh, "customdata_custom_splitnormals_clear"):
        bpy.ops.mesh.customdata_custom_splitnormals_clear()

    me.calc_loop_triangles()
    src_tris = len(me.loop_triangles)

    vg = obj.vertex_groups.new(name="r12_protect")
    for v in me.vertices:
        wp = mw @ v.co
        w = 0.05
        # 1. Hard-lock BOTH feet & toes (up to 18 cm above floor)
        if wp.y - FLOOR_Y <= 0.18:
            w = max(w, 1.00)
        # 2. Hard-lock upper-back wall bearing patch (within 5 cm of north wall)
        if wp.z - WALL_Z <= 0.050:
            w = max(w, 1.00)
        # 3. Preserve face, eyes, nose, lips, false beard & crown silhouette
        if wp.y >= -2.42:
            w = max(w, 0.96)
        # 4. Preserve engraved layered collar & rounded shoulder silhouette
        if -2.78 <= wp.y < -2.42 and wp.z >= -42.16:
            w = max(w, 0.90)
        # 5. Moderate protection for front broad-fold skirt
        if -3.38 <= wp.y < -2.78 and wp.z >= -42.06:
            w = max(w, 0.50)
        vg.add([v.index], w, "REPLACE")

    ratio = TARGET_ROUGH_TRIS / max(1, src_tris)
    mod = obj.modifiers.new("R12RoughDecimate", "DECIMATE")
    mod.decimate_type = "COLLAPSE"
    mod.ratio = ratio
    mod.vertex_group = "r12_protect"
    mod.invert_vertex_group = True
    mod.vertex_group_factor = 0.55
    mod.use_collapse_triangulate = True
    bpy.ops.object.modifier_apply(modifier="R12RoughDecimate")

    obj.data.validate(verbose=False)
    for poly in obj.data.polygons:
        poly.use_smooth = True
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")

    me = obj.data
    me.calc_loop_triangles()
    w_pts = [mw @ v.co for v in me.vertices]
    tris = [(lt.vertices[0], lt.vertices[1], lt.vertices[2]) for lt in me.loop_triangles]
    statue_bvh = BVHTree.FromPolygons(w_pts, tris)
    overlaps = len(statue_bvh.overlap(room_bvh))

    floor_gaps = [p.y - FLOOR_Y for p in w_pts]
    wall_gaps = [p.z - WALL_Z for p in w_pts]
    top_y = max(p.y for p in w_pts)
    crown_top10 = [p.z - WALL_Z for p in w_pts if p.y > top_y - 0.10]

    bpy.ops.export_scene.gltf(
        filepath=str(rough_out),
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_yup=True,
        export_normals=True,
        export_texcoords=True,
        export_vertex_color="ACTIVE",
        export_all_vertex_colors=True,
        export_materials="EXPORT",
    )
    raw = rough_out.read_bytes()
    metrics = {
        "variant": "r12_collar_rough_13k",
        "source_tris": src_tris,
        "triangles": len(tris),
        "vertices": len(w_pts),
        "reduction_pct": round((1.0 - len(tris) / src_tris) * 100.0, 2),
        "bvh_shell_overlaps": overlaps,
        "floor_gap_mm": round(min(floor_gaps) * 1000.0, 3),
        "floor_verts_le_3mm": sum(1 for g in floor_gaps if g <= 0.003),
        "wall_gap_mm": round(min(wall_gaps) * 1000.0, 3),
        "wall_verts_le_3mm": sum(1 for g in wall_gaps if g <= 0.003),
        "crown_top10cm_wall_gap_cm": round(min(crown_top10) * 100.0, 3) if crown_top10 else None,
        "wheel_clearance_cm": round(r6.wheel_clearance_m(w_pts) * 100.0, 3),
        "projected_loaded_room_tris": BASE_ROOM_TRIS + len(tris),
        "headroom_vs_35k": UNIT_MAX_TRIS - (BASE_ROOM_TRIS + len(tris)),
        "file": str(rough_out.relative_to(REPO_ROOT)),
        "bytes": len(raw),
        "sha256": hashlib.sha256(raw).hexdigest(),
    }
    print(f"[R12-ROUGH] {json.dumps(metrics)}")
    return metrics


def main() -> None:
    TRIALS_DIR.mkdir(parents=True, exist_ok=True)
    room_bvh = r6.load_room_bvh_gltf_space()
    film = build_r10_film(room_bvh)
    rough = build_r12_rough(room_bvh)
    (TRIALS_DIR / "r12_build_metrics.json").write_text(
        json.dumps({"film": film, "rough": rough}, indent=2), encoding="utf-8"
    )


if __name__ == "__main__":
    main()
