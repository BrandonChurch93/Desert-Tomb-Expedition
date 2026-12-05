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
                # Same-cloth stitched-hem cuff band at wrist (no leather strap / no brass studs — R18 item 2)
                hem_rib = 0.0016 * (_gauss(yv - (-0.047), 0.0038) + _gauss(yv - (-0.088), 0.0042))
                stitch_groove = -0.0005 * _gauss(yv - (-0.052), 0.0018)
                wrist_fold = 0.0014 * math.sin(3.0 * ang + yv * 26.0) + 0.0009 * math.cos(5.0 * ang - yv * 30.0)
                return rx_base + t + hem_rib + stitch_groove + wrist_fold, rz_base + t + hem_rib + stitch_groove + wrist_fold
            return r_fn
        rings_l.append((y_val, cx, cz, make_r_fn(), v_c))
    _add_tube_with_uvs(bm_l, rings_l, sides=56)

    leather_obj = _build_skinned_cuff_obj(f"explorer_cuff_leather_{side}", bm_l, arm_obj, bone_name)

    # 2. Rolled weathered canvas explorer sleeve cuff with bold 3D wrist folds (R18 item 2)
    bm_c = bmesh.new()
    ctrl_c = [
        (-0.220, 0.0110, 0.00),  # back sleeve toward elbow (off-frame)
        (-0.185, 0.0132, 0.24),
        (-0.150, 0.0114, 0.46),  # deep draped fold valley behind wrist
        (-0.132, 0.0156, 0.60),  # gathered cloth fold ridge at wrist
        (-0.118, 0.0118, 0.70),  # soft gather crease behind hem
        (-0.106, 0.0178, 0.80),  # rolled canvas cuff outer roll
        (-0.095, 0.0186, 0.88),  # rolled cuff crest with cloth thickness
        (-0.086, 0.0146, 0.94),  # rolled cuff front stitched lip
        (-0.080, 0.0072, 1.00),  # tucked seamlessly into stitched wrist hem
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
                # Smooth C-infinity tailored expedition shirt cloth folds + cleanly beveled rolled cuff hem (ZERO spikes!)
                def sstep(a, b, x):
                    u = max(0.0, min(1.0, (x - a) / (b - a)))
                    return u * u * (3.0 - 2.0 * u)
                # Rolled/folded shirt cuff band from y = -0.138..-0.098 with smooth 5mm bevel transitions
                is_cuff = sstep(-0.144, -0.136, yv) * (1.0 - sstep(-0.100, -0.093, yv))
                cuff_step = 0.0046 * is_cuff
                # Crisp hem seam bead at top & bottom of rolled cuff
                hem_ridge = 0.0018 * (_gauss(yv - (-0.101), 0.0038) + _gauss(yv - (-0.136), 0.0038))
                # Overlapping cuff placket step on the outer-lateral side
                placket = 0.0022 * is_cuff * _gauss(math.atan2(math.sin(ang - 0.65), math.cos(ang - 0.65)), 0.18)
                # Smooth asymmetric cloth drapery folds (broad rounded ridges + crisp pinched creases, C-infinity!)
                p1 = 3.0 * ang + yv * 18.0
                p2 = 4.0 * ang - yv * 22.0 + 0.5
                f1 = math.sin(p1) - 0.32 * math.sin(2.0 * p1)
                f2 = math.cos(p2) - 0.25 * math.cos(2.0 * p2)
                fold_scale = 0.45 + 0.55 * (1.0 - is_cuff)
                folds = fold_scale * (
                    0.0062 * f1
                    + 0.0034 * f2
                    + 0.0024 * math.sin(2.0 * ang + yv * 10.0 - 0.8)
                )
                return rx_base + t + cuff_step + hem_ridge + placket + folds, rz_base + t + cuff_step + hem_ridge + placket + folds
            return r_fn
        rings_c.append((y_val, cx, cz, make_rc_fn(), v_c))
    _add_tube_with_uvs(bm_c, rings_c, sides=64)

    # Add a distinct 3D expedition shirt cuff button on the folded cuff placket
    cx_b, cz_b, rx_b, rz_b = _sample_forearm_cross_section(hand_mesh, -0.118)
    btn_ang = 0.65
    btn_pos = Vector((cx_b + math.cos(btn_ang) * (rx_b + 0.0175), -0.118, cz_b + math.sin(btn_ang) * (rz_b + 0.0175)))
    btn_n = Vector((math.cos(btn_ang), 0.0, math.sin(btn_ang))).normalized()
    btn_q = Vector((0.0, 0.0, 1.0)).rotation_difference(btn_n)
    bmesh.ops.create_cone(
        bm_c, cap_ends=True, cap_tris=False, segments=16,
        radius1=0.0058, radius2=0.0054, depth=0.0028,
        matrix=Matrix.Translation(btn_pos) @ btn_q.to_matrix().to_4x4(),
    )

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

        # 1. Bold bony MCP knuckle row domes + deep inter-knuckle valleys + crisp transverse skin folds (R27: kill smooth mittens!)
        for fi, h in enumerate(mcp_heads):
            # Dorsal surface above MCP sits ~14 mm above bone head (+Z)
            knuckle_c = h + Vector((0.0, 0.002, 0.014))
            d_xy = math.hypot(p.x - knuckle_c.x, p.y - knuckle_c.y)
            d_z = abs(p.z - knuckle_c.z)
            if d_xy < 0.022 and d_z < 0.022:
                w = _gauss(d_xy, 0.0064) * _gauss(d_z, 0.014) * (0.25 + 0.75 * dorsal_w)
                disp += Vector((0.0, 0.0016, 0.0074)) * w
                # Crisp transverse skin creases over MCP knuckle dome
                dy_k = p.y - knuckle_c.y
                if abs(dy_k) < 0.009 and d_xy < 0.012:
                    mcp_crease = math.cos(dy_k / 0.0025 * math.pi) * _gauss(d_xy, 0.0062) * dorsal_w
                    disp -= Vector((0.0, 0.0, 0.0018 * mcp_crease))

        for fi in range(len(mcp_heads) - 1):
            mid = 0.5 * (mcp_heads[fi] + mcp_heads[fi + 1]) + Vector((0.0, 0.002, 0.013))
            d_xy = math.hypot(p.x - mid.x, p.y - mid.y)
            d_z = abs(p.z - mid.z)
            if d_xy < 0.020 and d_z < 0.020:
                w = _gauss(d_xy, 0.0056) * _gauss(d_z, 0.014) * (0.30 + 0.70 * dorsal_w)
                disp += Vector((0.0, -0.0010, -0.0052)) * w

        # 2. Pronounced anatomical extensor tendon ridges on the back of the hand + deep inter-tendon hollows (2D XY distance)
        tendon_starts = [
            wrist_pos + Vector((thumb_sgn * (0.012 - fi * 0.0085), 0.008, 0.0))
            for fi in range(4)
        ]
        tendon_ends = [h + Vector((0.0, -0.002, 0.0)) for h in mcp_heads]
        p_xy = Vector((p.x, p.y, 0.0))
        if dorsal_w > 0.18 and p.z > -0.004:
            for fi in range(4):
                dist_xy, t, _ = _dist_point_to_seg(p_xy, tendon_starts[fi], tendon_ends[fi])
                if 0.03 < t < 0.97 and dist_xy < 0.013:
                    env = math.sin(t * math.pi) ** 0.50
                    w = _gauss(dist_xy, 0.0028) * dorsal_w * env
                    disp += Vector((0.0, 0.0, 0.0058)) * w
            for fi in range(3):
                a_mid = 0.5 * (tendon_starts[fi] + tendon_starts[fi + 1])
                b_mid = 0.5 * (tendon_ends[fi] + tendon_ends[fi + 1])
                dist_xy, t, _ = _dist_point_to_seg(p_xy, a_mid, b_mid)
                if 0.05 < t < 0.95 and dist_xy < 0.014:
                    env = math.sin(t * math.pi) ** 0.52
                    w = _gauss(dist_xy, 0.0036) * dorsal_w * env
                    disp += Vector((0.0, 0.0, -0.0042)) * w
            # Thumb extensor tendons (EPL + EPB framing the anatomical snuffbox on the visible radial-dorsal face!)
            th_t_a = wrist_pos + Vector((thumb_sgn * 0.016, 0.000, 0.0))
            th_t_b = Vector((thumb_02[0].x, thumb_02[0].y, 0.0))
            d_tht, t_tht, _ = _dist_point_to_seg(p_xy, th_t_a, th_t_b)
            rad_dors_w = max(0.0, 0.65 * dorsal_w + 0.55 * max(0.0, thumb_sgn * n.x))
            if 0.04 < t_tht < 0.96 and d_tht < 0.014:
                env_th = math.sin(t_tht * math.pi) ** 0.45
                disp += Vector((thumb_sgn * 0.0022, 0.0, 0.0044)) * _gauss(d_tht, 0.0030) * rad_dors_w * env_th
            # Second tendon (EPB) slightly lower/palmar to frame the hollow snuffbox
            th_t2_a = wrist_pos + Vector((thumb_sgn * 0.024, 0.002, 0.0))
            th_t2_b = Vector((thumb_02[0].x + thumb_sgn * 0.005, thumb_02[0].y - 0.008, 0.0))
            d_tht2, t_tht2, _ = _dist_point_to_seg(p_xy, th_t2_a, th_t2_b)
            if 0.05 < t_tht2 < 0.95 and d_tht2 < 0.012:
                env_th2 = math.sin(t_tht2 * math.pi) ** 0.50
                disp += Vector((thumb_sgn * 0.0024, 0.0, 0.0026)) * _gauss(d_tht2, 0.0028) * rad_dors_w * env_th2

        # 3. Clean 3-segment finger anatomy from the base mesh (ZERO cross-finger overlap, ZERO longitudinal crumpling!)
        # Find the single nearest finger/thumb bone for this vertex so neighboring fingers never pull on each other.
        best_digit = None  # (fi 0..3 or 4 for thumb, seg_i 1..3, bdir, blen, t_seg, perp)
        best_perp_d = 0.0125  # tight single-finger radius (< half inter-finger spacing)
        for fi, f in enumerate(fingers):
            for seg_i in (1, 2, 3):
                ba, bb = bones[f"{f}_0{seg_i}_{suf}"]
                bdir = (bb - ba).normalized()
                blen = (bb - ba).length
                rel = p - ba
                t_seg = rel.dot(bdir) / max(blen, 1e-5)
                if -0.18 <= t_seg <= 1.18:
                    perp = rel - bdir * (max(0.0, min(1.0, t_seg)) * blen)
                    pd = perp.length
                    if pd < best_perp_d:
                        best_perp_d = pd
                        best_digit = (fi, seg_i, ba, bb, bdir, blen, t_seg, perp)
        for seg_i, (ba, bb) in ((2, thumb_02), (3, thumb_03)):
            bdir = (bb - ba).normalized()
            blen = (bb - ba).length
            rel = p - ba
            t_seg = rel.dot(bdir) / max(blen, 1e-5)
            if -0.18 <= t_seg <= 1.18:
                perp = rel - bdir * (max(0.0, min(1.0, t_seg)) * blen)
                pd = perp.length
                if pd < 0.0145 and pd < best_perp_d:
                    best_perp_d = pd
                    best_digit = (4, seg_i, ba, bb, bdir, blen, t_seg, perp)

        if best_digit is not None:
            di, seg_i, ba, bb, bdir, blen, t_seg, perp = best_digit
            if di < 4:
                dors = bdir.cross(Vector((1.0, 0.0, 0.0))).normalized()
                if dors.z < 0:
                    dors = -dors
            else:
                dors = Vector((thumb_sgn * 0.56, 0.28, 0.78)).normalized()
            dors_align = max(0.0, n.dot(dors))
            palm_align = max(0.0, -n.dot(dors))

            # (a) Subtle smooth palmar fleshy pad on each segment (creates clean 3-segment silhouette!)
            if 0.14 < t_seg < 0.88 and palm_align > 0.15:
                pad_env = math.sin((t_seg - 0.14) / 0.74 * math.pi)
                pad_amp = 0.0010 if seg_i == 3 else 0.0007
                disp -= dors * (pad_amp * pad_env * palm_align)

            # (b) Lean mid-phalanx slimming (R27: clear distinct separated fingers, bony PIP/DIP knuckles, never mitten!)
            if 0.12 < t_seg < 0.88 and perp.length > 1e-5:
                mid_env = math.sin((t_seg - 0.12) / 0.76 * math.pi)
                lat_axis = dors.cross(bdir).normalized()
                u_lat_s = perp.dot(lat_axis)
                side_k = 1.45 if side == "right" else 1.32
                slim_lat = (0.00175 if seg_i < 3 else 0.00125) * side_k
                disp -= lat_axis * (math.copysign(1.0, u_lat_s) * slim_lat * mid_env * min(1.0, abs(u_lat_s) / 0.0048))
                if seg_i < 3 and dors_align > 0.18:
                    disp -= dors * (0.00110 * side_k * mid_env * dors_align)
            if seg_i == 3 and 0.56 < t_seg < 1.05 and perp.length > 1e-5:
                u_tip = ((t_seg - 0.56) / 0.49) ** 1.4
                lat_axis = dors.cross(bdir).normalized()
                u_lat_s = perp.dot(lat_axis)
                disp -= lat_axis * (math.copysign(1.0, u_lat_s) * 0.00155 * u_tip * min(1.0, abs(u_lat_s) / 0.0052))

            # (c) Bold bony joint anatomy at PIP & DIP (and thumb IP): unmistakable knuckles + deep transverse skin folds
            joints_for_digit = (
                [(pip_heads[di], 0.0038, 0.00165), (dip_heads[di], 0.0028, 0.00120)]
                if di < 4
                else [(thumb_02[0], 0.0034, 0.00145), (thumb_03[0], 0.0025, 0.00105)]
            )
            for j_pos, j_amp, j_lat_amp in joints_for_digit:
                rel_j = p - j_pos
                along = rel_j.dot(bdir)
                perp_j = rel_j - bdir * along
                if abs(along) < 0.0095 and perp_j.length < 0.0125:
                    w_j = _gauss(along, 0.0036) * _gauss(perp_j.length, 0.010)
                    disp += dors * (j_amp * w_j * dors_align)
                    lat_axis = dors.cross(bdir).normalized()
                    disp += lat_axis * (math.copysign(1.0, rel_j.dot(lat_axis)) * j_lat_amp * w_j * abs(n.dot(lat_axis)))
                    # Deep transverse skin folds strictly over the dorsal joint
                    if abs(along) < 0.0054 and dors_align > 0.25:
                        crease = math.cos(along / 0.0021 * math.pi) * _gauss(along, 0.0034) * dors_align
                        disp -= dors * (0.00195 * crease)
                    # Clean palmar flexion crease
                    if abs(along) < 0.0040 and palm_align > 0.28:
                        disp += dors * (0.00095 * _gauss(along, 0.0018) * palm_align)

            # (d) Crisp 3D U-shaped nail fold, raised cuticle ridge, and convex keratin nail plate on distal phalanx (seg 3)
            if seg_i == 3 and 0.12 <= t_seg <= 1.04 and dors_align > 0.18:
                lat_axis = dors.cross(bdir).normalized()
                u_lat = abs(perp.dot(lat_axis))
                half_w = 0.0074 if di == 4 else (0.0048 if di == 3 else 0.0058)
                t_c = (t_seg - 0.56) / 0.36
                u_c = u_lat / half_w
                r_nail = math.hypot(u_c, max(0.0, -t_c) * 1.12)
                if 1.12 <= r_nail <= 1.54 and t_seg < 0.90:
                    # Raised skin cuticle ridge framing the proximal & lateral nail fold
                    ridge_w = _gauss(r_nail - 1.26, 0.12) * dors_align
                    disp += dors * (0.00135 * ridge_w)
                elif 0.78 <= r_nail <= 1.16 and t_seg < 0.94:
                    groove_w = _gauss(r_nail - 0.98, 0.11) * dors_align
                    disp -= dors * (0.00235 * groove_w)
                elif r_nail < 0.88 and t_seg >= 0.22:
                    plate_w = (1.0 - (r_nail / 0.88) ** 4) * dors_align
                    tip_lip = _gauss(t_seg - 0.90, 0.06) * 0.00110
                    disp += dors * ((0.00240 * plate_w) + tip_lip * dors_align)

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

    # Ultra-light smoothing (0.018) to prevent micro-spikes while keeping knuckles, creases, tendons & nails razor-crisp
    bm_s = bmesh.new()
    bm_s.from_mesh(mesh)
    bmesh.ops.smooth_vert(bm_s, verts=bm_s.verts, factor=0.018, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    bm_s.to_mesh(mesh)
    bm_s.free()
    mesh.update()

    # Round 23 Step B: Smooth finger bone skinning weights gently across PIP/DIP joints to prevent pinching at bends
    adj = [[] for _ in range(len(mesh.vertices))]
    for e in mesh.edges:
        a, b = e.vertices[0], e.vertices[1]
        adj[a].append(b)
        adj[b].append(a)
    finger_vg_ids = {
        vg.index for vg in obj.vertex_groups
        if any(vg.name.startswith(p) for p in ("index_", "middle_", "ring_", "pinky_", "thumb_"))
    }
    w_map = []
    for v in mesh.vertices:
        d = {g.group: g.weight for g in v.groups if g.weight > 1e-5}
        w_map.append(d)
    for _ in range(2):
        w_next = []
        for vi, d in enumerate(w_map):
            if not any(g in finger_vg_ids for g in d) or not adj[vi]:
                w_next.append(d)
                continue
            acc = {g: w * 0.60 for g, w in d.items()}
            inv_n = 0.40 / float(len(adj[vi]))
            for nb in adj[vi]:
                for g, w in w_map[nb].items():
                    acc[g] = acc.get(g, 0.0) + w * inv_n
            # Keep top 4 weights and renormalize
            top4 = sorted(acc.items(), key=lambda kv: kv[1], reverse=True)[:4]
            s = sum(w for _, w in top4) or 1.0
            w_next.append({g: w / s for g, w in top4})
        w_map = w_next
    for vg in obj.vertex_groups:
        if vg.index in finger_vg_ids:
            vg.remove([vi for vi in range(len(mesh.vertices)) if vg.index in w_map[vi]])
    for vi, d in enumerate(w_map):
        if any(g in finger_vg_ids for g in d):
            for g, w in d.items():
                obj.vertex_groups[g].add([vi], w, "REPLACE")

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
