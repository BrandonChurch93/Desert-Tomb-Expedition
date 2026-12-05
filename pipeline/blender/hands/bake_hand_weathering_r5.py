"""
Round 6 weathered skin + clean anatomical dust-in-folds + keratin nails + sculpted AO/cavity map enhancement
for `public/assets/hands/hands_{albedo,orm}.png`.

Backs up original maps to `out/work/hands_r5/maps_backup/`, bakes true 2048x2048 AO, Pointiness/Cavity,
and bone-space Nail Plate/Cuticle/Tip-Grit masks from the sculpted `hand_left.glb` mesh in Blender Cycles,
and composites:
  - Natural sun-weathered explorer skin tone (balanced so under #ffae54 firelight it reads as natural human skin,
    neither orange nor jaundiced yellow-green)
  - Fine dry desert limestone dust & crease grime settled strictly in knuckle creases, inter-finger folds,
    and tendon valleys (zero blotchy flat-surface smudges)
  - Distinct keratin nail plates (pale rosy-ivory plate, recessed darker cuticle rim, subtle grit under free edge,
    and lower keratin roughness ~0.30 in ORM.g)

Run:
  .tools/blender-4.5.17-linux-x64/blender -b --factory-startup --python pipeline/blender/hands/bake_hand_weathering_r5.py
"""
import math
import os
import shutil
import bpy
import numpy as np
from mathutils import Vector

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
HANDS_DIR = os.path.join(REPO_ROOT, "public", "assets", "hands")
BACKUP_DIR = os.path.join(REPO_ROOT, "out", "work", "hands_r5", "maps_backup")


def _gauss(d: float, sigma: float) -> float:
    x = d / max(sigma, 1e-6)
    return math.exp(-0.5 * x * x)


def paint_nail_mask_vcol(skin_obj, arm_obj):
    """Paint bone-space nail plate (R), cuticle groove (G), and free-edge grit (B) into a color attribute."""
    arm_mat = arm_obj.matrix_world
    mesh_inv = skin_obj.matrix_world.inverted()
    bmap = {}
    for b in arm_obj.data.bones:
        h = mesh_inv @ (arm_mat @ b.head_local)
        t = mesh_inv @ (arm_mat @ b.tail_local)
        bmap[b.name] = (h, t)

    finger_tips = [bmap[f"{f}_03_l"] for f in ("index", "middle", "ring", "pinky") if f"{f}_03_l" in bmap]
    thumb_03 = bmap.get("thumb_03_l")
    all_distal = list(finger_tips) + ([thumb_03] if thumb_03 else [])
    thumb_sgn = 1.0  # left hand

    me = skin_obj.data
    if "NailMask" in me.color_attributes:
        me.color_attributes.remove(me.color_attributes["NailMask"])
    col_attr = me.color_attributes.new(name="NailMask", type="FLOAT_COLOR", domain="POINT")

    for vi, v in enumerate(me.vertices):
        p = v.co
        n = v.normal
        plate_max = 0.0
        groove_max = 0.0
        grit_max = 0.0
        for di, (a, b) in enumerate(all_distal):
            bdir = (b - a).normalized()
            blen = (b - a).length
            rel = p - a
            t = rel.dot(bdir) / max(blen, 1e-5)
            if 0.20 <= t <= 1.08:
                perp = rel - bdir * (t * blen)
                if di < 4:
                    nail_n = Vector((0.0, 0.35, 0.94)).normalized()
                else:
                    nail_n = Vector((thumb_sgn * 0.62, 0.28, 0.73)).normalized()
                align = n.dot(nail_n)
                if align > 0.20 and perp.length < 0.017:
                    lat_axis = nail_n.cross(bdir).normalized()
                    u_lat = abs(perp.dot(lat_axis))
                    half_w = 0.0088 if di == 4 else (0.0062 if di == 3 else 0.0072)
                    t_c = (t - 0.58) / 0.36
                    u_c = u_lat / half_w
                    r_nail = math.hypot(u_c, max(0.0, -t_c) * 1.05)
                    if 0.76 <= r_nail <= 1.38 and t < 0.96:
                        gw = _gauss(r_nail - 1.0, 0.17) * align
                        groove_max = max(groove_max, gw)
                    elif r_nail < 0.90 and t >= 0.22:
                        pw = (1.0 - (r_nail / 0.90) ** 4) * align
                        plate_max = max(plate_max, pw)
                        if t > 0.88:
                            grit_max = max(grit_max, min(1.0, (t - 0.88) / 0.12) * pw)
        col_attr.data[vi].color = (min(1.0, plate_max), min(1.0, groove_max), min(1.0, grit_max), 1.0)


def paint_knuckle_crease_vcol(skin_obj, arm_obj):
    """Paint bone-space knuckle domes (R), joint crease lines (G), and inter-finger gaps (B) so they read in film."""
    arm_mat = arm_obj.matrix_world
    mesh_inv = skin_obj.matrix_world.inverted()
    bmap = {}
    for b in arm_obj.data.bones:
        h = mesh_inv @ (arm_mat @ b.head_local)
        t = mesh_inv @ (arm_mat @ b.tail_local)
        bmap[b.name] = (h, t)

    fingers = ("index", "middle", "ring", "pinky")
    mcp_heads = [bmap[f"{f}_01_l"][0] for f in fingers if f"{f}_01_l" in bmap]
    pip_heads = [bmap[f"{f}_02_l"][0] for f in fingers if f"{f}_02_l" in bmap]
    dip_heads = [bmap[f"{f}_03_l"][0] for f in fingers if f"{f}_03_l" in bmap]
    thumb_02 = bmap.get("thumb_02_l")
    thumb_03 = bmap.get("thumb_03_l")

    me = skin_obj.data
    if "KnuckleCreaseMask" in me.color_attributes:
        me.color_attributes.remove(me.color_attributes["KnuckleCreaseMask"])
    kc_attr = me.color_attributes.new(name="KnuckleCreaseMask", type="FLOAT_COLOR", domain="POINT")

    for vi, v in enumerate(me.vertices):
        p = v.co
        n = v.normal
        dors_z = max(0.0, n.z)
        knuckle_r = 0.0
        crease_g = 0.0
        gap_b = 0.0

        # MCP dorsal knuckles + extensor tendons running toward wrist (2D XY distance so they hit actual dorsal skin!)
        p_xy = Vector((p.x, p.y, 0.0))
        for h in mcp_heads:
            kc = h + Vector((0.0, 0.002, 0.014))
            d_xy = math.hypot(p.x - kc.x, p.y - kc.y)
            d_z = abs(p.z - kc.z)
            if d_xy < 0.022 and d_z < 0.022:
                w = _gauss(d_xy, 0.0085) * _gauss(d_z, 0.014) * (0.25 + 0.75 * dors_z)
                knuckle_r = max(knuckle_r, w)
            # Dorsal tendon ridge running back (-Y) from MCP toward wrist
            if dors_z > 0.20 and p.z > -0.002:
                td_a = Vector((h.x, h.y - 0.002, 0.0))
                td_b = Vector((h.x * 0.45, h.y - 0.075, 0.0))
                ab_t = td_b - td_a
                l2_t = max(ab_t.length_squared, 1e-8)
                u_t = max(0.0, min(1.0, (p_xy - td_a).dot(ab_t) / l2_t))
                d_t = (p_xy - (td_a + ab_t * u_t)).length
                t_fade = math.sin(u_t * math.pi) ** 0.7
                knuckle_r = max(knuckle_r, _gauss(d_t, 0.0044) * t_fade * dors_z * 0.55)

        # Inter-tendon dorsal troughs between adjacent MCP extensor tendons
        if dors_z > 0.20 and p.z > -0.002:
            for fi in range(len(mcp_heads) - 1):
                m0 = Vector((0.5 * (mcp_heads[fi].x + mcp_heads[fi + 1].x), 0.5 * (mcp_heads[fi].y + mcp_heads[fi + 1].y), 0.0))
                m1 = Vector((m0.x * 0.45, m0.y - 0.070, 0.0))
                ab_v = m1 - m0
                l2_v = max(ab_v.length_squared, 1e-8)
                u_v = max(0.0, min(1.0, (p_xy - m0).dot(ab_v) / l2_v))
                d_v = (p_xy - (m0 + ab_v * u_v)).length
                v_fade = math.sin(u_v * math.pi) ** 0.7
                gap_b = max(gap_b, _gauss(d_v, 0.0052) * v_fade * dors_z * 0.52)

        # Distal fingertips vascular blush (encoded into knuckle_r at 0.75 so fingertips also warm/redden naturally)
        for tip_b in [bmap[f"{f}_03_l"] for f in fingers if f"{f}_03_l" in bmap] + ([thumb_03] if thumb_03 else []):
            bdir = (tip_b[1] - tip_b[0]).normalized()
            blen = (tip_b[1] - tip_b[0]).length
            rel_t = p - tip_b[0]
            ut = rel_t.dot(bdir) / max(blen, 1e-5)
            d_perp = (rel_t - bdir * (ut * blen)).length
            if 0.45 < ut < 1.15 and d_perp < 0.016:
                tip_w = _gauss(ut - 0.88, 0.24) * _gauss(d_perp, 0.011)
                knuckle_r = max(knuckle_r, tip_w * 0.82)

        # PIP & DIP dorsal knuckles + transverse dorsal creases + palmar flexion creases
        for fi, f in enumerate(fingers):
            if f"{f}_02_l" not in bmap or f"{f}_03_l" not in bmap:
                continue
            for ji, j_pos in enumerate((pip_heads[fi], dip_heads[fi])):
                ba, bb = bmap[f"{f}_0{ji + 2}_l"]
                bdir = (bb - ba).normalized()
                dors = bdir.cross(Vector((1.0, 0.0, 0.0))).normalized()
                if dors.z < 0:
                    dors = -dors
                rel = p - j_pos
                along = rel.dot(bdir)
                d_rad = (rel - bdir * along).length
                if abs(along) < 0.015 and d_rad < 0.015:
                    d_al = max(0.0, n.dot(dors))
                    p_al = max(0.0, -n.dot(dors))
                    # Knuckle dome highlight around joint
                    kw = _gauss(along, 0.0050) * _gauss(d_rad, 0.011) * d_al
                    knuckle_r = max(knuckle_r, kw * 0.90)
                    # Double transverse dorsal skin crease lines
                    cw = (0.5 + 0.5 * math.cos(along / 0.0020 * math.pi)) * _gauss(along, 0.0038) * d_al
                    crease_g = max(crease_g, cw)
                    # Palmar joint flexion crease
                    pw = _gauss(along, 0.0022) * p_al
                    crease_g = max(crease_g, pw * 0.95)

        # Thumb MCP & IP knuckles + creases
        for th_b in (thumb_02, thumb_03):
            if not th_b:
                continue
            th_dir = (th_b[1] - th_b[0]).normalized()
            rel = p - th_b[0]
            along = rel.dot(th_dir)
            d_rad = (rel - th_dir * along).length
            if abs(along) < 0.015 and d_rad < 0.018:
                th_dors = Vector((0.55, 0.25, 0.80)).normalized()
                d_al = max(0.0, n.dot(th_dors))
                knuckle_r = max(knuckle_r, _gauss(along, 0.0055) * _gauss(d_rad, 0.014) * d_al * 0.85)
                crease_g = max(crease_g, (0.5 + 0.5 * math.cos(along / 0.0022 * math.pi)) * _gauss(along, 0.0038) * d_al)

        # Inter-finger gaps (between adjacent fingers along lateral sides & web)
        for fi in range(len(mcp_heads) - 1):
            a0 = mcp_heads[fi]
            a1 = mcp_heads[fi + 1]
            b0 = pip_heads[fi]
            b1 = pip_heads[fi + 1]
            mid_mcp = 0.5 * (a0 + a1)
            mid_pip = 0.5 * (b0 + b1)
            # Distance to segment between mid_mcp and mid_pip
            ab = mid_pip - mid_mcp
            l2 = max(ab.length_squared, 1e-8)
            t_seg = max(-0.25, min(1.35, (p - mid_mcp).dot(ab) / l2))
            closest = mid_mcp + ab * t_seg
            d_gap = (p - closest).length
            # Stronger on lateral faces between fingers (high |n.x|) and web
            lat_w = 0.35 + 0.65 * abs(n.x)
            gap_b = max(gap_b, _gauss(d_gap, 0.0075) * lat_w)

        kc_attr.data[vi].color = (min(1.0, knuckle_r), min(1.0, crease_g), min(1.0, gap_b), 1.0)


def bake_ao_cavity_nails(size: int = 2048):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=os.path.join(HANDS_DIR, "hand_left.glb"))

    skin_obj = None
    arm_obj = None
    for obj in list(bpy.context.scene.objects):
        if obj.type == "ARMATURE":
            arm_obj = obj
        elif obj.type == "MESH":
            if "cuff" in obj.name.lower() or len(obj.data.vertices) < 1000:
                bpy.data.objects.remove(obj, do_unlink=True)
            else:
                skin_obj = obj
    assert skin_obj is not None, "Could not find sculpted hand skin mesh"
    assert arm_obj is not None, "Could not find hand armature"

    paint_nail_mask_vcol(skin_obj, arm_obj)
    paint_knuckle_crease_vcol(skin_obj, arm_obj)

    skin_obj.modifiers.clear()
    skin_obj.parent = None
    skin_obj.hide_viewport = False
    skin_obj.hide_render = False
    skin_obj.hide_set(False)
    if skin_obj.name not in bpy.context.scene.collection.objects:
        bpy.context.scene.collection.objects.link(skin_obj)
    bpy.context.view_layer.update()

    bpy.context.scene.render.engine = "CYCLES"
    bpy.context.scene.cycles.device = "CPU"
    bpy.context.scene.cycles.samples = 24
    bpy.context.scene.cycles.use_denoising = False
    bpy.context.scene.render.bake.margin = 16

    mat = bpy.data.materials.new("bake_mat")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out_node = nt.nodes.new("ShaderNodeOutputMaterial")
    emit_node = nt.nodes.new("ShaderNodeEmission")
    geom_node = nt.nodes.new("ShaderNodeNewGeometry")
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.44
    ramp.color_ramp.elements[0].color = (0.0, 0.0, 0.0, 1.0)
    ramp.color_ramp.elements[1].position = 0.56
    ramp.color_ramp.elements[1].color = (1.0, 1.0, 1.0, 1.0)
    nt.links.new(geom_node.outputs["Pointiness"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], emit_node.inputs["Color"])
    nt.links.new(emit_node.outputs["Emission"], out_node.inputs["Surface"])

    skin_obj.data.materials.clear()
    skin_obj.data.materials.append(mat)

    bpy.ops.object.select_all(action="DESELECT")
    skin_obj.select_set(True)
    bpy.context.view_layer.objects.active = skin_obj

    tex_node = nt.nodes.new("ShaderNodeTexImage")
    nt.nodes.active = tex_node

    # 1. Bake Pointiness / Cavity
    img_cav = bpy.data.images.new("_bake_cavity", width=size, height=size, alpha=False)
    img_cav.colorspace_settings.name = "Non-Color"
    tex_node.image = img_cav
    bpy.ops.object.bake(type="EMIT")
    cav_arr = np.flipud(np.array(img_cav.pixels[:], dtype=np.float32).reshape((size, size, 4))[:, :, 0])

    # 2. Bake Local Crevice Ambient Occlusion
    ao_node = nt.nodes.new("ShaderNodeAmbientOcclusion")
    ao_node.samples = 16
    ao_node.inputs["Distance"].default_value = 0.032
    nt.links.new(ao_node.outputs["AO"], emit_node.inputs["Color"])

    img_ao = bpy.data.images.new("_bake_ao", width=size, height=size, alpha=False)
    img_ao.colorspace_settings.name = "Non-Color"
    tex_node.image = img_ao
    bpy.ops.object.bake(type="EMIT")
    ao_arr = np.flipud(np.array(img_ao.pixels[:], dtype=np.float32).reshape((size, size, 4))[:, :, 0])

    # 3. Bake Nail Mask (R=plate, G=cuticle groove, B=free-edge grit)
    attr_node = nt.nodes.new("ShaderNodeAttribute")
    attr_node.attribute_name = "NailMask"
    nt.links.new(attr_node.outputs["Color"], emit_node.inputs["Color"])

    img_nail = bpy.data.images.new("_bake_nail", width=size, height=size, alpha=False)
    img_nail.colorspace_settings.name = "Non-Color"
    tex_node.image = img_nail
    bpy.ops.object.bake(type="EMIT")
    nail_arr = np.flipud(np.array(img_nail.pixels[:], dtype=np.float32).reshape((size, size, 4))[:, :, :3])

    # 4. Bake Knuckle / Crease / Inter-finger Gap Mask
    attr_node.attribute_name = "KnuckleCreaseMask"
    img_kc = bpy.data.images.new("_bake_kc", width=size, height=size, alpha=False)
    img_kc.colorspace_settings.name = "Non-Color"
    tex_node.image = img_kc
    bpy.ops.object.bake(type="EMIT")
    kc_arr = np.flipud(np.array(img_kc.pixels[:], dtype=np.float32).reshape((size, size, 4))[:, :, :3])

    # 5. Bake UV coverage mask (1.0 on all hand/arm islands in the new re-packed UV0)
    emit_node.inputs["Color"].default_value = (1.0, 1.0, 1.0, 1.0)
    for l in list(nt.links):
        if l.to_socket == emit_node.inputs["Color"]:
            nt.links.remove(l)
    img_cov = bpy.data.images.new("_bake_cov", width=size, height=size, alpha=False)
    img_cov.colorspace_settings.name = "Non-Color"
    tex_node.image = img_cov
    bpy.ops.object.bake(type="EMIT")
    cov_arr = np.flipud(np.array(img_cov.pixels[:], dtype=np.float32).reshape((size, size, 4))[:, :, 0])

    return ao_arr, cav_arr, nail_arr, kc_arr, cov_arr


def _warp_old_uv_to_new(img_old: np.ndarray) -> np.ndarray:
    """Remap an image from the old MPFB UV0 atlas to the Round 16 re-packed UV0 atlas."""
    h, w = img_old.shape[:2]
    # Note: image row 0 is v=1.0 (top), row h-1 is v=0.0 (bottom)
    u_grid = (np.arange(w, dtype=np.float32) + 0.5) / w
    v_grid = 1.0 - (np.arange(h, dtype=np.float32) + 0.5) / h
    uu, vv = np.meshgrid(u_grid, v_grid)

    # Inverse of sculpt_hands_r5.py UV0 re-pack:
    # HAND: u_new = 0.030 + (u_old - 0.3561) * 4.45, v_new = 0.030 + (v_old - 0.0200) * 4.45
    # ARM:  u_new = 0.870 + (u_old - 0.0200),        v_new = 0.030 + (v_old - 0.8619)
    is_arm = (uu >= 0.860) & (vv <= 0.165)
    u_old = np.where(is_arm, 0.0200 + (uu - 0.870), 0.3561 + (uu - 0.030) / 4.45)
    v_old = np.where(is_arm, 0.8619 + (vv - 0.030), 0.0200 + (vv - 0.030) / 4.45)

    x_old = np.clip((u_old * w - 0.5).astype(np.int32), 0, w - 1)
    y_old = np.clip(((1.0 - v_old) * h - 0.5).astype(np.int32), 0, h - 1)
    return img_old[y_old, x_old]


def composite_maps(ao_arr: np.ndarray, cav_arr: np.ndarray, nail_arr: np.ndarray, kc_arr: np.ndarray, cov_arr: np.ndarray):
    os.makedirs(BACKUP_DIR, exist_ok=True)
    for fname in ("hands_albedo.png", "hands_normal.png", "hands_orm.png"):
        src = os.path.join(HANDS_DIR, fname)
        bak = os.path.join(BACKUP_DIR, fname)
        if not os.path.exists(bak):
            shutil.copy2(src, bak)

    def load_png(path: str) -> np.ndarray:
        im = bpy.data.images.load(path, check_existing=False)
        w, h = im.size
        arr = np.array(im.pixels[:], dtype=np.float32).reshape((h, w, 4))
        bpy.data.images.remove(im)
        return np.flipud(arr)

    def save_png(path: str, arr_rgb_or_rgba: np.ndarray, is_srgb: bool):
        h, w = arr_rgb_or_rgba.shape[:2]
        if arr_rgb_or_rgba.shape[2] == 3:
            rgba = np.ones((h, w, 4), dtype=np.float32)
            rgba[:, :, :3] = arr_rgb_or_rgba
        else:
            rgba = arr_rgb_or_rgba
        rgba = np.clip(rgba, 0.0, 1.0)
        rgba_bl = np.flipud(rgba)
        im = bpy.data.images.new("_save_tmp", width=w, height=h, alpha=False)
        im.colorspace_settings.name = "sRGB" if is_srgb else "Non-Color"
        im.pixels.foreach_set(rgba_bl.ravel())
        im.filepath_raw = path
        im.file_format = "PNG"
        im.save()
        bpy.data.images.remove(im)

    albedo_old = load_png(os.path.join(BACKUP_DIR, "hands_albedo.png"))[:, :, :3]
    orm_old = load_png(os.path.join(BACKUP_DIR, "hands_orm.png"))[:, :, :3]
    albedo = _warp_old_uv_to_new(albedo_old)
    orm = _warp_old_uv_to_new(orm_old)

    # Valid UV island mask from baked UV0 coverage
    valid = np.clip(cov_arr, 0.0, 1.0)

    def box_blur_2d(img: np.ndarray, r: int) -> np.ndarray:
        pad = np.pad(img, ((r, r), (r, r), (0, 0)), mode="edge")
        cs = np.cumsum(pad, axis=0)
        h_blur = (cs[2 * r :, :, :] - np.vstack([np.zeros((1, pad.shape[1], pad.shape[2]), dtype=img.dtype), cs[: -2 * r - 1, :, :]])) / (2 * r + 1)
        cs2 = np.cumsum(h_blur, axis=1)
        out = (cs2[:, 2 * r :, :] - np.hstack([np.zeros((h_blur.shape[0], 1, h_blur.shape[2]), dtype=img.dtype), cs2[:, : -2 * r - 1, :]])) / (2 * r + 1)
        return out[: img.shape[0], : img.shape[1], :]

    # 1. Living human skin base under firelight (seamless across wrist — no MPFB UV-seam halo from albedo_old!)
    h_sz, w_sz = ao_arr.shape
    rng = np.random.default_rng(20261216)
    # Multi-scale organic mottling + true fine 1px/2px human skin pores (no coarse 4px pebble blocks)
    macro_n = rng.uniform(0.0, 1.0, size=(h_sz // 32, w_sz // 32, 1)).astype(np.float32)
    macro_n = box_blur_2d(np.repeat(np.repeat(macro_n, 32, axis=0), 32, axis=1), 18)[:, :, 0]
    coarse_n = rng.uniform(0.0, 1.0, size=(h_sz // 16, w_sz // 16, 1)).astype(np.float32)
    coarse_n = box_blur_2d(np.repeat(np.repeat(coarse_n, 16, axis=0), 16, axis=1), 8)[:h_sz, :w_sz, 0]
    med_n = rng.uniform(0.0, 1.0, size=(h_sz // 4, w_sz // 4, 1)).astype(np.float32)
    med_n = box_blur_2d(np.repeat(np.repeat(med_n, 4, axis=0), 4, axis=1), 3)[:h_sz, :w_sz, 0]
    fine2_n = rng.uniform(0.0, 1.0, size=(h_sz // 2, w_sz // 2, 1)).astype(np.float32)
    fine2_n = box_blur_2d(np.repeat(np.repeat(fine2_n, 2, axis=0), 2, axis=1), 1)[:h_sz, :w_sz, 0]
    fine_n = rng.uniform(0.0, 1.0, size=(h_sz, w_sz)).astype(np.float32)
    cool_n = rng.uniform(0.0, 1.0, size=(h_sz // 32, w_sz // 32, 1)).astype(np.float32)
    cool_n = box_blur_2d(np.repeat(np.repeat(cool_n, 32, axis=0), 32, axis=1), 12)[:h_sz, :w_sz, 0]

    # Seamless wrist-to-hand base tone (eliminates the old MPFB UV-island tonal seam at the wrist!)
    u_g = (np.arange(w_sz, dtype=np.float32) + 0.5) / w_sz
    v_g = 1.0 - (np.arange(h_sz, dtype=np.float32) + 0.5) / h_sz
    uu_g, vv_g = np.meshgrid(u_g, v_g)
    is_arm_uv = ((uu_g >= 0.855) & (vv_g <= 0.175)).astype(np.float32)
    # Gently neutralize AO/cavity discontinuity on the arm UV island so wrist meets forearm seamlessly
    ao_arr = ao_arr * (1.0 - 0.70 * is_arm_uv) + np.maximum(ao_arr, 0.88) * (0.70 * is_arm_uv)
    cav_arr = cav_arr * (1.0 - 0.75 * is_arm_uv) + 0.50 * (0.75 * is_arm_uv)

    # R26 final: sun-baked, weathered desert-explorer skin (kills smooth pale doll-like look!)
    base_tone = np.array([0.30, 0.22, 0.16], dtype=np.float32)[None, None, :]
    skin = np.broadcast_to(base_tone, (h_sz, w_sz, 3)).copy()

    # Rich multi-scale organic mottling: sun freckles, earthy weathered variation & crisp pore grain
    mottle_warm = (coarse_n * 0.42 + med_n * 0.26 + fine2_n * 0.18 + fine_n * 0.14) - 0.5
    mottle_cool = (macro_n * 0.60 + cool_n * 0.40) - 0.5
    # Attenuate mottling softly on the arm UV island so no UV-seam step appears at the wrist
    m_att = 1.0 - 0.65 * is_arm_uv
    skin[:, :, 0] *= (1.0 + (0.32 * mottle_warm - 0.18 * mottle_cool) * m_att)
    skin[:, :, 1] *= (1.0 + (0.24 * mottle_warm + 0.06 * mottle_cool) * m_att)
    skin[:, :, 2] *= (1.0 + (0.14 * mottle_warm + 0.18 * mottle_cool) * m_att)

    # 2. Anatomical skin tone map (R24 Step 4):
    #    - Restrained warm-umber knuckle & fingertip blush (no plastic pink!)
    #    - Paler taut skin on dorsal extensor tendon crests & knuckles
    #    - Dark tomb dirt & grime settled into joint creases, knuckle wrinkles & inter-tendon hollows
    crease = np.clip((0.49 - cav_arr) / 0.18, 0.0, 1.0)
    ridge = np.clip((cav_arr - 0.52) / 0.20, 0.0, 1.0)
    deep_fold = np.clip((0.88 - ao_arr) / 0.40, 0.0, 1.0)
    kc_knuckle = np.clip(kc_arr[:, :, 0], 0.0, 1.0) * valid
    kc_crease = np.clip(kc_arr[:, :, 1], 0.0, 1.0) * valid
    kc_gap = np.clip(kc_arr[:, :, 2], 0.0, 1.0) * valid

    # Subtle weathered knuckle warmth (restrained so skin never reads pink/plastic)
    flush_w = np.clip(kc_knuckle * (1.0 - 0.72 * kc_crease), 0.0, 0.75) * valid
    flush_col = np.array([0.46, 0.29, 0.20], dtype=np.float32)
    skin = skin * (1.0 - flush_w[:, :, None] * 0.36) + flush_col[None, None, :] * (flush_w[:, :, None] * 0.36)

    # Paler taut weathered skin over bony ridges & extensor tendons so tendons read clearly
    taut_w = np.clip((ridge * 0.55 + kc_knuckle * 0.25) * (1.0 - 0.75 * kc_crease), 0.0, 0.48) * valid
    taut_col = np.array([0.52, 0.45, 0.37], dtype=np.float32)
    skin = skin * (1.0 - taut_w[:, :, None]) + taut_col[None, None, :] * taut_w[:, :, None]

    # Deep shadowed valleys & dark tomb dirt settled in joint creases, knuckle folds & inter-tendon hollows
    gap_w = np.clip(deep_fold * 0.78 + kc_gap * 0.96, 0.0, 0.96)
    crease_w = np.clip(crease * 0.58 + kc_crease * 0.96, 0.0, 0.96)
    shadow_r = np.clip(gap_w * 0.76 + crease_w * 0.68, 0.0, 0.90)
    shadow_g = np.clip(gap_w * 0.80 + crease_w * 0.74, 0.0, 0.92)
    shadow_b = np.clip(gap_w * 0.84 + crease_w * 0.78, 0.0, 0.94)
    skin[:, :, 0] *= (1.0 - shadow_r)
    skin[:, :, 1] *= (1.0 - shadow_g)
    skin[:, :, 2] *= (1.0 - shadow_b)

    # Gritty dark earth & desert limestone dirt settled into recessed creases & inter-finger webs
    dirt_mask = np.clip((crease * 0.45 + kc_crease * 0.55 + kc_gap * 0.40) * (0.55 + 0.45 * med_n), 0.0, 0.52) * valid
    dirt_col = np.array([0.13, 0.10, 0.075], dtype=np.float32)
    skin = skin * (1.0 - dirt_mask[:, :, None]) + dirt_col[None, None, :] * dirt_mask[:, :, None]

    # 3. Pale keratin fingernails: raised cuticle ridge, dark dirt-lined cuticle fold, weathered ivory nail plate + grit under free edge
    nail_plate = np.clip(nail_arr[:, :, 0], 0.0, 1.0) * valid
    nail_groove = np.clip(nail_arr[:, :, 1], 0.0, 1.0) * valid
    nail_grit = np.clip(nail_arr[:, :, 2], 0.0, 1.0) * valid
    # Synthesize crisp raised cuticle ridge halo immediately outside the nail groove
    groove_dil = box_blur_2d(nail_groove[:, :, None], 5)[:, :, 0]
    cuticle_ridge = np.clip(groove_dil * 1.75 - nail_groove * 1.10 - nail_plate * 1.80, 0.0, 1.0) * valid

    # Subtle paler taut skin along the raised cuticle ridge
    ridge_col = np.array([0.50, 0.42, 0.35], dtype=np.float32)
    skin = skin * (1.0 - 0.40 * cuticle_ridge[:, :, None]) + ridge_col[None, None, :] * (0.40 * cuticle_ridge[:, :, None])
    # Subtle natural cuticle border shadow (R29 Item 7: never 88% black cap on fingertips!)
    skin[:, :, 0] *= (1.0 - 0.28 * nail_groove)
    skin[:, :, 1] *= (1.0 - 0.30 * nail_groove)
    skin[:, :, 2] *= (1.0 - 0.32 * nail_groove)
    # Natural weathered keratin nail plate (warm rosy-ivory, distinct from skin without black rim)
    nail_col = np.array([0.66, 0.58, 0.52], dtype=np.float32)
    skin = skin * (1.0 - 0.88 * nail_plate[:, :, None]) + nail_col[None, None, :] * (0.88 * nail_plate[:, :, None])
    # Very subtle warm-brown dust under free edge (R29 Item 7: kills black fingertip caps)
    grit_col = np.array([0.34, 0.27, 0.21], dtype=np.float32)
    skin = skin * (1.0 - 0.24 * nail_grit[:, :, None]) + grit_col[None, None, :] * (0.24 * nail_grit[:, :, None])

    out_albedo = np.array([0.36, 0.29, 0.23], dtype=np.float32)[None, None, :] * (1.0 - valid[:, :, None]) + np.clip(skin, 0.0, 1.0) * valid[:, :, None]

    # 4. Update ORM: clean sculpted AO with realistic floor (0.38, never 0.04 black!) + keratin nails (0.24 rough)
    out_orm = np.zeros_like(orm)
    out_orm[:, :, 0] = np.clip(ao_arr * (1.0 - 0.34 * kc_gap - 0.28 * kc_crease - 0.16 * nail_groove), 0.38, 1.0)
    rough_breakup = (fine_n - 0.5) * 0.07 + (fine2_n - 0.5) * 0.06 + (coarse_n - 0.5) * 0.06
    base_rough = np.clip(0.76 + dirt_mask * 0.14 + kc_crease * 0.12 - kc_knuckle * 0.08 + rough_breakup, 0.58, 0.94)
    # Keratin nail sheen (0.20 roughness) clearly separated from dry weathered skin
    out_orm[:, :, 1] = np.clip(base_rough * (1.0 - nail_plate) + 0.20 * nail_plate, 0.20, 0.94)
    out_orm[:, :, 2] = 0.0

    # 5. Crisp anatomical normal map (fine skin pores, prominent knuckles/tendons, deep joint creases, crisp cuticle & nail plate)
    cav_smooth = box_blur_2d(cav_arr[:, :, None], 3)[:, :, 0]
    ao_smooth = box_blur_2d(ao_arr[:, :, None], 4)[:, :, 0]
    kc_crease_s = box_blur_2d(kc_crease[:, :, None], 2)[:, :, 0]
    kc_knuckle_s = box_blur_2d(kc_knuckle[:, :, None], 3)[:, :, 0]
    kc_gap_s = box_blur_2d(kc_gap[:, :, None], 3)[:, :, 0]
    # Fine human skin micro-pores & dry grain + pronounced dorsal tendons/knuckles for wide-view readability (R25 Item D)
    pore_field = ((fine2_n - 0.5) * 0.052 + (fine_n - 0.5) * 0.040) * (1.0 - 0.92 * nail_plate)
    height_field = (
        (cav_smooth - 0.5) * 0.42
        + (ao_smooth - 0.85) * 0.24
        + kc_knuckle_s * 0.58
        - kc_gap_s * 0.62
        - kc_crease_s * 0.76
        + cuticle_ridge * 0.65
        - nail_groove * 1.00
        + nail_plate * 0.80
        + pore_field
    ).astype(np.float32)
    gx = np.zeros_like(height_field)
    gy = np.zeros_like(height_field)
    gx[:, 1:-1] = (height_field[:, 2:] - height_field[:, :-2]) * 3.65
    gy[1:-1, :] = (height_field[2:, :] - height_field[:-2, :]) * 3.65
    nz = np.ones_like(height_field)
    nlen = np.sqrt(gx * gx + gy * gy + nz * nz) + 1e-6
    out_norm = np.stack([
        (-gx / nlen) * 0.5 + 0.5,
        (gy / nlen) * 0.5 + 0.5,
        (nz / nlen) * 0.5 + 0.5,
    ], axis=-1)
    flat_n = np.array([0.5, 0.5, 1.0], dtype=np.float32)[None, None, :]
    out_norm = flat_n * (1.0 - valid[:, :, None]) + out_norm * valid[:, :, None]

    save_png(os.path.join(HANDS_DIR, "hands_albedo.png"), out_albedo, is_srgb=True)
    save_png(os.path.join(HANDS_DIR, "hands_normal.png"), out_norm, is_srgb=False)
    save_png(os.path.join(HANDS_DIR, "hands_orm.png"), out_orm, is_srgb=False)
    print(
        f"[bake_hand_weathering_r16] updated hands_albedo.png (mean={out_albedo.mean(axis=(0,1)).round(3)}), "
        f"hands_normal.png & hands_orm.png (ao_mean={out_orm[:,:,0].mean():.3f}, "
        f"rough_mean={out_orm[:,:,1].mean():.3f}, nail_px={(nail_plate > 0.25).sum()}, valid_frac={valid.mean():.3f})"
    )


if __name__ == "__main__":
    ao, cav, nail, kc, cov = bake_ao_cavity_nails(2048)
    composite_maps(ao, cav, nail, kc, cov)
