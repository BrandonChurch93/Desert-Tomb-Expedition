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
                    half_w = 0.0078 if di == 4 else (0.0052 if di == 3 else 0.0062)
                    t_c = (t - 0.62) / 0.33
                    u_c = u_lat / half_w
                    r_nail = math.hypot(u_c, max(0.0, -t_c) * 1.10)
                    if 0.78 <= r_nail <= 1.35 and t < 0.96:
                        gw = _gauss(r_nail - 1.0, 0.16) * align
                        groove_max = max(groove_max, gw)
                    elif r_nail < 0.88 and t >= 0.28:
                        pw = (1.0 - (r_nail / 0.88) ** 4) * align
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

        # MCP dorsal knuckles + extensor tendons running toward wrist so dorsal form reads at hands.test
        for h in mcp_heads:
            kc = h + Vector((0.0, 0.002, 0.009))
            w = _gauss((p - kc).length, 0.0098) * (0.25 + 0.75 * dors_z)
            knuckle_r = max(knuckle_r, w)
            # Dorsal tendon ridge running back (-Y) from MCP toward wrist
            td_end = h + Vector((0.0, -0.062, 0.006))
            ab_t = td_end - kc
            l2_t = max(ab_t.length_squared, 1e-8)
            u_t = max(0.0, min(1.0, (p - kc).dot(ab_t) / l2_t))
            d_t = (p - (kc + ab_t * u_t)).length
            t_fade = math.sin(u_t * math.pi)
            knuckle_r = max(knuckle_r, _gauss(d_t, 0.0046) * t_fade * dors_z * 0.86)

        # Inter-tendon dorsal troughs between adjacent MCP extensor tendons so tendons & knuckles carve light/shade!
        for fi in range(len(mcp_heads) - 1):
            m0 = 0.5 * (mcp_heads[fi] + mcp_heads[fi + 1]) + Vector((0.0, 0.0, 0.007))
            m1 = m0 + Vector((0.0, -0.056, -0.001))
            ab_v = m1 - m0
            l2_v = max(ab_v.length_squared, 1e-8)
            u_v = max(0.0, min(1.0, (p - m0).dot(ab_v) / l2_v))
            d_v = (p - (m0 + ab_v * u_v)).length
            v_fade = math.sin(u_v * math.pi)
            gap_b = max(gap_b, _gauss(d_v, 0.0052) * v_fade * dors_z * 0.68)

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

    return ao_arr, cav_arr, nail_arr, kc_arr


def composite_maps(ao_arr: np.ndarray, cav_arr: np.ndarray, nail_arr: np.ndarray, kc_arr: np.ndarray):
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

    albedo = load_png(os.path.join(BACKUP_DIR, "hands_albedo.png"))[:, :, :3]
    orm = load_png(os.path.join(BACKUP_DIR, "hands_orm.png"))[:, :, :3]

    # Mask valid UV texels (non-black background)
    lum = albedo[:, :, 0] * 0.299 + albedo[:, :, 1] * 0.587 + albedo[:, :, 2] * 0.114
    valid = np.clip((lum - 0.02) / 0.04, 0.0, 1.0)

    # 0. Lift out any dark drawn vein lines baked into the base MPFB albedo (flat-skin dark streaks),
    # while keeping genuine sculpted creases from baked Cycles AO & cavity below!
    # Fast separable box blur (radius 14 px) using cumulative sums
    def box_blur_2d(img: np.ndarray, r: int) -> np.ndarray:
        pad = np.pad(img, ((r, r), (r, r), (0, 0)), mode="edge")
        cs = np.cumsum(pad, axis=0)
        h_blur = (cs[2 * r :, :, :] - np.vstack([np.zeros((1, pad.shape[1], pad.shape[2]), dtype=img.dtype), cs[: -2 * r - 1, :, :]])) / (2 * r + 1)
        cs2 = np.cumsum(h_blur, axis=1)
        out = (cs2[:, 2 * r :, :] - np.hstack([np.zeros((h_blur.shape[0], 1, h_blur.shape[2]), dtype=img.dtype), cs2[:, : -2 * r - 1, :]])) / (2 * r + 1)
        return out[: img.shape[0], : img.shape[1], :]

    local_avg = box_blur_2d(albedo, 14)
    local_lum = local_avg[:, :, 0] * 0.299 + local_avg[:, :, 1] * 0.587 + local_avg[:, :, 2] * 0.114
    # Pixels darker than local skin average on non-deep-AO skin are painted vein streaks -> blend them out
    vein_streak = np.clip((local_lum - lum - 0.015) / 0.08, 0.0, 1.0) * np.clip((ao_arr - 0.55) / 0.25, 0.0, 1.0)
    clean_albedo = albedo * (1.0 - 0.85 * vein_streak[:, :, None]) + local_avg * (0.85 * vein_streak[:, :, None])

    # 1. Desaturated cool-neutral weathered explorer skin so under #ff9838 firelight it reads natural human skin (not flat saturated orange)
    c_lum = clean_albedo[:, :, 0] * 0.299 + clean_albedo[:, :, 1] * 0.587 + clean_albedo[:, :, 2] * 0.114
    desat = np.stack([c_lum, c_lum, c_lum], axis=-1)
    skin = clean_albedo * 0.44 + desat * 0.56
    skin[:, :, 0] *= 0.62
    skin[:, :, 1] *= 0.64
    skin[:, :, 2] *= 0.66

    # Subtle fine pore/skin breakup (reduced coarse mottling so skin reads smooth & organic, not lumpy clay)
    rng = np.random.default_rng(20261207)
    h_sz, w_sz = ao_arr.shape
    coarse_n = rng.uniform(0.0, 1.0, size=(h_sz // 16, w_sz // 16, 1)).astype(np.float32)
    coarse_n = np.repeat(np.repeat(coarse_n, 16, axis=0), 16, axis=1)
    coarse_n = box_blur_2d(coarse_n, 10)[:, :, 0]
    med_n = rng.uniform(0.0, 1.0, size=(h_sz // 4, w_sz // 4, 1)).astype(np.float32)
    med_n = np.repeat(np.repeat(med_n, 4, axis=0), 4, axis=1)
    med_n = box_blur_2d(med_n, 3)[:, :, 0]
    fine_n = rng.uniform(0.0, 1.0, size=(h_sz, w_sz)).astype(np.float32)
    mottle = (coarse_n * 0.35 + med_n * 0.35 + fine_n * 0.30) - 0.5
    skin *= (1.0 + 0.08 * mottle)[:, :, None]

    # 2. Clean knuckle creases, bony knuckle tonal shift, & dark inter-finger gaps (reads in FILM, not only clay!)
    crease = np.clip((0.49 - cav_arr) / 0.18, 0.0, 1.0)
    ridge = np.clip((cav_arr - 0.52) / 0.20, 0.0, 1.0)
    deep_fold = np.clip((0.84 - ao_arr) / 0.40, 0.0, 1.0)
    kc_knuckle = np.clip(kc_arr[:, :, 0], 0.0, 1.0) * valid
    kc_crease = np.clip(kc_arr[:, :, 1], 0.0, 1.0) * valid
    kc_gap = np.clip(kc_arr[:, :, 2], 0.0, 1.0) * valid

    # Rich anatomical shadow in inter-finger gaps & joint creases so fingers separate cleanly in film (no mitten!)
    # Base mid-skin hue stays untouched (no tuning against #ff9838); only local tonal contrast at gaps, creases, knuckles & nails is deepened.
    gap_w = np.clip(deep_fold * 0.72 + kc_gap * 0.96, 0.0, 0.98)
    crease_w = np.clip(crease * 0.58 + kc_crease * 0.92, 0.0, 0.96)
    shadow_r = np.clip(gap_w * 0.84 + crease_w * 0.64, 0.0, 0.88)
    shadow_g = np.clip(gap_w * 0.88 + crease_w * 0.70, 0.0, 0.91)
    shadow_b = np.clip(gap_w * 0.90 + crease_w * 0.74, 0.0, 0.92)
    skin[:, :, 0] *= (1.0 - shadow_r)
    skin[:, :, 1] *= (1.0 - shadow_g)
    skin[:, :, 2] *= (1.0 - shadow_b)

    # Fine dry limestone dust settled strictly inside recessed knuckle creases (subtle, never chalky)
    dust_mask = np.clip((crease * 0.30 + kc_crease * 0.18) * (0.65 + 0.35 * med_n) * np.clip((ao_arr - 0.40) / 0.35, 0.0, 1.0), 0.0, 0.18) * valid
    dust_col = np.array([0.46, 0.41, 0.35], dtype=np.float32)
    skin = skin * (1.0 - dust_mask[:, :, None]) + dust_col[None, None, :] * dust_mask[:, :, None]

    # Distinct stretched-skin bony knuckle & tendon highlight tone (reads clearly at hands.test distance!)
    knuckle_col = np.array([0.82, 0.76, 0.73], dtype=np.float32)
    knuckle_w = np.clip((ridge * 0.44 + kc_knuckle * 0.84) * (1.0 - 0.90 * kc_crease), 0.0, 0.78) * valid
    skin = skin * (1.0 - knuckle_w[:, :, None]) + knuckle_col[None, None, :] * knuckle_w[:, :, None]

    # 3. Clearly readable pale keratin nail plates, deep cuticle grooves & subtle free-edge dirt
    nail_plate = np.clip(nail_arr[:, :, 0], 0.0, 1.0) * valid
    nail_groove = np.clip(nail_arr[:, :, 1], 0.0, 1.0) * valid
    nail_grit = np.clip(nail_arr[:, :, 2], 0.0, 1.0) * valid

    skin *= (1.0 - 0.92 * nail_groove)[:, :, None]
    nail_col = np.array([0.96, 0.93, 0.91], dtype=np.float32)
    skin = skin * (1.0 - 0.98 * nail_plate[:, :, None]) + nail_col[None, None, :] * (0.98 * nail_plate[:, :, None])
    grit_col = np.array([0.08, 0.06, 0.04], dtype=np.float32)
    skin = skin * (1.0 - 0.78 * nail_grit[:, :, None]) + grit_col[None, None, :] * (0.78 * nail_grit[:, :, None])

    out_albedo = albedo * (1.0 - valid[:, :, None]) + np.clip(skin, 0.0, 1.0) * valid[:, :, None]

    # 4. Update ORM: strong sculpted AO + inter-finger gap AO in R; matte skin (0.76..0.94), smoother knuckles (0.44) & glossy keratin nails (0.16) in G
    out_orm = orm.copy()
    out_orm[:, :, 0] = np.clip((orm[:, :, 0] * 0.12 + ao_arr * 0.88) * (1.0 - 0.56 * kc_gap - 0.40 * kc_crease), 0.03, 1.0)
    rough_breakup = (fine_n - 0.5) * 0.10 + (coarse_n - 0.5) * 0.06
    base_rough = np.clip(0.80 + dust_mask * 0.12 - kc_knuckle * 0.34 + rough_breakup, 0.44, 0.94)
    out_orm[:, :, 1] = np.clip(base_rough * (1.0 - nail_plate) + 0.16 * nail_plate, 0.16, 0.94)

    # 5. Clean anatomical skin normal (sharper knuckles, tendons, creases, nails so form reads at hands.test!)
    cav_smooth = box_blur_2d(cav_arr[:, :, None], 4)[:, :, 0]
    ao_smooth = box_blur_2d(ao_arr[:, :, None], 5)[:, :, 0]
    kc_crease_s = box_blur_2d(kc_crease[:, :, None], 2)[:, :, 0]
    kc_knuckle_s = box_blur_2d(kc_knuckle[:, :, None], 3)[:, :, 0]
    kc_gap_s = box_blur_2d(kc_gap[:, :, None], 3)[:, :, 0]
    height_field = (
        (cav_smooth - 0.5) * 0.82
        + (ao_smooth - 0.85) * 0.36
        + kc_knuckle_s * 0.62
        - kc_gap_s * 0.48
        - kc_crease_s * 0.68
        + nail_plate * 0.54
        - nail_groove * 0.68
    ).astype(np.float32)
    gx = np.zeros_like(height_field)
    gy = np.zeros_like(height_field)
    gx[:, 1:-1] = (height_field[:, 2:] - height_field[:, :-2]) * 3.60
    gy[1:-1, :] = (height_field[2:, :] - height_field[:-2, :]) * 3.60
    nz = np.ones_like(height_field)
    nlen = np.sqrt(gx * gx + gy * gy + nz * nz) + 1e-6
    out_norm = np.stack([
        (-gx / nlen) * 0.5 + 0.5,
        (gy / nlen) * 0.5 + 0.5,
        (nz / nlen) * 0.5 + 0.5,
    ], axis=-1)
    # Keep flat neutral (0.5, 0.5, 1.0) outside valid UV islands
    flat_n = np.array([0.5, 0.5, 1.0], dtype=np.float32)[None, None, :]
    out_norm = flat_n * (1.0 - valid[:, :, None]) + out_norm * valid[:, :, None]

    save_png(os.path.join(HANDS_DIR, "hands_albedo.png"), out_albedo, is_srgb=True)
    save_png(os.path.join(HANDS_DIR, "hands_normal.png"), out_norm, is_srgb=False)
    save_png(os.path.join(HANDS_DIR, "hands_orm.png"), out_orm, is_srgb=False)
    print(
        f"[bake_hand_weathering_r10] updated hands_albedo.png (mean={out_albedo.mean(axis=(0,1)).round(3)}), "
        f"hands_normal.png (fine non-pebbled skin), & hands_orm.png (ao_mean={out_orm[:,:,0].mean():.3f}, "
        f"rough_mean={out_orm[:,:,1].mean():.3f}, nail_px={(nail_plate > 0.25).sum()})"
    )


if __name__ == "__main__":
    ao, cav, nail, kc = bake_ao_cavity_nails(2048)
    composite_maps(ao, cav, nail, kc)
