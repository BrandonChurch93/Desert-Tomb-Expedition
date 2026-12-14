"""Build the rigged Treasury small tomb scorpion (treasury.small-scorpions).

Procedural Blender 4.5.17 rigged bmesh creature (`rigged-mesh`):
- Realistic ~0.14 m Egyptian desert scorpion: segmented cephalothorax (prosoma),
  7-plate armored mesosoma, 5-segment curled metasoma (tail) + bulbous telson + curved
  stinger, 2 articulated pedipalp pincers with open claws, and 8 jointed walking legs
  resting cleanly on the ground plane (Blender z = 0 -> Three.js y = 0).
- Real Armature (`root`, `body`, `pincer_L`, `pincer_R`, `tail_1`, `tail_2`, `tail_3`,
  `stinger`) bound via explicit per-part vertex groups and exported as a glTF 2.0
  SkinnedMesh (`export_skins=True`).
- Single non-overlapping UV atlas with Cycles AO bake in ORM red channel and matte
  speckled dark-brown chitin PBR maps.

Exports into --out-dir:
  small_scorpion.glb
  small_scorpion_albedo.png  (128x128 RGB)
  small_scorpion_normal.png  (128x128 RGB)
  small_scorpion_orm.png     (128x128 RGB: R=Cycles AO, G=Roughness, B=Metalness)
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


def add_ellipsoid_part(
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
    flatten_bottom: float = 0.0,
) -> None:
    """Add an oriented ellipsoid/carapace segment assigned to bone group_idx."""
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


def add_limb_chain(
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
    """Add a tapered multi-segment tube (walking leg, pedipalp arm, or stinger)."""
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


def build_rigged_scorpion() -> tuple[bpy.types.Object, bpy.types.Object]:
    """Build mesh + Armature in Blender Z-up coords (facing -Y -> +Z in Three.js Y-up)."""
    # Bone index map
    bone_names = [
        "root",      # 0
        "body",      # 1
        "pincer_L",  # 2
        "pincer_R",  # 3
        "tail_1",    # 4
        "tail_2",    # 5
        "tail_3",    # 6
        "stinger",   # 7
    ]

    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    deform_layer = bm.verts.layers.deform.new()

    # Orientation: head toward -Y (becomes +Z in Three.js with export_yup=True),
    # tail toward +Y (becomes -Z in Three.js), up is +Z (becomes +Y in Three.js).
    # Body sits around z = 0.014 m, legs reach down to z = 0.000 m.

    # 1. Prosoma (cephalothorax shield) -> bone "body" (1)
    add_ellipsoid_part(
        bm, uv_layer, deform_layer, 1,
        center=(0.0, -0.020, 0.015),
        radii=(0.016, 0.017, 0.0085),
        rot_xyz=(0.05, 0.0, 0.0),
        n_seg=10, n_rings=5,
        u_range=(0.02, 0.30), v_range=(0.52, 0.96),
        flatten_bottom=0.35,
    )

    # 2. 6-plate tapered mesosoma (armored abdomen) -> bone "body" (1)
    for k in range(6):
        frac = k / 5.0
        cy = -0.002 + k * 0.0095
        rx = 0.0185 * (1.0 - 0.32 * (frac - 0.25) ** 2)
        rz = 0.0095 * (1.0 - 0.22 * frac)
        u0 = 0.32 + (k % 3) * 0.11
        v0 = 0.52 + (k // 3) * 0.22
        add_ellipsoid_part(
            bm, uv_layer, deform_layer, 1,
            center=(0.0, cy, 0.0155 + 0.0015 * math.sin(frac * math.pi)),
            radii=(rx, 0.0072, rz),
            rot_xyz=(-0.06 * frac, 0.0, 0.0),
            n_seg=10, n_rings=4,
            u_range=(u0, u0 + 0.095), v_range=(v0, v0 + 0.19),
            flatten_bottom=0.3,
        )

    # 3. 5-segment curled metasoma (tail) arcing up & forward over back
    # Assigned to tail_1 (4), tail_2 (5), tail_3 (6)
    tail_segs = [
        # (bone_idx, center, radii, pitch_x)
        (4, (0.0, 0.054, 0.020), (0.0072, 0.0085, 0.0068), 0.35),
        (4, (0.0, 0.064, 0.031), (0.0062, 0.0085, 0.0060), 0.85),
        (5, (0.0, 0.066, 0.045), (0.0056, 0.0085, 0.0055), 1.45),
        (5, (0.0, 0.059, 0.058), (0.0050, 0.0082, 0.0049), 2.05),
        (6, (0.0, 0.046, 0.065), (0.0045, 0.0078, 0.0044), 2.65),
    ]
    for idx, (b_idx, ctr, rads, pitch) in enumerate(tail_segs):
        u0 = 0.66 + (idx % 2) * 0.16
        v0 = 0.52 + (idx // 2) * 0.15
        add_ellipsoid_part(
            bm, uv_layer, deform_layer, b_idx,
            center=ctr, radii=rads, rot_xyz=(pitch, 0.0, 0.0),
            n_seg=8, n_rings=4,
            u_range=(u0, u0 + 0.14), v_range=(v0, v0 + 0.13),
        )

    # 4. Venom vesicle (telson) + curved sharp stinger (aculeus) -> bone "stinger" (7)
    add_ellipsoid_part(
        bm, uv_layer, deform_layer, 7,
        center=(0.0, 0.033, 0.066),
        radii=(0.0048, 0.0068, 0.0048),
        rot_xyz=(0.25, 0.0, 0.0),
        n_seg=8, n_rings=4,
        u_range=(0.82, 0.98), v_range=(0.82, 0.97),
    )
    add_limb_chain(
        bm, uv_layer, deform_layer, 7,
        points=[
            (0.0, 0.028, 0.066),
            (0.0, 0.020, 0.064),
            (0.0, 0.015, 0.058),
            (0.0, 0.014, 0.052),
        ],
        radii=[0.0028, 0.0019, 0.0011, 0.0003],
        n_sides=6,
        u_range=(0.82, 0.98), v_range=(0.35, 0.48),
    )

    # 5. Pair of articulated pedipalps (arms + bulbous chela + curved pincer fingers)
    for side_idx, sign in enumerate((-1.0, 1.0)):
        b_idx = 2 if sign < 0 else 3  # pincer_L / pincer_R
        u_base = 0.02 if sign < 0 else 0.26
        # Upper & forearm reaching forward-outward
        add_limb_chain(
            bm, uv_layer, deform_layer, b_idx,
            points=[
                (sign * 0.014, -0.028, 0.015),
                (sign * 0.030, -0.036, 0.016),
                (sign * 0.038, -0.050, 0.015),
            ],
            radii=[0.0045, 0.0050, 0.0054],
            n_sides=6,
            u_range=(u_base, u_base + 0.11), v_range=(0.26, 0.48),
        )
        # Bulbous chela palm
        add_ellipsoid_part(
            bm, uv_layer, deform_layer, b_idx,
            center=(sign * 0.035, -0.060, 0.015),
            radii=(0.0072, 0.0105, 0.0058),
            rot_xyz=(0.0, 0.0, sign * 0.38),
            n_seg=8, n_rings=4,
            u_range=(u_base + 0.12, u_base + 0.22), v_range=(0.26, 0.48),
        )
        # Outer fixed finger + inner movable finger forming an open claw
        add_limb_chain(
            bm, uv_layer, deform_layer, b_idx,
            points=[
                (sign * 0.037, -0.068, 0.015),
                (sign * 0.034, -0.079, 0.014),
                (sign * 0.026, -0.086, 0.013),
            ],
            radii=[0.0032, 0.0021, 0.0006],
            n_sides=5,
            u_range=(u_base, u_base + 0.10), v_range=(0.04, 0.22),
        )
        add_limb_chain(
            bm, uv_layer, deform_layer, b_idx,
            points=[
                (sign * 0.029, -0.067, 0.014),
                (sign * 0.023, -0.075, 0.013),
                (sign * 0.021, -0.082, 0.013),
            ],
            radii=[0.0026, 0.0017, 0.0005],
            n_sides=5,
            u_range=(u_base + 0.11, u_base + 0.21), v_range=(0.04, 0.22),
        )

    # 6. 4 pairs (8 total) of jointed walking legs splayed to z = 0.000 -> bone "body" (1)
    leg_y_anchors = [-0.016, -0.004, 0.009, 0.022]
    leg_y_sweep = [-0.024, -0.006, 0.018, 0.040]
    leg_reach_x = [0.040, 0.048, 0.052, 0.050]
    for li in range(4):
        for sign_idx, sign in enumerate((-1.0, 1.0)):
            y0 = leg_y_anchors[li]
            y_tip = leg_y_sweep[li]
            rx = leg_reach_x[li]
            u0 = 0.50 + (li % 2) * 0.16 + sign_idx * 0.08
            v0 = 0.04 + (li // 2) * 0.16
            add_limb_chain(
                bm, uv_layer, deform_layer, 1,
                points=[
                    (sign * 0.014, y0, 0.013),
                    (sign * (rx * 0.58), y0 + (y_tip - y0) * 0.38, 0.021),
                    (sign * (rx * 0.88), y0 + (y_tip - y0) * 0.78, 0.009),
                    (sign * rx, y_tip, 0.000),
                ],
                radii=[0.0028, 0.0024, 0.0018, 0.0007],
                n_sides=5,
                u_range=(u0, u0 + 0.07), v_range=(v0, v0 + 0.14),
            )

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("treasury_small_scorpion_mesh")
    bm.to_mesh(mesh)
    bm.free()

    mesh_obj = bpy.data.objects.new("treasury_small_scorpion", mesh)
    bpy.context.collection.objects.link(mesh_obj)

    for bname in bone_names:
        mesh_obj.vertex_groups.new(name=bname)

    # Create real Blender Armature matching the anatomical parts
    arm_data = bpy.data.armatures.new("treasury_small_scorpion_armature")
    arm_obj = bpy.data.objects.new("treasury_small_scorpion_rig", arm_data)
    bpy.context.collection.objects.link(arm_obj)

    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="EDIT")
    eb = arm_data.edit_bones

    b_root = eb.new("root")
    b_root.head = (0.0, 0.0, 0.0)
    b_root.tail = (0.0, 0.0, 0.015)

    b_body = eb.new("body")
    b_body.parent = b_root
    b_body.head = (0.0, 0.0, 0.015)
    b_body.tail = (0.0, -0.025, 0.015)

    b_pl = eb.new("pincer_L")
    b_pl.parent = b_body
    b_pl.head = (-0.014, -0.028, 0.015)
    b_pl.tail = (-0.035, -0.070, 0.015)

    b_pr = eb.new("pincer_R")
    b_pr.parent = b_body
    b_pr.head = (0.014, -0.028, 0.015)
    b_pr.tail = (0.035, -0.070, 0.015)

    b_t1 = eb.new("tail_1")
    b_t1.parent = b_body
    b_t1.head = (0.0, 0.048, 0.017)
    b_t1.tail = (0.0, 0.066, 0.036)

    b_t2 = eb.new("tail_2")
    b_t2.parent = b_t1
    b_t2.use_connect = True
    b_t2.tail = (0.0, 0.056, 0.060)

    b_t3 = eb.new("tail_3")
    b_t3.parent = b_t2
    b_t3.use_connect = True
    b_t3.tail = (0.0, 0.039, 0.066)

    b_st = eb.new("stinger")
    b_st.parent = b_t3
    b_st.use_connect = True
    b_st.tail = (0.0, 0.015, 0.056)

    bpy.ops.object.mode_set(mode="OBJECT")

    # Parent mesh to armature with Armature modifier
    mesh_obj.parent = arm_obj
    mod = mesh_obj.modifiers.new(name="Armature", type="ARMATURE")
    mod.object = arm_obj

    return arm_obj, mesh_obj


def fbm2d(u: np.ndarray, v: np.ndarray, seed: int = 0) -> np.ndarray:
    out = np.zeros_like(u, dtype=np.float32)
    amp = 0.5
    freq = 1.0
    for oct_i in range(4):
        ph1 = seed * 1.91 + oct_i * 2.27
        ph2 = seed * 3.11 + oct_i * 1.63
        n = (
            np.sin(u * freq * 6.28318 * 3.0 + ph1) * np.cos(v * freq * 6.28318 * 3.0 + ph2)
            + np.sin((u * 1.6 + v * 1.4) * freq * 6.28318 * 2.0 + ph2)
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

    bpy.ops.mesh.primitive_plane_add(size=0.6, location=(0.0, 0.0, -0.0005))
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
    ao = np.clip(px[:, :, 0], 0.25, 1.0)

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

    n1 = fbm2d(u * 5.0, v * 5.0, seed=19)
    n2 = fbm2d(u * 14.0, v * 14.0, seed=43)
    speckle = (n2 > 0.68).astype(np.float32)

    # Matte dark-brown speckled desert scorpion chitin with lighter amber-tan joints/legs
    # Lower-right legs/stinger slightly warmer amber-brown
    amber_zone = (u > 0.48) & (v < 0.48)
    r = np.where(amber_zone, 0.28 + 0.10 * n1, 0.18 + 0.09 * n1 - 0.05 * speckle)
    g = np.where(amber_zone, 0.18 + 0.07 * n1, 0.11 + 0.06 * n1 - 0.04 * speckle)
    b = np.where(amber_zone, 0.09 + 0.04 * n1, 0.06 + 0.03 * n1 - 0.02 * speckle)

    albedo = np.stack([r, g, b], axis=-1)
    albedo_path = os.path.join(out_dir, "small_scorpion_albedo.png")
    save_rgb_png(np.clip(albedo * 255.0, 0, 255).astype(np.uint8), albedo_path)

    # Normal map: granular chitin bumps + subtle plate ridges
    height = 0.55 * fbm2d(u * 9.0, v * 9.0, seed=67) + 0.25 * n2
    gy, gx = np.gradient(height)
    nx = -gx * 1.9
    ny = -gy * 1.9
    nz = np.ones_like(nx)
    inv_len = 1.0 / np.sqrt(nx * nx + ny * ny + nz * nz)
    norm = np.stack([(nx * inv_len) * 0.5 + 0.5, (ny * inv_len) * 0.5 + 0.5, (nz * inv_len) * 0.5 + 0.5], axis=-1)
    normal_path = os.path.join(out_dir, "small_scorpion_normal.png")
    save_rgb_png(np.clip(norm * 255.0, 0, 255).astype(np.uint8), normal_path)

    # ORM: R=Cycles AO, G=Roughness (matte-satin chitin 0.58..0.76), B=Metalness (0.04)
    rough = 0.58 + 0.18 * n1
    metal = np.full_like(rough, 0.04)
    orm = np.stack([ao_map, rough, metal], axis=-1)
    orm_path = os.path.join(out_dir, "small_scorpion_orm.png")
    save_rgb_png(np.clip(orm * 255.0, 0, 255).astype(np.uint8), orm_path)

    return albedo_path, normal_path, orm_path


def assign_export_material(mesh_obj: bpy.types.Object) -> None:
    mat = bpy.data.materials.new("treasury_small_scorpion_mat")
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = (0.18, 0.11, 0.06, 1.0)
        bsdf.inputs["Metallic"].default_value = 0.04
        bsdf.inputs["Roughness"].default_value = 0.66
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
    arm_obj, mesh_obj = build_rigged_scorpion()

    bpy.ops.object.select_all(action="DESELECT")
    mesh_obj.select_set(True)
    bpy.context.view_layer.objects.active = mesh_obj
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.quads_convert_to_tris()
    bpy.ops.object.mode_set(mode="OBJECT")

    tri_count = len(mesh_obj.data.polygons)
    bone_count = len(arm_obj.data.bones)
    print(f"[build_small_scorpion] Triangles: {tri_count}, Bones: {bone_count}")

    ao_map = bake_cycles_ao(mesh_obj, 128)
    albedo_p, normal_p, orm_p = generate_textures(ao_map, args.out_dir)

    assign_export_material(mesh_obj)
    bpy.ops.object.select_all(action="DESELECT")
    arm_obj.select_set(True)
    mesh_obj.select_set(True)
    bpy.context.view_layer.objects.active = arm_obj

    glb_path = os.path.join(args.out_dir, "small_scorpion.glb")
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
    print(f"[build_small_scorpion] TOTAL: {total_b:,} B")


if __name__ == "__main__":
    main()
