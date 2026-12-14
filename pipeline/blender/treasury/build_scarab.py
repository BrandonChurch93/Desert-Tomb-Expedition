"""Build the rigged Treasury tomb scarab beetle (treasury.scarabs).

Procedural Blender 4.5.17 rigged bmesh creature (`rigged-mesh`):
- Realistic ~0.052 m Egyptian tomb scarab (Scarabaeus sacer): broad sculpted pronotum,
  paired split elytra (left/right domed wing covers), toothed clypeus head plate,
  and 6 jointed digging legs resting cleanly on Blender z = 0 (Three.js y = 0).
- Real Armature (`root`, `body`, `head`, `elytron_L`, `elytron_R`) bound via explicit
  per-part vertex groups and exported as a glTF 2.0 SkinnedMesh (`export_skins=True`).
- Single non-overlapping UV atlas with Cycles AO bake in ORM red channel and glossy
  iridescent dark obsidian-teal chitin PBR maps (script-synthesised).

Exports into --out-dir:
  scarab.glb
  scarab_albedo.png  (128x128 RGB)
  scarab_normal.png  (128x128 RGB)
  scarab_orm.png     (128x128 RGB: R=Cycles AO, G=Roughness, B=Metalness)
"""

import argparse
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector


def clear_scene() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)


def add_shell_part(
    bm: bmesh.types.BMesh,
    uv_layer,
    deform_layer,
    group_idx: int,
    center: tuple[float, float, float],
    radii: tuple[float, float, float],
    rot_xyz: tuple[float, float, float],
    n_seg: int,
    n_rings: int,
    u_range: tuple[float, float],
    v_range: tuple[float, float],
    flatten_bottom: float = 0.55,
    half_side: float = 0.0,
) -> None:
    """Add an ellipsoid carapace/elytron shell assigned to bone group_idx."""
    c = Vector(center)
    rx, ry, rz = radii
    rot = (
        Matrix.Rotation(rot_xyz[2], 4, "Z")
        @ Matrix.Rotation(rot_xyz[1], 4, "Y")
        @ Matrix.Rotation(rot_xyz[0], 4, "X")
    )
    u0, u1 = u_range
    v0, v1 = v_range

    rings: list[list[bmesh.types.BMVert]] = []
    for ri in range(n_rings + 1):
        vf = ri / n_rings
        phi = (vf - 0.5) * math.pi
        cp, sp = math.cos(phi), math.sin(phi)
        rv: list[bmesh.types.BMVert] = []
        for si in range(n_seg):
            ang = (si / n_seg) * math.tau
            lx = cp * math.cos(ang) * rx
            ly = cp * math.sin(ang) * ry
            lz = sp * rz
            if flatten_bottom > 0.0 and lz < 0.0:
                lz *= (1.0 - flatten_bottom)
            # Slightly flatten inner suture seam for paired elytra
            if half_side < 0.0 and lx > 0.0:
                lx *= 0.25
            elif half_side > 0.0 and lx < 0.0:
                lx *= 0.25
            v = bm.verts.new(c + (rot @ Vector((lx, ly, lz))))
            v[deform_layer][group_idx] = 1.0
            rv.append(v)
        rings.append(rv)

    for ri in range(n_rings):
        va = v0 + (v1 - v0) * (ri / n_rings)
        vb = v0 + (v1 - v0) * ((ri + 1) / n_rings)
        for si in range(n_seg):
            sn = (si + 1) % n_seg
            ua = u0 + (u1 - u0) * (si / n_seg)
            ub = u0 + (u1 - u0) * ((si + 1) / n_seg)
            try:
                f = bm.faces.new((rings[ri][si], rings[ri][sn], rings[ri + 1][sn], rings[ri + 1][si]))
                f.smooth = True
                for loop, uv in zip(f.loops, ((ua, va), (ub, va), (ub, vb), (ua, vb))):
                    loop[uv_layer].uv = uv
            except ValueError:
                pass


def add_leg_chain(
    bm: bmesh.types.BMesh,
    uv_layer,
    deform_layer,
    group_idx: int,
    points: list[tuple[float, float, float]],
    radii: list[float],
    n_sides: int,
    u_range: tuple[float, float],
    v_range: tuple[float, float],
) -> None:
    pts = [Vector(p) for p in points]
    n_pts = len(pts)
    u0, u1 = u_range
    v0, v1 = v_range
    rings: list[list[bmesh.types.BMVert]] = []

    for i, p in enumerate(pts):
        if i == 0:
            t = (pts[1] - pts[0]).normalized()
        elif i == n_pts - 1:
            t = (pts[-1] - pts[-2]).normalized()
        else:
            t = (pts[i + 1] - pts[i - 1]).normalized()
        up = Vector((0.0, 0.0, 1.0))
        if abs(t.dot(up)) > 0.94:
            up = Vector((1.0, 0.0, 0.0))
        b1 = t.cross(up).normalized()
        b2 = t.cross(b1).normalized()
        r = radii[i]
        rv = []
        for s in range(n_sides):
            ang = (s / n_sides) * math.tau
            v = bm.verts.new(p + (b1 * math.cos(ang) + b2 * math.sin(ang)) * r)
            v[deform_layer][group_idx] = 1.0
            rv.append(v)
        rings.append(rv)

    for i in range(n_pts - 1):
        ua = u0 + (u1 - u0) * (i / (n_pts - 1))
        ub = u0 + (u1 - u0) * ((i + 1) / (n_pts - 1))
        for s in range(n_sides):
            sn = (s + 1) % n_sides
            va = v0 + (v1 - v0) * (s / n_sides)
            vb = v0 + (v1 - v0) * ((s + 1) / n_sides)
            try:
                f = bm.faces.new((rings[i][s], rings[i + 1][s], rings[i + 1][sn], rings[i][sn]))
                f.smooth = True
                for loop, uv in zip(f.loops, ((ua, va), (ub, va), (ub, vb), (ua, vb))):
                    loop[uv_layer].uv = uv
            except ValueError:
                pass


def build_rigged_scarab() -> tuple[bpy.types.Object, bpy.types.Object]:
    """Build rigged scarab in Blender Z-up coords (facing -Y -> +Z in Three.js Y-up)."""
    bone_names = [
        "root",       # 0
        "body",       # 1
        "head",       # 2
        "elytron_L",  # 3
        "elytron_R",  # 4
    ]

    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    deform_layer = bm.verts.layers.deform.new()

    # 1. Underbody sternum + pronotum (thorax shield) -> bone "body" (1)
    add_shell_part(
        bm, uv_layer, deform_layer, 1,
        center=(0.0, 0.002, 0.0075),
        radii=(0.0145, 0.0185, 0.0065),
        rot_xyz=(0.0, 0.0, 0.0),
        n_seg=10, n_rings=4,
        u_range=(0.02, 0.34), v_range=(0.02, 0.34),
        flatten_bottom=0.5,
    )
    add_shell_part(
        bm, uv_layer, deform_layer, 1,
        center=(0.0, -0.0085, 0.0105),
        radii=(0.0155, 0.0110, 0.0085),
        rot_xyz=(0.12, 0.0, 0.0),
        n_seg=12, n_rings=5,
        u_range=(0.02, 0.46), v_range=(0.52, 0.96),
        flatten_bottom=0.5,
    )

    # 2. Paired split elytra (left & right wing covers) -> bones elytron_L (3), elytron_R (4)
    add_shell_part(
        bm, uv_layer, deform_layer, 3,
        center=(-0.0038, 0.0105, 0.0110),
        radii=(0.0128, 0.0165, 0.0095),
        rot_xyz=(-0.08, 0.0, 0.04),
        n_seg=12, n_rings=5,
        u_range=(0.50, 0.96), v_range=(0.52, 0.96),
        flatten_bottom=0.65,
        half_side=-1.0,
    )
    add_shell_part(
        bm, uv_layer, deform_layer, 4,
        center=(0.0038, 0.0105, 0.0110),
        radii=(0.0128, 0.0165, 0.0095),
        rot_xyz=(-0.08, 0.0, -0.04),
        n_seg=12, n_rings=5,
        u_range=(0.50, 0.96), v_range=(0.04, 0.48),
        flatten_bottom=0.65,
        half_side=1.0,
    )

    # 3. Sculpted head + 4-toothed clypeus crest -> bone "head" (2)
    add_shell_part(
        bm, uv_layer, deform_layer, 2,
        center=(0.0, -0.0215, 0.0085),
        radii=(0.0095, 0.0068, 0.0052),
        rot_xyz=(0.18, 0.0, 0.0),
        n_seg=10, n_rings=4,
        u_range=(0.02, 0.34), v_range=(0.36, 0.49),
        flatten_bottom=0.5,
    )
    for ti, ang_t in enumerate((-0.45, -0.15, 0.15, 0.45)):
        tx = math.sin(ang_t) * 0.0085
        ty = -0.0255 - math.cos(ang_t) * 0.0045
        add_leg_chain(
            bm, uv_layer, deform_layer, 2,
            points=[
                (tx * 0.7, -0.024, 0.0075),
                (tx, ty, 0.0068),
            ],
            radii=[0.0016, 0.0005],
            n_sides=5,
            u_range=(0.36 + ti * 0.03, 0.385 + ti * 0.03), v_range=(0.36, 0.48),
        )

    # 4. 3 pairs (6 total) of jointed serrated digging legs reaching down to z = 0.000 -> bone "body" (1)
    leg_specs = [
        # (y_anchor, x_mid, y_mid, z_mid, x_tip, y_tip)
        (-0.011, 0.021, -0.019, 0.010, 0.028, -0.025),
        (0.001, 0.023, 0.002, 0.010, 0.031, 0.005),
        (0.013, 0.022, 0.020, 0.010, 0.029, 0.028),
    ]
    for li, (ya, xm, ym, zm, xt, yt) in enumerate(leg_specs):
        for si, sign in enumerate((-1.0, 1.0)):
            u0 = 0.36 + si * 0.06
            v0 = 0.04 + li * 0.10
            add_leg_chain(
                bm, uv_layer, deform_layer, 1,
                points=[
                    (sign * 0.011, ya, 0.0065),
                    (sign * xm, ym, zm),
                    (sign * (xt * 0.92), yt * 0.92, 0.0045),
                    (sign * xt, yt, 0.000),
                ],
                radii=[0.0022, 0.0020, 0.0014, 0.0005],
                n_sides=5,
                u_range=(u0, u0 + 0.055), v_range=(v0, v0 + 0.085),
            )

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("treasury_scarab_mesh")
    bm.to_mesh(mesh)
    bm.free()

    mesh_obj = bpy.data.objects.new("treasury_scarab", mesh)
    bpy.context.collection.objects.link(mesh_obj)

    for bname in bone_names:
        mesh_obj.vertex_groups.new(name=bname)

    arm_data = bpy.data.armatures.new("treasury_scarab_armature")
    arm_obj = bpy.data.objects.new("treasury_scarab_rig", arm_data)
    bpy.context.collection.objects.link(arm_obj)

    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="EDIT")
    eb = arm_data.edit_bones

    b_root = eb.new("root")
    b_root.head = (0.0, 0.0, 0.0)
    b_root.tail = (0.0, 0.0, 0.008)

    b_body = eb.new("body")
    b_body.parent = b_root
    b_body.head = (0.0, 0.0, 0.008)
    b_body.tail = (0.0, -0.015, 0.009)

    b_head = eb.new("head")
    b_head.parent = b_body
    b_head.head = (0.0, -0.017, 0.0085)
    b_head.tail = (0.0, -0.028, 0.0075)

    b_el = eb.new("elytron_L")
    b_el.parent = b_body
    b_el.head = (-0.003, -0.002, 0.012)
    b_el.tail = (-0.006, 0.024, 0.009)

    b_er = eb.new("elytron_R")
    b_er.parent = b_body
    b_er.head = (0.003, -0.002, 0.012)
    b_er.tail = (0.006, 0.024, 0.009)

    bpy.ops.object.mode_set(mode="OBJECT")

    mesh_obj.parent = arm_obj
    mod = mesh_obj.modifiers.new(name="Armature", type="ARMATURE")
    mod.object = arm_obj

    return arm_obj, mesh_obj


def fbm2d(u: np.ndarray, v: np.ndarray, seed: int = 0) -> np.ndarray:
    out = np.zeros_like(u, dtype=np.float32)
    amp = 0.5
    freq = 1.0
    for oct_i in range(4):
        ph1 = seed * 1.77 + oct_i * 2.13
        ph2 = seed * 2.93 + oct_i * 1.49
        n = (
            np.sin(u * freq * 6.28318 * 3.0 + ph1) * np.cos(v * freq * 6.28318 * 3.0 + ph2)
            + np.sin((u * 1.7 - v * 1.5) * freq * 6.28318 * 2.0 + ph2)
        ) * 0.5
        out += amp * (0.5 + 0.5 * n)
        freq *= 2.05
        amp *= 0.5
    return np.clip(out, 0.0, 1.0)


def bake_cycles_ao(mesh_obj: bpy.types.Object, size: int) -> np.ndarray:
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = False

    bpy.ops.mesh.primitive_plane_add(size=0.3, location=(0.0, 0.0, -0.0005))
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

    mesh_obj.data.materials.clear()
    mesh_obj.data.materials.append(mat)

    bpy.ops.object.select_all(action="DESELECT")
    mesh_obj.select_set(True)
    bpy.context.view_layer.objects.active = mesh_obj

    scene.render.bake.margin = 4
    bpy.ops.object.bake(type="AO")

    px = np.array(ao_img.pixels[:], dtype=np.float32).reshape((size, size, 4))
    ao = np.clip(px[:, :, 0], 0.28, 1.0)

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

    n1 = fbm2d(u * 5.0, v * 5.0, seed=23)
    striae = 0.5 + 0.5 * np.sin(u * 190.0)

    # Glossy dark iridescent obsidian-teal-bronze scarab chitin
    elytra_zone = u >= 0.48
    r = np.where(elytra_zone, 0.05 + 0.05 * n1 + 0.03 * striae, 0.07 + 0.04 * n1)
    g = np.where(elytra_zone, 0.11 + 0.08 * n1 + 0.04 * striae, 0.09 + 0.04 * n1)
    b = np.where(elytra_zone, 0.13 + 0.09 * n1 + 0.04 * striae, 0.10 + 0.04 * n1)

    albedo = np.stack([r, g, b], axis=-1)
    albedo_path = os.path.join(out_dir, "scarab_albedo.png")
    save_rgb_png(np.clip(albedo * 255.0, 0, 255).astype(np.uint8), albedo_path)

    # Normal map: longitudinal wing-cover striae + fine chitin pitting
    height = np.where(elytra_zone, 0.55 * striae + 0.25 * n1, 0.35 * fbm2d(u * 10.0, v * 10.0, seed=61))
    gy, gx = np.gradient(height)
    nx = -gx * 1.6
    ny = -gy * 1.6
    nz = np.ones_like(nx)
    inv_len = 1.0 / np.sqrt(nx * nx + ny * ny + nz * nz)
    norm = np.stack([(nx * inv_len) * 0.5 + 0.5, (ny * inv_len) * 0.5 + 0.5, (nz * inv_len) * 0.5 + 0.5], axis=-1)
    normal_path = os.path.join(out_dir, "scarab_normal.png")
    save_rgb_png(np.clip(norm * 255.0, 0, 255).astype(np.uint8), normal_path)

    # ORM: R=Cycles AO, G=Roughness (glossy chitin 0.18..0.30), B=Metalness (0.38 iridescent sheen)
    rough = 0.18 + 0.12 * n1
    metal = np.where(elytra_zone, 0.42, 0.28)
    orm = np.stack([ao_map, rough, metal], axis=-1)
    orm_path = os.path.join(out_dir, "scarab_orm.png")
    save_rgb_png(np.clip(orm * 255.0, 0, 255).astype(np.uint8), orm_path)

    return albedo_path, normal_path, orm_path


def assign_export_material(mesh_obj: bpy.types.Object) -> None:
    mat = bpy.data.materials.new("treasury_scarab_mat")
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = (0.06, 0.12, 0.14, 1.0)
        bsdf.inputs["Metallic"].default_value = 0.38
        bsdf.inputs["Roughness"].default_value = 0.24
    mesh_obj.data.materials.clear()
    mesh_obj.data.materials.append(mat)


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
    arm_obj, mesh_obj = build_rigged_scarab()

    bpy.ops.object.select_all(action="DESELECT")
    mesh_obj.select_set(True)
    bpy.context.view_layer.objects.active = mesh_obj
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.quads_convert_to_tris()
    bpy.ops.object.mode_set(mode="OBJECT")

    tri_count = len(mesh_obj.data.polygons)
    bone_count = len(arm_obj.data.bones)
    print(f"[build_scarab] Triangles: {tri_count}, Bones: {bone_count}")

    ao_map = bake_cycles_ao(mesh_obj, 128)
    albedo_p, normal_p, orm_p = generate_textures(ao_map, args.out_dir)

    assign_export_material(mesh_obj)
    bpy.ops.object.select_all(action="DESELECT")
    arm_obj.select_set(True)
    mesh_obj.select_set(True)
    bpy.context.view_layer.objects.active = arm_obj

    glb_path = os.path.join(args.out_dir, "scarab.glb")
    bpy.ops.export_scene.gltf(
        filepath=glb_path,
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_normals=True,
        export_texcoords=True,
        export_skins=True,
        export_materials="EXPORT",
    )

    total_b = 0
    for p in (glb_path, albedo_p, normal_p, orm_p):
        sz = os.path.getsize(p)
        total_b += sz
        print(f"  {os.path.basename(p)}: {sz:,} B")
    print(f"[build_scarab] TOTAL: {total_b:,} B")


if __name__ == "__main__":
    main()
