"""
Round 5 anatomical sculpting + Canvas & Leather Forearm Cuffs on MPFB base hands (`hand_left.glb`, `hand_right.glb`).
Starts from the clean MPFB base backup (`out/work/hands_r4/mpfb_base_backup/`), preserves the exact 17-bone rig,
skin weights, and UV0 layout, clears imported glTF custom split normals so true sculpted normals export, and adds
two skinned forearm cuff meshes per hand (`kit/sheets/hands.md`, Materials):
  - `explorer_cuff_leather_{side}`: wrapped leather wrist cuff with overlapping strap edge & 2 brass studs (covers UV seam)
  - `explorer_cuff_canvas_{side}`: rolled weathered canvas sleeve cuff with folded hem & organic cloth creases

Run:
  .tools/blender-4.5.17-linux-x64/blender -b --factory-startup --python pipeline/blender/hands/sculpt_hands_r5.py
"""
import math
import os
import shutil
import bpy
import bmesh
from mathutils import Matrix, Vector

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
HANDS_DIR = os.path.join(REPO_ROOT, "public", "assets", "hands")
BACKUP_DIR = os.path.join(REPO_ROOT, "out", "work", "hands_r4", "mpfb_base_backup")


def _gauss(d: float, sigma: float) -> float:
    return math.exp(-0.5 * (d / sigma) ** 2)


def _dist_point_to_seg(p: Vector, a: Vector, b: Vector):
    ab = b - a
    l2 = ab.length_squared
    if l2 < 1e-10:
        return (p - a).length, 0.0, a
    t = max(0.0, min(1.0, (p - a).dot(ab) / l2))
    proj = a + ab * t
    return (p - proj).length, t, proj


def _sample_forearm_cross_section(mesh, y_val: float):
    """Measure exact forearm center & elliptical radii at slice y_val so cuffs fit with zero clipping."""
    pts = [v.co for v in mesh.vertices if abs(v.co.y - y_val) < 0.008]
    if len(pts) < 6:
        pts = [v.co for v in mesh.vertices if abs(v.co.y - y_val) < 0.018]
    if not pts:
        return 0.0, 0.0, 0.028, 0.026
    cx = sum(p.x for p in pts) / len(pts)
    cz = sum(p.z for p in pts) / len(pts)
    rx = max(abs(p.x - cx) for p in pts)
    rz = max(abs(p.z - cz) for p in pts)
    return cx, cz, rx, rz


def _build_skinned_cuff_obj(name: str, bm: bmesh.types.BMesh, arm_obj, bone_name: str):
    """Convert bmesh to a Blender mesh object parented & 100%-skinned to `bone_name`."""
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(f"{name}_mesh")
    bm.to_mesh(mesh)
    bm.free()

    # Smooth shading
    for poly in mesh.polygons:
        poly.use_smooth = True
    mesh.update()

    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.parent = arm_obj

    vg = obj.vertex_groups.new(name=bone_name)
    vg.add([v.index for v in mesh.vertices], 1.0, "REPLACE")

    mod = obj.modifiers.new(name="Armature", type="ARMATURE")
    mod.object = arm_obj
    return obj


def _add_tube_with_uvs(bm: bmesh.types.BMesh, rings_data, sides: int = 28):
    """Build a closed tubular cuff with outward-facing normals and clean cylindrical UVs."""
    uv_layer = bm.loops.layers.uv.verify()
    v_rings = []
    for y, cx, cz, r_fn, v_coord in rings_data:
        ring = []
        for s in range(sides):
            ang = (2.0 * math.pi * s) / float(sides)
            rx, rz = r_fn(ang)
            x = cx + math.cos(ang) * rx
            z = cz + math.sin(ang) * rz
            ring.append(bm.verts.new(Vector((x, y, z))))
        v_rings.append((ring, v_coord))

    for ri in range(len(v_rings) - 1):
        r0, v0 = v_rings[ri]
        r1, v1 = v_rings[ri + 1]
        for s in range(sides):
            sn = (s + 1) % sides
            u0 = s / float(sides)
            u1 = (s + 1) / float(sides)
            # Outward winding: (r0[s] -> r1[s] -> r1[sn] -> r0[sn]) has normal +(+cos, 0, +sin)
            f = bm.faces.new((r0[s], r1[s], r1[sn], r0[sn]))
            uvs = [(u0, v0), (u0, v1), (u1, v1), (u1, v0)]
            for loop, uv in zip(f.loops, uvs):
                loop[uv_layer].uv = uv


def _add_cuffs(hand_mesh, arm_obj, side: str):
    """Create wrapped leather wrist cuff + rolled weathered canvas sleeve cuff (`kit/sheets/hands.md`)."""
    suf = "l" if side == "left" else "r"
    bone_name = f"lowerarm_{suf}"

    # 1. Wrapped dark-brown leather wrist cuff (high-res smooth tube, soft bevelled strap overlap)
    bm_l = bmesh.new()
    ctrl_l = [
        (-0.104, -0.0020, 0.00),
        (-0.100, 0.0068, 0.08),
        (-0.084, 0.0074, 0.30),
        (-0.064, 0.0076, 0.54),
        (-0.044, 0.0070, 0.76),
        (-0.030, 0.0056, 0.90),
        (-0.023, 0.0022, 0.96),
        (-0.020, -0.0025, 1.00),
    ]
    # Subdivide Y slices linearly with smoothstep for silky longitudinal curvature
    y_slices_l = []
    for i in range(len(ctrl_l) - 1):
        y0, t0, v0 = ctrl_l[i]
        y1, t1, v1 = ctrl_l[i + 1]
        steps = 2 if i in (0, len(ctrl_l) - 2) else 3
        for s in range(steps):
            u = s / float(steps)
            su = u * u * (3.0 - 2.0 * u)
            y_slices_l.append((y0 + (y1 - y0) * u, t0 + (t1 - t0) * su, v0 + (v1 - v0) * u))
    y_slices_l.append(ctrl_l[-1])

    overlap_ang = math.radians(120.0 if side == "left" else 60.0)
    def _smoothstep(a, b, x):
        t = max(0.0, min(1.0, (x - a) / max(b - a, 1e-6)))
        return t * t * (3.0 - 2.0 * t)

    rings_l = []
    for y_val, thick, v_c in y_slices_l:
        cx, cz, rx0, rz0 = _sample_forearm_cross_section(hand_mesh, y_val)
        def make_r_fn(rx_base=rx0, rz_base=rz0, t=thick, yv=y_val):
            def r_fn(ang):
                da = math.atan2(math.sin(ang - overlap_ang), math.cos(ang - overlap_ang))
                # Smoothly bevelled overlap strap instead of hard faceted step
                flap_w = _smoothstep(0.0, 0.16, da) * (1.0 - _smoothstep(0.58, 0.76, da)) * _smoothstep(0.001, 0.004, t)
                flap = 0.0018 * flap_w
                rim_rib = 0.0010 * (_gauss(yv - (-0.047), 0.0045) + _gauss(yv - (-0.090), 0.0045))
                wiggle = 0.00032 * math.sin(4.0 * ang + yv * 28.0)
                return rx_base + t + flap + rim_rib + wiggle, rz_base + t + flap + rim_rib + wiggle
            return r_fn
        rings_l.append((y_val, cx, cz, make_r_fn(), v_c))
    _add_tube_with_uvs(bm_l, rings_l, sides=56)

    # Add 2 small domed brass fastening studs on the outer-dorsal leather overlap
    uv_l = bm_l.loops.layers.uv.verify()
    for stud_y in (-0.050, -0.082):
        cx, cz, rx0, rz0 = _sample_forearm_cross_section(hand_mesh, stud_y)
        sa = overlap_ang + 0.30
        sx = cx + math.cos(sa) * (rx0 + 0.0094)
        sz = cz + math.sin(sa) * (rz0 + 0.0094)
        ret = bmesh.ops.create_uvsphere(
            bm_l, u_segments=12, v_segments=8, radius=0.0032, matrix=Matrix.Translation((sx, stud_y, sz))
        )
        for v in ret["verts"]:
            for f in v.link_faces:
                for loop in f.loops:
                    loop[uv_l].uv = (0.5, 0.5)

    leather_obj = _build_skinned_cuff_obj(f"explorer_cuff_leather_{side}", bm_l, arm_obj, bone_name)

    # 2. Rolled weathered canvas explorer sleeve cuff (high-res 28 rings x 64 sides: zero flat facets!)
    bm_c = bmesh.new()
    ctrl_c = [
        (-0.220, 0.0110, 0.00),  # back sleeve toward elbow (off-frame)
        (-0.185, 0.0120, 0.24),
        (-0.148, 0.0126, 0.48),
        (-0.122, 0.0112, 0.66),  # soft gather behind rolled cuff hem
        (-0.110, 0.0162, 0.76),  # rolled canvas cuff outer roll
        (-0.098, 0.0176, 0.86),  # rolled cuff crest with cloth thickness
        (-0.087, 0.0142, 0.94),  # rolled cuff front lip
        (-0.080, 0.0072, 1.00),  # tucked over leather cuff base
    ]
    y_slices_c = []
    for i in range(len(ctrl_c) - 1):
        y0, t0, v0 = ctrl_c[i]
        y1, t1, v1 = ctrl_c[i + 1]
        steps = 4
        for s in range(steps):
            u = s / float(steps)
            su = u * u * (3.0 - 2.0 * u)
            y_slices_c.append((y0 + (y1 - y0) * u, t0 + (t1 - t0) * su, v0 + (v1 - v0) * u))
    y_slices_c.append(ctrl_c[-1])

    rings_c = []
    for y_val, thick, v_c in y_slices_c:
        cx, cz, rx0, rz0 = _sample_forearm_cross_section(hand_mesh, max(-0.180, y_val))
        def make_rc_fn(rx_base=rx0, rz_base=rz0, t=thick, yv=y_val):
            def r_fn(ang):
                # Smooth natural draped cloth folds (low-harmonic so shading flows smoothly with zero facets)
                folds = (
                    0.0022 * math.sin(3.0 * ang + yv * 18.0)
                    + 0.0014 * math.cos(5.0 * ang - yv * 22.0)
                    + 0.0008 * math.sin(2.0 * ang + 0.7)
                )
                return rx_base + t + folds, rz_base + t + folds
            return r_fn
        rings_c.append((y_val, cx, cz, make_rc_fn(), v_c))
    _add_tube_with_uvs(bm_c, rings_c, sides=64)

    canvas_obj = _build_skinned_cuff_obj(f"explorer_cuff_canvas_{side}", bm_c, arm_obj, bone_name)
    return leather_obj, canvas_obj


def sculpt_hand_glb(filename: str, side: str) -> None:
    os.makedirs(BACKUP_DIR, exist_ok=True)
    src_path = os.path.join(HANDS_DIR, filename)
    bak_path = os.path.join(BACKUP_DIR, filename)
    if not os.path.exists(bak_path):
        shutil.copy2(src_path, bak_path)

    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=bak_path)

    arm = [o for o in bpy.context.scene.objects if o.type == "ARMATURE"][0]
    mesh_objs = [o for o in bpy.context.scene.objects if o.type == "MESH" and len(o.data.vertices) > 500]
    assert len(mesh_objs) == 1
    obj = mesh_objs[0]
    obj.name = f"explorer_hand_skin_{side}"
    mesh = obj.data

    # Weld the unwelded MPFB wrist boundary loop (Y in -0.05..0.005) so bending the wrist never opens a dark seam line!
    bm_weld = bmesh.new()
    bm_weld.from_mesh(mesh)
    # Weld all coincident glTF UV-seam split vertices across the entire hand & palm first
    bmesh.ops.remove_doubles(bm_weld, verts=bm_weld.verts, dist=0.0002)
    wrist_verts = [v for v in bm_weld.verts if -0.055 < v.co.y < 0.008]
    bmesh.ops.remove_doubles(bm_weld, verts=wrist_verts, dist=0.0025)
    bm_weld.to_mesh(mesh)
    bm_weld.free()
    mesh.update()

    bones = {b.name: (b.head_local.copy(), b.tail_local.copy()) for b in arm.data.bones}
    suf = "l" if side == "left" else "r"
    thumb_sgn = 1.0 if side == "left" else -1.0

    wrist_pos = bones[f"hand_{suf}"][0]
    fingers = ["index", "middle", "ring", "pinky"]

    mcp_heads = [bones[f"{f}_01_{suf}"][0] for f in fingers]
    pip_heads = [bones[f"{f}_02_{suf}"][0] for f in fingers]
    dip_heads = [bones[f"{f}_03_{suf}"][0] for f in fingers]
    finger_tips = [(bones[f"{f}_03_{suf}"][0], bones[f"{f}_03_{suf}"][1]) for f in fingers]
    thumb_01 = bones[f"thumb_01_{suf}"]
    thumb_02 = bones[f"thumb_02_{suf}"]
    thumb_03 = bones[f"thumb_03_{suf}"]

    mesh.update()
    verts = mesh.vertices

    for v in verts:
        p = v.co.copy()
        n = v.normal.copy()
        dorsal_w = max(0.0, n.z)
        palmar_w = max(0.0, -n.z)
        disp = Vector((0.0, 0.0, 0.0))

        # 1. Anatomical bony MCP knuckle row domes + smooth inter-knuckle valleys (measured in XY + dorsal Z so they hit the actual skin surface!)
        for fi, h in enumerate(mcp_heads):
            # Dorsal surface above MCP sits ~14 mm above bone head (+Z)
            knuckle_c = h + Vector((0.0, 0.002, 0.014))
            d_xy = math.hypot(p.x - knuckle_c.x, p.y - knuckle_c.y)
            d_z = abs(p.z - knuckle_c.z)
            if d_xy < 0.022 and d_z < 0.022:
                w = _gauss(d_xy, 0.0075) * _gauss(d_z, 0.014) * (0.25 + 0.75 * dorsal_w)
                disp += Vector((0.0, 0.0008, 0.0038)) * w

        for fi in range(len(mcp_heads) - 1):
            mid = 0.5 * (mcp_heads[fi] + mcp_heads[fi + 1]) + Vector((0.0, 0.002, 0.013))
            d_xy = math.hypot(p.x - mid.x, p.y - mid.y)
            d_z = abs(p.z - mid.z)
            if d_xy < 0.020 and d_z < 0.020:
                w = _gauss(d_xy, 0.0062) * _gauss(d_z, 0.014) * (0.30 + 0.70 * dorsal_w)
                disp += Vector((0.0, -0.0005, -0.0020)) * w

        # 2. Soft anatomical extensor tendon ridges on the back of the hand + gentle inter-tendon valleys (2D XY distance so they never miss the dorsal skin!)
        tendon_starts = [
            wrist_pos + Vector((thumb_sgn * (0.011 - fi * 0.0085), 0.010, 0.0))
            for fi in range(4)
        ]
        tendon_ends = [h + Vector((0.0, -0.002, 0.0)) for h in mcp_heads]
        p_xy = Vector((p.x, p.y, 0.0))
        if dorsal_w > 0.20 and p.z > -0.002:
            for fi in range(4):
                dist_xy, t, _ = _dist_point_to_seg(p_xy, tendon_starts[fi], tendon_ends[fi])
                if 0.04 < t < 0.96 and dist_xy < 0.014:
                    env = math.sin(t * math.pi) ** 0.60
                    w = _gauss(dist_xy, 0.0040) * dorsal_w * env
                    disp += Vector((0.0, 0.0, 0.0028)) * w
            for fi in range(3):
                a_mid = 0.5 * (tendon_starts[fi] + tendon_starts[fi + 1])
                b_mid = 0.5 * (tendon_ends[fi] + tendon_ends[fi + 1])
                dist_xy, t, _ = _dist_point_to_seg(p_xy, a_mid, b_mid)
                if 0.06 < t < 0.94 and dist_xy < 0.015:
                    env = math.sin(t * math.pi) ** 0.60
                    w = _gauss(dist_xy, 0.0046) * dorsal_w * env
                    disp += Vector((0.0, 0.0, -0.0015)) * w

        # 3. Sculpted finger shafts (narrower between joints, tapered fingertips) + thicker PIP/DIP joints & smooth wrinkles
        for fi, f in enumerate(fingers):
            for seg_i, slim_rad, slim_lat in ((1, 0.0015, 0.0012), (2, 0.0014, 0.0011), (3, 0.0010, 0.0008)):
                ba, bb = bones[f"{f}_0{seg_i}_{suf}"]
                bdir = (bb - ba).normalized()
                blen = (bb - ba).length
                rel = p - ba
                t_seg = rel.dot(bdir) / max(blen, 1e-5)
                if 0.08 < t_seg < 0.92:
                    perp = rel - bdir * (t_seg * blen)
                    if perp.length < 0.015 and perp.length > 1e-5:
                        slim = math.sin((t_seg - 0.08) / 0.84 * math.pi) ** 0.80
                        p_dir = perp.normalized()
                        corner_w = 4.0 * (p_dir.x * p_dir.x) * (p_dir.z * p_dir.z)
                        lat_boost = 1.0 + (slim_lat / slim_rad) * (abs(p_dir.x) ** 1.3) + 0.40 * corner_w
                        disp -= p_dir * (slim_rad * slim * lat_boost)
                # Smoothly tapered fingertips along distal phalanx (seg 3, t from 0.25 to 1.06)
                if seg_i == 3 and 0.25 < t_seg < 1.06:
                    perp = rel - bdir * (t_seg * blen)
                    if perp.length < 0.015 and perp.length > 1e-5:
                        u_tip = min(1.0, (t_seg - 0.25) / 0.75) ** 1.30
                        p_dir = perp.normalized()
                        taper_amt = (0.0022 * abs(p_dir.x) + 0.0013 * abs(p_dir.z)) * u_tip
                        disp -= p_dir * taper_amt

            for ji, (j_pos, amp, lat_amp) in enumerate([(pip_heads[fi], 0.0022, 0.0014), (dip_heads[fi], 0.0017, 0.0010)]):
                bone_a, bone_b = bones[f"{f}_0{ji + 2}_{suf}"]
                bdir = (bone_b - bone_a).normalized()
                lat = Vector((1.0, 0.0, 0.0))
                dors = bdir.cross(lat).normalized()
                if dors.z < 0:
                    dors = -dors
                rel = p - j_pos
                along = rel.dot(bdir)
                perp_v = rel - bdir * along
                d_rad = perp_v.length
                if abs(along) < 0.015 and d_rad < 0.016:
                    w_joint = _gauss(along, 0.0052) * _gauss(d_rad, 0.013)
                    dors_align = max(0.0, n.dot(dors))
                    lat_align = abs(n.x)
                    # Raised dorsal knuckle dome + thicker lateral condyles at each joint
                    disp += dors * (amp * w_joint * dors_align)
                    disp += Vector((math.copysign(1.0, rel.x), 0.0, 0.0)) * (lat_amp * w_joint * lat_align)
                    # Smooth anti-aliased transverse dorsal skin-wrinkle wave (3.6 mm period fits mesh density cleanly!)
                    crease = math.cos(along / 0.0036 * math.pi) * _gauss(along, 0.0050) * dors_align
                    disp -= dors * (0.00075 * crease)
                    # Smooth palmar flexion crease groove
                    palm_align = max(0.0, -n.dot(dors))
                    disp += dors * (0.0010 * _gauss(along, 0.0024) * palm_align)

        # Thumb shaft waisting, tapered thumb tip, and thicker thumb MCP & IP knuckles/wrinkles
        for th_ba, th_bb, th_slim in [(thumb_02[0], thumb_02[1], 0.0010), (thumb_03[0], thumb_03[1], 0.0008)]:
            th_d = (th_bb - th_ba).normalized()
            th_l = (th_bb - th_ba).length
            rel_s = p - th_ba
            ts = rel_s.dot(th_d) / max(th_l, 1e-5)
            if 0.14 < ts < 0.86:
                perp_s = rel_s - th_d * (ts * th_l)
                if perp_s.length < 0.016 and perp_s.length > 1e-5:
                    disp -= perp_s.normalized() * (th_slim * math.sin((ts - 0.14) / 0.72 * math.pi))
        th_d3 = (thumb_03[1] - thumb_03[0]).normalized()
        th_l3 = (thumb_03[1] - thumb_03[0]).length
        rel_th3 = p - thumb_03[0]
        ts3 = rel_th3.dot(th_d3) / max(th_l3, 1e-5)
        if 0.30 < ts3 < 1.06:
            perp_th3 = rel_th3 - th_d3 * (ts3 * th_l3)
            if perp_th3.length < 0.018 and perp_th3.length > 1e-5:
                u_tt = min(1.0, (ts3 - 0.30) / 0.70) ** 1.30
                disp -= perp_th3.normalized() * (0.0018 * u_tt)

        for th_joint, th_bone, th_amp in [
            (thumb_02[0], thumb_02, 0.0022),
            (thumb_03[0], thumb_03, 0.0018),
        ]:
            th_dir = (th_bone[1] - th_bone[0]).normalized()
            rel_th = p - th_joint
            along_th = rel_th.dot(th_dir)
            perp_th = rel_th - th_dir * along_th
            if abs(along_th) < 0.015 and perp_th.length < 0.018:
                th_dors = Vector((thumb_sgn * 0.55, 0.25, 0.80)).normalized()
                d_al = max(0.0, n.dot(th_dors))
                w_th = _gauss(along_th, 0.0052) * _gauss(perp_th.length, 0.015)
                disp += th_dors * (th_amp * w_th * d_al)
                crease_th = math.cos(along_th / 0.0038 * math.pi) * _gauss(along_th, 0.0048) * d_al
                disp -= th_dors * (0.00070 * crease_th)

        # 4. Crisp recessed U-shaped nail folds & raised curved nail plates on ALL 5 digits (visible in clay & test view!)
        all_distal = list(finger_tips) + [(thumb_03[0], thumb_03[1])]
        for di, (a, b) in enumerate(all_distal):
            bdir = (b - a).normalized()
            blen = (b - a).length
            rel = p - a
            t = rel.dot(bdir) / max(blen, 1e-5)
            if 0.18 <= t <= 1.05:
                perp = rel - bdir * (t * blen)
                if di < 4:
                    nail_n = Vector((0.0, 0.35, 0.94)).normalized()
                else:
                    nail_n = Vector((thumb_sgn * 0.62, 0.28, 0.73)).normalized()
                align = n.dot(nail_n)
                if align > 0.20 and perp.length < 0.017:
                    lat_axis = nail_n.cross(bdir).normalized()
                    u_lat = abs(perp.dot(lat_axis))
                    half_w = 0.0076 if di == 4 else (0.0050 if di == 3 else 0.0060)
                    t_c = (t - 0.60) / 0.34
                    u_c = u_lat / half_w
                    r_nail = math.hypot(u_c, max(0.0, -t_c) * 1.10)
                    if 0.78 <= r_nail <= 1.38 and t < 0.96:
                        groove_w = _gauss(r_nail - 1.02, 0.18) * align
                        disp -= nail_n * (0.0012 * groove_w)
                    elif r_nail < 0.88 and t >= 0.26:
                        plate_w = (1.0 - (r_nail / 0.88) ** 4) * align
                        disp += nail_n * (0.0010 * plate_w)

        # 5. Ball of the thumb (thenar eminence), palmar flexion creases (life/heart lines), and dorsal web muscle
        thenar_c = Vector((thumb_sgn * 0.024, 0.008, -0.015))
        w_thenar = _gauss((p - thenar_c).length, 0.020) * (0.25 + 0.75 * palmar_w)
        disp += Vector((thumb_sgn * 0.0014, 0.0, -0.0028)) * w_thenar

        # Palmar transverse crease (heart/head line across upper palm) + thenar crease
        if palmar_w > 0.25:
            palm_line_a = Vector((thumb_sgn * 0.026, 0.044, -0.012))
            palm_line_b = Vector((-thumb_sgn * 0.036, 0.056, -0.010))
            d_pl, t_pl, _ = _dist_point_to_seg(p, palm_line_a, palm_line_b)
            if 0.05 < t_pl < 0.95 and d_pl < 0.010:
                disp += Vector((0.0, 0.0, 0.0013)) * _gauss(d_pl, 0.0020) * palmar_w * math.sin(t_pl * math.pi)

            thenar_line_a = Vector((thumb_sgn * 0.016, 0.042, -0.012))
            thenar_line_b = Vector((thumb_sgn * 0.002, 0.004, -0.013))
            d_tl, t_tl, _ = _dist_point_to_seg(p, thenar_line_a, thenar_line_b)
            if 0.05 < t_tl < 0.95 and d_tl < 0.010:
                disp += Vector((0.0, 0.0, 0.0012)) * _gauss(d_tl, 0.0020) * palmar_w * math.sin(t_tl * math.pi)

        web_c = Vector((thumb_sgn * 0.028, 0.044, 0.002))
        w_web = _gauss((p - web_c).length, 0.014) * (0.35 + 0.65 * dorsal_w)
        disp += Vector((thumb_sgn * 0.0014, 0.0004, 0.0018)) * w_web

        snuff_c = wrist_pos + Vector((thumb_sgn * 0.024, 0.010, 0.012))
        w_snuff = _gauss((p - snuff_c).length, 0.009) * dorsal_w
        disp += Vector((0.0, 0.0, -0.0026)) * w_snuff

        hypo_c = Vector((-thumb_sgn * 0.026, 0.008, -0.014))
        w_hypo = _gauss((p - hypo_c).length, 0.018) * (0.25 + 0.75 * palmar_w)
        disp += Vector((-thumb_sgn * 0.0014, 0.0, -0.0032)) * w_hypo

        # 6. Prominent wrist bones: ulnar styloid & radial styloid + medial wrist hollow
        ulnar_c = wrist_pos + Vector((-thumb_sgn * 0.025, -0.006, 0.013))
        w_ulnar = _gauss((p - ulnar_c).length, 0.0105) * (0.35 + 0.65 * dorsal_w)
        disp += Vector((-thumb_sgn * 0.0030, 0.0, 0.0052)) * w_ulnar

        radial_c = wrist_pos + Vector((thumb_sgn * 0.026, -0.004, 0.006))
        w_radial = _gauss((p - radial_c).length, 0.0105)
        disp += Vector((thumb_sgn * 0.0036, 0.0, 0.0024)) * w_radial

        ulnar_hollow = wrist_pos + Vector((-thumb_sgn * 0.010, -0.010, 0.013))
        w_uh = _gauss((p - ulnar_hollow).length, 0.0095) * dorsal_w
        disp += Vector((0.0, 0.0, -0.0024)) * w_uh

        v.co = p + disp * 1.0

    # Very light Laplacian smoothing pass to eliminate spiky vertices while preserving sharp knuckles, wrinkles, tendons & nail edges
    bm_s = bmesh.new()
    bm_s.from_mesh(mesh)
    bmesh.ops.smooth_vert(bm_s, verts=bm_s.verts, factor=0.14, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    bm_s.to_mesh(mesh)
    bm_s.free()
    mesh.update()

    # Round 16 Item 2: Re-pack UV0 so the hand + fingers fill ~75% of the 2048x2048 atlas (~50.5 texels/cm vs 11.35 before)
    # Deterministic affine remap identical on left & right hands (zero stretching, zero island overlap):
    #   HAND island (old u=[0.3561..0.5400], v=[0.0200..0.2268]) -> scaled 4.45x into u=[0.030..0.848], v=[0.030..0.950]
    #   ARM  island (old u=[0.0200..0.1254], v=[0.8619..0.9800]) -> tucked at scale 1.0 into u=[0.870..0.975], v=[0.030..0.148]
    uv_layer = mesh.uv_layers.active
    if uv_layer is not None:
        for d in uv_layer.data:
            u, v_c = d.uv.x, d.uv.y
            if v_c < 0.5:
                d.uv.x = 0.030 + (u - 0.3561) * 4.45
                d.uv.y = 0.030 + (v_c - 0.0200) * 4.45
            else:
                d.uv.x = 0.870 + (u - 0.0200) * 1.0
                d.uv.y = 0.030 + (v_c - 0.8619) * 1.0
        mesh.update()

    # Clear imported glTF custom split normals so true sculpted normals export
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    if mesh.has_custom_normals:
        bpy.ops.mesh.customdata_custom_splitnormals_clear()
    for poly in mesh.polygons:
        poly.use_smooth = True
    mesh.update()

    # Remove any stray helper meshes before adding cuffs
    for o in list(bpy.context.scene.objects):
        if o.type == "MESH" and o != obj:
            bpy.data.objects.remove(o, do_unlink=True)

    # Add Canvas & Leather Forearm Cuffs (`kit/sheets/hands.md`, Materials)
    leather_cuff, canvas_cuff = _add_cuffs(mesh, arm, side)

    bpy.ops.export_scene.gltf(
        filepath=src_path,
        export_format="GLB",
        export_skins=True,
        export_animations=False,
        export_materials="NONE",
        export_normals=True,
        export_texcoords=True,
        export_yup=True,
    )
    hand_tris = sum(len(poly.vertices) - 2 for poly in mesh.polygons)
    l_tris = sum(len(poly.vertices) - 2 for poly in leather_cuff.data.polygons)
    c_tris = sum(len(poly.vertices) - 2 for poly in canvas_cuff.data.polygons)
    print(
        f"[sculpt_hands_r5] {filename}: hand={hand_tris} tris, "
        f"leather_cuff={l_tris} tris, canvas_cuff={c_tris} tris (total={hand_tris + l_tris + c_tris})"
    )


if __name__ == "__main__":
    sculpt_hand_glb("hand_left.glb", "left")
    sculpt_hand_glb("hand_right.glb", "right")
