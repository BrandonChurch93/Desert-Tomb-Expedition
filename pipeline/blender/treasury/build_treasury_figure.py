"""Build the fallen gold treasury figure (clay pass) from pinned CC0 MPFB v2.0.18.

Provenance:
- Base human mesh & default rig: MPFB v2.0.18 (mpfb2-v2.0.18.tar.gz,
  sha256 2909fdf3de140d7ba13b024f3316e8c9862b312d80b39469dfeaba25af30d1c8),
  CC0 1.0 assets, zero external MakeHuman asset packs.
- Royal 11-rayed sun crown, false chin beard, tiered broad collar, waist sash,
  sleeves, and pleated robe: procedural Blender bmesh geometry fitted to the posed CC0 base.
- Output stature: exact 1.600 m from soles (Z = 0.000) to top crown ray (Z = 1.600),
  facing -Y in Blender (+Z in glTF/Three.js).

Usage:
  .tools/blender-4.5.17-linux-x64/blender --background --python \
      pipeline/blender/treasury/build_treasury_figure.py
"""

from __future__ import annotations

import json
import math
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

from bl_ext.user_default.mpfb.entities.objectproperties import HumanObjectProperties
from bl_ext.user_default.mpfb.services.humanservice import HumanService
from bl_ext.user_default.mpfb.services.targetservice import TargetService

REPO_ROOT = Path(__file__).resolve().parents[3]
GLB_OUT = REPO_ROOT / "public" / "assets" / "pillars_treasury" / "treasury_statue_clay.glb"
RENDER_DIR = REPO_ROOT / "out" / "work" / "treasury_figure" / "renders"
REPORT_OUT = RENDER_DIR / "clay_metrics.json"

TARGET_STATURE_M = 1.600
CROWN_HEIGHT_ABOVE_HEAD_M = 0.175  # ~1.425 m body + 0.175 m rayed crown = 1.600 m total


def clear_scene() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)


def set_active_only(obj: bpy.types.Object) -> None:
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj


def create_clay_material() -> bpy.types.Material:
    mat = bpy.data.materials.new(name="TreasuryFigureClay")
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = (0.58, 0.55, 0.50, 1.0)
        bsdf.inputs["Metallic"].default_value = 0.0
        bsdf.inputs["Roughness"].default_value = 0.68
        if "Specular IOR Level" in bsdf.inputs:
            bsdf.inputs["Specular IOR Level"].default_value = 0.40
    return mat


def create_and_pose_mpfb_human() -> tuple[bpy.types.Object, dict[str, tuple[float, float, float]]]:
    """Create CC0 MPFB v2.0.18 male royal base, pose arms/hands/legs for S05, and bake."""
    basemesh = HumanService.create_human()
    bpy.context.view_layer.update()

    # Generic regal male statue proportions (non-real generic likeness)
    for prop, val in (
        ("gender", 0.92),
        ("age", 0.46),
        ("muscle", 0.66),
        ("weight", 0.42),
        ("proportions", 0.54),
        ("height", 0.50),
    ):
        HumanObjectProperties.set_value(prop, val, entity_reference=basemesh)
    TargetService.reapply_macro_details(basemesh, remove_zero_weight_targets=True)
    bpy.context.view_layer.update()

    rig = HumanService.add_builtin_rig(basemesh, "default", import_weights=True)
    bpy.context.view_layer.update()

    set_active_only(rig)
    bpy.ops.object.mode_set(mode="POSE")

    def rot_bone(name: str, rx_deg: float, ry_deg: float, rz_deg: float) -> None:
        pb = rig.pose.bones.get(name)
        if pb is None:
            return
        pb.rotation_mode = "XYZ"
        pb.rotation_euler = Euler(
            (math.radians(rx_deg), math.radians(ry_deg), math.radians(rz_deg)),
            "XYZ",
        )

    # Bring arms DOWN from MPFB's ~45 deg A-pose to dignified royal standing pose along the sides.
    # Verified empirically: -Z on upperarm01.L adducts arm down toward hip (+Z raised it to T-pose).
    rot_bone("clavicle.L", 0.0, 0.0, -3.0)
    rot_bone("clavicle.R", 0.0, 0.0, 3.0)
    rot_bone("upperarm01.L", 4.0, -6.0, -34.0)
    rot_bone("upperarm01.R", 4.0, 6.0, 34.0)
    rot_bone("lowerarm01.L", -14.0, 8.0, -6.0)
    rot_bone("lowerarm01.R", -14.0, -8.0, 6.0)
    rot_bone("wrist.L", 4.0, 12.0, -4.0)
    rot_bone("wrist.R", 4.0, -12.0, 4.0)

    # Relaxed, subtly curved sculptural fingers (clearly articulated open royal hands)
    for side in ("L", "R"):
        s = 1.0 if side == "L" else -1.0
        rot_bone(f"finger1-1.{side}", 12.0, 6.0 * s, -6.0 * s)
        rot_bone(f"finger1-2.{side}", 10.0, 0.0, 0.0)
        rot_bone(f"finger1-3.{side}", 8.0, 0.0, 0.0)
        for fi, curl1, curl2, curl3 in (
            (2, 10.0, 12.0, 8.0),
            (3, 13.0, 14.0, 10.0),
            (4, 16.0, 16.0, 12.0),
            (5, 18.0, 18.0, 14.0),
        ):
            rot_bone(f"finger{fi}-1.{side}", curl1, 0.0, 0.0)
            rot_bone(f"finger{fi}-2.{side}", curl2, 0.0, 0.0)
            rot_bone(f"finger{fi}-3.{side}", curl3, 0.0, 0.0)

    # Narrow regal leg stance so lower pleated robe drapes cleanly over thighs & calves
    rot_bone("thigh01.L", 0.0, 0.0, 7.5)
    rot_bone("thigh01.R", 0.0, 0.0, -7.5)
    rot_bone("calf01.L", 0.0, 0.0, -5.5)
    rot_bone("calf01.R", 0.0, 0.0, 5.5)

    # Calm upright regal head
    rot_bone("neck01", -1.5, 0.0, 0.0)
    rot_bone("head", -2.5, 0.0, 0.0)

    bpy.context.view_layer.update()

    # Sample key bone landmarks in world space BEFORE removing rig
    landmarks: dict[str, tuple[float, float, float]] = {}
    for bn in (
        "head",
        "neck01",
        "clavicle.L",
        "clavicle.R",
        "upperarm01.L",
        "upperarm01.R",
        "lowerarm01.L",
        "lowerarm01.R",
        "wrist.L",
        "wrist.R",
        "spine03",
        "spine02",
        "spine01",
        "thigh01.L",
        "foot.L",
    ):
        pb = rig.pose.bones.get(bn)
        if pb:
            h = rig.matrix_world @ pb.head
            t = rig.matrix_world @ pb.tail
            landmarks[f"{bn}_head"] = (h.x, h.y, h.z)
            landmarks[f"{bn}_tail"] = (t.x, t.y, t.z)

    bpy.ops.object.mode_set(mode="OBJECT")

    # Bake MPFB shape keys into base mesh BEFORE applying modifiers
    set_active_only(basemesh)
    if basemesh.data.shape_keys:
        bpy.ops.object.shape_key_remove(all=True, apply_mix=True)

    # Apply armature FIRST, then apply/remove MPFB helper MASK & any remaining modifiers
    for mod in list(basemesh.modifiers):
        if mod.type == "ARMATURE":
            bpy.ops.object.modifier_apply(modifier=mod.name)
    for mod in list(basemesh.modifiers):
        if mod.type == "MASK":
            bpy.ops.object.modifier_apply(modifier=mod.name)
        else:
            basemesh.modifiers.remove(mod)

    basemesh.parent = None
    bpy.data.objects.remove(rig, do_unlink=True)

    for obj in list(bpy.data.objects):
        if obj != basemesh:
            bpy.data.objects.remove(obj, do_unlink=True)

    # Ground feet to Z = 0 and center X = 0
    verts = basemesh.data.vertices
    min_z = min(v.co.z for v in verts)
    max_z = max(v.co.z for v in verts)
    mid_x = 0.5 * (min(v.co.x for v in verts) + max(v.co.x for v in verts))

    body_h = max_z - min_z
    target_body_h = TARGET_STATURE_M - CROWN_HEIGHT_ABOVE_HEAD_M
    scale_f = target_body_h / body_h

    for v in verts:
        v.co.x = (v.co.x - mid_x) * scale_f
        v.co.y = v.co.y * scale_f
        v.co.z = (v.co.z - min_z) * scale_f
    basemesh.data.update()

    scaled_landmarks: dict[str, tuple[float, float, float]] = {}
    for k, (lx, ly, lz) in landmarks.items():
        scaled_landmarks[k] = (
            (lx - mid_x) * scale_f,
            ly * scale_f,
            (lz - min_z) * scale_f,
        )

    head_verts = [v.co for v in verts if v.co.z > target_body_h * 0.84]
    head_top_z = max(v.z for v in head_verts)
    head_front_y = min(v.y for v in head_verts)
    head_back_y = max(v.y for v in head_verts)
    head_half_x = max(abs(v.x) for v in head_verts)
    scaled_landmarks["head_bounds"] = (head_half_x, 0.5 * (head_front_y + head_back_y), head_top_z)
    scaled_landmarks["head_front_back"] = (head_front_y, head_back_y, target_body_h)

    # Tuck solid sculpted statue eyeballs cleanly BEHIND the MPFB eyelids (no protrusion!)
    bm_eyes = bmesh.new()
    bm_eyes.from_mesh(basemesh.data)
    eye_z = head_top_z - 0.092
    eye_y = head_front_y + 0.044
    for sx in (-0.027, 0.027):
        bmesh.ops.create_uvsphere(
            bm_eyes,
            u_segments=12,
            v_segments=8,
            radius=0.0095,
            matrix=Matrix.Translation((sx, eye_y, eye_z)),
        )
    bm_eyes.to_mesh(basemesh.data)
    bm_eyes.free()
    basemesh.data.update()

    return basemesh, scaled_landmarks


def cull_hidden_under_robe_faces(basemesh: bpy.types.Object, lm: dict[str, tuple[float, float, float]]) -> None:
    """Delete only hidden internal torso/leg faces completely enclosed by the solid collar & robe."""
    neck_z = lm.get("neck01_head", (0.0, 0.0, 1.18))[2]
    bm = bmesh.new()
    bm.from_mesh(basemesh.data)
    bm.faces.ensure_lookup_table()
    hidden = [
        f
        for f in bm.faces
        if (0.11 <= f.calc_center_median().z <= 0.62)
        or (
            0.62 < f.calc_center_median().z <= (neck_z - 0.09)
            and abs(f.calc_center_median().x) < 0.145
        )
    ]
    if hidden:
        bmesh.ops.delete(bm, geom=hidden, context="FACES")
    bm.to_mesh(basemesh.data)
    bm.free()
    basemesh.data.update()


def slice_torso_profile(basemesh: bpy.types.Object, z_level: float, band: float = 0.035) -> tuple[float, float, float, float]:
    """Return (half_x, y_front, y_back, y_mid) strictly of trunk/legs near z_level (never arms/hands)."""
    pts = [
        v.co
        for v in basemesh.data.vertices
        if abs(v.co.z - z_level) <= band and abs(v.co.x) < 0.12 and v.co.y > -0.14
    ]
    if not pts:
        return (0.115, -0.085, 0.085, 0.0)
    hx = max(abs(p.x) for p in pts)
    yf = max(min(p.y for p in pts), -0.125)
    yb = min(max(p.y for p in pts), 0.115)
    return (hx, yf, yb, 0.5 * (yf + yb))


def build_rayed_sun_crown(basemesh: bpy.types.Object, lm: dict[str, tuple[float, float, float]]) -> bpy.types.Object:
    """Build close-fitting royal skullcap, double-beaded diadem band, and 11-ray sunburst crown seated flush."""
    head_half_x, head_cy, head_top_z = lm["head_bounds"]

    brow_z = head_top_z - 0.068
    cap_pts = [v.co for v in basemesh.data.vertices if v.co.z >= brow_z - 0.015]
    rx = max(abs(p.x) for p in cap_pts) * 1.05
    ry_f = min(p.y for p in cap_pts)
    ry_b = max(p.y for p in cap_pts)
    cy = 0.5 * (ry_f + ry_b)
    ry = 0.5 * (ry_b - ry_f) * 1.06

    bm = bmesh.new()

    # 1. Close-fitting royal skullcap dome
    rings = 8
    segs = 32
    cap_base_z = brow_z
    cap_h = (head_top_z + 0.014) - cap_base_z
    ring_verts: list[list[bmesh.types.BMVert]] = []
    for r in range(rings):
        t = r / (rings - 1)
        phi = t * (math.pi * 0.48)
        rad_s = math.cos(phi)
        z = cap_base_z + cap_h * math.sin(phi)
        row = []
        for s in range(segs):
            th = (2.0 * math.pi * s) / segs
            brow_dip = -0.008 * max(0.0, -math.sin(th)) * (1.0 - t)
            x = rx * rad_s * math.cos(th)
            y = cy + ry * rad_s * math.sin(th)
            row.append(bm.verts.new((x, y, z + brow_dip)))
        ring_verts.append(row)
    for r in range(rings - 1):
        for s in range(segs):
            sn = (s + 1) % segs
            bm.faces.new((ring_verts[r][s], ring_verts[r][sn], ring_verts[r + 1][sn], ring_verts[r + 1][s]))
    apex = bm.verts.new((0.0, cy, cap_base_z + cap_h + 0.004))
    for s in range(segs):
        sn = (s + 1) % segs
        bm.faces.new((ring_verts[-1][s], ring_verts[-1][sn], apex))

    # 2. Raised double-beaded royal diadem fillet band around forehead & temples
    band_profile = [
        (0.000, 1.00),
        (0.004, 1.08),
        (0.011, 1.09),
        (0.015, 1.03),
        (0.019, 1.08),
        (0.025, 1.07),
        (0.029, 1.00),
    ]
    band_rings = []
    for dz, rs in band_profile:
        row = []
        for s in range(segs):
            th = (2.0 * math.pi * s) / segs
            x = rx * rs * math.cos(th)
            y = cy + ry * rs * math.sin(th)
            row.append(bm.verts.new((x, y, cap_base_z - 0.004 + dz)))
        band_rings.append(row)
    for r in range(len(band_rings) - 1):
        for s in range(segs):
            sn = (s + 1) % segs
            bm.faces.new((band_rings[r][s], band_rings[r][sn], band_rings[r + 1][sn], band_rings[r + 1][s]))

    # 3. Frontal royal sun-boss / uraeus crest medallion
    bmesh.ops.create_icosphere(
        bm,
        subdivisions=2,
        radius=0.014,
        matrix=Matrix.Translation((0.0, cy - ry * 1.07, cap_base_z + 0.014))
        @ Matrix.Diagonal((0.85, 0.55, 1.30, 1.0)),
    )

    # 4. Sculpted coronal crest arch seated directly onto the skullcap so all 11 rays emerge seamlessly
    ray_pivot_y = cy - ry * 0.14
    ray_pivot_z = cap_base_z + cap_h * 0.44
    arch_segs = 24
    arch_r_in = 0.042
    arch_r_out = 0.068
    arch_d = 0.011
    arch_rings = []
    for i in range(arch_segs + 1):
        ang = math.radians(-80.0 + 160.0 * (i / arch_segs))
        dv = Vector((math.sin(ang), 0.0, math.cos(ang)))
        p_in = Vector((0.0, ray_pivot_y, ray_pivot_z)) + dv * arch_r_in
        p_out = Vector((0.0, ray_pivot_y, ray_pivot_z)) + dv * arch_r_out
        arch_rings.append([
            bm.verts.new(p_in + Vector((0.0, -arch_d, 0.0))),
            bm.verts.new(p_out + Vector((0.0, -arch_d * 0.7, 0.0))),
            bm.verts.new(p_out + Vector((0.0, arch_d * 0.7, 0.0))),
            bm.verts.new(p_in + Vector((0.0, arch_d, 0.0))),
        ])
    for i in range(arch_segs):
        for k in range(4):
            kn = (k + 1) % 4
            bm.faces.new((arch_rings[i][k], arch_rings[i][kn], arch_rings[i + 1][kn], arch_rings[i + 1][k]))

    # 5. Eleven sharp faceted solar rays emerging directly from the coronal arch (zero gap!)
    num_rays = 11
    for i in range(num_rays):
        frac = (i - (num_rays - 1) / 2.0) / ((num_rays - 1) / 2.0)  # -1..+1
        angle = frac * math.radians(74.0)
        base_r = 0.048  # rooted deep inside the skullcap + coronal arch
        max_len = TARGET_STATURE_M - (ray_pivot_z + base_r)
        if i == (num_rays - 1) // 2:
            ray_len = max_len
        else:
            ray_len = max_len * (0.95 - 0.28 * (abs(frac) ** 1.35))
        if abs(i - (num_rays - 1) // 2) % 2 == 1:
            ray_len *= 0.90

        dir_v = Vector((math.sin(angle), -0.05 * math.cos(angle), math.cos(angle))).normalized()
        side_v = Vector((math.cos(angle), 0.0, -math.sin(angle))).normalized()
        front_v = dir_v.cross(side_v).normalized()

        p_base = Vector((0.0, ray_pivot_y, ray_pivot_z)) + dir_v * base_r
        p_mid = p_base + dir_v * (ray_len * 0.45)
        p_tip = p_base + dir_v * ray_len

        w_base, d_base = 0.0145, 0.0095
        w_mid, d_mid = 0.0085, 0.0060

        vb = [
            bm.verts.new(p_base + side_v * w_base),
            bm.verts.new(p_base + front_v * d_base),
            bm.verts.new(p_base - side_v * w_base),
            bm.verts.new(p_base - front_v * d_base),
        ]
        vm = [
            bm.verts.new(p_mid + side_v * w_mid),
            bm.verts.new(p_mid + front_v * d_mid),
            bm.verts.new(p_mid - side_v * w_mid),
            bm.verts.new(p_mid - front_v * d_mid),
        ]
        vt = bm.verts.new(p_tip)

        for k in range(4):
            kn = (k + 1) % 4
            bm.faces.new((vb[k], vb[kn], vm[kn], vm[k]))
            bm.faces.new((vm[k], vm[kn], vt))
        bm.faces.new((vb[3], vb[2], vb[1], vb[0]))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("RayedSunCrown")
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new("RayedSunCrown", mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def build_royal_false_beard(basemesh: bpy.types.Object, lm: dict[str, tuple[float, float, float]]) -> bpy.types.Object:
    """Build sculpted ceremonial royal chin beard seated cleanly beneath the MPFB lower chin."""
    neck_z = lm["neck01_head"][2]
    head_cy = lm["head_bounds"][1]
    head_top_z = lm["head_bounds"][2]

    # Locate the actual front-bottom chin tip (below lips, above throat!)
    chin_candidates = [
        v.co
        for v in basemesh.data.vertices
        if (neck_z + 0.040) <= v.co.z <= (head_top_z - 0.150)
        and abs(v.co.x) < 0.016
        and v.co.y < head_cy - 0.045
    ]
    if chin_candidates:
        chin = min(chin_candidates, key=lambda p: (p.z + 0.6 * p.y))
    else:
        chin = Vector((0.0, head_cy - 0.075, head_top_z - 0.180))

    bm = bmesh.new()
    segs = 12
    steps = 10
    beard_len = 0.068
    rings = []
    for i in range(steps):
        t = i / (steps - 1)
        z = chin.z + 0.002 - beard_len * t
        ridge = 1.0 + 0.06 * math.sin(t * math.pi * 7.0)
        y_center = chin.y + 0.004 - 0.009 * (t ** 1.5)
        rx = (0.0155 * (1.0 - 0.30 * t)) * ridge
        ry = (0.0115 * (1.0 - 0.24 * t)) * ridge
        row = []
        for s in range(segs):
            th = (2.0 * math.pi * s) / segs
            row.append(bm.verts.new((rx * math.cos(th), y_center + ry * math.sin(th), z)))
        rings.append(row)
    for r in range(steps - 1):
        for s in range(segs):
            sn = (s + 1) % segs
            bm.faces.new((rings[r][s], rings[r][sn], rings[r + 1][sn], rings[r + 1][s]))
    bm.faces.new(rings[0][::-1])
    bm.faces.new(rings[-1])

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("RoyalFalseBeard")
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new("RoyalFalseBeard", mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def build_broad_collar_and_robe(basemesh: bpy.types.Object, lm: dict[str, tuple[float, float, float]]) -> bpy.types.Object:
    """Build close-fitted royal tunic, stepped broad pectoral collar, waist belt/apron, sleeves, and pleated robe."""
    neck_z = lm["neck01_head"][2]
    # Strictly monotonic anatomical levels (MPFB spine01 is upper thoracic, spine05 is lumbar)
    chest_z = neck_z - 0.14   # ~1.04 m
    waist_z = neck_z - 0.34   # ~0.84 m (true royal waist)
    hip_z = neck_z - 0.45     # ~0.73 m
    ankle_z = 0.080

    bm = bmesh.new()

    # 1. Fitted royal tunic bodice + draped pleated lower robe (strictly descending Z, zero folds!)
    torso_segs = 36
    z_levels = [
        neck_z - 0.032,
        neck_z - 0.080,
        chest_z,
        0.5 * (chest_z + waist_z),
        waist_z + 0.035,
        waist_z,
        waist_z - 0.045,
        hip_z + 0.03,
        hip_z - 0.04,
        0.56,
        0.40,
        0.25,
        0.14,
        ankle_z,
    ]
    robe_rings = []
    for zi, zl in enumerate(z_levels):
        hx, yf, yb, ym = slice_torso_profile(basemesh, zl, 0.04)
        if zi == 0:
            rx = 0.076
            ry = 0.068
        elif zi == 1:
            rx = 0.156
            ry = 0.108
        elif zl >= waist_z - 0.01:
            # Athletic regal taper from chest -> waist, strictly outside MPFB ribcage
            t_w = max(0.0, min(1.0, (chest_z - zl) / max(0.01, chest_z - waist_z)))
            rx = max(hx + 0.022, 0.156 - 0.016 * t_w)
            ry = max(0.5 * (yb - yf) + 0.020, 0.112 - 0.008 * t_w)
        elif zl >= hip_z - 0.03:
            rx = max(hx + 0.026, 0.160)
            ry = max(0.5 * (yb - yf) + 0.024, 0.114)
        else:
            t_hem = (hip_z - zl) / max(0.01, hip_z - ankle_z)
            rx = 0.164 + 0.028 * t_hem
            ry = 0.114 + 0.020 * t_hem

        is_belt = zi in (5, 6)
        belt_boost = 0.016 if is_belt else 0.0
        pleat_amp = 0.0085 if zl < waist_z - 0.045 else 0.0

        row = []
        for s in range(torso_segs):
            th = (2.0 * math.pi * s) / torso_segs
            pleat = pleat_amp * math.sin(th * 16.0)
            x = (rx + belt_boost + pleat) * math.cos(th)
            y = ym + (ry + belt_boost + pleat) * math.sin(th)
            row.append(bm.verts.new((x, y, zl)))
        robe_rings.append(row)

    for r in range(len(robe_rings) - 1):
        for s in range(torso_segs):
            sn = (s + 1) % torso_segs
            bm.faces.new((robe_rings[r][s], robe_rings[r][sn], robe_rings[r + 1][sn], robe_rings[r + 1][s]))

    # Solid bottom hem lip
    hem_inner = [bm.verts.new((v.co.x * 0.88, v.co.y * 0.88, v.co.z + 0.006)) for v in robe_rings[-1]]
    for s in range(torso_segs):
        sn = (s + 1) % torso_segs
        bm.faces.new((robe_rings[-1][s], robe_rings[-1][sn], hem_inner[sn], hem_inner[s]))

    # 2. Crisp 4-tier stepped broad pectoral collar (Usekh) proud of the upper tunic
    collar_segs = 36
    _, _, _, ym_c = slice_torso_profile(basemesh, neck_z - 0.06, 0.05)
    collar_tiers = [
        (neck_z - 0.020, 0.072, 0.068, 0.006),
        (neck_z - 0.044, 0.108, 0.088, 0.013),
        (neck_z - 0.068, 0.138, 0.102, 0.009),
        (neck_z - 0.094, 0.160, 0.114, 0.015),
        (neck_z - 0.122, 0.168, 0.118, 0.010),
        (neck_z - 0.150, 0.162, 0.116, 0.015),
        (neck_z - 0.172, 0.152, 0.110, 0.005),
    ]
    c_rings = []
    for idx, (cz, rx, ry, relief) in enumerate(collar_tiers):
        row = []
        for s in range(collar_segs):
            th = (2.0 * math.pi * s) / collar_segs
            front_drop = -0.028 * max(0.0, -math.sin(th)) * (idx / (len(collar_tiers) - 1))
            shoulder_slope = -0.018 * (abs(math.cos(th)) ** 2) * (idx / (len(collar_tiers) - 1))
            bead = 0.003 * math.sin(th * 24.0) if idx in (1, 3, 5) else 0.0
            scallop = -0.006 * abs(math.sin(th * 10.0)) if idx == len(collar_tiers) - 1 else 0.0
            x = (rx + relief + bead) * math.cos(th)
            y = ym_c + (ry + relief + bead) * math.sin(th)
            row.append(bm.verts.new((x, y, cz + front_drop + shoulder_slope + scallop)))
        c_rings.append(row)
    for r in range(len(c_rings) - 1):
        for s in range(collar_segs):
            sn = (s + 1) % collar_segs
            bm.faces.new((c_rings[r][s], c_rings[r][sn], c_rings[r + 1][sn], c_rings[r + 1][s]))

    # 3. Sculpted central waist belt clasp + pleated ceremonial front apron/lappet (starts at WAIST!)
    apron_steps = 10
    apron_cols = 7
    apron_grid = []
    for r in range(apron_steps):
        t = r / (apron_steps - 1)
        zl = (waist_z - 0.005) - t * ((waist_z - 0.005) - (ankle_z + 0.035))
        _, _, _, ym = slice_torso_profile(basemesh, zl, 0.05)
        t_hem = max(0.0, (hip_z - zl) / max(0.01, hip_z - ankle_z))
        ry_robe = 0.114 + 0.020 * t_hem
        y_front = ym - ry_robe - 0.015 - (0.008 if r == 0 else 0.0)
        half_w = 0.042 + 0.020 * t
        row = []
        for c in range(apron_cols):
            u = (c / (apron_cols - 1)) * 2.0 - 1.0
            x = u * half_w
            rib_y = -0.004 * math.cos(u * math.pi * 3.0) - (0.004 if abs(u) > 0.82 else 0.0)
            row.append(bm.verts.new((x, y_front + rib_y, zl)))
        apron_grid.append(row)
    for r in range(apron_steps - 1):
        for c in range(apron_cols - 1):
            bm.faces.new((apron_grid[r][c], apron_grid[r][c + 1], apron_grid[r + 1][c + 1], apron_grid[r + 1][c]))

    # 4. Close-fitted sculpted upper-arm sleeve caps hugging the lowered MPFB shoulders/biceps
    for side in ("L", "R"):
        ua_h = Vector(lm[f"upperarm01.{side}_head"])
        la_h = Vector(lm[f"lowerarm01.{side}_head"])
        axis = (la_h - ua_h).normalized()
        ref = Vector((0.0, 1.0, 0.0))
        u_vec = axis.cross(ref).normalized()
        v_vec = u_vec.cross(axis).normalized()
        sl_segs = 18
        sl_rings = []
        for k, (dist, rad) in enumerate([(-0.02, 0.044), (0.02, 0.052), (0.08, 0.050), (0.14, 0.048)]):
            c = ua_h + axis * dist
            row = []
            for s in range(sl_segs):
                th = (2.0 * math.pi * s) / sl_segs
                flute = 0.002 * math.sin(th * 8.0) if k >= 2 else 0.0
                p = c + (u_vec * math.cos(th) + v_vec * math.sin(th)) * (rad + flute)
                row.append(bm.verts.new(p))
            sl_rings.append(row)
        for r in range(len(sl_rings) - 1):
            for s in range(sl_segs):
                sn = (s + 1) % sl_segs
                bm.faces.new((sl_rings[r][s], sl_rings[r][sn], sl_rings[r + 1][sn], sl_rings[r + 1][s]))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("RoyalCollarAndRobe")
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new("RoyalCollarAndRobe", mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def join_and_finalize(parts: list[bpy.types.Object], clay_mat: bpy.types.Material) -> bpy.types.Object:
    bpy.ops.object.select_all(action="DESELECT")
    for p in parts:
        p.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    statue = bpy.context.view_layer.objects.active
    statue.name = "treasury_fallen_figure_clay"
    statue.data.name = "treasury_fallen_figure_clay"

    verts = statue.data.vertices
    min_z = min(v.co.z for v in verts)
    max_z = max(v.co.z for v in verts)
    mid_x = 0.5 * (min(v.co.x for v in verts) + max(v.co.x for v in verts))
    scale_f = TARGET_STATURE_M / (max_z - min_z)
    for v in verts:
        v.co.x = (v.co.x - mid_x) * scale_f
        v.co.y = v.co.y * scale_f
        v.co.z = (v.co.z - min_z) * scale_f
    statue.data.update()

    statue.data.materials.clear()
    statue.data.materials.append(clay_mat)
    for poly in statue.data.polygons:
        poly.use_smooth = True

    set_active_only(statue)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.uv.smart_project(angle_limit=math.radians(66.0), island_margin=0.015)
    bpy.ops.object.mode_set(mode="OBJECT")

    return statue


def export_clay_glb(statue: bpy.types.Object) -> None:
    GLB_OUT.parent.mkdir(parents=True, exist_ok=True)
    set_active_only(statue)
    bpy.ops.export_scene.gltf(
        filepath=str(GLB_OUT),
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_yup=True,
        export_normals=True,
        export_texcoords=True,
        export_materials="EXPORT",
    )


def render_unmarked_clay_views(statue: bpy.types.Object) -> None:
    """Render unmarked studio clay stills: front, three-quarter, and upper-body/hands close-up."""
    RENDER_DIR.mkdir(parents=True, exist_ok=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 48
    scene.cycles.use_denoising = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.resolution_x = 900
    scene.render.resolution_y = 1350
    scene.render.resolution_percentage = 100
    scene.view_settings.view_transform = "AgX"

    world = bpy.data.worlds.new("ClayStudioWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.045, 0.042, 0.038, 1.0)
        bg.inputs["Strength"].default_value = 0.8

    def add_area(name: str, loc: tuple[float, float, float], target: tuple[float, float, float], energy: float, size: float, color: tuple[float, float, float]) -> None:
        ld = bpy.data.lights.new(name=name, type="AREA")
        ld.energy = energy
        ld.size = size
        ld.color = color
        lo = bpy.data.objects.new(name=name, object_data=ld)
        bpy.context.collection.objects.link(lo)
        lo.location = loc
        direction = Vector(target) - Vector(loc)
        lo.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()

    add_area("KeyLight", (1.6, -2.0, 2.0), (0.0, 0.0, 0.90), 220.0, 1.2, (1.0, 0.96, 0.90))
    add_area("FillLight", (-1.8, -1.6, 1.1), (0.0, 0.0, 0.80), 55.0, 1.8, (0.85, 0.90, 1.0))
    add_area("RimLight", (-1.1, 1.9, 1.9), (0.0, 0.0, 1.10), 140.0, 1.1, (1.0, 0.92, 0.82))

    cam_data = bpy.data.cameras.new("StudioCam")
    cam_data.lens = 65.0
    cam_obj = bpy.data.objects.new("StudioCam", cam_data)
    bpy.context.collection.objects.link(cam_obj)
    scene.camera = cam_obj

    def shoot(filename: str, loc: tuple[float, float, float], target: tuple[float, float, float], lens: float = 65.0) -> None:
        cam_data.lens = lens
        cam_obj.location = loc
        direction = Vector(target) - Vector(loc)
        cam_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = str(RENDER_DIR / filename)
        bpy.ops.render.render(write_still=True)

    shoot("clay_front.png", (0.0, -3.15, 0.82), (0.0, 0.0, 0.80), lens=65.0)
    shoot("clay_three_quarter.png", (1.85, -2.55, 0.86), (0.0, 0.0, 0.80), lens=65.0)
    shoot("clay_closeup_head_hands.png", (0.65, -1.85, 1.10), (0.0, 0.0, 1.04), lens=68.0)


def main() -> None:
    clear_scene()
    clay_mat = create_clay_material()
    basemesh, lm = create_and_pose_mpfb_human()
    crown = build_rayed_sun_crown(basemesh, lm)
    beard = build_royal_false_beard(basemesh, lm)
    robe = build_broad_collar_and_robe(basemesh, lm)
    cull_hidden_under_robe_faces(basemesh, lm)

    statue = join_and_finalize([basemesh, crown, beard, robe], clay_mat)

    verts = statue.data.vertices
    xs = [v.co.x for v in verts]
    ys = [v.co.y for v in verts]
    zs = [v.co.z for v in verts]
    statue.data.calc_loop_triangles()
    tri_count = len(statue.data.loop_triangles)

    export_clay_glb(statue)
    glb_bytes = GLB_OUT.stat().st_size

    metrics = {
        "mesh_name": statue.name,
        "vertices": len(verts),
        "triangles": tri_count,
        "materials": len(statue.data.materials),
        "bounds_m": {
            "x": [round(min(xs), 4), round(max(xs), 4)],
            "y": [round(min(ys), 4), round(max(ys), 4)],
            "z": [round(min(zs), 4), round(max(zs), 4)],
        },
        "size_m": [
            round(max(xs) - min(xs), 4),
            round(max(ys) - min(ys), 4),
            round(max(zs) - min(zs), 4),
        ],
        "glb_path": str(GLB_OUT.relative_to(REPO_ROOT)),
        "glb_bytes": glb_bytes,
        "mpfb_version": "2.0.18",
        "mpfb_tarball_sha256": "2909fdf3de140d7ba13b024f3316e8c9862b312d80b39469dfeaba25af30d1c8",
        "external_makehuman_packs": "none",
    }
    RENDER_DIR.mkdir(parents=True, exist_ok=True)
    REPORT_OUT.write_text(json.dumps(metrics, indent=2) + "\n", encoding="utf-8")
    print("CLAY_METRICS:", json.dumps(metrics))

    if "--no-render" not in sys.argv:
        render_unmarked_clay_views(statue)


if __name__ == "__main__":
    main()
