"""Build the Treasury scattered gold coins (treasury.coins).

Procedural Blender 4.5.17 bmesh asset:
- 28 hand-struck ancient Egyptian/Ptolemaic gold coins (slightly irregular hammered
  discs with beveled raised rims and center relief boss), arranged in natural scattered
  groups and two small overlapping coin clumps on the stone floor outside the sand drift
  skirt leading toward the chests in Area 4a.
- Single non-overlapping UV atlas (7x4 coin grid) with real Cycles AO bake in ORM red,
  antique hammered yellow-gold albedo, and stamped sun-disc/beaded-rim normal map.

Exports into --out-dir:
  coins.glb
  coins_albedo.png  (128x128 RGB)
  coins_normal.png  (128x128 RGB)
  coins_orm.png     (128x128 RGB: R=Cycles AO, G=Roughness, B=Metalness)
"""

import argparse
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector


FLOOR_Y = -3.500


def to_blender(tx: float, ty: float, tz: float) -> Vector:
    return Vector((tx, -tz, ty))


def clear_scene() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)


def add_struck_coin(
    bm: bmesh.types.BMesh,
    uv_layer,
    center_three: tuple[float, float, float],
    radius: float,
    thickness: float,
    tilt_x: float,
    tilt_y: float,
    rot_z: float,
    seed: int,
    u_range: tuple[float, float],
    v_range: tuple[float, float],
    n_seg: int = 12,
) -> None:
    """Add one hand-struck gold coin with slightly irregular hammered rim & raised edge."""
    c_bl = to_blender(*center_three)
    rot_mat = (
        Matrix.Rotation(rot_z, 4, "Z")
        @ Matrix.Rotation(tilt_x, 4, "X")
        @ Matrix.Rotation(tilt_y, 4, "Y")
    )
    u0, u1 = u_range
    v0, v1 = v_range
    uc = 0.5 * (u0 + u1)
    vc = 0.5 * (v0 + v1)
    ur = 0.45 * (u1 - u0)
    vr = 0.45 * (v1 - v0)

    # Bottom ring, top outer bevel ring, top inner recess ring, center vertex
    bot_ring: list[bmesh.types.BMVert] = []
    top_outer: list[bmesh.types.BMVert] = []
    top_inner: list[bmesh.types.BMVert] = []
    uv_outer: list[tuple[float, float]] = []
    uv_inner: list[tuple[float, float]] = []

    for i in range(n_seg):
        ang = (i / n_seg) * math.tau
        # Hand-struck slight organic oval/hammer irregularity
        wobble = 1.0 + 0.045 * math.sin(ang * 2.0 + seed * 1.7) + 0.025 * math.cos(ang * 3.0 - seed * 2.3)
        ca, sa = math.cos(ang), math.sin(ang)
        r_out = radius * wobble
        r_in = radius * 0.78 * wobble

        p_bot = c_bl + (rot_mat @ Vector((ca * r_out, sa * r_out, 0.0)))
        p_top = c_bl + (rot_mat @ Vector((ca * r_out * 0.96, sa * r_out * 0.96, thickness)))
        p_in = c_bl + (rot_mat @ Vector((ca * r_in, sa * r_in, thickness * 0.86)))

        bot_ring.append(bm.verts.new(p_bot))
        top_outer.append(bm.verts.new(p_top))
        top_inner.append(bm.verts.new(p_in))
        uv_outer.append((uc + ca * ur, vc + sa * vr))
        uv_inner.append((uc + ca * ur * 0.76, vc + sa * vr * 0.76))

    # Slight central relief dome on coin face
    v_ctr = bm.verts.new(c_bl + (rot_mat @ Vector((0.0, 0.0, thickness * 1.05))))

    for i in range(n_seg):
        inxt = (i + 1) % n_seg
        # Side wall
        try:
            f = bm.faces.new((bot_ring[i], bot_ring[inxt], top_outer[inxt], top_outer[i]))
            f.smooth = True
            for loop, uv in zip(f.loops, (uv_outer[i], uv_outer[inxt], uv_outer[inxt], uv_outer[i])):
                loop[uv_layer].uv = uv
        except ValueError:
            pass
        # Raised rim bevel
        try:
            f = bm.faces.new((top_outer[i], top_outer[inxt], top_inner[inxt], top_inner[i]))
            f.smooth = True
            for loop, uv in zip(f.loops, (uv_outer[i], uv_outer[inxt], uv_inner[inxt], uv_inner[i])):
                loop[uv_layer].uv = uv
        except ValueError:
            pass
        # Stamped face fan
        try:
            f = bm.faces.new((top_inner[i], top_inner[inxt], v_ctr))
            f.smooth = True
            for loop, uv in zip(f.loops, (uv_inner[i], uv_inner[inxt], (uc, vc))):
                loop[uv_layer].uv = uv
        except ValueError:
            pass


def build_geometry() -> bpy.types.Object:
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")

    # 28 scattered coins on the stone floor outside the sand drift rim (clear of treasury.glb sand skirt)
    # leading from the gold heap toward the chests and near the floor scorpions
    coin_specs = [
        # Small clump 1 (4 coins near front-right of sand drift, x~7.6..7.8, z~-40.3)
        (7.62, FLOOR_Y, -40.32, 0.025, 0.0045, 0.0, 0.0, 0.2),
        (7.65, FLOOR_Y + 0.004, -40.30, 0.023, 0.0042, 0.14, -0.06, 1.4),
        (7.60, FLOOR_Y, -40.27, 0.024, 0.0042, 0.0, 0.0, 2.3),
        (7.70, FLOOR_Y, -40.34, 0.022, 0.0040, 0.0, 0.0, 0.9),
        # Small clump 2 (4 coins near x~8.05, z~-40.65)
        (8.04, FLOOR_Y, -40.68, 0.025, 0.0045, 0.0, 0.0, 1.1),
        (8.07, FLOOR_Y + 0.004, -40.66, 0.023, 0.0042, -0.12, 0.08, 2.8),
        (8.01, FLOOR_Y, -40.62, 0.024, 0.0040, 0.0, 0.0, 0.4),
        (8.11, FLOOR_Y, -40.71, 0.021, 0.0040, 0.0, 0.0, 1.9),
        # Scattered trail along stone floor in s05 view
        (7.42, FLOOR_Y, -40.18, 0.024, 0.0042, 0.0, 0.0, 0.7),
        (7.52, FLOOR_Y, -40.08, 0.022, 0.0040, 0.0, 0.0, 2.1),
        (7.78, FLOOR_Y, -40.22, 0.025, 0.0045, 0.0, 0.0, 1.3),
        (7.88, FLOOR_Y, -40.42, 0.023, 0.0040, 0.0, 0.0, 2.9),
        (7.96, FLOOR_Y, -40.15, 0.024, 0.0042, 0.0, 0.0, 0.5),
        (8.16, FLOOR_Y, -40.38, 0.022, 0.0040, 0.0, 0.0, 1.8),
        (8.22, FLOOR_Y, -40.82, 0.025, 0.0045, 0.0, 0.0, 0.2),
        (8.32, FLOOR_Y, -40.28, 0.023, 0.0042, 0.0, 0.0, 2.5),
        (8.38, FLOOR_Y, -40.64, 0.024, 0.0042, 0.0, 0.0, 1.0),
        (8.46, FLOOR_Y, -40.12, 0.022, 0.0040, 0.0, 0.0, 2.2),
        (8.54, FLOOR_Y, -40.48, 0.025, 0.0045, 0.0, 0.0, 0.6),
        (8.62, FLOOR_Y, -39.96, 0.023, 0.0040, 0.0, 0.0, 1.7),
        (8.72, FLOOR_Y, -40.24, 0.024, 0.0042, 0.0, 0.0, 2.6),
        (8.80, FLOOR_Y, -39.84, 0.022, 0.0040, 0.0, 0.0, 0.3),
        (8.92, FLOOR_Y, -40.06, 0.025, 0.0045, 0.0, 0.0, 1.5),
        (8.34, FLOOR_Y, -39.78, 0.023, 0.0042, 0.0, 0.0, 2.4),
        (8.12, FLOOR_Y, -39.92, 0.024, 0.0042, 0.0, 0.0, 0.8),
        (7.84, FLOOR_Y, -39.98, 0.022, 0.0040, 0.0, 0.0, 1.9),
        (8.44, FLOOR_Y, -40.96, 0.024, 0.0042, 0.0, 0.0, 0.4),
        (8.66, FLOOR_Y, -40.82, 0.023, 0.0040, 0.0, 0.0, 2.7),
    ]

    # 7x4 non-overlapping UV tile grid for clean per-coin Cycles AO baking
    cols, rows = 7, 4
    pad = 0.008
    for idx, (tx, ty, tz, rad, thk, rx, ry, rz) in enumerate(coin_specs):
        c = idx % cols
        r = idx // cols
        u0 = c / cols + pad
        u1 = (c + 1) / cols - pad
        v0 = r / rows + pad
        v1 = (r + 1) / rows - pad
        add_struck_coin(bm, uv_layer, (tx, ty, tz), rad, thk, rx, ry, rz, idx + 1, (u0, u1), (v0, v1), n_seg=12)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("treasury_coins")
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new("treasury_coins", mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def fbm2d(u: np.ndarray, v: np.ndarray, seed: int = 0) -> np.ndarray:
    out = np.zeros_like(u, dtype=np.float32)
    amp = 0.5
    freq = 1.0
    for oct_i in range(4):
        ph1 = seed * 1.83 + oct_i * 2.17
        ph2 = seed * 3.07 + oct_i * 1.53
        n = (
            np.sin(u * freq * 6.28318 * 3.0 + ph1) * np.cos(v * freq * 6.28318 * 3.0 + ph2)
            + np.sin((u * 1.5 - v * 1.7) * freq * 6.28318 * 2.0 + ph2)
        ) * 0.5
        out += amp * (0.5 + 0.5 * n)
        freq *= 2.06
        amp *= 0.5
    return np.clip(out, 0.0, 1.0)


def bake_cycles_ao(obj: bpy.types.Object, size: int) -> np.ndarray:
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = False

    bpy.ops.mesh.primitive_plane_add(size=6.0, location=(8.2, 40.3, FLOOR_Y - 0.0005))
    ground = bpy.context.active_object
    ground.name = "ao_floor_catcher"

    mat = bpy.data.materials.new("ao_bake_mat")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out_node = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out_node.inputs["Surface"])

    ao_img = bpy.data.images.new("ao_bake_img", width=size, height=size, alpha=False, float_buffer=True)
    tex_node = nt.nodes.new("ShaderNodeTexImage")
    tex_node.image = ao_img
    nt.nodes.active = tex_node

    obj.data.materials.clear()
    obj.data.materials.append(mat)

    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj

    scene.render.bake.margin = 3
    bpy.ops.object.bake(type="AO")

    px = np.array(ao_img.pixels[:], dtype=np.float32).reshape((size, size, 4))
    ao = np.clip(px[:, :, 0], 0.30, 1.0)

    bpy.data.objects.remove(ground, do_unlink=True)
    bpy.data.images.remove(ao_img)
    return ao


def save_rgb_png(arr_u8: np.ndarray, out_path: str) -> None:
    h, w, _ = arr_u8.shape
    img = bpy.data.images.new("tmp_save", width=w, height=h, alpha=False)
    rgba = np.ones((h, w, 4), dtype=np.float32)
    rgba[:, :, :3] = arr_u8.astype(np.float32) / 255.0
    img.pixels.foreach_set(rgba.ravel())

    scene = bpy.context.scene
    scene.view_settings.view_transform = "Raw"
    scene.view_settings.look = "None"
    scene.view_settings.exposure = 0.0
    scene.view_settings.gamma = 1.0
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.render.image_settings.color_depth = "8"
    scene.render.image_settings.compression = 100
    img.save_render(filepath=out_path, scene=scene)
    bpy.data.images.remove(img)


def generate_textures(ao_map: np.ndarray, out_dir: str) -> tuple[str, str, str]:
    h, w = 128, 128
    u = np.linspace(0.0, 1.0, w, dtype=np.float32)[None, :].repeat(h, axis=0)
    v = np.linspace(0.0, 1.0, h, dtype=np.float32)[:, None].repeat(w, axis=1)

    n1 = fbm2d(u * 6.0, v * 6.0, seed=17)
    n2 = fbm2d(u * 14.0, v * 14.0, seed=31)

    # Local tile coords in the 7x4 coin grid for embossed sun-disc & beaded border
    tu = ((u * 7.0) % 1.0) * 2.0 - 1.0
    tv = ((v * 4.0) % 1.0) * 2.0 - 1.0
    rad = np.sqrt(tu * tu + tv * tv)
    ang = np.arctan2(tv, tu)
    beaded_rim = np.exp(-((rad - 0.72) ** 2) / 0.008) * (0.5 + 0.5 * np.cos(ang * 16.0))
    sun_emblem = np.exp(-((rad - 0.30) ** 2) / 0.015) + 0.5 * np.exp(-(rad ** 2) / 0.025)

    # Antique yellow-gold albedo matching the Treasury hammered gold bowls
    patina = 1.0 - 0.14 * (1.0 - n1)
    r = (0.86 + 0.08 * sun_emblem + 0.04 * beaded_rim) * patina
    g = (0.74 + 0.07 * sun_emblem + 0.03 * beaded_rim) * patina
    b = (0.33 + 0.04 * n2) * patina
    albedo = np.stack([r, g, b], axis=-1)
    albedo_path = os.path.join(out_dir, "coins_albedo.png")
    save_rgb_png(np.clip(albedo * 255.0, 0, 255).astype(np.uint8), albedo_path)

    # Embossed normal map
    height = 0.45 * beaded_rim + 0.55 * sun_emblem + 0.18 * n2
    gy, gx = np.gradient(height)
    nx = -gx * 2.1
    ny = -gy * 2.1
    nz = np.ones_like(nx)
    inv_len = 1.0 / np.sqrt(nx * nx + ny * ny + nz * nz)
    norm = np.stack([(nx * inv_len) * 0.5 + 0.5, (ny * inv_len) * 0.5 + 0.5, (nz * inv_len) * 0.5 + 0.5], axis=-1)
    normal_path = os.path.join(out_dir, "coins_normal.png")
    save_rgb_png(np.clip(norm * 255.0, 0, 255).astype(np.uint8), normal_path)

    # ORM: R=Cycles AO, G=Roughness (gleaming hammered gold 0.24..0.38), B=Metalness (0.94)
    rough = 0.24 + 0.14 * (1.0 - n1)
    metal = np.full_like(rough, 0.94)
    orm = np.stack([ao_map, rough, metal], axis=-1)
    orm_path = os.path.join(out_dir, "coins_orm.png")
    save_rgb_png(np.clip(orm * 255.0, 0, 255).astype(np.uint8), orm_path)

    return albedo_path, normal_path, orm_path


def assign_export_material(obj: bpy.types.Object) -> None:
    mat = bpy.data.materials.new("treasury_coins_mat")
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = (0.85, 0.72, 0.30, 1.0)
        bsdf.inputs["Metallic"].default_value = 0.94
        bsdf.inputs["Roughness"].default_value = 0.30
    obj.data.materials.clear()
    obj.data.materials.append(mat)


def main() -> None:
    argv = sys.argv
    if "--" in argv:
        argv = argv[argv.index("--") + 1 :]
    else:
        argv = []
    parser = argparse.ArgumentParser()
    parser.add_argument("--out-dir", required=True)
    args = parser.parse_args(argv)
    os.makedirs(args.out_dir, exist_ok=True)

    clear_scene()
    obj = build_geometry()

    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.quads_convert_to_tris()
    bpy.ops.object.mode_set(mode="OBJECT")

    tri_count = len(obj.data.polygons)
    print(f"[build_coins] Triangles: {tri_count}")

    ao_map = bake_cycles_ao(obj, 128)
    albedo_p, normal_p, orm_p = generate_textures(ao_map, args.out_dir)

    assign_export_material(obj)
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj

    glb_path = os.path.join(args.out_dir, "coins.glb")
    bpy.ops.export_scene.gltf(
        filepath=glb_path,
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_normals=True,
        export_texcoords=True,
        export_materials="EXPORT",
    )

    total_b = 0
    for p in (glb_path, albedo_p, normal_p, orm_p):
        sz = os.path.getsize(p)
        total_b += sz
        print(f"  {os.path.basename(p)}: {sz:,} B")
    print(f"[build_coins] TOTAL: {total_b:,} B")


if __name__ == "__main__":
    main()
