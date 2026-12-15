"""
Build Dig Camp galvanized expedition metal cans (camp.metal-cans) in Blender 4.2 LTS.

Generates:
  public/assets/camp/camp_metal_cans.glb        (2 ribbed galvanized petrol/water cans w/ spouts & bail handles)
  public/assets/camp/camp_metal_cans_albedo.png (256x256 Cycles-baked weathered galvanized steel & desert dust albedo)
  public/assets/camp/camp_metal_cans_normal.png (256x256 Cycles-baked tangent-space normal)
  public/assets/camp/camp_metal_cans_orm.png    (256x256 Cycles-baked AO/Roughness/Metallic)

Matches CAMP_METAL_CANS in src/world/camp/spec.ts (centre [20.984, -1.025, 51.558], turnYDeg 35).

Run headless:
  blender --background --python pipeline/blender/camp/build_metal_cans.py
"""

import math
import os
import bmesh
import bpy
from mathutils import Vector

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
OUT_DIR = os.path.join(REPO_ROOT, "public", "assets", "camp")
os.makedirs(OUT_DIR, exist_ok=True)

GLB_PATH = os.path.join(OUT_DIR, "camp_metal_cans.glb")
ALBEDO_PATH = os.path.join(OUT_DIR, "camp_metal_cans_albedo.png")
NORMAL_PATH = os.path.join(OUT_DIR, "camp_metal_cans_normal.png")
ORM_PATH = os.path.join(OUT_DIR, "camp_metal_cans_orm.png")

TEX_SIZE = 256

CANS_CENTRE = (20.984, -1.025, 51.558)
CANS_TURN_Y_DEG = 35.0

CAN_SPECS = [
    {
        "ox": -0.158, "oy": 0.004, "oz": 0.022, "yaw": 0.24,
        "r_scale": 0.96, "h_scale": 1.04, "spout_angle": -0.38,
        "dents": [(0.35, 0.035, 0.009, 0.55, 0.048), (1.45, -0.045, 0.008, 0.48, 0.042)],
    },
    {
        "ox": 0.156, "oy": -0.008, "oz": -0.024, "yaw": -0.58,
        "r_scale": 1.04, "h_scale": 0.94, "spout_angle": -0.48,
        "dents": [(0.82, -0.025, 0.010, 0.58, 0.050), (1.95, 0.042, 0.008, 0.46, 0.040)],
    },
]


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def three_to_blender(wx: float, wy: float, wz: float) -> Vector:
    return Vector((wx, -wz, wy))


def can_local_to_blender(spec, lx: float, ly: float, lz: float) -> Vector:
    # Local can yaw -> group local -> group yaw (35 deg) -> world -> Blender
    cy, sy = math.cos(spec["yaw"]), math.sin(spec["yaw"])
    gx = spec["ox"] + lx * cy + lz * sy
    gy = spec["oy"] + ly
    gz = spec["oz"] - lx * sy + lz * cy

    rad = math.radians(CANS_TURN_Y_DEG)
    cg, sg = math.cos(rad), math.sin(rad)
    cx, cy_w, cz = CANS_CENTRE
    wx = cx + gx * cg + gz * sg
    wy = cy_w + gy
    wz = cz - gx * sg + gz * cg
    return three_to_blender(wx, wy, wz)


def add_lathe_can_body(bm, uv_layer, spec, seg_u=24):
    """Build a revolved expedition petrol/water can body with rolled rims, swage ribs, shoulder & neck."""
    rs = spec["r_scale"]
    hs = spec["h_scale"]
    # Profile: list of (y_unscaled, r_unscaled) from bottom center to filler cap top
    profile = [
        (-0.175, 0.001),
        (-0.175, 0.114),
        (-0.168, 0.120),  # bottom rolled rim bead
        (-0.158, 0.116),
        (-0.105, 0.116),
        (-0.095, 0.121),  # lower swage rib
        (-0.085, 0.116),
        (-0.008, 0.116),
        (0.002, 0.121),   # mid swage rib
        (0.012, 0.116),
        (0.072, 0.116),
        (0.082, 0.121),   # upper shoulder rolled bead
        (0.092, 0.114),
        (0.122, 0.072),   # tapered conical shoulder
        (0.130, 0.044),   # top collar
        (0.134, 0.026),   # filler neck base
        (0.160, 0.026),   # filler neck
        (0.164, 0.030),   # knurled cap lip
        (0.176, 0.030),   # cap top rim
        (0.178, 0.001),
    ]

    rings = []
    n_v = len(profile)
    for j, (py_u, pr_u) in enumerate(profile):
        py = py_u * hs
        pr = pr_u * rs
        ring = []
        for i in range(seg_u):
            a = (i / seg_u) * 2.0 * math.pi
            r = pr
            if 2 <= j <= 11:
                for d_ang, d_y, d_dep, d_ra, d_ry in spec["dents"]:
                    da = a - d_ang
                    while da > math.pi:
                        da -= 2.0 * math.pi
                    while da < -math.pi:
                        da += 2.0 * math.pi
                    dy = py - d_y * hs
                    dist2 = (da / d_ra) ** 2 + (dy / d_ry) ** 2
                    if dist2 < 1.0:
                        r -= d_dep * ((1.0 - dist2) ** 2)
            ring.append(bm.verts.new(can_local_to_blender(spec, math.cos(a) * r, py, math.sin(a) * r)))
        rings.append(ring)

    for j in range(n_v - 1):
        v0 = j / (n_v - 1)
        v1 = (j + 1) / (n_v - 1)
        for i in range(seg_u):
            ni = (i + 1) % seg_u
            u0 = i / seg_u
            u1 = (i + 1) / seg_u
            f = bm.faces.new((rings[j][i], rings[j][ni], rings[j + 1][ni], rings[j + 1][i]))
            f.smooth = True
            for loop, uv in zip(f.loops, ((u0, v0), (u1, v0), (u1, v1), (u0, v1))):
                loop[uv_layer].uv = uv


def add_spout_and_handle(bm, uv_layer, spec):
    """Add angled pouring spout + curved bent-steel bail carry handle."""
    rs = spec["r_scale"]
    hs = spec["h_scale"]
    sa = spec["spout_angle"]
    cs, ss = math.cos(sa), math.sin(sa)

    # 1. Angled pouring spout
    base_x, base_y, base_z = 0.048 * rs, 0.125 * hs, -0.010
    spout_len = 0.072 * hs
    seg_s = 10
    spout_rings = []
    for k, (frac, rad) in enumerate([(0.0, 0.019), (0.85, 0.013), (0.94, 0.0155), (1.0, 0.011)]):
        ring = []
        for i in range(seg_s):
            a = (i / seg_s) * 2.0 * math.pi
            sx_l = math.cos(a) * rad
            sy_l = frac * spout_len
            sz_l = math.sin(a) * rad
            # Rotate spout around Z by spout_angle
            rx = base_x + sx_l * cs - sy_l * ss
            ry = base_y + sx_l * ss + sy_l * cs
            rz = base_z + sz_l
            ring.append(bm.verts.new(can_local_to_blender(spec, rx, ry, rz)))
        spout_rings.append(ring)

    for k in range(len(spout_rings) - 1):
        for i in range(seg_s):
            ni = (i + 1) % seg_s
            f = bm.faces.new((spout_rings[k][i], spout_rings[k][ni], spout_rings[k + 1][ni], spout_rings[k + 1][i]))
            f.smooth = True
            for loop in f.loops:
                loop[uv_layer].uv = (0.75, 0.85)

    # 2. Curved arched wire bail handle (semicircular torus arc)
    arc_r = 0.052 * rs
    tube_r = 0.0068
    n_arc = 12
    n_tube = 8
    arc_rings = []
    for j in range(n_arc + 1):
        theta = (j / n_arc) * math.pi  # 0 .. PI
        cx_a = math.cos(theta) * arc_r
        cy_a = 0.126 * hs + math.sin(theta) * arc_r
        nx_a = math.cos(theta)
        ny_a = math.sin(theta)
        ring = []
        for i in range(n_tube):
            phi = (i / n_tube) * 2.0 * math.pi
            cp, sp = math.cos(phi), math.sin(phi)
            px = cx_a + nx_a * cp * tube_r
            py = cy_a + ny_a * cp * tube_r
            pz = sp * tube_r
            ring.append(bm.verts.new(can_local_to_blender(spec, px, py, pz)))
        arc_rings.append(ring)

    for j in range(n_arc):
        for i in range(n_tube):
            ni = (i + 1) % n_tube
            f = bm.faces.new((arc_rings[j][i], arc_rings[j][ni], arc_rings[j + 1][ni], arc_rings[j + 1][i]))
            f.smooth = True
            for loop in f.loops:
                loop[uv_layer].uv = (0.5, 0.88)


def build_metal_cans_object():
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.verify()

    for spec in CAN_SPECS:
        add_lathe_can_body(bm, uv_layer, spec, seg_u=24)
        add_spout_and_handle(bm, uv_layer, spec)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("camp_metal_cans_mesh")
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new("camp_metal_cans", mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def bake_galvanized_steel_maps():
    """Bake 256x256 Cycles PBR maps for weathered galvanized pewter-zinc with lower Sahara dust."""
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

    mat = bpy.data.materials.new("galvanized_cans_bake_mat")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    tex_coord = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tex_coord.outputs["UV"], sep.inputs["Vector"])

    # Galvanized zinc crystal spangle + brushed scuffs
    spangle = nt.nodes.new("ShaderNodeTexVoronoi")
    spangle.inputs["Scale"].default_value = 22.0
    nt.links.new(tex_coord.outputs["UV"], spangle.inputs["Vector"])

    grime = nt.nodes.new("ShaderNodeTexNoise")
    grime.inputs["Scale"].default_value = 9.0
    grime.inputs["Detail"].default_value = 7.0
    grime.inputs["Roughness"].default_value = 0.65
    nt.links.new(tex_coord.outputs["UV"], grime.inputs["Vector"])

    # Metal base color (weathered dull grey pewter-zinc)
    metal_ramp = nt.nodes.new("ShaderNodeValToRGB")
    me = metal_ramp.color_ramp.elements
    me[0].position = 0.20
    me[0].color = (0.30, 0.30, 0.29, 1.0)
    me[1].position = 0.80
    me[1].color = (0.58, 0.58, 0.55, 1.0)
    nt.links.new(grime.outputs["Fac"], metal_ramp.inputs["Fac"])

    # Sahara dust gradient near bottom (V < 0.35)
    dust_mask = nt.nodes.new("ShaderNodeMapRange")
    dust_mask.inputs["From Min"].default_value = 0.05
    dust_mask.inputs["From Max"].default_value = 0.42
    dust_mask.inputs["To Min"].default_value = 0.55
    dust_mask.inputs["To Max"].default_value = 0.0
    dust_mask.clamp = True
    nt.links.new(sep.outputs["Y"], dust_mask.inputs["Value"])

    mix_dust = nt.nodes.new("ShaderNodeMix")
    mix_dust.data_type = "RGBA"
    nt.links.new(dust_mask.outputs["Result"], mix_dust.inputs["Factor"])
    nt.links.new(metal_ramp.outputs["Color"], mix_dust.inputs["A"])
    mix_dust.inputs["B"].default_value = (0.56, 0.43, 0.26, 1.0)
    nt.links.new(mix_dust.outputs["Result"], bsdf.inputs["Base Color"])

    # Roughness: brushed steel ~0.46, dusty base ~0.86
    rgh_map = nt.nodes.new("ShaderNodeMapRange")
    rgh_map.inputs["From Min"].default_value = 0.0
    rgh_map.inputs["From Max"].default_value = 0.55
    rgh_map.inputs["To Min"].default_value = 0.46
    rgh_map.inputs["To Max"].default_value = 0.86
    nt.links.new(dust_mask.outputs["Result"], rgh_map.inputs["Value"])
    nt.links.new(rgh_map.outputs["Result"], bsdf.inputs["Roughness"])
    bsdf.inputs["Metallic"].default_value = 0.58

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.28
    bump.inputs["Distance"].default_value = 0.008
    nt.links.new(spangle.outputs["Distance"], bump.inputs["Height"])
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

    img_alb = bake_to_image("cans_albedo", "DIFFUSE", "sRGB", ALBEDO_PATH)
    bake_to_image("cans_normal", "NORMAL", "Non-Color", NORMAL_PATH)
    img_rgh = bake_to_image("cans_rough", "ROUGHNESS", "Non-Color", ORM_PATH)

    import numpy as np
    alb = np.array(img_alb.pixels[:], dtype=np.float32).reshape((TEX_SIZE, TEX_SIZE, 4))
    rgh = np.array(img_rgh.pixels[:], dtype=np.float32).reshape((TEX_SIZE, TEX_SIZE, 4))
    lum = 0.299 * alb[..., 0] + 0.587 * alb[..., 1] + 0.114 * alb[..., 2]
    ao = np.clip(0.55 + lum * 0.60, 0.50, 1.0)
    orm = np.ones((TEX_SIZE, TEX_SIZE, 4), dtype=np.float32)
    orm[..., 0] = ao
    orm[..., 1] = rgh[..., 0]
    orm[..., 2] = 0.58
    orm_img = bpy.data.images.new("cans_orm", width=TEX_SIZE, height=TEX_SIZE, alpha=False)
    orm_img.colorspace_settings.name = "Non-Color"
    orm_img.pixels.foreach_set(orm.ravel())
    orm_img.filepath_raw = ORM_PATH
    orm_img.file_format = "PNG"
    orm_img.save()

    bpy.data.objects.remove(plane, do_unlink=True)


def export_glb(obj):
    mat = bpy.data.materials.new("camp_metal_cans_mat")
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = (0.46, 0.45, 0.42, 1.0)
        bsdf.inputs["Roughness"].default_value = 0.54
        bsdf.inputs["Metallic"].default_value = 0.58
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
    bake_galvanized_steel_maps()
    obj = build_metal_cans_object()
    export_glb(obj)

    tri_count = sum(len(p.vertices) - 2 for p in obj.data.polygons)
    sizes = {
        os.path.basename(p): os.path.getsize(p)
        for p in (GLB_PATH, ALBEDO_PATH, NORMAL_PATH, ORM_PATH)
    }
    total = sum(sizes.values())
    print(f"BUILT camp_metal_cans: {tri_count} tris, total={total} B ({total/1e6:.3f} MB)")
    for k, v in sizes.items():
        print(f"  {k}: {v} B")


if __name__ == "__main__":
    main()
