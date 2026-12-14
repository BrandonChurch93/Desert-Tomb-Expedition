"""
Build Dig Camp rayed sun emblems & brass crate fittings (camp.the-rayed-sun-shape-on-smaller-things)
in Blender 4.2 LTS.

Generates:
  public/assets/camp/camp_sun_shape.glb        (embossed 12-rayed Egyptian sun medallions + brass corner straps)
  public/assets/camp/camp_sun_shape_albedo.png (256x256 Cycles-baked aged bronze & burnished gold albedo)
  public/assets/camp/camp_sun_shape_normal.png (256x256 Cycles-baked tangent-space normal)
  public/assets/camp/camp_sun_shape_orm.png    (256x256 Cycles-baked AO/Roughness/Metallic)

Mounted strictly outside the inner footprint of CAMP_OPEN_CRATE (src/world/camp/spec.ts)
so interactive pickup tools inside the straw bed remain 100% unobstructed.

Run headless:
  blender --background --python pipeline/blender/camp/build_sun_shape.py
"""

import math
import os
import bmesh
import bpy
from mathutils import Matrix, Vector

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
OUT_DIR = os.path.join(REPO_ROOT, "public", "assets", "camp")
os.makedirs(OUT_DIR, exist_ok=True)

GLB_PATH = os.path.join(OUT_DIR, "camp_sun_shape.glb")
ALBEDO_PATH = os.path.join(OUT_DIR, "camp_sun_shape_albedo.png")
NORMAL_PATH = os.path.join(OUT_DIR, "camp_sun_shape_normal.png")
ORM_PATH = os.path.join(OUT_DIR, "camp_sun_shape_orm.png")

TEX_SIZE = 256

# Exact CAMP_OPEN_CRATE from src/world/camp/spec.ts
CRATE_CENTRE = (22.225, -1.05, 54.381)
CRATE_SIZE = (1.1, 0.3, 0.6)
CRATE_TURN_Y_DEG = 62.2


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def three_to_blender(wx: float, wy: float, wz: float) -> Vector:
    return Vector((wx, -wz, wy))


def local_crate_to_blender(lx: float, ly: float, lz: float) -> Vector:
    cx, cy, cz = CRATE_CENTRE
    rad = math.radians(CRATE_TURN_Y_DEG)
    c, s = math.cos(rad), math.sin(rad)
    wx = cx + lx * c + lz * s
    wy = cy + ly
    wz = cz - lx * s + lz * c
    return three_to_blender(wx, wy, wz)


def add_box_in_crate(bm, uv_layer, cx, cy, cz, sx, sy, sz):
    """Add a beveled brass fitting box in crate-local Three.js space."""
    hx, hy, hz = sx * 0.5, sy * 0.5, sz * 0.5
    corners_local = [
        (cx - hx, cy - hy, cz - hz),
        (cx + hx, cy - hy, cz - hz),
        (cx + hx, cy + hy, cz - hz),
        (cx - hx, cy + hy, cz - hz),
        (cx - hx, cy - hy, cz + hz),
        (cx + hx, cy - hy, cz + hz),
        (cx + hx, cy + hy, cz + hz),
        (cx - hx, cy + hy, cz + hz),
    ]
    verts = [bm.verts.new(local_crate_to_blender(*p)) for p in corners_local]
    faces_idx = [
        (0, 3, 2, 1),
        (4, 5, 6, 7),
        (0, 1, 5, 4),
        (2, 3, 7, 6),
        (0, 4, 7, 3),
        (1, 2, 6, 5),
    ]
    for fi in faces_idx:
        f = bm.faces.new([verts[i] for i in fi])
        f.smooth = False
        uvs = [(0.1, 0.1), (0.9, 0.1), (0.9, 0.9), (0.1, 0.9)]
        for loop, uv in zip(f.loops, uvs):
            loop[uv_layer].uv = uv


def add_rayed_sun_medallion(bm, uv_layer, center_local, normal_axis, radius=0.068, thickness=0.012):
    """
    Sculpt a 12-rayed Egyptian bronze/gold sun medallion mounted flat against a crate face.
    normal_axis: '+Z', '-Z', '+X', or '-X' in crate-local space.
    """
    cx, cy, cz = center_local

    def to_local(u: float, v: float, n: float):
        if normal_axis == "+Z":
            return (cx + u, cy + v, cz + n)
        if normal_axis == "-Z":
            return (cx - u, cy + v, cz - n)
        if normal_axis == "+X":
            return (cx + n, cy + v, cz - u)
        return (cx - n, cy + v, cz + u)

    # 1. Outer stepped bronze backplate disc (24 segments)
    n_seg = 24
    ring_back = []
    ring_front = []
    ring_bevel = []
    for i in range(n_seg):
        a = (i / n_seg) * 2.0 * math.pi
        ca, sa = math.cos(a), math.sin(a)
        ring_back.append(bm.verts.new(local_crate_to_blender(*to_local(ca * radius, sa * radius, 0.0))))
        ring_front.append(bm.verts.new(local_crate_to_blender(*to_local(ca * radius, sa * radius, thickness * 0.65))))
        ring_bevel.append(bm.verts.new(local_crate_to_blender(*to_local(ca * radius * 0.88, sa * radius * 0.88, thickness))))

    center_front = bm.verts.new(local_crate_to_blender(*to_local(0.0, 0.0, thickness * 1.45)))
    ring_boss = []
    boss_r = radius * 0.34
    for i in range(n_seg):
        a = (i / n_seg) * 2.0 * math.pi
        ca, sa = math.cos(a), math.sin(a)
        ring_boss.append(bm.verts.new(local_crate_to_blender(*to_local(ca * boss_r, sa * boss_r, thickness * 1.15))))

    for i in range(n_seg):
        ni = (i + 1) % n_seg
        # Side rim
        f1 = bm.faces.new((ring_back[i], ring_back[ni], ring_front[ni], ring_front[i]))
        f1.smooth = True
        # Outer bevel
        f2 = bm.faces.new((ring_front[i], ring_front[ni], ring_bevel[ni], ring_bevel[i]))
        f2.smooth = True
        # Flat field to central boss
        f3 = bm.faces.new((ring_bevel[i], ring_bevel[ni], ring_boss[ni], ring_boss[i]))
        f3.smooth = False
        # Domed central sun boss
        f4 = bm.faces.new((ring_boss[i], ring_boss[ni], center_front))
        f4.smooth = True

        for f in (f1, f2, f3, f4):
            for loop in f.loops:
                loop[uv_layer].uv = (0.5 + 0.4 * math.cos(i * 0.26), 0.5 + 0.4 * math.sin(i * 0.26))

    # 2. 12 raised tapered sun rays radiating from the central boss to the outer rim
    n_rays = 12
    for r in range(n_rays):
        a = (r / n_rays) * 2.0 * math.pi
        ca, sa = math.cos(a), math.sin(a)
        pa, qa = -sa, ca  # perpendicular tangent
        r_in = radius * 0.30
        r_out = radius * 0.90
        w_in = radius * 0.085
        w_out = radius * 0.025
        h_base = thickness * 0.98
        h_ridge = thickness * 1.55

        p_in_l = bm.verts.new(local_crate_to_blender(*to_local(ca * r_in - pa * w_in, sa * r_in - qa * w_in, h_base)))
        p_in_r = bm.verts.new(local_crate_to_blender(*to_local(ca * r_in + pa * w_in, sa * r_in + qa * w_in, h_base)))
        p_out_l = bm.verts.new(local_crate_to_blender(*to_local(ca * r_out - pa * w_out, sa * r_out - qa * w_out, h_base)))
        p_out_r = bm.verts.new(local_crate_to_blender(*to_local(ca * r_out + pa * w_out, sa * r_out + qa * w_out, h_base)))
        p_mid_in = bm.verts.new(local_crate_to_blender(*to_local(ca * r_in, sa * r_in, h_ridge)))
        p_mid_out = bm.verts.new(local_crate_to_blender(*to_local(ca * r_out, sa * r_out, h_ridge * 0.85)))

        for tri in (
            (p_in_l, p_out_l, p_mid_out, p_mid_in),
            (p_mid_in, p_mid_out, p_out_r, p_in_r),
            (p_out_l, p_out_r, p_mid_out),
        ):
            f = bm.faces.new(tri)
            f.smooth = False
            for loop in f.loops:
                loop[uv_layer].uv = (0.72, 0.72)


def build_sun_shape_object():
    w, h, d = CRATE_SIZE
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.verify()

    # 1. Original 8 burnished-brass corner reinforcing L-straps on the open crate
    for x_sign in (-1, 1):
        for z_sign in (-1, 1):
            add_box_in_crate(
                bm, uv_layer,
                x_sign * (w * 0.5 - 0.022), h * 0.5 - 0.006, z_sign * (d * 0.5 + 0.009),
                0.054, 0.012, 0.022,
            )
            add_box_in_crate(
                bm, uv_layer,
                x_sign * (w * 0.5 + 0.002), h * 0.5 - 0.006, z_sign * (d * 0.5 - 0.020),
                0.014, 0.012, 0.056,
            )

    # 2. Embossed 12-rayed bronze & gold Egyptian sun medallions mounted on front/back/end slats of the open crate
    add_rayed_sun_medallion(bm, uv_layer, (0.0, 0.01, d * 0.5 + 0.014), "+Z", radius=0.072, thickness=0.013)
    add_rayed_sun_medallion(bm, uv_layer, (0.0, 0.01, -(d * 0.5 + 0.014)), "-Z", radius=0.072, thickness=0.013)
    add_rayed_sun_medallion(bm, uv_layer, (w * 0.5 + 0.015, 0.0, 0.0), "+X", radius=0.058, thickness=0.011)
    add_rayed_sun_medallion(bm, uv_layer, (-(w * 0.5 + 0.015), 0.0, 0.0), "-X", radius=0.058, thickness=0.011)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("camp_sun_shape_mesh")
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new("camp_sun_shape", mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def bake_bronze_gold_maps():
    """Bake 256x256 Cycles PBR maps for weathered cast bronze & burnished gold."""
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

    mat = bpy.data.materials.new("bronze_gold_bake_mat")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    tex_coord = nt.nodes.new("ShaderNodeTexCoord")
    noise_patina = nt.nodes.new("ShaderNodeTexNoise")
    noise_patina.inputs["Scale"].default_value = 9.0
    noise_patina.inputs["Detail"].default_value = 8.0
    noise_patina.inputs["Roughness"].default_value = 0.65
    nt.links.new(tex_coord.outputs["UV"], noise_patina.inputs["Vector"])

    noise_hammer = nt.nodes.new("ShaderNodeTexVoronoi")
    noise_hammer.inputs["Scale"].default_value = 26.0
    nt.links.new(tex_coord.outputs["UV"], noise_hammer.inputs["Vector"])

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    elems = ramp.color_ramp.elements
    elems[0].position = 0.22
    elems[0].color = (0.38, 0.25, 0.09, 1.0)  # antique bronze patina
    elems[1].position = 0.80
    elems[1].color = (0.86, 0.66, 0.24, 1.0)  # burnished gold highlights
    e1 = ramp.color_ramp.elements.new(0.52)
    e1.color = (0.66, 0.48, 0.16, 1.0)        # warm cast brass
    nt.links.new(noise_patina.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])

    rough_map = nt.nodes.new("ShaderNodeMapRange")
    rough_map.inputs["From Min"].default_value = 0.2
    rough_map.inputs["From Max"].default_value = 0.8
    rough_map.inputs["To Min"].default_value = 0.48
    rough_map.inputs["To Max"].default_value = 0.24
    nt.links.new(noise_patina.outputs["Fac"], rough_map.inputs["Value"])
    nt.links.new(rough_map.outputs["Result"], bsdf.inputs["Roughness"])
    bsdf.inputs["Metallic"].default_value = 0.88

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.35
    bump.inputs["Distance"].default_value = 0.01
    nt.links.new(noise_hammer.outputs["Distance"], bump.inputs["Height"])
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

    img_alb = bake_to_image("sun_albedo", "DIFFUSE", "sRGB", ALBEDO_PATH)
    bake_to_image("sun_normal", "NORMAL", "Non-Color", NORMAL_PATH)
    img_rgh = bake_to_image("sun_rough", "ROUGHNESS", "Non-Color", ORM_PATH)

    import numpy as np
    alb = np.array(img_alb.pixels[:], dtype=np.float32).reshape((TEX_SIZE, TEX_SIZE, 4))
    rgh = np.array(img_rgh.pixels[:], dtype=np.float32).reshape((TEX_SIZE, TEX_SIZE, 4))
    lum = 0.299 * alb[..., 0] + 0.587 * alb[..., 1] + 0.114 * alb[..., 2]
    ao = np.clip(0.60 + lum * 0.50, 0.55, 1.0)
    orm = np.ones((TEX_SIZE, TEX_SIZE, 4), dtype=np.float32)
    orm[..., 0] = ao
    orm[..., 1] = rgh[..., 0]
    orm[..., 2] = 0.88
    orm_img = bpy.data.images.new("sun_orm", width=TEX_SIZE, height=TEX_SIZE, alpha=False)
    orm_img.colorspace_settings.name = "Non-Color"
    orm_img.pixels.foreach_set(orm.ravel())
    orm_img.filepath_raw = ORM_PATH
    orm_img.file_format = "PNG"
    orm_img.save()

    bpy.data.objects.remove(plane, do_unlink=True)


def export_glb(obj):
    mat = bpy.data.materials.new("camp_sun_shape_mat")
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = (0.72, 0.53, 0.19, 1.0)
        bsdf.inputs["Roughness"].default_value = 0.32
        bsdf.inputs["Metallic"].default_value = 0.88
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
    bake_bronze_gold_maps()
    obj = build_sun_shape_object()
    export_glb(obj)

    tri_count = sum(len(p.vertices) - 2 for p in obj.data.polygons)
    sizes = {
        os.path.basename(p): os.path.getsize(p)
        for p in (GLB_PATH, ALBEDO_PATH, NORMAL_PATH, ORM_PATH)
    }
    total = sum(sizes.values())
    print(f"BUILT camp_sun_shape: {tri_count} tris, total={total} B ({total/1e6:.3f} MB)")
    for k, v in sizes.items():
        print(f"  {k}: {v} B")


if __name__ == "__main__":
    main()
