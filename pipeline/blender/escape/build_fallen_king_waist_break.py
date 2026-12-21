#!/usr/bin/env python3
"""
Blender 4.5.17 LTS Cycles generator for `escape.king-lying-broken-across-the-aisle`
waist-break geometry and baked PBR maps.

Replaces the 7 code-drawn Three.js primitives in `attachFallenKingWaistBreak()`
(2 CylinderGeometry cavities + 5 DodecahedronGeometry shards, 4 MeshPhongMaterials)
with ONE single sculpted, UV-unwrapped, Cycles-baked GLB (`fallen_king_waist_break.glb`)
plus 512x512 albedo, normal, and ORM maps.

Coordinate convention:
  Blender glTF exporter (export_yup=True) maps Blender (bx, by, bz) -> Three.js (bx, bz, -by).
  Therefore a Three.js local position (tx, ty, tz) is placed in Blender at (tx, -tz, ty).

Usage:
  blender --background --factory-startup --python pipeline/blender/escape/build_fallen_king_waist_break.py
"""

from __future__ import annotations

import hashlib
import json
import math
import os
import random
from pathlib import Path

import bpy
import bmesh
from mathutils import Euler, Matrix, Vector

REPO_ROOT = Path(__file__).resolve().parents[3]
OUT_DIR = REPO_ROOT / "public" / "assets" / "escape"
MAPS_DIR = OUT_DIR / "maps"
GLB_PATH = OUT_DIR / "fallen_king_waist_break.glb"
ALBEDO_PATH = MAPS_DIR / "fallen_king_waist_break_albedo.png"
NORMAL_PATH = MAPS_DIR / "fallen_king_waist_break_normal.png"
ORM_PATH = MAPS_DIR / "fallen_king_waist_break_orm.png"
MANIFEST_PATH = OUT_DIR / "fallen_king_waist_break_manifest.json"

TEX_SIZE = 256
SEED = 48801


def three_to_blender(tx: float, ty: float, tz: float) -> Vector:
    return Vector((tx, -tz, ty))


def clear_scene() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_pbr_material(
    name: str,
    base_color: tuple[float, float, float],
    dark_color: tuple[float, float, float],
    metallic: float,
    roughness_base: float,
    noise_scale: float,
    bump_strength: float,
) -> bpy.types.Material:
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    tex_coord = nt.nodes.new("ShaderNodeTexCoord")

    noise_a = nt.nodes.new("ShaderNodeTexNoise")
    noise_a.inputs["Scale"].default_value = noise_scale
    noise_a.inputs["Detail"].default_value = 8.0
    noise_a.inputs["Roughness"].default_value = 0.65

    noise_b = nt.nodes.new("ShaderNodeTexNoise")
    noise_b.inputs["Scale"].default_value = noise_scale * 3.1
    noise_b.inputs["Detail"].default_value = 6.0
    noise_b.inputs["Roughness"].default_value = 0.55

    vor = nt.nodes.new("ShaderNodeTexVoronoi")
    vor.feature = "DISTANCE_TO_EDGE"
    vor.inputs["Scale"].default_value = noise_scale * 1.6

    mix_col = nt.nodes.new("ShaderNodeMix")
    mix_col.data_type = "RGBA"
    mix_col.inputs["A"].default_value = (*dark_color, 1.0)
    mix_col.inputs["B"].default_value = (*base_color, 1.0)

    rough_map = nt.nodes.new("ShaderNodeMapRange")
    rough_map.inputs["From Min"].default_value = 0.25
    rough_map.inputs["From Max"].default_value = 0.80
    rough_map.inputs["To Min"].default_value = max(0.12, roughness_base - 0.14)
    rough_map.inputs["To Max"].default_value = min(0.95, roughness_base + 0.14)

    bump_mix = nt.nodes.new("ShaderNodeMath")
    bump_mix.operation = "MULTIPLY_ADD"
    bump_mix.inputs[1].default_value = 0.65

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = bump_strength
    bump.inputs["Distance"].default_value = 0.015

    bsdf.inputs["Metallic"].default_value = metallic

    nt.links.new(tex_coord.outputs["Object"], noise_a.inputs["Vector"])
    nt.links.new(tex_coord.outputs["Object"], noise_b.inputs["Vector"])
    nt.links.new(tex_coord.outputs["Object"], vor.inputs["Vector"])
    nt.links.new(noise_a.outputs["Fac"], mix_col.inputs["Factor"])
    nt.links.new(mix_col.outputs["Result"], bsdf.inputs["Base Color"])
    nt.links.new(noise_b.outputs["Fac"], rough_map.inputs["Value"])
    nt.links.new(rough_map.outputs["Result"], bsdf.inputs["Roughness"])
    nt.links.new(noise_b.outputs["Fac"], bump_mix.inputs[0])
    nt.links.new(vor.outputs["Distance"], bump_mix.inputs[2])
    nt.links.new(bump_mix.outputs["Value"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def add_fractured_cavity(
    bm: bmesh.types.BMesh,
    center_three: tuple[float, float, float],
    radius_y: float,
    radius_z: float,
    length_x: float,
    segs: int,
    rings: int,
    rng: random.Random,
    mat_cavity_idx: int,
    mat_rim_idx: int,
) -> None:
    """Builds a sculpted hollow dark-bronze cavity shell with a jagged torn-bronze fracture rim."""
    center = three_to_blender(*center_three)
    ring_verts: list[list[bmesh.types.BMVert]] = []

    for r_i in range(rings + 1):
        t = r_i / rings  # 0..1 along X
        x_local = (t - 0.5) * length_x
        # Slight barrel taper + jagged torn ends
        end_mask = 1.0 if (r_i == 0 or r_i == rings) else 0.35
        row: list[bmesh.types.BMVert] = []
        for s_i in range(segs):
            ang = (s_i / segs) * math.tau
            # Organic jagged fracture profile
            jag = (
                0.022 * math.sin(ang * 3.0 + r_i * 1.4)
                + 0.014 * math.cos(ang * 5.0 - r_i * 2.1)
                + (rng.random() - 0.5) * 0.018
            ) * end_mask
            x_jag = (
                0.032 * math.sin(ang * 4.0 + 0.7)
                + 0.018 * math.cos(ang * 7.0 - 0.4)
                + (rng.random() - 0.5) * 0.020
            ) * (1.0 if (r_i == 0 or r_i == rings) else 0.15)
            ry = radius_y * (1.0 + 0.06 * math.sin(t * math.pi)) + jag
            rz = radius_z * (1.0 + 0.05 * math.sin(t * math.pi)) + jag * 0.85
            # Three.js (x_local, sin(ang)*ry, cos(ang)*rz) -> Blender (x, -z, y)
            p = center + Vector((x_local + x_jag, -math.cos(ang) * rz, math.sin(ang) * ry))
            row.append(bm.verts.new(p))
        ring_verts.append(row)

    # Side wall faces
    for r_i in range(rings):
        for s_i in range(segs):
            s_n = (s_i + 1) % segs
            v0 = ring_verts[r_i][s_i]
            v1 = ring_verts[r_i][s_n]
            v2 = ring_verts[r_i + 1][s_n]
            v3 = ring_verts[r_i + 1][s_i]
            f = bm.faces.new((v0, v1, v2, v3))
            f.material_index = mat_rim_idx if (r_i == 0 or r_i == rings - 1) else mat_cavity_idx
            f.smooth = False

    # Recessed dark end caps with organic crater dimple
    for end_idx, sign in ((0, -1.0), (rings, 1.0)):
        c_pos = center + Vector((sign * (length_x * 0.42), 0.0, 0.0))
        c_vert = bm.verts.new(c_pos)
        row = ring_verts[end_idx]
        for s_i in range(segs):
            s_n = (s_i + 1) % segs
            verts = (row[s_i], row[s_n], c_vert) if sign > 0 else (row[s_n], row[s_i], c_vert)
            f = bm.faces.new(verts)
            f.material_index = mat_cavity_idx
            f.smooth = False


def add_curved_enamel_shard(
    bm: bmesh.types.BMesh,
    pos_three: tuple[float, float, float],
    rot_three: tuple[float, float, float],
    size_xyz: tuple[float, float, float],
    rng: random.Random,
    mat_top_idx: int,
    mat_edge_idx: int,
) -> None:
    """Builds an irregular curved broken bronze/enamel shell fragment resting on the sand."""
    sx, sy, sz = size_xyz
    sides = 7
    top_ring: list[bmesh.types.BMVert] = []
    bot_ring: list[bmesh.types.BMVert] = []

    center_b = three_to_blender(*pos_three)
    rot_m = Euler((rot_three[0], -rot_three[2], rot_three[1]), "XYZ").to_matrix().to_4x4()

    for i in range(sides):
        ang = (i / sides) * math.tau + (rng.random() - 0.5) * 0.25
        rad = 0.72 + rng.random() * 0.36
        lx = math.cos(ang) * sx * rad
        lz = math.sin(ang) * sz * rad
        # Slight upward shell curvature
        curve_y = 0.18 * sy * (lx * lx + lz * lz) / max(sx * sz, 1e-4)
        p_top_t = Vector((lx, sy * 0.55 + curve_y, lz))
        p_bot_t = Vector((lx * 0.90, -sy * 0.45 + curve_y * 0.6, lz * 0.90))
        p_top_b = center_b + (rot_m @ Vector((p_top_t.x, -p_top_t.z, p_top_t.y)))
        p_bot_b = center_b + (rot_m @ Vector((p_bot_t.x, -p_bot_t.z, p_bot_t.y)))
        top_ring.append(bm.verts.new(p_top_b))
        bot_ring.append(bm.verts.new(p_bot_b))

    top_c = bm.verts.new(center_b + (rot_m @ Vector((0.0, 0.0, sy * 0.65))))
    bot_c = bm.verts.new(center_b + (rot_m @ Vector((0.0, 0.0, -sy * 0.45))))

    for i in range(sides):
        n = (i + 1) % sides
        ft = bm.faces.new((top_ring[i], top_ring[n], top_c))
        ft.material_index = mat_top_idx
        ft.smooth = False

        fb = bm.faces.new((bot_ring[n], bot_ring[i], bot_c))
        fb.material_index = mat_edge_idx
        fb.smooth = False

        fs = bm.faces.new((bot_ring[i], bot_ring[n], top_ring[n], top_ring[i]))
        fs.material_index = mat_edge_idx
        fs.smooth = False


def bake_image(
    obj: bpy.types.Object,
    bake_type: str,
    img_name: str,
    colorspace: str,
    pass_filter: set[str] | None = None,
) -> bpy.types.Image:
    img = bpy.data.images.new(img_name, width=TEX_SIZE, height=TEX_SIZE, alpha=False)
    img.colorspace_settings.name = colorspace

    # Attach an Image Texture node to every material on the object as the active bake target
    bake_nodes = []
    for slot in obj.material_slots:
        nt = slot.material.node_tree
        node = nt.nodes.new("ShaderNodeTexImage")
        node.image = img
        for n in nt.nodes:
            n.select = False
        node.select = True
        nt.nodes.active = node
        bake_nodes.append((nt, node))

    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)

    kwargs = {"type": bake_type, "margin": 4, "use_clear": True}
    if pass_filter is not None:
        kwargs["pass_filter"] = pass_filter
    bpy.ops.object.bake(**kwargs)

    for nt, node in bake_nodes:
        nt.nodes.remove(node)
    return img


def bake_metallic_mask(obj: bpy.types.Object, mat_metallics: list[float]) -> bpy.types.Image:
    """Bakes per-material metallic value via EMIT pass so ORM blue channel is exact."""
    saved_links = []
    for idx, slot in enumerate(obj.material_slots):
        nt = slot.material.node_tree
        out = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
        orig_link = out.inputs["Surface"].links[0]
        from_sock = orig_link.from_socket
        nt.links.remove(orig_link)

        em = nt.nodes.new("ShaderNodeEmission")
        m_val = mat_metallics[idx]
        em.inputs["Color"].default_value = (m_val, m_val, m_val, 1.0)
        em.inputs["Strength"].default_value = 1.0
        nt.links.new(em.outputs["Emission"], out.inputs["Surface"])
        saved_links.append((nt, out, from_sock, em))

    img = bake_image(obj, "EMIT", "bake_metallic", "Non-Color")

    for nt, out, from_sock, em in saved_links:
        nt.nodes.remove(em)
        nt.links.new(from_sock, out.inputs["Surface"])
    return img


def pack_orm(ao_img: bpy.types.Image, rough_img: bpy.types.Image, metal_img: bpy.types.Image) -> bpy.types.Image:
    orm = bpy.data.images.new("fallen_king_waist_break_orm", width=TEX_SIZE, height=TEX_SIZE, alpha=False)
    orm.colorspace_settings.name = "Non-Color"
    n = TEX_SIZE * TEX_SIZE
    ao_px = list(ao_img.pixels)
    r_px = list(rough_img.pixels)
    m_px = list(metal_img.pixels)
    out_px = [1.0] * (n * 4)
    for i in range(n):
        j = i * 4
        # Slightly lift AO floor so cavity stays rich dark bronze rather than crushed pitch black
        out_px[j] = min(1.0, max(0.18, ao_px[j]))
        out_px[j + 1] = min(0.95, max(0.15, r_px[j]))
        out_px[j + 2] = min(1.0, max(0.0, m_px[j]))
        out_px[j + 3] = 1.0
    orm.pixels.foreach_set(out_px)
    return orm


def save_png(img: bpy.types.Image, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    img.filepath_raw = str(path)
    img.file_format = "PNG"
    bpy.context.scene.render.image_settings.file_format = "PNG"
    bpy.context.scene.render.image_settings.color_mode = "RGB"
    bpy.context.scene.render.image_settings.compression = 90
    img.save()


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def main() -> None:
    clear_scene()
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = False

    # World for AO bake
    world = bpy.data.worlds.new("BakeWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (1.0, 1.0, 1.0, 1.0)
        bg.inputs["Strength"].default_value = 1.0

    # Materials (multi-material on single mesh before bake -> baked into 1 PBR atlas)
    mat_cavity = make_pbr_material(
        "cavity_charcoal_bronze",
        base_color=(0.075, 0.048, 0.026),
        dark_color=(0.022, 0.014, 0.009),
        metallic=0.35,
        roughness_base=0.82,
        noise_scale=18.0,
        bump_strength=0.45,
    )
    mat_rim = make_pbr_material(
        "fractured_bronze_rim",
        base_color=(0.24, 0.16, 0.075),
        dark_color=(0.065, 0.042, 0.020),
        metallic=0.68,
        roughness_base=0.58,
        noise_scale=22.0,
        bump_strength=0.55,
    )
    mat_gold = make_pbr_material(
        "gilded_gold_shard",
        base_color=(0.68, 0.48, 0.14),
        dark_color=(0.30, 0.20, 0.06),
        metallic=0.82,
        roughness_base=0.34,
        noise_scale=26.0,
        bump_strength=0.28,
    )
    mat_lapis = make_pbr_material(
        "lapis_enamel_shard",
        base_color=(0.08, 0.16, 0.34),
        dark_color=(0.03, 0.06, 0.15),
        metallic=0.18,
        roughness_base=0.40,
        noise_scale=24.0,
        bump_strength=0.25,
    )
    mat_crimson = make_pbr_material(
        "crimson_enamel_shard",
        base_color=(0.38, 0.10, 0.06),
        dark_color=(0.14, 0.035, 0.02),
        metallic=0.15,
        roughness_base=0.44,
        noise_scale=24.0,
        bump_strength=0.26,
    )
    mats = [mat_cavity, mat_rim, mat_gold, mat_lapis, mat_crimson]
    mat_metallics = [0.35, 0.68, 0.82, 0.18, 0.15]

    rng = random.Random(SEED)
    bm = bmesh.new()

    # 1. Main south-facing hollow waist fracture cavity (-0.52, 0.35, 0.04)
    add_fractured_cavity(
        bm,
        center_three=(-0.52, 0.35, 0.04),
        radius_y=0.225,
        radius_z=0.265,
        length_x=0.36,
        segs=14,
        rings=4,
        rng=rng,
        mat_cavity_idx=0,
        mat_rim_idx=1,
    )

    # 2. North-flank hollow waist fracture cavity (-0.18, 0.30, -0.10)
    add_fractured_cavity(
        bm,
        center_three=(-0.18, 0.30, -0.10),
        radius_y=0.145,
        radius_z=0.185,
        length_x=0.32,
        segs=12,
        rings=3,
        rng=rng,
        mat_cavity_idx=0,
        mat_rim_idx=1,
    )

    # 3. Seven irregular curved gilded/lapis/crimson enamel shell shards on the sand in front of the waist
    shard_specs = [
        ((-0.66, 0.34, 0.64), (0.14, 0.52, -0.10), (0.088, 0.022, 0.064), 2),  # gold
        ((-0.46, 0.34, 0.74), (-0.12, -0.68, 0.14), (0.074, 0.020, 0.056), 3),  # lapis
        ((-0.28, 0.34, 0.62), (0.10, 0.95, -0.12), (0.076, 0.020, 0.052), 4),   # crimson
        ((-0.82, 0.34, 0.54), (-0.12, -0.35, 0.08), (0.062, 0.018, 0.048), 3),  # lapis
        ((-0.55, 0.34, 0.88), (0.08, 0.34, 0.12), (0.080, 0.020, 0.058), 2),    # gold
        ((-0.38, 0.34, 0.48), (0.06, -1.15, -0.09), (0.068, 0.019, 0.046), 2),  # gold near rim
        ((-0.73, 0.34, 0.76), (-0.09, 0.82, 0.07), (0.058, 0.018, 0.044), 4),   # crimson outer
    ]
    for pos_t, rot_t, size_t, mat_idx in shard_specs:
        add_curved_enamel_shard(bm, pos_t, rot_t, size_t, rng, mat_top_idx=mat_idx, mat_edge_idx=1)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bmesh.ops.triangulate(bm, faces=bm.faces)

    mesh = bpy.data.meshes.new("fallen_king_waist_break")
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new("fallen_king_waist_break", mesh)
    scene.collection.objects.link(obj)
    for m in mats:
        obj.data.materials.append(m)

    # Smart UV unwrap with generous island margin for clean 512x512 baking
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66.0), island_margin=0.02)
    bpy.ops.object.mode_set(mode="OBJECT")

    # Bake Cycles PBR maps
    albedo_img = bake_image(obj, "DIFFUSE", "bake_albedo", "sRGB", pass_filter={"COLOR"})
    normal_img = bake_image(obj, "NORMAL", "bake_normal", "Non-Color")
    ao_img = bake_image(obj, "AO", "bake_ao", "Non-Color")
    rough_img = bake_image(obj, "ROUGHNESS", "bake_rough", "Non-Color")
    metal_img = bake_metallic_mask(obj, mat_metallics)
    orm_img = pack_orm(ao_img, rough_img, metal_img)

    save_png(albedo_img, ALBEDO_PATH)
    save_png(normal_img, NORMAL_PATH)
    save_png(orm_img, ORM_PATH)

    # Replace multi-material slots with a single clean placeholder PBR material for geometry-only GLB
    # (runtime heroLoader applies the external PNG maps, matching all other Escape hero GLBs)
    obj.data.materials.clear()
    export_mat = bpy.data.materials.new("fallen_king_waist_break_mat")
    export_mat.use_nodes = True
    obj.data.materials.append(export_mat)
    for poly in obj.data.polygons:
        poly.material_index = 0

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(GLB_PATH),
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_apply=True,
        export_normals=True,
        export_texcoords=True,
        export_materials="EXPORT",
    )

    tri_count = len(obj.data.polygons)
    vert_count = len(obj.data.vertices)
    xs = [v.co.x for v in obj.data.vertices]
    ys = [v.co.z for v in obj.data.vertices]  # Three.js Y = Blender Z
    zs = [-v.co.y for v in obj.data.vertices]  # Three.js Z = -Blender Y

    manifest = {
        "id": "fallen_king_waist_break",
        "partId": "escape.king-lying-broken-across-the-aisle",
        "generator": "pipeline/blender/escape/build_fallen_king_waist_break.py",
        "blenderVersion": bpy.app.version_string,
        "seed": SEED,
        "triangles": tri_count,
        "vertices": vert_count,
        "drawCalls": 1,
        "bboxThreeMeters": {
            "min": [round(min(xs), 4), round(min(ys), 4), round(min(zs), 4)],
            "max": [round(max(xs), 4), round(max(ys), 4), round(max(zs), 4)],
        },
        "files": {
            "glb": {"path": "public/assets/escape/fallen_king_waist_break.glb", "bytes": GLB_PATH.stat().st_size, "sha256": sha256_file(GLB_PATH)},
            "albedo": {"path": "public/assets/escape/maps/fallen_king_waist_break_albedo.png", "bytes": ALBEDO_PATH.stat().st_size, "sha256": sha256_file(ALBEDO_PATH)},
            "normal": {"path": "public/assets/escape/maps/fallen_king_waist_break_normal.png", "bytes": NORMAL_PATH.stat().st_size, "sha256": sha256_file(NORMAL_PATH)},
            "orm": {"path": "public/assets/escape/maps/fallen_king_waist_break_orm.png", "bytes": ORM_PATH.stat().st_size, "sha256": sha256_file(ORM_PATH)},
        },
    }
    total_bytes = sum(v["bytes"] for v in manifest["files"].values())
    manifest["totalAssetBytes"] = total_bytes
    MANIFEST_PATH.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(manifest, indent=2))


if __name__ == "__main__":
    main()
