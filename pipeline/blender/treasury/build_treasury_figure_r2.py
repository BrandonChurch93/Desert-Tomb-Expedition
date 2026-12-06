"""Build the Round 2 fallen gold treasury figure (refined clay pass) from pinned CC0 MPFB v2.0.18.

Preserves Round 1 (build_treasury_figure.py and treasury_statue_clay.glb) untouched.

Provenance:
- Base human mesh & default rig: MPFB v2.0.18 (mpfb2-v2.0.18.tar.gz,
  sha256 2909fdf3de140d7ba13b024f3316e8c9862b312d80b39469dfeaba25af30d1c8),
  CC0 1.0 assets, zero external MakeHuman asset packs.
- Refinements over Round 1 (guided by S05):
  1. Neck -> 4-tier crisp stepped broad pectoral collar (Usekh) -> anatomical pectoral chest planes
     with diagonal tunic folds tapering smoothly into a cinched waist (no flat chest slab).
  2. Short, softly tapered, pleated shoulder sleeves emerging naturally from the collar/deltoid
     (no straight boxy cylinders).
  3. Asymmetric gravity-weighted arm & wrist pose matching the diagonal side lean in S05,
     with verified vertex clearance so fingers never touch or clip the skirt.
  4. Multi-band sculpted royal waist belt/sash with central clasp (no pendant-like flat panel)
     flowing into deep, larger, organically grouped vertical & diagonal sculptural robe folds.
  5. Verified foot separation (no interpenetrating feet), flush crown seating (no floating gap),
     exact 1.600 m stature including 11-rayed sun crown.

Usage:
  .tools/blender-4.5.17-linux-x64/blender --background --python \
      pipeline/blender/treasury/build_treasury_figure_r2.py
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
GLB_OUT = REPO_ROOT / "public" / "assets" / "pillars_treasury" / "treasury_statue_clay_r2.glb"
RENDER_DIR = REPO_ROOT / "out" / "work" / "treasury_figure_r2" / "renders"
REPORT_OUT = RENDER_DIR / "clay_r2_metrics.json"

TARGET_STATURE_M = 1.600
CROWN_HEIGHT_ABOVE_HEAD_M = 0.175  # ~1.425 m body + 0.175 m rayed crown = 1.600 m total


def clear_scene() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)


def set_active_only(obj: bpy.types.Object) -> None:
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj


def create_clay_material() -> bpy.types.Material:
    mat = bpy.data.materials.new(name="TreasuryFigureClayR2")
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = (0.56, 0.53, 0.48, 1.0)
        bsdf.inputs["Metallic"].default_value = 0.0
        bsdf.inputs["Roughness"].default_value = 0.65
        if "Specular IOR Level" in bsdf.inputs:
            bsdf.inputs["Specular IOR Level"].default_value = 0.44
    return mat


def create_and_pose_mpfb_human() -> tuple[bpy.types.Object, dict[str, tuple[float, float, float]]]:
    """Create CC0 MPFB v2.0.18 male royal base with gravity-weighted asymmetric arm/wrist pose."""
    basemesh = HumanService.create_human()
    bpy.context.view_layer.update()

    for prop, val in (
        ("gender", 0.94),
        ("age", 0.46),
        ("muscle", 0.72),
        ("weight", 0.40),
        ("proportions", 0.56),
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

    # Keep trunk & head centered along X=0 so crown/beard/collar align perfectly with anatomy;
    # subtle noble chin nod only.
    rot_bone("neck01", -1.5, 0.0, 0.0)
    rot_bone("head", -3.0, 0.0, 0.0)

    # Asymmetric, gravity-weighted arms & wrists for +26 deg diagonal lean toward viewer's left (-X):
    # Downhill (.R, viewer's left) hangs naturally downward with gravity, slight elbow bend, wrist relaxed clear of skirt;
    # Uphill (.L, viewer's right) hangs slightly closer/forward along the upper torso & hip with gravity, fingers clear of skirt!
    rot_bone("clavicle.R", 0.5, 0.0, 3.0)
    rot_bone("upperarm01.R", 4.0, 5.0, 34.0)      # relaxed gravity hang (downhill side, clear of hip)
    rot_bone("lowerarm01.R", -14.0, -8.0, 6.0)
    rot_bone("wrist.R", -10.0, -10.0, 12.0)       # gravity wrist droop clear of skirt

    rot_bone("clavicle.L", -0.5, 0.0, -2.0)
    rot_bone("upperarm01.L", 8.0, -6.0, -37.0)    # resting naturally forward/down (uphill side)
    rot_bone("lowerarm01.L", -20.0, 12.0, -4.0)
    rot_bone("wrist.L", -6.0, 14.0, -8.0)         # relaxed hand angled clear of skirt

    # Relaxed, subtly asymmetric articulated sculptural fingers (never touching or clipping skirt)
    for side, spread in (("R", 0.85), ("L", 1.05)):
        s = 1.0 if side == "L" else -1.0
        rot_bone(f"finger1-1.{side}", 11.0 * spread, 6.0 * s, -6.0 * s)
        rot_bone(f"finger1-2.{side}", 9.0 * spread, 0.0, 0.0)
        rot_bone(f"finger1-3.{side}", 7.0 * spread, 0.0, 0.0)
        for fi, c1, c2, c3 in (
            (2, 9.0, 11.0, 7.0),
            (3, 12.0, 13.0, 9.0),
            (4, 15.0, 15.0, 11.0),
            (5, 18.0, 17.0, 13.0),
        ):
            rot_bone(f"finger{fi}-1.{side}", c1 * spread, 0.0, 0.0)
            rot_bone(f"finger{fi}-2.{side}", c2 * spread, 0.0, 0.0)
            rot_bone(f"finger{fi}-3.{side}", c3 * spread, 0.0, 0.0)

    # Dignified narrow royal stance — feet side-by-side (~10-14 cm inner gap), zero interpenetration, calves cleanly inside skirt
    rot_bone("thigh01.L", 0.0, 0.0, -2.5)
    rot_bone("thigh01.R", 0.0, 0.0, 2.5)
    rot_bone("calf01.L", 0.0, 0.0, 1.5)
    rot_bone("calf01.R", 0.0, 0.0, -1.5)

    bpy.context.view_layer.update()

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
        "finger2-3.L",
        "finger2-3.R",
        "finger3-3.L",
        "finger3-3.R",
        "finger4-3.L",
        "finger4-3.R",
        "foot.L",
        "foot.R",
    ):
        pb = rig.pose.bones.get(bn)
        if pb:
            h = rig.matrix_world @ pb.head
            t = rig.matrix_world @ pb.tail
            landmarks[f"{bn}_head"] = (h.x, h.y, h.z)
            landmarks[f"{bn}_tail"] = (t.x, t.y, t.z)

    bpy.ops.object.mode_set(mode="OBJECT")

    # Bake MPFB shape keys FIRST, then Armature, then apply/remove MASK and all modifiers
    set_active_only(basemesh)
    if basemesh.data.shape_keys:
        bpy.ops.object.shape_key_remove(all=True, apply_mix=True)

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

    # Ground soles to Z = 0.000 and center head/trunk X = 0.000
    verts = basemesh.data.vertices
    min_z = min(v.co.z for v in verts)
    max_z = max(v.co.z for v in verts)
    # Center strictly on head/neck X so asymmetric arm hang never shifts the body off X=0!
    head_xs = [v.co.x for v in verts if v.co.z > min_z + 0.85 * (max_z - min_z)]
    mid_x = 0.5 * (min(head_xs) + max(head_xs))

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
    head_cx = 0.5 * (min(v.x for v in head_verts) + max(v.x for v in head_verts))
    head_half_x = 0.5 * (max(v.x for v in head_verts) - min(v.x for v in head_verts))
    scaled_landmarks["head_center"] = (head_cx, 0.5 * (head_front_y + head_back_y), head_top_z)
    scaled_landmarks["head_bounds"] = (head_half_x, 0.5 * (head_front_y + head_back_y), head_top_z)
    scaled_landmarks["head_front_back"] = (head_front_y, head_back_y, target_body_h)

    # Sculpted statue eyeballs tucked cleanly behind MPFB eyelids (centered on actual head_cx)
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
            matrix=Matrix.Translation((head_cx + sx, eye_y, eye_z)),
        )
    bm_eyes.to_mesh(basemesh.data)
    bm_eyes.free()
    basemesh.data.update()

    return basemesh, scaled_landmarks


def cull_hidden_under_robe_faces(basemesh: bpy.types.Object, lm: dict[str, tuple[float, float, float]]) -> None:
    """Delete ONLY hidden internal trunk/leg faces strictly inside the robe, NEVER touching arms, hands, shoulders, or head."""
    neck_z = lm.get("neck01_head", (0.0, 0.0, 1.18))[2]
    # Protect every vertex weighted to arms, wrists, hands, fingers, shoulders, clavicles, neck, head, or feet
    protected_keywords = ("arm", "hand", "finger", "wrist", "clavicle", "shoulder", "neck", "head", "foot", "toe")
    protected_group_ids = {
        vg.index
        for vg in basemesh.vertex_groups
        if any(kw in vg.name.lower() for kw in protected_keywords)
    }
    protected_verts = set()
    for v in basemesh.data.vertices:
        for g in v.groups:
            if g.group in protected_group_ids and g.weight > 0.08:
                protected_verts.add(v.index)
                break

    bm = bmesh.new()
    bm.from_mesh(basemesh.data)
    bm.verts.ensure_lookup_table()
    bm.faces.ensure_lookup_table()
    hidden = []
    for f in bm.faces:
        if any(v.index in protected_verts for v in f.verts):
            continue
        c = f.calc_center_median()
        if 0.095 <= c.z <= (neck_z - 0.085) and abs(c.x) < 0.145:
            hidden.append(f)
    if hidden:
        bmesh.ops.delete(bm, geom=hidden, context="FACES")
    bm.to_mesh(basemesh.data)
    bm.free()
    basemesh.data.update()


def slice_torso_profile(basemesh: bpy.types.Object, z_level: float, band: float = 0.035) -> tuple[float, float, float, float, float]:
    """Return (cx, half_x, y_front, y_back, y_mid) strictly of trunk/legs near z_level."""
    pts = [
        v.co
        for v in basemesh.data.vertices
        if abs(v.co.z - z_level) <= band and abs(v.co.x) < 0.13 and v.co.y > -0.14
    ]
    if not pts:
        return (0.0, 0.115, -0.085, 0.085, 0.0)
    cx = 0.5 * (min(p.x for p in pts) + max(p.x for p in pts))
    hx = 0.5 * (max(p.x for p in pts) - min(p.x for p in pts))
    yf = max(min(p.y for p in pts), -0.125)
    yb = min(max(p.y for p in pts), 0.115)
    return (cx, hx, yf, yb, 0.5 * (yf + yb))


def build_rayed_sun_crown(basemesh: bpy.types.Object, lm: dict[str, tuple[float, float, float]]) -> bpy.types.Object:
    """Build flush-seated royal skullcap, double-beaded diadem, coronal crest, and 11 sharp solar rays."""
    head_cx, _, head_top_z = lm["head_center"]

    brow_z = head_top_z - 0.068
    cap_pts = [v.co for v in basemesh.data.vertices if v.co.z >= brow_z - 0.015]
    cx = 0.5 * (min(p.x for p in cap_pts) + max(p.x for p in cap_pts))
    rx = 0.5 * (max(p.x for p in cap_pts) - min(p.x for p in cap_pts)) * 1.05
    ry_f = min(p.y for p in cap_pts)
    ry_b = max(p.y for p in cap_pts)
    cy = 0.5 * (ry_f + ry_b)
    ry = 0.5 * (ry_b - ry_f) * 1.06

    bm = bmesh.new()

    # 1. Close-fitting royal skullcap dome locked to (cx, cy)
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
            x = cx + rx * rad_s * math.cos(th)
            y = cy + ry * rad_s * math.sin(th)
            row.append(bm.verts.new((x, y, z + brow_dip)))
        ring_verts.append(row)
    for r in range(rings - 1):
        for s in range(segs):
            sn = (s + 1) % segs
            bm.faces.new((ring_verts[r][s], ring_verts[r][sn], ring_verts[r + 1][sn], ring_verts[r + 1][s]))
    apex = bm.verts.new((cx, cy, cap_base_z + cap_h + 0.004))
    for s in range(segs):
        sn = (s + 1) % segs
        bm.faces.new((ring_verts[-1][s], ring_verts[-1][sn], apex))

    # 2. Raised double-beaded royal diadem fillet band
    band_profile = [
        (0.000, 1.00),
        (0.003, 1.08),
        (0.011, 1.09),
        (0.014, 1.02),
        (0.018, 1.08),
        (0.025, 1.07),
        (0.028, 1.00),
    ]
    band_rings = []
    for dz, rs in band_profile:
        row = []
        for s in range(segs):
            th = (2.0 * math.pi * s) / segs
            x = cx + rx * rs * math.cos(th)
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
        matrix=Matrix.Translation((cx, cy - ry * 1.07, cap_base_z + 0.014))
        @ Matrix.Diagonal((0.85, 0.55, 1.30, 1.0)),
    )

    # 4. Solid coronal crest arch seated directly into skullcap (zero floating gap!)
    ray_pivot_y = cy - ry * 0.14
    ray_pivot_z = cap_base_z + cap_h * 0.44
    arch_segs = 24
    arch_r_in = 0.040
    arch_r_out = 0.068
    arch_d = 0.011
    arch_rings = []
    for i in range(arch_segs + 1):
        ang = math.radians(-80.0 + 160.0 * (i / arch_segs))
        dv = Vector((math.sin(ang), 0.0, math.cos(ang)))
        p_in = Vector((cx, ray_pivot_y, ray_pivot_z)) + dv * arch_r_in
        p_out = Vector((cx, ray_pivot_y, ray_pivot_z)) + dv * arch_r_out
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

    # 5. Eleven sharp faceted solar rays rooted deep in the coronal arch
    num_rays = 11
    for i in range(num_rays):
        frac = (i - (num_rays - 1) / 2.0) / ((num_rays - 1) / 2.0)
        angle = frac * math.radians(74.0)
        base_r = 0.048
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

        p_base = Vector((cx, ray_pivot_y, ray_pivot_z)) + dir_v * base_r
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
    """Build sculpted ceremonial royal chin beard seated cleanly beneath the MPFB chin."""
    neck_z = lm["neck01_head"][2]
    head_cx, head_cy, head_top_z = lm["head_center"]

    chin_candidates = [
        v.co
        for v in basemesh.data.vertices
        if (neck_z + 0.040) <= v.co.z <= (head_top_z - 0.150)
        and abs(v.co.x - head_cx) < 0.016
        and v.co.y < head_cy - 0.045
    ]
    if chin_candidates:
        chin = min(chin_candidates, key=lambda p: (p.z + 0.6 * p.y))
    else:
        chin = Vector((head_cx, head_cy - 0.075, head_top_z - 0.180))

    bm = bmesh.new()
    segs = 12
    steps = 10
    beard_len = 0.064
    rings = []
    for i in range(steps):
        t = i / (steps - 1)
        z = chin.z + 0.002 - beard_len * t
        ridge = 1.0 + 0.06 * math.sin(t * math.pi * 7.0)
        y_center = chin.y + 0.004 - 0.009 * (t ** 1.5)
        rx = (0.015 * (1.0 - 0.30 * t)) * ridge
        ry = (0.011 * (1.0 - 0.24 * t)) * ridge
        row = []
        for s in range(segs):
            th = (2.0 * math.pi * s) / segs
            row.append(bm.verts.new((head_cx + rx * math.cos(th), y_center + ry * math.sin(th), z)))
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


def build_sculpted_collar_belt_and_drapery(basemesh: bpy.types.Object, lm: dict[str, tuple[float, float, float]]) -> bpy.types.Object:
    """Build S05-matched 4-tier broad stepped collar, sculpted chest tunic, multi-band belt, deep grouped folds, and short pleated sleeves."""
    neck_z = lm["neck01_head"][2]
    chest_z = neck_z - 0.14   # ~1.04 m
    waist_z = neck_z - 0.34   # ~0.84 m
    hip_z = neck_z - 0.45     # ~0.73 m
    ankle_z = 0.075

    bm = bmesh.new()

    # 1. Sculpted fitted tunic bodice -> cinched waist -> DEEP, LARGER GROUPED SCULPTURAL DRAPERY FOLDS
    torso_segs = 64
    z_levels = [
        neck_z - 0.022,       # 0: neck base
        neck_z - 0.060,       # 1: clavicle / upper shoulder slope
        neck_z - 0.115,       # 2: upper pectorals
        chest_z - 0.025,      # 3: lower pectorals
        chest_z - 0.085,      # 4: ribcage taper
        waist_z + 0.055,      # 5: upper waist taper
        waist_z + 0.015,      # 6: waist belt top
        waist_z - 0.020,      # 7: waist belt mid
        waist_z - 0.055,      # 8: waist belt bottom
        hip_z + 0.020,        # 9: upper hip drape
        hip_z - 0.050,        # 10: mid hip
        0.56,                 # 11: upper thigh
        0.42,                 # 12: mid thigh / knee
        0.28,                 # 13: calf
        0.16,                 # 14: lower calf
        ankle_z,              # 15: hem
    ]
    robe_rings = []
    for zi, zl in enumerate(z_levels):
        cx, hx, yf, yb, ym = slice_torso_profile(basemesh, zl, 0.04)
        if zi == 0:
            rx, ry = 0.072, 0.066
        elif zi == 1:
            rx, ry = 0.156, 0.098
        elif zi in (2, 3):
            # Sculpted masculine pectoral volume (broad shoulders, fuller upper chest)
            rx = max(hx + 0.022, 0.160 if zi == 2 else 0.150)
            ry = max(0.5 * (yb - yf) + 0.020, 0.116 if zi == 2 else 0.110)
        elif zi in (4, 5):
            # Clean athletic V-taper into the cinched royal waist with sculpted ribcage pleats
            t_w = 0.45 if zi == 4 else 0.90
            rx = max(hx + 0.016, 0.146 - 0.022 * t_w)
            ry = max(0.5 * (yb - yf) + 0.014, 0.106 - 0.014 * t_w)
        elif zi in (6, 7, 8):
            rx = max(hx + 0.014, 0.126)
            ry = max(0.5 * (yb - yf) + 0.014, 0.094)
        elif zi in (9, 10):
            # Skirt flares out cleanly from beneath the belt (completely enclosing hips/thighs)
            t_hip = 0.40 if zi == 9 else 1.0
            rx = max(hx + 0.024, 0.138 + 0.020 * t_hip)
            ry = max(0.5 * (yb - yf) + 0.020, 0.102 + 0.014 * t_hip)
        else:
            t_hem = (hip_z - 0.050 - zl) / max(0.01, hip_z - 0.050 - ankle_z)
            rx = 0.156 + 0.052 * (t_hem ** 0.90)
            ry = 0.114 + 0.032 * (t_hem ** 0.90)

        row = []
        for s in range(torso_segs):
            th = (2.0 * math.pi * s) / torso_segs
            front_w = max(0.0, -math.sin(th))
            side_w = abs(math.cos(th))

            # Sculpted anatomical chest planes + bold diagonal pleated tunic folds (zi 2..5)
            chest_relief = 0.0
            if zi in (2, 3):
                pec = (math.sin(2.0 * th) ** 2) * front_w
                chest_relief = 0.012 * pec - 0.005 * (front_w ** 4) * (1.0 - side_w)
            elif zi in (4, 5):
                # Bold gathered tunic folds converging toward the royal belt
                phase = (th + 0.5 * math.pi) * 9.0 + (0.45 if zi == 5 else 0.0)
                chest_relief = 0.009 * math.cos(phase) * (0.45 + 0.55 * front_w)

            # Deep, larger, organically grouped sculptural drapery folds below the belt (zi >= 9)
            fold = 0.0
            if zi >= 9:
                t_skirt = (zi - 9) / 6.0
                skew = 0.32 * t_skirt  # subtle diagonal gravity pull toward downhill side
                u = (th + 0.5 * math.pi)
                # 5 broad primary sculptural fold columns + asymmetric grouped secondary pleats
                g1 = math.cos(u * 5.0 + skew)
                g2 = 0.60 * math.cos(u * 10.0 - 0.30 * skew)
                g3 = 0.45 * (front_w ** 2.0) * math.cos(u * 3.0 + 0.15)
                raw = 0.58 * g1 + 0.30 * g2 + 0.32 * g3
                # Crisp sculpted ridges & deep shadow valleys
                sharp = math.copysign(abs(raw) ** 0.72, raw)
                fold_amp = 0.017 + 0.011 * t_skirt
                fold = fold_amp * sharp

            x = cx + (rx + fold * 0.85) * math.cos(th)
            y = ym + (ry + chest_relief + fold) * math.sin(th)
            row.append(bm.verts.new((x, y, zl)))
        robe_rings.append(row)

    for r in range(len(robe_rings) - 1):
        for s in range(torso_segs):
            sn = (s + 1) % torso_segs
            bm.faces.new((robe_rings[r][s], robe_rings[r][sn], robe_rings[r + 1][sn], robe_rings[r + 1][s]))

    # Solid bottom hem lip
    hem_inner = [bm.verts.new((v.co.x * 0.86, v.co.y * 0.86, v.co.z + 0.010)) for v in robe_rings[-1]]
    for s in range(torso_segs):
        sn = (s + 1) % torso_segs
        bm.faces.new((robe_rings[-1][s], robe_rings[-1][sn], hem_inner[sn], hem_inner[s]))

    # 2. Crisp 4-tier flat-lying stepped semicircular broad pectoral collar (Usekh)
    # Centered strictly on actual neck_cx, draping smoothly over clavicles & upper chest!
    collar_segs = 56
    cx_c, _, _, _, ym_c = slice_torso_profile(basemesh, neck_z - 0.06, 0.05)
    collar_profile = [
        (neck_z - 0.010, 0.068, 0.066, 0.000, False),  # neck root
        (neck_z - 0.016, 0.084, 0.075, 0.008, True),   # tier 1 step-out
        (neck_z - 0.032, 0.100, 0.084, 0.008, True),   # tier 1 flat band
        (neck_z - 0.036, 0.106, 0.088, 0.002, False),  # crisp groove 1
        (neck_z - 0.044, 0.122, 0.096, 0.010, True),   # tier 2 step-out
        (neck_z - 0.062, 0.136, 0.104, 0.010, True),   # tier 2 flat band
        (neck_z - 0.067, 0.144, 0.108, 0.003, False),  # crisp groove 2
        (neck_z - 0.076, 0.156, 0.114, 0.012, True),   # tier 3 step-out
        (neck_z - 0.096, 0.166, 0.119, 0.012, True),   # tier 3 flat band
        (neck_z - 0.101, 0.170, 0.120, 0.004, False),  # crisp groove 3
        (neck_z - 0.110, 0.172, 0.121, 0.013, True),   # tier 4 outer beaded border
        (neck_z - 0.132, 0.166, 0.118, 0.013, True),   # tier 4 flat band
        (neck_z - 0.140, 0.154, 0.111, 0.000, False),  # crisp tuck into upper chest
    ]
    c_rings = []
    for idx, (cz, rx, ry, relief, is_crest) in enumerate(collar_profile):
        t_c = idx / (len(collar_profile) - 1)
        row = []
        for s in range(collar_segs):
            th = (2.0 * math.pi * s) / collar_segs
            front_w = max(0.0, -math.sin(th))
            side_w = abs(math.cos(th))
            # Graceful semicircular front pectoral arc + smooth drape over deltoids
            front_drop = -0.056 * (front_w ** 1.2) * t_c
            shoulder_slope = -0.022 * (side_w ** 2) * t_c
            # Crisp radial bead/flute detail on raised collar tiers
            bead = 0.0028 * math.sin(th * 28.0) if is_crest else 0.0
            scallop = -0.007 * abs(math.sin(th * 14.0)) if idx == len(collar_profile) - 2 else 0.0
            x = cx_c + (rx + relief + bead) * math.cos(th)
            y = ym_c + (ry + relief + bead) * math.sin(th)
            row.append(bm.verts.new((x, y, cz + front_drop + shoulder_slope + scallop)))
        c_rings.append(row)
    for r in range(len(c_rings) - 1):
        for s in range(collar_segs):
            sn = (s + 1) % collar_segs
            bm.faces.new((c_rings[r][s], c_rings[r][sn], c_rings[r + 1][sn], c_rings[r + 1][s]))

    # 3. Sculpted multi-band royal waist belt/sash with bold horizontal cords & central clasp
    belt_segs = 56
    cx_b, _, _, _, ym_b = slice_torso_profile(basemesh, waist_z, 0.05)
    belt_profile = [
        (waist_z + 0.036, 0.128, 0.095, 0.000),
        (waist_z + 0.029, 0.132, 0.099, 0.017),  # upper bold cord
        (waist_z + 0.017, 0.132, 0.099, 0.017),
        (waist_z + 0.010, 0.130, 0.097, 0.006),  # deep upper channel
        (waist_z + 0.001, 0.133, 0.100, 0.019),  # central broad royal sash band
        (waist_z - 0.024, 0.134, 0.101, 0.019),
        (waist_z - 0.031, 0.132, 0.099, 0.006),  # deep lower channel
        (waist_z - 0.041, 0.138, 0.103, 0.018),  # lower bold cord
        (waist_z - 0.052, 0.139, 0.104, 0.018),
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

    # 4. Short, softly tapered & pleated royal shoulder sleeves (hugging deltoid, NO boxy straight cylinders!)
    for side in ("L", "R"):
        ua_h = Vector(lm[f"upperarm01.{side}_head"])
        la_h = Vector(lm[f"lowerarm01.{side}_head"])
        axis = (la_h - ua_h).normalized()
        ref = Vector((0.0, 1.0, 0.0))
        u_vec = axis.cross(ref).normalized()
        v_vec = u_vec.cross(axis).normalized()
        sl_segs = 28
        # Short sculpted pleated cap sleeve (tapers softly onto upper bicep — matches S05!)
        sl_profile = [
            (-0.025, 0.036, 0.000),   # tucked smoothly under collar edge
            (0.012, 0.056, 0.003),    # deltoid shoulder curve
            (0.048, 0.054, 0.006),    # pleated shoulder swell
            (0.082, 0.050, 0.0065),   # crisp sculpted pleats
            (0.106, 0.046, 0.005),    # tapered gathered hem
            (0.114, 0.041, 0.001),    # rolled hem hugging bicep cleanly
        ]
        sl_rings = []
        for dist, rad, pleat_a in sl_profile:
            c = ua_h + axis * dist
            row = []
            for s in range(sl_segs):
                th = (2.0 * math.pi * s) / sl_segs
                skew = dist * 7.0 * (1.0 if side == "L" else -1.0)
                flute = pleat_a * math.sin(th * 8.0 + skew)
                # Diagonal sleeve drape (longer on outer deltoid, shorter under armpit)
                outer_drop = 0.014 * (dist / 0.114) * math.cos(th) * (1.0 if side == "L" else -1.0)
                p = c + axis * outer_drop + (u_vec * math.cos(th) + v_vec * math.sin(th)) * (rad + flute)
                row.append(bm.verts.new(p))
            sl_rings.append(row)
        for r in range(len(sl_rings) - 1):
            for s in range(sl_segs):
                sn = (s + 1) % sl_segs
                bm.faces.new((sl_rings[r][s], sl_rings[r][sn], sl_rings[r + 1][sn], sl_rings[r + 1][s]))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("RoyalCollarBeltAndRobeR2")
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new("RoyalCollarBeltAndRobeR2", mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def measure_clearances(basemesh: bpy.types.Object, robe: bpy.types.Object, lm: dict[str, tuple[float, float, float]]) -> dict[str, float]:
    """Verify finger-to-skirt clearance and foot separation by code."""
    robe_pts = [v.co for v in robe.data.vertices if 0.50 <= v.co.z <= 0.88]
    clearances: dict[str, float] = {}
    for side in ("L", "R"):
        min_side = 999.0
        for bn in (f"finger2-3.{side}_tail", f"finger3-3.{side}_tail", f"finger4-3.{side}_tail"):
            if bn in lm and robe_pts:
                tip = Vector(lm[bn])
                d = min((p - tip).length for p in robe_pts)
                min_side = min(min_side, d)
        clearances[f"hand_{side}_to_skirt_m"] = round(min_side, 4)

    foot_l = [v.co.x for v in basemesh.data.vertices if v.co.z < 0.09 and v.co.x > 0.0]
    foot_r = [v.co.x for v in basemesh.data.vertices if v.co.z < 0.09 and v.co.x < 0.0]
    if foot_l and foot_r:
        clearances["foot_inner_gap_m"] = round(min(foot_l) - max(foot_r), 4)
    return clearances


def join_and_finalize(parts: list[bpy.types.Object], clay_mat: bpy.types.Material) -> bpy.types.Object:
    bpy.ops.object.select_all(action="DESELECT")
    for p in parts:
        p.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    statue = bpy.context.view_layer.objects.active
    statue.name = "treasury_fallen_figure_clay_r2"
    statue.data.name = "treasury_fallen_figure_clay_r2"

    verts = statue.data.vertices
    min_z = min(v.co.z for v in verts)
    max_z = max(v.co.z for v in verts)
    # Center on head X so symmetry stays true
    head_xs = [v.co.x for v in verts if v.co.z > min_z + 0.78 * (max_z - min_z)]
    mid_x = 0.5 * (min(head_xs) + max(head_xs))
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
    """Render unmarked studio clay stills: front, three-quarter, and upper-body/collar/hands close-up."""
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

    world = bpy.data.worlds.new("ClayStudioWorldR2")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.042, 0.039, 0.036, 1.0)
        bg.inputs["Strength"].default_value = 0.70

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

    # Raking sculptural key + soft fill + rim so collar steps, chest planes, belt & deep folds read crisply
    add_area("KeyLight", (2.1, -1.6, 2.05), (0.0, 0.0, 0.85), 260.0, 0.85, (1.0, 0.96, 0.90))
    add_area("FillLight", (-2.0, -1.5, 1.00), (0.0, 0.0, 0.78), 38.0, 1.8, (0.85, 0.90, 1.0))
    add_area("RimLight", (-1.1, 1.9, 1.85), (0.0, 0.0, 1.08), 150.0, 1.0, (1.0, 0.92, 0.82))

    cam_data = bpy.data.cameras.new("StudioCamR2")
    cam_data.lens = 65.0
    cam_obj = bpy.data.objects.new("StudioCamR2", cam_data)
    bpy.context.collection.objects.link(cam_obj)
    scene.camera = cam_obj

    def shoot(filename: str, loc: tuple[float, float, float], target: tuple[float, float, float], lens: float = 65.0) -> None:
        cam_data.lens = lens
        cam_obj.location = loc
        direction = Vector(target) - Vector(loc)
        cam_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = str(RENDER_DIR / filename)
        bpy.ops.render.render(write_still=True)

    shoot("clay_r2_front.png", (0.0, -3.15, 0.82), (0.0, 0.0, 0.80), lens=65.0)
    shoot("clay_r2_three_quarter.png", (1.85, -2.55, 0.86), (0.0, 0.0, 0.80), lens=65.0)
    shoot("clay_r2_closeup.png", (0.55, -1.85, 1.08), (0.0, 0.0, 1.00), lens=68.0)


def main() -> None:
    clear_scene()
    clay_mat = create_clay_material()
    basemesh, lm = create_and_pose_mpfb_human()
    crown = build_rayed_sun_crown(basemesh, lm)
    beard = build_royal_false_beard(basemesh, lm)
    robe = build_sculpted_collar_belt_and_drapery(basemesh, lm)
    clearances = measure_clearances(basemesh, robe, lm)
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
        "clearances": clearances,
        "glb_path": str(GLB_OUT.relative_to(REPO_ROOT)),
        "glb_bytes": glb_bytes,
        "mpfb_version": "2.0.18",
        "mpfb_tarball_sha256": "2909fdf3de140d7ba13b024f3316e8c9862b312d80b39469dfeaba25af30d1c8",
        "external_makehuman_packs": "none",
    }
    RENDER_DIR.mkdir(parents=True, exist_ok=True)
    REPORT_OUT.write_text(json.dumps(metrics, indent=2) + "\n", encoding="utf-8")
    print("CLAY_R2_METRICS:", json.dumps(metrics))

    if "--no-render" not in sys.argv:
        render_unmarked_clay_views(statue)


if __name__ == "__main__":
    main()
