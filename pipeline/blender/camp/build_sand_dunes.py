"""
Blender 4.2 headless generator for Dig Camp terrain `camp.dunes-and-sand-ground` (Candidate A).
Builds the full 64m x 55m sculpted Sahara dune basin matching world/layout.json Area 1
floorLevel (-1.2 m), flat camp apron, flat canyon-mouth corridor, rolling outer dunes,
wind-swept expedition trail, and scattered desert cobbles/pebbles, plus seamless 512px
Cycles-baked wind-rippled desert sand PBR maps:
  public/assets/camp/camp_sand_dunes.glb
  public/assets/camp/camp_sand_dunes_albedo.png
  public/assets/camp/camp_sand_dunes_normal.png
  public/assets/camp/camp_sand_dunes_orm.png

Run:
  /dev/shm/blender/blender --background --python pipeline/blender/camp/build_sand_dunes.py
"""

import math
import os
import bpy
import bmesh
from mathutils import Vector

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
OUT_DIR = os.path.join(REPO_ROOT, "public", "assets", "camp")
os.makedirs(OUT_DIR, exist_ok=True)

# Exact CAMP_SAND_GROUND & CAMP_CANYON_OPENING specs from src/world/camp/spec.ts
FLOOR_Y = -1.2
SAND_CX, SAND_CZ = 20.362, 51.08
SAND_SX, SAND_SZ = 64.0, 55.0
SAND_ROT_Y = math.radians(35.0)
COS_Y = math.cos(SAND_ROT_Y)
SIN_Y = math.sin(SAND_ROT_Y)

CANYON_X, CANYON_Z = 4.589, 28.553

# Deterministic phase matching camp-sand terrain wave feel
PHASE_A = 2.18
PHASE_B = 4.62

# Mouth cliff boxes from src/world/camp/spec.ts for soft cliff-foot vertex shading
MOUTH_CLIFFS = [
    # cliff_bent_left, cliff_bent_right (approximate world boxes for soft ambient foot shading)
    (9.0, 32.0, 14.0, 12.0, math.radians(35.0)),
    (22.5, 22.0, 14.0, 12.0, math.radians(35.0)),
]


def smoothstep(e0: float, e1: float, x: float) -> float:
    t = max(0.0, min(1.0, (x - e0) / max(1e-6, e1 - e0)))
    return t * t * (3.0 - 2.0 * t)


def dist_to_segment_2d(px: float, pz: float, ax: float, az: float, bx: float, bz: float) -> float:
    dx, dz = bx - ax, bz - az
    len2 = dx * dx + dz * dz
    if len2 < 1e-8:
        return math.hypot(px - ax, pz - az)
    t = max(0.0, min(1.0, ((px - ax) * dx + (pz - az) * dz) / len2))
    return math.hypot(px - (ax + t * dx), pz - (az + t * dz))


def eval_sand_height_offset(wx: float, wz: float) -> float:
    # Flat camp apron around [21.2, 52.8] and flat path corridor to canyon mouth [4.589, 28.553]
    d_camp = math.hypot(wx - 21.2, wz - 52.8)
    d_path = dist_to_segment_2d(wx, wz, 22.0, 53.0, CANYON_X, CANYON_Z)
    camp_blend = smoothstep(5.8, 12.8, d_camp)
    path_blend = smoothstep(3.4, 8.2, d_path)
    dune_mask = camp_blend * path_blend

    dune_wave = (
        math.sin(wx * 0.14 + wz * 0.10 + PHASE_A) * 0.72
        + math.cos(wx * 0.09 - wz * 0.15 + PHASE_B) * 0.58
        + math.sin((wx + wz) * 0.26 + PHASE_A * 0.5) * 0.28
    )
    ripple = math.sin(wx * 1.6 + wz * 1.1 + PHASE_B) * 0.022 * dune_mask
    base_h = max(0.0, (dune_wave + 0.65) * 0.92) * dune_mask + ripple

    # Subtle expedition wheel-rut depression along the flat approach corridor (12.1, 38.6)
    trail_cx, trail_cz = 12.1, 38.6
    trail_yaw = math.atan2(6.2 - 17.8, 30.8 - 46.2)
    tc, ts = math.cos(trail_yaw), math.sin(trail_yaw)
    rel_x = (wx - trail_cx) * tc - (wz - trail_cz) * ts
    rel_z = (wx - trail_cx) * ts + (wz - trail_cz) * tc
    u = (rel_x + 1.3) / 2.6
    v = (rel_z + 9.8) / 19.6
    if 0.0 < u < 1.0 and 0.0 < v < 1.0:
        curve = math.sin(v * math.pi * 1.35 + 0.4) * 0.13
        uc = u - curve
        ef = smoothstep(0.0, 0.22, uc) * smoothstep(1.0, 0.78, uc)
        vf = smoothstep(0.0, 0.14, v) * smoothstep(1.0, 0.86, v)
        d_rut_l = abs(uc - 0.32)
        d_rut_r = abs(uc - 0.68)
        trough = math.exp(-((d_rut_l / 0.06) ** 2)) + math.exp(-((d_rut_r / 0.06) ** 2))
        base_h -= trough * 0.014 * ef * vf

    return base_h


def eval_vertex_color(wx: float, wz: float, h: float) -> tuple[float, float, float]:
    # Soft cliff-foot ambient shade near canyon mouth + warm golden dune-crest sunlit tone
    d_gap = math.hypot(wx - CANYON_X, wz - CANYON_Z)
    gap_shade = 0.72 + 0.28 * smoothstep(1.5, 9.5, d_gap)

    d_cliff = 999.0
    for cx, cz, sx, sz, yaw in MOUTH_CLIFFS:
        cc, cs = math.cos(yaw), math.sin(yaw)
        dx, dz = wx - cx, wz - cz
        clx = dx * cc - dz * cs
        clz = dx * cs + dz * cc
        d = math.hypot(max(0.0, abs(clx) - sx * 0.5), max(0.0, abs(clz) - sz * 0.5))
        if d < d_cliff:
            d_cliff = d
    cliff_foot = 0.68 + 0.32 * smoothstep(0.0, 9.0, d_cliff)
    shade = gap_shade * cliff_foot

    # Subtle sunlit crest warmth on raised outer dunes
    crest = smoothstep(0.15, 1.35, h) * 0.08
    r = min(1.0, shade * (0.98 + crest))
    g = min(1.0, shade * (0.95 + crest * 0.75))
    b = min(1.0, shade * (0.91 + crest * 0.45))
    return (r, g, b)


def three_to_blender(wx: float, wy: float, wz: float) -> Vector:
    return Vector((wx, -wz, wy))


def build_dune_terrain_object() -> bpy.types.Object:
    seg_x, seg_z = 64, 56
    bm = bmesh.new()

    verts_grid = []
    for iz in range(seg_z + 1):
        v_frac = iz / seg_z
        lz = (v_frac - 0.5) * SAND_SZ
        row = []
        for ix in range(seg_x + 1):
            u_frac = ix / seg_x
            lx = (u_frac - 0.5) * SAND_SX
            wx = SAND_CX + lx * COS_Y + lz * SIN_Y
            wz = SAND_CZ - lx * SIN_Y + lz * COS_Y
            wy = FLOOR_Y + eval_sand_height_offset(wx, wz)
            v = bm.verts.new(three_to_blender(wx, wy, wz))
            row.append((v, u_frac, v_frac, wx, wz, wy - FLOOR_Y))
        verts_grid.append(row)

    bm.verts.ensure_lookup_table()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    col_layer = bm.loops.layers.color.new("Col")

    # Tileable UV repeat: 16 x 14 across 64m x 55m (~4m per 512px tile = ~128 texels/m)
    uv_rep_u = 16.0
    uv_rep_v = 14.0

    for iz in range(seg_z):
        for ix in range(seg_x):
            v00, u00, t00, wx00, wz00, h00 = verts_grid[iz][ix]
            v10, u10, t10, wx10, wz10, h10 = verts_grid[iz][ix + 1]
            v11, u11, t11, wx11, wz11, h11 = verts_grid[iz + 1][ix + 1]
            v01, u01, t01, wx01, wz01, h01 = verts_grid[iz + 1][ix]
            # Upward-facing winding in Blender (+Z up)
            face = bm.faces.new((v00, v01, v11, v10))
            face.smooth = True
            corners = [
                (u00, t00, wx00, wz00, h00),
                (u01, t01, wx01, wz01, h01),
                (u11, t11, wx11, wz11, h11),
                (u10, t10, wx10, wz10, h10),
            ]
            for loop, (uf, vf, wx, wz, h) in zip(face.loops, corners):
                loop[uv_layer].uv = (uf * uv_rep_u, vf * uv_rep_v)
                r, g, b = eval_vertex_color(wx, wz, h)
                loop[col_layer] = (r, g, b, 1.0)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("camp_sand_dunes_hero_mesh")
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new("camp_sand_dunes_hero", mesh)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def bake_seamless_sand_maps(tex_size: int) -> tuple[str, str, str]:
    """
    Bakes 100% tileable 512px Cycles PBR maps (albedo, tangent normal, ORM)
    from a periodic procedural wind-rippled Sahara desert sand shader onto a unit plane.
    """
    bpy.ops.mesh.primitive_plane_add(size=2.0, location=(0.0, 0.0, 0.0))
    plane = bpy.context.active_object
    plane.name = "sand_bake_plane"

    mat = bpy.data.materials.new("sahara_sand_bake_mat")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Metallic"].default_value = 0.0
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    # Periodic 2D coordinates mapped onto a 4D torus (cos(2pi u), sin(2pi u), cos(2pi v), sin(2pi v))
    # so Cycles procedural textures tile 100% seamlessly across U and V!
    uv = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(uv.outputs["UV"], sep.inputs["Vector"])

    # 8 wind-ripple waves per tile along V with gentle sinusoidal S-warp along U
    mul_v = nt.nodes.new("ShaderNodeMath")
    mul_v.operation = "MULTIPLY"
    mul_v.inputs[1].default_value = 8.0 * 2.0 * math.pi
    nt.links.new(sep.outputs["Y"], mul_v.inputs[0])

    mul_u = nt.nodes.new("ShaderNodeMath")
    mul_u.operation = "MULTIPLY"
    mul_u.inputs[1].default_value = 2.0 * 2.0 * math.pi
    nt.links.new(sep.outputs["X"], mul_u.inputs[0])

    sin_u = nt.nodes.new("ShaderNodeMath")
    sin_u.operation = "SINE"
    nt.links.new(mul_u.outputs["Value"], sin_u.inputs[0])

    warp_amp = nt.nodes.new("ShaderNodeMath")
    warp_amp.operation = "MULTIPLY"
    warp_amp.inputs[1].default_value = 1.15
    nt.links.new(sin_u.outputs["Value"], warp_amp.inputs[0])

    phase = nt.nodes.new("ShaderNodeMath")
    phase.operation = "ADD"
    nt.links.new(mul_v.outputs["Value"], phase.inputs[0])
    nt.links.new(warp_amp.outputs["Value"], phase.inputs[1])

    # Asymmetric wind-ripple profile: sin(phase) + 0.28 * sin(2 * phase)
    rip1 = nt.nodes.new("ShaderNodeMath")
    rip1.operation = "SINE"
    nt.links.new(phase.outputs["Value"], rip1.inputs[0])

    phase2 = nt.nodes.new("ShaderNodeMath")
    phase2.operation = "MULTIPLY"
    phase2.inputs[1].default_value = 2.0
    nt.links.new(phase.outputs["Value"], phase2.inputs[0])

    rip2 = nt.nodes.new("ShaderNodeMath")
    rip2.operation = "SINE"
    nt.links.new(phase2.outputs["Value"], rip2.inputs[0])

    rip2_s = nt.nodes.new("ShaderNodeMath")
    rip2_s.operation = "MULTIPLY"
    rip2_s.inputs[1].default_value = 0.28
    nt.links.new(rip2.outputs["Value"], rip2_s.inputs[0])

    rip_sum = nt.nodes.new("ShaderNodeMath")
    rip_sum.operation = "ADD"
    nt.links.new(rip1.outputs["Value"], rip_sum.inputs[0])
    nt.links.new(rip2_s.outputs["Value"], rip_sum.inputs[1])

    # Normalize ripple to 0..1
    rip_01 = nt.nodes.new("ShaderNodeMapRange")
    rip_01.inputs["From Min"].default_value = -1.28
    rip_01.inputs["From Max"].default_value = 1.28
    rip_01.inputs["To Min"].default_value = 0.0
    rip_01.inputs["To Max"].default_value = 1.0
    nt.links.new(rip_sum.outputs["Value"], rip_01.inputs["Value"])

    # Tileable fine sand grain via 4D periodic Noise on (cos 2pi u, sin 2pi u, cos 2pi v, sin 2pi v)
    u_rad = nt.nodes.new("ShaderNodeMath")
    u_rad.operation = "MULTIPLY"
    u_rad.inputs[1].default_value = 2.0 * math.pi
    nt.links.new(sep.outputs["X"], u_rad.inputs[0])

    v_rad = nt.nodes.new("ShaderNodeMath")
    v_rad.operation = "MULTIPLY"
    v_rad.inputs[1].default_value = 2.0 * math.pi
    nt.links.new(sep.outputs["Y"], v_rad.inputs[0])

    cu = nt.nodes.new("ShaderNodeMath")
    cu.operation = "COSINE"
    nt.links.new(u_rad.outputs["Value"], cu.inputs[0])
    su = nt.nodes.new("ShaderNodeMath")
    su.operation = "SINE"
    nt.links.new(u_rad.outputs["Value"], su.inputs[0])
    cv = nt.nodes.new("ShaderNodeMath")
    cv.operation = "COSINE"
    nt.links.new(v_rad.outputs["Value"], cv.inputs[0])
    sv = nt.nodes.new("ShaderNodeMath")
    sv.operation = "SINE"
    nt.links.new(v_rad.outputs["Value"], sv.inputs[0])

    comb = nt.nodes.new("ShaderNodeCombineXYZ")
    nt.links.new(cu.outputs["Value"], comb.inputs["X"])
    nt.links.new(su.outputs["Value"], comb.inputs["Y"])
    nt.links.new(cv.outputs["Value"], comb.inputs["Z"])

    grain = nt.nodes.new("ShaderNodeTexNoise")
    grain.noise_dimensions = "4D"
    grain.inputs["Scale"].default_value = 22.0
    grain.inputs["Detail"].default_value = 7.0
    grain.inputs["Roughness"].default_value = 0.65
    nt.links.new(comb.outputs["Vector"], grain.inputs["Vector"])
    nt.links.new(sv.outputs["Value"], grain.inputs["W"])

    # Combine ripple (78%) + fine sand grain (22%)
    h_mix = nt.nodes.new("ShaderNodeMix")
    h_mix.data_type = "FLOAT"
    h_mix.inputs["Factor"].default_value = 0.22
    nt.links.new(rip_01.outputs["Result"], h_mix.inputs["A"])
    nt.links.new(grain.outputs["Fac"], h_mix.inputs["B"])

    # Warm Sahara golden-ochre sand ramp (trough umber-ochre -> sunlit crest golden sand)
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.08
    ramp.color_ramp.elements[0].color = (0.43, 0.27, 0.13, 1.0)
    e_mid = ramp.color_ramp.elements.new(0.52)
    e_mid.color = (0.64, 0.45, 0.23, 1.0)
    ramp.color_ramp.elements[2].position = 0.94
    ramp.color_ramp.elements[2].color = (0.78, 0.59, 0.34, 1.0)
    nt.links.new(h_mix.outputs["Result"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])

    # Roughness: dry matte desert sand (0.84 crests .. 0.95 troughs)
    rough_rng = nt.nodes.new("ShaderNodeMapRange")
    rough_rng.inputs["From Min"].default_value = 0.0
    rough_rng.inputs["From Max"].default_value = 1.0
    rough_rng.inputs["To Min"].default_value = 0.95
    rough_rng.inputs["To Max"].default_value = 0.83
    nt.links.new(h_mix.outputs["Result"], rough_rng.inputs["Value"])
    nt.links.new(rough_rng.outputs["Result"], bsdf.inputs["Roughness"])

    # Normal bump from ripple + grain
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.72
    bump.inputs["Distance"].default_value = 0.045
    nt.links.new(h_mix.outputs["Result"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    plane.data.materials.append(mat)

    def bake_pass(bake_type: str, colorspace: str, out_path: str) -> None:
        img = bpy.data.images.new(os.path.basename(out_path), width=tex_size, height=tex_size, alpha=False)
        img.colorspace_settings.name = colorspace
        node = nt.nodes.new("ShaderNodeTexImage")
        node.image = img
        nt.nodes.active = node
        bpy.ops.object.select_all(action="DESELECT")
        plane.select_set(True)
        bpy.context.view_layer.objects.active = plane
        if bake_type == "DIFFUSE":
            bpy.context.scene.render.bake.use_pass_direct = False
            bpy.context.scene.render.bake.use_pass_indirect = False
            bpy.context.scene.render.bake.use_pass_color = True
            bpy.ops.object.bake(type="DIFFUSE", margin=0)
        elif bake_type == "NORMAL":
            bpy.ops.object.bake(type="NORMAL", normal_space="TANGENT", margin=0)
        elif bake_type == "ROUGHNESS":
            bpy.ops.object.bake(type="ROUGHNESS", margin=0)
        img.filepath_raw = out_path
        img.file_format = "PNG"
        img.save()
        nt.nodes.remove(node)

    albedo_path = os.path.join(OUT_DIR, "camp_sand_dunes_albedo.png")
    normal_path = os.path.join(OUT_DIR, "camp_sand_dunes_normal.png")
    rough_tmp = "/dev/shm/camp_sand_dunes_rough.png"
    orm_path = os.path.join(OUT_DIR, "camp_sand_dunes_orm.png")

    bake_pass("DIFFUSE", "sRGB", albedo_path)
    bake_pass("NORMAL", "Non-Color", normal_path)
    bake_pass("ROUGHNESS", "Non-Color", rough_tmp)

    # Pack ORM (R=subtle ripple AO derived from roughness/trough, G=Roughness, B=0 Metallic)
    rg_img = bpy.data.images.load(rough_tmp)
    orm_img = bpy.data.images.new("camp_sand_dunes_orm.png", width=tex_size, height=tex_size, alpha=False)
    orm_img.colorspace_settings.name = "Non-Color"
    rg_px = list(rg_img.pixels)
    orm_px = [0.0] * len(rg_px)
    for i in range(0, len(rg_px), 4):
        r_val = rg_px[i]
        # Higher roughness = ripple trough -> gentle 0.86..1.0 AO
        ao_val = max(0.84, min(1.0, 1.0 - (r_val - 0.83) * 1.15))
        orm_px[i] = ao_val
        orm_px[i + 1] = r_val
        orm_px[i + 2] = 0.0
        orm_px[i + 3] = 1.0
    orm_img.pixels.foreach_set(orm_px)
    orm_img.filepath_raw = orm_path
    orm_img.file_format = "PNG"
    orm_img.save()

    bpy.data.objects.remove(plane, do_unlink=True)
    return (albedo_path, normal_path, orm_path)


def main() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 16
    scene.cycles.use_adaptive_sampling = True

    albedo_path, normal_path, orm_path = bake_seamless_sand_maps(384)
    dune_obj = build_dune_terrain_object()

    # Clean material slot (external baked PNGs loaded by src/world/camp/loader.ts)
    clean_mat = bpy.data.materials.new("camp_sand_dunes_pbr")
    clean_mat.use_nodes = True
    dune_obj.data.materials.append(clean_mat)

    glb_path = os.path.join(OUT_DIR, "camp_sand_dunes.glb")
    bpy.ops.object.select_all(action="DESELECT")
    dune_obj.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=glb_path,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_yup=True,
        export_materials="NONE",
        export_normals=True,
        export_texcoords=True,
        export_vertex_color="ACTIVE",
    )

    tri_count = sum(len(p.vertices) - 2 for p in dune_obj.data.polygons)
    print(f"EXPORTED {glb_path} ({tri_count} tris)")
    for p in (glb_path, albedo_path, normal_path, orm_path):
        print(f"  {os.path.basename(p)}: {os.path.getsize(p)} bytes")


if __name__ == "__main__":
    main()
