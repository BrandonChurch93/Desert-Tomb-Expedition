"""
Blender 4.5 procedural sculpt, Cycles PBR bake, glTF export, and beauty render
for Desert Tomb Expedition — Dig Camp (Area 1), Tomb Front (Area 2), and Entry Ramp (Area 3).

Outputs:
  public/assets/camp/camp_hero.glb
  public/assets/camp/tomb_front_hero.glb
  public/assets/camp/entry_ramp_hero.glb
  public/assets/camp/camp_{albedo,normal,orm}.png
  public/assets/camp/front_{albedo,normal,orm}.png
  public/assets/camp/ramp_{albedo,normal,orm}.png
  public/assets/camp/manifest.json
  out/work/camp/camp_front_beauty_2720x1530.png

Coordinate convention:
  Three.js (tx, ty, tz) -> Blender (tx, -tz, ty).
  Blender glTF exporter (export_yup=True) maps (bx, by, bz) -> (bx, bz, -by) = (tx, ty, tz).
  Three.js Ry(deg) == Blender Rz(deg); Three.js Rx(deg) == Blender Rx(deg).
"""

import json
import math
import os
import random
from pathlib import Path

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

REPO_ROOT = Path(__file__).resolve().parents[3]
OUT_ASSETS = REPO_ROOT / "public" / "assets" / "camp"
OUT_WORK = REPO_ROOT / "out" / "work" / "camp"
OUT_ASSETS.mkdir(parents=True, exist_ok=True)
OUT_WORK.mkdir(parents=True, exist_ok=True)

TEX_SIZE = 1024
DEG2RAD = math.pi / 180.0


def t2b(tx: float, ty: float, tz: float) -> Vector:
    """Convert Three.js world/local point (x, y, z) to Blender (x, -z, y)."""
    return Vector((tx, -tz, ty))


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 4
    scene.cycles.diffuse_bounces = 2
    scene.cycles.glossy_bounces = 2
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.view_settings.exposure = 0.0


def make_collection(name: str, parent=None):
    col = bpy.data.collections.new(name)
    if parent is None:
        bpy.context.scene.collection.children.link(col)
    else:
        parent.children.link(col)
    return col


def link_obj(obj, col):
    for c in list(obj.users_collection):
        c.objects.unlink(obj)
    col.objects.link(obj)


def smooth_shade(obj, auto_angle_deg: float = 42.0):
    mesh = obj.data
    for p in mesh.polygons:
        p.use_smooth = True


def finalize_bmesh(bm: bmesh.types.BMesh, name: str, col, mat=None, smooth: bool = True):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    link_obj(obj, col)
    if mat is not None:
        obj.data.materials.append(mat)
    if smooth:
        smooth_shade(obj)
    return obj


# ---------------------------------------------------------------------------
# Procedural Cycles PBR Materials (ZERO emissive on matte stone/fabric/wood)
# ---------------------------------------------------------------------------

def _new_principled_mat(name: str):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    out.location = (600, 0)
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.location = (260, 0)
    bsdf.inputs["Emission Strength"].default_value = 0.0
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    texcoord = nt.nodes.new("ShaderNodeTexCoord")
    texcoord.location = (-900, 0)
    return mat, nt, bsdf, texcoord


def build_materials():
    mats = {}

    # 1. Weathered expedition canvas (warm desert khaki/ecru with dust staining & weave bump)
    mat, nt, bsdf, tc = _new_principled_mat("mat_canvas")
    noise1 = nt.nodes.new("ShaderNodeTexNoise")
    noise1.inputs["Scale"].default_value = 6.5
    noise1.inputs["Detail"].default_value = 8.0
    noise1.inputs["Roughness"].default_value = 0.62
    nt.links.new(tc.outputs["Object"], noise1.inputs["Vector"])

    wave = nt.nodes.new("ShaderNodeTexWave")
    wave.wave_type = "BANDS"
    wave.inputs["Scale"].default_value = 48.0
    wave.inputs["Distortion"].default_value = 1.4
    nt.links.new(tc.outputs["Object"], wave.inputs["Vector"])

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.25
    ramp.color_ramp.elements[0].color = (0.34, 0.25, 0.15, 1.0)
    ramp.color_ramp.elements[1].position = 0.78
    ramp.color_ramp.elements[1].color = (0.64, 0.52, 0.36, 1.0)
    nt.links.new(noise1.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])

    bsdf.inputs["Roughness"].default_value = 0.90
    bsdf.inputs["Metallic"].default_value = 0.0
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.18
    bump.inputs["Distance"].default_value = 0.015
    nt.links.new(wave.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    mats["canvas"] = mat

    # 2. Weathered expedition pine wood (crates, table, tent poles)
    mat, nt, bsdf, tc = _new_principled_mat("mat_wood")
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Scale"].default_value = (1.8, 12.0, 2.2)
    nt.links.new(tc.outputs["Object"], mapping.inputs["Vector"])

    noise_w = nt.nodes.new("ShaderNodeTexNoise")
    noise_w.inputs["Scale"].default_value = 8.0
    noise_w.inputs["Detail"].default_value = 10.0
    noise_w.inputs["Roughness"].default_value = 0.68
    nt.links.new(mapping.outputs["Vector"], noise_w.inputs["Vector"])

    ramp_w = nt.nodes.new("ShaderNodeValToRGB")
    ramp_w.color_ramp.elements[0].position = 0.28
    ramp_w.color_ramp.elements[0].color = (0.11, 0.068, 0.038, 1.0)
    ramp_w.color_ramp.elements[1].position = 0.78
    ramp_w.color_ramp.elements[1].color = (0.32, 0.21, 0.115, 1.0)
    nt.links.new(noise_w.outputs["Fac"], ramp_w.inputs["Fac"])
    nt.links.new(ramp_w.outputs["Color"], bsdf.inputs["Base Color"])

    bsdf.inputs["Roughness"].default_value = 0.84
    bsdf.inputs["Metallic"].default_value = 0.0
    bump_w = nt.nodes.new("ShaderNodeBump")
    bump_w.inputs["Strength"].default_value = 0.30
    bump_w.inputs["Distance"].default_value = 0.015
    nt.links.new(noise_w.outputs["Fac"], bump_w.inputs["Height"])
    nt.links.new(bump_w.outputs["Normal"], bsdf.inputs["Normal"])
    mats["wood"] = mat

    # 3. Golden crate straw
    mat, nt, bsdf, tc = _new_principled_mat("mat_straw")
    noise_s = nt.nodes.new("ShaderNodeTexNoise")
    noise_s.inputs["Scale"].default_value = 28.0
    noise_s.inputs["Detail"].default_value = 10.0
    nt.links.new(tc.outputs["Object"], noise_s.inputs["Vector"])
    ramp_s = nt.nodes.new("ShaderNodeValToRGB")
    ramp_s.color_ramp.elements[0].position = 0.25
    ramp_s.color_ramp.elements[0].color = (0.38, 0.24, 0.08, 1.0)
    ramp_s.color_ramp.elements[1].position = 0.78
    ramp_s.color_ramp.elements[1].color = (0.72, 0.52, 0.19, 1.0)
    nt.links.new(noise_s.outputs["Fac"], ramp_s.inputs["Fac"])
    nt.links.new(ramp_s.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 0.88
    bump_s = nt.nodes.new("ShaderNodeBump")
    bump_s.inputs["Strength"].default_value = 0.45
    bump_s.inputs["Distance"].default_value = 0.02
    nt.links.new(noise_s.outputs["Fac"], bump_s.inputs["Height"])
    nt.links.new(bump_s.outputs["Normal"], bsdf.inputs["Normal"])
    mats["straw"] = mat

    # 4. Galvanized aged metal (jerrycans, spade blade, crate straps)
    mat, nt, bsdf, tc = _new_principled_mat("mat_metal")
    noise_m = nt.nodes.new("ShaderNodeTexNoise")
    noise_m.inputs["Scale"].default_value = 12.0
    noise_m.inputs["Detail"].default_value = 6.0
    nt.links.new(tc.outputs["Object"], noise_m.inputs["Vector"])
    ramp_m = nt.nodes.new("ShaderNodeValToRGB")
    ramp_m.color_ramp.elements[0].position = 0.3
    ramp_m.color_ramp.elements[0].color = (0.20, 0.19, 0.18, 1.0)
    ramp_m.color_ramp.elements[1].position = 0.75
    ramp_m.color_ramp.elements[1].color = (0.44, 0.42, 0.39, 1.0)
    nt.links.new(noise_m.outputs["Fac"], ramp_m.inputs["Fac"])
    nt.links.new(ramp_m.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Metallic"].default_value = 0.78
    bsdf.inputs["Roughness"].default_value = 0.42
    mats["metal"] = mat

    # 5. Aged brass / bronze (oil lantern, ramp tripod brazier)
    mat, nt, bsdf, tc = _new_principled_mat("mat_bronze")
    noise_b = nt.nodes.new("ShaderNodeTexNoise")
    noise_b.inputs["Scale"].default_value = 14.0
    noise_b.inputs["Detail"].default_value = 8.0
    nt.links.new(tc.outputs["Object"], noise_b.inputs["Vector"])
    ramp_b = nt.nodes.new("ShaderNodeValToRGB")
    ramp_b.color_ramp.elements[0].position = 0.3
    ramp_b.color_ramp.elements[0].color = (0.24, 0.15, 0.06, 1.0)
    ramp_b.color_ramp.elements[1].position = 0.78
    ramp_b.color_ramp.elements[1].color = (0.62, 0.42, 0.16, 1.0)
    nt.links.new(noise_b.outputs["Fac"], ramp_b.inputs["Fac"])
    nt.links.new(ramp_b.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Metallic"].default_value = 0.85
    bsdf.inputs["Roughness"].default_value = 0.34
    mats["bronze"] = mat

    # 6. Parchment scroll map
    mat, nt, bsdf, tc = _new_principled_mat("mat_parchment")
    noise_p = nt.nodes.new("ShaderNodeTexNoise")
    noise_p.inputs["Scale"].default_value = 10.0
    noise_p.inputs["Detail"].default_value = 6.0
    nt.links.new(tc.outputs["Object"], noise_p.inputs["Vector"])
    ramp_p = nt.nodes.new("ShaderNodeValToRGB")
    ramp_p.color_ramp.elements[0].position = 0.25
    ramp_p.color_ramp.elements[0].color = (0.48, 0.36, 0.21, 1.0)
    ramp_p.color_ramp.elements[1].position = 0.78
    ramp_p.color_ramp.elements[1].color = (0.76, 0.64, 0.44, 1.0)
    nt.links.new(noise_p.outputs["Fac"], ramp_p.inputs["Fac"])
    nt.links.new(ramp_p.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 0.86
    mats["parchment"] = mat

    # 7. Wind-rippled golden desert sand
    mat, nt, bsdf, tc = _new_principled_mat("mat_sand")
    wave_sd = nt.nodes.new("ShaderNodeTexWave")
    wave_sd.wave_type = "BANDS"
    wave_sd.bands_direction = "X"
    wave_sd.inputs["Scale"].default_value = 3.2
    wave_sd.inputs["Distortion"].default_value = 2.6
    wave_sd.inputs["Detail"].default_value = 5.0
    nt.links.new(tc.outputs["Object"], wave_sd.inputs["Vector"])

    noise_sd = nt.nodes.new("ShaderNodeTexNoise")
    noise_sd.inputs["Scale"].default_value = 4.5
    noise_sd.inputs["Detail"].default_value = 8.0
    nt.links.new(tc.outputs["Object"], noise_sd.inputs["Vector"])

    ramp_sd = nt.nodes.new("ShaderNodeValToRGB")
    ramp_sd.color_ramp.elements[0].position = 0.22
    ramp_sd.color_ramp.elements[0].color = (0.46, 0.31, 0.16, 1.0)
    ramp_sd.color_ramp.elements[1].position = 0.80
    ramp_sd.color_ramp.elements[1].color = (0.74, 0.55, 0.33, 1.0)
    nt.links.new(noise_sd.outputs["Fac"], ramp_sd.inputs["Fac"])
    nt.links.new(ramp_sd.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 0.91

    bump_sd = nt.nodes.new("ShaderNodeBump")
    bump_sd.inputs["Strength"].default_value = 0.32
    bump_sd.inputs["Distance"].default_value = 0.04
    nt.links.new(wave_sd.outputs["Fac"], bump_sd.inputs["Height"])
    nt.links.new(bump_sd.outputs["Normal"], bsdf.inputs["Normal"])
    mats["sand"] = mat

    # 8. Red-ochre stratified canyon cliff sandstone
    mat, nt, bsdf, tc = _new_principled_mat("mat_cliff")
    map_c = nt.nodes.new("ShaderNodeMapping")
    map_c.inputs["Scale"].default_value = (0.18, 0.18, 1.45)
    nt.links.new(tc.outputs["Object"], map_c.inputs["Vector"])
    noise_c = nt.nodes.new("ShaderNodeTexNoise")
    noise_c.inputs["Scale"].default_value = 3.0
    noise_c.inputs["Detail"].default_value = 10.0
    noise_c.inputs["Roughness"].default_value = 0.70
    nt.links.new(map_c.outputs["Vector"], noise_c.inputs["Vector"])
    ramp_c = nt.nodes.new("ShaderNodeValToRGB")
    ramp_c.color_ramp.elements[0].position = 0.22
    ramp_c.color_ramp.elements[0].color = (0.22, 0.085, 0.045, 1.0)
    e_mid = ramp_c.color_ramp.elements.new(0.55)
    e_mid.color = (0.44, 0.19, 0.095, 1.0)
    ramp_c.color_ramp.elements[2].position = 0.85
    ramp_c.color_ramp.elements[2].color = (0.62, 0.32, 0.16, 1.0)
    nt.links.new(noise_c.outputs["Fac"], ramp_c.inputs["Fac"])
    nt.links.new(ramp_c.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 0.89
    bump_c = nt.nodes.new("ShaderNodeBump")
    bump_c.inputs["Strength"].default_value = 0.55
    bump_c.inputs["Distance"].default_value = 0.08
    nt.links.new(noise_c.outputs["Fac"], bump_c.inputs["Height"])
    nt.links.new(bump_c.outputs["Normal"], bsdf.inputs["Normal"])
    mats["cliff"] = mat

    # 9. Sun-baked golden-pink carved tomb facade sandstone (SR2 02)
    mat, nt, bsdf, tc = _new_principled_mat("mat_tomb_stone")
    noise_ts = nt.nodes.new("ShaderNodeTexNoise")
    noise_ts.inputs["Scale"].default_value = 5.5
    noise_ts.inputs["Detail"].default_value = 10.0
    noise_ts.inputs["Roughness"].default_value = 0.65
    nt.links.new(tc.outputs["Object"], noise_ts.inputs["Vector"])

    vor_ts = nt.nodes.new("ShaderNodeTexVoronoi")
    vor_ts.feature = "DISTANCE_TO_EDGE"
    vor_ts.inputs["Scale"].default_value = 3.8
    nt.links.new(tc.outputs["Object"], vor_ts.inputs["Vector"])

    ramp_ts = nt.nodes.new("ShaderNodeValToRGB")
    ramp_ts.color_ramp.elements[0].position = 0.20
    ramp_ts.color_ramp.elements[0].color = (0.42, 0.24, 0.13, 1.0)
    e_ts = ramp_ts.color_ramp.elements.new(0.55)
    e_ts.color = (0.66, 0.44, 0.26, 1.0)
    ramp_ts.color_ramp.elements[2].position = 0.86
    ramp_ts.color_ramp.elements[2].color = (0.80, 0.58, 0.38, 1.0)
    nt.links.new(noise_ts.outputs["Fac"], ramp_ts.inputs["Fac"])
    nt.links.new(ramp_ts.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 0.86

    mix_b = nt.nodes.new("ShaderNodeMath")
    mix_b.operation = "MULTIPLY_ADD"
    mix_b.inputs[1].default_value = 0.65
    nt.links.new(noise_ts.outputs["Fac"], mix_b.inputs[0])
    nt.links.new(vor_ts.outputs["Distance"], mix_b.inputs[2])

    bump_ts = nt.nodes.new("ShaderNodeBump")
    bump_ts.inputs["Strength"].default_value = 0.42
    bump_ts.inputs["Distance"].default_value = 0.035
    nt.links.new(mix_b.outputs["Value"], bump_ts.inputs["Height"])
    nt.links.new(bump_ts.outputs["Normal"], bsdf.inputs["Normal"])
    mats["tomb_stone"] = mat

    # 10. Entry Ramp limestone flagstones
    mat, nt, bsdf, tc = _new_principled_mat("mat_flagstone")
    brick = nt.nodes.new("ShaderNodeTexBrick")
    brick.inputs["Scale"].default_value = 1.6
    brick.inputs["Mortar Size"].default_value = 0.025
    brick.inputs["Mortar Smooth"].default_value = 0.2
    brick.inputs["Color1"].default_value = (0.50, 0.38, 0.25, 1.0)
    brick.inputs["Color2"].default_value = (0.38, 0.28, 0.18, 1.0)
    brick.inputs["Mortar"].default_value = (0.18, 0.12, 0.07, 1.0)
    nt.links.new(tc.outputs["Object"], brick.inputs["Vector"])
    nt.links.new(brick.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 0.85
    bump_f = nt.nodes.new("ShaderNodeBump")
    bump_f.inputs["Strength"].default_value = 0.38
    bump_f.inputs["Distance"].default_value = 0.025
    nt.links.new(brick.outputs["Fac"], bump_f.inputs["Height"])
    nt.links.new(bump_f.outputs["Normal"], bsdf.inputs["Normal"])
    mats["flagstone"] = mat

    # 11. Entry Ramp painted ochre plaster wall
    mat, nt, bsdf, tc = _new_principled_mat("mat_ramp_ochre")
    noise_ro = nt.nodes.new("ShaderNodeTexNoise")
    noise_ro.inputs["Scale"].default_value = 4.5
    noise_ro.inputs["Detail"].default_value = 8.0
    nt.links.new(tc.outputs["Object"], noise_ro.inputs["Vector"])
    ramp_ro = nt.nodes.new("ShaderNodeValToRGB")
    ramp_ro.color_ramp.elements[0].position = 0.25
    ramp_ro.color_ramp.elements[0].color = (0.46, 0.31, 0.14, 1.0)
    ramp_ro.color_ramp.elements[1].position = 0.78
    ramp_ro.color_ramp.elements[1].color = (0.68, 0.49, 0.22, 1.0)
    nt.links.new(noise_ro.outputs["Fac"], ramp_ro.inputs["Fac"])
    nt.links.new(ramp_ro.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 0.87
    bump_ro = nt.nodes.new("ShaderNodeBump")
    bump_ro.inputs["Strength"].default_value = 0.26
    bump_ro.inputs["Distance"].default_value = 0.02
    nt.links.new(noise_ro.outputs["Fac"], bump_ro.inputs["Height"])
    nt.links.new(bump_ro.outputs["Normal"], bsdf.inputs["Normal"])
    mats["ramp_ochre"] = mat

    # 12. Entry Ramp lapis-blue star dado band
    mat, nt, bsdf, tc = _new_principled_mat("mat_ramp_lapis")
    noise_rl = nt.nodes.new("ShaderNodeTexNoise")
    noise_rl.inputs["Scale"].default_value = 7.0
    noise_rl.inputs["Detail"].default_value = 6.0
    nt.links.new(tc.outputs["Object"], noise_rl.inputs["Vector"])
    ramp_rl = nt.nodes.new("ShaderNodeValToRGB")
    ramp_rl.color_ramp.elements[0].position = 0.25
    ramp_rl.color_ramp.elements[0].color = (0.045, 0.075, 0.18, 1.0)
    ramp_rl.color_ramp.elements[1].position = 0.78
    ramp_rl.color_ramp.elements[1].color = (0.095, 0.16, 0.34, 1.0)
    nt.links.new(noise_rl.outputs["Fac"], ramp_rl.inputs["Fac"])
    nt.links.new(ramp_rl.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 0.84
    mats["ramp_lapis"] = mat

    return mats


# ---------------------------------------------------------------------------
# Geometry Helpers
# ---------------------------------------------------------------------------

def add_box(bm: bmesh.types.BMesh, center: Vector, size: Vector, rot: Euler = None, bevel: float = 0.0):
    mat = Matrix.Translation(center)
    if rot is not None:
        mat = mat @ rot.to_matrix().to_4x4()
    mat = mat @ Matrix.Diagonal((size.x, size.y, size.z, 1.0))
    res = bmesh.ops.create_cube(bm, size=1.0, matrix=mat)
    if bevel > 0.0:
        verts = res["verts"]
        edges = list({e for v in verts for e in v.link_edges})
        bmesh.ops.bevel(bm, geom=edges, offset=bevel, segments=2, affect="EDGES", clamp_overlap=True)
    return res["verts"]


def add_cylinder(bm: bmesh.types.BMesh, center: Vector, r1: float, r2: float, depth: float, segs: int = 16, rot: Euler = None):
    mat = Matrix.Translation(center)
    if rot is not None:
        mat = mat @ rot.to_matrix().to_4x4()
    return bmesh.ops.create_cone(
        bm,
        cap_ends=True,
        cap_tris=False,
        segments=segs,
        radius1=r1,
        radius2=r2,
        depth=depth,
        matrix=mat,
    )["verts"]


def add_star_relief(bm: bmesh.types.BMesh, center: Vector, outer_r: float, inner_r: float, depth: float, rot: Euler = None):
    """5-pointed carved relief star extruded along local +Y (facing -Y/+Z in Three.js)."""
    mat = Matrix.Translation(center)
    if rot is not None:
        mat = mat @ rot.to_matrix().to_4x4()
    pts = []
    for i in range(10):
        ang = math.pi / 2.0 + i * (math.pi / 5.0)
        r = outer_r if i % 2 == 0 else inner_r
        pts.append((r * math.cos(ang), r * math.sin(ang)))
    back_verts = [bm.verts.new(mat @ Vector((x, 0.0, z))) for x, z in pts]
    front_verts = [bm.verts.new(mat @ Vector((x * 0.78, -depth, z * 0.78))) for x, z in pts]
    center_front = bm.verts.new(mat @ Vector((0.0, -depth * 1.18, 0.0)))
    for i in range(10):
        j = (i + 1) % 10
        bm.faces.new((back_verts[i], back_verts[j], front_verts[j], front_verts[i]))
        bm.faces.new((front_verts[i], front_verts[j], center_front))


# ---------------------------------------------------------------------------
# AREA 1: DIG CAMP (SR1 01 Dig Camp)
# ---------------------------------------------------------------------------

def build_camp_assets(col, mats):
    objs = []
    rng = random.Random(1922)

    # 1. Weathered Canvas Ridge Tent (centre [17.497, 0.0, 52.397], size [3.5, 2.4, 3.0], turnYDeg 10)
    tent_pos = t2b(17.497, -1.2, 52.397)  # ground base y=-1.2
    tent_rot = Euler((0.0, 0.0, 10.0 * DEG2RAD), "XYZ")
    tent_mat = Matrix.Translation(tent_pos) @ tent_rot.to_matrix().to_4x4()

    bm = bmesh.new()
    # Tent dimensions: width 3.5 (X), length 3.0 (Y in Blender, front facing -Y = +Z in Three.js), height 2.4 (Z)
    half_w, half_l, ridge_h, eave_h = 1.72, 1.48, 2.38, 0.92
    nx, ny = 14, 14

    def _tent_roof_pt(u: float, v: float, side: float) -> Vector:
        # u in [0, 1] from ridge to eave; v in [-1, 1] from back (+Y) to front (-Y)
        x = side * u * half_w
        y = v * half_l
        # Natural catenary canvas sag between ridge and eave, and subtle wind billow along length
        sag = -0.11 * math.sin(u * math.pi) * (0.75 + 0.25 * math.cos(v * math.pi * 1.5))
        wrinkle = 0.022 * math.sin(v * 9.0 + side * 1.3) * math.sin(u * math.pi)
        z = ridge_h * (1.0 - u) + eave_h * u + sag + wrinkle
        return Vector((x, y, z))

    # Build both roof slopes + vertical side walls with thickness
    for side in (-1.0, 1.0):
        grid = []
        for iy in range(ny + 1):
            v = -1.0 + 2.0 * (iy / ny)
            row = []
            # Roof strip
            for ix in range(nx + 1):
                u = ix / nx
                p = _tent_roof_pt(u, v, side)
                row.append(bm.verts.new(tent_mat @ p))
            # Side wall drop from eave to ground (with slight outward stake flare & folds)
            for iz in range(1, 5):
                t = iz / 4.0
                flare = 0.08 * t
                fold = 0.03 * math.sin(v * 11.0 + iz * 0.7) * t
                p = Vector((side * (half_w + flare + fold), v * half_l, eave_h * (1.0 - t)))
                row.append(bm.verts.new(tent_mat @ p))
            grid.append(row)
        for iy in range(ny):
            for ix in range(len(grid[0]) - 1):
                v00, v10 = grid[iy][ix], grid[iy][ix + 1]
                v11, v01 = grid[iy + 1][ix + 1], grid[iy + 1][ix]
                if side > 0:
                    bm.faces.new((v00, v01, v11, v10))
                else:
                    bm.faces.new((v00, v10, v11, v01))

    # Back wall closed gable
    back_pts = [
        Vector((0.0, half_l, ridge_h)),
        Vector((-half_w, half_l, eave_h)),
        Vector((-half_w - 0.08, half_l, 0.0)),
        Vector((half_w + 0.08, half_l, 0.0)),
        Vector((half_w, half_l, eave_h)),
    ]
    bvs = [bm.verts.new(tent_mat @ p) for p in back_pts]
    bm.faces.new(bvs)

    # Front draped open entry flaps (tied back on right side, partially draped on left, matching SR1 01)
    for side, open_amt in ((-1.0, 0.42), (1.0, 0.78)):
        flap_grid = []
        for iz in range(9):
            t = iz / 8.0
            row = []
            for ix in range(5):
                s = ix / 4.0
                # Top narrows to apex; bottom pulls outward where tied back
                tie_pull = math.sin(t * math.pi) * open_amt * 0.65
                x_outer = side * (half_w * (0.04 + 0.96 * t))
                x_inner = side * (0.06 + tie_pull + 0.18 * t)
                x = x_inner * (1.0 - s) + x_outer * s
                y = -half_l - 0.08 * math.sin(s * math.pi) * (1.0 - 0.3 * t)
                z = ridge_h * (1.0 - t)
                row.append(bm.verts.new(tent_mat @ Vector((x, y, z))))
            flap_grid.append(row)
        for iz in range(8):
            for ix in range(4):
                v00, v10 = flap_grid[iz][ix], flap_grid[iz][ix + 1]
                v11, v01 = flap_grid[iz + 1][ix + 1], flap_grid[iz + 1][ix]
                if side > 0:
                    bm.faces.new((v00, v10, v11, v01))
                else:
                    bm.faces.new((v00, v01, v11, v10))

    # Solidify canvas slightly so double-sided shadows and rim light read crisply
    bmesh.ops.solidify(bm, geom=list(bm.faces), thickness=0.022)
    tent_canvas_obj = finalize_bmesh(bm, "camp_tent_canvas_hero", col, mats["canvas"], smooth=True)
    objs.append(tent_canvas_obj)

    # Tent poles, guy-ropes, wooden pegs, and leaning spade
    bm_wood = bmesh.new()
    # Ridge pole + 2 upright poles
    add_cylinder(bm_wood, tent_mat @ Vector((0.0, 0.0, ridge_h - 0.04)), 0.042, 0.042, 3.22, 12,
                 Euler((math.pi / 2.0, 0.0, 10.0 * DEG2RAD), "XYZ"))
    for vy in (-half_l + 0.04, half_l - 0.04):
        add_cylinder(bm_wood, tent_mat @ Vector((0.0, vy, ridge_h * 0.5)), 0.042, 0.036, ridge_h + 0.08, 12)
    # 6 guy ropes + pegs
    for side in (-1.0, 1.0):
        for vy in (-1.2, 0.0, 1.2):
            p0 = tent_mat @ Vector((side * half_w, vy, eave_h))
            p1 = tent_mat @ Vector((side * (half_w + 0.95), vy, 0.04))
            dv = p1 - p0
            mid = (p0 + p1) * 0.5
            q = dv.to_track_quat("Z", "Y").to_euler()
            add_cylinder(bm_wood, mid, 0.008, 0.008, dv.length, 6, q)
            add_cylinder(bm_wood, p1 + Vector((0, 0, 0.06)), 0.022, 0.012, 0.22, 6,
                         Euler((0.0, side * 0.25, 10.0 * DEG2RAD), "XYZ"))
    # Leaning spade handle beside left tent flap (matching SR1 01)
    spade_base = tent_mat @ Vector((-0.62, -half_l - 0.24, 0.22))
    spade_top = tent_mat @ Vector((-0.78, -half_l - 0.04, 1.28))
    sp_dv = spade_top - spade_base
    add_cylinder(bm_wood, (spade_base + spade_top) * 0.5, 0.019, 0.019, sp_dv.length, 8,
                 sp_dv.to_track_quat("Z", "Y").to_euler())
    tent_poles_obj = finalize_bmesh(bm_wood, "camp_tent_poles_hero", col, mats["wood"], smooth=True)
    objs.append(tent_poles_obj)

    # Spade metal blade
    bm_spade = bmesh.new()
    add_box(bm_spade, tent_mat @ Vector((-0.60, -half_l - 0.27, 0.14)), Vector((0.22, 0.02, 0.28)),
            Euler((-0.15, 0.0, 10.0 * DEG2RAD), "XYZ"), bevel=0.006)
    objs.append(finalize_bmesh(bm_spade, "camp_spade_blade_hero", col, mats["metal"], smooth=True))

    # 2. Wooden Supply Crates (Open Foreground Tool Crate + 5 Closed Crates)
    bm_crates = bmesh.new()

    def _add_slatted_crate(cx, cy, cz, sx, sy, sz, deg_y, is_open: bool = False):
        c_mat = Matrix.Translation(t2b(cx, cy, cz)) @ Euler((0.0, 0.0, deg_y * DEG2RAD), "XYZ").to_matrix().to_4x4()
        rot_e = Euler((0.0, 0.0, deg_y * DEG2RAD), "XYZ")
        plank_t = 0.032
        # Floor plank
        add_box(bm_crates, c_mat @ Vector((0, 0, -sz * 0.5 + plank_t * 0.5)), Vector((sx, sy, plank_t)), rot_e, 0.005)
        if not is_open:
            add_box(bm_crates, c_mat @ Vector((0, 0, sz * 0.5 - plank_t * 0.5)), Vector((sx, sy, plank_t)), rot_e, 0.005)
        # Slatted horizontal side planks (3 tiers on open crate, 4 on closed)
        n_slats = 3 if is_open else 4
        slat_h = (sz - 0.04) / n_slats
        for i in range(n_slats):
            z_off = -sz * 0.5 + 0.02 + (i + 0.5) * slat_h
            h_eff = slat_h * 0.86
            for sgn in (-1.0, 1.0):
                # Front/back slats (along X)
                add_box(bm_crates, c_mat @ Vector((0, sgn * (sy * 0.5 - plank_t * 0.5), z_off)),
                        Vector((sx, plank_t, h_eff)), rot_e, 0.004)
                # Left/right slats (along Y)
                add_box(bm_crates, c_mat @ Vector((sgn * (sx * 0.5 - plank_t * 0.5), 0, z_off)),
                        Vector((plank_t, sy - plank_t * 1.8, h_eff)), rot_e, 0.004)
        # 4 corner vertical battens
        for sx_s in (-1.0, 1.0):
            for sy_s in (-1.0, 1.0):
                add_box(bm_crates, c_mat @ Vector((sx_s * (sx * 0.5 - 0.028), sy_s * (sy * 0.5 - 0.028), 0.0)),
                        Vector((0.056, 0.056, sz)), rot_e, 0.005)

    # Open foreground crate (centre [22.225, -1.05, 54.381], size [1.1, 0.3, 0.6], turnYDeg 62.2)
    _add_slatted_crate(22.225, -1.05, 54.381, 1.1, 0.6, 0.3, 62.2, is_open=True)
    # Closed crate stack right of tent (3 stacked crates)
    _add_slatted_crate(19.65, -0.975, 51.63, 0.80, 0.50, 0.45, 35.0, is_open=False)
    _add_slatted_crate(20.38, -0.975, 51.12, 0.80, 0.50, 0.45, 35.0, is_open=False)
    _add_slatted_crate(20.02, -0.525, 51.375, 0.74, 0.46, 0.44, 38.0, is_open=False)
    # Closed crate left of tent
    _add_slatted_crate(19.042, -0.975, 53.892, 0.80, 0.50, 0.45, 35.0, is_open=False)
    # Closed crate right edge
    _add_slatted_crate(24.804, -0.975, 52.38, 0.80, 0.50, 0.45, 35.0, is_open=False)

    objs.append(finalize_bmesh(bm_crates, "camp_crates_hero", col, mats["wood"], smooth=True))

    # Golden straw bed inside open foreground crate
    bm_straw = bmesh.new()
    oc_mat = Matrix.Translation(t2b(22.225, -1.11, 54.381)) @ Euler((0.0, 0.0, 62.2 * DEG2RAD), "XYZ").to_matrix().to_4x4()
    add_box(bm_straw, oc_mat @ Vector((0, 0, 0.0)), Vector((0.98, 0.50, 0.08)),
            Euler((0.0, 0.0, 62.2 * DEG2RAD), "XYZ"), 0.015)
    for _ in range(42):
        sx_r = rng.uniform(-0.44, 0.44)
        sy_r = rng.uniform(-0.20, 0.20)
        sz_r = rng.uniform(0.03, 0.075)
        ang = rng.uniform(0, math.pi)
        tilt = rng.uniform(-0.18, 0.18)
        add_box(bm_straw, oc_mat @ Vector((sx_r, sy_r, sz_r)), Vector((0.18, 0.012, 0.008)),
                Euler((tilt, 0.0, ang), "XYZ"))
    objs.append(finalize_bmesh(bm_straw, "camp_crate_straw_hero", col, mats["straw"], smooth=True))

    # 3. Galvanized Metal Water Cans (2 at [20.984, -1.025, 51.558])
    bm_cans = bmesh.new()
    can_base = Matrix.Translation(t2b(20.984, -1.2, 51.558)) @ Euler((0.0, 0.0, 35.0 * DEG2RAD), "XYZ").to_matrix().to_4x4()
    for dx, dy, h_c in ((-0.15, 0.02, 0.34), (0.15, -0.02, 0.36)):
        add_cylinder(bm_cans, can_base @ Vector((dx, dy, h_c * 0.5)), 0.105, 0.105, h_c, 16)
        add_cylinder(bm_cans, can_base @ Vector((dx, dy, h_c + 0.03)), 0.032, 0.026, 0.06, 10)
        # Top carry handle arch
        add_box(bm_cans, can_base @ Vector((dx, dy, h_c + 0.065)), Vector((0.14, 0.018, 0.018)),
                Euler((0.0, 0.0, 35.0 * DEG2RAD), "XYZ"), 0.004)
    objs.append(finalize_bmesh(bm_cans, "camp_metal_cans_hero", col, mats["metal"], smooth=True))

    # 4. Folding X-Leg Trestle Map Table + Unrolled Parchment Scroll + Brass Oil Lantern
    bm_tbl = bmesh.new()
    tbl_mat = Matrix.Translation(t2b(24.008, -1.2, 52.523)) @ Euler((0.0, 0.0, 8.2 * DEG2RAD), "XYZ").to_matrix().to_4x4()
    tbl_rot = Euler((0.0, 0.0, 8.2 * DEG2RAD), "XYZ")
    # 5 slatted wooden tabletop planks at z = 0.735
    for i in range(5):
        y_p = -0.28 + i * 0.14
        add_box(bm_tbl, tbl_mat @ Vector((0.0, y_p, 0.735)), Vector((1.50, 0.128, 0.034)), tbl_rot, 0.005)
    # Under-frame rails
    for sgn in (-1.0, 1.0):
        add_box(bm_tbl, tbl_mat @ Vector((sgn * 0.56, 0.0, 0.70)), Vector((0.05, 0.62, 0.04)), tbl_rot, 0.004)
    # Folding X-legs on left and right ends
    for sgn_x in (-1.0, 1.0):
        x_leg = sgn_x * 0.56
        for sgn_a in (-1.0, 1.0):
            leg_rot = (tbl_rot.to_matrix() @ Euler((sgn_a * 0.42, 0.0, 0.0), "XYZ").to_matrix()).to_euler()
            add_box(bm_tbl, tbl_mat @ Vector((x_leg, 0.0, 0.36)), Vector((0.044, 0.052, 0.80)), leg_rot, 0.004)
    # Lower horizontal cross-stretcher bar
    add_box(bm_tbl, tbl_mat @ Vector((0.0, 0.0, 0.18)), Vector((1.16, 0.042, 0.042)), tbl_rot, 0.004)
    objs.append(finalize_bmesh(bm_tbl, "camp_map_table_hero", col, mats["wood"], smooth=True))

    # Parchment map + rolled scroll ends
    bm_map = bmesh.new()
    add_box(bm_map, tbl_mat @ Vector((-0.08, 0.02, 0.758)), Vector((0.92, 0.50, 0.008)), tbl_rot)
    for sx_s in (-0.54, 0.38):
        add_cylinder(bm_map, tbl_mat @ Vector((sx_s, 0.02, 0.785)), 0.032, 0.032, 0.52, 14,
                     (tbl_rot.to_matrix() @ Euler((math.pi / 2.0, 0.0, 0.0), "XYZ").to_matrix()).to_euler())
    objs.append(finalize_bmesh(bm_map, "camp_parchment_map_hero", col, mats["parchment"], smooth=True))

    # Brass oil lantern body at [24.36, -0.325, 52.154] (base on table top y=-0.45)
    bm_lamp = bmesh.new()
    lamp_p = t2b(24.36, -0.45, 52.154)
    add_cylinder(bm_lamp, lamp_p + Vector((0, 0, 0.045)), 0.068, 0.056, 0.09, 16)
    add_cylinder(bm_lamp, lamp_p + Vector((0, 0, 0.11)), 0.036, 0.028, 0.04, 14)
    add_cylinder(bm_lamp, lamp_p + Vector((0, 0, 0.25)), 0.034, 0.024, 0.04, 14)
    objs.append(finalize_bmesh(bm_lamp, "camp_oil_lantern_hero", col, mats["bronze"], smooth=True))

    # 5. Sculpted Desert Dune Terrain Skirt (level y=-1.2 around camp & walker path, undulating dunes outward)
    bm_sand = bmesh.new()
    sand_mat = Matrix.Translation(t2b(20.362, -1.2, 51.08)) @ Euler((0.0, 0.0, 35.0 * DEG2RAD), "XYZ").to_matrix().to_4x4()
    nx_s, ny_s = 44, 38
    sw, sl = 62.0, 52.0
    s_grid = []
    for iy in range(ny_s + 1):
        v = -0.5 + iy / ny_s
        row = []
        for ix in range(nx_s + 1):
            u = -0.5 + ix / nx_s
            lx, ly = u * sw, v * sl
            wp = sand_mat @ Vector((lx, ly, 0.0))
            # Convert back to Three.js XZ to preserve flat walker floor near camp centre (21.5, 52.8) and gorge path
            tx, tz = wp.x, -wp.y
            d_camp = math.hypot((tx - 21.2) / 7.5, (tz - 53.0) / 6.5)
            # Distance from corridor to canyon opening [4.589, 28.553]
            dx_p = tx - 4.589
            dz_p = tz - 28.553
            t_proj = max(0.0, min(1.0, (dx_p * 17.5 + dz_p * 24.5) / (17.5**2 + 24.5**2)))
            d_path = math.hypot(tx - (4.589 + t_proj * 17.5), tz - (28.553 + t_proj * 24.5))
            flat_mask = min(1.0, max(0.0, (min(d_camp, d_path / 4.2) - 0.72) / 0.85))
            dune = (
                0.78 * math.sin(tx * 0.14 + tz * 0.09)
                + 0.42 * math.cos(tx * 0.23 - tz * 0.18)
                + 0.055 * math.sin(tx * 1.45 + tz * 0.85)
            )
            hz = flat_mask * max(-0.15, dune + 0.35)
            row.append(bm_sand.verts.new(Vector((wp.x, wp.y, -1.2 + hz))))
        s_grid.append(row)
    for iy in range(ny_s):
        for ix in range(nx_s):
            bm_sand.faces.new((s_grid[iy][ix], s_grid[iy][ix + 1], s_grid[iy + 1][ix + 1], s_grid[iy + 1][ix]))
    objs.append(finalize_bmesh(bm_sand, "camp_sand_terrain_hero", col, mats["sand"], smooth=True))

    # 6. Stratified Red-Ochre Sandstone Canyon Cliffs (matching CAMP_CLIFFS layout solids)
    bm_cliff = bmesh.new()
    cliff_specs = [
        ((-16.25, 13.8, 16.0), (30.0, 30.0, 12.0), 0.0),
        ((7.575, 13.8, 16.0), (12.65, 30.0, 12.0), 0.0),
        ((-12.051, 13.7, 34.864), (32.0, 29.8, 8.75), 35.0),
        ((16.539, 13.7, 15.546), (32.0, 29.8, 7.6), 35.0),
    ]
    for (cx, cy, cz), (sx, sy, sz), deg in cliff_specs:
        c_mat = Matrix.Translation(t2b(cx, cy, cz)) @ Euler((0.0, 0.0, deg * DEG2RAD), "XYZ").to_matrix().to_4x4()
        bm_tmp = bmesh.new()
        bmesh.ops.create_cube(bm_tmp, size=1.0)
        bmesh.ops.subdivide_edges(bm_tmp, edges=list(bm_tmp.edges), cuts=4, use_grid_fill=True)
        for v in bm_tmp.verts:
            p = Vector((v.co.x * sx, v.co.y * sz, v.co.z * sy))
            # Horizontal sedimentary strata ledges & natural cliff roughness
            strata = 0.45 * math.sin(p.z * 0.95) + 0.25 * math.cos(p.x * 0.45 + p.z * 0.35)
            p.x += strata * (1.0 if p.x >= 0 else -1.0) * 0.35
            p.y += strata * (1.0 if p.y >= 0 else -1.0) * 0.45
            v.co = c_mat @ p
        tmp_mesh = bpy.data.meshes.new("_tmp_cliff")
        bm_tmp.to_mesh(tmp_mesh)
        bm_tmp.free()
        bm_cliff.from_mesh(tmp_mesh)
        bpy.data.meshes.remove(tmp_mesh)
    objs.append(finalize_bmesh(bm_cliff, "camp_canyon_cliffs_hero", col, mats["cliff"], smooth=True))

    return objs


# ---------------------------------------------------------------------------
# AREA 2: TOMB FRONT (SR2 02 Tomb Front)
# ---------------------------------------------------------------------------

def build_tomb_front_assets(col, mats):
    objs = []
    rng = random.Random(2026)

    # 1. Carved Sun-Baked Sandstone Facade + 11-Star Relief Lintel + Recessed Jambs
    bm_fac = bmesh.new()
    # Left & right carved facade walls: [-1.4, 1.25, 0.15] & [1.4, 1.25, 0.15], size [1.6, 4.9, 0.3]
    for sx in (-1.4, 1.4):
        add_box(bm_fac, t2b(sx, 1.25, 0.15), Vector((1.62, 0.32, 4.92)), bevel=0.025)
        # Carved vertical pilaster frame ribs
        add_box(bm_fac, t2b(sx * 0.48, 1.65, 0.30), Vector((0.18, 0.12, 3.65)), bevel=0.018)
    # Upper lintel & cavetto cornice over doorway (y = 3.45, z = 0.15)
    add_box(bm_fac, t2b(0.0, 3.48, 0.22), Vector((4.45, 0.42, 0.56)), bevel=0.028)
    add_box(bm_fac, t2b(0.0, 3.84, 0.34), Vector((4.65, 0.54, 0.22)), bevel=0.03)
    # Recessed star frieze backing band
    add_box(bm_fac, t2b(0.0, 3.46, 0.36), Vector((4.25, 0.10, 0.38)), bevel=0.015)
    # 11 sculpted 3D five-pointed stars across the frieze lintel (matching SR2 02!)
    for i in range(11):
        star_x = -1.85 + i * (3.70 / 10.0)
        add_star_relief(bm_fac, t2b(star_x, 3.46, 0.41), outer_r=0.135, inner_r=0.056, depth=0.055)

    # Recessed cliff framing cheek walls & overhanging cliff brow
    add_box(bm_fac, t2b(-2.85, 6.0, 0.55), Vector((1.3, 1.1, 14.5)), bevel=0.06)
    add_box(bm_fac, t2b(2.85, 6.0, 0.55), Vector((1.3, 1.1, 14.5)), bevel=0.06)
    add_box(bm_fac, t2b(0.0, 8.6, 0.55), Vector((4.5, 1.1, 9.6)), bevel=0.06)

    objs.append(finalize_bmesh(bm_fac, "front_facade_hero", col, mats["tomb_stone"], smooth=True))

    # 2. Monumental Seated Sandstone Guardian Colossi (left [-1.4, 0.6, 1.05], right [1.4, 0.6, 1.05])
    bm_col = bmesh.new()

    def _add_seated_colossus(cx: float, buried_to_lap: bool):
        base_y = -1.15
        # Throne block
        add_box(bm_col, t2b(cx, base_y + 0.62, 0.68), Vector((1.12, 0.86, 1.24)), bevel=0.04)
        # Torso & broad shoulders
        add_cylinder(bm_col, t2b(cx, base_y + 1.80, 0.80), 0.44, 0.54, 1.12, 16)
        add_box(bm_col, t2b(cx, base_y + 2.18, 0.82), Vector((1.16, 0.52, 0.36)), bevel=0.08)
        # Stern sculpted head & nemes/helmet cap
        add_cylinder(bm_col, t2b(cx, base_y + 2.66, 0.88), 0.25, 0.23, 0.46, 16)
        # Brow ridge, nose bridge, chin
        add_box(bm_col, t2b(cx, base_y + 2.74, 1.08), Vector((0.30, 0.10, 0.08)), bevel=0.02)
        add_box(bm_col, t2b(cx, base_y + 2.64, 1.12), Vector((0.08, 0.12, 0.16)), bevel=0.02)
        add_box(bm_col, t2b(cx, base_y + 2.48, 1.06), Vector((0.20, 0.10, 0.10)), bevel=0.02)
        # Iconic 15-ray radiating sunburst crown behind the head (exact match to SR2 02!)
        n_rays = 15
        for i in range(n_rays):
            ang = -math.pi * 0.46 + (i / (n_rays - 1)) * (math.pi * 0.92)
            r_mid = 0.46
            rx = cx + math.sin(ang) * r_mid
            ry = base_y + 2.80 + math.cos(ang) * r_mid
            ray_rot = Euler((0.0, ang, 0.0), "XYZ")
            add_cylinder(bm_col, t2b(rx, ry, 0.78), 0.036, 0.011, 0.52, 8, ray_rot)
        # Seated thighs, knees, forearms & hands resting on knees
        for sgn in (-1.0, 1.0):
            # Upper arm
            add_cylinder(bm_col, t2b(cx + sgn * 0.52, base_y + 1.82, 0.84), 0.14, 0.16, 0.72, 12)
            # Forearm resting forward onto knee
            add_cylinder(bm_col, t2b(cx + sgn * 0.42, base_y + 1.40, 1.18), 0.12, 0.13, 0.68, 12,
                         Euler((math.pi / 2.0, 0.0, 0.0), "XYZ"))
            # Hand resting on knee
            add_box(bm_col, t2b(cx + sgn * 0.34, base_y + 1.38, 1.52), Vector((0.18, 0.22, 0.11)), bevel=0.03)
            # Thigh
            add_cylinder(bm_col, t2b(cx + sgn * 0.30, base_y + 1.16, 1.16), 0.22, 0.24, 0.84, 14,
                         Euler((math.pi / 2.0, 0.0, 0.0), "XYZ"))
            # Lower leg / shin (shorter on right because sand drift buries it to the lap!)
            shin_h = 0.52 if buried_to_lap else 1.08
            shin_cy = base_y + (0.86 if buried_to_lap else 0.58)
            add_cylinder(bm_col, t2b(cx + sgn * 0.28, shin_cy, 1.48), 0.19, 0.21, shin_h, 14)

    _add_seated_colossus(-1.4, buried_to_lap=False)
    _add_seated_colossus(1.4, buried_to_lap=True)
    objs.append(finalize_bmesh(bm_col, "front_colossi_hero", col, mats["tomb_stone"], smooth=True))

    # 3. Movable Stone Entry Door Slab (local pivot at [0, 1.6, 0.15] so vertical lowering works!)
    bm_door = bmesh.new()
    # Built in local space centered at (0,0,0), placed at t2b(0, 1.6, 0.15)
    add_box(bm_door, Vector((0.0, 0.0, 0.0)), Vector((1.20, 0.30, 3.20)), bevel=0.025)
    # Carved recessed panel framing
    for sx in (-0.48, 0.48):
        add_box(bm_door, Vector((sx, -0.16, 0.0)), Vector((0.14, 0.05, 3.04)), bevel=0.012)
    add_box(bm_door, Vector((0.0, -0.16, 1.46)), Vector((1.06, 0.05, 0.16)), bevel=0.012)
    # Carved 16-ray circular sun-disc socket ring at localOffset (0, -0.7, 0.17) -> Blender (0, -0.17, -0.7)
    ring_c = Vector((0.0, -0.17, -0.70))
    for i in range(16):
        ang = i * (2.0 * math.pi / 16.0)
        rx = math.cos(ang) * 0.32
        rz = math.sin(ang) * 0.32
        add_box(bm_door, ring_c + Vector((rx, -0.025, rz)), Vector((0.20, 0.045, 0.055)),
                Euler((0.0, -ang, 0.0), "XYZ"), bevel=0.008)
    # Recessed circular socket rim
    add_cylinder(bm_door, ring_c, 0.22, 0.22, 0.05, 24, Euler((math.pi / 2.0, 0.0, 0.0), "XYZ"))
    door_obj = finalize_bmesh(bm_door, "front_door_slab_hero", col, mats["tomb_stone"], smooth=True)
    door_obj.location = t2b(0.0, 1.6, 0.15)
    objs.append(door_obj)

    # 4. Sweeping Golden Sand Drifts & Canyon Floor (rising left-to-right to bury right colossus lap)
    bm_drift = bmesh.new()
    nx_d, ny_d = 32, 36
    d_grid = []
    for iy in range(ny_d + 1):
        # tz from 0.2 to 18.0
        tz = 0.2 + (iy / ny_d) * 17.8
        row = []
        for ix in range(nx_d + 1):
            tx = -3.6 + (ix / nx_d) * 7.2
            # Smooth sloped drift near the facade (tz < 7.5), rising higher on the right (+X)
            near_fac = max(0.0, 1.0 - tz / 7.6)
            right_bias = max(0.0, (tx + 0.6) / 4.2)
            base_h = -1.20 + near_fac * (0.92 + 0.72 * right_bias)
            ripple = 0.045 * math.sin(tz * 2.2 + tx * 0.7) + 0.025 * math.cos(tx * 1.6 - tz * 1.1)
            row.append(bm_drift.verts.new(t2b(tx, base_h + ripple, tz)))
        d_grid.append(row)
    for iy in range(ny_d):
        for ix in range(nx_d):
            bm_drift.faces.new((d_grid[iy][ix], d_grid[iy][ix + 1], d_grid[iy + 1][ix + 1], d_grid[iy + 1][ix]))
    objs.append(finalize_bmesh(bm_drift, "front_sand_drifts_hero", col, mats["sand"], smooth=True))

    # 5. Sculpted Loose Canyon Boulders (matching FRONT_LOOSE_ROCKS)
    bm_rocks = bmesh.new()
    rock_specs = [
        ((-2.6, -0.93, 9.0), (0.9, 0.54, 0.72)),
        ((-1.9, -1.05, 7.4), (0.5, 0.3, 0.4)),
        ((2.9, -0.84, 8.6), (1.2, 0.72, 0.96)),
        ((2.0, -1.02, 9.4), (0.6, 0.36, 0.48)),
        ((-0.9, -1.08, 10.6), (0.4, 0.24, 0.32)),
        ((-0.9, -0.9, 11.2), (1.0, 0.6, 0.8)),
        ((0.9, -1.05, 10.8), (0.5, 0.3, 0.4)),
        ((-1.0, -1.11, 11.6), (0.3, 0.18, 0.24)),
    ]
    for (rx, ry, rz), (sx, sy, sz) in rock_specs:
        res = bmesh.ops.create_icosphere(bm_rocks, subdivisions=2, radius=0.5)
        for v in res["verts"]:
            n = 1.0 + 0.18 * math.sin(v.co.x * 5.0 + rx) * math.cos(v.co.y * 5.0 + rz)
            v.co = t2b(rx, ry, rz) + Vector((v.co.x * sx * n, v.co.y * sz * n, v.co.z * sy * n))
    objs.append(finalize_bmesh(bm_rocks, "front_loose_rocks_hero", col, mats["cliff"], smooth=True))

    return objs


# ---------------------------------------------------------------------------
# AREA 3: ENTRY RAMP (SR3 03 Entry Ramp)
# ---------------------------------------------------------------------------

def build_entry_ramp_assets(col, mats):
    objs = []
    tilt_rad = -7.125 * DEG2RAD
    ramp_rot = Euler((tilt_rad, 0.0, 0.0), "XYZ")
    ramp_origin = t2b(0.0, -1.75, -14.0)
    ramp_mat = Matrix.Translation(ramp_origin) @ ramp_rot.to_matrix().to_4x4()

    # 1. Sloping Limestone Flagstone Floor (28.2 m sloped length)
    bm_fl = bmesh.new()
    add_box(bm_fl, t2b(0.0, -1.899, -13.981), Vector((4.5, 28.218, 0.30)), ramp_rot, bevel=0.015)
    objs.append(finalize_bmesh(bm_fl, "ramp_flagstone_floor_hero", col, mats["flagstone"], smooth=True))

    # 2. Sand-Drifted Side Banks along both wall bases
    bm_rs = bmesh.new()
    for sgn in (-1.0, 1.0):
        grid = []
        for iy in range(25):
            ly = -14.0 + (iy / 24.0) * 28.0
            row = []
            for ix in range(5):
                t = ix / 4.0
                lx = sgn * (2.25 - t * 0.72)
                lz = (1.0 - t) ** 1.6 * (0.24 + 0.06 * math.sin(ly * 0.75 + sgn))
                row.append(bm_rs.verts.new(ramp_mat @ Vector((lx, ly, lz))))
            grid.append(row)
        for iy in range(24):
            for ix in range(4):
                v00, v10 = grid[iy][ix], grid[iy][ix + 1]
                v11, v01 = grid[iy + 1][ix + 1], grid[iy + 1][ix]
                if sgn > 0:
                    bm_rs.faces.new((v00, v01, v11, v10))
                else:
                    bm_rs.faces.new((v00, v10, v11, v01))
    objs.append(finalize_bmesh(bm_rs, "ramp_sand_drifts_hero", col, mats["sand"], smooth=True))

    # 3. Painted Ochre Walls with Lapis-Blue Star Dado + Sculpted Relief Sun-Discs
    bm_wall = bmesh.new()
    for sgn in (-1.0, 1.0):
        add_box(bm_wall, t2b(sgn * 2.50, 0.334, -14.26), Vector((0.50, 28.218, 4.80)), ramp_rot)
        # Sculpted relief sun discs along upper ochre frieze
        for k in range(6):
            ly = -10.5 + k * 4.2
            disc_c = ramp_mat @ Vector((sgn * 2.22, ly, 2.95))
            disc_rot = (ramp_rot.to_matrix() @ Euler((0.0, math.pi / 2.0, 0.0), "XYZ").to_matrix()).to_euler()
            add_cylinder(bm_wall, disc_c, 0.34, 0.30, 0.06, 18, disc_rot)
    objs.append(finalize_bmesh(bm_wall, "ramp_walls_ochre_hero", col, mats["ramp_ochre"], smooth=True))

    bm_dado = bmesh.new()
    for sgn in (-1.0, 1.0):
        # Lower lapis-blue dado band + upper frieze border
        add_box(bm_dado, ramp_mat @ Vector((sgn * 2.23, 0.0, 0.58)), Vector((0.05, 28.1, 1.15)), ramp_rot)
        add_box(bm_dado, ramp_mat @ Vector((sgn * 2.23, 0.0, 3.68)), Vector((0.05, 28.1, 0.34)), ramp_rot)
    objs.append(finalize_bmesh(bm_dado, "ramp_walls_lapis_hero", col, mats["ramp_lapis"], smooth=True))

    # 4. Raised Trap Pressure Stone (local pivot at RAMP_TRAP_STONE centre [0.45, -0.914, -7.797])
    bm_trap = bmesh.new()
    add_box(bm_trap, Vector((0, 0, 0)), Vector((1.40, 0.90, 0.12)), Euler((0, 0, 0), "XYZ"), bevel=0.015)
    trap_obj = finalize_bmesh(bm_trap, "ramp_trap_stone_hero", col, mats["flagstone"], smooth=True)
    trap_obj.location = t2b(0.45, -0.914, -7.797)
    trap_obj.rotation_euler = ramp_rot
    objs.append(trap_obj)

    # 5. Hammered Aged Bronze Tripod Fire Brazier at [1.85, -0.136, -5.324]
    bm_br = bmesh.new()
    br_p = t2b(1.85, -0.136, -5.324)
    # Shallow hammered bronze fire bowl at top (+0.44)
    add_cylinder(bm_br, br_p + Vector((0, 0, 0.42)), 0.18, 0.27, 0.16, 20)
    # 3 splayed tripod legs + cross-ring
    for i in range(3):
        ang = i * (2.0 * math.pi / 3.0) + 0.35
        top_v = br_p + Vector((math.cos(ang) * 0.16, math.sin(ang) * 0.16, 0.36))
        bot_v = br_p + Vector((math.cos(ang) * 0.27, math.sin(ang) * 0.27, -0.52))
        dv = top_v - bot_v
        add_cylinder(bm_br, (top_v + bot_v) * 0.5, 0.022, 0.018, dv.length, 8,
                     dv.to_track_quat("Z", "Y").to_euler())
    add_cylinder(bm_br, br_p + Vector((0, 0, -0.12)), 0.22, 0.22, 0.028, 18)
    objs.append(finalize_bmesh(bm_br, "ramp_brazier_hero", col, mats["bronze"], smooth=True))

    return objs


# ---------------------------------------------------------------------------
# UV Pack, Cycles PBR Bake, GLB Export, Beauty Render
# ---------------------------------------------------------------------------

def smart_uv_pack(objs):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=66.0 * DEG2RAD, island_margin=0.015)
    bpy.ops.object.mode_set(mode="OBJECT")


def bake_pbr_atlas(objs, prefix: str):
    """Bake shared 1024px albedo, tangent-space normal, and packed ORM (R=AO, G=Roughness, B=Metallic)."""
    scene = bpy.context.scene
    scene.cycles.samples = 16
    scene.render.bake.margin = 4
    scene.render.bake.use_clear = True

    def _create_img(name: str, non_color: bool = False):
        img = bpy.data.images.new(name, width=TEX_SIZE, height=TEX_SIZE, alpha=False)
        img.colorspace_settings.name = "Non-Color" if non_color else "sRGB"
        return img

    img_albedo = _create_img(f"{prefix}_albedo_tmp", non_color=False)
    img_normal = _create_img(f"{prefix}_normal_tmp", non_color=True)
    img_rough = _create_img(f"{prefix}_rough_tmp", non_color=True)
    img_ao = _create_img(f"{prefix}_ao_tmp", non_color=True)

    # Collect unique materials on objs
    mats = list({slot.material for o in objs for slot in o.material_slots if slot.material is not None})

    def _set_bake_target(img):
        for m in mats:
            nt = m.node_tree
            node = nt.nodes.get("__bake_target")
            if node is None:
                node = nt.nodes.new("ShaderNodeTexImage")
                node.name = "__bake_target"
                node.location = (-500, -400)
            node.image = img
            for n in nt.nodes:
                n.select = False
            node.select = True
            nt.nodes.active = node

    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]

    # 1. Albedo (Diffuse Color only)
    _set_bake_target(img_albedo)
    scene.render.bake.use_pass_direct = False
    scene.render.bake.use_pass_indirect = False
    scene.render.bake.use_pass_color = True
    bpy.ops.object.bake(type="DIFFUSE")
    albedo_path = OUT_ASSETS / f"{prefix}_albedo.png"
    img_albedo.filepath_raw = str(albedo_path)
    img_albedo.file_format = "PNG"
    img_albedo.save()

    # 2. Normal
    _set_bake_target(img_normal)
    bpy.ops.object.bake(type="NORMAL")
    normal_path = OUT_ASSETS / f"{prefix}_normal.png"
    img_normal.filepath_raw = str(normal_path)
    img_normal.file_format = "PNG"
    img_normal.save()

    # 3. Roughness
    _set_bake_target(img_rough)
    bpy.ops.object.bake(type="ROUGHNESS")

    # 4. Ambient Occlusion
    _set_bake_target(img_ao)
    bpy.ops.object.bake(type="AO")

    # Pack ORM: R=AO, G=Roughness, B=0.05 (metallic subtle, overridden by metal parts)
    ao_px = list(img_ao.pixels)
    rg_px = list(img_rough.pixels)
    orm_img = _create_img(f"{prefix}_orm_tmp", non_color=True)
    orm_px = [0.0] * len(ao_px)
    for i in range(0, len(ao_px), 4):
        orm_px[i] = max(0.25, min(1.0, ao_px[i]))
        orm_px[i + 1] = max(0.18, min(0.96, rg_px[i]))
        orm_px[i + 2] = 0.04
        orm_px[i + 3] = 1.0
    orm_img.pixels = orm_px
    orm_path = OUT_ASSETS / f"{prefix}_orm.png"
    orm_img.filepath_raw = str(orm_path)
    orm_img.file_format = "PNG"
    orm_img.save()

    # Clean up temporary bake target nodes
    for m in mats:
        node = m.node_tree.nodes.get("__bake_target")
        if node is not None:
            m.node_tree.nodes.remove(node)

    print(f"[camp-bake] Baked {prefix}_{{albedo,normal,orm}}.png ({TEX_SIZE}px)")
    return albedo_path, normal_path, orm_path


def export_glb_with_baked_mat(objs, glb_name: str, prefix: str):
    """Assign clean single baked PBR material to exported duplicates so GLB has low draw calls & zero emissive."""
    baked_mat = bpy.data.materials.new(f"mat_{prefix}_baked")
    baked_mat.use_nodes = True
    nt = baked_mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Emission Strength"].default_value = 0.0
    bsdf.inputs["Metallic"].default_value = 0.04
    bsdf.inputs["Roughness"].default_value = 0.86

    # Export clean geometry (textures loaded externally by runtime loader to avoid duplicating PNGs inside GLB)
    saved_mats = []
    for o in objs:
        saved_mats.append((o, list(o.data.materials)))
        o.data.materials.clear()
        o.data.materials.append(baked_mat)

    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]

    glb_path = OUT_ASSETS / glb_name
    bpy.ops.export_scene.gltf(
        filepath=str(glb_path),
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_normals=True,
        export_texcoords=True,
        export_materials="PLACEHOLDER",
    )

    # Restore rich procedural Cycles materials for the Blender beauty render
    for o, mlist in saved_mats:
        o.data.materials.clear()
        for m in mlist:
            o.data.materials.append(m)

    tris = sum(len(o.data.polygons) * 2 for o in objs)
    # Exact triangulated count
    exact_tris = 0
    for o in objs:
        o.data.calc_loop_triangles()
        exact_tris += len(o.data.loop_triangles)
    print(f"[camp-bake] Exported {glb_name}: {glb_path.stat().st_size / 1024:.1f} KB, tris={exact_tris}, parts={len(objs)}")
    return glb_path, exact_tris


def render_beauty_still():
    """Render unmarked 2720x1530 Cycles beauty still of Dig Camp (SR1 01 camera from world/layout.json)."""
    scene = bpy.context.scene
    scene.cycles.samples = 48
    scene.render.resolution_x = 2720
    scene.render.resolution_y = 1530
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"

    # Sunset desert sky world
    world = bpy.data.worlds.new("DesertSunsetWorld")
    scene.world = world
    world.use_nodes = True
    nt = world.node_tree
    nt.nodes.clear()
    bg = nt.nodes.new("ShaderNodeBackground")
    bg.inputs["Strength"].default_value = 0.55
    sky = nt.nodes.new("ShaderNodeTexSky")
    sky.sky_type = "NISHITA"
    sky.sun_elevation = 16.0 * DEG2RAD
    sky.sun_rotation = 215.0 * DEG2RAD
    sky.air_density = 1.6
    sky.dust_density = 3.2
    out = nt.nodes.new("ShaderNodeOutputWorld")
    nt.links.new(sky.outputs["Color"], bg.inputs["Color"])
    nt.links.new(bg.outputs["Background"], out.inputs["Surface"])

    # Warm low raking sunset sun light
    sun_data = bpy.data.lights.new("CampSun", type="SUN")
    sun_data.energy = 4.2
    sun_data.color = (1.0, 0.78, 0.52)
    sun_data.angle = 1.8 * DEG2RAD
    sun_obj = bpy.data.objects.new("CampSun", sun_data)
    scene.collection.objects.link(sun_obj)
    sun_obj.rotation_euler = Euler((66.0 * DEG2RAD, 0.0, 222.0 * DEG2RAD), "XYZ")

    # Warm oil lamp point light on map table
    lamp_data = bpy.data.lights.new("OilLampFire", type="POINT")
    lamp_data.energy = 18.0
    lamp_data.color = (1.0, 0.62, 0.24)
    lamp_data.shadow_soft_size = 0.08
    lamp_obj = bpy.data.objects.new("OilLampFire", lamp_data)
    scene.collection.objects.link(lamp_obj)
    lamp_obj.location = t2b(24.36, -0.20, 52.154)

    # Camera matching world/layout.json Area 1 P01 (SR1 01 Dig Camp)
    cam_data = bpy.data.cameras.new("CampBeautyCam")
    cam_data.lens_unit = "FOV"
    # Blender FOV is horizontal when sensor_fit == AUTO/HORIZONTAL; convert vfov 50 deg at 16:9
    vfov = 50.0 * DEG2RAD
    hfov = 2.0 * math.atan(math.tan(vfov / 2.0) * (2720.0 / 1530.0))
    cam_data.angle = hfov
    cam_data.clip_start = 0.1
    cam_data.clip_end = 300.0
    cam_obj = bpy.data.objects.new("CampBeautyCam", cam_data)
    scene.collection.objects.link(cam_obj)
    cam_pos = t2b(24.5, 0.15, 56.118)
    cam_tgt = t2b(18.864, -1.329, 47.99)
    cam_obj.location = cam_pos
    cam_obj.rotation_euler = (cam_tgt - cam_pos).to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam_obj

    beauty_path = OUT_WORK / "camp_front_beauty_2720x1530.png"
    scene.render.filepath = str(beauty_path)
    bpy.ops.render.render(write_still=True)
    print(f"[camp-bake] Rendered beauty still: {beauty_path}")
    return beauty_path


def main():
    clear_scene()
    mats = build_materials()

    col_camp = make_collection("DigCamp")
    col_front = make_collection("TombFront")
    col_ramp = make_collection("EntryRamp")

    camp_objs = build_camp_assets(col_camp, mats)
    front_objs = build_tomb_front_assets(col_front, mats)
    ramp_objs = build_entry_ramp_assets(col_ramp, mats)

    # Smart UV pack each unit's meshes into its own shared atlas
    smart_uv_pack(camp_objs)
    smart_uv_pack(front_objs)
    smart_uv_pack(ramp_objs)

    # Render Blender beauty still FIRST while rich procedural Cycles materials are active
    render_beauty_still()

    # Bake Cycles PBR maps & export GLBs
    camp_tex = bake_pbr_atlas(camp_objs, "camp")
    front_tex = bake_pbr_atlas(front_objs, "front")
    ramp_tex = bake_pbr_atlas(ramp_objs, "ramp")

    camp_glb, camp_tris = export_glb_with_baked_mat(camp_objs, "camp_hero.glb", "camp")
    front_glb, front_tris = export_glb_with_baked_mat(front_objs, "tomb_front_hero.glb", "front")
    ramp_glb, ramp_tris = export_glb_with_baked_mat(ramp_objs, "entry_ramp_hero.glb", "ramp")

    tex_bytes = sum(p.stat().st_size for p in (*camp_tex, *front_tex, *ramp_tex))
    glb_bytes = sum(p.stat().st_size for p in (camp_glb, front_glb, ramp_glb))

    manifest = {
        "asset": "dig_camp_tomb_front_entry_ramp",
        "version": 1,
        "emissive": False,
        "textureResolution": TEX_SIZE,
        "textureDiskMB": round(tex_bytes / (1024 * 1024), 3),
        "glbDiskMB": round(glb_bytes / (1024 * 1024), 3),
        "totalTriangles": camp_tris + front_tris + ramp_tris,
        "totalDrawCalls": len(camp_objs) + len(front_objs) + len(ramp_objs),
        "units": {
            "camp": {
                "glb": "camp_hero.glb",
                "textures": {
                    "albedo": "camp_albedo.png",
                    "normal": "camp_normal.png",
                    "orm": "camp_orm.png",
                },
                "triangles": camp_tris,
                "drawCalls": len(camp_objs),
                "parts": [o.name for o in camp_objs],
            },
            "front": {
                "glb": "tomb_front_hero.glb",
                "textures": {
                    "albedo": "front_albedo.png",
                    "normal": "front_normal.png",
                    "orm": "front_orm.png",
                },
                "triangles": front_tris,
                "drawCalls": len(front_objs),
                "parts": [o.name for o in front_objs],
            },
            "ramp": {
                "glb": "entry_ramp_hero.glb",
                "textures": {
                    "albedo": "ramp_albedo.png",
                    "normal": "ramp_normal.png",
                    "orm": "ramp_orm.png",
                },
                "triangles": ramp_tris,
                "drawCalls": len(ramp_objs),
                "parts": [o.name for o in ramp_objs],
            },
        },
    }
    manifest_path = OUT_ASSETS / "manifest.json"
    manifest_path.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    print(f"[camp-bake] Wrote {manifest_path}: tris={manifest['totalTriangles']}, drawCalls={manifest['totalDrawCalls']}, texMB={manifest['textureDiskMB']}, glbMB={manifest['glbDiskMB']}")


if __name__ == "__main__":
    main()
