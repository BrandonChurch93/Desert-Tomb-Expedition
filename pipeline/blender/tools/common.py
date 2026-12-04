"""Shared Blender 4.5 helpers for building, UV-unwrapping, baking 1024x1024 PBR maps,
and exporting Hero Interactive Tools (torch, prybar, disc) to glTF (.glb).
"""

import json
import math
import os
import bpy
import bmesh
import numpy as np
from mathutils import Matrix, Vector


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def ensure_dir(path: str):
    os.makedirs(path, exist_ok=True)


def set_smooth_by_angle(obj, angle_deg: float = 38.0):
    """Shade smooth with sharp edges above angle_deg (Blender 4.5 compatible)."""
    mesh = obj.data
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bm.edges.ensure_lookup_table()
    bm.faces.ensure_lookup_table()
    thresh = math.radians(angle_deg)
    for f in bm.faces:
        f.smooth = True
    for e in bm.edges:
        if len(e.link_faces) == 2:
            ang = e.calc_face_angle(0.0)
            e.smooth = ang < thresh
        else:
            e.smooth = False
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()


def add_lofted_tube(
    bm: bmesh.types.BMesh,
    points,
    radii,
    sides: int = 12,
    cap_start: bool = True,
    cap_end: bool = True,
    mat_idx: int = 0,
    scale_uv_xy=None,
    aspect_xy=None,
):
    """Create a smooth parallel-transport lofted tube along 3D points with per-ring radius.
    Optional aspect_xy: list of (sx, sy) per point to flatten into oval/chisel cross-sections.
    """
    n = len(points)
    pts = [Vector(p) for p in points]
    tangents = []
    for i in range(n):
        if i == 0:
            t = pts[1] - pts[0]
        elif i == n - 1:
            t = pts[-1] - pts[-2]
        else:
            t = pts[i + 1] - pts[i - 1]
        if t.length < 1e-8:
            t = Vector((0, 0, 1))
        tangents.append(t.normalized())

    # Initial frame
    t0 = tangents[0]
    ref = Vector((1, 0, 0)) if abs(t0.x) < 0.85 else Vector((0, 1, 0))
    u = ref.cross(t0).normalized()
    v = t0.cross(u).normalized()

    rings = []
    for i in range(n):
        ti = tangents[i]
        if i > 0:
            rot = tangents[i - 1].rotation_difference(ti)
            u = (rot @ u).normalized()
            v = ti.cross(u).normalized()
        r = radii[i]
        sx, sy = (1.0, 1.0) if aspect_xy is None else aspect_xy[i]
        ring = []
        for s in range(sides):
            ang = (2.0 * math.pi * s) / sides
            offset = u * (math.cos(ang) * r * sx) + v * (math.sin(ang) * r * sy)
            ring.append(bm.verts.new(pts[i] + offset))
        rings.append(ring)

    faces = []
    for i in range(n - 1):
        r0, r1 = rings[i], rings[i + 1]
        for s in range(sides):
            sn = (s + 1) % sides
            f = bm.faces.new((r0[s], r0[sn], r1[sn], r1[s]))
            f.material_index = mat_idx
            faces.append(f)

    if cap_start:
        f = bm.faces.new(list(reversed(rings[0])))
        f.material_index = mat_idx
        faces.append(f)
    if cap_end:
        f = bm.faces.new(rings[-1])
        f.material_index = mat_idx
        faces.append(f)
    return rings, faces


def add_lathe(
    bm: bmesh.types.BMesh,
    profile_rz,
    sides: int = 24,
    axis: str = "Z",
    cap_start: bool = True,
    cap_end: bool = True,
    mat_idx: int = 0,
    offset=(0.0, 0.0, 0.0),
):
    """Revolve a list of (radius, axial_coord) around Z or Y axis."""
    ox, oy, oz = offset
    rings = []
    for r, z in profile_rz:
        ring = []
        for s in range(sides):
            ang = (2.0 * math.pi * s) / sides
            c, sn = math.cos(ang) * r, math.sin(ang) * r
            if axis == "Z":
                v = bm.verts.new((ox + c, oy + sn, oz + z))
            elif axis == "Y":
                v = bm.verts.new((ox + c, oy + z, oz + sn))
            else:
                v = bm.verts.new((ox + z, oy + c, oz + sn))
            ring.append(v)
        rings.append(ring)

    faces = []
    for i in range(len(rings) - 1):
        r0, r1 = rings[i], rings[i + 1]
        for s in range(sides):
            sn = (s + 1) % sides
            f = bm.faces.new((r0[s], r0[sn], r1[sn], r1[s]))
            f.material_index = mat_idx
            faces.append(f)

    if cap_start and profile_rz[0][0] > 1e-6:
        f = bm.faces.new(list(reversed(rings[0])))
        f.material_index = mat_idx
        faces.append(f)
    if cap_end and profile_rz[-1][0] > 1e-6:
        f = bm.faces.new(rings[-1])
        f.material_index = mat_idx
        faces.append(f)
    return rings, faces


def add_box(bm: bmesh.types.BMesh, size, matrix: Matrix, mat_idx: int = 0):
    """Add a transformed box to bmesh with material_index."""
    sx, sy, sz = size
    scale_m = Matrix.Diagonal((sx, sy, sz, 1.0))
    res = bmesh.ops.create_cube(bm, size=1.0, matrix=matrix @ scale_m)
    verts = set(res["verts"])
    for f in bm.faces:
        if all(v in verts for v in f.verts):
            f.material_index = mat_idx
    return res["verts"]


def add_uv_sphere(bm: bmesh.types.BMesh, radius: float, segs: int, rings: int, matrix: Matrix, mat_idx: int = 0):
    res = bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings, radius=radius, matrix=matrix)
    verts = set(res["verts"])
    for f in bm.faces:
        if all(v in verts for v in f.verts):
            f.material_index = mat_idx
    return res["verts"]


def add_torus(
    bm: bmesh.types.BMesh,
    major_r: float,
    minor_r: float,
    major_segs: int,
    minor_segs: int,
    matrix: Matrix,
    mat_idx: int = 0,
):
    """Create a torus in XY plane transformed by matrix."""
    rings = []
    for i in range(major_segs):
        theta = (2.0 * math.pi * i) / major_segs
        ct, st = math.cos(theta), math.sin(theta)
        ring = []
        for j in range(minor_segs):
            phi = (2.0 * math.pi * j) / minor_segs
            cp, sp = math.cos(phi), math.sin(phi)
            x = (major_r + minor_r * cp) * ct
            y = (major_r + minor_r * cp) * st
            z = minor_r * sp
            ring.append(bm.verts.new(matrix @ Vector((x, y, z))))
        rings.append(ring)

    for i in range(major_segs):
        inext = (i + 1) % major_segs
        for j in range(minor_segs):
            jnext = (j + 1) % minor_segs
            f = bm.faces.new((rings[i][j], rings[inext][j], rings[inext][jnext], rings[i][jnext]))
            f.material_index = mat_idx


def smart_unwrap(obj, margin: float = 0.015, angle_limit_deg: float = 60.0):
    """Triangulate n-gons (for exact MikkTSpace tangents) and run clean Smart UV Project."""
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.quads_convert_to_tris(quad_method="BEAUTY", ngon_method="BEAUTY")
    bpy.ops.uv.smart_project(
        angle_limit=math.radians(angle_limit_deg),
        island_margin=margin,
        area_weight=0.0,
        correct_aspect=True,
        scale_to_bounds=False,
    )
    bpy.ops.uv.pack_islands(margin=margin)
    bpy.ops.object.mode_set(mode="OBJECT")
    obj.select_set(False)


def count_triangles(obj) -> tuple[int, int]:
    """Return (triangles, vertices) of evaluated mesh."""
    mesh = obj.data
    mesh.calc_loop_triangles()
    return len(mesh.loop_triangles), len(mesh.vertices)


def gltf_bbox_from_blender_obj(obj) -> dict:
    """Compute Three.js / glTF Y-up bounding box from Blender Z-up object: (X, Z, -Y)."""
    pts = [obj.matrix_world @ v.co for v in obj.data.vertices]
    gl_pts = [(p.x, p.z, -p.y) for p in pts]
    xs = [p[0] for p in gl_pts]
    ys = [p[1] for p in gl_pts]
    zs = [p[2] for p in gl_pts]
    bmin = [round(min(xs), 4), round(min(ys), 4), round(min(zs), 4)]
    bmax = [round(max(xs), 4), round(max(ys), 4), round(max(zs), 4)]
    size = [round(bmax[i] - bmin[i], 4) for i in range(3)]
    return {"min": bmin, "max": bmax, "size": size}


def setup_cycles_cpu(samples: int = 32):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = samples
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.02
    scene.cycles.use_denoising = False
    scene.cycles.max_bounces = 4
    scene.cycles.diffuse_bounces = 2
    scene.cycles.glossy_bounces = 2
    scene.render.bake.margin = 16
    scene.render.bake.margin_type = "EXTEND"
    scene.render.bake.use_clear = True
    # Ensure white world so AO bakes cleanly to [0, 1]
    if scene.world is None:
        w = bpy.data.worlds.new("BakeWorld")
        w.use_nodes = True
        bg = w.node_tree.nodes.get("Background")
        if bg:
            bg.inputs["Color"].default_value = (1.0, 1.0, 1.0, 1.0)
            bg.inputs["Strength"].default_value = 1.0
        scene.world = w
    if hasattr(scene.world, "light_settings"):
        scene.world.light_settings.distance = 0.08


def _add_bake_target_to_all_materials(obj, img):
    """Attach an active Image Texture node pointing to img in every material slot."""
    nodes_created = []
    for slot in obj.material_slots:
        mat = slot.material
        if not mat or not mat.use_nodes:
            continue
        nt = mat.node_tree
        node = nt.nodes.new("ShaderNodeTexImage")
        node.image = img
        for n in nt.nodes:
            n.select = False
        node.select = True
        nt.nodes.active = node
        nodes_created.append((nt, node))
    return nodes_created


def _remove_bake_nodes(nodes_created):
    for nt, node in nodes_created:
        nt.nodes.remove(node)


def _bake_scalar_socket_to_array(obj, size: int, socket_name: str, default_val: float) -> np.ndarray:
    """Temporarily wire a Principled BSDF socket (Roughness/Metallic) into an Emission shader,
    bake EMIT to a linear float image, and return (H, W) float32 array in [0, 1].
    """
    saved_links = []
    temp_nodes = []
    for slot in obj.material_slots:
        mat = slot.material
        if not mat or not mat.use_nodes:
            continue
        nt = mat.node_tree
        out_node = next((n for n in nt.nodes if n.type == "OUTPUT_MATERIAL"), None)
        bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
        if not out_node or not bsdf:
            continue
        orig_link = out_node.inputs["Surface"].links[0] if out_node.inputs["Surface"].links else None
        saved_links.append((nt, out_node, orig_link.from_socket if orig_link else None))

        emit = nt.nodes.new("ShaderNodeEmission")
        temp_nodes.append((nt, emit))
        sock = bsdf.inputs[socket_name]
        if sock.is_linked:
            src_sock = sock.links[0].from_socket
            nt.links.new(src_sock, emit.inputs["Color"])
        else:
            v = float(sock.default_value)
            emit.inputs["Color"].default_value = (v, v, v, 1.0)
        nt.links.new(emit.outputs["Emission"], out_node.inputs["Surface"])

    img = bpy.data.images.new(f"_bake_{socket_name}", width=size, height=size, alpha=False, float_buffer=True)
    img.colorspace_settings.name = "Non-Color"
    bake_nodes = _add_bake_target_to_all_materials(obj, img)

    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.bake(type="EMIT")
    obj.select_set(False)

    px = np.empty(size * size * 4, dtype=np.float32)
    img.pixels.foreach_get(px)
    arr = np.clip(px.reshape((size, size, 4))[:, :, 0], 0.0, 1.0).copy()

    _remove_bake_nodes(bake_nodes)
    bpy.data.images.remove(img)

    # Restore material outputs
    for nt, out_node, from_sock in saved_links:
        for l in list(out_node.inputs["Surface"].links):
            nt.links.remove(l)
        if from_sock:
            nt.links.new(from_sock, out_node.inputs["Surface"])
    for nt, node in temp_nodes:
        nt.nodes.remove(node)

    return arr


def _bake_base_color_to_image(obj, size: int, out_path: str):
    """Bake Principled BSDF Base Color directly via EMIT (so metallic surfaces bake their true
    albedo instead of black under DIFFUSE!). Saved as sRGB 8-bit PNG.
    """
    saved_links = []
    temp_nodes = []
    for slot in obj.material_slots:
        mat = slot.material
        if not mat or not mat.use_nodes:
            continue
        nt = mat.node_tree
        out_node = next((n for n in nt.nodes if n.type == "OUTPUT_MATERIAL"), None)
        bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
        if not out_node or not bsdf:
            continue
        orig_link = out_node.inputs["Surface"].links[0] if out_node.inputs["Surface"].links else None
        saved_links.append((nt, out_node, orig_link.from_socket if orig_link else None))

        emit = nt.nodes.new("ShaderNodeEmission")
        temp_nodes.append((nt, emit))
        sock = bsdf.inputs["Base Color"]
        if sock.is_linked:
            nt.links.new(sock.links[0].from_socket, emit.inputs["Color"])
        else:
            emit.inputs["Color"].default_value = tuple(sock.default_value)
        nt.links.new(emit.outputs["Emission"], out_node.inputs["Surface"])

    img = bpy.data.images.new("_bake_albedo", width=size, height=size, alpha=False, float_buffer=False)
    img.colorspace_settings.name = "sRGB"
    bake_nodes = _add_bake_target_to_all_materials(obj, img)

    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.bake(type="EMIT")
    obj.select_set(False)

    img.filepath_raw = out_path
    img.file_format = "PNG"
    img.save()

    _remove_bake_nodes(bake_nodes)
    bpy.data.images.remove(img)

    for nt, out_node, from_sock in saved_links:
        for l in list(out_node.inputs["Surface"].links):
            nt.links.remove(l)
        if from_sock:
            nt.links.new(from_sock, out_node.inputs["Surface"])
    for nt, node in temp_nodes:
        nt.nodes.remove(node)


def bake_pbr_maps(obj, tool_name: str, maps_dir: str, size: int = 1024):
    """Bake 1024x1024 Albedo (sRGB), Normal (linear OpenGL), and ORM (R=AO, G=Roughness, B=Metallic)."""
    ensure_dir(maps_dir)
    setup_cycles_cpu(samples=24)

    albedo_path = os.path.join(maps_dir, f"{tool_name}_albedo.png")
    normal_path = os.path.join(maps_dir, f"{tool_name}_normal.png")
    orm_path = os.path.join(maps_dir, f"{tool_name}_orm.png")

    # 1. Albedo (Base Color via EMIT so metals preserve true chromatic specular color)
    _bake_base_color_to_image(obj, size, albedo_path)

    # 2. Normal (tangent-space OpenGL +Y)
    img_n = bpy.data.images.new("_bake_normal", width=size, height=size, alpha=False, float_buffer=False)
    img_n.colorspace_settings.name = "Non-Color"
    bake_nodes = _add_bake_target_to_all_materials(obj, img_n)
    bpy.context.scene.render.bake.normal_space = "TANGENT"
    bpy.context.scene.render.bake.normal_r = "POS_X"
    bpy.context.scene.render.bake.normal_g = "POS_Y"
    bpy.context.scene.render.bake.normal_b = "POS_Z"
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.bake(type="NORMAL")
    obj.select_set(False)
    img_n.filepath_raw = normal_path
    img_n.file_format = "PNG"
    img_n.save()
    _remove_bake_nodes(bake_nodes)
    bpy.data.images.remove(img_n)

    # 3. AO
    img_ao = bpy.data.images.new("_bake_ao", width=size, height=size, alpha=False, float_buffer=True)
    img_ao.colorspace_settings.name = "Non-Color"
    bake_nodes = _add_bake_target_to_all_materials(obj, img_ao)
    bpy.context.scene.cycles.samples = 32
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.bake(type="AO")
    obj.select_set(False)
    px_ao = np.empty(size * size * 4, dtype=np.float32)
    img_ao.pixels.foreach_get(px_ao)
    ao = np.clip(px_ao.reshape((size, size, 4))[:, :, 0], 0.0, 1.0).copy()
    # Gentle crevice floor so recessed bronze/iron never crushes to pure black
    ao = np.clip(0.32 + 0.68 * ao, 0.32, 1.0)
    _remove_bake_nodes(bake_nodes)
    bpy.data.images.remove(img_ao)

    # 4. Roughness & Metallic
    bpy.context.scene.cycles.samples = 8
    rough = _bake_scalar_socket_to_array(obj, size, "Roughness", 0.5)
    metal = _bake_scalar_socket_to_array(obj, size, "Metallic", 0.0)

    # Pack ORM (R=AO, G=Roughness, B=Metallic, A=1.0)
    orm_rgba = np.ones((size, size, 4), dtype=np.float32)
    orm_rgba[:, :, 0] = ao
    orm_rgba[:, :, 1] = rough
    orm_rgba[:, :, 2] = metal

    img_orm = bpy.data.images.new("_bake_orm", width=size, height=size, alpha=False, float_buffer=False)
    img_orm.colorspace_settings.name = "Non-Color"
    img_orm.pixels.foreach_set(orm_rgba.ravel())
    img_orm.filepath_raw = orm_path
    img_orm.file_format = "PNG"
    img_orm.save()
    bpy.data.images.remove(img_orm)

    return {
        "albedo": albedo_path,
        "normal": normal_path,
        "orm": orm_path,
        "ao_mean": round(float(ao.mean()), 3),
        "roughness_mean": round(float(rough.mean()), 3),
        "metallic_mean": round(float(metal.mean()), 3),
    }


def apply_baked_single_material(obj, tool_name: str, maps: dict):
    """Replace multi-slot procedural materials with a single baked PBR Principled material
    (1 draw call, zero emissive, wired to the baked 1024x1024 albedo/normal/orm PNGs).
    """
    mat = bpy.data.materials.new(name=f"{tool_name}_baked_pbr")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Emission Strength"].default_value = 0.0
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    # Albedo (sRGB)
    img_alb = bpy.data.images.load(maps["albedo"], check_existing=True)
    img_alb.colorspace_settings.name = "sRGB"
    tex_alb = nt.nodes.new("ShaderNodeTexImage")
    tex_alb.image = img_alb
    nt.links.new(tex_alb.outputs["Color"], bsdf.inputs["Base Color"])

    # Normal (Non-Color)
    img_nrm = bpy.data.images.load(maps["normal"], check_existing=True)
    img_nrm.colorspace_settings.name = "Non-Color"
    tex_nrm = nt.nodes.new("ShaderNodeTexImage")
    tex_nrm.image = img_nrm
    nrm_map = nt.nodes.new("ShaderNodeNormalMap")
    nrm_map.inputs["Strength"].default_value = 1.0
    nt.links.new(tex_nrm.outputs["Color"], nrm_map.inputs["Color"])
    nt.links.new(nrm_map.outputs["Normal"], bsdf.inputs["Normal"])

    # ORM (Non-Color: R=AO, G=Roughness, B=Metallic)
    img_orm = bpy.data.images.load(maps["orm"], check_existing=True)
    img_orm.colorspace_settings.name = "Non-Color"
    tex_orm = nt.nodes.new("ShaderNodeTexImage")
    tex_orm.image = img_orm
    sep = nt.nodes.new("ShaderNodeSeparateColor")
    nt.links.new(tex_orm.outputs["Color"], sep.inputs["Color"])
    nt.links.new(sep.outputs["Green"], bsdf.inputs["Roughness"])
    nt.links.new(sep.outputs["Blue"], bsdf.inputs["Metallic"])

    # Assign single material to every face
    obj.data.materials.clear()
    obj.data.materials.append(mat)
    for poly in obj.data.polygons:
        poly.material_index = 0
    return mat


def export_tool_glb_and_manifest(obj, tool_id: str, out_dir: str, map_stats: dict, description: str):
    """Export single-mesh GLB (geometry + UV, external maps referenced via manifest/loader)
    and write manifest.json.
    """
    ensure_dir(out_dir)
    glb_path = os.path.join(out_dir, f"{tool_id}.glb")

    for o in bpy.context.scene.objects:
        o.select_set(False)
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj

    bpy.ops.export_scene.gltf(
        filepath=glb_path,
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_apply=True,
        export_texcoords=True,
        export_normals=True,
        export_tangents=True,
        export_materials="PLACEHOLDER",
        export_image_format="NONE",
    )
    obj.select_set(False)

    tris, verts = count_triangles(obj)
    bbox = gltf_bbox_from_blender_obj(obj)
    glb_bytes = os.path.getsize(glb_path)

    manifest = {
        "id": tool_id,
        "description": description,
        "builtBy": "blender",
        "blenderVersion": bpy.app.version_string,
        "glb": f"{tool_id}.glb",
        "glbBytes": glb_bytes,
        "maps": {
            "albedo": f"maps/{tool_id}_albedo.png",
            "normal": f"maps/{tool_id}_normal.png",
            "orm": f"maps/{tool_id}_orm.png",
            "resolution": 1024,
        },
        "metrics": {
            "triangles": tris,
            "vertices": verts,
            "drawCalls": 1,
            "emissive": False,
            "aoMean": map_stats["ao_mean"],
            "roughnessMean": map_stats["roughness_mean"],
            "metallicMean": map_stats["metallic_mean"],
        },
        "bboxMeters": bbox,
    }
    manifest_path = os.path.join(out_dir, "manifest.json")
    with open(manifest_path, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)
        f.write("\n")

    print(
        f"[tools/{tool_id}] exported {glb_path} ({glb_bytes/1024:.1f} KB) | "
        f"tris={tris} verts={verts} drawCalls=1 bbox={bbox['size']}"
    )
    return manifest
