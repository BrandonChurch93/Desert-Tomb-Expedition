"""Shared Blender 4.5 geometry, procedural weathered-limestone/sand shaders, Cycles 1024x1024 PBR baking,
and glTF export helpers for the Area 9 Escape Sequence & Final Collapse hero assets.
"""

import json
import math
import os
import random
import bpy
import bmesh
import numpy as np
from mathutils import Euler, Matrix, Vector

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "..", ".."))
PUBLIC_ESCAPE_DIR = os.path.join(REPO_ROOT, "public", "assets", "escape")
WORK_DIR = os.path.join(REPO_ROOT, "out", "work", "escape")


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def three_to_blender(x: float, y: float, z: float) -> Vector:
    """Convert Three.js right-handed Y-up (x, y, z) to Blender Z-up (x, -z, y).
    Matches glTF exporter with export_yup=True so exported GLB sits at exact Three.js world coordinates.
    """
    return Vector((x, -z, y))


def ensure_smooth_by_angle(obj, angle_deg: float = 38.0):
    mesh = obj.data
    n = len(mesh.polygons)
    if n > 0:
        mesh.polygons.foreach_set("use_smooth", [True] * n)
    mod = obj.modifiers.new("WeightedNormal", "WEIGHTED_NORMAL")
    mod.keep_sharp = False
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.modifier_apply(modifier=mod.name)
    obj.select_set(False)


def set_flat_or_smooth(obj, smooth: bool = True):
    mesh = obj.data
    n = len(mesh.polygons)
    if n > 0:
        mesh.polygons.foreach_set("use_smooth", [smooth] * n)


def add_chiseled_ashlar_block(
    bm: bmesh.types.BMesh,
    center: Vector,
    size: Vector,
    rot_euler: Euler,
    cuts: int = 3,
    bevel_frac: float = 0.08,
    rng: random.Random = None,
    chip: float = 0.055,
    spall_corners: int = 2,
    mat_idx: int = 0,
    core_mat_idx: int = None,
    bottom_mat_idx: int = None,
):
    """Create a cinema-grade chiseled, beveled, stratified Egyptian sandstone ashlar masonry block.
    Never uses icospheres and never pulls vertices outward into spikes; corners are knocked inward
    along natural cleavage planes to produce authentic fractured temple stonework.
    """
    if rng is None:
        rng = random.Random(1922)

    # Build in a temporary bmesh so bevel + corner spalling only affect this block
    tmp = bmesh.new()
    bmesh.ops.create_cube(tmp, size=1.0)
    for v in tmp.verts:
        v.co.x *= size.x
        v.co.y *= size.y
        v.co.z *= size.z

    # Bevel all 12 ashlar edges for crisp grazing-light chamfers
    min_dim = min(size.x, size.y, size.z)
    b_width = max(0.012, min_dim * bevel_frac)
    bmesh.ops.bevel(
        tmp,
        geom=list(tmp.edges),
        offset=b_width,
        offset_type="OFFSET",
        segments=1,
        profile=0.5,
        affect="EDGES",
        clamp_overlap=True,
    )

    # Subdivide faces for stratified horizontal bedding planes & chiseled surface relief
    if cuts > 0:
        bmesh.ops.subdivide_edges(tmp, edges=list(tmp.edges), cuts=cuts, use_grid_fill=True)

    # Choose deterministic corner cleavage planes to spall 1..2 corners cleanly inward
    spall_planes = []
    hx, hy, hz = size.x * 0.5, size.y * 0.5, size.z * 0.5
    for _ in range(spall_corners):
        sx = rng.choice((-1.0, 1.0))
        sy = rng.choice((-1.0, 1.0))
        sz = rng.choice((-1.0, 1.0))
        n = Vector((sx * rng.uniform(0.6, 1.1), sy * rng.uniform(0.6, 1.1), sz * rng.uniform(0.5, 1.0))).normalized()
        corner = Vector((sx * hx, sy * hy, sz * hz))
        cut_depth = corner.dot(n) - min_dim * rng.uniform(0.14, 0.28)
        spall_planes.append((n, cut_depth))

    # Apply subtle stratified bedding ledges + inward corner cleavage + fine chisel undulation
    phase_x = rng.uniform(0.0, 10.0)
    phase_z = rng.uniform(0.0, 10.0)
    spalled_verts = set()
    for v in tmp.verts:
        p = v.co.copy()
        # Horizontal sedimentary strata ripples along local Z
        strata = math.sin(p.z * 16.0 + phase_z) * 0.012 * min_dim
        chisel = (
            math.sin(p.x * 13.0 + p.y * 9.0 + phase_x) * 0.5
            + math.cos(p.z * 11.0 - p.x * 7.0 + phase_z) * 0.5
        ) * chip * min_dim * 0.32
        # Slightly pinch inward (never outward spikes!)
        radial = Vector((p.x / max(1e-4, hx), p.y / max(1e-4, hy), p.z / max(1e-4, hz)))
        mag = max(abs(radial.x), abs(radial.y), abs(radial.z))
        if mag > 0.1:
            p += radial.normalized() * (strata + chisel)
        for pn, pd in spall_planes:
            proj = p.dot(pn)
            if proj > pd:
                p -= pn * (proj - pd) * 0.88
                spalled_verts.add(v)
        v.co = p

    tmp.normal_update()
    rot_mat = rot_euler.to_matrix().to_4x4()

    # Copy into target bmesh with material assignment (weathered outer, freshly cleaved core, or star plaster underside)
    vert_map = {}
    for v in tmp.verts:
        nv = bm.verts.new(center + (rot_mat @ v.co))
        vert_map[v] = nv
    for f in tmp.faces:
        try:
            nf = bm.faces.new([vert_map[v] for v in f.verts])
        except ValueError:
            continue
        if bottom_mat_idx is not None and f.normal.z < -0.55:
            nf.material_index = bottom_mat_idx
        elif core_mat_idx is not None and sum(1 for v in f.verts if v in spalled_verts) >= 2:
            nf.material_index = core_mat_idx
        else:
            nf.material_index = mat_idx
        nf.smooth = False
    tmp.free()


def add_sculpted_rock(
    bm: bmesh.types.BMesh,
    center: Vector,
    radii: Vector,
    rot_euler: Euler,
    subdiv: int = 2,
    rng: random.Random = None,
    angularity: float = 0.24,
    mat_idx: int = 0,
):
    """Create a chiseled angular limestone boulder/block inside `bm`."""
    if rng is None:
        rng = random.Random(1922)
    ret = bmesh.ops.create_icosphere(bm, subdivisions=subdiv, radius=1.0)
    verts = ret["verts"]

    # Deterministic fracture plane directions to give crisp, chiseled limestone facets
    planes = []
    for _ in range(5):
        n = Vector((rng.uniform(-1, 1), rng.uniform(-1, 1), rng.uniform(-1, 1))).normalized()
        d = rng.uniform(0.68, 0.92)
        planes.append((n, d))

    rot_mat = rot_euler.to_matrix().to_4x4()
    for v in verts:
        p = v.co.copy()
        # Apply fracture plane clipping for chiseled rock faces
        for pn, pd in planes:
            proj = p.dot(pn)
            if proj > pd:
                p -= pn * (proj - pd) * 0.72
        # Subtle multi-frequency roughness
        n_val = (
            math.sin(p.x * 5.3 + p.y * 3.1) * 0.5
            + math.cos(p.z * 6.7 - p.x * 2.9) * 0.5
        ) * angularity * 0.35
        p *= 1.0 + n_val + rng.uniform(-angularity * 0.12, angularity * 0.12)
        p.x *= radii.x
        p.y *= radii.y
        p.z *= radii.z
        v.co = center + (rot_mat @ p)

    # Assign material index to newly created faces
    vert_set = set(verts)
    for f in bm.faces:
        if all(v in vert_set for v in f.verts):
            f.material_index = mat_idx
            f.smooth = False


def add_fractured_box(
    bm: bmesh.types.BMesh,
    center: Vector,
    size: Vector,
    rot_euler: Euler,
    cuts: int = 3,
    rng: random.Random = None,
    chip: float = 0.06,
    mat_idx: int = 0,
    top_mat_idx: int = None,
):
    """Create a subdivided fractured limestone lintel/slab with chipped edges and rough cleavage."""
    if rng is None:
        rng = random.Random(1922)
    ret = bmesh.ops.create_cube(bm, size=1.0)
    verts = ret["verts"]
    edges = list({e for v in verts for e in v.link_edges})
    if cuts > 0:
        sub = bmesh.ops.subdivide_edges(bm, edges=edges, cuts=cuts, use_grid_fill=True)
        verts = [v for v in (set(verts) | {g for g in sub["geom"] if isinstance(g, bmesh.types.BMVert)}) if v.is_valid]

    rot_mat = rot_euler.to_matrix().to_4x4()
    vert_set = set(verts)

    # First assign top/face material before world transform
    for f in bm.faces:
        if all(v in vert_set for v in f.verts):
            if top_mat_idx is not None and f.normal.z < -0.55:
                f.material_index = top_mat_idx
            else:
                f.material_index = mat_idx
            f.smooth = False

    # Displace vertices along chipped edges and fracture faces
    for v in verts:
        p = v.co.copy()
        # Stronger chipping near outer edges and one fractured end
        edge_weight = max(abs(p.x), abs(p.y), abs(p.z))
        j = (
            math.sin(p.x * 11.7 + p.y * 7.3) * 0.45
            + math.cos(p.z * 9.1 - p.x * 8.3) * 0.45
            + rng.uniform(-0.35, 0.35)
        ) * chip * (0.45 + 0.75 * edge_weight)
        p.x = p.x * size.x + j * size.x * 0.13
        p.y = p.y * size.y + j * size.y * 0.13
        p.z = p.z * size.z + j * size.z * 0.13
        v.co = center + (rot_mat @ p)


def add_carved_star_frieze(
    bm: bmesh.types.BMesh,
    center: Vector,
    width: float,
    depth: float,
    height: float,
    rot_euler: Euler,
    star_count: int = 5,
    mat_idx: int = 0,
):
    """Add raised 5-pointed carved relief stars along the front (-Y in Blender / +Z in Three.js) of a lintel."""
    rot_mat = rot_euler.to_matrix().to_4x4()
    for i in range(star_count):
        u = -0.38 + 0.76 * (i / max(1, star_count - 1))
        sx = u * width
        sy = -depth * 0.515
        sz = 0.0
        r_out = min(height * 0.32, width / (star_count * 2.4))
        r_in = r_out * 0.44
        # Build star prism facing -Y
        front_verts = []
        back_verts = []
        for k in range(10):
            ang = math.pi * 0.5 + k * math.pi / 5.0
            rad = r_out if k % 2 == 0 else r_in
            px = sx + math.cos(ang) * rad
            pz = sz + math.sin(ang) * rad
            vf = bm.verts.new(center + (rot_mat @ Vector((px, sy - 0.025, pz))))
            vb = bm.verts.new(center + (rot_mat @ Vector((px, sy + 0.010, pz))))
            front_verts.append(vf)
            back_verts.append(vb)
        vc = bm.verts.new(center + (rot_mat @ Vector((sx, sy - 0.036, sz))))
        for k in range(10):
            kn = (k + 1) % 10
            try:
                f1 = bm.faces.new((vc, front_verts[k], front_verts[kn]))
                f1.material_index = mat_idx
                f2 = bm.faces.new((front_verts[k], back_verts[k], back_verts[kn], front_verts[kn]))
                f2.material_index = mat_idx
            except ValueError:
                pass


def add_cracked_pillar_drum(
    bm: bmesh.types.BMesh,
    center: Vector,
    radius: float,
    height: float,
    rot_euler: Euler,
    seg: int = 20,
    rings: int = 6,
    rng: random.Random = None,
    mat_outer: int = 0,
    mat_core: int = 1,
):
    """Create a cracked, spalled sandstone column drum with a fractured diagonal top & split core."""
    if rng is None:
        rng = random.Random(1922)
    rot_mat = rot_euler.to_matrix().to_4x4()
    grid = []
    for iz in range(rings + 1):
        v_frac = iz / rings
        ring = []
        for iseg in range(seg):
            ang = (iseg / seg) * math.tau
            # Subtle flutes + chipped diagonal break near top/bottom
            flute = math.cos(ang * 12.0) * 0.012 * radius
            crack = -0.09 * radius if abs(math.sin(ang - 0.7)) < 0.14 else 0.0
            spall = -0.14 * radius * max(0.0, v_frac - 0.65) * max(0.0, math.cos(ang + 0.4))
            r = radius + flute + crack + spall + rng.uniform(-0.015, 0.015) * radius
            # Jagged diagonal fracture plane at top (v_frac == 1)
            z_break = (0.22 * math.cos(ang - 0.5) + 0.08 * math.sin(ang * 3.0)) * height * (v_frac ** 2)
            z = (v_frac - 0.5) * height + z_break
            local = Vector((math.cos(ang) * r, math.sin(ang) * r, z))
            ring.append(bm.verts.new(center + (rot_mat @ local)))
        grid.append(ring)

    for iz in range(rings):
        for iseg in range(seg):
            jn = (iseg + 1) % seg
            f = bm.faces.new((grid[iz][iseg], grid[iz][jn], grid[iz + 1][jn], grid[iz + 1][iseg]))
            f.material_index = mat_outer
            f.smooth = False

    # Cap top and bottom with rough fractured limestone core
    top_c = bm.verts.new(center + (rot_mat @ Vector((0.0, 0.0, height * 0.46))))
    bot_c = bm.verts.new(center + (rot_mat @ Vector((0.0, 0.0, -height * 0.50))))
    for iseg in range(seg):
        jn = (iseg + 1) % seg
        ft = bm.faces.new((grid[rings][iseg], grid[rings][jn], top_c))
        ft.material_index = mat_core
        fb = bm.faces.new((grid[0][jn], grid[0][iseg], bot_c))
        fb.material_index = mat_core


def add_sand_avalanche_mound(
    bm: bmesh.types.BMesh,
    center: Vector,
    rx: float,
    ry: float,
    height: float,
    rings: int = 8,
    seg: int = 24,
    rng: random.Random = None,
    mat_idx: int = 0,
):
    """Create a wind-rippled natural desert sand avalanche cone/mound (flat base at center.z)."""
    if rng is None:
        rng = random.Random(1922)
    apex = bm.verts.new(center + Vector((0.0, 0.0, height)))
    grid = []
    for ir in range(1, rings + 1):
        t = ir / rings  # 0 at apex, 1 at rim
        # Natural angle-of-repose bell/cone profile
        h_profile = math.pow(1.0 - t, 1.32)
        ring = []
        for iseg in range(seg):
            ang = (iseg / seg) * math.tau
            # Organic asymmetrical skirt + wind-blown sand ripples
            lobe = 1.0 + 0.14 * math.sin(ang * 2.0 + 0.6) + 0.08 * math.cos(ang * 3.0 - 0.9)
            x = math.cos(ang) * rx * t * lobe
            y = math.sin(ang) * ry * t * lobe
            ripple = math.sin(x * 9.5 + y * 5.2) * 0.018 * height * (1.0 - t * 0.5)
            z = max(0.0, height * h_profile + ripple) if ir < rings else 0.0
            ring.append(bm.verts.new(center + Vector((x, y, z))))
        grid.append(ring)

    # Top fan
    for iseg in range(seg):
        jn = (iseg + 1) % seg
        f = bm.faces.new((apex, grid[0][iseg], grid[0][jn]))
        f.material_index = mat_idx
        f.smooth = True

    # Skirt rings
    for ir in range(len(grid) - 1):
        for iseg in range(seg):
            jn = (iseg + 1) % seg
            f = bm.faces.new((grid[ir][iseg], grid[ir + 1][iseg], grid[ir + 1][jn], grid[ir][jn]))
            f.material_index = mat_idx
            f.smooth = True


# ---------------------------------------------------------------------------
# Procedural Cycles Shaders (zero emissive on stone/sand!)
# ---------------------------------------------------------------------------

def make_limestone_material(
    name: str,
    col_dark=(0.24, 0.19, 0.14, 1.0),
    col_light=(0.54, 0.45, 0.34, 1.0),
    rough_base: float = 0.84,
    scale: float = 4.5,
    bump_strength: float = 0.45,
):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Metallic"].default_value = 0.0
    bsdf.inputs["Emission Strength"].default_value = 0.0
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    tc = nt.nodes.new("ShaderNodeTexCoord")

    # Sedimentary limestone strata + fine grit + natural tomb dust on upward ledges
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Scale"].default_value = (1.0, 1.0, 3.2)
    nt.links.new(tc.outputs["Object"], mapping.inputs["Vector"])

    n_macro = nt.nodes.new("ShaderNodeTexNoise")
    n_macro.inputs["Scale"].default_value = scale
    n_macro.inputs["Detail"].default_value = 10.0
    n_macro.inputs["Roughness"].default_value = 0.65
    nt.links.new(mapping.outputs["Vector"], n_macro.inputs["Vector"])

    wave = nt.nodes.new("ShaderNodeTexWave")
    wave.wave_type = "BANDS"
    wave.bands_direction = "Z"
    wave.inputs["Scale"].default_value = scale * 0.95
    wave.inputs["Distortion"].default_value = 4.2
    wave.inputs["Detail"].default_value = 4.0
    nt.links.new(tc.outputs["Object"], wave.inputs["Vector"])

    strata_mix = nt.nodes.new("ShaderNodeMix")
    strata_mix.data_type = "FLOAT"
    strata_mix.inputs["Factor"].default_value = 0.38
    nt.links.new(n_macro.outputs["Fac"], strata_mix.inputs["A"])
    nt.links.new(wave.outputs["Fac"], strata_mix.inputs["B"])

    vor = nt.nodes.new("ShaderNodeTexVoronoi")
    vor.feature = "DISTANCE_TO_EDGE"
    vor.inputs["Scale"].default_value = scale * 1.15
    nt.links.new(tc.outputs["Object"], vor.inputs["Vector"])

    # Warm golden-ochre sandstone ramp
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.20
    ramp.color_ramp.elements[0].color = col_dark
    ramp.color_ramp.elements[1].position = 0.80
    ramp.color_ramp.elements[1].color = col_light
    nt.links.new(strata_mix.outputs["Result"], ramp.inputs["Fac"])

    # Subtle weathered fracture seams (no heavy dark cobweb lines)
    crack_ramp = nt.nodes.new("ShaderNodeValToRGB")
    crack_ramp.color_ramp.elements[0].position = 0.0
    crack_ramp.color_ramp.elements[0].color = (0.52, 0.42, 0.30, 1.0)
    crack_ramp.color_ramp.elements[1].position = 0.055
    crack_ramp.color_ramp.elements[1].color = (1.0, 1.0, 1.0, 1.0)
    nt.links.new(vor.outputs["Distance"], crack_ramp.inputs["Fac"])

    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.blend_type = "MULTIPLY"
    mix.inputs["Factor"].default_value = 0.55
    nt.links.new(ramp.outputs["Color"], mix.inputs["A"])
    nt.links.new(crack_ramp.outputs["Color"], mix.inputs["B"])

    # Dusty warm tomb sand settling on upward-facing ledges
    geom = nt.nodes.new("ShaderNodeNewGeometry")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(geom.outputs["Normal"], sep.inputs["Vector"])
    dust_mask = nt.nodes.new("ShaderNodeMapRange")
    dust_mask.clamp = True
    dust_mask.inputs["From Min"].default_value = 0.45
    dust_mask.inputs["From Max"].default_value = 0.92
    dust_mask.inputs["To Min"].default_value = 0.0
    dust_mask.inputs["To Max"].default_value = 0.48
    nt.links.new(sep.outputs["Z"], dust_mask.inputs["Value"])

    dust_mix = nt.nodes.new("ShaderNodeMix")
    dust_mix.data_type = "RGBA"
    nt.links.new(dust_mask.outputs["Result"], dust_mix.inputs["Factor"])
    nt.links.new(mix.outputs["Result"], dust_mix.inputs["A"])
    dust_mix.inputs["B"].default_value = (0.64, 0.46, 0.23, 1.0)
    nt.links.new(dust_mix.outputs["Result"], bsdf.inputs["Base Color"])

    # Roughness variation (matte weathered stone 0.74..0.94)
    r_map = nt.nodes.new("ShaderNodeMapRange")
    r_map.inputs["To Min"].default_value = max(0.68, rough_base - 0.10)
    r_map.inputs["To Max"].default_value = min(0.96, rough_base + 0.10)
    nt.links.new(n_macro.outputs["Fac"], r_map.inputs["Value"])
    nt.links.new(r_map.outputs["Result"], bsdf.inputs["Roughness"])

    # Bump from noise + fracture cracks
    math_b = nt.nodes.new("ShaderNodeMath")
    math_b.operation = "MULTIPLY"
    nt.links.new(n_macro.outputs["Fac"], math_b.inputs[0])
    nt.links.new(crack_ramp.outputs["Color"], math_b.inputs[1])

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = bump_strength
    bump.inputs["Distance"].default_value = 0.015
    nt.links.new(math_b.outputs["Value"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    return mat


def make_star_ceiling_plaster_material(name: str = "mat_star_ceiling_plaster"):
    """Deep lapis-indigo painted Egyptian ceiling plaster with golden stars (matching SR3 12!)."""
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Emission Strength"].default_value = 0.0
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    tc = nt.nodes.new("ShaderNodeTexCoord")

    # Star dots via Voronoi F1 grid
    vor = nt.nodes.new("ShaderNodeTexVoronoi")
    vor.inputs["Scale"].default_value = 7.5
    vor.inputs["Randomness"].default_value = 0.18
    nt.links.new(tc.outputs["Object"], vor.inputs["Vector"])

    star_mask = nt.nodes.new("ShaderNodeValToRGB")
    star_mask.color_ramp.elements[0].position = 0.16
    star_mask.color_ramp.elements[0].color = (1.0, 1.0, 1.0, 1.0)
    star_mask.color_ramp.elements[1].position = 0.24
    star_mask.color_ramp.elements[1].color = (0.0, 0.0, 0.0, 1.0)
    nt.links.new(vor.outputs["Distance"], star_mask.inputs["Fac"])

    # Plaster dust noise
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 14.0
    noise.inputs["Detail"].default_value = 8.0
    nt.links.new(tc.outputs["Object"], noise.inputs["Vector"])

    blue_ramp = nt.nodes.new("ShaderNodeValToRGB")
    blue_ramp.color_ramp.elements[0].position = 0.25
    blue_ramp.color_ramp.elements[0].color = (0.035, 0.055, 0.14, 1.0)
    blue_ramp.color_ramp.elements[1].position = 0.80
    blue_ramp.color_ramp.elements[1].color = (0.09, 0.13, 0.26, 1.0)
    nt.links.new(noise.outputs["Fac"], blue_ramp.inputs["Fac"])

    mix_col = nt.nodes.new("ShaderNodeMix")
    mix_col.data_type = "RGBA"
    nt.links.new(star_mask.outputs["Color"], mix_col.inputs["Factor"])
    nt.links.new(blue_ramp.outputs["Color"], mix_col.inputs["A"])
    mix_col.inputs["B"].default_value = (0.76, 0.56, 0.18, 1.0)  # Painted ochre-gold stars
    nt.links.new(mix_col.outputs["Result"], bsdf.inputs["Base Color"])

    # Slight metallic sheen on gold stars only, matte on indigo plaster
    m_map = nt.nodes.new("ShaderNodeMapRange")
    m_map.inputs["To Min"].default_value = 0.0
    m_map.inputs["To Max"].default_value = 0.55
    nt.links.new(star_mask.outputs["Color"], m_map.inputs["Value"])
    nt.links.new(m_map.outputs["Result"], bsdf.inputs["Metallic"])

    r_map = nt.nodes.new("ShaderNodeMapRange")
    r_map.inputs["To Min"].default_value = 0.86
    r_map.inputs["To Max"].default_value = 0.42
    nt.links.new(star_mask.outputs["Color"], r_map.inputs["Value"])
    nt.links.new(r_map.outputs["Result"], bsdf.inputs["Roughness"])

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.30
    bump.inputs["Distance"].default_value = 0.008
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    return mat


def make_sand_avalanche_material(name: str = "mat_sand_avalanche"):
    """Warm golden-ochre wind-rippled desert tomb sand (strictly matte, zero emissive)."""
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Metallic"].default_value = 0.0
    bsdf.inputs["Roughness"].default_value = 0.90
    bsdf.inputs["Emission Strength"].default_value = 0.0
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    tc = nt.nodes.new("ShaderNodeTexCoord")

    wave = nt.nodes.new("ShaderNodeTexWave")
    wave.wave_type = "BANDS"
    wave.bands_direction = "DIAGONAL"
    wave.inputs["Scale"].default_value = 6.5
    wave.inputs["Distortion"].default_value = 4.2
    wave.inputs["Detail"].default_value = 4.0
    nt.links.new(tc.outputs["Object"], wave.inputs["Vector"])

    grain = nt.nodes.new("ShaderNodeTexNoise")
    grain.inputs["Scale"].default_value = 60.0
    grain.inputs["Detail"].default_value = 6.0
    nt.links.new(tc.outputs["Object"], grain.inputs["Vector"])

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.15
    ramp.color_ramp.elements[0].color = (0.46, 0.34, 0.19, 1.0)
    ramp.color_ramp.elements[1].position = 0.85
    ramp.color_ramp.elements[1].color = (0.72, 0.56, 0.34, 1.0)
    nt.links.new(wave.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])

    math_h = nt.nodes.new("ShaderNodeMath")
    math_h.operation = "ADD"
    nt.links.new(wave.outputs["Fac"], math_h.inputs[0])
    nt.links.new(grain.outputs["Fac"], math_h.inputs[1])

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.38
    bump.inputs["Distance"].default_value = 0.010
    nt.links.new(math_h.outputs["Value"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    return mat


# ---------------------------------------------------------------------------
# Baking & Export (Triangulated Smart-UV, 1024x1024 Albedo / Normal / ORM, 1 draw call)
# ---------------------------------------------------------------------------

def setup_bake_scene(samples: int = 16):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = samples
    scene.cycles.use_adaptive_sampling = False
    scene.cycles.use_denoising = False
    scene.cycles.max_bounces = 2
    scene.render.bake.margin = 8
    scene.render.bake.margin_type = "EXTEND"
    scene.render.bake.use_clear = True


def prepare_uvs_and_triangulate(obj):
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)

    # Triangulate first so MikkTSpace tangents bake with zero n-gon warnings
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    bm.to_mesh(obj.data)
    bm.free()

    if not obj.data.uv_layers:
        obj.data.uv_layers.new(name="UVMap")
    obj.data.uv_layers.active_index = 0

    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.015, area_weight=0.0)
    bpy.ops.object.mode_set(mode="OBJECT")


def _bake_image_pass(obj, img_name: str, res: int, bake_type: str, is_data: bool):
    img = bpy.data.images.new(img_name, width=res, height=res, alpha=False)
    img.colorspace_settings.name = "Non-Color" if is_data else "sRGB"

    tex_nodes = []
    for mat in obj.data.materials:
        if not mat or not mat.use_nodes:
            continue
        nt = mat.node_tree
        tn = nt.nodes.new("ShaderNodeTexImage")
        tn.image = img
        for n in nt.nodes:
            n.select = False
        tn.select = True
        nt.nodes.active = tn
        tex_nodes.append((nt, tn))

    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj

    if bake_type == "NORMAL":
        bpy.ops.object.bake(type="NORMAL", normal_space="TANGENT")
    elif bake_type == "AO":
        bpy.ops.object.bake(type="AO")
    elif bake_type == "ROUGHNESS":
        bpy.ops.object.bake(type="ROUGHNESS")
    elif bake_type == "EMIT":
        bpy.ops.object.bake(type="EMIT")

    for nt, tn in tex_nodes:
        nt.nodes.remove(tn)
    return img


def _rewire_input_to_emit(obj, input_name: str):
    """Temporarily route a Principled BSDF input (Base Color or Metallic) into Emission for exact baking."""
    saved = []
    for mat in obj.data.materials:
        if not mat or not mat.use_nodes:
            continue
        nt = mat.node_tree
        out = next((n for n in nt.nodes if n.type == "OUTPUT_MATERIAL"), None)
        bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
        if not out or not bsdf:
            continue
        orig_links = [(l.from_socket, l.to_socket) for l in out.inputs["Surface"].links]
        emit = nt.nodes.new("ShaderNodeEmission")
        inp = bsdf.inputs[input_name]
        if inp.is_linked:
            nt.links.new(inp.links[0].from_socket, emit.inputs["Color"])
        else:
            val = inp.default_value
            if isinstance(val, (float, int)):
                emit.inputs["Color"].default_value = (val, val, val, 1.0)
            else:
                emit.inputs["Color"].default_value = tuple(val)
        for l in list(out.inputs["Surface"].links):
            nt.links.remove(l)
        nt.links.new(emit.outputs["Emission"], out.inputs["Surface"])
        saved.append((nt, out, emit, orig_links))
    return saved


def _restore_emit(saved):
    for nt, out, emit, orig_links in saved:
        for l in list(out.inputs["Surface"].links):
            nt.links.remove(l)
        for from_s, to_s in orig_links:
            nt.links.new(from_s, to_s)
        nt.nodes.remove(emit)


def bake_and_export_asset(obj, asset_id: str, description: str, res: int = 1024):
    """Triangulate, Smart-UV, bake 1024x1024 albedo/normal/ORM, collapse to 1 material, export GLB + manifest."""
    setup_bake_scene(samples=16)
    prepare_uvs_and_triangulate(obj)

    maps_dir = os.path.join(PUBLIC_ESCAPE_DIR, "maps")
    os.makedirs(maps_dir, exist_ok=True)

    # 1. Albedo via EMIT
    saved = _rewire_input_to_emit(obj, "Base Color")
    img_alb = _bake_image_pass(obj, f"{asset_id}_albedo", res, "EMIT", is_data=False)
    _restore_emit(saved)
    alb_path = os.path.join(maps_dir, f"{asset_id}_albedo.png")
    img_alb.filepath_raw = alb_path
    img_alb.file_format = "PNG"
    img_alb.save()

    # 2. Tangent-space Normal
    img_nrm = _bake_image_pass(obj, f"{asset_id}_normal", res, "NORMAL", is_data=True)
    nrm_path = os.path.join(maps_dir, f"{asset_id}_normal.png")
    img_nrm.filepath_raw = nrm_path
    img_nrm.file_format = "PNG"
    img_nrm.save()

    # 3. AO, Roughness, Metallic -> packed ORM
    img_ao = _bake_image_pass(obj, f"{asset_id}_ao_tmp", res, "AO", is_data=True)
    img_rgh = _bake_image_pass(obj, f"{asset_id}_rgh_tmp", res, "ROUGHNESS", is_data=True)
    saved_m = _rewire_input_to_emit(obj, "Metallic")
    img_met = _bake_image_pass(obj, f"{asset_id}_met_tmp", res, "EMIT", is_data=True)
    _restore_emit(saved_m)

    ao_arr = np.array(img_ao.pixels[:], dtype=np.float32).reshape((res, res, 4))[:, :, 0]
    rgh_arr = np.array(img_rgh.pixels[:], dtype=np.float32).reshape((res, res, 4))[:, :, 0]
    met_arr = np.array(img_met.pixels[:], dtype=np.float32).reshape((res, res, 4))[:, :, 0]

    # Floor AO at 0.30 so deep crevices stay warm and never crush to pure black
    ao_arr = np.clip(ao_arr * 0.70 + 0.30, 0.30, 1.0)
    rgh_arr = np.clip(rgh_arr, 0.15, 0.98)
    met_arr = np.clip(met_arr, 0.0, 1.0)

    orm_rgba = np.ones((res, res, 4), dtype=np.float32)
    orm_rgba[:, :, 0] = ao_arr
    orm_rgba[:, :, 1] = rgh_arr
    orm_rgba[:, :, 2] = met_arr

    img_orm = bpy.data.images.new(f"{asset_id}_orm", width=res, height=res, alpha=False)
    img_orm.colorspace_settings.name = "Non-Color"
    img_orm.pixels.foreach_set(orm_rgba.ravel())
    orm_path = os.path.join(maps_dir, f"{asset_id}_orm.png")
    img_orm.filepath_raw = orm_path
    img_orm.file_format = "PNG"
    img_orm.save()

    for tmp in (img_ao, img_rgh, img_met):
        bpy.data.images.remove(tmp)

    # Collapse object to a single baked PBR material (1 draw call, zero emissive)
    baked_mat = bpy.data.materials.new(f"mat_escape_{asset_id}_baked")
    baked_mat.use_nodes = True
    nt = baked_mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Emission Strength"].default_value = 0.0
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    t_alb = nt.nodes.new("ShaderNodeTexImage")
    t_alb.image = img_alb
    nt.links.new(t_alb.outputs["Color"], bsdf.inputs["Base Color"])

    t_orm = nt.nodes.new("ShaderNodeTexImage")
    t_orm.image = img_orm
    sep = nt.nodes.new("ShaderNodeSeparateColor")
    nt.links.new(t_orm.outputs["Color"], sep.inputs["Color"])
    nt.links.new(sep.outputs["Green"], bsdf.inputs["Roughness"])
    nt.links.new(sep.outputs["Blue"], bsdf.inputs["Metallic"])

    t_nrm = nt.nodes.new("ShaderNodeTexImage")
    t_nrm.image = img_nrm
    nrm_node = nt.nodes.new("ShaderNodeNormalMap")
    nt.links.new(t_nrm.outputs["Color"], nrm_node.inputs["Color"])
    nt.links.new(nrm_node.outputs["Normal"], bsdf.inputs["Normal"])

    obj.data.materials.clear()
    obj.data.materials.append(baked_mat)
    for p in obj.data.polygons:
        p.material_index = 0

    # Export GLB (geometry + UVs + normals; external PNG maps loaded cleanly by Three.js)
    glb_path = os.path.join(PUBLIC_ESCAPE_DIR, f"{asset_id}.glb")
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.export_scene.gltf(
        filepath=glb_path,
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_materials="PLACEHOLDER",
        export_normals=True,
        export_tangents=False,
        export_texcoords=True,
    )

    # Measure metrics in Three.js coordinates (x, z_bl, -y_bl)
    mesh = obj.data
    tris = len(mesh.polygons)
    verts = len(mesh.vertices)
    xs = [v.co.x for v in mesh.vertices]
    ys = [v.co.z for v in mesh.vertices]
    zs = [-v.co.y for v in mesh.vertices]
    glb_bytes = os.path.getsize(glb_path)
    tex_bytes = sum(os.path.getsize(p) for p in (alb_path, nrm_path, orm_path))

    entry = {
        "id": asset_id,
        "description": description,
        "glb": f"{asset_id}.glb",
        "glbBytes": glb_bytes,
        "maps": {
            "albedo": f"maps/{asset_id}_albedo.png",
            "normal": f"maps/{asset_id}_normal.png",
            "orm": f"maps/{asset_id}_orm.png",
            "resolution": res,
            "bytes": tex_bytes,
        },
        "metrics": {
            "triangles": tris,
            "vertices": verts,
            "drawCalls": 1,
            "emissive": False,
            "aoMean": round(float(ao_arr.mean()), 3),
            "roughnessMean": round(float(rgh_arr.mean()), 3),
            "metallicMean": round(float(met_arr.mean()), 3),
        },
        "bboxMeters": {
            "min": [round(min(xs), 4), round(min(ys), 4), round(min(zs), 4)],
            "max": [round(max(xs), 4), round(max(ys), 4), round(max(zs), 4)],
            "size": [
                round(max(xs) - min(xs), 4),
                round(max(ys) - min(ys), 4),
                round(max(zs) - min(zs), 4),
            ],
        },
    }
    print(
        f"[escape] exported {asset_id}: {tris} tris, {verts} verts, 1 draw call, "
        f"glb={glb_bytes/1024:.1f} KB, maps={tex_bytes/1024:.1f} KB"
    )
    return entry
