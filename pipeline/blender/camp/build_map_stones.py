"""
Blender 4.2 headless generator for Dig Camp prop `camp.stones-holding-the-map-down`.
Builds two sculpted, wind-faceted desert limestone/sandstone paperweight cobbles
resting flush on the folding trestle map table in world coordinates, bakes 512px
Cycles PBR maps (albedo, tangent normal, ORM), and exports a single GLB:
  public/assets/camp/camp_map_stones.glb
  public/assets/camp/camp_map_stones_albedo.png
  public/assets/camp/camp_map_stones_normal.png
  public/assets/camp/camp_map_stones_orm.png

Run:
  /dev/shm/blender/blender --background --python pipeline/blender/camp/build_map_stones.py
"""

import math
import os
import bpy
import bmesh
from mathutils import Vector, Matrix

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
OUT_DIR = os.path.join(REPO_ROOT, "public", "assets", "camp")
os.makedirs(OUT_DIR, exist_ok=True)

# Exact CAMP_MAP_TABLE transform from src/world/camp/spec.ts
TABLE_TX, TABLE_TY, TABLE_TZ = 24.008, -0.825, 52.523
TABLE_TH = 0.75
TABLE_YAW = math.radians(8.2)  # Three.js Y rotation


def table_local_to_three_world(lx: float, ly: float, lz: float) -> tuple[float, float, float]:
    c = math.cos(TABLE_YAW)
    s = math.sin(TABLE_YAW)
    wx = TABLE_TX + lx * c + lz * s
    wy = TABLE_TY + ly
    wz = TABLE_TZ - lx * s + lz * c
    return (wx, wy, wz)


def three_to_blender(wx: float, wy: float, wz: float) -> Vector:
    # Three.js (X, Y-up, Z-forward) -> Blender (X, -Z, Y) for glTF export_yup=True
    return Vector((wx, -wz, wy))


def smoothstep(e0: float, e1: float, x: float) -> float:
    t = max(0.0, min(1.0, (x - e0) / max(1e-6, e1 - e0)))
    return t * t * (3.0 - 2.0 * t)


def build_cobble_mesh(
    name: str,
    radius: float,
    sx: float,
    sy: float,
    sz: float,
    seed: float,
    strata_freq: float,
    subdiv: int,
) -> bpy.types.Mesh:
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=subdiv, radius=radius)

    for v in bm.verts:
        p = v.co.copy()
        n = p.normalized() if p.length > 1e-6 else Vector((0.0, 0.0, 1.0))
        # Work in Three.js-like axes: nx, ny (up), nz
        nx, ny, nz = n.x, n.z, -n.y

        # Broad cleavage planes (wind-worn desert cobble facets)
        f1 = math.sin(nx * 2.9 + seed) * math.cos(nz * 2.6 - seed * 0.7) * 0.17
        f2 = math.sin(ny * 4.1 + nx * 3.1 + seed * 1.4) * 0.095
        # Sedimentary bedding ledges
        strata = math.sin(ny * strata_freq + nx * 2.2 + seed * 2.1) * 0.032
        # Fine pitted erosion
        pit = (
            math.sin(nx * 11.3 + nz * 9.7 + seed)
            * math.cos(ny * 13.1 - nx * 7.4 + seed * 0.5)
            * 0.022
        )
        # Asymmetric bevel chip on one shoulder
        chip = -0.08 * smoothstep(0.20, 0.75, nx * 0.8 + ny * 0.45)

        disp = 1.0 + f1 + f2 + strata + pit + chip

        # Scale anisotropically in Blender axes (X=sx, Y=sz, Z=sy)
        bx = p.x * sx * disp
        by = p.y * sz * disp
        bz = p.z * sy * disp

        # Flatten underside so the paperweight sits dead-flush on the parchment
        if ny < -0.18:
            t = smoothstep(-0.85, -0.18, ny)
            bz = bz * (0.34 + 0.66 * t)
        elif ny > 0.52:
            # Slightly weathered upper table face
            bz = bz * (0.90 + 0.10 * (1.0 - smoothstep(0.52, 0.96, ny)))

        v.co = Vector((bx, by, bz))

    # Shift lowest vertex strictly to z = 0 so stone rests cleanly on parchment surface
    min_z = min(v.co.z for v in bm.verts)
    for v in bm.verts:
        v.co.z -= min_z

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    for poly in mesh.polygons:
        poly.use_smooth = True
    return mesh


def make_desert_stone_material(name: str, base_rgb: tuple[float, float, float], seed: float) -> bpy.types.Material:
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Metallic"].default_value = 0.0
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    tex_coord = nt.nodes.new("ShaderNodeTexCoord")
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Location"].default_value = (seed * 3.7, seed * 1.9, seed * 5.3)
    nt.links.new(tex_coord.outputs["Object"], mapping.inputs["Vector"])

    # Sedimentary strata wave + fine sandstone noise
    wave = nt.nodes.new("ShaderNodeTexWave")
    wave.wave_type = "BANDS"
    wave.bands_direction = "Z"
    wave.inputs["Scale"].default_value = 14.0
    wave.inputs["Distortion"].default_value = 4.5
    wave.inputs["Detail"].default_value = 5.0
    nt.links.new(mapping.outputs["Vector"], wave.inputs["Vector"])

    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 38.0
    noise.inputs["Detail"].default_value = 8.0
    noise.inputs["Roughness"].default_value = 0.68
    nt.links.new(mapping.outputs["Vector"], noise.inputs["Vector"])

    mix_fac = nt.nodes.new("ShaderNodeMath")
    mix_fac.operation = "MULTIPLY_ADD"
    mix_fac.inputs[1].default_value = 0.55
    nt.links.new(wave.outputs["Fac"], mix_fac.inputs[0])
    nt.links.new(noise.outputs["Fac"], mix_fac.inputs[2])

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.25
    ramp.color_ramp.elements[0].color = (base_rgb[0] * 0.62, base_rgb[1] * 0.58, base_rgb[2] * 0.52, 1.0)
    ramp.color_ramp.elements[1].position = 0.85
    ramp.color_ramp.elements[1].color = (min(1.0, base_rgb[0] * 1.18), min(1.0, base_rgb[1] * 1.14), min(1.0, base_rgb[2] * 1.08), 1.0)
    nt.links.new(mix_fac.outputs["Value"], ramp.inputs["Fac"])

    # Ambient occlusion darkening in crevices & underside contact
    ao = nt.nodes.new("ShaderNodeAmbientOcclusion")
    ao.samples = 16
    ao.inputs["Distance"].default_value = 0.08
    nt.links.new(ramp.outputs["Color"], ao.inputs["Color"])

    mix_ao = nt.nodes.new("ShaderNodeMix")
    mix_ao.data_type = "RGBA"
    mix_ao.blend_type = "MULTIPLY"
    mix_ao.inputs["Factor"].default_value = 0.55
    nt.links.new(ramp.outputs["Color"], mix_ao.inputs["A"])
    nt.links.new(ao.outputs["AO"], mix_ao.inputs["B"])
    nt.links.new(mix_ao.outputs["Result"], bsdf.inputs["Base Color"])

    # Roughness variation (0.76 .. 0.94 weathered sandstone/limestone)
    rough_map = nt.nodes.new("ShaderNodeMapRange")
    rough_map.inputs["From Min"].default_value = 0.0
    rough_map.inputs["From Max"].default_value = 1.0
    rough_map.inputs["To Min"].default_value = 0.76
    rough_map.inputs["To Max"].default_value = 0.94
    nt.links.new(noise.outputs["Fac"], rough_map.inputs["Value"])
    nt.links.new(rough_map.outputs["Result"], bsdf.inputs["Roughness"])

    # Micro-grain bump
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.35
    bump.inputs["Distance"].default_value = 0.004
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    return mat


def bake_image(obj: bpy.types.Object, bake_type: str, size: int, colorspace: str, out_path: str) -> bpy.types.Image:
    img = bpy.data.images.new(os.path.basename(out_path), width=size, height=size, alpha=False)
    img.colorspace_settings.name = colorspace

    # Attach active image texture node to every material slot on obj
    created_nodes = []
    for slot in obj.material_slots:
        nt = slot.material.node_tree
        node = nt.nodes.new("ShaderNodeTexImage")
        node.image = img
        nt.nodes.active = node
        created_nodes.append((nt, node))

    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj

    if bake_type == "DIFFUSE":
        bpy.context.scene.render.bake.use_pass_direct = False
        bpy.context.scene.render.bake.use_pass_indirect = False
        bpy.context.scene.render.bake.use_pass_color = True
        bpy.ops.object.bake(type="DIFFUSE", margin=8)
    elif bake_type == "NORMAL":
        bpy.ops.object.bake(type="NORMAL", normal_space="TANGENT", margin=8)
    elif bake_type == "ROUGHNESS":
        bpy.ops.object.bake(type="ROUGHNESS", margin=8)
    elif bake_type == "AO":
        bpy.ops.object.bake(type="AO", margin=8)

    img.filepath_raw = out_path
    img.file_format = "PNG"
    img.save()

    for nt, node in created_nodes:
        nt.nodes.remove(node)
    return img


def main() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 16
    scene.cycles.use_adaptive_sampling = True

    # Two cobble specs matching src/world/camp/geometry.ts mapStoneSpecs
    # Surface of parchment sits ~0.004 m above tabletop local y = +TABLE_TH * 0.5 = +0.375
    table_top_local_y = TABLE_TH * 0.5 + 0.002
    specs = [
        # Left stone: broader, flatter wind-faceted buff desert limestone cobble
        dict(
            name="camp_map_stone_left",
            r=0.059, lx=-0.38, ly=table_top_local_y, lz=-0.16,
            yaw=0.42, sx=1.18, sy=0.52, sz=0.88, seed=1.3, strata=11.0,
            rgb=(0.56, 0.49, 0.39),
        ),
        # Right stone: slightly taller blocky-rounded sun-baked desert sandstone paperweight
        dict(
            name="camp_map_stone_right",
            r=0.054, lx=-0.14, ly=table_top_local_y, lz=-0.20,
            yaw=1.28, sx=1.00, sy=0.68, sz=1.12, seed=3.7, strata=9.5,
            rgb=(0.51, 0.44, 0.35),
        ),
    ]

    objs = []
    for sp in specs:
        mesh = build_cobble_mesh(
            sp["name"], sp["r"], sp["sx"], sp["sy"], sp["sz"], sp["seed"], sp["strata"], subdiv=3
        )
        obj = bpy.data.objects.new(sp["name"], mesh)
        scene.collection.objects.link(obj)

        wx, wy, wz = table_local_to_three_world(sp["lx"], sp["ly"], sp["lz"])
        obj.location = three_to_blender(wx, wy, wz)
        # Yaw around vertical axis (Three.js +Y == Blender +Z)
        obj.rotation_euler = (0.0, 0.0, TABLE_YAW + sp["yaw"])

        mat = make_desert_stone_material(sp["name"] + "_mat", sp["rgb"], sp["seed"])
        obj.data.materials.append(mat)
        objs.append(obj)

    # Apply transforms and join both cobbles into one single low-draw-call mesh
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.ops.object.join()
    combined = bpy.context.active_object
    combined.name = "camp_map_stones_hero"
    combined.data.name = "camp_map_stones_hero_mesh"

    # Smart UV unwrap cleanly onto one shared 0..1 atlas
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66.0), island_margin=0.04)
    bpy.ops.object.mode_set(mode="OBJECT")

    # Bake 256px Cycles PBR maps (albedo, tangent normal, AO, roughness -> pack ORM)
    # Two 10cm cobbles at 256px still exceed 15 texels/cm while keeping total asset size ~0.16 MB.
    tex_size = 256
    albedo_path = os.path.join(OUT_DIR, "camp_map_stones_albedo.png")
    normal_path = os.path.join(OUT_DIR, "camp_map_stones_normal.png")
    ao_tmp = "/dev/shm/camp_map_stones_ao.png"
    rough_tmp = "/dev/shm/camp_map_stones_rough.png"
    orm_path = os.path.join(OUT_DIR, "camp_map_stones_orm.png")

    bake_image(combined, "DIFFUSE", tex_size, "sRGB", albedo_path)
    bake_image(combined, "NORMAL", tex_size, "Non-Color", normal_path)
    bake_image(combined, "AO", tex_size, "Non-Color", ao_tmp)
    bake_image(combined, "ROUGHNESS", tex_size, "Non-Color", rough_tmp)

    # Pack ORM (R=AO, G=Roughness, B=0 Metallic) using Blender image pixels
    ao_img = bpy.data.images.load(ao_tmp)
    rough_img = bpy.data.images.load(rough_tmp)
    orm_img = bpy.data.images.new("camp_map_stones_orm.png", width=tex_size, height=tex_size, alpha=False)
    orm_img.colorspace_settings.name = "Non-Color"
    ao_px = list(ao_img.pixels)
    rg_px = list(rough_img.pixels)
    orm_px = [0.0] * len(ao_px)
    for i in range(0, len(ao_px), 4):
        orm_px[i] = ao_px[i]        # R = AO
        orm_px[i + 1] = rg_px[i]    # G = Roughness
        orm_px[i + 2] = 0.0         # B = Metallic (0 for stone)
        orm_px[i + 3] = 1.0
    orm_img.pixels.foreach_set(orm_px)
    orm_img.filepath_raw = orm_path
    orm_img.file_format = "PNG"
    orm_img.save()

    # Replace material slots with a single clean Principled BSDF (textures loaded at runtime by loader.ts)
    clean_mat = bpy.data.materials.new("camp_map_stones_pbr")
    clean_mat.use_nodes = True
    combined.data.materials.clear()
    combined.data.materials.append(clean_mat)

    # Export geometry-only GLB (external baked PNGs loaded by src/world/camp/loader.ts)
    glb_path = os.path.join(OUT_DIR, "camp_map_stones.glb")
    bpy.ops.object.select_all(action="DESELECT")
    combined.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=glb_path,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_yup=True,
        export_materials="NONE",
        export_normals=True,
        export_texcoords=True,
    )

    tri_count = sum(len(p.vertices) - 2 for p in combined.data.polygons)
    print(f"EXPORTED {glb_path} ({tri_count} tris)")
    for p in (glb_path, albedo_path, normal_path, orm_path):
        print(f"  {os.path.basename(p)}: {os.path.getsize(p)} bytes")


if __name__ == "__main__":
    main()
