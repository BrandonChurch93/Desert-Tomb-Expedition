"""
Build Dig Camp rolled parchment maps (camp.rolled-maps) in Blender 4.2 LTS.

Generates:
  public/assets/camp/camp_rolled_maps.glb        (2 spiral-wound parchment scrolls + leather tie strap & twine)
  public/assets/camp/camp_rolled_maps_albedo.png (256x256 Cycles-baked aged parchment & leather albedo)
  public/assets/camp/camp_rolled_maps_normal.png (256x256 Cycles-baked tangent-space normal)
  public/assets/camp/camp_rolled_maps_orm.png    (256x256 Cycles-baked AO/Roughness/Metallic)

Matches CAMP_MAP_TABLE (src/world/camp/spec.ts) and exact scroll coordinates from
buildMapTableAndPropsGeometry() in src/world/camp/geometry.ts.

Run headless:
  blender --background --python pipeline/blender/camp/build_rolled_maps.py
"""

import math
import os
import bmesh
import bpy
from mathutils import Matrix, Vector

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
OUT_DIR = os.path.join(REPO_ROOT, "public", "assets", "camp")
os.makedirs(OUT_DIR, exist_ok=True)

GLB_PATH = os.path.join(OUT_DIR, "camp_rolled_maps.glb")
ALBEDO_PATH = os.path.join(OUT_DIR, "camp_rolled_maps_albedo.png")
NORMAL_PATH = os.path.join(OUT_DIR, "camp_rolled_maps_normal.png")
ORM_PATH = os.path.join(OUT_DIR, "camp_rolled_maps_orm.png")

TEX_SIZE = 256

# Exact CAMP_MAP_TABLE from src/world/camp/spec.ts
TABLE_CENTRE = (24.008, -0.825, 52.523)
TABLE_TH = 0.75
TABLE_TURN_Y_DEG = 8.2

# Exact scroll specs from src/world/camp/geometry.ts
SCROLLS = [
    {"x": -0.60, "y": TABLE_TH * 0.5 + 0.045, "z": -0.14, "r": 0.044, "len": 0.54, "yaw": 0.10, "strapped": True},
    {"x": 0.55, "y": TABLE_TH * 0.5 + 0.047, "z": 0.05, "r": 0.046, "len": 0.68, "yaw": -0.14, "strapped": False},
]


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def three_to_blender(wx: float, wy: float, wz: float) -> Vector:
    return Vector((wx, -wz, wy))


def table_local_to_world(lx: float, ly: float, lz: float):
    cx, cy, cz = TABLE_CENTRE
    rad = math.radians(TABLE_TURN_Y_DEG)
    c, s = math.cos(rad), math.sin(rad)
    return (cx + lx * c + lz * s, cy + ly, cz - lx * s + lz * c)


def scroll_local_to_blender(sc, sx: float, sy: float, sz: float) -> Vector:
    """
    Transform a point in scroll-local Three.js space (scroll axis along local Y,
    after rotateX(PI/2) + rotateY(sc.yaw) -> scroll axis runs roughly along table Z).
    Matches makeTransform(sc.x, sc.y, sc.z, Math.PI/2, sc.yaw, 0) in Three.js XYZ Euler order:
    R = Ry(yaw) * Rx(PI/2) -> (sx, sy, sz) -> Rx(PI/2): (sx, -sz, sy) -> Ry(yaw).
    """
    # Rx(+PI/2): y' = -sz, z' = sy
    rx_x, rx_y, rx_z = sx, -sz, sy
    cy_y, sy_y = math.cos(sc["yaw"]), math.sin(sc["yaw"])
    lx = sc["x"] + rx_x * cy_y + rx_z * sy_y
    ly = sc["y"] + rx_y
    lz = sc["z"] - rx_x * sy_y + rx_z * cy_y
    wx, wy, wz = table_local_to_world(lx, ly, lz)
    return three_to_blender(wx, wy, wz)


def add_cylinder_shell(bm, uv_layer, sc, r_bot, r_top, length, seg_u, seg_v, uv_v_lo, uv_v_hi, y_off=0.0, pinch_mid=0.0):
    """Build a sculpted cylindrical scroll or strap shell with optional center cinch."""
    rings = []
    for j in range(seg_v + 1):
        fv = j / seg_v
        y = y_off + (fv - 0.5) * length
        r_base = r_bot + (r_top - r_bot) * fv
        # Subtle organic flare at ends + optional leather-strap cinch in middle
        flare = 1.0 + 0.035 * ((2.0 * fv - 1.0) ** 4)
        cinch = 1.0 - pinch_mid * math.exp(-(((y + 0.015) / 0.032) ** 2))
        ring = []
        for i in range(seg_u):
            a = (i / seg_u) * 2.0 * math.pi
            r = r_base * flare * cinch * (1.0 + 0.015 * math.sin(a * 3.0 + fv * 4.0))
            ring.append(bm.verts.new(scroll_local_to_blender(sc, math.cos(a) * r, y, math.sin(a) * r)))
        rings.append(ring)

    for j in range(seg_v):
        v0 = uv_v_lo + (j / seg_v) * (uv_v_hi - uv_v_lo)
        v1 = uv_v_lo + ((j + 1) / seg_v) * (uv_v_hi - uv_v_lo)
        for i in range(seg_u):
            ni = (i + 1) % seg_u
            u0 = i / seg_u
            u1 = (i + 1) / seg_u
            f = bm.faces.new((rings[j][i], rings[j][ni], rings[j + 1][ni], rings[j + 1][i]))
            f.smooth = True
            for loop, uv in zip(f.loops, ((u0, v0), (u1, v0), (u1, v1), (u0, v1))):
                loop[uv_layer].uv = uv


def add_spiral_end_cap(bm, uv_layer, sc, end_sign, r_outer, length, seg_u=20):
    """Build concentric recessed paper spiral rings & darkened inner core at each scroll end."""
    y_end = end_sign * (length * 0.5)
    # 3 stepped concentric rings from outer lip down into dark core
    ring_radii = [
        (r_outer * 1.02, y_end),
        (r_outer * 0.80, y_end - end_sign * 0.004),
        (r_outer * 0.58, y_end - end_sign * 0.009),
        (r_outer * 0.34, y_end - end_sign * 0.018),
    ]
    rings = []
    for rad, yy in ring_radii:
        ring = []
        for i in range(seg_u):
            a = (i / seg_u) * 2.0 * math.pi
            ring.append(bm.verts.new(scroll_local_to_blender(sc, math.cos(a) * rad, yy, math.sin(a) * rad)))
        rings.append(ring)

    # Connect concentric rings
    for k in range(len(rings) - 1):
        uv_v = 0.42 if k == 0 else (0.30 if k == 1 else 0.14)
        for i in range(seg_u):
            ni = (i + 1) % seg_u
            quad = (
                (rings[k][i], rings[k][ni], rings[k + 1][ni], rings[k + 1][i])
                if end_sign > 0
                else (rings[k][ni], rings[k][i], rings[k + 1][i], rings[k + 1][ni])
            )
            f = bm.faces.new(quad)
            f.smooth = True
            for loop in f.loops:
                loop[uv_layer].uv = (0.5, uv_v)

    # Center dark recessed core cap
    center_v = bm.verts.new(scroll_local_to_blender(sc, 0.0, y_end - end_sign * 0.025, 0.0))
    inner_ring = rings[-1]
    for i in range(seg_u):
        ni = (i + 1) % seg_u
        tri = (inner_ring[i], inner_ring[ni], center_v) if end_sign > 0 else (inner_ring[ni], inner_ring[i], center_v)
        f = bm.faces.new(tri)
        f.smooth = False
        for loop in f.loops:
            loop[uv_layer].uv = (0.12, 0.08)


def build_rolled_maps_object():
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.verify()

    for sc in SCROLLS:
        # Outer rolled parchment wrap (upper UV band 0.52..0.98 = aged cream parchment)
        add_cylinder_shell(
            bm, uv_layer, sc,
            sc["r"] * 1.03, sc["r"] * 0.99, sc["len"],
            seg_u=20, seg_v=8,
            uv_v_lo=0.52, uv_v_hi=0.98,
            pinch_mid=0.06 if sc["strapped"] else 0.02,
        )
        # Concentric spiral end faces on both ends
        add_spiral_end_cap(bm, uv_layer, sc, +1, sc["r"], sc["len"], seg_u=20)
        add_spiral_end_cap(bm, uv_layer, sc, -1, sc["r"], sc["len"], seg_u=20)

        # Tie strap / twine cord around the middle (lower UV band 0.02..0.24 = dark oiled leather / twine)
        strap_len = 0.030 if sc["strapped"] else 0.014
        strap_r = sc["r"] * (1.075 if sc["strapped"] else 1.045)
        add_cylinder_shell(
            bm, uv_layer, sc,
            strap_r, strap_r, strap_len,
            seg_u=20, seg_v=2,
            uv_v_lo=0.04, uv_v_hi=0.22,
            y_off=-0.015 if sc["strapped"] else 0.010,
        )

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("camp_rolled_maps_mesh")
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new("camp_rolled_maps", mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def bake_parchment_and_leather_maps():
    """
    Bake 256x256 Cycles PBR maps split cleanly into two UV-V bands:
      V in [0.00, 0.28]: dark oiled leather strap & dark inner scroll core
      V in [0.28, 1.00]: warm aged desert parchment with subtle paper fiber & foxing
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

    mat = bpy.data.materials.new("rolled_maps_bake_mat")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    tex_coord = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tex_coord.outputs["UV"], sep.inputs["Vector"])

    noise_fiber = nt.nodes.new("ShaderNodeTexNoise")
    noise_fiber.inputs["Scale"].default_value = 18.0
    noise_fiber.inputs["Detail"].default_value = 7.0
    noise_fiber.inputs["Roughness"].default_value = 0.65
    nt.links.new(tex_coord.outputs["UV"], noise_fiber.inputs["Vector"])

    noise_age = nt.nodes.new("ShaderNodeTexNoise")
    noise_age.inputs["Scale"].default_value = 5.5
    noise_age.inputs["Detail"].default_value = 4.0
    nt.links.new(tex_coord.outputs["UV"], noise_age.inputs["Vector"])

    # Parchment color ramp
    parch_ramp = nt.nodes.new("ShaderNodeValToRGB")
    pe = parch_ramp.color_ramp.elements
    pe[0].position = 0.25
    pe[0].color = (0.64, 0.51, 0.34, 1.0)
    pe[1].position = 0.78
    pe[1].color = (0.86, 0.76, 0.56, 1.0)
    nt.links.new(noise_age.outputs["Fac"], parch_ramp.inputs["Fac"])

    # Leather strap / core color ramp
    leath_ramp = nt.nodes.new("ShaderNodeValToRGB")
    le = leath_ramp.color_ramp.elements
    le[0].position = 0.25
    le[0].color = (0.14, 0.08, 0.045, 1.0)
    le[1].position = 0.80
    le[1].color = (0.28, 0.17, 0.095, 1.0)
    nt.links.new(noise_fiber.outputs["Fac"], leath_ramp.inputs["Fac"])

    # Band mask: V > 0.28 -> parchment (1.0), else leather/core (0.0)
    band_mask = nt.nodes.new("ShaderNodeMapRange")
    band_mask.inputs["From Min"].default_value = 0.26
    band_mask.inputs["From Max"].default_value = 0.30
    band_mask.inputs["To Min"].default_value = 0.0
    band_mask.inputs["To Max"].default_value = 1.0
    nt.links.new(sep.outputs["Y"], band_mask.inputs["Value"])

    mix_col = nt.nodes.new("ShaderNodeMix")
    mix_col.data_type = "RGBA"
    nt.links.new(band_mask.outputs["Result"], mix_col.inputs["Factor"])
    nt.links.new(leath_ramp.outputs["Color"], mix_col.inputs["A"])
    nt.links.new(parch_ramp.outputs["Color"], mix_col.inputs["B"])
    nt.links.new(mix_col.outputs["Result"], bsdf.inputs["Base Color"])

    # Roughness: leather ~0.62, parchment ~0.88
    mix_rgh = nt.nodes.new("ShaderNodeMapRange")
    mix_rgh.inputs["From Min"].default_value = 0.0
    mix_rgh.inputs["From Max"].default_value = 1.0
    mix_rgh.inputs["To Min"].default_value = 0.62
    mix_rgh.inputs["To Max"].default_value = 0.88
    nt.links.new(band_mask.outputs["Result"], mix_rgh.inputs["Value"])
    nt.links.new(mix_rgh.outputs["Result"], bsdf.inputs["Roughness"])
    bsdf.inputs["Metallic"].default_value = 0.0

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.25
    bump.inputs["Distance"].default_value = 0.006
    nt.links.new(noise_fiber.outputs["Fac"], bump.inputs["Height"])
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

    img_alb = bake_to_image("rolled_albedo", "DIFFUSE", "sRGB", ALBEDO_PATH)
    bake_to_image("rolled_normal", "NORMAL", "Non-Color", NORMAL_PATH)
    img_rgh = bake_to_image("rolled_rough", "ROUGHNESS", "Non-Color", ORM_PATH)

    import numpy as np
    alb = np.array(img_alb.pixels[:], dtype=np.float32).reshape((TEX_SIZE, TEX_SIZE, 4))
    rgh = np.array(img_rgh.pixels[:], dtype=np.float32).reshape((TEX_SIZE, TEX_SIZE, 4))
    lum = 0.299 * alb[..., 0] + 0.587 * alb[..., 1] + 0.114 * alb[..., 2]
    ao = np.clip(0.55 + lum * 0.55, 0.50, 1.0)
    orm = np.ones((TEX_SIZE, TEX_SIZE, 4), dtype=np.float32)
    orm[..., 0] = ao
    orm[..., 1] = rgh[..., 0]
    orm[..., 2] = 0.0
    orm_img = bpy.data.images.new("rolled_orm", width=TEX_SIZE, height=TEX_SIZE, alpha=False)
    orm_img.colorspace_settings.name = "Non-Color"
    orm_img.pixels.foreach_set(orm.ravel())
    orm_img.filepath_raw = ORM_PATH
    orm_img.file_format = "PNG"
    orm_img.save()

    bpy.data.objects.remove(plane, do_unlink=True)


def export_glb(obj):
    mat = bpy.data.materials.new("camp_rolled_maps_mat")
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = (0.78, 0.67, 0.48, 1.0)
        bsdf.inputs["Roughness"].default_value = 0.85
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
    bake_parchment_and_leather_maps()
    obj = build_rolled_maps_object()
    export_glb(obj)

    tri_count = sum(len(p.vertices) - 2 for p in obj.data.polygons)
    sizes = {
        os.path.basename(p): os.path.getsize(p)
        for p in (GLB_PATH, ALBEDO_PATH, NORMAL_PATH, ORM_PATH)
    }
    total = sum(sizes.values())
    print(f"BUILT camp_rolled_maps: {tri_count} tris, total={total} B ({total/1e6:.3f} MB)")
    for k, v in sizes.items():
        print(f"  {k}: {v} B")


if __name__ == "__main__":
    main()
