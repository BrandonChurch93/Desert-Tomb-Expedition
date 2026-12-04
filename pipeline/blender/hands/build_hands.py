"""Build First-Person Weathered Archaeologist Hands & Forearms from MPFB v2.0.18 CC0 base.

Addendum 007 Part B compliance:
  - Starts from MPFB v2.0.18 CC0 1.0 Universal human base mesh & game_engine rig.
  - Filters strictly to the `body` vertex group (excluding all HelperGeometry / JointCubes)
    and tags MPFB's `fingernails` vertex group for realistic keratin nail shading.
  - Extracts left and right forearms + hands (17 bones per hand: lowerarm, hand, 15 finger bones),
    aligned into the exact canonical local coordinate space of src/hands/models.ts:
      Blender +X -> Three.js +X  (right hand thumb on -X, left hand thumb on +X)
      Blender +Z -> Three.js +Y  (dorsal / back of hand up, palm down)
      Blender +Y -> Three.js -Z  (fingers pointing forward, forearm extending along -Y / Three +Z)
      Wrist (hand.head) at Blender (0, -0.025, 0) -> Three (0, 0, +0.025)
      Tool grip pocket centered around Blender (0, +0.056, -0.032) -> Three (0, -0.032, -0.056)
  - Adds sculpted rolled-up dusty khaki/linen field shirt sleeve cuff + worn dark-brown leather
    wrist wrap/strap with aged brass buckle & studs, fitted to the MPFB forearm via BVH raycast.
  - Bakes shared 2048x2048 PBR maps (hands_albedo.png, hands_normal.png, hands_orm.png) in Cycles.
  - Exports public/assets/hands/hand_left.glb, hand_right.glb, and manifest.json.
  - Renders unmarked 2720x1530 Cycles clay and beauty stills into out/work/hands/.
"""

import json
import math
import os

import bmesh
import bpy
import numpy as np
from mathutils import Euler, Matrix, Quaternion, Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
OUT_ASSETS = os.path.join(REPO_ROOT, "public", "assets", "hands")
OUT_WORK = os.path.join(REPO_ROOT, "out", "work", "hands")
os.makedirs(OUT_ASSETS, exist_ok=True)
os.makedirs(OUT_WORK, exist_ok=True)

TEX_SIZE = 2048


def _clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def _create_mpfb_human():
    from bl_ext.user_default.mpfb.entities.objectproperties import HumanObjectProperties
    from bl_ext.user_default.mpfb.services.humanservice import HumanService
    from bl_ext.user_default.mpfb.services.rigservice import RigService
    from bl_ext.user_default.mpfb.services.targetservice import TargetService

    basemesh = HumanService.create_human(
        mask_helpers=True,
        detailed_helpers=False,
        extra_vertex_groups=True,
        feet_on_ground=False,
        scale=0.1,
    )
    # Weathered adult archaeologist proportions (sturdy, anatomical hands & forearms)
    HumanObjectProperties.set_value("gender", 0.82, entity_reference=basemesh)
    HumanObjectProperties.set_value("age", 0.45, entity_reference=basemesh)
    HumanObjectProperties.set_value("muscle", 0.58, entity_reference=basemesh)
    HumanObjectProperties.set_value("weight", 0.46, entity_reference=basemesh)
    HumanObjectProperties.set_value("proportions", 0.50, entity_reference=basemesh)
    HumanObjectProperties.set_value("height", 0.50, entity_reference=basemesh)
    HumanObjectProperties.set_value("caucasian", 0.55, entity_reference=basemesh)
    HumanObjectProperties.set_value("african", 0.25, entity_reference=basemesh)
    HumanObjectProperties.set_value("asian", 0.20, entity_reference=basemesh)
    TargetService.reapply_macro_details(basemesh)

    rig = HumanService.add_builtin_rig(basemesh, "game_engine", import_weights=True)
    RigService.refit_existing_armature(rig, basemesh)
    bpy.context.view_layer.update()
    return basemesh, rig


def _side_bone_names(side):
    """Return ordered list of the 17 bone names for side ('l' or 'r')."""
    names = [f"lowerarm_{side}", f"hand_{side}"]
    for finger in ("thumb", "index", "middle", "ring", "pinky"):
        for seg in ("01", "02", "03"):
            names.append(f"{finger}_{seg}_{side}")
    return names


def _compute_canonical_transform(rig, side):
    """Compute rigid transform M mapping MPFB rest-pose hand+forearm into canonical Blender space.

    Canonical Blender space (exports via glTF Y-up to exact src/hands/models.ts space):
      +Y = forward from wrist toward middle knuckle (Three.js -Z)
      +X = lateral (right hand: index->pinky so thumb is -X; left hand: pinky->index so thumb is +X)
      +Z = dorsal / back of hand up (Three.js +Y), palm facing -Z (Three.js -Y)
      wrist (hand.head) -> (0.0, -0.025, 0.0)
    """
    b_hand = rig.data.bones[f"hand_{side}"]
    b_idx = rig.data.bones[f"index_01_{side}"]
    b_mid = rig.data.bones[f"middle_01_{side}"]
    b_pnk = rig.data.bones[f"pinky_01_{side}"]

    wrist = b_hand.head_local.copy()
    knuckle_mid = b_mid.head_local.copy()
    knuckle_idx = b_idx.head_local.copy()
    knuckle_pnk = b_pnk.head_local.copy()

    y_axis = (knuckle_mid - wrist).normalized()
    if side == "r":
        x_raw = knuckle_pnk - knuckle_idx
    else:
        x_raw = knuckle_idx - knuckle_pnk
    x_axis = (x_raw - y_axis * x_raw.dot(y_axis)).normalized()
    z_axis = x_axis.cross(y_axis).normalized()

    rot3 = Matrix((x_axis, y_axis, z_axis))
    rot4 = rot3.to_4x4()
    target_wrist = Vector((0.0, -0.025, 0.0))
    trans = target_wrist - (rot3 @ wrist)
    return Matrix.Translation(trans) @ rot4


def _build_trimmed_armature(rig, side, M, col):
    """Create a clean 17-bone Armature for one hand+forearm in canonical space."""
    keep_names = _side_bone_names(side)
    keep_set = set(keep_names)
    arm_data = bpy.data.armatures.new(f"hand_{side}_armature")
    arm_obj = bpy.data.objects.new(f"hand_{side}_rig", arm_data)
    col.objects.link(arm_obj)

    bpy.context.view_layer.objects.active = arm_obj
    arm_obj.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")

    eb_map = {}
    for bn in keep_names:
        src = rig.data.bones[bn]
        eb = arm_data.edit_bones.new(bn)
        eb.head = M @ src.head_local
        eb.tail = M @ src.tail_local
        src_mat_c = M.to_3x3() @ src.matrix_local.to_3x3()
        eb.align_roll(src_mat_c.col[2])
        eb_map[bn] = eb

    for bn in keep_names:
        src = rig.data.bones[bn]
        if src.parent and src.parent.name in keep_set:
            eb_map[bn].parent = eb_map[src.parent.name]
            eb_map[bn].use_connect = (eb_map[bn].head - eb_map[src.parent.name].tail).length < 1e-4

    bpy.ops.object.mode_set(mode="OBJECT")
    arm_obj.select_set(False)
    return arm_obj


def _extract_hand_mesh(basemesh, side, M, col):
    """Extract clean shape-key-evaluated MPFB `body` forearm+hand polygons (zero helpers!) into canonical space."""
    keep_names = _side_bone_names(side)
    keep_set = set(keep_names)
    vg_idx_to_name = {vg.index: vg.name for vg in basemesh.vertex_groups}

    # Evaluate shape keys (TargetService macro details) while keeping Armature & Mask modifiers disabled
    # so vertex indices match basemesh.data.vertices 1:1 and match rig.data.bones to < 0.1 mm!
    saved_mod_states = [(m, m.show_viewport) for m in basemesh.modifiers]
    for m in basemesh.modifiers:
        m.show_viewport = False
    bpy.context.view_layer.update()
    depsgraph = bpy.context.evaluated_depsgraph_get()
    eval_obj = basemesh.evaluated_get(depsgraph)
    eval_mesh = eval_obj.to_mesh()

    src_verts = basemesh.data.vertices
    eval_verts = eval_mesh.vertices
    src_polys = basemesh.data.polygons
    src_uv = basemesh.data.uv_layers.active.data

    # Strictly filter to MPFB `body` vertices (removes 100% of HelperGeometry and JointCubes!)
    body_v = set()
    nail_v = set()
    for v in src_verts:
        for g in v.groups:
            gname = vg_idx_to_name.get(g.group)
            if gname == "body" and g.weight > 0.5:
                body_v.add(v.index)
            elif gname == "fingernails" and g.weight > 0.5:
                nail_v.add(v.index)

    valid_v = set()
    canon_co = {}
    for v in src_verts:
        if v.index not in body_v:
            continue
        w_keep = sum(g.weight for g in v.groups if vg_idx_to_name.get(g.group) in keep_set)
        if w_keep > 0.25:
            co_c = M @ eval_verts[v.index].co
            if co_c.y >= -0.270:
                valid_v.add(v.index)
                canon_co[v.index] = co_c

    eval_obj.to_mesh_clear()
    for m, st in saved_mod_states:
        m.show_viewport = st
    bpy.context.view_layer.update()

    kept_polys = [p for p in src_polys if all(vi in valid_v for vi in p.vertices)]
    used_v = sorted({vi for p in kept_polys for vi in p.vertices})
    old_to_new = {old: i for i, old in enumerate(used_v)}

    # Source UV bounds for right hand; left hand UVs will be mirror-copied from right hand for 1:1 atlas sharing
    u_min, u_max, v_min, v_max = 1e9, -1e9, 1e9, -1e9
    for p in kept_polys:
        for li in p.loop_indices:
            uv = src_uv[li].uv
            u_min = min(u_min, uv.x)
            u_max = max(u_max, uv.x)
            v_min = min(v_min, uv.y)
            v_max = max(v_max, uv.y)
    du = max(u_max - u_min, 1e-5)
    dv = max(v_max - v_min, 1e-5)

    mesh_data = bpy.data.meshes.new(f"hand_{side}_mesh")
    new_verts = [canon_co[vi] for vi in used_v]
    new_faces = [[old_to_new[vi] for vi in p.vertices] for p in kept_polys]
    mesh_data.from_pydata(new_verts, [], new_faces)
    mesh_data.update()

    # Smooth shading & reserve 5 material slots BEFORE assigning material_index so to_mesh() never clamps them
    for slot_idx in range(5):
        mesh_data.materials.append(None)
    for p_idx, src_p in enumerate(kept_polys):
        dst_p = mesh_data.polygons[p_idx]
        dst_p.use_smooth = True
        if all(vi in nail_v for vi in src_p.vertices):
            dst_p.material_index = 4
        else:
            dst_p.material_index = 0

    uv_layer = mesh_data.uv_layers.new(name="UVMap")
    for p_idx, src_p in enumerate(kept_polys):
        dst_p = mesh_data.polygons[p_idx]
        for k, src_li in enumerate(src_p.loop_indices):
            dst_li = dst_p.loop_indices[k]
            uv = src_uv[src_li].uv
            un = (uv.x - u_min) / du
            vn = (uv.y - v_min) / dv
            uv_layer.data[dst_li].uv = (0.02 + un * 0.52, 0.02 + vn * 0.96)

    obj = bpy.data.objects.new(f"hand_{side}", mesh_data)
    col.objects.link(obj)

    # Recreate the 17 vertex groups with normalized weights
    vg_map = {bn: obj.vertex_groups.new(name=bn) for bn in keep_names}
    for old_vi in used_v:
        new_vi = old_to_new[old_vi]
        v = src_verts[old_vi]
        weights = {}
        total = 0.0
        for g in v.groups:
            name = vg_idx_to_name.get(g.group)
            if name in keep_set and g.weight > 1e-5:
                weights[name] = g.weight
                total += g.weight
        if total <= 1e-5:
            vg_map[f"lowerarm_{side}"].add([new_vi], 1.0, "REPLACE")
        else:
            for name, w in weights.items():
                vg_map[name].add([new_vi], w / total, "REPLACE")

    # Smooth silhouette pass: 1 Catmull-Clark subdivision level on the MPFB hand/forearm skin
    # (preserves all 17 vertex groups and UVs cleanly while eliminating polygonal finger/knuckle faceting)
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    sub = obj.modifiers.new(name="SmoothHandSubsurf", type="SUBSURF")
    sub.subdivision_type = "CATMULL_CLARK"
    sub.levels = 1
    sub.render_levels = 1
    sub.uv_smooth = "PRESERVE_BOUNDARIES"
    bpy.ops.object.modifier_apply(modifier=sub.name)

    return obj


def _mirror_uvs_from_right_to_left(right_obj, left_obj):
    """Copy exact skin+nail UV coordinates from hand_right onto hand_left via mirrored canonical (-x, y, z)."""
    r_mesh = right_obj.data
    l_mesh = left_obj.data
    r_uv = r_mesh.uv_layers.active.data
    l_uv = l_mesh.uv_layers.active.data

    # Build vertex -> average UV lookup on right hand (and per-loop via KDTree on mirrored face-center + vertex)
    kd = KDTree(len(r_mesh.polygons))
    for i, p in enumerate(r_mesh.polygons):
        kd.insert(p.center, i)
    kd.balance()

    for lp in l_mesh.polygons:
        mc = Vector((-lp.center.x, lp.center.y, lp.center.z))
        _, r_pidx, _ = kd.find(mc)
        rp = r_mesh.polygons[r_pidx]
        # Match each loop vertex of lp to nearest mirrored vertex of rp
        r_vcoords = [r_mesh.vertices[vi].co for vi in rp.vertices]
        r_uvs = [r_uv[li].uv for li in rp.loop_indices]
        for k, vi in enumerate(lp.vertices):
            lv = l_mesh.vertices[vi].co
            mv = Vector((-lv.x, lv.y, lv.z))
            best_j = min(range(len(r_vcoords)), key=lambda j: (r_vcoords[j] - mv).length_squared)
            l_uv[lp.loop_indices[k]].uv = r_uvs[best_j]


def _sample_forearm_ring(bvh, y_val, n_segs=32, radial_offset=0.003, center_x=0.0, center_z=0.0):
    """Sample the actual MPFB forearm cross-section at y_val via inward radial BVH raycast."""
    radii = []
    for i in range(n_segs):
        a = 2.0 * math.pi * i / n_segs
        dir_out = Vector((math.cos(a), 0.0, math.sin(a)))
        origin = Vector((center_x, y_val, center_z)) + dir_out * 0.14
        hit, _, _, _ = bvh.ray_cast(origin, -dir_out, 0.14)
        if hit is not None:
            r = math.hypot(hit.x - center_x, hit.z - center_z)
            radii.append(r)
        else:
            radii.append(0.034)

    n = len(radii)
    pts = []
    for i in range(n):
        r_avg = (
            0.20 * radii[(i - 2) % n]
            + 0.25 * radii[(i - 1) % n]
            + 0.30 * radii[i]
            + 0.25 * radii[(i + 1) % n]
        )
        r = max(0.022, r_avg + radial_offset)
        a = 2.0 * math.pi * i / n
        pts.append(Vector((center_x + math.cos(a) * r, y_val, center_z + math.sin(a) * r)))
    return pts


def _add_forearm_apparel(hand_obj, side):
    """Add rolled-up dusty khaki linen field shirt sleeve cuff + worn leather wrist wrap + brass buckle."""
    bm_src = bmesh.new()
    bm_src.from_mesh(hand_obj.data)
    bm_src.verts.ensure_lookup_table()
    bvh = BVHTree.FromBMesh(bm_src)

    forearm_verts = [v.co for v in bm_src.verts if -0.26 <= v.co.y <= -0.05]
    if forearm_verts:
        w_vs = [v for v in forearm_verts if v.y > -0.10] or forearm_verts
        e_vs = [v for v in forearm_verts if v.y < -0.18] or forearm_verts
        cx_w = sum(v.x for v in w_vs) / len(w_vs)
        cz_w = sum(v.z for v in w_vs) / len(w_vs)
        cx_e = sum(v.x for v in e_vs) / len(e_vs)
        cz_e = sum(v.z for v in e_vs) / len(e_vs)
    else:
        cx_w, cz_w, cx_e, cz_e = 0.0, 0.0, 0.0, 0.0

    def center_at(y_val):
        t = max(0.0, min(1.0, (-0.06 - y_val) / 0.16))
        return cx_w * (1.0 - t) + cx_e * t, cz_w * (1.0 - t) + cz_e * t

    bm_add = bmesh.new()
    uv_lay = bm_add.loops.layers.uv.new("UVMap")
    n_segs = 32
    sgn = 1.0 if side == "r" else -1.0

    def add_loft_with_uv(rings, u0, u1, v0, v1, mat_idx=1, cap_start=False):
        v_rings = [[bm_add.verts.new(p) for p in ring] for ring in rings]
        n_r = len(v_rings[0])
        n_y = len(v_rings)
        for iy in range(n_y - 1):
            r0, r1 = v_rings[iy], v_rings[iy + 1]
            va = v0 + (v1 - v0) * (iy / (n_y - 1))
            vb = v0 + (v1 - v0) * ((iy + 1) / (n_y - 1))
            for i in range(n_r):
                j = (i + 1) % n_r
                ua = u0 + (u1 - u0) * (i / n_r)
                ub = u0 + (u1 - u0) * ((i + 1) / n_r)
                f = bm_add.faces.new((r0[i], r0[j], r1[j], r1[i]))
                f.smooth = True
                f.material_index = mat_idx
                f.loops[0][uv_lay].uv = (ua, va)
                f.loops[1][uv_lay].uv = (ub, va)
                f.loops[2][uv_lay].uv = (ub, vb)
                f.loops[3][uv_lay].uv = (ua, vb)
        if cap_start:
            f = bm_add.faces.new(list(reversed(v_rings[0])))
            f.material_index = mat_idx
            for lp in f.loops:
                lp[uv_lay].uv = (0.5 * (u0 + u1), v0)

    # 1. ROLLED-UP DUSTY KHAKI LINEN FIELD SHIRT SLEEVE & FOLDED CUFF (u=[0.58, 0.98], v=[0.55, 0.98])
    cuff_profile = [
        (-0.275, 0.0085),
        (-0.245, 0.0098),
        (-0.215, 0.0082),
        (-0.185, 0.0094),
        (-0.158, 0.0076),
        (-0.146, 0.0122),
        (-0.132, 0.0152),
        (-0.118, 0.0148),
        (-0.109, 0.0112),
        (-0.108, 0.0022),
        (-0.124, -0.0015),
    ]
    cuff_rings = []
    for idx_y, (yv, rad_off) in enumerate(cuff_profile):
        cx, cz = center_at(yv)
        ring = _sample_forearm_ring(bvh, max(-0.262, yv), n_segs=n_segs, radial_offset=rad_off, center_x=cx, center_z=cz)
        out_ring = []
        for i, pt in enumerate(ring):
            a = 2.0 * math.pi * i / n_segs
            fold = 0.0017 * math.sin(a * 5.0 + yv * 35.0) + 0.0011 * math.cos(a * 9.0 - yv * 22.0)
            if idx_y >= len(cuff_profile) - 2:
                fold *= 0.2
            d = Vector((pt.x - cx, 0.0, pt.z - cz))
            if d.length > 1e-5:
                pt = pt + d.normalized() * fold
            out_ring.append(pt)
        cuff_rings.append(out_ring)
    add_loft_with_uv(cuff_rings, 0.58, 0.98, 0.55, 0.98, mat_idx=1, cap_start=True)

    # 2. WORN DARK-BROWN LEATHER WRIST WRAP / STRAP (two overlapping bands seated flush on wrist skin)
    strap_profile = [
        (-0.100, -0.0022),
        (-0.097,  0.0028),
        (-0.085,  0.0034),
        (-0.074,  0.0029),
        (-0.071,  0.0014),
        (-0.068,  0.0032),
        (-0.056,  0.0035),
        (-0.045,  0.0027),
        (-0.042, -0.0022),
    ]
    strap_rings = []
    for yv, rad_off in strap_profile:
        cx, cz = center_at(yv)
        strap_rings.append(_sample_forearm_ring(bvh, yv, n_segs=n_segs, radial_offset=rad_off, center_x=cx, center_z=cz))
    add_loft_with_uv(strap_rings, 0.58, 0.98, 0.19, 0.51, mat_idx=2, cap_start=False)

    # 3. AGED BRASS BUCKLE & STUDS on dorsal-outer wrist (u=[0.60, 0.96], v=[0.02, 0.15])
    cx_b, cz_b = center_at(-0.071)
    outer_dir = Vector((sgn * 0.52, 0.0, 0.854)).normalized()
    hit_b, _, _, _ = bvh.ray_cast(Vector((cx_b, -0.071, cz_b)) + outer_dir * 0.12, -outer_dir, 0.12)
    b_pos = (hit_b if hit_b is not None else Vector((cx_b, -0.071, cz_b)) + outer_dir * 0.032) + outer_dir * 0.0042
    t_dir = outer_dir.cross(Vector((0.0, 1.0, 0.0))).normalized()
    y_dir = Vector((0.0, 1.0, 0.0))

    def add_box(center, hx, hy, hz, mat_idx=3):
        bm_tmp = bmesh.new()
        bmesh.ops.create_cube(bm_tmp, size=1.0)
        basis = Matrix((
            (t_dir.x * hx * 2, y_dir.x * hy * 2, outer_dir.x * hz * 2, center.x),
            (t_dir.y * hx * 2, y_dir.y * hy * 2, outer_dir.y * hz * 2, center.y),
            (t_dir.z * hx * 2, y_dir.z * hy * 2, outer_dir.z * hz * 2, center.z),
            (0.0, 0.0, 0.0, 1.0),
        ))
        bmesh.ops.transform(bm_tmp, matrix=basis, verts=bm_tmp.verts)
        v_map = [bm_add.verts.new(v.co) for v in bm_tmp.verts]
        for f_src in bm_tmp.faces:
            f = bm_add.faces.new([v_map[v.index] for v in f_src.verts])
            f.smooth = False
            f.material_index = mat_idx
            for idx_lp, lp in enumerate(f.loops):
                lp[uv_lay].uv = (0.66 + 0.18 * (idx_lp in (1, 2)), 0.04 + 0.08 * (idx_lp in (2, 3)))
        bm_tmp.free()

    add_box(b_pos + y_dir * 0.011, 0.0085, 0.0020, 0.0018, mat_idx=3)
    add_box(b_pos - y_dir * 0.011, 0.0085, 0.0020, 0.0018, mat_idx=3)
    add_box(b_pos + t_dir * 0.0075, 0.0018, 0.0110, 0.0018, mat_idx=3)
    add_box(b_pos - t_dir * 0.0075, 0.0018, 0.0110, 0.0018, mat_idx=3)
    add_box(b_pos, 0.0014, 0.0105, 0.0016, mat_idx=3)
    add_box(b_pos + t_dir * 0.016, 0.0024, 0.0024, 0.0016, mat_idx=3)
    add_box(b_pos - t_dir * 0.016, 0.0024, 0.0024, 0.0016, mat_idx=3)

    # Merge apparel bmesh into hand_obj mesh, assigning all new verts 100% to lowerarm_{side}
    orig_v_count = len(hand_obj.data.vertices)
    bm_merged = bmesh.new()
    bm_merged.from_mesh(hand_obj.data)
    uv_dst = bm_merged.loops.layers.uv.active or bm_merged.loops.layers.uv.new("UVMap")

    bm_add.verts.index_update()
    add_v_map = [bm_merged.verts.new(v.co) for v in bm_add.verts]
    for f_src in bm_add.faces:
        f_dst = bm_merged.faces.new([add_v_map[v.index] for v in f_src.verts])
        f_dst.smooth = f_src.smooth
        f_dst.material_index = f_src.material_index
        for k, lp in enumerate(f_src.loops):
            f_dst.loops[k][uv_dst].uv = lp[uv_lay].uv

    while len(hand_obj.data.materials) < 5:
        hand_obj.data.materials.append(None)

    bm_merged.to_mesh(hand_obj.data)
    bm_merged.free()
    bm_add.free()
    bm_src.free()
    hand_obj.data.update()

    new_v_indices = list(range(orig_v_count, len(hand_obj.data.vertices)))
    hand_obj.vertex_groups[f"lowerarm_{side}"].add(new_v_indices, 1.0, "REPLACE")


def _mix_rgba(nt, blend_type="MIX", fac=0.5, col_a=(0.5, 0.5, 0.5, 1.0), col_b=(0.5, 0.5, 0.5, 1.0)):
    """Blender 4.5-safe RGBA Mix node helper (uses color socket indices 6, 7 and output 2)."""
    m = nt.nodes.new("ShaderNodeMix")
    m.data_type = "RGBA"
    m.blend_type = blend_type
    m.inputs[0].default_value = fac
    m.inputs[6].default_value = col_a
    m.inputs[7].default_value = col_b
    return m


def _create_procedural_bake_materials():
    """Build 5 procedural Cycles materials (0:Skin, 1:Linen Cuff, 2:Leather Wrap, 3:Brass, 4:Nails)."""
    mats = []

    # ---- 0: Weathered Sun-Tanned Archaeologist Skin (zero plastic shine) ----
    m_skin = bpy.data.materials.new("bake_skin")
    m_skin.use_nodes = True
    nt = m_skin.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Object"], sep.inputs["Vector"])

    # Dorsal (+Z) sun-tan factor
    map_z = nt.nodes.new("ShaderNodeMapRange")
    map_z.inputs["From Min"].default_value = -0.022
    map_z.inputs["From Max"].default_value = 0.020
    map_z.clamp = True
    nt.links.new(sep.outputs["Z"], map_z.inputs["Value"])

    mix_skin = _mix_rgba(
        nt,
        col_a=(0.165, 0.098, 0.064, 1.0),  # Palmar sun-tanned warm earth
        col_b=(0.088, 0.048, 0.032, 1.0),  # Deep dorsal sun-weathered dusty bronze (anti-torch-clip)
    )
    nt.links.new(map_z.outputs["Result"], mix_skin.inputs[0])

    # Subtle knuckle warmth + mottling & dorsal veins
    noise_macro = nt.nodes.new("ShaderNodeTexNoise")
    noise_macro.inputs["Scale"].default_value = 38.0
    noise_macro.inputs["Detail"].default_value = 9.0
    noise_macro.inputs["Roughness"].default_value = 0.68
    nt.links.new(tc.outputs["Object"], noise_macro.inputs["Vector"])

    mix_mottle = _mix_rgba(
        nt,
        col_a=(0.062, 0.034, 0.022, 1.0),  # Deeper sun-freckled / vein / tendon valley tone
        col_b=(0.135, 0.072, 0.044, 1.0),  # Warmer weathered knuckle highlight
    )
    nt.links.new(noise_macro.outputs["Fac"], mix_mottle.inputs[0])

    mix_var = _mix_rgba(nt, blend_type="MIX", fac=0.44)
    nt.links.new(mix_skin.outputs[2], mix_var.inputs[6])
    nt.links.new(mix_mottle.outputs[2], mix_var.inputs[7])

    # Deepened desert sand grime & crease shadowing via Cycles AO
    ao_node = nt.nodes.new("ShaderNodeAmbientOcclusion")
    ao_node.samples = 16
    ao_node.inputs["Distance"].default_value = 0.045

    inv_ao = nt.nodes.new("ShaderNodeMapRange")
    inv_ao.inputs["From Min"].default_value = 0.42
    inv_ao.inputs["From Max"].default_value = 0.97
    inv_ao.inputs["To Min"].default_value = 0.78
    inv_ao.inputs["To Max"].default_value = 0.0
    inv_ao.clamp = True
    nt.links.new(ao_node.outputs["AO"], inv_ao.inputs["Value"])

    # Multi-scale skin micro-detail: fine pores + knuckle creases + longitudinal dorsal tendons/veins
    noise_pores = nt.nodes.new("ShaderNodeTexNoise")
    noise_pores.inputs["Scale"].default_value = 280.0
    noise_pores.inputs["Detail"].default_value = 10.0
    noise_pores.inputs["Roughness"].default_value = 0.74
    nt.links.new(tc.outputs["Object"], noise_pores.inputs["Vector"])

    noise_crease = nt.nodes.new("ShaderNodeTexNoise")
    noise_crease.inputs["Scale"].default_value = 72.0
    noise_crease.inputs["Detail"].default_value = 8.0
    noise_crease.inputs["Roughness"].default_value = 0.65
    nt.links.new(tc.outputs["Object"], noise_crease.inputs["Vector"])

    vein_wave = nt.nodes.new("ShaderNodeTexWave")
    vein_wave.wave_type = "BANDS"
    vein_wave.bands_direction = "X"
    vein_wave.inputs["Scale"].default_value = 20.0
    vein_wave.inputs["Distortion"].default_value = 5.5
    vein_wave.inputs["Detail"].default_value = 4.0
    nt.links.new(tc.outputs["Object"], vein_wave.inputs["Vector"])

    # Subtle dorsal vein/tendon & crease albedo darkening so relief reads under direct torchlight
    vein_fac = nt.nodes.new("ShaderNodeMapRange")
    vein_fac.inputs["From Min"].default_value = 0.35
    vein_fac.inputs["From Max"].default_value = 0.85
    vein_fac.inputs["To Min"].default_value = 0.0
    vein_fac.inputs["To Max"].default_value = 0.32
    vein_fac.clamp = True
    nt.links.new(vein_wave.outputs["Fac"], vein_fac.inputs["Value"])

    mix_vein_col = _mix_rgba(nt, col_b=(0.048, 0.030, 0.024, 1.0))  # Subtle cool-umber dorsal veins & tendon troughs
    nt.links.new(vein_fac.outputs["Result"], mix_vein_col.inputs[0])
    nt.links.new(mix_var.outputs[2], mix_vein_col.inputs[6])

    mix_dust = _mix_rgba(nt, col_b=(0.045, 0.028, 0.017, 1.0))  # Gritty desert sand/soot in creases
    nt.links.new(inv_ao.outputs["Result"], mix_dust.inputs[0])
    nt.links.new(mix_vein_col.outputs[2], mix_dust.inputs[6])
    nt.links.new(mix_dust.outputs[2], bsdf.inputs["Base Color"])

    h_blend1 = nt.nodes.new("ShaderNodeMath")
    h_blend1.operation = "MULTIPLY_ADD"
    h_blend1.inputs[1].default_value = 0.62
    nt.links.new(noise_crease.outputs["Fac"], h_blend1.inputs[0])
    nt.links.new(noise_pores.outputs["Fac"], h_blend1.inputs[2])

    h_blend2 = nt.nodes.new("ShaderNodeMath")
    h_blend2.operation = "MULTIPLY_ADD"
    h_blend2.inputs[1].default_value = 0.48
    nt.links.new(vein_wave.outputs["Fac"], h_blend2.inputs[0])
    nt.links.new(h_blend1.outputs["Value"], h_blend2.inputs[2])

    # Matte weathered skin roughness: 0.79..0.85 (ZERO plastic shine under close torchlight)
    rough_map = nt.nodes.new("ShaderNodeMapRange")
    rough_map.inputs["From Min"].default_value = 0.2
    rough_map.inputs["From Max"].default_value = 0.8
    rough_map.inputs["To Min"].default_value = 0.79
    rough_map.inputs["To Max"].default_value = 0.85
    rough_map.clamp = True
    nt.links.new(noise_pores.outputs["Fac"], rough_map.inputs["Value"])
    nt.links.new(rough_map.outputs["Result"], bsdf.inputs["Roughness"])
    bsdf.inputs["Metallic"].default_value = 0.0

    bump_skin = nt.nodes.new("ShaderNodeBump")
    bump_skin.inputs["Strength"].default_value = 0.68
    bump_skin.inputs["Distance"].default_value = 0.0028
    nt.links.new(h_blend2.outputs["Value"], bump_skin.inputs["Height"])
    nt.links.new(bump_skin.outputs["Normal"], bsdf.inputs["Normal"])
    mats.append(m_skin)

    # ---- 1: Rolled Dusty Khaki Linen Field Shirt Cuff ----
    m_cuff = bpy.data.materials.new("bake_linen_cuff")
    m_cuff.use_nodes = True
    nt = m_cuff.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    tc = nt.nodes.new("ShaderNodeTexCoord")
    w_x = nt.nodes.new("ShaderNodeTexWave")
    w_x.wave_type = "BANDS"
    w_x.bands_direction = "X"
    w_x.inputs["Scale"].default_value = 110.0
    w_x.inputs["Distortion"].default_value = 1.4
    nt.links.new(tc.outputs["UV"], w_x.inputs["Vector"])

    w_y = nt.nodes.new("ShaderNodeTexWave")
    w_y.wave_type = "BANDS"
    w_y.bands_direction = "Y"
    w_y.inputs["Scale"].default_value = 110.0
    w_y.inputs["Distortion"].default_value = 1.4
    nt.links.new(tc.outputs["UV"], w_y.inputs["Vector"])

    weave_add = nt.nodes.new("ShaderNodeMath")
    weave_add.operation = "MULTIPLY_ADD"
    weave_add.inputs[1].default_value = 0.5
    nt.links.new(w_x.outputs["Fac"], weave_add.inputs[0])
    nt.links.new(w_y.outputs["Fac"], weave_add.inputs[2])

    dirt_n = nt.nodes.new("ShaderNodeTexNoise")
    dirt_n.inputs["Scale"].default_value = 22.0
    dirt_n.inputs["Detail"].default_value = 8.0
    nt.links.new(tc.outputs["Object"], dirt_n.inputs["Vector"])

    mix_cuff = _mix_rgba(
        nt,
        col_a=(0.24, 0.185, 0.115, 1.0),  # Weathered dusty khaki-olive linen
        col_b=(0.40, 0.32, 0.21, 1.0),    # Sun-bleached sandy linen highlights
    )
    nt.links.new(dirt_n.outputs["Fac"], mix_cuff.inputs[0])

    # Darken woven thread crevices slightly
    mix_weave = _mix_rgba(nt, fac=0.18, col_b=(0.18, 0.14, 0.09, 1.0))
    nt.links.new(mix_cuff.outputs[2], mix_weave.inputs[6])
    nt.links.new(weave_add.outputs["Value"], mix_weave.inputs[0])
    nt.links.new(mix_weave.outputs[2], bsdf.inputs["Base Color"])

    bsdf.inputs["Roughness"].default_value = 0.92
    bsdf.inputs["Metallic"].default_value = 0.0

    bump_cuff = nt.nodes.new("ShaderNodeBump")
    bump_cuff.inputs["Strength"].default_value = 0.45
    bump_cuff.inputs["Distance"].default_value = 0.0020
    nt.links.new(weave_add.outputs["Value"], bump_cuff.inputs["Height"])
    nt.links.new(bump_cuff.outputs["Normal"], bsdf.inputs["Normal"])
    mats.append(m_cuff)

    # ---- 2: Worn Dark Saddle-Brown Leather Wrist Wrap ----
    m_leather = bpy.data.materials.new("bake_leather_wrap")
    m_leather.use_nodes = True
    nt = m_leather.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    tc = nt.nodes.new("ShaderNodeTexCoord")
    vor = nt.nodes.new("ShaderNodeTexVoronoi")
    vor.inputs["Scale"].default_value = 180.0
    nt.links.new(tc.outputs["Object"], vor.inputs["Vector"])

    scuff = nt.nodes.new("ShaderNodeTexNoise")
    scuff.inputs["Scale"].default_value = 28.0
    scuff.inputs["Detail"].default_value = 8.0
    nt.links.new(tc.outputs["Object"], scuff.inputs["Vector"])

    mix_l = _mix_rgba(
        nt,
        col_a=(0.065, 0.032, 0.015, 1.0),  # Rich dark worn saddle leather
        col_b=(0.18, 0.095, 0.042, 1.0),   # Scuffed warm brown edges & dust
    )
    nt.links.new(scuff.outputs["Fac"], mix_l.inputs[0])
    nt.links.new(mix_l.outputs[2], bsdf.inputs["Base Color"])

    r_l = nt.nodes.new("ShaderNodeMapRange")
    r_l.inputs["From Min"].default_value = 0.25
    r_l.inputs["From Max"].default_value = 0.75
    r_l.inputs["To Min"].default_value = 0.54
    r_l.inputs["To Max"].default_value = 0.74
    r_l.clamp = True
    nt.links.new(scuff.outputs["Fac"], r_l.inputs["Value"])
    nt.links.new(r_l.outputs["Result"], bsdf.inputs["Roughness"])
    bsdf.inputs["Metallic"].default_value = 0.0

    bump_l = nt.nodes.new("ShaderNodeBump")
    bump_l.inputs["Strength"].default_value = 0.38
    bump_l.inputs["Distance"].default_value = 0.0015
    nt.links.new(vor.outputs["Distance"], bump_l.inputs["Height"])
    nt.links.new(bump_l.outputs["Normal"], bsdf.inputs["Normal"])
    mats.append(m_leather)

    # ---- 3: Aged Desert Brass Buckle & Studs ----
    m_brass = bpy.data.materials.new("bake_aged_brass")
    m_brass.use_nodes = True
    nt = m_brass.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    bsdf.inputs["Base Color"].default_value = (0.56, 0.40, 0.14, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.36
    bsdf.inputs["Metallic"].default_value = 0.88
    mats.append(m_brass)

    # ---- 4: Natural Dusty Keratin Fingernails ----
    m_nails = bpy.data.materials.new("bake_fingernails")
    m_nails.use_nodes = True
    nt = m_nails.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    bsdf.inputs["Base Color"].default_value = (0.30, 0.20, 0.135, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.55
    bsdf.inputs["Metallic"].default_value = 0.0
    mats.append(m_nails)

    return mats


def _bake_pbr_atlas(hand_obj, mats):
    """Bake shared 2048x2048 hands_albedo.png, hands_normal.png, and hands_orm.png in Cycles."""
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 8
    scene.cycles.use_denoising = False
    scene.render.bake.margin = 16
    scene.render.bake.use_clear = True

    while len(hand_obj.data.materials) < len(mats):
        hand_obj.data.materials.append(None)
    for idx_m, m in enumerate(mats):
        hand_obj.data.materials[idx_m] = m

    bpy.ops.object.select_all(action="DESELECT")
    hand_obj.select_set(True)
    bpy.context.view_layer.objects.active = hand_obj

    def bake_channel(name, bake_type, colorspace, pass_filter=None):
        img = bpy.data.images.new(name, width=TEX_SIZE, height=TEX_SIZE, alpha=False, float_buffer=False)
        img.colorspace_settings.name = colorspace
        img_nodes = []
        for m in mats:
            nt = m.node_tree
            node = nt.nodes.new("ShaderNodeTexImage")
            node.image = img
            for n in nt.nodes:
                n.select = False
            node.select = True
            nt.nodes.active = node
            img_nodes.append((nt, node))

        if pass_filter is not None:
            bpy.ops.object.bake(type=bake_type, pass_filter=pass_filter)
        else:
            bpy.ops.object.bake(type=bake_type)

        arr = np.empty(TEX_SIZE * TEX_SIZE * 4, dtype=np.float32)
        img.pixels.foreach_get(arr)
        arr = arr.reshape((TEX_SIZE, TEX_SIZE, 4))

        for nt, node in img_nodes:
            nt.nodes.remove(node)
        return img, arr

    # 1. Albedo (sRGB)
    img_alb, _ = bake_channel("hands_albedo", "DIFFUSE", "sRGB", pass_filter={"COLOR"})
    alb_path = os.path.join(OUT_ASSETS, "hands_albedo.png")
    img_alb.filepath_raw = alb_path
    img_alb.file_format = "PNG"
    img_alb.save()

    # 2. Normal (Non-Color tangent space)
    img_nrm, _ = bake_channel("hands_normal", "NORMAL", "Non-Color")
    nrm_path = os.path.join(OUT_ASSETS, "hands_normal.png")
    img_nrm.filepath_raw = nrm_path
    img_nrm.file_format = "PNG"
    img_nrm.save()

    # 3. AO + Roughness + Metallic -> packed hands_orm.png (R=AO, G=Roughness, B=Metalness)
    _, arr_ao = bake_channel("tmp_ao", "AO", "Non-Color")
    _, arr_rough = bake_channel("tmp_rough", "ROUGHNESS", "Non-Color")

    # Bake Metallic cleanly via emission override (only mat_idx == 3 brass is metallic)
    saved_links = []
    for idx, m in enumerate(mats):
        nt = m.node_tree
        out_node = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
        orig_from = out_node.inputs["Surface"].links[0].from_socket
        saved_links.append((nt, out_node, orig_from))
        em = nt.nodes.new("ShaderNodeEmission")
        val = 0.88 if idx == 3 else 0.0
        em.inputs["Color"].default_value = (val, val, val, 1.0)
        nt.links.new(em.outputs["Emission"], out_node.inputs["Surface"])
    _, arr_met = bake_channel("tmp_met", "EMIT", "Non-Color")
    for nt, out_node, orig_from in saved_links:
        nt.links.new(orig_from, out_node.inputs["Surface"])

    # Fill any unbaked background pixels safely with matte defaults (AO=1, Rough=0.75, Met=0)
    bg_mask = arr_rough[:, :, 0] < 0.01
    ao_ch = np.where(bg_mask, 1.0, np.clip(arr_ao[:, :, 0], 0.25, 1.0))
    rough_ch = np.where(bg_mask, 0.75, np.clip(arr_rough[:, :, 0], 0.28, 0.98))
    met_ch = np.where(bg_mask, 0.0, np.clip(arr_met[:, :, 0], 0.0, 0.92))

    orm = np.zeros((TEX_SIZE, TEX_SIZE, 4), dtype=np.float32)
    orm[:, :, 0] = ao_ch
    orm[:, :, 1] = rough_ch
    orm[:, :, 2] = met_ch
    orm[:, :, 3] = 1.0

    img_orm = bpy.data.images.new("hands_orm", width=TEX_SIZE, height=TEX_SIZE, alpha=False, float_buffer=False)
    img_orm.colorspace_settings.name = "Non-Color"
    img_orm.pixels.foreach_set(orm.ravel())
    orm_path = os.path.join(OUT_ASSETS, "hands_orm.png")
    img_orm.filepath_raw = orm_path
    img_orm.file_format = "PNG"
    img_orm.save()

    return alb_path, nrm_path, orm_path


def _create_baked_pbr_material(alb_path, nrm_path, orm_path):
    """Create a single clean PBR material referencing the baked 2048x2048 maps."""
    mat = bpy.data.materials.new("ExplorerHandPBR")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    img_alb = bpy.data.images.load(alb_path)
    img_alb.colorspace_settings.name = "sRGB"
    t_alb = nt.nodes.new("ShaderNodeTexImage")
    t_alb.image = img_alb

    img_orm = bpy.data.images.load(orm_path)
    img_orm.colorspace_settings.name = "Non-Color"
    t_orm = nt.nodes.new("ShaderNodeTexImage")
    t_orm.image = img_orm
    sep = nt.nodes.new("ShaderNodeSeparateColor")
    nt.links.new(t_orm.outputs["Color"], sep.inputs["Color"])

    # Multiply baked AO gently into Base Color for Cycles beauty preview
    ao_mul = _mix_rgba(nt, blend_type="MULTIPLY", fac=0.55)
    nt.links.new(t_alb.outputs["Color"], ao_mul.inputs[6])
    nt.links.new(sep.outputs["Red"], ao_mul.inputs[7])
    nt.links.new(ao_mul.outputs[2], bsdf.inputs["Base Color"])

    nt.links.new(sep.outputs["Green"], bsdf.inputs["Roughness"])
    nt.links.new(sep.outputs["Blue"], bsdf.inputs["Metallic"])

    img_nrm = bpy.data.images.load(nrm_path)
    img_nrm.colorspace_settings.name = "Non-Color"
    t_nrm = nt.nodes.new("ShaderNodeTexImage")
    t_nrm.image = img_nrm
    nrm_map = nt.nodes.new("ShaderNodeNormalMap")
    nrm_map.inputs["Strength"].default_value = 0.85
    nt.links.new(t_nrm.outputs["Color"], nrm_map.inputs["Color"])
    nt.links.new(nrm_map.outputs["Normal"], bsdf.inputs["Normal"])

    return mat


def _pose_hand_for_render(arm_obj, side, grip="torch"):
    """Pose the 17-bone hand armature in a clean anatomical gripping curl for Blender clay & beauty renders."""
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="POSE")
    for pb in arm_obj.pose.bones:
        pb.rotation_mode = "QUATERNION"
        pb.rotation_quaternion = Quaternion((1.0, 0.0, 0.0, 0.0))

    curl_deg = {
        "torch": {"index": (46, 56, 38), "middle": (52, 60, 42), "ring": (56, 62, 44), "pinky": (60, 64, 46), "thumb": (14, 24, 22)},
        "prybar": {"index": (54, 62, 42), "middle": (60, 66, 46), "ring": (64, 68, 48), "pinky": (68, 70, 50), "thumb": (18, 28, 26)},
    }[grip]

    bpy.context.view_layer.update()
    palm_target = Vector((0.0, 0.048, -0.052))
    p_idx = arm_obj.pose.bones[f"index_01_{side}"].head.copy()
    p_pnk = arm_obj.pose.bones[f"pinky_01_{side}"].head.copy()
    across = (p_pnk - p_idx).normalized()

    def curl_bone_toward(bname, deg, axis_hint):
        pb = arm_obj.pose.bones[bname]
        q_orig = pb.rotation_quaternion.copy()

        def try_angle(ang_deg):
            pb.rotation_quaternion = q_orig.copy()
            bpy.context.view_layer.update()
            bone_rot = pb.matrix.to_3x3().normalized()
            q_w = Quaternion(axis_hint, math.radians(ang_deg))
            q_local = bone_rot.to_quaternion().inverted() @ q_w @ bone_rot.to_quaternion()
            pb.rotation_quaternion = (q_orig @ q_local).normalized()
            bpy.context.view_layer.update()
            return (pb.tail - palm_target).length

        d_p = try_angle(deg)
        d_m = try_angle(-deg)
        if d_p < d_m:
            try_angle(deg)

    for finger in ("index", "middle", "ring", "pinky"):
        for idx_s, deg in enumerate(curl_deg[finger], start=1):
            curl_bone_toward(f"{finger}_0{idx_s}_{side}", deg, across)

    # Gentle anatomical thumb opposition toward palm center
    thumb_axis = Vector((0.0, 0.85, 0.52)).normalized()
    for idx_s, deg in enumerate(curl_deg["thumb"], start=1):
        curl_bone_toward(f"thumb_0{idx_s}_{side}", deg, thumb_axis)

    bpy.ops.object.mode_set(mode="OBJECT")


def _export_hand_glb(arm_obj, hand_obj, out_path):
    """Export one skinned hand+forearm GLB in rest pose (shared 2048x2048 maps loaded once in Three.js)."""
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="POSE")
    for pb in arm_obj.pose.bones:
        pb.rotation_mode = "QUATERNION"
        pb.rotation_quaternion = Quaternion((1.0, 0.0, 0.0, 0.0))
    bpy.ops.object.mode_set(mode="OBJECT")

    bpy.ops.object.select_all(action="DESELECT")
    arm_obj.select_set(True)
    hand_obj.select_set(True)
    bpy.context.view_layer.objects.active = arm_obj

    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_skins=True,
        export_all_influences=False,
        export_materials="PLACEHOLDER",
        export_texcoords=True,
        export_normals=True,
        export_tangents=False,
    )


def _render_stills(arm_l, hand_l, arm_r, hand_r, pbr_mat):
    """Render unmarked 2720x1530 Cycles clay + beauty stills of both hands side-by-side."""
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 32
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 2720
    scene.render.resolution_y = 1530
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"

    # Frame both hands at natural first-person viewing angle showing knuckles, fingers, nails, leather wrap & linen cuff
    arm_l.location = Vector((-0.145, 0.0, 0.0))
    arm_l.rotation_euler = Euler((math.radians(10), math.radians(-14), math.radians(-16)), "XYZ")
    arm_r.location = Vector((0.145, 0.0, 0.0))
    arm_r.rotation_euler = Euler((math.radians(10), math.radians(14), math.radians(16)), "XYZ")

    _pose_hand_for_render(arm_l, "l", grip="torch")
    _pose_hand_for_render(arm_r, "r", grip="prybar")

    cam_data = bpy.data.cameras.new("HandsCam")
    cam_data.lens = 50.0
    cam_obj = bpy.data.objects.new("HandsCam", cam_data)
    scene.collection.objects.link(cam_obj)
    scene.camera = cam_obj
    cam_pos = Vector((0.0, -0.50, 0.28))
    cam_target = Vector((0.0, -0.01, -0.01))
    cam_obj.location = cam_pos
    cam_obj.rotation_euler = (cam_target - cam_pos).to_track_quat("-Z", "Y").to_euler()

    world = bpy.data.worlds.new("HandsWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (0.016, 0.013, 0.010, 1.0)
    bg.inputs["Strength"].default_value = 0.25

    def add_area_light(name, pos, target, energy, size, color):
        ld = bpy.data.lights.new(name, type="AREA")
        ld.energy = energy
        ld.size = size
        ld.color = color
        lo = bpy.data.objects.new(name, ld)
        scene.collection.objects.link(lo)
        lo.location = Vector(pos)
        lo.rotation_euler = (Vector(target) - Vector(pos)).to_track_quat("-Z", "Y").to_euler()
        return lo

    l_key = add_area_light("KeyLight", (-0.55, 0.22, 0.52), (0.0, -0.02, 0.0), 18.0, 0.45, (1.0, 0.88, 0.74))
    l_fill = add_area_light("FillLight", (0.65, -0.25, 0.38), (0.0, -0.02, 0.0), 6.5, 0.65, (0.76, 0.84, 1.0))
    l_rim = add_area_light("RimLight", (0.0, 0.58, 0.44), (0.0, -0.05, 0.0), 14.0, 0.50, (1.0, 0.80, 0.56))

    # --- 1. CLAY RENDER ---
    clay_mat = bpy.data.materials.new("ClayMat")
    clay_mat.use_nodes = True
    bsdf_c = clay_mat.node_tree.nodes["Principled BSDF"]
    bsdf_c.inputs["Base Color"].default_value = (0.50, 0.46, 0.42, 1.0)
    bsdf_c.inputs["Roughness"].default_value = 0.64
    for obj in (hand_l, hand_r):
        obj.data.materials.clear()
        obj.data.materials.append(clay_mat)

    clay_path = os.path.join(OUT_WORK, "blender_clay_2720x1530.png")
    scene.render.filepath = clay_path
    bpy.ops.render.render(write_still=True)

    # --- 2. BEAUTY RENDER (warm torchlit desert-tomb lighting + 2048x2048 PBR) ---
    l_key.data.color = (1.0, 0.66, 0.34)
    l_key.data.energy = 26.0
    l_fill.data.color = (0.42, 0.52, 0.74)
    l_fill.data.energy = 4.5
    l_rim.data.color = (1.0, 0.60, 0.26)
    l_rim.data.energy = 16.0
    bg.inputs["Color"].default_value = (0.010, 0.007, 0.005, 1.0)

    for obj in (hand_l, hand_r):
        obj.data.materials.clear()
        obj.data.materials.append(pbr_mat)

    beauty_path = os.path.join(OUT_WORK, "blender_beauty_2720x1530.png")
    scene.render.filepath = beauty_path
    bpy.ops.render.render(write_still=True)

    return clay_path, beauty_path


def main():
    _clear_scene()
    col = bpy.context.scene.collection

    print("1. Creating MPFB v2.0.18 CC0 base human & game_engine rig (body only, zero helpers)...")
    basemesh, rig = _create_mpfb_human()

    hands = {}
    for side, label in (("r", "right"), ("l", "left")):
        M = _compute_canonical_transform(rig, side)
        arm_obj = _build_trimmed_armature(rig, side, M, col)
        hand_obj = _extract_hand_mesh(basemesh, side, M, col)
        hands[label] = (arm_obj, hand_obj)

    # Mirror-match hand_left bare skin+nail UVs directly from hand_right so both share the exact 2048x2048 atlas
    _mirror_uvs_from_right_to_left(hands["right"][1], hands["left"][1])

    # Now add fitted linen sleeve cuff + leather wrist wrap + brass buckle to both hands
    for side, label in (("r", "right"), ("l", "left")):
        arm_obj, hand_obj = hands[label]
        _add_forearm_apparel(hand_obj, side)
        hand_obj.parent = arm_obj
        mod = hand_obj.modifiers.new(name="Armature", type="ARMATURE")
        mod.object = arm_obj

    bpy.data.objects.remove(basemesh, do_unlink=True)
    bpy.data.objects.remove(rig, do_unlink=True)

    print("2. Baking 2048x2048 PBR maps (albedo, normal, orm) in Cycles...")
    bake_mats = _create_procedural_bake_materials()
    alb_path, nrm_path, orm_path = _bake_pbr_atlas(hands["right"][1], bake_mats)

    print("3. Assigning unified baked PBR material & exporting hand_left.glb / hand_right.glb...")
    pbr_mat = _create_baked_pbr_material(alb_path, nrm_path, orm_path)
    for label in ("left", "right"):
        arm_obj, hand_obj = hands[label]
        hand_obj.data.materials.clear()
        hand_obj.data.materials.append(pbr_mat)
        glb_path = os.path.join(OUT_ASSETS, f"hand_{label}.glb")
        _export_hand_glb(arm_obj, hand_obj, glb_path)

    manifest = {
        "source": "MPFB v2.0.18 CC0 1.0 Universal base mesh (body only, zero helpers) + game_engine rig",
        "method": "pipeline/blender/hands/build_hands.py",
        "textures": {
            "albedo": "hands_albedo.png",
            "normal": "hands_normal.png",
            "orm": "hands_orm.png",
            "resolution": [TEX_SIZE, TEX_SIZE],
        },
        "hands": {},
    }
    for label in ("left", "right"):
        arm_obj, hand_obj = hands[label]
        tris = sum(len(p.vertices) - 2 for p in hand_obj.data.polygons)
        glb_path = os.path.join(OUT_ASSETS, f"hand_{label}.glb")
        manifest["hands"][label] = {
            "glb": f"hand_{label}.glb",
            "bytes": os.path.getsize(glb_path),
            "vertices": len(hand_obj.data.vertices),
            "polygons": len(hand_obj.data.polygons),
            "triangles": tris,
            "bones": [b.name for b in arm_obj.data.bones],
        }
    with open(os.path.join(OUT_ASSETS, "manifest.json"), "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)
    print("MANIFEST:", json.dumps(manifest, indent=2))

    print("4. Rendering unmarked 2720x1530 Cycles clay & beauty stills...")
    clay_path, beauty_path = _render_stills(
        hands["left"][0], hands["left"][1], hands["right"][0], hands["right"][1], pbr_mat
    )
    print(f"DONE: clay={clay_path} beauty={beauty_path}")


if __name__ == "__main__":
    main()
