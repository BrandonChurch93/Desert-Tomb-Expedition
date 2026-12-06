"""Build the Round 3 fallen gold treasury figure from pinned CC0 MPFB v2.0.18.

Preserves Round 1 (build_treasury_figure.py, treasury_statue_clay.glb) and
Round 2 (build_treasury_figure_r2.py, treasury_statue_clay_r2.glb) untouched.

Provenance:
- Base human mesh & default rig: MPFB v2.0.18 (mpfb2-v2.0.18.tar.gz,
  sha256 2909fdf3de140d7ba13b024f3316e8c9862b312d80b39469dfeaba25af30d1c8),
  CC0 1.0 assets, zero external MakeHuman asset packs.
- Round 3 refinements (guided by S05, kit/04-LOOK.md, and R2 critique):
  1. Believable physical load path: slight natural forward head/neck nod so the
     UPPER BACK / LEFT-REAR SHOULDER (not a crown ray) makes true zero-gap contact
     against the carved north wall (z = -42.2500 m), while the downhill right ankle
     is angled so the ENTIRE right sole sits planted flush on the limestone floor
     (y = -3.5000 m) taking gravity load.
  2. Gravity-shaped cloth in the final leaning pose: anatomical hip curve, gentle
     downhill gravity sag toward vertical, deep asymmetric diagonal/vertical grouped
     drapery folds, and a crisp solid hem lip with split underside normals (eliminates
     the dark normal-averaging dent along the hem).
  3. Asymmetric gravity-weighted shoulders and crisp, tailored pleated sleeve cuffs.
  4. Hand-forged, organically irregular 11-rayed sun crown (varied ray angles, lengths,
     widths, and slight ancient weathering — no machine-regular radial fan).
  5. Localized antique gold finish mask baked cleanly into vertex colors (COLOR_0):
     burnished yellow-gold on raised crests/collar/belt/crown, slightly cooler dusty
     patina in deep drapery troughs, collar grooves, and upward dust ledges. Ignored
     in clay mode (vertexColors=false) and enabled in the satin gold PBR trial.

Usage:
  .tools/blender-4.5.17-linux-x64/blender --background --python \
      pipeline/blender/treasury/build_treasury_figure_r3.py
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
GLB_OUT = REPO_ROOT / "public" / "assets" / "pillars_treasury" / "treasury_fallen_figure.glb"
RENDER_DIR = REPO_ROOT / "out" / "work" / "treasury_figure_r4" / "art_renders"
REPORT_OUT = RENDER_DIR / "clay_r4_metrics.json"

TARGET_STATURE_M = 1.600
CROWN_HEIGHT_ABOVE_HEAD_M = 0.175


def clear_scene() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)


def set_active_only(obj: bpy.types.Object) -> None:
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj


def create_clay_material() -> bpy.types.Material:
    mat = bpy.data.materials.new(name="TreasuryFigureClayR3")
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
    """Create CC0 MPFB v2.0.18 male royal base with gravity-weighted shoulders, arms, forward head nod, and planted weight-bearing right sole."""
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

    # Slight forward neck/head nod (+X bends forward toward -Y) so the UPPER BACK / SCAPULA
    # makes true flush contact with the carved wall instead of balancing on a crown spike!
    rot_bone("neck01", 6.0, 0.0, 0.0)
    rot_bone("head", 8.0, 0.0, 0.0)

    # Asymmetric gravity-weighted shoulders & arms for +24 deg lean toward viewer's left (-X):
    # Downhill (.R) shoulder drops gently with gravity; arm hangs naturally clear of hip/skirt.
    # Uphill (.L) shoulder holds firmer against wall support; arm rests slightly forward/down clear of skirt.
    rot_bone("clavicle.R", 1.5, 0.0, 7.5)          # downhill shoulder drop
    rot_bone("upperarm01.R", 3.0, 5.0, 31.0)       # gravity hang clear of skirt
    rot_bone("lowerarm01.R", -14.0, -7.0, 5.0)
    rot_bone("wrist.R", -10.0, -9.0, 12.0)

    rot_bone("clavicle.L", -1.5, 0.0, -5.0)        # uphill shoulder firmer against wall lean
    rot_bone("upperarm01.L", 8.5, -6.0, -39.0)     # rests slightly closer along uphill torso
    rot_bone("lowerarm01.L", -21.0, 12.0, -4.0)
    rot_bone("wrist.L", -6.0, 14.0, -9.0)

    # Relaxed, subtly asymmetric articulated fingers (clearly separated from skirt)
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

    # Dignified stance with PLANTED weight-bearing right foot (foot.R angled to sit flat on floor under +24 deg roll & -16 deg pitch!)
    rot_bone("thigh01.L", 0.0, 0.0, -2.0)
    rot_bone("thigh01.R", 0.0, 0.0, 2.0)
    rot_bone("calf01.L", 0.0, 0.0, 1.0)
    rot_bone("calf01.R", 0.0, 0.0, -1.0)
    # Plant right sole flat onto floor under the final diagonal lean!
    rot_bone("foot.R", 12.0, -8.0, -20.0)
    # Left foot relaxes slightly downward with gravity beside right foot
    rot_bone("foot.L", 8.0, 4.0, -10.0)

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

    verts = basemesh.data.vertices
    min_z = min(v.co.z for v in verts)
    max_z = max(v.co.z for v in verts)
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

    # Sculpted eyeballs tucked behind MPFB eyelids
    bm_eyes = bmesh.new()
    bm_eyes.from_mesh(basemesh.data)
    eye_z = head_top_z - 0.095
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
    """Delete ONLY hidden internal trunk/leg faces strictly inside the robe; protect arms, hands, shoulders, head, feet."""
    neck_z = lm.get("neck01_head", (0.0, 0.0, 1.18))[2]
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
        if 0.11 <= c.z <= (neck_z - 0.085) and abs(c.x) < 0.145:
            hidden.append(f)
    if hidden:
        bmesh.ops.delete(bm, geom=hidden, context="FACES")
    bm.to_mesh(basemesh.data)
    bm.free()
    basemesh.data.update()


def slice_torso_profile(basemesh: bpy.types.Object, z_level: float, band: float = 0.035) -> tuple[float, float, float, float, float]:
    pts = [
        v.co
        for v in basemesh.data.vertices
        if abs(v.co.z - z_level) <= band and abs(v.co.x) < 0.13 and v.co.y > -0.15
    ]
    if not pts:
        return (0.0, 0.115, -0.085, 0.085, 0.0)
    cx = 0.5 * (min(p.x for p in pts) + max(p.x for p in pts))
    hx = 0.5 * (max(p.x for p in pts) - min(p.x for p in pts))
    yf = max(min(p.y for p in pts), -0.13)
    yb = min(max(p.y for p in pts), 0.12)
    return (cx, hx, yf, yb, 0.5 * (yf + yb))


def build_hand_forged_sun_crown(basemesh: bpy.types.Object, lm: dict[str, tuple[float, float, float]]) -> bpy.types.Object:
    """Build flush-seated royal skullcap, hand-hammered diadem, coronal crest, and organically varied hand-forged 11 solar rays."""
    _, _, head_top_z = lm["head_center"]

    brow_z = head_top_z - 0.068
    cap_pts = [v.co for v in basemesh.data.vertices if v.co.z >= brow_z - 0.015]
    cx = 0.5 * (min(p.x for p in cap_pts) + max(p.x for p in cap_pts))
    rx = 0.5 * (max(p.x for p in cap_pts) - min(p.x for p in cap_pts)) * 1.05
    ry_f = min(p.y for p in cap_pts)
    ry_b = max(p.y for p in cap_pts)
    cy = 0.5 * (ry_f + ry_b)
    ry = 0.5 * (ry_b - ry_f) * 1.06

    bm = bmesh.new()

    # 1. Close-fitting royal skullcap dome
    rings = 8
    segs = 32
    cap_base_z = brow_z
    cap_h = (head_top_z + 0.013) - cap_base_z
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

    # 2. Hand-hammered double-beaded royal diadem fillet band (subtle hammered irregularity)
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
            hammer = 1.0 + 0.015 * math.sin(th * 5.0 + 0.7) + 0.010 * math.cos(th * 11.0 - 0.4)
            x = cx + rx * rs * hammer * math.cos(th)
            y = cy + ry * rs * hammer * math.sin(th)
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

    # 4. Solid coronal crest arch seated forward-of-back into skullcap (zero floating gap, stays clear of wall!)
    ray_pivot_y = cy - ry * 0.22
    ray_pivot_z = cap_base_z + cap_h * 0.42
    arch_segs = 24
    arch_r_in = 0.040
    arch_r_out = 0.066
    arch_d = 0.011
    arch_rings = []
    for i in range(arch_segs + 1):
        ang = math.radians(-80.0 + 160.0 * (i / arch_segs))
        dv = Vector((math.sin(ang), -0.06 * math.cos(ang), math.cos(ang))).normalized()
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

    # 5. Eleven HAND-FORGED ancient solar rays — distinct organic irregularity in angle, length, width, and weathered bend!
    # (angle_deg, len_scale, width_scale, tip_bend_x, tip_bend_y, tip_blunt)
    ray_specs = [
        (-75.5, 0.56, 0.84, -0.008, -0.006, 0.0030),  # 0: outer downhill, shorter & weathered
        (-61.0, 0.78, 0.96, -0.003, -0.003, 0.0018),  # 1
        (-45.5, 0.88, 1.10,  0.005, -0.004, 0.0015),  # 2: broader hand-forged ray
        (-30.5, 0.74, 0.86, -0.007, -0.007, 0.0035),  # 3: noticeably shortened/chipped ancient ray
        (-14.5, 0.95, 1.04,  0.002, -0.003, 0.0012),  # 4
        (  1.2, 1.00, 1.18, -0.001, -0.005, 0.0014),  # 5: central tall solar spire (slight off-center forge)
        ( 16.5, 0.86, 0.92,  0.004, -0.004, 0.0020),  # 6
        ( 31.0, 0.93, 1.08, -0.004, -0.003, 0.0015),  # 7: tall hand-beaten ray
        ( 47.5, 0.68, 0.85,  0.009, -0.008, 0.0038),  # 8: bent & shortened by age
        ( 62.5, 0.81, 0.98,  0.003, -0.004, 0.0022),  # 9
        ( 77.0, 0.60, 0.82,  0.006, -0.005, 0.0032),  # 10: outer uphill
    ]
    base_r = 0.048
    max_len = TARGET_STATURE_M - (ray_pivot_z + base_r)
    for ang_deg, l_scale, w_scale, bx, by, blunt in ray_specs:
        angle = math.radians(ang_deg)
        ray_len = max_len * l_scale
        # Tilt rays gently forward (-Y) so crown clears wall cleanly behind upper back
        dir_v = Vector((math.sin(angle), -0.10 * math.cos(angle), math.cos(angle))).normalized()
        side_v = Vector((math.cos(angle), 0.0, -math.sin(angle))).normalized()
        front_v = dir_v.cross(side_v).normalized()

        p_base = Vector((cx, ray_pivot_y, ray_pivot_z)) + dir_v * base_r
        p_mid = p_base + dir_v * (ray_len * 0.48) + Vector((bx * 0.35, by * 0.35, 0.0))
        p_tip = p_base + dir_v * ray_len + Vector((bx, by, 0.0))

        w_base, d_base = 0.0145 * w_scale, 0.0095
        w_mid, d_mid = 0.0086 * w_scale, 0.0058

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
        if blunt > 0.0022:
            # Slightly weathered/blunted hand-forged tip cap
            vt_ring = [
                bm.verts.new(p_tip + side_v * blunt),
                bm.verts.new(p_tip + front_v * (blunt * 0.7)),
                bm.verts.new(p_tip - side_v * blunt),
                bm.verts.new(p_tip - front_v * (blunt * 0.7)),
            ]
            for k in range(4):
                kn = (k + 1) % 4
                bm.faces.new((vb[k], vb[kn], vm[kn], vm[k]))
                bm.faces.new((vm[k], vm[kn], vt_ring[kn], vt_ring[k]))
            bm.faces.new((vt_ring[0], vt_ring[1], vt_ring[2], vt_ring[3]))
        else:
            vt = bm.verts.new(p_tip)
            for k in range(4):
                kn = (k + 1) % 4
                bm.faces.new((vb[k], vb[kn], vm[kn], vm[k]))
                bm.faces.new((vm[k], vm[kn], vt))
        bm.faces.new((vb[3], vb[2], vb[1], vb[0]))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("HandForgedSunCrownR3")
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new("HandForgedSunCrownR3", mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def build_royal_false_beard(basemesh: bpy.types.Object, lm: dict[str, tuple[float, float, float]]) -> bpy.types.Object:
    neck_z = lm["neck01_head"][2]
    head_cx, head_cy, head_top_z = lm["head_center"]

    chin_candidates = [
        v.co
        for v in basemesh.data.vertices
        if (neck_z + 0.035) <= v.co.z <= (head_top_z - 0.145)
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
    beard_len = 0.062
    rings = []
    for i in range(steps):
        t = i / (steps - 1)
        z = chin.z + 0.002 - beard_len * t
        ridge = 1.0 + 0.06 * math.sin(t * math.pi * 7.0)
        y_center = chin.y + 0.004 - 0.008 * (t ** 1.5)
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
    mesh = bpy.data.meshes.new("RoyalFalseBeardR3")
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new("RoyalFalseBeardR3", mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def build_gravity_draped_robe_and_collar(basemesh: bpy.types.Object, lm: dict[str, tuple[float, float, float]]) -> bpy.types.Object:
    """Build 4-tier broad collar, sculpted chest, multi-band belt, gravity-shaped hips/hem drapery (no dark hem dent!), and crisp asymmetric sleeves."""
    neck_z = lm["neck01_head"][2]
    chest_z = neck_z - 0.14
    waist_z = neck_z - 0.34
    hip_z = neck_z - 0.45
    ankle_z = 0.095

    bm = bmesh.new()

    # 1. Sculpted fitted tunic -> anatomical hip curve -> CRISP PLEATED ROYAL DRAPERY IN FINAL LEANED POSE
    torso_segs = 96
    z_levels = [
        neck_z - 0.022,       # 0: neck base
        neck_z - 0.060,       # 1: clavicle / shoulder slope
        neck_z - 0.115,       # 2: upper pectorals
        chest_z - 0.025,      # 3: lower pectorals
        chest_z - 0.085,      # 4: ribcage taper
        waist_z + 0.055,      # 5: upper waist
        waist_z + 0.015,      # 6: belt top
        waist_z - 0.020,      # 7: belt mid
        waist_z - 0.055,      # 8: belt bottom
        hip_z + 0.030,        # 9: upper hip swell
        hip_z - 0.030,        # 10: full hip curve
        0.61,                 # 11: upper thigh taper
        0.52,                 # 12: mid thigh
        0.43,                 # 13: knee break
        0.34,                 # 14: upper calf
        0.25,                 # 15: mid calf
        0.17,                 # 16: lower calf
        ankle_z + 0.018,      # 17: hem upper roll
        ankle_z,              # 18: crisp hem bottom edge
    ]
    cx_hip, _, _, _, ym_hip = slice_torso_profile(basemesh, hip_z, 0.05)
    robe_rings = []
    hem_center_x, hem_center_y = cx_hip, ym_hip
    for zi, zl in enumerate(z_levels):
        cx, hx, yf, yb, ym = slice_torso_profile(basemesh, zl, 0.04)
        # For the skirt (zi >= 9), anchor center to hip and explicitly measure leg bounds at zl so legs NEVER poke through!
        t_skirt = max(0.0, (zi - 8) / 10.0) if zi >= 9 else 0.0
        leg_min_x, leg_max_x = -0.14, 0.14
        leg_min_y, leg_max_y = ym_hip - 0.09, ym_hip + 0.09
        if zi >= 9:
            cx = cx_hip
            ym = ym_hip
            # Exclude arms/hands (which sit forward at y < -0.11 or wide at |x| > 0.185 above z = 0.50)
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

        # Gentle gravity shift in the final leaned pose (+24 deg roll toward -X, -16 deg back pitch toward +Y)
        grav_dx = -0.020 * (t_skirt ** 1.35)
        grav_dy = +0.012 * (t_skirt ** 1.25)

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
        elif zi in (11, 12):
            t_th = 0.5 if zi == 11 else 1.0
            rx = 0.162 - 0.006 * t_th
            ry = 0.118 - 0.004 * t_th
        elif zi == 13:
            rx = 0.160
            ry = 0.116
        else:
            t_low = (zi - 13) / 5.0
            rx = 0.160 + 0.056 * (t_low ** 1.12)
            ry = 0.116 + 0.028 * (t_low ** 1.10)

        # Asymmetric uphill/downhill radii: cloth drapes taut over uphill (+X) leg (clearing it cleanly!)
        # and falls fuller & looser on the downhill (-X) side under gravity!
        # Keep zi == 9 smooth under the belt (no abrupt glute wing), then full enclosure below.
        if zi == 9:
            rx_pos = rx
            rx_neg = rx + 0.004
            ry_front = ry
            ry_back = min(max(ry, (leg_max_y - (ym + grav_dy)) + 0.010), 0.116)
        elif zi >= 10:
            rx_pos = max(rx * (1.0 - 0.02 * t_skirt), (leg_max_x - (cx + grav_dx)) + 0.026)
            rx_neg = max(rx * (1.0 + 0.12 * t_skirt), ((cx + grav_dx) - leg_min_x) + 0.032)
            ry_front = max(ry, ((ym + grav_dy) - leg_min_y) + 0.024)
            ry_back = min(max(ry, (leg_max_y - (ym + grav_dy)) + 0.020), 0.155)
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

            # Subtle upper-back shoulder blade contact pad (anatomical dorsal fullness so back/scapula rests squarely on wall!)
            back_pad = 0.012 * back_w if zi in (2, 3) else 0.0

            chest_relief = 0.0
            if zi in (2, 3):
                pec = (math.sin(2.0 * th) ** 2) * front_w
                chest_relief = 0.012 * pec - 0.005 * (front_w ** 4) * (1.0 - side_w)
            elif zi in (4, 5):
                phase = (th + 0.5 * math.pi) * 9.0 + (0.45 if zi == 5 else 0.0)
                chest_relief = 0.009 * math.cos(phase) * (0.45 + 0.55 * front_w)

            # Crisp royal pleated drapery flutes + raised central pleated lappet (zi >= 9) — breaks up smooth glossy glare!
            fold = 0.0
            hem_wave_z = 0.0
            if zi >= 9:
                # Angle u centered at front (-Y, th = -pi/2) wrapped smoothly to [-pi, pi]
                u = (th + 0.5 * math.pi + math.pi) % (2.0 * math.pi) - math.pi
                # Gentle diagonal gravity sweep toward downhill -X
                diag = 0.36 * (t_skirt ** 1.15)
                # Waist-to-hem ramp so pleats emerge crisply below the triple sash without pinching
                waist_ramp = min(1.0, (t_skirt / 0.16) ** 0.85)
                # Keep back subtle (preserves wall clearance) while front/sides carry bold S05 royal flutes
                vis_mask = 0.32 + 0.68 * (front_w ** 0.75 + 0.45 * side_w)
                vis_mask = min(1.0, vis_mask)
                # Broad sculptural gravity drape + crisp 14-fold royal pleats
                g_broad = 0.40 * math.cos(u * 5.0 + diag)
                g_pleat = 0.55 * math.cos(u * 14.0 + 0.45 * diag)
                # Central pleated royal apron / lappet panel down front center (matching S05)
                apron_env = math.exp(-((u / 0.42) ** 2))
                apron_panel = apron_env * (0.0085 + 0.0065 * math.cos(u * 26.0)) * waist_ramp
                knee_push = 0.006 * front_w * (math.cos(th * 2.0) ** 2) if zi in (12, 13, 14) else 0.0
                raw = g_broad + g_pleat
                # Crisp but non-pinching pleat profile
                smooth_f = math.copysign(abs(raw) ** 0.88, raw)
                fold_amp = (0.009 + 0.015 * (t_skirt ** 0.85)) * waist_ramp * vis_mask
                fold = fold_amp * smooth_f + apron_panel + knee_push
                if zi >= 17:
                    downhill_drop = -0.013 * max(0.0, -c_th)
                    hem_wave_z = downhill_drop + 0.006 * smooth_f

            rx_eff = rx_pos if c_th >= 0.0 else rx_neg
            ry_eff = ry_back if s_th >= 0.0 else ry_front
            x = cx + grav_dx + (rx_eff + fold * 0.85) * c_th
            y = ym + grav_dy + (ry_eff + chest_relief + back_pad + fold) * s_th
            row.append(bm.verts.new((x, y, zl + hem_wave_z)))
        robe_rings.append(row)

    for r in range(len(robe_rings) - 1):
        for s in range(torso_segs):
            sn = (s + 1) % torso_segs
            bm.faces.new((robe_rings[r][s], robe_rings[r][sn], robe_rings[r + 1][sn], robe_rings[r + 1][s]))

    # Clean, SEPARATE underside hem cap (duplicated outer edge vertices so normals NEVER average across the 90-deg hem turn -> ZERO DARK HEM DENT!)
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

    # 2. Crisp 4-tier flat-lying stepped semicircular broad pectoral collar (Usekh)
    collar_segs = 56
    cx_c, _, _, _, ym_c = slice_torso_profile(basemesh, neck_z - 0.06, 0.05)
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
    for idx, (cz, rx, ry, relief, is_crest) in enumerate(collar_profile):
        t_c = idx / (len(collar_profile) - 1)
        row = []
        for s in range(collar_segs):
            th = (2.0 * math.pi * s) / collar_segs
            front_w = max(0.0, -math.sin(th))
            side_w = abs(math.cos(th))
            # Subtle asymmetric gravity tilt on broad collar matching downhill right shoulder drop
            grav_tilt = -0.008 * math.cos(th) * t_c
            front_drop = -0.056 * (front_w ** 1.2) * t_c
            shoulder_slope = -0.022 * (side_w ** 2) * t_c
            bead = 0.0028 * math.sin(th * 28.0) if is_crest else 0.0
            scallop = -0.007 * abs(math.sin(th * 14.0)) if idx == len(collar_profile) - 2 else 0.0
            x = cx_c + (rx + relief + bead) * math.cos(th)
            y = ym_c + (ry + relief + bead) * math.sin(th)
            row.append(bm.verts.new((x, y, cz + front_drop + shoulder_slope + scallop + grav_tilt)))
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
        (waist_z + 0.029, 0.132, 0.099, 0.017),
        (waist_z + 0.017, 0.132, 0.099, 0.017),
        (waist_z + 0.010, 0.130, 0.097, 0.006),
        (waist_z + 0.001, 0.133, 0.100, 0.019),
        (waist_z - 0.024, 0.134, 0.101, 0.019),
        (waist_z - 0.031, 0.132, 0.099, 0.006),
        (waist_z - 0.041, 0.138, 0.103, 0.018),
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

    # 4. Asymmetric, gravity-shaped short pleated royal sleeves with CRISP folded cuff ends (split cuff return = zero dark smudge!)
    for side in ("L", "R"):
        ua_h = Vector(lm[f"upperarm01.{side}_head"])
        la_h = Vector(lm[f"lowerarm01.{side}_head"])
        axis = (la_h - ua_h).normalized()
        ref = Vector((0.0, 1.0, 0.0))
        u_vec = axis.cross(ref).normalized()
        v_vec = u_vec.cross(axis).normalized()
        sl_segs = 32
        # Downhill (.R) sleeve drapes slightly longer/softer under gravity; uphill (.L) sits slightly tighter
        len_s = 1.08 if side == "R" else 0.96
        sl_profile = [
            (-0.025, 0.036, 0.000),
            (0.012 * len_s, 0.056, 0.003),
            (0.048 * len_s, 0.055, 0.006),
            (0.082 * len_s, 0.051, 0.007),
            (0.104 * len_s, 0.048, 0.0055),
            (0.112 * len_s, 0.050, 0.003),   # raised tailored cuff band
            (0.120 * len_s, 0.049, 0.002),   # crisp cuff outer edge
        ]
        sl_rings = []
        for dist, rad, pleat_a in sl_profile:
            c = ua_h + axis * dist
            row = []
            for s in range(sl_segs):
                th = (2.0 * math.pi * s) / sl_segs
                # Asymmetric organic pleats (5-fold + 9-fold harmonic, not symmetric gear teeth)
                skew = dist * 7.5 * (1.0 if side == "L" else -1.0)
                flute = pleat_a * (0.65 * math.sin(th * 5.0 + skew) + 0.35 * math.cos(th * 9.0 - 0.5 * skew))
                outer_drop = 0.016 * (dist / (0.120 * len_s)) * math.cos(th) * (1.0 if side == "L" else -1.0)
                p = c + axis * outer_drop + (u_vec * math.cos(th) + v_vec * math.sin(th)) * (rad + flute)
                row.append(bm.verts.new(p))
            sl_rings.append(row)
        for r in range(len(sl_rings) - 1):
            for s in range(sl_segs):
                sn = (s + 1) % sl_segs
                bm.faces.new((sl_rings[r][s], sl_rings[r][sn], sl_rings[r + 1][sn], sl_rings[r + 1][s]))
        # Separate crisp cuff underside return (duplicated outer ring -> crisp edge highlight, zero dark smudge!)
        cuff_outer = [bm.verts.new(v.co.copy()) for v in sl_rings[-1]]
        cuff_inner = []
        c_end = ua_h + axis * (0.118 * len_s)
        for s in range(sl_segs):
            v_pos = sl_rings[-1][s].co
            radial = v_pos - c_end
            cuff_inner.append(bm.verts.new(c_end + radial * 0.78))
        for s in range(sl_segs):
            sn = (s + 1) % sl_segs
            bm.faces.new((cuff_outer[s], cuff_outer[sn], cuff_inner[sn], cuff_inner[s]))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("RoyalCollarBeltAndRobeR3")
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new("RoyalCollarBeltAndRobeR3", mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def bake_localized_gold_finish_vertex_colors(statue: bpy.types.Object) -> None:
    """Compute modest localized gold finish variation into COLOR_0 (ignored by clay, multiplied in satin gold PBR).

    - Brighter burnished yellow-gold (1.02–1.06) on raised crown rays, collar tiers, belt cords, and drapery ridges.
    - Subtly cooler/dustier antique patina (0.78–0.88) in deep drapery troughs, collar grooves, and upward dust ledges.
    """
    mesh = statue.data
    if "Col" in mesh.color_attributes:
        mesh.color_attributes.remove(mesh.color_attributes["Col"])
    col_attr = mesh.color_attributes.new(name="Col", type="BYTE_COLOR", domain="CORNER")

    verts = mesh.vertices
    # Compute local radial prominence for each vertex (roughness/crevice proxy)
    z_bins: dict[int, list[float]] = {}
    for v in verts:
        zb = int(round(v.co.z * 25.0))
        r = math.hypot(v.co.x, v.co.y)
        z_bins.setdefault(zb, []).append(r)
    z_med = {zb: sorted(rs)[len(rs) // 2] for zb, rs in z_bins.items()}

    v_colors: list[tuple[float, float, float, float]] = []
    for v in verts:
        zb = int(round(v.co.z * 25.0))
        r = math.hypot(v.co.x, v.co.y)
        med_r = z_med.get(zb, r)
        # Positive = raised crest/ridge, negative = recessed fold trough/groove
        prom = max(-0.04, min(0.04, r - med_r)) / 0.04
        # Upward-facing dust settling proxy (normal.z > 0.55 catches subtle pale dust)
        up_dust = max(0.0, (v.normal.z - 0.50) / 0.50)

        # Base neutral-bright factor (keeps overall yellow-gold true, crisp localized patina in skirt pleat grooves!)
        skirt_zone = 1.0 if (0.10 <= v.co.z <= 0.78) else 0.0
        prom_gain = 0.09 + 0.07 * skirt_zone
        val = 0.94 + prom_gain * prom - 0.06 * up_dust
        # Slight cool-yellow polish on crown & broad collar crests, slight dusty tarnish near hem
        hem_dust = max(0.0, (0.22 - v.co.z) / 0.22) * 0.10
        crown_glow = 0.05 if v.co.z > 1.32 else 0.0
        belt_pop = 0.04 if (0.76 <= v.co.z <= 0.88 and prom > 0.1) else 0.0

        r_c = max(0.62, min(1.0, val + crown_glow + belt_pop - hem_dust))
        g_c = max(0.64, min(1.0, val + 0.02 + crown_glow + belt_pop - hem_dust * 0.85))
        b_c = max(0.58, min(1.0, val - 0.03 + up_dust * 0.08 + hem_dust * 0.35))
        v_colors.append((r_c, g_c, b_c, 1.0))

    for poly in mesh.polygons:
        for li in poly.loop_indices:
            vi = mesh.loops[li].vertex_index
            col_attr.data[li].color = v_colors[vi]


def measure_clearances(basemesh: bpy.types.Object, robe: bpy.types.Object, lm: dict[str, tuple[float, float, float]]) -> dict[str, float]:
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
    statue.name = "treasury_fallen_figure_r4"
    statue.data.name = "treasury_fallen_figure_clay_r3"

    verts = statue.data.vertices
    min_z = min(v.co.z for v in verts)
    max_z = max(v.co.z for v in verts)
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

    bake_localized_gold_finish_vertex_colors(statue)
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
        export_vertex_color="ACTIVE",
        export_all_vertex_colors=True,
        export_materials="EXPORT",
    )


def render_unmarked_clay_views(statue: bpy.types.Object) -> None:
    """Render unmarked studio clay stills: front, three-quarter, and side-profile/lower-hem check."""
    RENDER_DIR.mkdir(parents=True, exist_ok=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 40
    scene.cycles.use_denoising = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.resolution_x = 900
    scene.render.resolution_y = 1350
    scene.render.resolution_percentage = 100
    scene.view_settings.view_transform = "AgX"

    world = bpy.data.worlds.new("ClayStudioWorldR3")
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

    add_area("KeyLight", (2.1, -1.6, 2.05), (0.0, 0.0, 0.85), 260.0, 0.85, (1.0, 0.96, 0.90))
    add_area("FillLight", (-2.0, -1.5, 1.00), (0.0, 0.0, 0.78), 38.0, 1.8, (0.85, 0.90, 1.0))
    add_area("RimLight", (-1.1, 1.9, 1.85), (0.0, 0.0, 1.08), 150.0, 1.0, (1.0, 0.92, 0.82))

    cam_data = bpy.data.cameras.new("StudioCamR3")
    cam_data.lens = 65.0
    cam_obj = bpy.data.objects.new("StudioCamR3", cam_data)
    bpy.context.collection.objects.link(cam_obj)
    scene.camera = cam_obj

    def shoot(filename: str, loc: tuple[float, float, float], target: tuple[float, float, float], lens: float = 65.0) -> None:
        cam_data.lens = lens
        cam_obj.location = loc
        direction = Vector(target) - Vector(loc)
        cam_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = str(RENDER_DIR / filename)
        bpy.ops.render.render(write_still=True)

    shoot("clay_r3_front.png", (0.0, -3.15, 0.82), (0.0, 0.0, 0.80), lens=65.0)
    shoot("clay_r3_three_quarter.png", (1.85, -2.55, 0.86), (0.0, 0.0, 0.80), lens=65.0)
    shoot("clay_r3_closeup.png", (0.55, -1.85, 1.08), (0.0, 0.0, 1.00), lens=68.0)


def main() -> None:
    clear_scene()
    clay_mat = create_clay_material()
    basemesh, lm = create_and_pose_mpfb_human()
    crown = build_hand_forged_sun_crown(basemesh, lm)
    beard = build_royal_false_beard(basemesh, lm)
    robe = build_gravity_draped_robe_and_collar(basemesh, lm)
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
    print("CLAY_R3_METRICS:", json.dumps(metrics))

    if "--no-render" not in sys.argv:
        render_unmarked_clay_views(statue)


if __name__ == "__main__":
    main()
