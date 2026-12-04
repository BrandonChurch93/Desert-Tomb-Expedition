"""Build, Cycles-bake, and export the four sculpted Interactive Hero Doors & Puzzle Mechanisms GLBs.

Outputs:
  - public/assets/mechanisms/gilded_tomb_door.glb   (<= 4,000 tris, 1 draw call, 1024px PBR, emissive: false)
  - public/assets/mechanisms/keyroom_gears.glb      (<= 4,000 tris, 1 draw call, 1024px PBR, emissive: false, 3-bone rig)
  - public/assets/mechanisms/tomb_key.glb           (<= 2,500 tris, 1 draw call, 1024px PBR, emissive: false)
  - public/assets/mechanisms/standing_brazier.glb   (<= 3,000 tris, 1 draw call, 1024px PBR, emissive: false)
  - public/assets/mechanisms/manifest.json
  - out/work/mechanisms/mechanisms_beauty_r1.png    (unmarked 2720x1530 beauty render)

Run:
  .tools/blender-4.5.17-linux-x64/blender --background --factory-startup --python pipeline/blender/mechanisms/build_mechanisms.py
"""

from __future__ import annotations

import json
import math
import os
from pathlib import Path
from typing import Dict, List, Tuple

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

REPO_ROOT = Path(__file__).resolve().parents[3]
OUT_DIR = REPO_ROOT / "public" / "assets" / "mechanisms"
WORK_DIR = REPO_ROOT / "out" / "work" / "mechanisms"
TEX_DIR = WORK_DIR / "textures"
BEAUTY_PATH = WORK_DIR / "mechanisms_beauty_r1.png"

OUT_DIR.mkdir(parents=True, exist_ok=True)
WORK_DIR.mkdir(parents=True, exist_ok=True)
TEX_DIR.mkdir(parents=True, exist_ok=True)

BAKE_RES = 1024


def clear_scene() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 4
    scene.cycles.diffuse_bounces = 2
    scene.cycles.glossy_bounces = 2
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "None"


def set_smooth_with_sharp_edges(obj: bpy.types.Object, angle_deg: float = 38.0) -> None:
    mesh = obj.data
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bm.edges.ensure_lookup_table()
    thresh = math.radians(angle_deg)
    for f in bm.faces:
        f.smooth = True
    for e in bm.edges:
        if len(e.link_faces) == 2:
            if e.calc_face_angle(0.0) > thresh:
                e.smooth = False
            else:
                e.smooth = True
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()


def count_tris(obj: bpy.types.Object) -> int:
    mesh = obj.data
    mesh.calc_loop_triangles()
    return len(mesh.loop_triangles)


def ensure_uv_unwrap(obj: bpy.types.Object, margin: float = 0.015) -> None:
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    if not obj.data.uv_layers:
        obj.data.uv_layers.new(name="UVMap")
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(62.0), island_margin=margin, scale_to_bounds=False)
    bpy.ops.object.mode_set(mode="OBJECT")


def add_box(bm: bmesh.types.BMesh, size: Tuple[float, float, float], center: Tuple[float, float, float],
            rot: Tuple[float, float, float] = (0.0, 0.0, 0.0), bevel: float = 0.0, mat_idx: int = 0) -> None:
    mat = Matrix.Translation(center) @ Euler(rot, "XYZ").to_matrix().to_4x4() @ Matrix.Diagonal((size[0], size[1], size[2], 1.0))
    ret = bmesh.ops.create_cube(bm, size=1.0, matrix=mat)
    verts = ret["verts"]
    faces = list({f for v in verts for f in v.link_faces})
    for f in faces:
        f.material_index = mat_idx
    if bevel > 0.0:
        edges = list({e for f in faces for e in f.edges})
        bmesh.ops.bevel(bm, geom=edges, offset=bevel, segments=1, affect="EDGES", clamp_overlap=True)
        for f in bm.faces:
            if f.material_index == 0 and mat_idx != 0 and any(v in verts for v in f.verts):
                f.material_index = mat_idx


def add_cylinder(bm: bmesh.types.BMesh, radius1: float, radius2: float, depth: float, segments: int,
                 center: Tuple[float, float, float], rot: Tuple[float, float, float] = (0.0, 0.0, 0.0),
                 cap_ends: bool = True, mat_idx: int = 0) -> None:
    mat = Matrix.Translation(center) @ Euler(rot, "XYZ").to_matrix().to_4x4()
    ret = bmesh.ops.create_cone(
        bm,
        cap_ends=cap_ends,
        cap_tris=False,
        segments=segments,
        radius1=radius1,
        radius2=radius2,
        depth=depth,
        matrix=mat,
    )
    verts = ret["verts"]
    for f in {f for v in verts for f in v.link_faces}:
        f.material_index = mat_idx


def add_torus(bm: bmesh.types.BMesh, major_r: float, minor_r: float, major_seg: int, minor_seg: int,
              center: Tuple[float, float, float], rot: Tuple[float, float, float] = (0.0, 0.0, 0.0),
              mat_idx: int = 0, scale: Tuple[float, float, float] = (1.0, 1.0, 1.0)) -> None:
    mat = (
        Matrix.Translation(center)
        @ Euler(rot, "XYZ").to_matrix().to_4x4()
        @ Matrix.Diagonal((scale[0], scale[1], scale[2], 1.0))
    )
    ring_verts: List[List[bmesh.types.BMVert]] = []
    for i in range(major_seg):
        theta = (i / major_seg) * math.tau
        ct, st = math.cos(theta), math.sin(theta)
        ring: List[bmesh.types.BMVert] = []
        for j in range(minor_seg):
            phi = (j / minor_seg) * math.tau
            r = major_r + minor_r * math.cos(phi)
            x = r * ct
            y = r * st
            z = minor_r * math.sin(phi)
            ring.append(bm.verts.new(mat @ Vector((x, y, z))))
        ring_verts.append(ring)
    for i in range(major_seg):
        r0 = ring_verts[i]
        r1 = ring_verts[(i + 1) % major_seg]
        for j in range(minor_seg):
            jn = (j + 1) % minor_seg
            f = bm.faces.new((r0[j], r1[j], r1[jn], r0[jn]))
            f.material_index = mat_idx


# =============================================================================
# Procedural PBR Material Library (Cycles-baked to 1024px Albedo/Normal/ORM)
# =============================================================================

def make_procedural_material(
    name: str,
    base_col_a: Tuple[float, float, float, float],
    base_col_b: Tuple[float, float, float, float],
    crevice_col: Tuple[float, float, float, float],
    metallic: float,
    rough_min: float,
    rough_max: float,
    noise_scale: float = 18.0,
    bump_strength: float = 0.25,
    bump_scale: float = 42.0,
) -> bpy.types.Material:
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Metallic"].default_value = metallic
    if "Emission Strength" in bsdf.inputs:
        bsdf.inputs["Emission Strength"].default_value = 0.0

    texcoord = nt.nodes.new("ShaderNodeTexCoord")

    # Macro patina / grain variation
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = noise_scale
    noise.inputs["Detail"].default_value = 8.0
    noise.inputs["Roughness"].default_value = 0.62

    # Micro hammered / carved bump
    bump_noise = nt.nodes.new("ShaderNodeTexNoise")
    bump_noise.inputs["Scale"].default_value = bump_scale
    bump_noise.inputs["Detail"].default_value = 6.0
    bump_noise.inputs["Roughness"].default_value = 0.55

    # Ambient occlusion for crevice darkening / verdigris / dust
    ao = nt.nodes.new("ShaderNodeAmbientOcclusion")
    ao.samples = 8
    ao.inputs["Distance"].default_value = 0.14

    mix_base = nt.nodes.new("ShaderNodeMix")
    mix_base.data_type = "RGBA"
    mix_base.inputs["A"].default_value = base_col_a
    mix_base.inputs["B"].default_value = base_col_b

    mix_crevice = nt.nodes.new("ShaderNodeMix")
    mix_crevice.data_type = "RGBA"
    mix_crevice.inputs["A"].default_value = crevice_col

    # Roughness remap
    map_rough = nt.nodes.new("ShaderNodeMapRange")
    map_rough.inputs["From Min"].default_value = 0.25
    map_rough.inputs["From Max"].default_value = 0.78
    map_rough.inputs["To Min"].default_value = rough_min
    map_rough.inputs["To Max"].default_value = rough_max
    map_rough.clamp = True

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = bump_strength
    bump.inputs["Distance"].default_value = 0.008

    nt.links.new(texcoord.outputs["Object"], noise.inputs["Vector"])
    nt.links.new(texcoord.outputs["Object"], bump_noise.inputs["Vector"])
    nt.links.new(noise.outputs["Fac"], mix_base.inputs["Factor"])
    nt.links.new(ao.outputs["AO"], mix_crevice.inputs["Factor"])
    nt.links.new(mix_base.outputs["Result"], mix_crevice.inputs["B"])
    nt.links.new(mix_crevice.outputs["Result"], bsdf.inputs["Base Color"])
    nt.links.new(noise.outputs["Fac"], map_rough.inputs["Value"])
    nt.links.new(map_rough.outputs["Result"], bsdf.inputs["Roughness"])
    nt.links.new(bump_noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def create_material_palette() -> Dict[str, bpy.types.Material]:
    return {
        "sandstone": make_procedural_material(
            "Mat_CarvedSandstone",
            base_col_a=(0.56, 0.43, 0.27, 1.0),
            base_col_b=(0.44, 0.33, 0.20, 1.0),
            crevice_col=(0.20, 0.14, 0.08, 1.0),
            metallic=0.0,
            rough_min=0.72,
            rough_max=0.92,
            noise_scale=9.5,
            bump_strength=0.35,
            bump_scale=34.0,
        ),
        "antique_gold": make_procedural_material(
            "Mat_AntiqueGold",
            base_col_a=(0.76, 0.56, 0.20, 1.0),
            base_col_b=(0.58, 0.40, 0.13, 1.0),
            crevice_col=(0.24, 0.16, 0.06, 1.0),
            metallic=0.88,
            rough_min=0.28,
            rough_max=0.52,
            noise_scale=16.0,
            bump_strength=0.22,
            bump_scale=48.0,
        ),
        "dark_bronze": make_procedural_material(
            "Mat_DarkBronze",
            base_col_a=(0.26, 0.19, 0.12, 1.0),
            base_col_b=(0.17, 0.13, 0.08, 1.0),
            crevice_col=(0.07, 0.06, 0.04, 1.0),
            metallic=0.86,
            rough_min=0.36,
            rough_max=0.64,
            noise_scale=22.0,
            bump_strength=0.32,
            bump_scale=64.0,
        ),
        "verdigris_bronze": make_procedural_material(
            "Mat_VerdigrisBronze",
            base_col_a=(0.30, 0.25, 0.15, 1.0),
            base_col_b=(0.18, 0.34, 0.27, 1.0),
            crevice_col=(0.10, 0.24, 0.19, 1.0),
            metallic=0.76,
            rough_min=0.38,
            rough_max=0.68,
            noise_scale=18.0,
            bump_strength=0.28,
            bump_scale=52.0,
        ),
        "forged_iron": make_procedural_material(
            "Mat_ForgedIron",
            base_col_a=(0.16, 0.15, 0.14, 1.0),
            base_col_b=(0.11, 0.09, 0.08, 1.0),
            crevice_col=(0.05, 0.04, 0.04, 1.0),
            metallic=0.84,
            rough_min=0.48,
            rough_max=0.76,
            noise_scale=26.0,
            bump_strength=0.34,
            bump_scale=70.0,
        ),
        "ash_charcoal": make_procedural_material(
            "Mat_AshCharcoal",
            base_col_a=(0.09, 0.08, 0.07, 1.0),
            base_col_b=(0.16, 0.14, 0.12, 1.0),
            crevice_col=(0.03, 0.03, 0.03, 1.0),
            metallic=0.0,
            rough_min=0.88,
            rough_max=0.98,
            noise_scale=32.0,
            bump_strength=0.45,
            bump_scale=80.0,
        ),
    }


# =============================================================================
# 1. Gilded Tomb Door (Single Canonical Leaf: 1.4m W x 4.9m H x 0.25m D)
#    Blender coords: X=width (-0.7..0.7), Y=thickness (-0.125..0.125), Z=height (-2.45..2.45)
#    Mirrored on X for right leaf so solar-ray relief & ring pulls meet symmetrically at X=+0.7
# =============================================================================

def build_gilded_tomb_door(palette: Dict[str, bpy.types.Material]) -> bpy.types.Object:
    bm = bmesh.new()
    # Mat indices: 0=sandstone, 1=antique_gold, 2=dark_bronze

    # Outer carved sandstone border rails & stiles (leaves recessed center coffer)
    add_box(bm, (0.18, 0.25, 4.90), (-0.61, 0.0, 0.0), bevel=0.015, mat_idx=0)  # outer hinge stile
    add_box(bm, (0.14, 0.25, 4.90), (0.63, 0.0, 0.0), bevel=0.014, mat_idx=0)   # inner meeting stile
    add_box(bm, (1.10, 0.25, 0.24), (0.02, 0.0, 2.33), bevel=0.015, mat_idx=0)  # top rail
    add_box(bm, (1.10, 0.25, 0.24), (0.02, 0.0, -2.33), bevel=0.015, mat_idx=0) # bottom rail

    # Stepped inner molding frame
    add_box(bm, (0.06, 0.21, 4.44), (-0.49, 0.0, 0.0), bevel=0.008, mat_idx=0)
    add_box(bm, (0.05, 0.21, 4.44), (0.54, 0.0, 0.0), bevel=0.008, mat_idx=0)
    add_box(bm, (1.02, 0.21, 0.08), (0.02, 0.0, 2.18), bevel=0.008, mat_idx=0)
    add_box(bm, (1.02, 0.21, 0.08), (0.02, 0.0, -2.18), bevel=0.008, mat_idx=0)

    # Recessed antique-gold inner coffer panel (both front +Y and back -Y visible)
    add_box(bm, (1.00, 0.14, 4.32), (0.02, 0.0, 0.0), bevel=0.005, mat_idx=1)

    # Upper & lower carved sandstone relief divider bands
    for z_div in (1.28, -1.62):
        add_box(bm, (1.02, 0.19, 0.10), (0.02, 0.0, z_div), bevel=0.008, mat_idx=0)

    # Sculpted solar-ray relief centered on inner seam (X=+0.68, Z=-0.18) on both faces
    sun_x = 0.66
    sun_z = -0.18
    for side in (-1.0, 1.0):
        # Half sun-disc boss
        add_cylinder(
            bm, 0.26, 0.23, 0.045, 16,
            center=(sun_x - 0.06, side * 0.085, sun_z),
            rot=(math.pi * 0.5, 0.0, 0.0),
            mat_idx=1,
        )
        add_torus(
            bm, 0.25, 0.022, 16, 6,
            center=(sun_x - 0.06, side * 0.102, sun_z),
            rot=(math.pi * 0.5, 0.0, 0.0),
            mat_idx=1,
        )
        # 9 radiating sculpted solar rays fanning left across the coffer
        ray_count = 9
        for i in range(ray_count):
            ang = math.radians(100.0 + (i / (ray_count - 1)) * 160.0)
            ray_len = 0.72 if i % 2 == 0 else 0.56
            cx = sun_x - 0.06 + math.cos(ang) * (0.24 + ray_len * 0.5)
            cz = sun_z + math.sin(ang) * (0.24 + ray_len * 0.5)
            # Clamp inside panel horizontally
            if cx < -0.44:
                continue
            add_box(
                bm,
                (ray_len, 0.032, 0.036 if i % 2 == 0 else 0.024),
                (cx, side * 0.085, cz),
                rot=(0.0, -ang, 0.0),
                bevel=0.004,
                mat_idx=1,
            )

    # 3 hammered dark-bronze horizontal strap/pivot bands + rivets + hinge knuckles
    for z_band in (1.76, 0.0, -1.76):
        add_box(bm, (1.34, 0.265, 0.11), (-0.01, 0.0, z_band), bevel=0.008, mat_idx=2)
        # Pivot knuckle barrel on outer hinge edge (-X)
        add_cylinder(
            bm, 0.055, 0.055, 0.24, 10,
            center=(-0.69, 0.0, z_band),
            rot=(0.0, 0.0, 0.0),
            mat_idx=2,
        )
        # Raised hexagonal rivets along both faces
        for side in (-1.0, 1.0):
            for rx in (-0.48, -0.14, 0.20, 0.48):
                add_cylinder(
                    bm, 0.022, 0.016, 0.022, 6,
                    center=(rx, side * 0.14, z_band),
                    rot=(math.pi * 0.5, 0.0, 0.0),
                    mat_idx=2,
                )

    # Sculpted bronze rosette & hanging ring pull on both faces at waist height (Z=-0.65)
    for side in (-1.0, 1.0):
        pull_x = 0.40
        pull_z = -0.68
        add_cylinder(
            bm, 0.085, 0.072, 0.035, 12,
            center=(pull_x, side * 0.125, pull_z),
            rot=(math.pi * 0.5, 0.0, 0.0),
            mat_idx=2,
        )
        # Ring hanger post
        add_box(bm, (0.036, 0.055, 0.036), (pull_x, side * 0.15, pull_z - 0.01), bevel=0.004, mat_idx=2)
        # Hanging forged bronze ring pull
        add_torus(
            bm, 0.095, 0.018, 16, 8,
            center=(pull_x, side * 0.175, pull_z - 0.085),
            rot=(math.pi * 0.5, 0.0, 0.0),
            mat_idx=2,
        )

    mesh = bpy.data.meshes.new("gilded_tomb_door_mesh")
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new("gilded_tomb_door", mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(palette["sandstone"])
    obj.data.materials.append(palette["antique_gold"])
    obj.data.materials.append(palette["dark_bronze"])
    set_smooth_with_sharp_edges(obj, 36.0)
    return obj


# =============================================================================
# 2. Key Room Gears + Chain + Carved Stone Counterweight
#    Single SkinnedMesh (1 draw call!) with 3 bones:
#      - gear_large        at (0, 0, 0)         [Three.js: (-2.9, -2.02, -69.18)]
#      - gear_small        at (+0.08, -0.44, -0.12) [Three.js offset: (+0.08, -0.12, +0.44)]
#      - counterweight_chain at (+0.04, -0.18, -0.88) [Three.js offset: (+0.04, -0.88, +0.18)]
# =============================================================================

def append_spoked_gear(
    bm: bmesh.types.BMesh,
    center: Tuple[float, float, float],
    outer_r: float,
    thickness: float,
    teeth: int,
    spokes: int,
    mat_idx: int,
    vert_bucket: List[bmesh.types.BMVert],
) -> None:
    """Build a sculpted spoked toothed gear lying in the YZ plane (rotates around X)."""
    prev_count = len(bm.verts)
    cx, cy, cz = center
    rim_r = outer_r * 0.84
    inner_r = outer_r * 0.68
    hub_r = outer_r * 0.24

    # Outer ring rim (torus-like rectangular profiled ring using cylinder ring segments)
    ring_seg = max(24, teeth * 2)
    outer_ring_a = []
    outer_ring_b = []
    inner_ring_a = []
    inner_ring_b = []
    hx = thickness * 0.5
    for i in range(ring_seg):
        ang = (i / ring_seg) * math.tau
        ca, sa = math.cos(ang), math.sin(ang)
        outer_ring_a.append(bm.verts.new((cx + hx, cy + rim_r * ca, cz + rim_r * sa)))
        outer_ring_b.append(bm.verts.new((cx - hx, cy + rim_r * ca, cz + rim_r * sa)))
        inner_ring_a.append(bm.verts.new((cx + hx * 0.85, cy + inner_r * ca, cz + inner_r * sa)))
        inner_ring_b.append(bm.verts.new((cx - hx * 0.85, cy + inner_r * ca, cz + inner_r * sa)))

    for i in range(ring_seg):
        j = (i + 1) % ring_seg
        for quad in (
            (outer_ring_a[i], outer_ring_a[j], inner_ring_a[j], inner_ring_a[i]),
            (inner_ring_b[i], inner_ring_b[j], outer_ring_b[j], outer_ring_b[i]),
            (outer_ring_b[i], outer_ring_b[j], outer_ring_a[j], outer_ring_a[i]),
            (inner_ring_a[i], inner_ring_a[j], inner_ring_b[j], inner_ring_b[i]),
        ):
            f = bm.faces.new(quad)
            f.material_index = mat_idx

    # Bevelled trapezoidal gear teeth around perimeter
    tooth_h = outer_r - rim_r + 0.012
    tooth_w = (math.tau * rim_r / teeth) * 0.46
    for t in range(teeth):
        ang = (t / teeth) * math.tau
        ca, sa = math.cos(ang), math.sin(ang)
        tc = (cx, cy + (rim_r + tooth_h * 0.42) * ca, cz + (rim_r + tooth_h * 0.42) * sa)
        add_box(bm, (thickness * 0.92, tooth_h, tooth_w), tc, rot=(ang, 0.0, 0.0), bevel=0.004, mat_idx=mat_idx)

    # Tapered radial spokes
    spoke_len = inner_r - hub_r + 0.03
    for s in range(spokes):
        ang = (s / spokes) * math.tau
        ca, sa = math.cos(ang), math.sin(ang)
        sc = (cx, cy + (hub_r + spoke_len * 0.48) * ca, cz + (hub_r + spoke_len * 0.48) * sa)
        add_box(bm, (thickness * 0.62, spoke_len, outer_r * 0.11), sc, rot=(ang, 0.0, 0.0), bevel=0.004, mat_idx=mat_idx)

    # Central raised hub + axle pin + hex locknut
    add_cylinder(bm, hub_r, hub_r * 0.92, thickness * 1.38, 14, center, rot=(0.0, math.pi * 0.5, 0.0), mat_idx=mat_idx)
    add_cylinder(bm, hub_r * 0.48, hub_r * 0.44, thickness * 1.95, 6, center, rot=(0.0, math.pi * 0.5, 0.0), mat_idx=mat_idx)

    bm.verts.ensure_lookup_table()
    vert_bucket.extend(bm.verts[prev_count:])


def build_keyroom_gears(palette: Dict[str, bpy.types.Material]) -> Tuple[bpy.types.Object, bpy.types.Object]:
    bm = bmesh.new()
    # Mat indices: 0=verdigris_bronze, 1=forged_iron, 2=sandstone
    v_large: List[bmesh.types.BMVert] = []
    v_small: List[bmesh.types.BMVert] = []
    v_cw: List[bmesh.types.BMVert] = []

    large_c = (0.0, 0.0, 0.0)
    small_c = (0.08, -0.44, -0.12)
    cw_c = (0.04, -0.18, -0.88)

    append_spoked_gear(bm, large_c, outer_r=0.40, thickness=0.075, teeth=18, spokes=6, mat_idx=0, vert_bucket=v_large)
    append_spoked_gear(bm, small_c, outer_r=0.25, thickness=0.065, teeth=12, spokes=5, mat_idx=0, vert_bucket=v_small)

    # Counterweight block + iron binding straps + vertical forged chain links
    prev_cw = len(bm.verts)
    # Carved bevelled sandstone counterweight block
    add_box(bm, (0.22, 0.22, 0.34), cw_c, bevel=0.016, mat_idx=2)
    # Two forged iron horizontal binding bands + top eye-bolt
    add_box(bm, (0.235, 0.235, 0.036), (cw_c[0], cw_c[1], cw_c[2] + 0.09), bevel=0.004, mat_idx=1)
    add_box(bm, (0.235, 0.235, 0.036), (cw_c[0], cw_c[1], cw_c[2] - 0.09), bevel=0.004, mat_idx=1)
    add_cylinder(bm, 0.032, 0.032, 0.04, 8, (cw_c[0], cw_c[1], cw_c[2] + 0.18), mat_idx=1)
    # 9 interlocking forged-iron oval chain links ascending from counterweight into gear recess
    for i in range(9):
        lz = cw_c[2] + 0.23 + i * 0.068
        rot_z = 0.0 if i % 2 == 0 else math.pi * 0.5
        add_torus(
            bm, 0.026, 0.0085, 10, 6,
            center=(cw_c[0], cw_c[1], lz),
            rot=(math.pi * 0.5, 0.0, rot_z),
            scale=(0.75, 1.35, 1.0),
            mat_idx=1,
        )
    bm.verts.ensure_lookup_table()
    v_cw.extend(bm.verts[prev_cw:])

    large_indices = [v.index for v in v_large]
    small_indices = [v.index for v in v_small]
    cw_indices = [v.index for v in v_cw]

    mesh = bpy.data.meshes.new("keyroom_gears_mesh")
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new("keyroom_gears", mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(palette["verdigris_bronze"])
    obj.data.materials.append(palette["forged_iron"])
    obj.data.materials.append(palette["sandstone"])
    set_smooth_with_sharp_edges(obj, 38.0)

    # Create 3-bone armature so runtime can independently rotate gears & translate counterweight
    # while keeping the entire assembly a SINGLE draw call (1 SkinnedMesh, 1 material)!
    arm_data = bpy.data.armatures.new("keyroom_gears_armature")
    arm_obj = bpy.data.objects.new("keyroom_gears_rig", arm_data)
    bpy.context.collection.objects.link(arm_obj)
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="EDIT")

    def add_bone(bname: str, head: Tuple[float, float, float]) -> None:
        b = arm_data.edit_bones.new(bname)
        b.head = Vector(head)
        b.tail = Vector((head[0] + 0.12, head[1], head[2]))

    add_bone("gear_large", large_c)
    add_bone("gear_small", small_c)
    add_bone("counterweight_chain", cw_c)
    bpy.ops.object.mode_set(mode="OBJECT")

    vg_large = obj.vertex_groups.new(name="gear_large")
    vg_small = obj.vertex_groups.new(name="gear_small")
    vg_cw = obj.vertex_groups.new(name="counterweight_chain")
    vg_large.add(large_indices, 1.0, "REPLACE")
    vg_small.add(small_indices, 1.0, "REPLACE")
    vg_cw.add(cw_indices, 1.0, "REPLACE")

    obj.parent = arm_obj
    mod = obj.modifiers.new(name="Armature", type="ARMATURE")
    mod.object = arm_obj

    return obj, arm_obj


# =============================================================================
# 3. Tomb Key (0.36m long along X, resting flat in Three.js XZ / Blender XY)
# =============================================================================

def build_tomb_key(palette: Dict[str, bpy.types.Material]) -> bpy.types.Object:
    bm = bmesh.new()
    # Mat indices: 0=verdigris_bronze, 1=antique_gold

    z_mid = 0.016
    bow_x = -0.115

    # Ornate ankh-loop bow at -X
    add_torus(
        bm, 0.046, 0.012, 20, 8,
        center=(bow_x, 0.0, z_mid),
        rot=(0.0, 0.0, 0.0),
        scale=(1.15, 0.92, 0.9),
        mat_idx=0,
    )
    # Inner gold inlay ring
    add_torus(
        bm, 0.032, 0.0055, 16, 6,
        center=(bow_x, 0.0, z_mid),
        rot=(0.0, 0.0, 0.0),
        scale=(1.15, 0.92, 0.9),
        mat_idx=1,
    )
    # Ankh cross-bar between bow and shaft
    add_box(bm, (0.018, 0.086, 0.020), (-0.056, 0.0, z_mid), bevel=0.004, mat_idx=1)

    # 8 sculpted antique-gold solar rays crowning the ankh bow
    for i in range(8):
        ang = math.radians(65.0 + (i / 7.0) * 230.0)
        rx = bow_x + math.cos(ang) * 0.068
        ry = math.sin(ang) * 0.060
        add_cylinder(
            bm, 0.009, 0.002, 0.034, 5,
            center=(rx, ry, z_mid),
            rot=(0.0, math.pi * 0.5, ang),
            mat_idx=1,
        )

    # Collared fluted barrel shaft along +X
    add_cylinder(bm, 0.011, 0.0095, 0.228, 12, center=(0.058, 0.0, z_mid), rot=(0.0, math.pi * 0.5, 0.0), mat_idx=0)
    # Turned gold collar rings along shaft
    for cx in (-0.035, 0.025, 0.095, 0.168):
        add_torus(
            bm, 0.013, 0.0045, 12, 6,
            center=(cx, 0.0, z_mid),
            rot=(0.0, math.pi * 0.5, 0.0),
            mat_idx=1,
        )

    # Stepped Egyptian temple-ward key bit at +X (extending in -Y = Three.js +Z)
    add_box(bm, (0.062, 0.044, 0.014), (0.138, -0.028, z_mid), bevel=0.003, mat_idx=0)
    add_box(bm, (0.016, 0.026, 0.015), (0.118, -0.056, z_mid), bevel=0.002, mat_idx=1)
    add_box(bm, (0.014, 0.020, 0.015), (0.138, -0.052, z_mid), bevel=0.002, mat_idx=0)
    add_box(bm, (0.016, 0.028, 0.015), (0.158, -0.057, z_mid), bevel=0.002, mat_idx=1)

    mesh = bpy.data.meshes.new("tomb_key_mesh")
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new("tomb_key", mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(palette["verdigris_bronze"])
    obj.data.materials.append(palette["antique_gold"])
    set_smooth_with_sharp_edges(obj, 36.0)
    return obj


# =============================================================================
# 4. Standing Brazier (1.12m tall, feet at Z=0, rim at Z=1.12m, diam ~0.74m)
# =============================================================================

def build_standing_brazier(palette: Dict[str, bpy.types.Material]) -> bpy.types.Object:
    bm = bmesh.new()
    # Mat indices: 0=dark_bronze, 1=antique_gold, 2=ash_charcoal

    # Fluted wide temple fire bowl (lathe profile with 16 flutes around the belly)
    seg = 32
    profile = [
        (0.001, 0.80),
        (0.14, 0.81),
        (0.24, 0.87),
        (0.32, 0.98),
        (0.35, 1.07),
        (0.38, 1.11),
        (0.34, 1.12),
        (0.28, 1.02),
        (0.18, 0.93),
        (0.001, 0.91),
    ]
    rings: List[List[bmesh.types.BMVert]] = []
    for r_idx, (rad, z) in enumerate(profile):
        ring: List[bmesh.types.BMVert] = []
        for i in range(seg):
            ang = (i / seg) * math.tau
            # 16 sculpted vertical flutes along outer belly rings (indices 2..4)
            flute = 1.0 + (0.045 * math.cos(16.0 * ang) if 2 <= r_idx <= 4 else 0.0)
            rr = rad * flute
            ring.append(bm.verts.new((rr * math.cos(ang), rr * math.sin(ang), z)))
        rings.append(ring)

    for r_idx in range(len(rings) - 1):
        r0, r1 = rings[r_idx], rings[r_idx + 1]
        for i in range(seg):
            j = (i + 1) % seg
            f = bm.faces.new((r0[i], r0[j], r1[j], r1[i]))
            f.material_index = 2 if r_idx >= 7 else 0

    # Rolled decorative bronze rim band + antique-gold collar bead
    add_torus(bm, 0.365, 0.022, 24, 8, center=(0.0, 0.0, 1.105), mat_idx=0)
    add_torus(bm, 0.335, 0.011, 24, 6, center=(0.0, 0.0, 1.045), mat_idx=1)

    # Dark ash & charcoal mound inside bowl (zero emissive)
    add_cylinder(bm, 0.25, 0.16, 0.06, 14, center=(0.0, 0.0, 0.96), mat_idx=2)

    # 2 side ring handles on sculpted bosses
    for side in (-1.0, 1.0):
        add_cylinder(bm, 0.042, 0.036, 0.028, 10, center=(side * 0.34, 0.0, 1.00), rot=(0.0, math.pi * 0.5, 0.0), mat_idx=1)
        add_torus(bm, 0.062, 0.012, 14, 6, center=(side * 0.37, 0.0, 0.94), rot=(0.0, math.pi * 0.5, 0.0), mat_idx=0)

    # 3 curved tripod legs with splayed lion-paw feet at Z=0 + cross-stretcher rings
    for leg in range(3):
        ang = (leg / 3.0) * math.tau + math.radians(30.0)
        ca, sa = math.cos(ang), math.sin(ang)
        # Upper leg strut (under bowl to mid-ring)
        leg_pts = [
            (0.20, 0.85, 0.028),
            (0.24, 0.62, 0.026),
            (0.22, 0.40, 0.025),
            (0.29, 0.16, 0.028),
            (0.33, 0.03, 0.036),
        ]
        for k in range(len(leg_pts) - 1):
            r0, z0, rad0 = leg_pts[k]
            r1, z1, rad1 = leg_pts[k + 1]
            p0 = Vector((r0 * ca, r0 * sa, z0))
            p1 = Vector((r1 * ca, r1 * sa, z1))
            mid = (p0 + p1) * 0.5
            vec = p1 - p0
            length = vec.length
            quat = vec.normalized().to_track_quat("Z", "X")
            add_cylinder(
                bm, rad0, rad1, length + 0.02, 8,
                center=(mid.x, mid.y, mid.z),
                rot=quat.to_euler("XYZ"),
                mat_idx=0,
            )
        # Sculpted lion-paw foot resting flat at Z=0
        add_box(bm, (0.095, 0.082, 0.048), (0.34 * ca, 0.34 * sa, 0.024), rot=(0.0, 0.0, ang), bevel=0.014, mat_idx=1)

    # Mid & lower forged bronze stretcher rings tying the tripod legs
    add_torus(bm, 0.225, 0.018, 20, 6, center=(0.0, 0.0, 0.42), mat_idx=0)
    add_torus(bm, 0.215, 0.010, 18, 6, center=(0.0, 0.0, 0.78), mat_idx=1)

    mesh = bpy.data.meshes.new("standing_brazier_mesh")
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new("standing_brazier", mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(palette["dark_bronze"])
    obj.data.materials.append(palette["antique_gold"])
    obj.data.materials.append(palette["ash_charcoal"])
    set_smooth_with_sharp_edges(obj, 38.0)
    return obj


# =============================================================================
# Cycles 1024px PBR Baking (Albedo, Normal, ORM = R:AO, G:Roughness, B:Metallic)
# =============================================================================

def bake_single_pbr_material(obj: bpy.types.Object, asset_name: str) -> Dict[str, Path]:
    """Bake multi-material procedural shading onto 1 unified 1024px PBR material (1 draw call)."""
    ensure_uv_unwrap(obj, margin=0.018)

    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj

    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 16
    scene.cycles.bake_type = "DIFFUSE"
    scene.render.bake.margin = 6
    scene.render.bake.use_clear = True

    def make_bake_img(suffix: str, colorspace: str) -> bpy.types.Image:
        img = bpy.data.images.new(f"{asset_name}_{suffix}", width=BAKE_RES, height=BAKE_RES, alpha=False)
        img.colorspace_settings.name = colorspace
        return img

    img_albedo = make_bake_img("albedo", "sRGB")
    img_normal = make_bake_img("normal", "Non-Color")
    img_rough = make_bake_img("rough", "Non-Color")
    img_ao = make_bake_img("ao", "Non-Color")
    img_metal = make_bake_img("metal", "Non-Color")

    def attach_target(img: bpy.types.Image) -> List[Tuple[bpy.types.NodeTree, bpy.types.Node]]:
        nodes = []
        for mat in obj.data.materials:
            nt = mat.node_tree
            node = nt.nodes.new("ShaderNodeTexImage")
            node.image = img
            nt.nodes.active = node
            nodes.append((nt, node))
        return nodes

    def detach_target(nodes: List[Tuple[bpy.types.NodeTree, bpy.types.Node]]) -> None:
        for nt, node in nodes:
            nt.nodes.remove(node)

    # 1. Albedo (Diffuse Color only)
    nodes = attach_target(img_albedo)
    scene.render.bake.use_pass_direct = False
    scene.render.bake.use_pass_indirect = False
    scene.render.bake.use_pass_color = True
    bpy.ops.object.bake(type="DIFFUSE")
    detach_target(nodes)

    # 2. Normal (Tangent Space)
    nodes = attach_target(img_normal)
    bpy.ops.object.bake(type="NORMAL")
    detach_target(nodes)

    # 3. Roughness
    nodes = attach_target(img_rough)
    bpy.ops.object.bake(type="ROUGHNESS")
    detach_target(nodes)

    # 4. AO
    nodes = attach_target(img_ao)
    bpy.ops.object.bake(type="AO")
    detach_target(nodes)

    # 5. Metallic (bake via temporary Emission override of each material's Metallic value)
    saved_links = []
    for mat in obj.data.materials:
        nt = mat.node_tree
        out = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
        bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
        mval = bsdf.inputs["Metallic"].default_value
        em = nt.nodes.new("ShaderNodeEmission")
        em.inputs["Color"].default_value = (mval, mval, mval, 1.0)
        old_link = out.inputs["Surface"].links[0] if out.inputs["Surface"].links else None
        old_from = old_link.from_socket if old_link else None
        if old_link:
            nt.links.remove(old_link)
        nt.links.new(em.outputs["Emission"], out.inputs["Surface"])
        saved_links.append((nt, out, em, old_from))

    nodes = attach_target(img_metal)
    bpy.ops.object.bake(type="EMIT")
    detach_target(nodes)

    for nt, out, em, old_from in saved_links:
        nt.nodes.remove(em)
        if old_from:
            nt.links.new(old_from, out.inputs["Surface"])

    # Pack ORM (R=AO, G=Roughness, B=Metallic) using numpy-free fast slice via list/bytearray
    n_px = BAKE_RES * BAKE_RES
    ao_px = list(img_ao.pixels)
    rough_px = list(img_rough.pixels)
    metal_px = list(img_metal.pixels)
    orm_px = [1.0] * (n_px * 4)
    for i in range(n_px):
        idx = i * 4
        orm_px[idx] = ao_px[idx]
        orm_px[idx + 1] = rough_px[idx]
        orm_px[idx + 2] = metal_px[idx]
        orm_px[idx + 3] = 1.0

    img_orm = make_bake_img("orm", "Non-Color")
    img_orm.pixels.foreach_set(orm_px)
    img_orm.pack()

    albedo_path = TEX_DIR / f"{asset_name}_albedo.png"
    normal_path = TEX_DIR / f"{asset_name}_normal.png"
    orm_path = TEX_DIR / f"{asset_name}_orm.png"

    for img, p in ((img_albedo, albedo_path), (img_normal, normal_path), (img_orm, orm_path)):
        img.filepath_raw = str(p)
        img.file_format = "PNG"
        img.save()

    # Replace all material slots on obj with ONE unified baked PBR material (1 draw call!)
    baked_mat = bpy.data.materials.new(name=f"Mat_{asset_name}_Baked")
    baked_mat.use_nodes = True
    nt = baked_mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    if "Emission Strength" in bsdf.inputs:
        bsdf.inputs["Emission Strength"].default_value = 0.0

    tex_albedo = nt.nodes.new("ShaderNodeTexImage")
    tex_albedo.image = bpy.data.images.load(str(albedo_path), check_existing=True)
    tex_albedo.image.colorspace_settings.name = "sRGB"
    tex_albedo.image.pack()

    tex_normal = nt.nodes.new("ShaderNodeTexImage")
    tex_normal.image = bpy.data.images.load(str(normal_path), check_existing=True)
    tex_normal.image.colorspace_settings.name = "Non-Color"
    tex_normal.image.pack()

    tex_orm = nt.nodes.new("ShaderNodeTexImage")
    tex_orm.image = bpy.data.images.load(str(orm_path), check_existing=True)
    tex_orm.image.colorspace_settings.name = "Non-Color"
    tex_orm.image.pack()

    sep_orm = nt.nodes.new("ShaderNodeSeparateColor")
    norm_map = nt.nodes.new("ShaderNodeNormalMap")
    norm_map.inputs["Strength"].default_value = 1.0

    # glTF AO node group convention (glTF Material Output -> Occlusion)
    gltf_ao_group = bpy.data.node_groups.get("glTF Material Output")
    if gltf_ao_group is None:
        gltf_ao_group = bpy.data.node_groups.new("glTF Material Output", "ShaderNodeTree")
        gltf_ao_group.interface.new_socket(name="Occlusion", in_out="INPUT", socket_type="NodeSocketFloat")
    ao_node = nt.nodes.new("ShaderNodeGroup")
    ao_node.node_tree = gltf_ao_group

    nt.links.new(tex_albedo.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(tex_orm.outputs["Color"], sep_orm.inputs["Color"])
    nt.links.new(sep_orm.outputs["Red"], ao_node.inputs["Occlusion"])
    nt.links.new(sep_orm.outputs["Green"], bsdf.inputs["Roughness"])
    nt.links.new(sep_orm.outputs["Blue"], bsdf.inputs["Metallic"])
    nt.links.new(tex_normal.outputs["Color"], norm_map.inputs["Color"])
    nt.links.new(norm_map.outputs["Normal"], bsdf.inputs["Normal"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    # Collapse all face material indices to 0 and assign single baked material
    for poly in obj.data.polygons:
        poly.material_index = 0
    obj.data.materials.clear()
    obj.data.materials.append(baked_mat)

    return {"albedo": albedo_path, "normal": normal_path, "orm": orm_path}


def export_glb(objs: List[bpy.types.Object], out_path: Path) -> None:
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.export_scene.gltf(
        filepath=str(out_path),
        export_format="GLB",
        use_selection=True,
        export_apply=False,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
        export_image_format="AUTO",
        export_skins=True,
        export_animations=False,
    )


def render_beauty_turntable(
    door_obj: bpy.types.Object,
    gears_rig: bpy.types.Object,
    key_obj: bpy.types.Object,
    brazier_obj: bpy.types.Object,
    palette: Dict[str, bpy.types.Material],
) -> None:
    """Arrange all 4 baked hero mechanisms on a dark museum limestone plinth and render unmarked 2720x1530."""
    # Stage plinth & warm dark studio backdrop
    bm = bmesh.new()
    add_box(bm, (12.0, 8.0, 0.2), (0.0, 0.0, -0.1), mat_idx=0)
    add_box(bm, (12.0, 0.2, 7.0), (0.0, 3.6, 3.4), mat_idx=0)
    floor_mesh = bpy.data.meshes.new("beauty_stage_mesh")
    bm.to_mesh(floor_mesh)
    bm.free()
    stage = bpy.data.objects.new("beauty_stage", floor_mesh)
    bpy.context.collection.objects.link(stage)
    stage_mat = make_procedural_material(
        "Mat_StageLimestone",
        (0.11, 0.09, 0.07, 1.0),
        (0.07, 0.06, 0.05, 1.0),
        (0.03, 0.03, 0.02, 1.0),
        metallic=0.0,
        rough_min=0.78,
        rough_max=0.95,
        noise_scale=6.0,
        bump_strength=0.18,
        bump_scale=20.0,
    )
    stage.data.materials.append(stage_mat)

    # Duplicate door leaf to show the full symmetrical gilded double tomb door!
    door_obj.location = (-0.72, 1.35, 2.45)
    door_obj.scale = (1.0, 1.0, 1.0)
    door_right = door_obj.copy()
    door_right.location = (0.72, 1.35, 2.45)
    door_right.scale = (-1.0, 1.0, 1.0)
    bpy.context.collection.objects.link(door_right)

    # Standing brazier flanking left foreground
    brazier_obj.location = (-2.05, -0.15, 0.0)
    brazier_obj.rotation_euler = (0.0, 0.0, math.radians(24.0))

    # Key room gears + chain + counterweight assembly mounted on right foreground
    gears_rig.location = (2.15, 0.15, 1.18)
    gears_rig.rotation_euler = (0.0, 0.0, math.radians(-78.0))

    # Ornate tomb key on a small carved display block front-center
    bm_p = bmesh.new()
    add_box(bm_p, (0.58, 0.36, 0.36), (0.0, -1.15, 0.18), bevel=0.015, mat_idx=0)
    pm = bpy.data.meshes.new("key_plinth")
    bm_p.to_mesh(pm)
    bm_p.free()
    key_plinth = bpy.data.objects.new("key_plinth", pm)
    bpy.context.collection.objects.link(key_plinth)
    key_plinth.data.materials.append(palette["sandstone"])

    key_obj.location = (0.0, -1.15, 0.37)
    key_obj.scale = (1.35, 1.35, 1.35)
    key_obj.rotation_euler = (math.radians(16.0), 0.0, math.radians(-12.0))

    # Dramatic museum 3-point warm desert lighting
    def add_area(name: str, loc: Tuple[float, float, float], rot_deg: Tuple[float, float, float],
                 energy: float, size: float, color: Tuple[float, float, float]) -> None:
        ld = bpy.data.lights.new(name=name, type="AREA")
        ld.energy = energy
        ld.size = size
        ld.color = color
        lo = bpy.data.objects.new(name, ld)
        bpy.context.collection.objects.link(lo)
        lo.location = loc
        lo.rotation_euler = tuple(math.radians(a) for a in rot_deg)

    add_area("KeyLight", (-3.8, -4.6, 5.2), (56.0, 0.0, -38.0), 1150.0, 2.8, (1.0, 0.87, 0.68))
    add_area("FillLight", (4.5, -3.4, 3.2), (66.0, 0.0, 48.0), 420.0, 3.4, (0.72, 0.84, 1.0))
    add_area("RimLight", (0.0, 2.8, 5.8), (-48.0, 0.0, 0.0), 650.0, 3.6, (1.0, 0.78, 0.48))

    # Subtle dark ambient world
    world = bpy.data.worlds.new("BeautyWorld")
    bpy.context.scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (0.025, 0.022, 0.018, 1.0)
    bg.inputs["Strength"].default_value = 0.6

    cam_data = bpy.data.cameras.new("BeautyCam")
    cam_data.lens = 42.0
    cam_obj = bpy.data.objects.new("BeautyCam", cam_data)
    bpy.context.collection.objects.link(cam_obj)
    cam_obj.location = (0.0, -5.85, 2.25)
    direction = Vector((0.0, 0.55, 1.65)) - cam_obj.location
    cam_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()

    scene = bpy.context.scene
    scene.camera = cam_obj
    scene.render.resolution_x = 2720
    scene.render.resolution_y = 1530
    scene.render.resolution_percentage = 100
    scene.cycles.samples = 48
    scene.cycles.use_denoising = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.filepath = str(BEAUTY_PATH)
    bpy.ops.render.render(write_still=True)


def main() -> None:
    clear_scene()
    palette = create_material_palette()

    door_obj = build_gilded_tomb_door(palette)
    gears_obj, gears_rig = build_keyroom_gears(palette)
    key_obj = build_tomb_key(palette)
    brazier_obj = build_standing_brazier(palette)

    assets = [
        ("gilded_tomb_door", door_obj, [door_obj], 4000),
        ("keyroom_gears", gears_obj, [gears_rig, gears_obj], 4000),
        ("tomb_key", key_obj, [key_obj], 2500),
        ("standing_brazier", brazier_obj, [brazier_obj], 3000),
    ]

    manifest_entries = []
    for name, mesh_obj, export_list, tri_cap in assets:
        tris = count_tris(mesh_obj)
        print(f"[mechanisms] {name}: {tris} tris (cap {tri_cap})")
        if tris > tri_cap:
            raise RuntimeError(f"{name} exceeded triangle cap: {tris} > {tri_cap}")

        bake_single_pbr_material(mesh_obj, name)
        glb_path = OUT_DIR / f"{name}.glb"
        export_glb(export_list, glb_path)
        size_kb = round(glb_path.stat().st_size / 1024.0, 1)
        manifest_entries.append({
            "id": name,
            "file": f"{name}.glb",
            "triangles": tris,
            "triangleCap": tri_cap,
            "drawCalls": 1,
            "textureResolution": BAKE_RES,
            "emissive": False,
            "sizeKB": size_kb,
        })
        print(f"[mechanisms] Exported {glb_path.name} ({size_kb} KB, 1 draw call, {BAKE_RES}px PBR)")

    manifest_path = OUT_DIR / "manifest.json"
    manifest_path.write_text(json.dumps({"version": 1, "mechanisms": manifest_entries}, indent=2) + "\n", encoding="utf-8")
    print(f"[mechanisms] Wrote {manifest_path}")

    render_beauty_turntable(door_obj, gears_rig, key_obj, brazier_obj, palette)
    print(f"[mechanisms] Rendered unmarked 2720x1530 beauty still: {BEAUTY_PATH}")


if __name__ == "__main__":
    main()
