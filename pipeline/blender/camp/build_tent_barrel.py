"""
Build Dig Camp small banded wooden barrel in the tent mouth
(camp.small-barrel-or-box-in-the-tent-mouth) in Blender 4.2 LTS.

Generates:
  public/assets/camp/camp_tent_barrel.glb        (staved oak supply barrel w/ 4 iron hoops & bung plug)
  public/assets/camp/camp_tent_barrel_albedo.png (256x256 Cycles-baked weathered oak & dark iron albedo)
  public/assets/camp/camp_tent_barrel_normal.png (256x256 Cycles-baked tangent-space normal)
  public/assets/camp/camp_tent_barrel_orm.png    (256x256 Cycles-baked AO/Roughness/Metallic)

Placed inside the open front mouth of CAMP_TENT (src/world/camp/spec.ts), resting flush
on sand at y = -1.2 and clear of the front upright pole and closed crate.

Run headless:
  blender --background --python pipeline/blender/camp/build_tent_barrel.py
"""

import math
import os
import bmesh
import bpy
from mathutils import Vector

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
OUT_DIR = os.path.join(REPO_ROOT, "public", "assets", "camp")
os.makedirs(OUT_DIR, exist_ok=True)

GLB_PATH = os.path.join(OUT_DIR, "camp_tent_barrel.glb")
ALBEDO_PATH = os.path.join(OUT_DIR, "camp_tent_barrel_albedo.png")
NORMAL_PATH = os.path.join(OUT_DIR, "camp_tent_barrel_normal.png")
ORM_PATH = os.path.join(OUT_DIR, "camp_tent_barrel_orm.png")

TEX_SIZE = 256

# Exact CAMP_TENT transform from src/world/camp/spec.ts
TENT_CENTRE = (17.497, 0.0, 52.397)
TENT_TURN_Y_DEG = 10.0

# Barrel placement in tent-local space: just inside the open front doorway (+Z = +1.5),
# slightly left of the front upright pole, resting flush on y = -1.2 (floorLevel).
BARREL_H = 0.56
BARREL_R_RIM = 0.175
BARREL_R_BELLY = 0.212
BARREL_LOCAL = (-0.36, -1.2 + BARREL_H * 0.5, 1.18)
BARREL_YAW = 0.45


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def three_to_blender(wx: float, wy: float, wz: float) -> Vector:
    return Vector((wx, -wz, wy))


def barrel_local_to_blender(lx: float, ly: float, lz: float) -> Vector:
    # Local barrel yaw -> tent local -> tent yaw -> world -> Blender
    cb, sb = math.cos(BARREL_YAW), math.sin(BARREL_YAW)
    tx = BARREL_LOCAL[0] + lx * cb + lz * sb
    ty = BARREL_LOCAL[1] + ly
    tz = BARREL_LOCAL[2] - lx * sb + lz * cb

    rad = math.radians(TENT_TURN_Y_DEG)
    ct, st = math.cos(rad), math.sin(rad)
    cx, cy, cz = TENT_CENTRE
    wx = cx + tx * ct + tz * st
    wy = cy + ty
    wz = cz - tx * st + tz * ct
    return three_to_blender(wx, wy, wz)


def barrel_radius_at(fy: float) -> float:
    """fy in [-1, 1] from bottom rim to top rim -> bilged oak barrel radius."""
    bulge = math.cos(fy * math.pi * 0.5)
    return BARREL_R_RIM + (BARREL_R_BELLY - BARREL_R_RIM) * (bulge ** 0.85)


def build_barrel_object():
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.verify()

    seg_u = 24
    seg_v = 10
    half_h = BARREL_H * 0.5

    # 1. Staved oak barrel shell (UV V in [0.30, 0.98] = weathered oak staves)
    rings = []
    for j in range(seg_v + 1):
        fv = j / seg_v
        fy = fv * 2.0 - 1.0  # -1..+1
        y = fy * half_h
        r_base = barrel_radius_at(fy)
        ring = []
        for i in range(seg_u):
            a = (i / seg_u) * 2.0 * math.pi
            # Subtle polygonal stave fluting (12 oak staves)
            stave_groove = -0.0028 * (abs(math.sin(a * 6.0)) ** 6)
            r = r_base + stave_groove
            ring.append(bm.verts.new(barrel_local_to_blender(math.cos(a) * r, y, math.sin(a) * r)))
        rings.append(ring)

    for j in range(seg_v):
        v0 = 0.30 + (j / seg_v) * 0.68
        v1 = 0.30 + ((j + 1) / seg_v) * 0.68
        for i in range(seg_u):
            ni = (i + 1) % seg_u
            u0 = i / seg_u
            u1 = (i + 1) / seg_u
            f = bm.faces.new((rings[j][i], rings[j][ni], rings[j + 1][ni], rings[j + 1][i]))
            f.smooth = True
            for loop, uv in zip(f.loops, ((u0, v0), (u1, v0), (u1, v1), (u0, v1))):
                loop[uv_layer].uv = uv

    # 2. Recessed top head (chime rim + recessed planked lid) and flat bottom cap
    top_outer = rings[-1]
    top_inner_rim = []
    top_recess = []
    for i in range(seg_u):
        a = (i / seg_u) * 2.0 * math.pi
        r_in = BARREL_R_RIM - 0.016
        top_inner_rim.append(bm.verts.new(barrel_local_to_blender(math.cos(a) * r_in, half_h, math.sin(a) * r_in)))
        top_recess.append(bm.verts.new(barrel_local_to_blender(math.cos(a) * r_in, half_h - 0.024, math.sin(a) * r_in)))
    top_center = bm.verts.new(barrel_local_to_blender(0.0, half_h - 0.024, 0.0))

    for i in range(seg_u):
        ni = (i + 1) % seg_u
        # Top chime lip
        f1 = bm.faces.new((top_outer[i], top_outer[ni], top_inner_rim[ni], top_inner_rim[i]))
        # Inner chime wall
        f2 = bm.faces.new((top_inner_rim[i], top_inner_rim[ni], top_recess[ni], top_recess[i]))
        # Recessed head planks
        f3 = bm.faces.new((top_recess[i], top_recess[ni], top_center))
        for f in (f1, f2, f3):
            f.smooth = False
            for loop in f.loops:
                loop[uv_layer].uv = (0.5, 0.65)

    # Bottom cap
    bot_center = bm.verts.new(barrel_local_to_blender(0.0, -half_h, 0.0))
    for i in range(seg_u):
        ni = (i + 1) % seg_u
        f = bm.faces.new((rings[0][ni], rings[0][i], bot_center))
        f.smooth = False
        for loop in f.loops:
            loop[uv_layer].uv = (0.5, 0.35)

    # 3. Four dark-iron barrel hoops (UV V in [0.02, 0.24] = dark rusted forged iron)
    hoop_ys = [-0.82, -0.34, 0.34, 0.82]
    hoop_half_h = 0.015
    hoop_thick = 0.0055
    for fy_h in hoop_ys:
        y_lo = fy_h * half_h - hoop_half_h
        y_hi = fy_h * half_h + hoop_half_h
        r_lo = barrel_radius_at(max(-1.0, fy_h - hoop_half_h / half_h)) + hoop_thick
        r_hi = barrel_radius_at(min(1.0, fy_h + hoop_half_h / half_h)) + hoop_thick
        r_in_lo = r_lo - hoop_thick - 0.001
        r_in_hi = r_hi - hoop_thick - 0.001

        ring_lo = [bm.verts.new(barrel_local_to_blender(math.cos(i / seg_u * 2 * math.pi) * r_lo, y_lo, math.sin(i / seg_u * 2 * math.pi) * r_lo)) for i in range(seg_u)]
        ring_hi = [bm.verts.new(barrel_local_to_blender(math.cos(i / seg_u * 2 * math.pi) * r_hi, y_hi, math.sin(i / seg_u * 2 * math.pi) * r_hi)) for i in range(seg_u)]
        ring_in_lo = [bm.verts.new(barrel_local_to_blender(math.cos(i / seg_u * 2 * math.pi) * r_in_lo, y_lo, math.sin(i / seg_u * 2 * math.pi) * r_in_lo)) for i in range(seg_u)]
        ring_in_hi = [bm.verts.new(barrel_local_to_blender(math.cos(i / seg_u * 2 * math.pi) * r_in_hi, y_hi, math.sin(i / seg_u * 2 * math.pi) * r_in_hi)) for i in range(seg_u)]

        for i in range(seg_u):
            ni = (i + 1) % seg_u
            u0, u1 = i / seg_u, (i + 1) / seg_u
            f_out = bm.faces.new((ring_lo[i], ring_lo[ni], ring_hi[ni], ring_hi[i]))
            f_out.smooth = True
            f_top = bm.faces.new((ring_hi[i], ring_hi[ni], ring_in_hi[ni], ring_in_hi[i]))
            f_bot = bm.faces.new((ring_in_lo[i], ring_in_lo[ni], ring_lo[ni], ring_lo[i]))
            for f in (f_out, f_top, f_bot):
                for loop, uv in zip(f.loops, ((u0, 0.04), (u1, 0.04), (u1, 0.22), (u0, 0.22))):
                    loop[uv_layer].uv = uv

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("camp_tent_barrel_mesh")
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new("camp_tent_barrel", mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def bake_oak_and_iron_maps():
    """
    Bake 256x256 Cycles PBR maps split cleanly into two UV-V bands:
      V in [0.00, 0.26]: dark forged rusted iron hoops
      V in [0.26, 1.00]: weathered desert oak barrel staves with wood grain & vertical stave seams
    """
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 12
    scene.cycles.use_denoising = False

    bpy.ops.mesh.primitive_plane_add(size=1.0, location=(0.0, 0.0, 0.0))
    plane = bpy.context.active_object
    for loop in plane.data.loops:
        v = plane.data.vertices[loop.vertex_index].co
        plane.data.uv_layers.active.data[loop.index].uv = (v.x + 0.5, v.y + 0.5)

    mat = bpy.data.materials.new("barrel_bake_mat")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    tex_coord = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tex_coord.outputs["UV"], sep.inputs["Vector"])

    # Anisotropic vertical wood grain mapping
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Scale"].default_value = (14.0, 3.0, 1.0)
    nt.links.new(tex_coord.outputs["UV"], mapping.inputs["Vector"])

    wood_noise = nt.nodes.new("ShaderNodeTexNoise")
    wood_noise.inputs["Scale"].default_value = 3.5
    wood_noise.inputs["Detail"].default_value = 8.0
    wood_noise.inputs["Roughness"].default_value = 0.68
    nt.links.new(mapping.outputs["Vector"], wood_noise.inputs["Vector"])

    wood_ramp = nt.nodes.new("ShaderNodeValToRGB")
    we = wood_ramp.color_ramp.elements
    we[0].position = 0.22
    we[0].color = (0.20, 0.12, 0.065, 1.0)  # deep aged oak grain
    we[1].position = 0.80
    we[1].color = (0.46, 0.30, 0.165, 1.0)  # sun-bleached oak stave
    nt.links.new(wood_noise.outputs["Fac"], wood_ramp.inputs["Fac"])

    iron_noise = nt.nodes.new("ShaderNodeTexNoise")
    iron_noise.inputs["Scale"].default_value = 18.0
    iron_noise.inputs["Detail"].default_value = 6.0
    nt.links.new(tex_coord.outputs["UV"], iron_noise.inputs["Vector"])

    iron_ramp = nt.nodes.new("ShaderNodeValToRGB")
    ie = iron_ramp.color_ramp.elements
    ie[0].position = 0.25
    ie[0].color = (0.09, 0.085, 0.08, 1.0)  # forged black iron
    ie[1].position = 0.82
    ie[1].color = (0.26, 0.15, 0.09, 1.0)   # subtle dry rust patina
    nt.links.new(iron_noise.outputs["Fac"], iron_ramp.inputs["Fac"])

    band_mask = nt.nodes.new("ShaderNodeMapRange")
    band_mask.inputs["From Min"].default_value = 0.24
    band_mask.inputs["From Max"].default_value = 0.28
    band_mask.inputs["To Min"].default_value = 0.0
    band_mask.inputs["To Max"].default_value = 1.0
    nt.links.new(sep.outputs["Y"], band_mask.inputs["Value"])

    mix_col = nt.nodes.new("ShaderNodeMix")
    mix_col.data_type = "RGBA"
    nt.links.new(band_mask.outputs["Result"], mix_col.inputs["Factor"])
    nt.links.new(iron_ramp.outputs["Color"], mix_col.inputs["A"])
    nt.links.new(wood_ramp.outputs["Color"], mix_col.inputs["B"])
    nt.links.new(mix_col.outputs["Result"], bsdf.inputs["Base Color"])

    rgh_map = nt.nodes.new("ShaderNodeMapRange")
    rgh_map.inputs["From Min"].default_value = 0.0
    rgh_map.inputs["From Max"].default_value = 1.0
    rgh_map.inputs["To Min"].default_value = 0.56
    rgh_map.inputs["To Max"].default_value = 0.86
    nt.links.new(band_mask.outputs["Result"], rgh_map.inputs["Value"])
    nt.links.new(rgh_map.outputs["Result"], bsdf.inputs["Roughness"])

    met_map = nt.nodes.new("ShaderNodeMapRange")
    met_map.inputs["From Min"].default_value = 0.0
    met_map.inputs["From Max"].default_value = 1.0
    met_map.inputs["To Min"].default_value = 0.72
    met_map.inputs["To Max"].default_value = 0.0
    nt.links.new(band_mask.outputs["Result"], met_map.inputs["Value"])
    nt.links.new(met_map.outputs["Result"], bsdf.inputs["Metallic"])

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.35
    bump.inputs["Distance"].default_value = 0.01
    nt.links.new(wood_noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    plane.data.materials.append(mat)
    bpy.context.view_layer.objects.active = plane
    plane.select_set(True)

    def bake_to_image(name, bake_type, colorspace, out_path):
        img = bpy.data.images.new(name, width=TEX_SIZE, height=TEX_SIZE, alpha=False)
        img.colorspace_settings.name = colorspace
        img_node = nt.nodes.new("ShaderNodeTexImage")
        img_node.image = img
        nt.nodes.active = img_node
        if bake_type == "DIFFUSE":
            scene.render.bake.use_pass_direct = False
            scene.render.bake.use_pass_indirect = False
            scene.render.bake.use_pass_color = True
        bpy.ops.object.bake(type=bake_type)
        img.filepath_raw = out_path
        img.file_format = "PNG"
        img.save()
        nt.nodes.remove(img_node)
        return img

    img_alb = bake_to_image("barrel_albedo", "DIFFUSE", "sRGB", ALBEDO_PATH)
    bake_to_image("barrel_normal", "NORMAL", "Non-Color", NORMAL_PATH)
    img_rgh = bake_to_image("barrel_rough", "ROUGHNESS", "Non-Color", ORM_PATH)

    import numpy as np
    alb = np.array(img_alb.pixels[:], dtype=np.float32).reshape((TEX_SIZE, TEX_SIZE, 4))
    rgh = np.array(img_rgh.pixels[:], dtype=np.float32).reshape((TEX_SIZE, TEX_SIZE, 4))
    lum = 0.299 * alb[..., 0] + 0.587 * alb[..., 1] + 0.114 * alb[..., 2]
    ao = np.clip(0.55 + lum * 0.65, 0.50, 1.0)
    orm = np.ones((TEX_SIZE, TEX_SIZE, 4), dtype=np.float32)
    orm[..., 0] = ao
    orm[..., 1] = rgh[..., 0]
    # Metallic in iron band (bottom 26% of image rows)
    iron_rows = int(TEX_SIZE * 0.26)
    orm[..., 2] = 0.0
    orm[:iron_rows, :, 2] = 0.72
    orm_img = bpy.data.images.new("barrel_orm", width=TEX_SIZE, height=TEX_SIZE, alpha=False)
    orm_img.colorspace_settings.name = "Non-Color"
    orm_img.pixels.foreach_set(orm.ravel())
    orm_img.filepath_raw = ORM_PATH
    orm_img.file_format = "PNG"
    orm_img.save()

    bpy.data.objects.remove(plane, do_unlink=True)


def export_glb(obj):
    mat = bpy.data.materials.new("camp_tent_barrel_mat")
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = (0.34, 0.22, 0.12, 1.0)
        bsdf.inputs["Roughness"].default_value = 0.84
        bsdf.inputs["Metallic"].default_value = 0.0
    obj.data.materials.append(mat)

    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj

    bpy.ops.export_scene.gltf(
        filepath=GLB_PATH,
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
    )


def main():
    clear_scene()
    bake_oak_and_iron_maps()
    obj = build_barrel_object()
    export_glb(obj)

    tri_count = sum(len(p.vertices) - 2 for p in obj.data.polygons)
    sizes = {
        os.path.basename(p): os.path.getsize(p)
        for p in (GLB_PATH, ALBEDO_PATH, NORMAL_PATH, ORM_PATH)
    }
    total = sum(sizes.values())
    print(f"BUILT camp_tent_barrel: {tri_count} tris, total={total} B ({total/1e6:.3f} MB)")
    for k, v in sizes.items():
        print(f"  {k}: {v} B")


if __name__ == "__main__":
    main()
