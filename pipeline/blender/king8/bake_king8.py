"""Bake King 8's 2048x2048 PBR maps (albedo, normal, ORM) and export king8.glb + manifest.json.

Materials match T-E's own neutral colours (hammered gold, deep lapis blue robe with
scattered metallic 5-pointed gold stars and fine gold veins, turquoise & carnelian red
inlays, beaded lapis/gold cap, polished silver-grey mirror) without tinting to firelight.

Run with:
  .tools/blender-4.5.17-linux-x64/blender -b --python pipeline/blender/king8/bake_king8.py
"""

import json
import math
import os
import sys

import bpy
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import (
    PUBLIC_DIR as ASSETS_DIR,
    WORK_DIR,
    find_solid,
    load_gallery_layout,
    sha256_file,
    three_to_blender,
)


def king8_layout():
    area = load_gallery_layout()
    solid_name = "Gold king, right 3: King 8 (P08: blue star robe, tall crown)"
    s = find_solid(area, solid_name)
    cx, cy, cz = s["centre"]
    sx, sy, sz = s["size"]
    return {
        "solid_name": solid_name,
        "centre": [cx, cy, cz],
        "size": [sx, sy, sz],
        "base_three": [cx, round(cy - sy * 0.5, 4), cz],
    }

TEX_SIZE = 2048
MARGIN = 16


def _setup_cycles(samples=8):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = samples
    scene.cycles.use_adaptive_sampling = False
    scene.cycles.use_denoising = False
    scene.cycles.max_bounces = 4
    scene.cycles.diffuse_bounces = 2
    scene.cycles.glossy_bounces = 2
    if scene.world is None:
        w = bpy.data.worlds.new("World")
        w.use_nodes = True
        scene.world = w
    scene.render.bake.margin = MARGIN
    scene.render.bake.use_clear = True
    scene.render.bake.use_selected_to_active = False


def _unwrap_main_uv(obj):
    """Create UVMap (TEXCOORD_0) via Smart UV Project (before PBR baking)."""
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    mesh = obj.data

    while mesh.uv_layers:
        mesh.uv_layers.remove(mesh.uv_layers[0])

    uv_main = mesh.uv_layers.new(name="UVMap")
    mesh.uv_layers.active = uv_main
    uv_main.active_render = True
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(
        angle_limit=math.radians(66.0),
        island_margin=0.002,
        area_weight=1.0,
        correct_aspect=True,
        scale_to_bounds=True,
    )
    bpy.ops.object.mode_set(mode="OBJECT")
    print(f"[king8-bake] Created UVMap: {[u.name for u in mesh.uv_layers]}")


def _unwrap_lightmap_uv(obj):
    """Create UVLightmap (TEXCOORD_1) via Lightmap Pack (after PBR baking, before GLB export)."""
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    mesh = obj.data
    uv_main = mesh.uv_layers["UVMap"]
    uv_lm = mesh.uv_layers.new(name="UVLightmap")
    mesh.uv_layers.active = uv_lm
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.lightmap_pack(
        PREF_CONTEXT="ALL_FACES",
        PREF_PACK_IN_ONE=True,
        PREF_NEW_UVLAYER=False,
        PREF_BOX_DIV=48,
        PREF_MARGIN_DIV=0.18,
    )
    bpy.ops.object.mode_set(mode="OBJECT")
    mesh.uv_layers.active = uv_main
    uv_main.active_render = True
    print(f"[king8-bake] Created UVLightmap: {[u.name for u in mesh.uv_layers]}")


def _build_star_layer(nt, u_sock, v_sock, cell_u, cell_v, off_u, off_v, rot_rad, r_in, r_out, keep_thresh):
    """Add nodes evaluating a staggered 2D grid of crisp 5-pointed stars."""
    def math_op(op, a=None, b=None, clamp=False):
        n = nt.nodes.new("ShaderNodeMath")
        n.operation = op
        n.use_clamp = clamp
        if a is not None:
            if isinstance(a, (int, float)):
                n.inputs[0].default_value = float(a)
            else:
                nt.links.new(a, n.inputs[0])
        if b is not None:
            if isinstance(b, (int, float)):
                n.inputs[1].default_value = float(b)
            else:
                nt.links.new(b, n.inputs[1])
        return n.outputs[0]

    # Shift and scale into grid coordinates
    u_sh = math_op("ADD", u_sock, off_u)
    v_sh = math_op("ADD", v_sock, off_v)
    ug = math_op("DIVIDE", u_sh, cell_u)
    vg = math_op("DIVIDE", v_sh, cell_v)

    # Brick stagger: shift u by 0.5 on odd rows
    vi = math_op("FLOOR", vg)
    v_mod = math_op("MODULO", vi, 2.0)
    v_odd = math_op("MULTIPLY", math_op("ABSOLUTE", v_mod), 0.5)
    ug_st = math_op("ADD", ug, v_odd)
    ui = math_op("FLOOR", ug_st)

    # Deterministic per-cell hash in [0, 1] using sin(ui*12.9898 + vi*78.233)*43758.5453
    h1 = math_op("MULTIPLY", ui, 12.9898)
    h2 = math_op("MULTIPLY", vi, 78.233)
    h_sin = math_op("SINE", math_op("ADD", h1, h2))
    h_raw = math_op("FRACT", math_op("MULTIPLY", h_sin, 43758.5453))

    # Secondary hash for jitter
    h_sin2 = math_op("SINE", math_op("ADD", math_op("MULTIPLY", ui, 39.346), math_op("MULTIPLY", vi, 11.135)))
    h_jit = math_op("FRACT", math_op("MULTIPLY", h_sin2, 24634.6345))

    # Local cell coords in [-0.5, 0.5] with gentle organic jitter (+/- 0.14)
    du_raw = math_op("SUBTRACT", math_op("FRACT", ug_st), 0.5)
    dv_raw = math_op("SUBTRACT", math_op("FRACT", vg), 0.5)
    jx = math_op("MULTIPLY", math_op("SUBTRACT", h_raw, 0.5), 0.26)
    jy = math_op("MULTIPLY", math_op("SUBTRACT", h_jit, 0.5), 0.26)
    du = math_op("SUBTRACT", du_raw, jx)
    dv = math_op("SUBTRACT", dv_raw, jy)

    # Polar (r, phi)
    r = math_op("SQRT", math_op("ADD", math_op("MULTIPLY", du, du), math_op("MULTIPLY", dv, dv)))
    phi = math_op("ARCTAN2", dv, du)

    # 5-pointed star boundary: triangle wave across 5 sectors
    phi_rot = math_op("ADD", phi, rot_rad)
    sector = math_op("FRACT", math_op("MULTIPLY", phi_rot, 5.0 / (2.0 * math.pi)))
    tri = math_op("MULTIPLY", math_op("ABSOLUTE", math_op("SUBTRACT", sector, 0.5)), 2.0)  # 0 at tip, 1 at valley
    tip_profile = math_op("POWER", math_op("SUBTRACT", 1.0, tri), 1.55)
    r_star = math_op("ADD", r_in, math_op("MULTIPLY", tip_profile, r_out - r_in))

    # Crisp antialiased mask
    diff = math_op("SUBTRACT", r_star, r)
    star_shape = math_op("DIVIDE", diff, 0.009, clamp=True)

    # Sparsity gate so stars feel hand-scattered
    keep = math_op("LESS_THAN", h_raw, keep_thresh)
    return math_op("MULTIPLY", star_shape, keep, clamp=True)


def _create_materials(base_bl):
    """Build all 6 procedural Cycles PBR materials for King 8."""
    mats = {}

    def new_mat(name):
        m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
        m.use_nodes = True
        nt = m.node_tree
        nt.nodes.clear()
        out = nt.nodes.new("ShaderNodeOutputMaterial")
        bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
        nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
        return m, nt, bsdf, out

    def add_upward_dust(nt, base_col_sock, base_rough_sock, base_metal_sock, dust_strength=0.14):
        """Subtle limestone tomb dust settling on upward-facing surfaces and near plinth."""
        geom = nt.nodes.new("ShaderNodeNewGeometry")
        sep_n = nt.nodes.new("ShaderNodeSeparateXYZ")
        nt.links.new(geom.outputs["Normal"], sep_n.inputs["Vector"])
        up_mr = nt.nodes.new("ShaderNodeMapRange")
        up_mr.inputs["From Min"].default_value = 0.55
        up_mr.inputs["From Max"].default_value = 0.96
        up_mr.inputs["To Min"].default_value = 0.0
        up_mr.inputs["To Max"].default_value = dust_strength
        nt.links.new(sep_n.outputs["Z"], up_mr.inputs["Value"])

        # Slight extra dust near soles (z < base_bl.z + 0.35)
        sep_p = nt.nodes.new("ShaderNodeSeparateXYZ")
        nt.links.new(geom.outputs["Position"], sep_p.inputs["Vector"])
        z_mr = nt.nodes.new("ShaderNodeMapRange")
        z_mr.inputs["From Min"].default_value = base_bl.z + 0.0
        z_mr.inputs["From Max"].default_value = base_bl.z + 0.40
        z_mr.inputs["To Min"].default_value = dust_strength * 0.7
        z_mr.inputs["To Max"].default_value = 0.0
        nt.links.new(sep_p.outputs["Z"], z_mr.inputs["Value"])

        dust_fac = nt.nodes.new("ShaderNodeMath")
        dust_fac.operation = "MAXIMUM"
        dust_fac.use_clamp = True
        nt.links.new(up_mr.outputs["Result"], dust_fac.inputs[0])
        nt.links.new(z_mr.outputs["Result"], dust_fac.inputs[1])

        mix_c = nt.nodes.new("ShaderNodeMix")
        mix_c.data_type = "RGBA"
        mix_c.inputs[7].default_value = (0.36, 0.31, 0.23, 1.0)
        nt.links.new(dust_fac.outputs[0], mix_c.inputs[0])
        nt.links.new(base_col_sock, mix_c.inputs[6])

        mix_r = nt.nodes.new("ShaderNodeMix")
        mix_r.data_type = "FLOAT"
        mix_r.inputs[3].default_value = 0.88
        nt.links.new(dust_fac.outputs[0], mix_r.inputs[0])
        nt.links.new(base_rough_sock, mix_r.inputs[2])

        mix_m = nt.nodes.new("ShaderNodeMix")
        mix_m.data_type = "FLOAT"
        mix_m.inputs[3].default_value = 0.0
        nt.links.new(dust_fac.outputs[0], mix_m.inputs[0])
        nt.links.new(base_metal_sock, mix_m.inputs[2])

        return mix_c.outputs[2], mix_r.outputs[0], mix_m.outputs[0]

    # ------------------------------------------------------------------
    # 0. k8_gold: hammered royal yellow gold (face, hands, spire, beads, braid, bird, mirror frame)
    # ------------------------------------------------------------------
    m, nt, bsdf, _ = new_mat("k8_gold")
    geom = nt.nodes.new("ShaderNodeNewGeometry")
    n_macro = nt.nodes.new("ShaderNodeTexNoise")
    n_macro.inputs["Scale"].default_value = 18.0
    n_macro.inputs["Detail"].default_value = 6.0
    n_macro.inputs["Roughness"].default_value = 0.55
    nt.links.new(geom.outputs["Position"], n_macro.inputs["Vector"])

    n_hammer = nt.nodes.new("ShaderNodeTexVoronoi")
    n_hammer.inputs["Scale"].default_value = 95.0
    n_hammer.inputs["Randomness"].default_value = 0.85
    nt.links.new(geom.outputs["Position"], n_hammer.inputs["Vector"])

    ramp_c = nt.nodes.new("ShaderNodeValToRGB")
    ramp_c.color_ramp.elements[0].position = 0.25
    ramp_c.color_ramp.elements[0].color = (0.76, 0.54, 0.16, 1.0)
    ramp_c.color_ramp.elements[1].position = 0.80
    ramp_c.color_ramp.elements[1].color = (0.95, 0.76, 0.30, 1.0)
    nt.links.new(n_macro.outputs["Fac"], ramp_c.inputs["Fac"])

    r_mr = nt.nodes.new("ShaderNodeMapRange")
    r_mr.inputs["From Min"].default_value = 0.2
    r_mr.inputs["From Max"].default_value = 0.85
    r_mr.inputs["To Min"].default_value = 0.22
    r_mr.inputs["To Max"].default_value = 0.38
    nt.links.new(n_macro.outputs["Fac"], r_mr.inputs["Value"])

    metal_val = nt.nodes.new("ShaderNodeValue")
    metal_val.outputs[0].default_value = 0.96

    col_o, rough_o, met_o = add_upward_dust(nt, ramp_c.outputs["Color"], r_mr.outputs["Result"], metal_val.outputs[0], 0.12)
    nt.links.new(col_o, bsdf.inputs["Base Color"])
    nt.links.new(rough_o, bsdf.inputs["Roughness"])
    nt.links.new(met_o, bsdf.inputs["Metallic"])

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.08
    bump.inputs["Distance"].default_value = 0.002
    nt.links.new(n_hammer.outputs["Distance"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    mats["k8_gold"] = m

    # ------------------------------------------------------------------
    # 1. k8_robe: deep lapis blue star robe + scattered metallic 5-pointed gold stars + fine gold veins
    # ------------------------------------------------------------------
    m, nt, bsdf, _ = new_mat("k8_robe")
    geom = nt.nodes.new("ShaderNodeNewGeometry")

    # Convert world position -> king-local (lx, ly, lz)
    # In build_king8.py: world = base_bl + (ly, -lx, lz)
    sub_b = nt.nodes.new("ShaderNodeVectorMath")
    sub_b.operation = "SUBTRACT"
    sub_b.inputs[1].default_value = (base_bl.x, base_bl.y, base_bl.z)
    nt.links.new(geom.outputs["Position"], sub_b.inputs[0])

    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(sub_b.outputs["Vector"], sep.inputs["Vector"])

    # lx = -dy_world, ly = dx_world, lz = dz_world
    neg_y = nt.nodes.new("ShaderNodeMath")
    neg_y.operation = "MULTIPLY"
    neg_y.inputs[1].default_value = -1.0
    nt.links.new(sep.outputs["Y"], neg_y.inputs[0])

    neg_ly = nt.nodes.new("ShaderNodeMath")
    neg_ly.operation = "MULTIPLY"
    neg_ly.inputs[1].default_value = -1.0
    nt.links.new(sep.outputs["X"], neg_ly.inputs[0])

    # Cylindrical wrap around robe: u = atan2(lx, -ly) * 0.44, v = lz
    ang = nt.nodes.new("ShaderNodeMath")
    ang.operation = "ARCTAN2"
    nt.links.new(neg_y.outputs[0], ang.inputs[0])   # lx
    nt.links.new(neg_ly.outputs[0], ang.inputs[1])  # -ly (front is -Y so -ly > 0)

    u_cyl = nt.nodes.new("ShaderNodeMath")
    u_cyl.operation = "MULTIPLY"
    u_cyl.inputs[1].default_value = 0.44
    nt.links.new(ang.outputs[0], u_cyl.inputs[0])
    v_cyl = sep.outputs["Z"]

    # Two overlapping staggered grids of smaller, crisper 5-pointed gold stars with generous dark-blue breathing room
    stars_a = _build_star_layer(nt, u_cyl.outputs[0], v_cyl, cell_u=0.22, cell_v=0.22,
                                off_u=0.04, off_v=0.07, rot_rad=0.28, r_in=0.044, r_out=0.118, keep_thresh=0.68)
    stars_b = _build_star_layer(nt, u_cyl.outputs[0], v_cyl, cell_u=0.28, cell_v=0.27,
                                off_u=0.14, off_v=0.16, rot_rad=-0.42, r_in=0.036, r_out=0.098, keep_thresh=0.55)
    stars_mask = nt.nodes.new("ShaderNodeMath")
    stars_mask.operation = "MAXIMUM"
    stars_mask.use_clamp = True
    nt.links.new(stars_a, stars_mask.inputs[0])
    nt.links.new(stars_b, stars_mask.inputs[1])

    # Sparse, hair-thin kintsugi gold cracks (localized patches only, NOT a dense all-over Voronoi net)
    v_cracks = nt.nodes.new("ShaderNodeTexVoronoi")
    v_cracks.feature = "DISTANCE_TO_EDGE"
    v_cracks.inputs["Scale"].default_value = 2.8
    nt.links.new(geom.outputs["Position"], v_cracks.inputs["Vector"])

    vein_mr = nt.nodes.new("ShaderNodeMapRange")
    vein_mr.inputs["From Min"].default_value = 0.0
    vein_mr.inputs["From Max"].default_value = 0.0032
    vein_mr.inputs["To Min"].default_value = 0.65
    vein_mr.inputs["To Max"].default_value = 0.0
    nt.links.new(v_cracks.outputs["Distance"], vein_mr.inputs["Value"])

    # Patch mask so gold kintsugi cracks only appear in sparse localized zones (leaving >85% clean deep lapis)
    n_patch = nt.nodes.new("ShaderNodeTexNoise")
    n_patch.inputs["Scale"].default_value = 1.65
    n_patch.inputs["Detail"].default_value = 3.0
    nt.links.new(geom.outputs["Position"], n_patch.inputs["Vector"])

    patch_mr = nt.nodes.new("ShaderNodeMapRange")
    patch_mr.inputs["From Min"].default_value = 0.56
    patch_mr.inputs["From Max"].default_value = 0.65
    patch_mr.inputs["To Min"].default_value = 0.0
    patch_mr.inputs["To Max"].default_value = 1.0
    nt.links.new(n_patch.outputs["Fac"], patch_mr.inputs["Value"])

    vein_sparse = nt.nodes.new("ShaderNodeMath")
    vein_sparse.operation = "MULTIPLY"
    vein_sparse.use_clamp = True
    nt.links.new(vein_mr.outputs["Result"], vein_sparse.inputs[0])
    nt.links.new(patch_mr.outputs["Result"], vein_sparse.inputs[1])

    gold_mask = nt.nodes.new("ShaderNodeMath")
    gold_mask.operation = "MAXIMUM"
    gold_mask.use_clamp = True
    nt.links.new(stars_mask.outputs[0], gold_mask.inputs[0])
    nt.links.new(vein_sparse.outputs[0], gold_mask.inputs[1])

    # Rich, dark midnight / ultramarine lapis lazuli base with subtle stone mottling
    n_lapis = nt.nodes.new("ShaderNodeTexNoise")
    n_lapis.inputs["Scale"].default_value = 7.5
    n_lapis.inputs["Detail"].default_value = 8.0
    n_lapis.inputs["Roughness"].default_value = 0.62
    nt.links.new(geom.outputs["Position"], n_lapis.inputs["Vector"])

    lapis_ramp = nt.nodes.new("ShaderNodeValToRGB")
    lapis_ramp.color_ramp.elements[0].position = 0.20
    lapis_ramp.color_ramp.elements[0].color = (0.0035, 0.010, 0.052, 1.0)
    lapis_ramp.color_ramp.elements[1].position = 0.82
    lapis_ramp.color_ramp.elements[1].color = (0.013, 0.034, 0.135, 1.0)
    nt.links.new(n_lapis.outputs["Fac"], lapis_ramp.inputs["Fac"])

    # Mix deep midnight lapis with bright metallic gold stars & sparse hair-thin kintsugi cracks
    robe_col = nt.nodes.new("ShaderNodeMix")
    robe_col.data_type = "RGBA"
    robe_col.inputs[7].default_value = (0.93, 0.72, 0.24, 1.0)
    nt.links.new(gold_mask.outputs[0], robe_col.inputs[0])
    nt.links.new(lapis_ramp.outputs["Color"], robe_col.inputs[6])

    robe_rough = nt.nodes.new("ShaderNodeMix")
    robe_rough.data_type = "FLOAT"
    robe_rough.inputs[2].default_value = 0.54
    robe_rough.inputs[3].default_value = 0.22
    nt.links.new(gold_mask.outputs[0], robe_rough.inputs[0])

    robe_metal = nt.nodes.new("ShaderNodeMix")
    robe_metal.data_type = "FLOAT"
    robe_metal.inputs[2].default_value = 0.04
    robe_metal.inputs[3].default_value = 0.95
    nt.links.new(gold_mask.outputs[0], robe_metal.inputs[0])

    col_o, rough_o, met_o = add_upward_dust(nt, robe_col.outputs[2], robe_rough.outputs[0], robe_metal.outputs[0], 0.08)
    nt.links.new(col_o, bsdf.inputs["Base Color"])
    nt.links.new(rough_o, bsdf.inputs["Roughness"])
    nt.links.new(met_o, bsdf.inputs["Metallic"])

    # Bump: subtle lapis stone grain (keep Bump smooth & differentiable for Cycles tangent normal baking)
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.12
    bump.inputs["Distance"].default_value = 0.003
    nt.links.new(n_lapis.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    mats["k8_robe"] = m

    # ------------------------------------------------------------------
    # 2. k8_turquoise: Egyptian turquoise / faience inlays
    # ------------------------------------------------------------------
    m, nt, bsdf, _ = new_mat("k8_turquoise")
    geom = nt.nodes.new("ShaderNodeNewGeometry")
    n_tq = nt.nodes.new("ShaderNodeTexNoise")
    n_tq.inputs["Scale"].default_value = 28.0
    n_tq.inputs["Detail"].default_value = 6.0
    nt.links.new(geom.outputs["Position"], n_tq.inputs["Vector"])

    tq_ramp = nt.nodes.new("ShaderNodeValToRGB")
    tq_ramp.color_ramp.elements[0].position = 0.25
    tq_ramp.color_ramp.elements[0].color = (0.045, 0.36, 0.39, 1.0)
    tq_ramp.color_ramp.elements[1].position = 0.80
    tq_ramp.color_ramp.elements[1].color = (0.12, 0.56, 0.54, 1.0)
    nt.links.new(n_tq.outputs["Fac"], tq_ramp.inputs["Fac"])

    r_val = nt.nodes.new("ShaderNodeValue")
    r_val.outputs[0].default_value = 0.34
    m_val = nt.nodes.new("ShaderNodeValue")
    m_val.outputs[0].default_value = 0.04
    col_o, rough_o, met_o = add_upward_dust(nt, tq_ramp.outputs["Color"], r_val.outputs[0], m_val.outputs[0], 0.10)
    nt.links.new(col_o, bsdf.inputs["Base Color"])
    nt.links.new(rough_o, bsdf.inputs["Roughness"])
    nt.links.new(met_o, bsdf.inputs["Metallic"])

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.06
    bump.inputs["Distance"].default_value = 0.002
    nt.links.new(n_tq.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    mats["k8_turquoise"] = m

    # ------------------------------------------------------------------
    # 3. k8_red: carnelian / red jasper inlays
    # ------------------------------------------------------------------
    m, nt, bsdf, _ = new_mat("k8_red")
    geom = nt.nodes.new("ShaderNodeNewGeometry")
    n_rd = nt.nodes.new("ShaderNodeTexNoise")
    n_rd.inputs["Scale"].default_value = 26.0
    n_rd.inputs["Detail"].default_value = 6.0
    nt.links.new(geom.outputs["Position"], n_rd.inputs["Vector"])

    rd_ramp = nt.nodes.new("ShaderNodeValToRGB")
    rd_ramp.color_ramp.elements[0].position = 0.25
    rd_ramp.color_ramp.elements[0].color = (0.38, 0.038, 0.024, 1.0)
    rd_ramp.color_ramp.elements[1].position = 0.80
    rd_ramp.color_ramp.elements[1].color = (0.58, 0.088, 0.045, 1.0)
    nt.links.new(n_rd.outputs["Fac"], rd_ramp.inputs["Fac"])

    r_val = nt.nodes.new("ShaderNodeValue")
    r_val.outputs[0].default_value = 0.32
    m_val = nt.nodes.new("ShaderNodeValue")
    m_val.outputs[0].default_value = 0.04
    col_o, rough_o, met_o = add_upward_dust(nt, rd_ramp.outputs["Color"], r_val.outputs[0], m_val.outputs[0], 0.10)
    nt.links.new(col_o, bsdf.inputs["Base Color"])
    nt.links.new(rough_o, bsdf.inputs["Roughness"])
    nt.links.new(met_o, bsdf.inputs["Metallic"])

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.06
    bump.inputs["Distance"].default_value = 0.002
    nt.links.new(n_rd.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    mats["k8_red"] = m

    # ------------------------------------------------------------------
    # 4. k8_cap_blue: deep lapis blue skullcap base beneath gold beads
    # ------------------------------------------------------------------
    m, nt, bsdf, _ = new_mat("k8_cap_blue")
    geom = nt.nodes.new("ShaderNodeNewGeometry")
    n_cb = nt.nodes.new("ShaderNodeTexNoise")
    n_cb.inputs["Scale"].default_value = 22.0
    n_cb.inputs["Detail"].default_value = 6.0
    nt.links.new(geom.outputs["Position"], n_cb.inputs["Vector"])

    cb_ramp = nt.nodes.new("ShaderNodeValToRGB")
    cb_ramp.color_ramp.elements[0].position = 0.22
    cb_ramp.color_ramp.elements[0].color = (0.004, 0.012, 0.060, 1.0)
    cb_ramp.color_ramp.elements[1].position = 0.82
    cb_ramp.color_ramp.elements[1].color = (0.014, 0.036, 0.145, 1.0)
    nt.links.new(n_cb.outputs["Fac"], cb_ramp.inputs["Fac"])

    r_val = nt.nodes.new("ShaderNodeValue")
    r_val.outputs[0].default_value = 0.42
    m_val = nt.nodes.new("ShaderNodeValue")
    m_val.outputs[0].default_value = 0.08
    col_o, rough_o, met_o = add_upward_dust(nt, cb_ramp.outputs["Color"], r_val.outputs[0], m_val.outputs[0], 0.06)
    nt.links.new(col_o, bsdf.inputs["Base Color"])
    nt.links.new(rough_o, bsdf.inputs["Roughness"])
    nt.links.new(met_o, bsdf.inputs["Metallic"])
    mats["k8_cap_blue"] = m

    # ------------------------------------------------------------------
    # 5. k8_mirror: bright brushed silver-grey mirror disc catching Gallery torchlight cleanly
    # ------------------------------------------------------------------
    m, nt, bsdf, _ = new_mat("k8_mirror")
    geom = nt.nodes.new("ShaderNodeNewGeometry")
    n_br = nt.nodes.new("ShaderNodeTexNoise")
    n_br.inputs["Scale"].default_value = 48.0
    n_br.inputs["Detail"].default_value = 5.0
    nt.links.new(geom.outputs["Position"], n_br.inputs["Vector"])

    br_ramp = nt.nodes.new("ShaderNodeValToRGB")
    br_ramp.color_ramp.elements[0].position = 0.25
    br_ramp.color_ramp.elements[0].color = (0.72, 0.76, 0.80, 1.0)
    br_ramp.color_ramp.elements[1].position = 0.80
    br_ramp.color_ramp.elements[1].color = (0.86, 0.89, 0.92, 1.0)
    nt.links.new(n_br.outputs["Fac"], br_ramp.inputs["Fac"])

    nt.links.new(br_ramp.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Metallic"].default_value = 0.42
    bsdf.inputs["Roughness"].default_value = 0.34
    mats["k8_mirror"] = m

    return mats


def _bake_channel(obj, img_name, size, bake_type, colorspace, samples=6, custom_emit_fn=None):
    """Bake a single map onto img_name using active UVMap."""
    scene = bpy.context.scene
    scene.cycles.samples = samples

    img = bpy.data.images.new(img_name, width=size, height=size, alpha=False)
    img.colorspace_settings.name = colorspace

    # Attach active unconnected Image Texture node to every material on obj
    tex_nodes = []
    orig_links = []
    for slot in obj.material_slots:
        mat = slot.material
        if not mat or not mat.use_nodes:
            continue
        nt = mat.node_tree
        tex = nt.nodes.new("ShaderNodeTexImage")
        tex.image = img
        for n in nt.nodes:
            n.select = False
        tex.select = True
        nt.nodes.active = tex
        tex_nodes.append((nt, tex))

        if custom_emit_fn is not None:
            orig_links.append(custom_emit_fn(nt))

    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj

    if bake_type == "NORMAL":
        bpy.ops.object.bake(
            type="NORMAL",
            normal_space="TANGENT",
            margin=12,
            use_clear=True,
            use_selected_to_active=False,
        )
    elif bake_type == "AO":
        bpy.ops.object.bake(type="AO", margin=12, use_clear=True, use_selected_to_active=False)
    else:
        bpy.ops.object.bake(type="EMIT", margin=12, use_clear=True, use_selected_to_active=False)

    # Restore original links if custom_emit_fn swapped outputs
    for restore in orig_links:
        if restore is not None:
            restore()
    for nt, tex in tex_nodes:
        nt.nodes.remove(tex)

    return img


def _swap_to_emit_input(nt, bsdf_input_name):
    """Temporarily route a Principled BSDF input directly to an Emission shader for clean baking."""
    bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
    out = next((n for n in nt.nodes if n.type == "OUTPUT_MATERIAL"), None)
    if not bsdf or not out:
        return None

    orig_surf = list(out.inputs["Surface"].links)
    orig_from = orig_surf[0].from_socket if orig_surf else None

    emit = nt.nodes.new("ShaderNodeEmission")
    inp = bsdf.inputs[bsdf_input_name]
    if inp.is_linked:
        nt.links.new(inp.links[0].from_socket, emit.inputs["Color"])
    else:
        val = inp.default_value
        if isinstance(val, float):
            emit.inputs["Color"].default_value = (val, val, val, 1.0)
        else:
            emit.inputs["Color"].default_value = (val[0], val[1], val[2], 1.0)

    nt.links.new(emit.outputs["Emission"], out.inputs["Surface"])

    def restore():
        nt.nodes.remove(emit)
        if orig_from is not None:
            nt.links.new(orig_from, out.inputs["Surface"])

    return restore


def _save_png_from_array(arr_u8, path):
    """Save HxWx3 uint8 array (top-to-bottom or bottom-to-top handled via Blender image)."""
    h, w, c = arr_u8.shape
    img = bpy.data.images.new("_tmp_save", width=w, height=h, alpha=(c == 4))
    flat = np.empty((h, w, 4), dtype=np.float32)
    flat[:, :, :3] = arr_u8[:, :, :3].astype(np.float32) / 255.0
    flat[:, :, 3] = 1.0
    img.pixels.foreach_set(flat.ravel())
    img.filepath_raw = path
    img.file_format = "PNG"
    bpy.context.scene.render.image_settings.file_format = "PNG"
    bpy.context.scene.render.image_settings.color_mode = "RGB"
    bpy.context.scene.render.image_settings.color_depth = "8"
    img.save_render(path) if False else img.save()
    bpy.data.images.remove(img)


def _linear_to_srgb(x):
    x = np.clip(x, 0.0, 1.0)
    return np.where(x <= 0.0031308, x * 12.92, 1.055 * np.power(x, 1.0 / 2.4) - 0.055)


def _img_to_np(img):
    w, h = img.size
    buf = np.empty(w * h * 4, dtype=np.float32)
    img.pixels.foreach_get(buf)
    return buf.reshape((h, w, 4))


def main():
    os.makedirs(ASSETS_DIR, exist_ok=True)
    os.makedirs(WORK_DIR, exist_ok=True)

    build_blend = os.path.join(WORK_DIR, "king8_build.blend")
    if "king8" not in bpy.data.objects:
        bpy.ops.wm.open_mainfile(filepath=build_blend)

    obj = bpy.data.objects["king8"]
    obj.data.validate(verbose=False)
    layout = king8_layout()
    base_bl = three_to_blender(*layout["base_three"])

    _setup_cycles(samples=6)
    _unwrap_main_uv(obj)

    # Assign procedural materials to the 6 slots
    mats = _create_materials(base_bl)
    slot_names = ["k8_gold", "k8_robe", "k8_turquoise", "k8_red", "k8_cap_blue", "k8_mirror"]
    for idx, sname in enumerate(slot_names):
        if idx < len(obj.material_slots):
            obj.material_slots[idx].material = mats[sname]
        else:
            obj.data.materials.append(mats[sname])

    # Bake 5 channels at 2048x2048
    print("[king8-bake] Baking Base Color (2048x2048)...")
    img_col = _bake_channel(obj, "k8_albedo_lin", TEX_SIZE, "EMIT", "sRGB", samples=6,
                            custom_emit_fn=lambda nt: _swap_to_emit_input(nt, "Base Color"))

    print("[king8-bake] Baking Normal (2048x2048)...")
    img_nrm = _bake_channel(obj, "k8_normal_lin", TEX_SIZE, "NORMAL", "Non-Color", samples=6)

    print("[king8-bake] Baking Ambient Occlusion (2048x2048)...")
    img_ao = _bake_channel(obj, "k8_ao_lin", TEX_SIZE, "AO", "Non-Color", samples=20)

    print("[king8-bake] Baking Roughness (2048x2048)...")
    img_rgh = _bake_channel(obj, "k8_rough_lin", TEX_SIZE, "EMIT", "Non-Color", samples=6,
                            custom_emit_fn=lambda nt: _swap_to_emit_input(nt, "Roughness"))

    print("[king8-bake] Baking Metallic (2048x2048)...")
    img_met = _bake_channel(obj, "k8_metal_lin", TEX_SIZE, "EMIT", "Non-Color", samples=6,
                            custom_emit_fn=lambda nt: _swap_to_emit_input(nt, "Metallic"))

    # Write PNGs directly using Blender's exact color spaces (matching king7!)
    albedo_path = os.path.join(ASSETS_DIR, "king8_albedo.png")
    normal_path = os.path.join(ASSETS_DIR, "king8_normal.png")
    orm_path = os.path.join(ASSETS_DIR, "king8_orm.png")

    img_col.filepath_raw = albedo_path
    img_col.file_format = "PNG"
    img_col.save()
    print(f"[king8-bake] Wrote {albedo_path} ({os.path.getsize(albedo_path):,} bytes)")

    img_nrm.filepath_raw = normal_path
    img_nrm.file_format = "PNG"
    img_nrm.save()
    print(f"[king8-bake] Wrote {normal_path} ({os.path.getsize(normal_path):,} bytes)")

    ao_np = _img_to_np(img_ao)[:, :, 0]
    rgh_np = _img_to_np(img_rgh)[:, :, 0]
    met_np = _img_to_np(img_met)[:, :, 0]
    orm = np.ones((TEX_SIZE, TEX_SIZE, 4), dtype=np.float32)
    orm[:, :, 0] = np.clip(ao_np, 0.0, 1.0)
    orm[:, :, 1] = np.clip(rgh_np, 0.0, 1.0)
    orm[:, :, 2] = np.clip(met_np, 0.0, 1.0)
    orm_img = bpy.data.images.new("king8_orm", width=TEX_SIZE, height=TEX_SIZE, alpha=False)
    orm_img.colorspace_settings.name = "Non-Color"
    orm_img.pixels.foreach_set(orm.ravel())
    orm_img.filepath_raw = orm_path
    orm_img.file_format = "PNG"
    orm_img.save()
    print(f"[king8-bake] Wrote {orm_path} ({os.path.getsize(orm_path):,} bytes)")

    # Now create UVLightmap (TEXCOORD_1) after PBR baking (avoids Blender 4.5 tangent-bake bug)
    _unwrap_lightmap_uv(obj)

    # Save baked blend (used by bake_king8_light.py)
    baked_blend = os.path.join(WORK_DIR, "king8_baked.blend")
    bpy.ops.wm.save_as_mainfile(filepath=baked_blend)
    print(f"[king8-bake] Saved {baked_blend}")

    # Export clean GLB with UVMap (TEXCOORD_0) and UVLightmap (TEXCOORD_1)
    # Triangulate first so glTF exporter computes clean Mikktspace tangents, and collapse to 1 material
    glb_path = os.path.join(ASSETS_DIR, "king8.glb")
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj

    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.quads_convert_to_tris(quad_method="BEAUTY", ngon_method="BEAUTY")
    bpy.ops.object.mode_set(mode="OBJECT")

    # Single clean placeholder material so runtime loads 1 primitive
    single_mat = bpy.data.materials.new("king8_baked")
    obj.data.materials.clear()
    obj.data.materials.append(single_mat)

    obj.data.uv_layers.active = obj.data.uv_layers["UVMap"]
    obj.data.uv_layers["UVMap"].active_render = True

    bpy.ops.export_scene.gltf(
        filepath=glb_path,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_yup=True,
        export_texcoords=True,
        export_normals=True,
        export_tangents=True,
        export_materials="PLACEHOLDER",
        export_cameras=False,
        export_lights=False,
    )
    print(f"[king8-bake] Exported {glb_path} ({os.path.getsize(glb_path):,} bytes)")

    # Measure exact triangle count and world height
    deps = bpy.context.evaluated_depsgraph_get()
    eval_obj = obj.evaluated_get(deps)
    eval_mesh = eval_obj.to_mesh()
    eval_mesh.calc_loop_triangles()
    tri_count = len(eval_mesh.loop_triangles)
    zs = [(obj.matrix_world @ v.co).z for v in eval_mesh.vertices]
    soles_y = round(min(zs), 4)
    crown_top_y = round(max(zs), 4)
    height_m = round(crown_top_y - soles_y, 4)
    eval_obj.to_mesh_clear()

    # Write manifest.json (lightmap entries will be appended by bake_king8_light.py)
    manifest = {
        "unit": "gallery",
        "areaId": "7",
        "kingDesign": "King 8 (T-E, fourth figure from the left: blue star robe, beaded skullcap with tall spire, sidelock braid, bird figurine, hand mirror)",
        "state": "in work",
        "solid": layout["solid_name"],
        "plinth": "Plinth, right 3",
        "place": {
            "solesY": soles_y,
            "crownTopY": crown_top_y,
            "heightM": height_m,
            "baseThree": layout["base_three"],
            "faces": "-X (the aisle)",
        },
        "textureFormatNote": "PNG; albedo sRGB, normal and orm linear. Baked on the figure's own mesh in Blender 4.5.17 (Cycles).",
        "files": [
            {
                "path": "public/assets/gallery/kings/king8/king8.glb",
                "partId": "gallery.gold-kings-eight-designs",
                "kind": "model",
                "triangles": tri_count,
                "uvSets": ["UVMap", "UVLightmap"],
                "bytes": os.path.getsize(glb_path),
                "sha256": sha256_file(glb_path),
            },
            {
                "path": "public/assets/gallery/kings/king8/king8_albedo.png",
                "partId": "gallery.gold-kings-eight-designs",
                "kind": "map.albedo",
                "size": [TEX_SIZE, TEX_SIZE],
                "colourSpace": "sRGB",
                "bytes": os.path.getsize(albedo_path),
                "sha256": sha256_file(albedo_path),
            },
            {
                "path": "public/assets/gallery/kings/king8/king8_normal.png",
                "partId": "gallery.gold-kings-eight-designs",
                "kind": "map.normal",
                "size": [TEX_SIZE, TEX_SIZE],
                "colourSpace": "linear, tangent space, +Y",
                "bytes": os.path.getsize(normal_path),
                "sha256": sha256_file(normal_path),
            },
            {
                "path": "public/assets/gallery/kings/king8/king8_orm.png",
                "partId": "gallery.gold-kings-eight-designs",
                "kind": "map.orm",
                "size": [TEX_SIZE, TEX_SIZE],
                "colourSpace": "linear: R occlusion, G roughness, B metal",
                "bytes": os.path.getsize(orm_path),
                "sha256": sha256_file(orm_path),
            },
        ],
    }
    manifest_path = os.path.join(ASSETS_DIR, "manifest.json")
    with open(manifest_path, "w") as f:
        json.dump(manifest, f, indent=2)
        f.write("\n")
    print(f"[king8-bake] Wrote {manifest_path} (tris={tri_count}, H={height_m}m)")


if __name__ == "__main__":
    main()
