#!/usr/bin/env python3
"""
Tomb Props & Relics Kit — Blender 4.5 Procedural Modeling + Cycles PBR Baking Pipeline
Builds 6 reusable low-draw-call hero props for Desert Tomb Expedition:
  1. brush.glb                — Archaeologist's soft-bristle hand brush
  2. canopic_jar.glb          — Carved limestone/alabaster canopic jar (jackal lid)
  3. urn_terracotta.glb       — Weathered terracotta amphora / cracked tomb urn
  4. offering_bowl.glb        — Gilded offering bowl with incense ash & gold coins
  5. scarab_relic.glb         — Carved turquoise & gold scarab relic
  6. camp_journal_lantern.glb — Bound leather field journal & expedition lantern

Each prop: <= 4,000 tris, 1 mesh / 1 draw call, 1024x1024 baked Albedo + Normal + ORM,
emissive = false everywhere, base resting cleanly on Z=0 (Y=0 in glTF).

Outputs:
  public/assets/props/<id>.glb
  public/assets/props/<id>_albedo.png
  public/assets/props/<id>_normal.png
  public/assets/props/<id>_orm.png
  public/assets/props/manifest.json
  out/work/props/blender_clay_2720x1530.png
  out/work/props/blender_beauty_2720x1530.png
"""

import json
import math
import os
import sys
import random
import bpy
import bmesh
from mathutils import Vector, Matrix, Euler

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
OUT_DIR = os.path.join(REPO_ROOT, "public", "assets", "props")
WORK_DIR = os.path.join(REPO_ROOT, "out", "work", "props")
os.makedirs(OUT_DIR, exist_ok=True)
os.makedirs(WORK_DIR, exist_ok=True)

TEX_SIZE = 1024


# ============================================================================
# Shared Scene / BMesh / Shader Helpers
# ============================================================================

def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.use_denoising = True
    scene.cycles.denoising_input_passes = "RGB_ALBEDO_NORMAL"
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"


def make_mesh_obj(name, bm, materials):
    mesh = bpy.data.meshes.new(name + "_mesh")
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    for m in materials:
        mesh.materials.append(m)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def add_lathe(bm, profile_rz, segs=24, mat_idx=0, cap_bottom=True, cap_top=True,
              center=(0.0, 0.0, 0.0), scale_xy=(1.0, 1.0), smooth=True,
              rib_amp=0.0, rib_freq=0, rib_z_range=None):
    """Create a revolved surface from [(r, z), ...] profile."""
    cx, cy, cz = center
    sx, sy = scale_xy
    rings = []
    for r, z in profile_rz:
        ring = []
        for i in range(segs):
            a = 2.0 * math.pi * i / segs
            rr = r
            if rib_amp != 0.0 and rib_freq > 0:
                if rib_z_range is None or (rib_z_range[0] <= z <= rib_z_range[1]):
                    rr += rib_amp * math.cos(rib_freq * a)
            v = bm.verts.new((cx + rr * math.cos(a) * sx, cy + rr * math.sin(a) * sy, cz + z))
            ring.append(v)
        rings.append(ring)

    faces = []
    for k in range(len(rings) - 1):
        r0, r1 = rings[k], rings[k + 1]
        for i in range(segs):
            ni = (i + 1) % segs
            try:
                f = bm.faces.new((r0[i], r0[ni], r1[ni], r1[i]))
                f.material_index = mat_idx
                f.smooth = smooth
                faces.append(f)
            except ValueError:
                pass

    if cap_bottom and profile_rz[0][0] > 1e-5:
        vc = bm.verts.new((cx, cy, cz + profile_rz[0][1]))
        r0 = rings[0]
        for i in range(segs):
            ni = (i + 1) % segs
            try:
                f = bm.faces.new((vc, r0[ni], r0[i]))
                f.material_index = mat_idx
                f.smooth = False
                faces.append(f)
            except ValueError:
                pass

    if cap_top and profile_rz[-1][0] > 1e-5:
        vc = bm.verts.new((cx, cy, cz + profile_rz[-1][1]))
        rt = rings[-1]
        for i in range(segs):
            ni = (i + 1) % segs
            try:
                f = bm.faces.new((vc, rt[i], rt[ni]))
                f.material_index = mat_idx
                f.smooth = False
                faces.append(f)
            except ValueError:
                pass
    return faces


def add_tube_along_path(bm, pts, radii, segs=10, mat_idx=0, cap_ends=True, smooth=True, scale_local=(1.0, 1.0)):
    """Sweep a circular/elliptical tube along a 3D polyline."""
    rings = []
    n = len(pts)
    prev_nrm = None
    for i, p in enumerate(pts):
        p = Vector(p)
        if i == 0:
            tang = (Vector(pts[1]) - p).normalized()
        elif i == n - 1:
            tang = (p - Vector(pts[i - 1])).normalized()
        else:
            tang = (Vector(pts[i + 1]) - Vector(pts[i - 1])).normalized()
        if prev_nrm is None:
            ref = Vector((0, 0, 1)) if abs(tang.z) < 0.9 else Vector((1, 0, 0))
            nrm = tang.cross(ref).normalized()
        else:
            nrm = (prev_nrm - tang * prev_nrm.dot(tang))
            if nrm.length < 1e-5:
                ref = Vector((0, 1, 0)) if abs(tang.y) < 0.9 else Vector((1, 0, 0))
                nrm = tang.cross(ref).normalized()
            else:
                nrm.normalize()
        prev_nrm = nrm
        binrm = tang.cross(nrm).normalized()
        rad = radii[i] if isinstance(radii, (list, tuple)) else radii
        ring = []
        for j in range(segs):
            a = 2.0 * math.pi * j / segs
            off = nrm * (math.cos(a) * rad * scale_local[0]) + binrm * (math.sin(a) * rad * scale_local[1])
            ring.append(bm.verts.new(p + off))
        rings.append(ring)

    for k in range(len(rings) - 1):
        r0, r1 = rings[k], rings[k + 1]
        for j in range(segs):
            nj = (j + 1) % segs
            try:
                f = bm.faces.new((r0[j], r0[nj], r1[nj], r1[j]))
                f.material_index = mat_idx
                f.smooth = smooth
            except ValueError:
                pass
    if cap_ends:
        for end_ring, rev in ((rings[0], True), (rings[-1], False)):
            verts = list(reversed(end_ring)) if rev else list(end_ring)
            try:
                f = bm.faces.new(verts)
                f.material_index = mat_idx
                f.smooth = False
            except ValueError:
                pass


def add_box(bm, center, size_xyz, rot_euler=(0.0, 0.0, 0.0), mat_idx=0, bevel=0.0, bevel_segs=2, smooth=False):
    bm_tmp = bmesh.new()
    bmesh.ops.create_cube(bm_tmp, size=1.0)
    bmesh.ops.scale(bm_tmp, vec=size_xyz, verts=bm_tmp.verts)
    if bevel > 0.0:
        bmesh.ops.bevel(
            bm_tmp,
            geom=list(bm_tmp.edges),
            offset=bevel,
            offset_type="OFFSET",
            segments=bevel_segs,
            profile=0.5,
            affect="EDGES",
            clamp_overlap=True,
        )
    xf = Matrix.Translation(center) @ Euler(rot_euler, "XYZ").to_matrix().to_4x4()
    bmesh.ops.transform(bm_tmp, matrix=xf, verts=bm_tmp.verts)
    v_map = [bm.verts.new(v.co) for v in bm_tmp.verts]
    for f_src in bm_tmp.faces:
        try:
            f = bm.faces.new([v_map[v.index] for v in f_src.verts])
            f.material_index = mat_idx
            f.smooth = smooth
        except ValueError:
            pass
    bm_tmp.free()


def add_uv_sphere(bm, center, radius_xyz, u_segs=16, v_segs=10, rot_euler=(0.0, 0.0, 0.0), mat_idx=0, smooth=True):
    bm_tmp = bmesh.new()
    bmesh.ops.create_uvsphere(bm_tmp, u_segments=u_segs, v_segments=v_segs, radius=1.0)
    bmesh.ops.scale(bm_tmp, vec=radius_xyz, verts=bm_tmp.verts)
    xf = Matrix.Translation(center) @ Euler(rot_euler, "XYZ").to_matrix().to_4x4()
    bmesh.ops.transform(bm_tmp, matrix=xf, verts=bm_tmp.verts)
    v_map = [bm.verts.new(v.co) for v in bm_tmp.verts]
    for f_src in bm_tmp.faces:
        try:
            f = bm.faces.new([v_map[v.index] for v in f_src.verts])
            f.material_index = mat_idx
            f.smooth = smooth
        except ValueError:
            pass
    bm_tmp.free()


def add_cone(bm, center, r1, r2, depth, segs=16, rot_euler=(0.0, 0.0, 0.0), mat_idx=0, smooth=True, cap_ends=True):
    bm_tmp = bmesh.new()
    bmesh.ops.create_cone(
        bm_tmp,
        cap_ends=cap_ends,
        cap_tris=False,
        segments=segs,
        radius1=r1,
        radius2=r2,
        depth=depth,
    )
    xf = Matrix.Translation(center) @ Euler(rot_euler, "XYZ").to_matrix().to_4x4()
    bmesh.ops.transform(bm_tmp, matrix=xf, verts=bm_tmp.verts)
    v_map = [bm.verts.new(v.co) for v in bm_tmp.verts]
    for f_src in bm_tmp.faces:
        try:
            f = bm.faces.new([v_map[v.index] for v in f_src.verts])
            f.material_index = mat_idx
            f.smooth = smooth
        except ValueError:
            pass
    bm_tmp.free()


def mix_rgba(nt, blend_type="MIX", fac=0.5, col_a=(0.5, 0.5, 0.5, 1.0), col_b=(0.5, 0.5, 0.5, 1.0)):
    m = nt.nodes.new("ShaderNodeMix")
    m.data_type = "RGBA"
    m.blend_type = blend_type
    m.inputs[0].default_value = fac
    m.inputs[6].default_value = col_a
    m.inputs[7].default_value = col_b
    return m


# ============================================================================
# Procedural Cycles Materials (emissive: false everywhere)
# ============================================================================

def make_pbr_mat(name, col_a, col_b, rough_range=(0.55, 0.80), metallic=0.0,
                 noise_scale=28.0, detail=8.0, bump_strength=0.25, bump_dist=0.002,
                 wave_dir=None, wave_scale=18.0, wave_distort=3.0, wave_mix=0.35,
                 ao_col=(0.05, 0.04, 0.03, 1.0), ao_strength=0.45, ao_dist=0.04,
                 voronoi_mix=0.0, voronoi_scale=45.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    # Explicitly guarantee zero emission
    bsdf.inputs["Emission Strength"].default_value = 0.0

    tc = nt.nodes.new("ShaderNodeTexCoord")

    n1 = nt.nodes.new("ShaderNodeTexNoise")
    n1.inputs["Scale"].default_value = noise_scale
    n1.inputs["Detail"].default_value = detail
    n1.inputs["Roughness"].default_value = 0.65
    nt.links.new(tc.outputs["Object"], n1.inputs["Vector"])

    height_sock = n1.outputs["Fac"]
    col_fac_sock = n1.outputs["Fac"]

    if wave_dir is not None:
        w = nt.nodes.new("ShaderNodeTexWave")
        w.wave_type = "BANDS"
        w.bands_direction = wave_dir
        w.inputs["Scale"].default_value = wave_scale
        w.inputs["Distortion"].default_value = wave_distort
        w.inputs["Detail"].default_value = 4.0
        nt.links.new(tc.outputs["Object"], w.inputs["Vector"])

        blend = nt.nodes.new("ShaderNodeMix")
        blend.data_type = "FLOAT"
        blend.inputs[0].default_value = wave_mix
        nt.links.new(col_fac_sock, blend.inputs[2])
        nt.links.new(w.outputs["Fac"], blend.inputs[3])
        col_fac_sock = blend.outputs[0]
        height_sock = blend.outputs[0]

    if voronoi_mix > 0.0:
        vor = nt.nodes.new("ShaderNodeTexVoronoi")
        vor.feature = "DISTANCE_TO_EDGE"
        vor.inputs["Scale"].default_value = voronoi_scale
        nt.links.new(tc.outputs["Object"], vor.inputs["Vector"])

        cracks = nt.nodes.new("ShaderNodeMapRange")
        cracks.inputs["From Min"].default_value = 0.0
        cracks.inputs["From Max"].default_value = 0.09
        cracks.inputs["To Min"].default_value = 0.0
        cracks.inputs["To Max"].default_value = 1.0
        cracks.clamp = True
        nt.links.new(vor.outputs["Distance"], cracks.inputs["Value"])

        vblend = nt.nodes.new("ShaderNodeMix")
        vblend.data_type = "FLOAT"
        vblend.inputs[0].default_value = voronoi_mix
        nt.links.new(height_sock, vblend.inputs[2])
        nt.links.new(cracks.outputs["Result"], vblend.inputs[3])
        height_sock = vblend.outputs[0]
        col_fac_sock = vblend.outputs[0]

    c_mix = mix_rgba(nt, col_a=col_a, col_b=col_b)
    nt.links.new(col_fac_sock, c_mix.inputs[0])

    # Crevice AO grime
    ao = nt.nodes.new("ShaderNodeAmbientOcclusion")
    ao.samples = 12
    ao.inputs["Distance"].default_value = ao_dist
    inv_ao = nt.nodes.new("ShaderNodeMapRange")
    inv_ao.inputs["From Min"].default_value = 0.35
    inv_ao.inputs["From Max"].default_value = 0.96
    inv_ao.inputs["To Min"].default_value = ao_strength
    inv_ao.inputs["To Max"].default_value = 0.0
    inv_ao.clamp = True
    nt.links.new(ao.outputs["AO"], inv_ao.inputs["Value"])

    c_ao = mix_rgba(nt, col_b=ao_col)
    nt.links.new(inv_ao.outputs["Result"], c_ao.inputs[0])
    nt.links.new(c_mix.outputs[2], c_ao.inputs[6])
    nt.links.new(c_ao.outputs[2], bsdf.inputs["Base Color"])

    rmap = nt.nodes.new("ShaderNodeMapRange")
    rmap.inputs["From Min"].default_value = 0.25
    rmap.inputs["From Max"].default_value = 0.78
    rmap.inputs["To Min"].default_value = rough_range[0]
    rmap.inputs["To Max"].default_value = rough_range[1]
    rmap.clamp = True
    nt.links.new(height_sock, rmap.inputs["Value"])
    nt.links.new(rmap.outputs["Result"], bsdf.inputs["Roughness"])
    bsdf.inputs["Metallic"].default_value = metallic

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = bump_strength
    bump.inputs["Distance"].default_value = bump_dist
    nt.links.new(height_sock, bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return m


# ============================================================================
# PROP 1: Archaeologist's Soft-Bristle Hand Brush (brush.glb)
# ============================================================================

def build_brush():
    m_wood = make_pbr_mat(
        "brush_wood",
        col_a=(0.14, 0.075, 0.036, 1.0),
        col_b=(0.26, 0.145, 0.072, 1.0),
        rough_range=(0.56, 0.74),
        metallic=0.0,
        noise_scale=22.0,
        wave_dir="Z",
        wave_scale=14.0,
        wave_distort=4.5,
        wave_mix=0.55,
        bump_strength=0.22,
        bump_dist=0.0015,
    )
    m_ferrule = make_pbr_mat(
        "brush_ferrule",
        col_a=(0.34, 0.25, 0.11, 1.0),
        col_b=(0.58, 0.44, 0.18, 1.0),
        rough_range=(0.32, 0.50),
        metallic=0.88,
        noise_scale=55.0,
        bump_strength=0.18,
        bump_dist=0.001,
    )
    m_bristle = make_pbr_mat(
        "brush_bristle",
        col_a=(0.36, 0.28, 0.17, 1.0),
        col_b=(0.58, 0.48, 0.32, 1.0),
        rough_range=(0.82, 0.94),
        metallic=0.0,
        noise_scale=65.0,
        wave_dir="X",
        wave_scale=95.0,
        wave_distort=1.8,
        wave_mix=0.68,
        bump_strength=0.48,
        bump_dist=0.0022,
        ao_col=(0.14, 0.10, 0.06, 1.0),
        ao_strength=0.55,
    )
    m_twine = make_pbr_mat(
        "brush_twine",
        col_a=(0.24, 0.17, 0.10, 1.0),
        col_b=(0.38, 0.29, 0.18, 1.0),
        rough_range=(0.86, 0.95),
        metallic=0.0,
        noise_scale=80.0,
        wave_dir="Z",
        wave_scale=70.0,
        wave_distort=1.0,
        wave_mix=0.60,
        bump_strength=0.38,
        bump_dist=0.0018,
    )

    bm = bmesh.new()
    # Turned ergonomic wood handle (total height ~0.24 m, standing upright on Z=0)
    handle_prof = [
        (0.005, 0.000),
        (0.011, 0.006),
        (0.014, 0.025),
        (0.013, 0.055),
        (0.010, 0.090),
        (0.011, 0.118),
        (0.016, 0.136),
        (0.020, 0.148),
    ]
    add_lathe(bm, handle_prof, segs=20, mat_idx=0, scale_xy=(1.25, 0.62), smooth=True)

    # Brass ferrule collar (ribbed band)
    ferrule_prof = [
        (0.0205, 0.146),
        (0.0218, 0.150),
        (0.0210, 0.154),
        (0.0215, 0.165),
        (0.0225, 0.171),
        (0.0215, 0.175),
    ]
    add_lathe(bm, ferrule_prof, segs=20, mat_idx=1, scale_xy=(1.28, 0.56), smooth=True)

    # 4 small brass rivets on ferrule
    for sx in (-0.013, 0.013):
        for sy in (-0.0115, 0.0115):
            add_uv_sphere(bm, (sx, sy, 0.161), (0.0022, 0.0016, 0.0022), u_segs=8, v_segs=6, mat_idx=1)

    # Bound twine collar at base of bristles
    twine_prof = [
        (0.0218, 0.174),
        (0.0224, 0.178),
        (0.0220, 0.182),
        (0.0225, 0.186),
        (0.0216, 0.190),
    ]
    add_lathe(bm, twine_prof, segs=20, mat_idx=3, scale_xy=(1.26, 0.54), smooth=True)

    # Flared soft bristles with sculpted tuft ridges
    bristle_prof = [
        (0.0210, 0.188),
        (0.0228, 0.205),
        (0.0245, 0.224),
        (0.0252, 0.238),
        (0.0220, 0.244),
        (0.0140, 0.246),
    ]
    add_lathe(
        bm,
        bristle_prof,
        segs=24,
        mat_idx=2,
        scale_xy=(1.26, 0.44),
        smooth=True,
        rib_amp=0.0010,
        rib_freq=12,
        rib_z_range=(0.192, 0.245),
    )

    obj = make_mesh_obj("brush", bm, [m_wood, m_ferrule, m_bristle, m_twine])
    return obj


# ============================================================================
# PROP 2: Carved Limestone/Alabaster Canopic Jar with Jackal Lid (canopic_jar.glb)
# ============================================================================

def build_canopic_jar():
    m_alabaster = make_pbr_mat(
        "canopic_alabaster",
        col_a=(0.24, 0.175, 0.105, 1.0),
        col_b=(0.44, 0.345, 0.225, 1.0),
        rough_range=(0.50, 0.74),
        metallic=0.0,
        noise_scale=16.0,
        wave_dir="Z",
        wave_scale=22.0,
        wave_distort=3.8,
        wave_mix=0.58,
        bump_strength=0.26,
        bump_dist=0.0018,
        ao_col=(0.10, 0.072, 0.042, 1.0),
        ao_strength=0.68,
        ao_dist=0.045,
    )
    m_dark_stone = make_pbr_mat(
        "canopic_jackal_stone",
        col_a=(0.018, 0.017, 0.016, 1.0),
        col_b=(0.048, 0.044, 0.040, 1.0),
        rough_range=(0.48, 0.70),
        metallic=0.0,
        noise_scale=30.0,
        bump_strength=0.28,
        bump_dist=0.0018,
        ao_col=(0.008, 0.007, 0.006, 1.0),
        ao_strength=0.68,
    )
    m_gold_band = make_pbr_mat(
        "canopic_gold_inlay",
        col_a=(0.82, 0.62, 0.16, 1.0),
        col_b=(0.98, 0.78, 0.26, 1.0),
        rough_range=(0.22, 0.36),
        metallic=0.92,
        noise_scale=42.0,
        bump_strength=0.16,
        bump_dist=0.001,
    )

    bm = bmesh.new()
    # Turned alabaster jar body (height 0.268 m)
    jar_prof = [
        (0.050, 0.000),
        (0.052, 0.012),
        (0.056, 0.040),
        (0.065, 0.095),
        (0.075, 0.155),
        (0.080, 0.200),
        (0.078, 0.226),
        (0.068, 0.245),
        (0.058, 0.256),
        (0.064, 0.264),
        (0.062, 0.270),
    ]
    add_lathe(bm, jar_prof, segs=32, mat_idx=0, smooth=True)

    # Decorative carved gold-inlaid shoulder collar ring
    collar_prof = [
        (0.072, 0.238),
        (0.075, 0.242),
        (0.073, 0.247),
        (0.066, 0.251),
    ]
    add_lathe(bm, collar_prof, segs=32, mat_idx=2, cap_bottom=False, cap_top=False, smooth=True)

    # Slim inlaid front inscription cartouche plaque
    add_box(bm, (0.0, -0.074, 0.155), (0.046, 0.006, 0.092), rot_euler=(-0.09, 0.0, 0.0), mat_idx=0, bevel=0.002, bevel_segs=1)
    for dx in (-0.014, 0.0, 0.014):
        add_box(bm, (dx, -0.077, 0.155), (0.0025, 0.0025, 0.082), rot_euler=(-0.09, 0.0, 0.0), mat_idx=2)

    # Jackal-head stopper lid (Z = 0.268 .. 0.398)
    lid_prof = [
        (0.063, 0.268),
        (0.067, 0.278),
        (0.064, 0.295),
        (0.052, 0.312),
        (0.042, 0.326),
    ]
    add_lathe(bm, lid_prof, segs=28, mat_idx=1, scale_xy=(1.04, 0.96), smooth=True)

    # Flush side nemes lappets hugging the dome
    for sx in (-1.0, 1.0):
        add_uv_sphere(bm, (sx * 0.040, -0.018, 0.288), (0.018, 0.018, 0.026), u_segs=12, v_segs=8, mat_idx=1, smooth=True)

    # Sculpted jackal cranium
    add_uv_sphere(bm, (0.0, 0.005, 0.334), (0.038, 0.044, 0.036), u_segs=20, v_segs=12, mat_idx=1, smooth=True)
    # Elongated tapered jackal snout pointing -Y (front)
    add_cone(bm, (0.0, -0.054, 0.324), r1=0.026, r2=0.011, depth=0.072, segs=16,
             rot_euler=(math.radians(96), 0.0, 0.0), mat_idx=1, smooth=True)
    add_uv_sphere(bm, (0.0, -0.090, 0.320), (0.011, 0.009, 0.009), u_segs=10, v_segs=8, mat_idx=1, smooth=True)
    add_cone(bm, (0.0, -0.046, 0.310), r1=0.018, r2=0.008, depth=0.056, segs=12,
             rot_euler=(math.radians(88), 0.0, 0.0), mat_idx=1, smooth=True)
    for sx in (-1.0, 1.0):
        add_uv_sphere(bm, (sx * 0.022, -0.026, 0.340), (0.006, 0.008, 0.005), u_segs=8, v_segs=6, mat_idx=2, smooth=True)
    for sx in (-1.0, 1.0):
        add_cone(bm, (sx * 0.024, 0.012, 0.376), r1=0.015, r2=0.003, depth=0.056, segs=12,
                 rot_euler=(-0.10, sx * 0.14, 0.0), mat_idx=1, smooth=True)

    obj = make_mesh_obj("canopic_jar", bm, [m_alabaster, m_dark_stone, m_gold_band])
    return obj


# ============================================================================
# PROP 3: Weathered Terracotta Amphora / Cracked Tomb Urn (urn_terracotta.glb)
# ============================================================================

def build_urn_terracotta():
    m_clay = make_pbr_mat(
        "urn_terracotta_clay",
        col_a=(0.075, 0.026, 0.009, 1.0),
        col_b=(0.205, 0.078, 0.026, 1.0),
        rough_range=(0.82, 0.96),
        metallic=0.0,
        noise_scale=18.0,
        detail=10.0,
        bump_strength=0.48,
        bump_dist=0.0030,
        voronoi_mix=0.40,
        voronoi_scale=15.0,
        ao_col=(0.14, 0.105, 0.065, 1.0),
        ao_strength=0.62,
        ao_dist=0.05,
    )
    m_linen = make_pbr_mat(
        "urn_linen_seal",
        col_a=(0.24, 0.19, 0.12, 1.0),
        col_b=(0.40, 0.33, 0.22, 1.0),
        rough_range=(0.88, 0.96),
        metallic=0.0,
        noise_scale=48.0,
        wave_dir="X",
        wave_scale=80.0,
        wave_distort=1.5,
        wave_mix=0.45,
        bump_strength=0.35,
        bump_dist=0.002,
    )
    m_cord = make_pbr_mat(
        "urn_hemp_cord",
        col_a=(0.18, 0.12, 0.06, 1.0),
        col_b=(0.32, 0.22, 0.11, 1.0),
        rough_range=(0.88, 0.96),
        metallic=0.0,
        noise_scale=65.0,
        wave_dir="Z",
        wave_scale=60.0,
        wave_distort=2.0,
        wave_mix=0.55,
        bump_strength=0.45,
        bump_dist=0.002,
    )

    bm = bmesh.new()
    # Wide-bellied tomb amphora (height ~0.46 m, max diam ~0.26 m) with smooth vertical rings
    urn_prof = [
        (0.062, 0.000),
        (0.066, 0.015),
        (0.060, 0.030),
        (0.072, 0.058),
        (0.088, 0.095),
        (0.105, 0.140),
        (0.120, 0.188),
        (0.129, 0.232),
        (0.130, 0.268),
        (0.124, 0.305),
        (0.112, 0.338),
        (0.096, 0.365),
        (0.076, 0.388),
        (0.065, 0.412),
        (0.072, 0.434),
        (0.076, 0.446),
        (0.066, 0.452),
    ]
    add_lathe(bm, urn_prof, segs=32, mat_idx=0, smooth=True)

    # Draped linen cloth seal over the mouth (pinched cleanly at neck for hemp cord)
    cloth_prof = [
        (0.094, 0.386),
        (0.084, 0.402),
        (0.071, 0.418),
        (0.071, 0.425),
        (0.080, 0.442),
        (0.078, 0.456),
        (0.060, 0.464),
        (0.025, 0.467),
    ]
    add_lathe(
        bm,
        cloth_prof,
        segs=28,
        mat_idx=1,
        cap_bottom=False,
        cap_top=True,
        smooth=True,
        rib_amp=0.0045,
        rib_freq=9,
        rib_z_range=(0.384, 0.410),
    )

    # Proud braided hemp cord tying the linen seal cleanly all the way around
    for z_cord in (0.418, 0.424):
        cord_prof = [
            (0.073, z_cord - 0.0032),
            (0.080, z_cord),
            (0.073, z_cord + 0.0032),
        ]
        add_lathe(bm, cord_prof, segs=28, mat_idx=2, cap_bottom=False, cap_top=False, smooth=True)

    # Two graceful smoothly-arched strap handles (11 points each)
    for sx in (-1.0, 1.0):
        pts = [
            (sx * 0.110, 0.0, 0.316),
            (sx * 0.128, 0.0, 0.330),
            (sx * 0.142, 0.0, 0.348),
            (sx * 0.148, 0.0, 0.368),
            (sx * 0.146, 0.0, 0.388),
            (sx * 0.138, 0.0, 0.404),
            (sx * 0.124, 0.0, 0.416),
            (sx * 0.106, 0.0, 0.422),
            (sx * 0.088, 0.0, 0.421),
            (sx * 0.072, 0.0, 0.416),
        ]
        add_tube_along_path(bm, pts, radii=0.0105, segs=10, mat_idx=0, scale_local=(0.62, 1.25), smooth=True)

    obj = make_mesh_obj("urn_terracotta", bm, [m_clay, m_linen, m_cord])
    return obj


# ============================================================================
# PROP 4: Gilded Offering Bowl with Incense Ash & Gold Coins (offering_bowl.glb)
# ============================================================================

def build_offering_bowl():
    m_gold = make_pbr_mat(
        "bowl_hammered_gold",
        col_a=(0.82, 0.62, 0.15, 1.0),
        col_b=(0.98, 0.80, 0.26, 1.0),
        rough_range=(0.20, 0.34),
        metallic=0.92,
        noise_scale=46.0,
        detail=8.0,
        bump_strength=0.18,
        bump_dist=0.0012,
        ao_col=(0.24, 0.16, 0.04, 1.0),
        ao_strength=0.40,
        ao_dist=0.035,
    )
    m_ash = make_pbr_mat(
        "bowl_incense_ash",
        col_a=(0.22, 0.20, 0.17, 1.0),
        col_b=(0.40, 0.36, 0.30, 1.0),
        rough_range=(0.90, 0.98),
        metallic=0.0,
        noise_scale=52.0,
        detail=10.0,
        bump_strength=0.52,
        bump_dist=0.0025,
        ao_col=(0.08, 0.07, 0.06, 1.0),
        ao_strength=0.60,
    )
    m_coin = make_pbr_mat(
        "bowl_gold_coins",
        col_a=(0.88, 0.68, 0.18, 1.0),
        col_b=(1.00, 0.84, 0.30, 1.0),
        rough_range=(0.16, 0.28),
        metallic=0.95,
        noise_scale=70.0,
        bump_strength=0.22,
        bump_dist=0.0008,
    )

    bm = bmesh.new()
    # Smoothly curved footed hammered gold offering bowl (height ~0.118 m, diam ~0.272 m)
    bowl_prof = [
        (0.056, 0.000),
        (0.060, 0.008),
        (0.048, 0.018),
        (0.052, 0.028),
        (0.072, 0.036),
        (0.092, 0.048),
        (0.108, 0.062),
        (0.120, 0.078),
        (0.128, 0.094),
        (0.135, 0.110),
        (0.132, 0.118),
        (0.124, 0.114),
        (0.118, 0.096),
        (0.106, 0.072),
        (0.084, 0.052),
        (0.040, 0.040),
    ]
    add_lathe(
        bm,
        bowl_prof,
        segs=36,
        mat_idx=0,
        cap_bottom=True,
        cap_top=True,
        smooth=True,
        rib_amp=0.0018,
        rib_freq=18,
        rib_z_range=(0.044, 0.094),
    )

    # Mounded bed of pale incense ash inside the bowl (visible from 3/4 view)
    ash_prof = [
        (0.110, 0.078),
        (0.092, 0.088),
        (0.058, 0.098),
        (0.022, 0.103),
    ]
    add_lathe(bm, ash_prof, segs=24, mat_idx=1, cap_bottom=False, cap_top=True, smooth=True)

    # 18 stamped antique gold coins scattered & tilted on the ash mound
    rng = random.Random(4207)
    for i in range(18):
        ang = (2.0 * math.pi * i / 18.0) + rng.uniform(-0.18, 0.18)
        rad = rng.uniform(0.012, 0.084)
        cx = math.cos(ang) * rad
        cy = math.sin(ang) * rad
        cz = 0.102 - (rad / 0.110) ** 2 * 0.018 + rng.uniform(0.001, 0.005)
        rx = rng.uniform(-0.42, 0.42)
        ry = rng.uniform(-0.42, 0.42)
        rz = rng.uniform(0.0, math.pi)
        coin_r = rng.uniform(0.012, 0.015)
        add_cone(bm, (cx, cy, cz), r1=coin_r, r2=coin_r, depth=0.0030, segs=12,
                 rot_euler=(rx, ry, rz), mat_idx=2, smooth=False)

    obj = make_mesh_obj("offering_bowl", bm, [m_gold, m_ash, m_coin])
    return obj


# ============================================================================
# PROP 5: Carved Turquoise & Gold Scarab Relic (scarab_relic.glb)
# ============================================================================

def build_scarab_relic():
    m_gold = make_pbr_mat(
        "scarab_gold",
        col_a=(0.74, 0.56, 0.14, 1.0),
        col_b=(0.95, 0.76, 0.24, 1.0),
        rough_range=(0.20, 0.34),
        metallic=0.95,
        noise_scale=58.0,
        bump_strength=0.18,
        bump_dist=0.0008,
    )
    m_turquoise = make_pbr_mat(
        "scarab_turquoise",
        col_a=(0.06, 0.36, 0.38, 1.0),
        col_b=(0.14, 0.62, 0.60, 1.0),
        rough_range=(0.30, 0.48),
        metallic=0.0,
        noise_scale=28.0,
        detail=9.0,
        voronoi_mix=0.35,
        voronoi_scale=24.0,
        bump_strength=0.20,
        bump_dist=0.0010,
        ao_col=(0.04, 0.12, 0.11, 1.0),
        ao_strength=0.50,
    )
    m_lapis = make_pbr_mat(
        "scarab_lapis_sun",
        col_a=(0.05, 0.10, 0.34, 1.0),
        col_b=(0.12, 0.24, 0.58, 1.0),
        rough_range=(0.28, 0.44),
        metallic=0.05,
        noise_scale=50.0,
        bump_strength=0.15,
        bump_dist=0.0008,
    )

    bm = bmesh.new()
    # Oval stepped gold bezel base (length Y=0.15 m, width X=0.11 m, height Z=0.058 m)
    base_prof = [
        (0.052, 0.000),
        (0.055, 0.006),
        (0.051, 0.011),
        (0.054, 0.016),
        (0.049, 0.020),
    ]
    add_lathe(bm, base_prof, segs=32, mat_idx=0, scale_xy=(0.95, 1.32), smooth=True)

    # Domed carved turquoise wing cases (elytra) — left and right hemispheres with central suture
    for sx in (-1.0, 1.0):
        add_uv_sphere(bm, (sx * 0.017, 0.012, 0.022), (0.026, 0.048, 0.028), u_segs=16, v_segs=10, mat_idx=1, smooth=True)
    # Central gold suture rib between elytra
    add_box(bm, (0.0, 0.012, 0.046), (0.0045, 0.072, 0.007), mat_idx=0, bevel=0.0012, bevel_segs=1)

    # Carved turquoise pronotum (thoracic shield) in front of elytra
    add_uv_sphere(bm, (0.0, -0.032, 0.023), (0.036, 0.024, 0.024), u_segs=18, v_segs=10, mat_idx=1, smooth=True)
    # Gold collar divider between pronotum & elytra
    add_box(bm, (0.0, -0.016, 0.042), (0.068, 0.005, 0.007), mat_idx=0, bevel=0.0012, bevel_segs=1)

    # Sculpted gold head plate & notched clypeus rays
    add_uv_sphere(bm, (0.0, -0.054, 0.020), (0.020, 0.014, 0.014), u_segs=14, v_segs=8, mat_idx=0, smooth=True)
    for k in range(-2, 3):
        ang = k * 0.26
        add_cone(
            bm,
            (math.sin(ang) * 0.020, -0.064 - math.cos(ang) * 0.006, 0.018),
            r1=0.0038,
            r2=0.0012,
            depth=0.014,
            segs=6,
            rot_euler=(math.radians(90), 0.0, ang),
            mat_idx=0,
            smooth=False,
        )

    # Lapis sun-disc held between the forelegs
    add_uv_sphere(bm, (0.0, -0.076, 0.020), (0.014, 0.014, 0.011), u_segs=14, v_segs=10, mat_idx=2, smooth=True)

    # 6 sculpted gold scarab legs hugging the oval bezel
    for sx in (-1.0, 1.0):
        # Forelegs embracing sun-disc
        add_tube_along_path(bm, [
            (sx * 0.024, -0.044, 0.020),
            (sx * 0.040, -0.060, 0.022),
            (sx * 0.024, -0.076, 0.020),
            (sx * 0.013, -0.078, 0.020),
        ], radii=0.0042, segs=8, mat_idx=0)
        # Middle legs
        add_tube_along_path(bm, [
            (sx * 0.036, -0.012, 0.020),
            (sx * 0.050, -0.004, 0.023),
            (sx * 0.048,  0.018, 0.019),
        ], radii=0.0040, segs=8, mat_idx=0)
        # Hind legs
        add_tube_along_path(bm, [
            (sx * 0.034,  0.028, 0.020),
            (sx * 0.046,  0.048, 0.022),
            (sx * 0.030,  0.064, 0.018),
        ], radii=0.0040, segs=8, mat_idx=0)

    obj = make_mesh_obj("scarab_relic", bm, [m_gold, m_turquoise, m_lapis])
    return obj


# ============================================================================
# PROP 6: Bound Leather Field Journal & Expedition Lantern (camp_journal_lantern.glb)
# ============================================================================

def build_camp_journal_lantern():
    m_leather = make_pbr_mat(
        "camp_journal_leather",
        col_a=(0.032, 0.013, 0.005, 1.0),
        col_b=(0.088, 0.036, 0.013, 1.0),
        rough_range=(0.58, 0.80),
        metallic=0.0,
        noise_scale=36.0,
        detail=10.0,
        bump_strength=0.40,
        bump_dist=0.0018,
        ao_col=(0.014, 0.006, 0.002, 1.0),
        ao_strength=0.68,
    )
    m_pages = make_pbr_mat(
        "camp_journal_pages",
        col_a=(0.56, 0.47, 0.33, 1.0),
        col_b=(0.74, 0.65, 0.48, 1.0),
        rough_range=(0.86, 0.96),
        metallic=0.0,
        noise_scale=50.0,
        wave_dir="Z",
        wave_scale=120.0,
        wave_distort=1.2,
        wave_mix=0.65,
        bump_strength=0.32,
        bump_dist=0.0012,
    )
    m_brass = make_pbr_mat(
        "camp_lantern_brass",
        col_a=(0.48, 0.35, 0.12, 1.0),
        col_b=(0.76, 0.58, 0.20, 1.0),
        rough_range=(0.26, 0.44),
        metallic=0.92,
        noise_scale=44.0,
        bump_strength=0.18,
        bump_dist=0.001,
        ao_col=(0.14, 0.10, 0.03, 1.0),
        ao_strength=0.48,
    )
    m_glass = make_pbr_mat(
        "camp_lantern_glass",
        col_a=(0.48, 0.44, 0.36, 1.0),
        col_b=(0.68, 0.64, 0.56, 1.0),
        rough_range=(0.16, 0.34),
        metallic=0.08,
        noise_scale=28.0,
        bump_strength=0.08,
        bump_dist=0.0006,
        ao_col=(0.18, 0.15, 0.11, 1.0),
        ao_strength=0.45,
    )

    bm = bmesh.new()

    # ---- Left side: Bound Leather Field Journal (centered around X=-0.085, Y=0.01, Z=0..0.042) ----
    j_rot = (0.0, 0.0, math.radians(14))
    j_xf = Matrix.Translation((-0.085, 0.010, 0.0)) @ Euler(j_rot, "XYZ").to_matrix().to_4x4()

    def j_pt(x, y, z):
        return tuple(j_xf @ Vector((x, y, z)))

    # Bottom leather cover
    add_box(bm, j_pt(0.0, 0.0, 0.003), (0.155, 0.215, 0.006), rot_euler=j_rot, mat_idx=0, bevel=0.0015, bevel_segs=1)
    # Parchment page block
    add_box(bm, j_pt(0.004, 0.0, 0.019), (0.142, 0.202, 0.026), rot_euler=j_rot, mat_idx=1, bevel=0.001, bevel_segs=1)
    # Top leather cover
    add_box(bm, j_pt(0.0, 0.0, 0.035), (0.155, 0.215, 0.006), rot_euler=j_rot, mat_idx=0, bevel=0.0015, bevel_segs=1)
    # Rounded leather spine on -X edge + 4 raised binding ribs
    add_box(bm, j_pt(-0.075, 0.0, 0.019), (0.012, 0.216, 0.038), rot_euler=j_rot, mat_idx=0, bevel=0.004, bevel_segs=2, smooth=True)
    for ry in (-0.068, -0.022, 0.022, 0.068):
        add_box(bm, j_pt(-0.080, ry, 0.019), (0.006, 0.009, 0.036), rot_euler=j_rot, mat_idx=0, bevel=0.0015, bevel_segs=1)
    # Leather wrap strap & brass clasp on fore-edge (+X)
    add_box(bm, j_pt(0.036, 0.0, 0.039), (0.086, 0.026, 0.004), rot_euler=j_rot, mat_idx=0, bevel=0.001, bevel_segs=1)
    add_box(bm, j_pt(0.078, 0.0, 0.020), (0.005, 0.026, 0.038), rot_euler=j_rot, mat_idx=0, bevel=0.001, bevel_segs=1)
    add_box(bm, j_pt(0.044, 0.0, 0.042), (0.018, 0.020, 0.005), rot_euler=j_rot, mat_idx=2, bevel=0.001, bevel_segs=1)
    # 2 brass corner protectors on outer cover corners
    for sy in (-1.0, 1.0):
        add_box(bm, j_pt(0.069, sy * 0.099, 0.036), (0.019, 0.019, 0.008), rot_euler=j_rot, mat_idx=2, bevel=0.001, bevel_segs=1)
    # Field pencil resting diagonally across the journal
    add_cone(bm, j_pt(-0.008, 0.015, 0.043), r1=0.0042, r2=0.0042, depth=0.145, segs=6,
             rot_euler=(math.radians(90), 0.0, math.radians(-22)), mat_idx=0, smooth=False)
    add_cone(bm, j_pt(0.022, -0.060, 0.043), r1=0.0042, r2=0.0008, depth=0.022, segs=6,
             rot_euler=(math.radians(90), 0.0, math.radians(-22)), mat_idx=1, smooth=False)

    # ---- Right side: Expedition Brass Oil Lantern (centered at X=+0.095, Y=-0.015, Z=0..0.285) ----
    lx, ly = 0.095, -0.015
    # Spun brass fuel fount & burner gallery
    fount_prof = [
        (0.056, 0.000),
        (0.060, 0.008),
        (0.054, 0.018),
        (0.064, 0.038),
        (0.062, 0.058),
        (0.044, 0.074),
        (0.036, 0.084),
        (0.042, 0.092),
        (0.040, 0.104),
        (0.032, 0.108),
    ]
    add_lathe(bm, fount_prof, segs=24, mat_idx=2, center=(lx, ly, 0.0), smooth=True)

    # Wick adjustment stem & knurled brass thumbwheel
    add_cone(bm, (lx + 0.046, ly, 0.094), r1=0.0032, r2=0.0032, depth=0.024, segs=8,
             rot_euler=(0.0, math.radians(90), 0.0), mat_idx=2, smooth=True)
    add_cone(bm, (lx + 0.059, ly, 0.094), r1=0.0095, r2=0.0095, depth=0.004, segs=12,
             rot_euler=(0.0, math.radians(90), 0.0), mat_idx=2, smooth=False)

    # Bulbous hurricane glass chimney (matching SR1 01 Dig Camp lamp!)
    glass_prof = [
        (0.031, 0.105),
        (0.046, 0.132),
        (0.049, 0.160),
        (0.039, 0.194),
        (0.030, 0.222),
        (0.033, 0.236),
        (0.028, 0.240),
    ]
    add_lathe(bm, glass_prof, segs=24, mat_idx=3, center=(lx, ly, 0.0), cap_bottom=False, cap_top=True, smooth=True)

    # Upper brass chimney cap & vent hood
    cap_prof = [
        (0.036, 0.234),
        (0.044, 0.244),
        (0.032, 0.256),
        (0.022, 0.268),
        (0.012, 0.276),
    ]
    add_lathe(bm, cap_prof, segs=20, mat_idx=2, center=(lx, ly, 0.0), cap_bottom=True, cap_top=True, smooth=True)

    # Side brass guard tubes & arched carry bail
    for sx in (-1.0, 1.0):
        pts = [
            (lx + sx * 0.054, ly, 0.048),
            (lx + sx * 0.064, ly, 0.105),
            (lx + sx * 0.062, ly, 0.185),
            (lx + sx * 0.040, ly, 0.244),
        ]
        add_tube_along_path(bm, pts, radii=0.0038, segs=8, mat_idx=2)

    bail_pts = []
    for k in range(11):
        a = math.pi * k / 10.0
        bail_pts.append((lx + math.cos(a) * 0.056, ly, 0.240 + math.sin(a) * 0.052))
    add_tube_along_path(bm, bail_pts, radii=0.0030, segs=8, mat_idx=2)

    obj = make_mesh_obj("camp_journal_lantern", bm, [m_leather, m_pages, m_brass, m_glass])
    return obj


# ============================================================================
# UV Unwrap + Cycles 1024px PBR Baking + Single-Draw-Call GLB Export
# ============================================================================

def unwrap_and_bake_prop(prop_id, obj):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = False

    # Select only this object and smart-UV project cleanly
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj

    if not obj.data.uv_layers:
        obj.data.uv_layers.new(name="UVMap")
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.015, area_weight=0.0, correct_aspect=True)
    bpy.ops.object.mode_set(mode="OBJECT")

    # Prepare bake target images
    albedo_path = os.path.join(OUT_DIR, f"{prop_id}_albedo.png")
    normal_path = os.path.join(OUT_DIR, f"{prop_id}_normal.png")
    orm_path = os.path.join(OUT_DIR, f"{prop_id}_orm.png")

    img_albedo = bpy.data.images.new(f"{prop_id}_albedo", width=TEX_SIZE, height=TEX_SIZE, alpha=False)
    img_albedo.colorspace_settings.name = "sRGB"

    img_normal = bpy.data.images.new(f"{prop_id}_normal", width=TEX_SIZE, height=TEX_SIZE, alpha=False)
    img_normal.colorspace_settings.name = "Non-Color"

    img_ao = bpy.data.images.new(f"{prop_id}_ao", width=TEX_SIZE, height=TEX_SIZE, alpha=False)
    img_ao.colorspace_settings.name = "Non-Color"

    img_rough = bpy.data.images.new(f"{prop_id}_rough", width=TEX_SIZE, height=TEX_SIZE, alpha=False)
    img_rough.colorspace_settings.name = "Non-Color"

    img_metal = bpy.data.images.new(f"{prop_id}_metal", width=TEX_SIZE, height=TEX_SIZE, alpha=False)
    img_metal.colorspace_settings.name = "Non-Color"

    # Attach temporary image texture nodes to every procedural material on this prop
    bake_nodes = []
    for mat in obj.data.materials:
        nt = mat.node_tree
        n_img = nt.nodes.new("ShaderNodeTexImage")
        n_img.select = True
        nt.nodes.active = n_img
        bake_nodes.append((mat, n_img))

    def do_bake(bake_type, target_img, pass_filter=None):
        for _, n_img in bake_nodes:
            n_img.image = target_img
        scene.render.bake.margin = 12
        scene.render.bake.use_clear = True
        if pass_filter is not None:
            scene.render.bake.use_pass_direct = False
            scene.render.bake.use_pass_indirect = False
            scene.render.bake.use_pass_color = True
        bpy.ops.object.bake(type=bake_type)

    # 1. Albedo (Diffuse color only)
    do_bake("DIFFUSE", img_albedo, pass_filter=True)
    img_albedo.filepath_raw = albedo_path
    img_albedo.file_format = "PNG"
    img_albedo.save()

    # 2. Normal (Tangent space)
    scene.render.bake.normal_space = "TANGENT"
    do_bake("NORMAL", img_normal)
    img_normal.filepath_raw = normal_path
    img_normal.file_format = "PNG"
    img_normal.save()

    # 3. AO
    do_bake("AO", img_ao)

    # 4. Roughness
    do_bake("ROUGHNESS", img_rough)

    # 5. Metallic (temporarily route Metallic -> Emission to bake cleanly)
    orig_links = []
    for mat, _ in bake_nodes:
        nt = mat.node_tree
        bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
        out = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
        emit = nt.nodes.new("ShaderNodeEmission")
        met_val = bsdf.inputs["Metallic"].default_value
        emit.inputs["Color"].default_value = (met_val, met_val, met_val, 1.0)
        emit.inputs["Strength"].default_value = 1.0
        for lk in list(out.inputs["Surface"].links):
            orig_links.append((nt, lk.from_socket, out.inputs["Surface"], emit))
            nt.links.remove(lk)
        nt.links.new(emit.outputs["Emission"], out.inputs["Surface"])

    do_bake("EMIT", img_metal)

    for nt, from_s, to_s, emit in orig_links:
        for lk in list(to_s.links):
            nt.links.remove(lk)
        nt.links.new(from_s, to_s)
        nt.nodes.remove(emit)

    # Pack R=AO, G=Roughness, B=Metallic into ORM PNG
    ao_px = list(img_ao.pixels)
    r_px = list(img_rough.pixels)
    m_px = list(img_metal.pixels)
    orm_px = [0.0] * len(ao_px)
    for i in range(0, len(ao_px), 4):
        orm_px[i] = ao_px[i]
        orm_px[i + 1] = r_px[i]
        orm_px[i + 2] = m_px[i]
        orm_px[i + 3] = 1.0

    img_orm = bpy.data.images.new(f"{prop_id}_orm", width=TEX_SIZE, height=TEX_SIZE, alpha=False)
    img_orm.colorspace_settings.name = "Non-Color"
    img_orm.pixels.foreach_set(orm_px)
    img_orm.filepath_raw = orm_path
    img_orm.file_format = "PNG"
    img_orm.save()

    # Build unified single baked PBR material (1 draw call, emissive=false)
    m_baked = bpy.data.materials.new(f"{prop_id}_pbr")
    m_baked.use_nodes = True
    nt = m_baked.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Emission Strength"].default_value = 0.0
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    tex_alb = nt.nodes.new("ShaderNodeTexImage")
    tex_alb.image = bpy.data.images.load(albedo_path, check_existing=True)
    tex_alb.image.colorspace_settings.name = "sRGB"

    tex_orm = nt.nodes.new("ShaderNodeTexImage")
    tex_orm.image = bpy.data.images.load(orm_path, check_existing=True)
    tex_orm.image.colorspace_settings.name = "Non-Color"
    sep_orm = nt.nodes.new("ShaderNodeSeparateColor")
    nt.links.new(tex_orm.outputs["Color"], sep_orm.inputs["Color"])

    # Multiply AO subtly into albedo for Cycles beauty parity (Three.js also reads aoMap=ORM)
    ao_mul = mix_rgba(nt, blend_type="MULTIPLY", fac=0.35)
    nt.links.new(tex_alb.outputs["Color"], ao_mul.inputs[6])
    nt.links.new(sep_orm.outputs["Red"], ao_mul.inputs[7])
    nt.links.new(ao_mul.outputs[2], bsdf.inputs["Base Color"])

    nt.links.new(sep_orm.outputs["Green"], bsdf.inputs["Roughness"])
    nt.links.new(sep_orm.outputs["Blue"], bsdf.inputs["Metallic"])

    tex_nrm = nt.nodes.new("ShaderNodeTexImage")
    tex_nrm.image = bpy.data.images.load(normal_path, check_existing=True)
    tex_nrm.image.colorspace_settings.name = "Non-Color"
    nrm_node = nt.nodes.new("ShaderNodeNormalMap")
    nrm_node.inputs["Strength"].default_value = 1.0
    nt.links.new(tex_nrm.outputs["Color"], nrm_node.inputs["Color"])
    nt.links.new(nrm_node.outputs["Normal"], bsdf.inputs["Normal"])

    # Assign unified single material to all faces (1 draw call!)
    for poly in obj.data.polygons:
        poly.material_index = 0
    obj.data.materials.clear()
    obj.data.materials.append(m_baked)

    # Export single-draw-call GLB (geometry + UV + single material reference; textures loaded externally by loader.ts)
    glb_path = os.path.join(OUT_DIR, f"{prop_id}.glb")
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.export_scene.gltf(
        filepath=glb_path,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_texcoords=True,
        export_normals=True,
        export_materials="PLACEHOLDER",
        export_cameras=False,
        export_lights=False,
    )

    # Compute exact mesh stats
    obj.data.calc_loop_triangles()
    tri_count = len(obj.data.loop_triangles)
    vert_count = len(obj.data.vertices)
    poly_count = len(obj.data.polygons)
    bbox = [Vector(c) for c in obj.bound_box]
    dims = (
        round(max(v.x for v in bbox) - min(v.x for v in bbox), 4),
        round(max(v.y for v in bbox) - min(v.y for v in bbox), 4),
        round(max(v.z for v in bbox) - min(v.z for v in bbox), 4),
    )

    return {
        "id": prop_id,
        "glb": f"{prop_id}.glb",
        "bytes": os.path.getsize(glb_path),
        "textures": {
            "albedo": f"{prop_id}_albedo.png",
            "normal": f"{prop_id}_normal.png",
            "orm": f"{prop_id}_orm.png",
            "resolution": [TEX_SIZE, TEX_SIZE],
        },
        "vertices": vert_count,
        "polygons": poly_count,
        "triangles": tri_count,
        "drawCalls": 1,
        "emissive": False,
        "dimensionsM": {"x": dims[0], "y": dims[2], "z": dims[1]},
    }, m_baked


# ============================================================================
# Warm Sand Plinth & 2720x1530 Unmarked Clay + Beauty Lineup Renders
# ============================================================================

def render_lineups(prop_objs, baked_mats):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 48
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 2720
    scene.render.resolution_y = 1530
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"

    # Arrange all 6 props cleanly in a cohesive museum showcase lineup on a warm sand plinth
    # Left to right: brush, scarab_relic, offering_bowl, canopic_jar, urn_terracotta, camp_journal_lantern
    placements = {
        "brush":                ((-0.72, -0.06, 0.00), (0.0, 0.0, math.radians(-18))),
        "scarab_relic":         ((-0.49, -0.10, 0.00), (0.0, 0.0, math.radians(18))),
        "offering_bowl":        ((-0.20, -0.05, 0.00), (0.0, 0.0, math.radians(-10))),
        "canopic_jar":          (( 0.11,  0.03, 0.00), (0.0, 0.0, math.radians(12))),
        "urn_terracotta":       (( 0.42,  0.06, 0.00), (0.0, 0.0, math.radians(-18))),
        "camp_journal_lantern": (( 0.78, -0.02, 0.00), (0.0, 0.0, math.radians(-10))),
    }
    for pid, obj in prop_objs.items():
        loc, rot = placements[pid]
        obj.location = loc
        obj.rotation_euler = rot

    # Warm rippled desert sand plinth
    m_sand = make_pbr_mat(
        "plinth_warm_sand",
        col_a=(0.30, 0.20, 0.10, 1.0),
        col_b=(0.46, 0.32, 0.17, 1.0),
        rough_range=(0.88, 0.96),
        metallic=0.0,
        noise_scale=24.0,
        wave_dir="Y",
        wave_scale=18.0,
        wave_distort=2.2,
        wave_mix=0.45,
        bump_strength=0.28,
        bump_dist=0.004,
        ao_col=(0.14, 0.09, 0.05, 1.0),
        ao_strength=0.55,
        ao_dist=0.08,
    )
    m_stone_base = make_pbr_mat(
        "plinth_sandstone_edge",
        col_a=(0.22, 0.15, 0.09, 1.0),
        col_b=(0.34, 0.24, 0.14, 1.0),
        rough_range=(0.84, 0.94),
        metallic=0.0,
        noise_scale=16.0,
        bump_strength=0.35,
        bump_dist=0.004,
    )
    bm_plinth = bmesh.new()
    # Chamfered sandstone plinth slab top at Z=0
    add_box(bm_plinth, (0.04, 0.0, -0.045), (2.24, 0.74, 0.090), mat_idx=1, bevel=0.012, bevel_segs=2, smooth=False)
    # Thin warm sand bed on top of plinth (Z=-0.002 .. +0.001)
    add_box(bm_plinth, (0.04, 0.0, -0.001), (2.16, 0.66, 0.004), mat_idx=0, bevel=0.0015, bevel_segs=1, smooth=True)
    plinth_obj = make_mesh_obj("sand_plinth", bm_plinth, [m_sand, m_stone_base])

    # Warm sandstone tomb-chamber reflection world (keeps backdrop dark while giving gold rich warm reflections!)
    world = bpy.data.worlds.new("PropsWorld")
    scene.world = world
    world.use_nodes = True
    wnt = world.node_tree
    wnt.nodes.clear()
    w_out = wnt.nodes.new("ShaderNodeOutputWorld")
    lp = wnt.nodes.new("ShaderNodeLightPath")
    bg_cam = wnt.nodes.new("ShaderNodeBackground")
    bg_cam.inputs["Color"].default_value = (0.022, 0.016, 0.012, 1.0)
    bg_cam.inputs["Strength"].default_value = 0.75
    bg_refl = wnt.nodes.new("ShaderNodeBackground")
    bg_refl.inputs["Color"].default_value = (0.38, 0.24, 0.11, 1.0)
    bg_refl.inputs["Strength"].default_value = 1.35
    mix_sh = wnt.nodes.new("ShaderNodeMixShader")
    wnt.links.new(lp.outputs["Is Camera Ray"], mix_sh.inputs["Fac"])
    wnt.links.new(bg_refl.outputs["Background"], mix_sh.inputs[1])
    wnt.links.new(bg_cam.outputs["Background"], mix_sh.inputs[2])
    wnt.links.new(mix_sh.outputs["Shader"], w_out.inputs["Surface"])

    # Camera framed cleanly on ALL 6 props with generous margin & slightly elevated 3/4 view into bowl/scarab/journal
    cam_data = bpy.data.cameras.new("LineupCam")
    cam_data.lens = 40.0
    cam_obj = bpy.data.objects.new("LineupCam", cam_data)
    bpy.context.collection.objects.link(cam_obj)
    cam_obj.location = (0.04, -2.18, 0.70)
    direction = Vector((0.04, 0.0, 0.16)) - cam_obj.location
    cam_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam_obj

    # 4-point warm torch-inspired museum showcase lighting (so gold pops like R2 1B & SR2 05)
    def add_area(name, loc, target, energy, color, size):
        ld = bpy.data.lights.new(name, type="AREA")
        ld.energy = energy
        ld.color = color
        ld.size = size
        lo = bpy.data.objects.new(name, ld)
        bpy.context.collection.objects.link(lo)
        lo.location = loc
        lo.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        return lo

    add_area("KeyWarm", (-1.05, -1.55, 1.25), (0.04, 0.0, 0.16), 145.0, (1.0, 0.85, 0.60), 1.15)
    add_area("TopGoldSoftbox", (0.04, -0.55, 1.65), (0.04, 0.0, 0.12), 85.0, (1.0, 0.88, 0.66), 1.80)
    add_area("FillCool", (1.35, -1.20, 0.90), (0.04, 0.0, 0.16), 42.0, (0.74, 0.84, 1.0), 1.25)
    add_area("RimGold", (0.04, 1.40, 1.00), (0.04, 0.0, 0.18), 95.0, (1.0, 0.78, 0.44), 1.40)

    # 1. Render BEAUTY lineup (using the actual baked 1024px PBR maps)
    beauty_path = os.path.join(WORK_DIR, "props_beauty_r2.png")
    scene.render.filepath = beauty_path
    bpy.ops.render.render(write_still=True)

    clay_path = os.path.join(WORK_DIR, "blender_clay_2720x1530.png")
    if "--beauty-only" not in sys.argv:
        # 2. Render CLAY lineup (matte warm-grey clay override on all 6 props + plinth)
        m_clay = bpy.data.materials.new("clay_override")
        m_clay.use_nodes = True
        bsdf = m_clay.node_tree.nodes.get("Principled BSDF")
        bsdf.inputs["Base Color"].default_value = (0.48, 0.45, 0.41, 1.0)
        bsdf.inputs["Roughness"].default_value = 0.78
        bsdf.inputs["Metallic"].default_value = 0.0

        for obj in list(prop_objs.values()) + [plinth_obj]:
            obj.data.materials.clear()
            obj.data.materials.append(m_clay)

        scene.render.filepath = clay_path
        bpy.ops.render.render(write_still=True)

    return clay_path, beauty_path


# ============================================================================
# Main Pipeline
# ============================================================================

def main():
    reset_scene()

    builders = [
        ("brush", build_brush),
        ("canopic_jar", build_canopic_jar),
        ("urn_terracotta", build_urn_terracotta),
        ("offering_bowl", build_offering_bowl),
        ("scarab_relic", build_scarab_relic),
        ("camp_journal_lantern", build_camp_journal_lantern),
    ]

    prop_objs = {}
    baked_mats = {}
    manifest_props = {}

    for pid, fn in builders:
        print(f"[props] Building & baking {pid}...")
        # Build isolated in scene so AO bake has no cross-prop occlusion
        obj = fn()
        for other_id, other_obj in prop_objs.items():
            other_obj.hide_render = True
            other_obj.hide_viewport = True
        meta, mat = unwrap_and_bake_prop(pid, obj)
        assert meta["triangles"] <= 4000, f"{pid} exceeded 4000 tris: {meta['triangles']}"
        assert meta["drawCalls"] == 1
        assert meta["emissive"] is False
        prop_objs[pid] = obj
        baked_mats[pid] = mat
        manifest_props[pid] = meta
        print(f"[props]   {pid}: {meta['triangles']} tris, {meta['bytes']} bytes, dims={meta['dimensionsM']}")

    # Unhide all props for the lineup renders
    for obj in prop_objs.values():
        obj.hide_render = False
        obj.hide_viewport = False

    manifest = {
        "kit": "Tomb Props & Relics Kit Round 2",
        "method": "pipeline/blender/props/build_props.py",
        "textureResolution": TEX_SIZE,
        "emissive": False,
        "props": manifest_props,
    }
    manifest_path = os.path.join(OUT_DIR, "manifest.json")
    with open(manifest_path, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)
    print(f"[props] Wrote {manifest_path}")

    print("[props] Rendering unmarked 2720x1530 Cycles beauty & clay lineups...")
    clay_path, beauty_path = render_lineups(prop_objs, baked_mats)
    print(f"[props] DONE: clay={clay_path} beauty={beauty_path}")


if __name__ == "__main__":
    main()
