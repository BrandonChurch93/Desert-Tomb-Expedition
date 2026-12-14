"""
Build Dig Camp red sandstone cliffs (camp.red-rock-cliffs) in Blender 4.2 LTS.

Generates:
  public/assets/camp/camp_red_rock_cliffs.glb        (all 6 layered red sandstone cliff masses, 1 draw call)
  public/assets/camp/camp_red_rock_cliffs_albedo.png (384x384 seamless Cycles-baked sedimentary strata albedo)
  public/assets/camp/camp_red_rock_cliffs_normal.png (384x384 seamless Cycles-baked tangent-space normal)
  public/assets/camp/camp_red_rock_cliffs_orm.png    (384x384 seamless Cycles-baked AO/Roughness/Metallic)

Matches CAMP_CLIFFS layout solids[1..6] in src/world/camp/spec.ts and preserves
the canyon mouth clearance, rounded vertical mouth corners, terraced mesa skyline,
and central massif height (>20 m) verified by camp.test.ts.

Run headless:
  blender --background --python pipeline/blender/camp/build_red_rock_cliffs.py
"""

import math
import os
import bmesh
import bpy
from mathutils import Vector

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
OUT_DIR = os.path.join(REPO_ROOT, "public", "assets", "camp")
os.makedirs(OUT_DIR, exist_ok=True)

GLB_PATH = os.path.join(OUT_DIR, "camp_red_rock_cliffs.glb")
ALBEDO_PATH = os.path.join(OUT_DIR, "camp_red_rock_cliffs_albedo.png")
NORMAL_PATH = os.path.join(OUT_DIR, "camp_red_rock_cliffs_normal.png")
ORM_PATH = os.path.join(OUT_DIR, "camp_red_rock_cliffs_orm.png")

FLOOR_LEVEL = -1.2
NEAR_WALL_UV_SPAN = 18.5
TEX_SIZE = 384

# Exact CAMP_CLIFFS from src/world/camp/spec.ts + effSy heights & deterministic phases
CLIFF_SPECS = [
    {
        "id": "cliff_straight_left",
        "centre": (-16.25, 13.8, 16.0),
        "size": (30.0, 30.0, 12.0),
        "eff_sy": 16.5,
        "turn_y_deg": 0.0,
        "seg": (10, 10, 4),
        "phase": 1.15,
    },
    {
        "id": "cliff_straight_right",
        "centre": (7.575, 13.8, 16.0),
        "size": (12.65, 30.0, 12.0),
        "eff_sy": 13.8,
        "turn_y_deg": 0.0,
        "seg": (8, 10, 4),
        "phase": 2.41,
    },
    {
        "id": "cliff_bent_left",
        "centre": (-12.051, 13.7, 34.864),
        "size": (32.0, 29.8, 8.75),
        "eff_sy": 14.8,
        "turn_y_deg": 35.0,
        "seg": (26, 16, 8),
        "phase": 3.72,
    },
    {
        "id": "cliff_bent_right",
        "centre": (16.539, 13.7, 15.546),
        "size": (32.0, 29.8, 7.6),
        "eff_sy": 14.8,
        "turn_y_deg": 35.0,
        "seg": (26, 16, 8),
        "phase": 4.88,
    },
    {
        "id": "cliff_bend_fill_1",
        "centre": (-16.345, 13.6, 27.0),
        "size": (29.81, 29.6, 10.0),
        "eff_sy": 23.1,
        "turn_y_deg": 0.0,
        "seg": (14, 12, 6),
        "phase": 0.64,
    },
    {
        "id": "cliff_bend_fill_2",
        "centre": (-24.125, 13.6, 36.25),
        "size": (14.25, 29.6, 8.5),
        "eff_sy": 14.4,
        "turn_y_deg": 0.0,
        "seg": (10, 10, 5),
        "phase": 5.31,
    },
]


def clamp(v: float, lo: float, hi: float) -> float:
    return lo if v < lo else (hi if v > hi else v)


def smoothstep(e0: float, e1: float, x: float) -> float:
    if e0 == e1:
        return 0.0
    t = clamp((x - e0) / (e1 - e0), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def add_subdivided_box_to_bmesh(bm, spec):
    """Build one sculpted cliff mass directly in world space and append into bm."""
    cid = spec["id"]
    cx, _, cz = spec["centre"]
    sx, _, sz = spec["size"]
    eff_sy = spec["eff_sy"]
    eff_cy = FLOOR_LEVEL + eff_sy * 0.5
    seg_x, seg_y, seg_z = spec["seg"]
    phase = spec["phase"]
    rad_y = math.radians(spec["turn_y_deg"])
    cos_y = math.cos(rad_y)
    sin_y = math.sin(rad_y)

    is_visible_mouth = cid in ("cliff_bent_left", "cliff_bent_right")
    is_interior_gorge = cid in (
        "cliff_bend_fill_1",
        "cliff_bend_fill_2",
        "cliff_straight_left",
        "cliff_straight_right",
    )

    uv_layer = bm.loops.layers.uv.verify()
    col_layer = bm.loops.layers.color.verify()

    def sculpt_point(x: float, y: float, z: float, onx: float, ony: float, onz: float):
        h_norm = (y + eff_sy * 0.5) / eff_sy
        u_along = (x + sx * 0.5) / sx

        pillar_a = math.sin(x * 0.42 + math.sin(y * 0.14 + phase) * 0.55 + phase) * 0.5 + 0.5
        pillar_b = math.sin(x * 0.88 - y * 0.09 + z * 0.24 + phase * 1.7) * 0.5 + 0.5
        diag_facet = math.sin(x * 1.45 + y * 0.48 - z * 0.36 + phase * 2.3) * 0.5 + 0.5
        buttress = pillar_a * 0.52 + pillar_b * 0.32 + diag_facet * 0.16

        strata_warp = (
            math.sin(x * 0.17 + phase) * 0.045
            + math.cos(x * 0.41 - z * 0.23 + phase) * 0.025
        )
        h_warped = h_norm + strata_warp
        shelf_a = math.sin(h_warped * 7.5 * math.pi + math.sin(h_warped * 3.2 * math.pi) * 0.9) * 0.5 + 0.5
        shelf_b = math.sin(h_warped * 17.0 * math.pi + math.cos(x * 0.29) * 1.1) * 0.5 + 0.5
        strata_ledge = smoothstep(0.22, 0.78, shelf_a) * 0.68 + shelf_b * 0.32

        crack_a = abs(math.sin(x * 0.44 + math.sin(y * 0.24 + phase) * 0.45 + phase * 1.3))
        crack_b = abs(math.sin(x * 0.95 - math.cos(y * 0.38 + phase) * 0.35 + phase * 2.1))
        crevice = min(1.0, ((1.0 - crack_a) ** 3.6) * 0.85 + ((1.0 - crack_b) ** 4.2) * 0.45)

        top_taper = 1.0 - smoothstep(0.42, 1.0, h_norm) * 0.16
        face_mask = 1.0 if is_interior_gorge else smoothstep(0.02, 0.14, h_norm)
        rim_smooth = 1.0 - smoothstep(0.76, 1.0, h_norm) * 0.72

        if cid == "cliff_bent_left":
            cheek_mask = smoothstep(0.92, 1.0, u_along)
        elif cid == "cliff_bent_right":
            cheek_mask = smoothstep(0.08, 0.0, u_along)
        else:
            cheek_mask = 0.0

        cheek_inset = 0.0
        cheek_crevice = 0.0
        cheek_strata = 0.0
        if cheek_mask > 0.0:
            z_edge = abs(z) / (sz * 0.5)
            z_interior = 1.0 - smoothstep(0.75, 1.0, z_edge)
            cheek_pillar = math.sin(z * 1.35 + math.sin(y * 0.24 + phase) * 0.55 + phase) * 0.5 + 0.5
            cheek_warp = math.sin(z * 0.42 + phase) * 0.025
            cheek_shelf = math.sin((h_norm + cheek_warp) * 8.5 * math.pi) * 0.5 + 0.5
            cheek_strata = smoothstep(0.22, 0.78, cheek_shelf)
            cheek_crevice = min(
                1.0,
                (1.0 - abs(math.sin(z * 1.45 - math.cos(y * 0.34 + phase) * 0.38 + phase * 1.7))) ** 3.2,
            )
            cheek_inset = (
                cheek_pillar * 0.004
                + cheek_strata * 0.004
                + cheek_crevice * 0.005 * rim_smooth
            ) * cheek_mask * z_interior

        inset_x = 1.0 - (strata_ledge * 0.030 + crevice * 0.042 * rim_smooth + cheek_inset) * face_mask
        inset_z = 1.0 - (buttress * 0.20 + strata_ledge * 0.095 + crevice * 0.22 * rim_smooth) * face_mask

        x *= top_taper * inset_x
        z *= top_taper * inset_z

        if is_visible_mouth and cheek_mask > 0.0 and z > 0.0:
            front_corner_z = smoothstep(sz * 0.08, sz * 0.5, z)
            corner_mask = cheek_mask * front_corner_z
            rock_wave = 0.85 + 0.15 * math.sin(y * 0.55 + phase)
            sign_x = 1.0 if cid == "cliff_bent_left" else -1.0
            x -= sign_x * corner_mask * 0.42 * rock_wave
            z -= corner_mask * 0.58 * rock_wave

        broad_ridge_a = math.sin(x * 0.22 + phase) * 0.5 + 0.5
        broad_ridge_b = math.sin(x * 0.44 + phase * 1.45) * 0.5 + 0.5
        mesa_shoulder = smoothstep(0.18, 0.84, broad_ridge_a * 0.65 + broad_ridge_b * 0.35)
        gentle_crevice_notch = min(1.0, (1.0 - crack_a) ** 2.0) * 0.65
        crest_drop = (1.0 - mesa_shoulder) * 2.15 + gentle_crevice_notch

        if cid == "cliff_bent_right":
            mid_terrace = smoothstep(0.56, 0.82, u_along) * 3.6
            far_drop = smoothstep(0.76, 0.98, u_along) * 5.2
            step_crag = (
                smoothstep(0.2, 0.8, math.sin(u_along * 10.5 + phase) * 0.5 + 0.5)
                * 1.05
                * smoothstep(0.45, 0.95, u_along)
            )
            crest_drop += mid_terrace + far_drop - step_crag
        elif cid == "cliff_bent_left":
            crest_drop += smoothstep(0.72, 0.98, u_along) * 2.1
        elif cid == "cliff_bend_fill_1":
            end_taper = smoothstep(0.32, 0.0, u_along) * 5.8 + smoothstep(0.68, 1.0, u_along) * 5.4
            z_edge_norm = abs(z) / (sz * 0.5)
            rim_round = smoothstep(0.45, 1.0, z_edge_norm) * smoothstep(0.58, 1.0, h_norm) * 1.4
            crest_drop += end_taper + rim_round
            upper_corner = (
                smoothstep(0.62, 1.0, h_norm)
                * smoothstep(0.65, 1.0, abs(u_along * 2.0 - 1.0))
                * smoothstep(0.50, 1.0, z_edge_norm)
            )
            x *= 1.0 - upper_corner * 0.09
            z *= 1.0 - upper_corner * 0.22
        elif cid == "cliff_bend_fill_2":
            crest_drop += smoothstep(0.55, 1.0, abs(u_along * 2.0 - 1.0)) * 2.2

        if h_norm > 0.30:
            y -= crest_drop * smoothstep(0.30, 1.0, h_norm)
        if is_visible_mouth and h_norm < 0.01:
            y -= 0.55

        # Uniform 1:1 metric box UVs
        if abs(onz) > 0.5:
            u = (x + sx * 0.5) / NEAR_WALL_UV_SPAN
            v = (y + eff_sy * 0.5) / NEAR_WALL_UV_SPAN
        elif abs(onx) > 0.5:
            u = (z + sz * 0.5) / NEAR_WALL_UV_SPAN
            v = (y + eff_sy * 0.5) / NEAR_WALL_UV_SPAN
        else:
            u = (x + sx * 0.5) / NEAR_WALL_UV_SPAN
            v = (z + sz * 0.5) / NEAR_WALL_UV_SPAN

        # Sculptural terracotta/ochre vertex shading (matches S01 sunlit ledges & deep umber clefts)
        strata_tint = 0.88 + strata_ledge * 0.20 - crevice * 0.26
        buttress_lift = 0.92 + buttress * 0.16
        height_lift = 0.78 + smoothstep(0.0, 0.88, h_norm) * 0.30
        if is_interior_gorge:
            height_lift *= 0.82
        cheek_shade = 1.0 - cheek_crevice * 0.18 * cheek_mask + cheek_strata * 0.06 * cheek_mask
        lum = clamp(strata_tint * buttress_lift * height_lift * cheek_shade, 0.38, 1.0)
        # Warm red-sandstone tint modulation (linear vertex color for glTF COLOR_0)
        vr = clamp(lum * 1.02, 0.0, 1.0)
        vg = clamp(lum * 0.96, 0.0, 1.0)
        vb = clamp(lum * 0.91, 0.0, 1.0)

        # Rotate around Three.js Y by turn_y_deg and translate to world (wx, wy, wz)
        wx = cx + x * cos_y + z * sin_y
        wy = eff_cy + y
        wz = cz - x * sin_y + z * cos_y

        # Three.js (wx, wy, wz) -> Blender (wx, -wz, wy) for export_yup=True
        return Vector((wx, -wz, wy)), (u, v), (vr, vg, vb, 1.0)

    def build_face_grid(nu, nv, point_fn, onx, ony, onz):
        grid_verts = []
        grid_uvs = []
        grid_cols = []
        for j in range(nv + 1):
            row_v = []
            row_uv = []
            row_c = []
            fv = j / nv
            for i in range(nu + 1):
                fu = i / nu
                lx, ly, lz = point_fn(fu, fv)
                pos, uv, col = sculpt_point(lx, ly, lz, onx, ony, onz)
                row_v.append(bm.verts.new(pos))
                row_uv.append(uv)
                row_c.append(col)
            grid_verts.append(row_v)
            grid_uvs.append(row_uv)
            grid_cols.append(row_c)

        for j in range(nv):
            for i in range(nu):
                v00 = grid_verts[j][i]
                v10 = grid_verts[j][i + 1]
                v11 = grid_verts[j + 1][i + 1]
                v01 = grid_verts[j + 1][i]
                try:
                    face = bm.faces.new((v00, v10, v11, v01))
                except ValueError:
                    continue
                face.smooth = True
                uvs = (grid_uvs[j][i], grid_uvs[j][i + 1], grid_uvs[j + 1][i + 1], grid_uvs[j + 1][i])
                cols = (grid_cols[j][i], grid_cols[j][i + 1], grid_cols[j + 1][i + 1], grid_cols[j + 1][i])
                for loop, uv, col in zip(face.loops, uvs, cols):
                    loop[uv_layer].uv = uv
                    loop[col_layer] = col

    hx, hy, hz = sx * 0.5, eff_sy * 0.5, sz * 0.5
    # +Z front face (camp-facing)
    build_face_grid(seg_x, seg_y, lambda u, v: (-hx + u * sx, -hy + v * eff_sy, hz), 0.0, 0.0, 1.0)
    # -Z back face
    build_face_grid(seg_x, seg_y, lambda u, v: (hx - u * sx, -hy + v * eff_sy, -hz), 0.0, 0.0, -1.0)
    # +X right cheek
    build_face_grid(seg_z, seg_y, lambda u, v: (hx, -hy + v * eff_sy, hz - u * sz), 1.0, 0.0, 0.0)
    # -X left cheek
    build_face_grid(seg_z, seg_y, lambda u, v: (-hx, -hy + v * eff_sy, -hz + u * sz), -1.0, 0.0, 0.0)
    # +Y top mesa cap
    build_face_grid(seg_x, seg_z, lambda u, v: (-hx + u * sx, hy, hz - v * sz), 0.0, 1.0, 0.0)
    # Bottom omitted (buried below sand floor -1.2 m, saves ~15% triangles & GLB bytes)


def build_cliffs_object():
    bm = bmesh.new()
    for spec in CLIFF_SPECS:
        add_subdivided_box_to_bmesh(bm, spec)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("camp_red_rock_cliffs_mesh")
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new("camp_red_rock_cliffs", mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def bake_sandstone_strata_maps():
    """Bake seamless 384x384 red sandstone sedimentary strata Albedo, Normal, and ORM via Cycles CPU."""
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 12
    scene.cycles.use_denoising = False

    # Build a flat 1x1 baking plane mapped to UV [0, 1]x[0, 1]
    bpy.ops.mesh.primitive_plane_add(size=1.0, location=(0.0, 0.0, 0.0))
    plane = bpy.context.active_object
    plane.name = "bake_strata_plane"
    for loop in plane.data.loops:
        v = plane.data.vertices[loop.vertex_index].co
        plane.data.uv_layers.active.data[loop.index].uv = (v.x + 0.5, v.y + 0.5)

    mat = bpy.data.materials.new("sandstone_strata_bake_mat")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    # Seamless 4D torus-projected UV coordinates so horizontal strata wrap seamlessly in U and V
    tex_coord = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tex_coord.outputs["UV"], sep.inputs["Vector"])

    # Tileable sinusoidal warp for sedimentary bedding lines
    def add_math(op, a=None, b=None):
        n = nt.nodes.new("ShaderNodeMath")
        n.operation = op
        if isinstance(a, (int, float)):
            n.inputs[0].default_value = a
        elif a is not None:
            nt.links.new(a, n.inputs[0])
        if isinstance(b, (int, float)):
            n.inputs[1].default_value = b
        elif b is not None:
            nt.links.new(b, n.inputs[1])
        return n.outputs["Value"]

    two_pi = 2.0 * math.pi
    u_ang = add_math("MULTIPLY", sep.outputs["X"], two_pi)
    v_ang = add_math("MULTIPLY", sep.outputs["Y"], two_pi)

    # Torus coordinates for seamless 3D noise (approximate via cos/sin U, V)
    cos_u = add_math("COSINE", u_ang)
    sin_u = add_math("SINE", u_ang)
    cos_v = add_math("COSINE", v_ang)
    sin_v = add_math("SINE", v_ang)

    comb_a = nt.nodes.new("ShaderNodeCombineXYZ")
    nt.links.new(cos_u, comb_a.inputs["X"])
    nt.links.new(sin_u, comb_a.inputs["Y"])
    nt.links.new(cos_v, comb_a.inputs["Z"])

    comb_b = nt.nodes.new("ShaderNodeCombineXYZ")
    nt.links.new(sin_v, comb_b.inputs["X"])
    nt.links.new(cos_u, comb_b.inputs["Y"])
    nt.links.new(sin_u, comb_b.inputs["Z"])

    noise_warp = nt.nodes.new("ShaderNodeTexNoise")
    noise_warp.inputs["Scale"].default_value = 1.6
    noise_warp.inputs["Detail"].default_value = 5.0
    noise_warp.inputs["Roughness"].default_value = 0.58
    nt.links.new(comb_a.outputs["Vector"], noise_warp.inputs["Vector"])

    noise_grain = nt.nodes.new("ShaderNodeTexNoise")
    noise_grain.inputs["Scale"].default_value = 8.5
    noise_grain.inputs["Detail"].default_value = 8.0
    noise_grain.inputs["Roughness"].default_value = 0.68
    nt.links.new(comb_b.outputs["Vector"], noise_grain.inputs["Vector"])

    # Horizontal sedimentary strata bands (6 major beds + 14 fine laminations)
    warp_amt = add_math("MULTIPLY", add_math("SUBTRACT", noise_warp.outputs["Fac"], 0.5), 0.38)
    v_warped = add_math("ADD", sep.outputs["Y"], warp_amt)
    band_major = add_math("SINE", add_math("MULTIPLY", v_warped, two_pi * 6.0))
    band_minor = add_math("SINE", add_math("MULTIPLY", v_warped, two_pi * 15.0))
    strata_raw = add_math(
        "ADD",
        add_math("MULTIPLY", add_math("ADD", add_math("MULTIPLY", band_major, 0.5), 0.5), 0.62),
        add_math("MULTIPLY", add_math("ADD", add_math("MULTIPLY", band_minor, 0.5), 0.5), 0.38),
    )

    # Mix fine desert sandstone grain with horizontal strata
    strata_grain = add_math(
        "ADD",
        add_math("MULTIPLY", strata_raw, 0.72),
        add_math("MULTIPLY", noise_grain.outputs["Fac"], 0.28),
    )

    # Petra / Wadi Rum terracotta-ochre red sandstone color ramp
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    elems = ramp.color_ramp.elements
    elems[0].position = 0.14
    elems[0].color = (0.31, 0.125, 0.068, 1.0)  # deep iron-oxide cleft
    elems[1].position = 0.88
    elems[1].color = (0.76, 0.43, 0.23, 1.0)    # sunlit ochre sandstone shelf
    e1 = ramp.color_ramp.elements.new(0.42)
    e1.color = (0.50, 0.22, 0.115, 1.0)         # rich red-terracotta bed
    e2 = ramp.color_ramp.elements.new(0.66)
    e2.color = (0.64, 0.33, 0.175, 1.0)         # warm desert sandstone
    nt.links.new(strata_grain, ramp.inputs["Fac"])

    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])

    # Roughness: 0.84 on smoother worn ledges, 0.96 in pitted clefts
    rough_map = nt.nodes.new("ShaderNodeMapRange")
    rough_map.inputs["From Min"].default_value = 0.15
    rough_map.inputs["From Max"].default_value = 0.85
    rough_map.inputs["To Min"].default_value = 0.96
    rough_map.inputs["To Max"].default_value = 0.84
    nt.links.new(strata_grain, rough_map.inputs["Value"])
    nt.links.new(rough_map.outputs["Result"], bsdf.inputs["Roughness"])
    bsdf.inputs["Metallic"].default_value = 0.02

    # Bump for tangent-space normal bake
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.75
    bump.inputs["Distance"].default_value = 0.08
    nt.links.new(strata_grain, bump.inputs["Height"])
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

    img_alb = bake_to_image("cliff_albedo", "DIFFUSE", "sRGB", ALBEDO_PATH)
    bake_to_image("cliff_normal", "NORMAL", "Non-Color", NORMAL_PATH)
    img_rgh = bake_to_image("cliff_rough_tmp", "ROUGHNESS", "Non-Color", ORM_PATH)

    # Pack ORM using Blender's built-in numpy: R = AO, G = Roughness, B = Metallic (0.02)
    import numpy as np

    alb = np.array(img_alb.pixels[:], dtype=np.float32).reshape((TEX_SIZE, TEX_SIZE, 4))
    rgh = np.array(img_rgh.pixels[:], dtype=np.float32).reshape((TEX_SIZE, TEX_SIZE, 4))
    lum = 0.299 * alb[..., 0] + 0.587 * alb[..., 1] + 0.114 * alb[..., 2]
    ao = np.clip(0.55 + lum * 0.65, 0.45, 1.0)
    orm = np.ones((TEX_SIZE, TEX_SIZE, 4), dtype=np.float32)
    orm[..., 0] = ao
    orm[..., 1] = rgh[..., 0]
    orm[..., 2] = 0.02
    orm_img = bpy.data.images.new("cliff_orm", width=TEX_SIZE, height=TEX_SIZE, alpha=False)
    orm_img.colorspace_settings.name = "Non-Color"
    orm_img.pixels.foreach_set(orm.ravel())
    orm_img.filepath_raw = ORM_PATH
    orm_img.file_format = "PNG"
    orm_img.save()

    bpy.data.objects.remove(plane, do_unlink=True)


def export_cliffs_glb(obj):
    mat = bpy.data.materials.new("camp_red_rock_cliffs_mat")
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = (0.62, 0.31, 0.16, 1.0)
        bsdf.inputs["Roughness"].default_value = 0.92
        bsdf.inputs["Metallic"].default_value = 0.02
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
        export_attributes=True,
        export_materials="EXPORT",
    )


def main():
    clear_scene()
    bake_sandstone_strata_maps()
    obj = build_cliffs_object()
    export_cliffs_glb(obj)

    tri_count = sum(len(p.vertices) - 2 for p in obj.data.polygons)
    sizes = {
        os.path.basename(p): os.path.getsize(p)
        for p in (GLB_PATH, ALBEDO_PATH, NORMAL_PATH, ORM_PATH)
    }
    total = sum(sizes.values())
    print(f"BUILT camp_red_rock_cliffs: {tri_count} tris, total={total} B ({total/1e6:.3f} MB)")
    for k, v in sizes.items():
        print(f"  {k}: {v} B")


if __name__ == "__main__":
    main()
