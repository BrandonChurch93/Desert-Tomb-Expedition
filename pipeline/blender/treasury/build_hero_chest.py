"""Build Treasury hero chest lid, rim collar, and woven lining cushion GLB + 512x512 PBR maps.

Produces:
  - hero_chest.glb (two meshes: treasury_hero_chest_lid in hinge-local space; treasury_hero_chest_rim_cloth in world space)
  - hero_chest_albedo.png (512x512, sRGB, script-synthesised + Cycles AO)
  - hero_chest_normal.png (512x512, tangent-space normal)
  - hero_chest_orm.png    (512x512, R=Cycles AO, G=Roughness, B=Metallic)

Usage:
  blender -b --factory-startup --python pipeline/blender/treasury/build_hero_chest.py -- --out /dev/shm/q3_hero_chest_out
"""
import argparse
import math
import os
import struct
import sys
import zlib

import bpy
import bmesh
import numpy as np
from mathutils import Matrix, Vector


def write_rgb_png(path: str, arr_u8: np.ndarray) -> None:
    """Write an 8-bit RGB PNG (H, W, 3) using lossless PNG Up-filter (2) + zlib level 9."""
    h, w, c = arr_u8.shape
    assert c == 3
    rows = []
    prev = np.zeros((w, 3), dtype=np.uint8)
    for y in range(h):
        cur = arr_u8[y]
        diff = ((cur.astype(np.int16) - prev.astype(np.int16)) & 0xFF).astype(np.uint8)
        rows.append(b"\x02" + diff.tobytes())
        prev = cur
    compressed = zlib.compress(b"".join(rows), 9)

    def chunk(tag: bytes, data: bytes) -> bytes:
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)

    ihdr = struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0)
    with open(path, "wb") as f:
        f.write(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", compressed) + chunk(b"IEND", b""))


def parse_args():
    argv = sys.argv
    if "--" in argv:
        argv = argv[argv.index("--") + 1 :]
    else:
        argv = []
    p = argparse.ArgumentParser()
    p.add_argument("--out", required=True)
    return p.parse_args(argv)


def to_blender(tx: float, ty: float, tz: float) -> Vector:
    """Map Three.js (X, Y, Z) -> Blender Z-up (X, -Z, Y) so glTF export_yup=True lands at (tx, ty, tz)."""
    return Vector((tx, -tz, ty))


def add_box_three(
    bm: bmesh.types.BMesh,
    uv_layer,
    sx: float,
    sy: float,
    sz: float,
    cx: float,
    cy: float,
    cz: float,
    rot_z_three: float,
    uv_box: tuple[float, float, float, float],
):
    """Add an oriented box in Three.js coordinates into bmesh with UVs mapped into uv_box=(u0,v0,u1,v1)."""
    u0, v0, u1, v1 = uv_box
    hx, hy, hz = sx * 0.5, sy * 0.5, sz * 0.5
    cz_r = math.cos(rot_z_three)
    sz_r = math.sin(rot_z_three)
    local_corners = [
        (-hx, -hy, -hz),
        (hx, -hy, -hz),
        (hx, hy, -hz),
        (-hx, hy, -hz),
        (-hx, -hy, hz),
        (hx, -hy, hz),
        (hx, hy, hz),
        (-hx, hy, hz),
    ]
    verts = []
    for lx, ly, lz in local_corners:
        rx = lx * cz_r - ly * sz_r + cx
        ry = lx * sz_r + ly * cz_r + cy
        rz = lz + cz
        verts.append(bm.verts.new(to_blender(rx, ry, rz)))

    faces_idx = [
        (0, 3, 2, 1),  # -z
        (4, 5, 6, 7),  # +z
        (0, 1, 5, 4),  # -y
        (2, 3, 7, 6),  # +y
        (0, 4, 7, 3),  # -x
        (1, 2, 6, 5),  # +x
    ]
    for fi in faces_idx:
        f = bm.faces.new([verts[i] for i in fi])
        f.smooth = False
        uvs = [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]
        for loop, uv in zip(f.loops, uvs):
            loop[uv_layer].uv = uv


def add_dome_rivet(
    bm: bmesh.types.BMesh,
    uv_layer,
    cx: float,
    cy: float,
    cz: float,
    radius: float,
    uv_box: tuple[float, float, float, float],
):
    u0, v0, u1, v1 = uv_box
    um, vm = (u0 + u1) * 0.5, (v0 + v1) * 0.5
    du, dv = (u1 - u0) * 0.25, (v1 - v0) * 0.25
    ret = bmesh.ops.create_icosphere(
        bm,
        subdivisions=1,
        radius=radius,
        matrix=Matrix.Translation(to_blender(cx, cy, cz)),
    )
    vset = set(ret["verts"])
    for f in bm.faces:
        if all(v in vset for v in f.verts):
            f.smooth = True
            for loop in f.loops:
                loop[uv_layer].uv = (um + (loop.vert.co.x % 0.01) * du, vm + (loop.vert.co.y % 0.01) * dv)


def build_lid_mesh() -> bpy.types.Object:
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")

    # Atlas bands:
    # Wood:   u in [0.02, 0.48], v in [0.02, 0.98]
    # Bronze: u in [0.52, 0.98], v in [0.52, 0.98]
    wood_uv = (0.04, 0.04, 0.46, 0.96)
    bronze_uv = (0.54, 0.54, 0.96, 0.96)

    lid_span_x = 0.55
    lid_span_z = 1.07
    arch_h = 0.233
    stave_thickness = 0.026
    arch_steps = 13

    def vault_y(t: float) -> float:
        return arch_h * math.sqrt(max(0.0, 4.0 * t * (1.0 - t)))

    for k in range(arch_steps):
        t0 = k / arch_steps
        t1 = (k + 1) / arch_steps
        tm = 0.5 * (t0 + t1)
        x0 = -lid_span_x * t0
        x1 = -lid_span_x * t1
        y0 = vault_y(t0)
        y1 = vault_y(t1)
        seg_len = math.hypot(x1 - x0, y1 - y0) + 0.006
        ang = math.atan2(y1 - y0, x1 - x0)
        mx = 0.5 * (x0 + x1)
        my = 0.5 * (y0 + y1)
        stave_thick = stave_thickness + (0.0018 if k % 2 == 0 else 0.0)

        # Cedar stave plank (each stave slices a horizontal band of wood UV for natural plank variation)
        v_lo = 0.04 + (k / arch_steps) * 0.88
        v_hi = v_lo + (0.88 / arch_steps) * 0.92
        add_box_three(
            bm,
            uv_layer,
            seg_len,
            stave_thick,
            lid_span_z,
            mx,
            my + stave_thick * 0.45,
            0.0,
            ang,
            (0.04, v_lo, 0.46, v_hi),
        )

        # Three arched weathered bronze straps + dome rivets
        nx = -math.sin(ang)
        ny = math.cos(ang)
        for frac in (-0.38, 0.0, 0.38):
            add_box_three(
                bm,
                uv_layer,
                seg_len + 0.004,
                stave_thick + 0.013,
                0.052,
                mx,
                my + stave_thick * 0.48,
                frac * lid_span_z,
                ang,
                bronze_uv,
            )
            if k % 2 == 1:
                add_dome_rivet(
                    bm,
                    uv_layer,
                    mx + nx * (stave_thick * 0.96),
                    my + ny * (stave_thick * 0.96),
                    frac * lid_span_z,
                    0.010,
                    bronze_uv,
                )

        # Forged bronze end-cheek rim bindings
        for side in (-1, 1):
            add_box_three(
                bm,
                uv_layer,
                seg_len + 0.004,
                stave_thick + 0.010,
                0.028,
                mx,
                my + stave_thick * 0.47,
                side * (lid_span_z * 0.5 - 0.010),
                ang,
                bronze_uv,
            )

        # Arched timber end-cheeks sealing -z and +z ends
        slice_h = max(0.03, vault_y(tm))
        slice_w = lid_span_x / arch_steps + 0.008
        for side in (-1, 1):
            add_box_three(
                bm,
                uv_layer,
                slice_w,
                slice_h,
                0.036,
                mx,
                slice_h * 0.5,
                side * (lid_span_z * 0.5 - 0.018),
                0.0,
                wood_uv,
            )

    # Front lip rail & rear hinge rail
    add_box_three(bm, uv_layer, 0.042, 0.052, lid_span_z, -lid_span_x + 0.02, 0.006, 0.0, 0.0, wood_uv)
    add_box_three(bm, uv_layer, 0.040, 0.036, lid_span_z, -0.02, 0.018, 0.0, 0.0, wood_uv)

    # Front bronze lockplate escutcheon + hasp clasp + stud
    add_box_three(bm, uv_layer, 0.016, 0.068, 0.145, -lid_span_x - 0.002, 0.016, 0.0, 0.0, bronze_uv)
    add_box_three(bm, uv_layer, 0.032, 0.088, 0.056, -lid_span_x - 0.010, 0.018, 0.0, 0.0, bronze_uv)
    add_dome_rivet(bm, uv_layer, -lid_span_x - 0.024, 0.008, 0.0, 0.015, bronze_uv)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("treasury_hero_chest_lid")
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new("treasury_hero_chest_lid", mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def build_rim_and_cloth_mesh() -> bpy.types.Object:
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")

    wood_uv = (0.04, 0.04, 0.46, 0.96)
    cloth_u0, cloth_v0, cloth_u1, cloth_v1 = 0.54, 0.04, 0.96, 0.46

    rim_cx = 10.865
    rim_cz = -39.962
    rim_outer_x = 0.54
    rim_outer_z = 1.05
    rim_thick = 0.048
    rim_h = 0.052
    rim_y = -2.705

    # 4 cedar rim walls
    add_box_three(bm, uv_layer, rim_thick, rim_h, rim_outer_z, rim_cx - rim_outer_x * 0.5 + rim_thick * 0.5, rim_y, rim_cz, 0.0, wood_uv)
    add_box_three(bm, uv_layer, rim_thick, rim_h, rim_outer_z, rim_cx + rim_outer_x * 0.5 - rim_thick * 0.5, rim_y, rim_cz, 0.0, wood_uv)
    add_box_three(bm, uv_layer, rim_outer_x - rim_thick * 2.0, rim_h, rim_thick, rim_cx, rim_y, rim_cz - rim_outer_z * 0.5 + rim_thick * 0.5, 0.0, wood_uv)
    add_box_three(bm, uv_layer, rim_outer_x - rim_thick * 2.0, rim_h, rim_thick, rim_cx, rim_y, rim_cz + rim_outer_z * 0.5 - rim_thick * 0.5, 0.0, wood_uv)

    # Draped folded linen cushion tucked into all 4 square corners (exact scorpion contact surface)
    cloth_w = rim_outer_x - rim_thick * 2.0  # 0.444 m
    cloth_d = rim_outer_z - rim_thick * 2.0  # 0.954 m
    cloth_base_y = -2.678

    def cloth_y(lx: float, lz: float) -> float:
        nx = max(-1.0, min(1.0, lx / (cloth_w * 0.5)))
        nz = max(-1.0, min(1.0, lz / (cloth_d * 0.5)))
        ax = abs(nx)
        az = abs(nz)
        cushion_dom = (max(0.0, 1.0 - ax * ax * 0.88) ** 0.75) * (max(0.0, 1.0 - az * az * 0.82) ** 0.70)
        center_nest = math.exp(-(nx * nx * 4.5 + nz * nz * 6.5)) * 0.018
        cushion_lift = cushion_dom * 0.036 - center_nest
        corner_dist = abs(ax - az)
        in_corner = ((ax - 0.62) / 0.38) * ((az - 0.62) / 0.38) if (ax > 0.62 and az > 0.62) else 0.0
        miter_crease = in_corner * (math.exp(-corner_dist * 14.0) * -0.014 + 0.004)
        edge_tuck = -(max(ax, az) ** 4.0) * 0.018
        diag1 = math.sin(lx * 18.5 + lz * 9.5 + 0.35)
        diag2 = math.sin(lz * 14.5 - lx * 13.0 - 0.65)
        corner_rad = math.sin((ax - az) * 14.0) * in_corner * 0.005
        pleat_ridge = (1.0 - abs(diag1)) * 0.016 + (1.0 - abs(diag2)) * 0.011
        soft_wave = math.cos(lz * 6.4 + lx * 4.8) * 0.007
        edge_damp = max(0.18, 1.0 - (max(ax, az) ** 4.5) * 0.78)
        fold_h = (pleat_ridge + soft_wave) * edge_damp + corner_rad
        return cushion_lift + edge_tuck + miter_crease + fold_h

    nx_seg = 16
    nz_seg = 24
    grid = []
    for iz in range(nz_seg + 1):
        row = []
        fz = iz / nz_seg
        lz = (fz - 0.5) * cloth_d
        for ix in range(nx_seg + 1):
            fx = ix / nx_seg
            lx = (fx - 0.5) * cloth_w
            ty = cloth_base_y + cloth_y(lx, lz)
            v = bm.verts.new(to_blender(rim_cx + lx, ty, rim_cz + lz))
            row.append((v, fx, fz))
        grid.append(row)

    for iz in range(nz_seg):
        for ix in range(nx_seg):
            v00, fx0, fz0 = grid[iz][ix]
            v10, fx1, _ = grid[iz][ix + 1]
            v11, _, fz1 = grid[iz + 1][ix + 1]
            v01, _, _ = grid[iz + 1][ix]
            f = bm.faces.new((v00, v10, v11, v01))
            f.smooth = True
            uvs = [
                (cloth_u0 + fx0 * (cloth_u1 - cloth_u0), cloth_v0 + fz0 * (cloth_v1 - cloth_v0)),
                (cloth_u0 + fx1 * (cloth_u1 - cloth_u0), cloth_v0 + fz0 * (cloth_v1 - cloth_v0)),
                (cloth_u0 + fx1 * (cloth_u1 - cloth_u0), cloth_v0 + fz1 * (cloth_v1 - cloth_v0)),
                (cloth_u0 + fx0 * (cloth_u1 - cloth_u0), cloth_v0 + fz1 * (cloth_v1 - cloth_v0)),
            ]
            for loop, uv in zip(f.loops, uvs):
                loop[uv_layer].uv = uv

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("treasury_hero_chest_rim_cloth")
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new("treasury_hero_chest_rim_cloth", mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def bake_cycles_ao(objs: list[bpy.types.Object], size: int = 256) -> np.ndarray:
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 16
    scene.cycles.use_adaptive_sampling = False
    scene.cycles.bake_type = "AO"

    ao_img = bpy.data.images.new("AO_Bake", width=size, height=size, alpha=False, float_buffer=True)
    mat = bpy.data.materials.new("AO_Mat")
    mat.use_nodes = True
    nt = mat.node_tree
    tex_node = nt.nodes.new("ShaderNodeTexImage")
    tex_node.image = ao_img
    nt.nodes.active = tex_node

    for obj in objs:
        obj.data.materials.clear()
        obj.data.materials.append(mat)

    bpy.ops.object.select_all(action="DESELECT")
    for obj in objs:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.bake(type="AO", margin=4, use_clear=True)

    px = np.array(ao_img.pixels[:], dtype=np.float32).reshape((size, size, 4))
    ao = np.clip(px[:, :, 0], 0.25, 1.0)
    # Flip vertically because Blender image origin is bottom-left while PIL is top-left
    return np.flipud(ao)


def synthesise_maps(out_dir: str, ao_map: np.ndarray, size: int = 256):
    """Synthesise 256x256 albedo, tangent normal, and ORM maps (script-synthesised + Cycles AO bake)."""
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32) / float(size)
    # Convert PIL y (top-down) to UV v (bottom-up)
    u = xx
    v = 1.0 - yy

    albedo = np.zeros((size, size, 3), dtype=np.float32)
    height = np.zeros((size, size), dtype=np.float32)
    rough = np.full((size, size), 0.72, dtype=np.float32)
    metal = np.zeros((size, size), dtype=np.float32)

    # 1) Left half (u < 0.50): Aged dark cedar wood with stave seams & smooth harmonic wood grain
    wood_mask = u < 0.50
    grain = (
        0.5
        + 0.28 * np.sin(v * 96.0 + 1.8 * np.sin(u * 18.0 + v * 6.0))
        + 0.14 * np.sin(v * 160.0 + u * 12.0)
        + 0.06 * np.cos(u * 24.0 - v * 14.0)
    )
    grain = np.clip(grain, 0.0, 1.0)
    stave_band = np.floor(v * 13.0)
    stave_var = 0.88 + 0.18 * np.sin(stave_band * 2.17 + 0.4)
    stave_seam = np.clip(np.abs(((v * 13.0) % 1.0) - 0.5) * 2.0, 0.0, 1.0)
    seam_dark = np.where(stave_seam > 0.92, 0.45, 1.0)

    w_r = np.clip((0.28 + 0.13 * grain) * stave_var * seam_dark, 0.05, 0.65)
    w_g = np.clip((0.17 + 0.08 * grain) * stave_var * seam_dark, 0.03, 0.45)
    w_b = np.clip((0.09 + 0.05 * grain) * stave_var * seam_dark, 0.02, 0.28)
    albedo[wood_mask, 0] = w_r[wood_mask]
    albedo[wood_mask, 1] = w_g[wood_mask]
    albedo[wood_mask, 2] = w_b[wood_mask]
    height[wood_mask] = (grain * 0.50 * seam_dark)[wood_mask]
    rough[wood_mask] = np.clip(0.64 + 0.16 * (1.0 - grain), 0.52, 0.88)[wood_mask]
    metal[wood_mask] = 0.0

    # 2) Top-right quadrant (u >= 0.50, v >= 0.50): Hammered weathered bronze straps & clasp
    bronze_mask = (u >= 0.50) & (v >= 0.50)
    hammer = (
        0.5
        + 0.26 * np.sin(u * 64.0 + np.cos(v * 58.0)) * np.cos(v * 66.0)
        + 0.10 * np.sin(u * 108.0 - v * 96.0)
    )
    hammer = np.clip(hammer, 0.0, 1.0)
    patina = np.clip(0.5 + 0.4 * np.sin(u * 28.0 - v * 24.0) * np.cos(v * 32.0), 0.0, 1.0)
    b_r = np.clip(0.32 + 0.16 * hammer - 0.06 * patina, 0.10, 0.65)
    b_g = np.clip(0.24 + 0.12 * hammer + 0.02 * patina, 0.08, 0.55)
    b_b = np.clip(0.14 + 0.07 * hammer + 0.04 * patina, 0.05, 0.35)
    albedo[bronze_mask, 0] = b_r[bronze_mask]
    albedo[bronze_mask, 1] = b_g[bronze_mask]
    albedo[bronze_mask, 2] = b_b[bronze_mask]
    height[bronze_mask] = (hammer * 0.60)[bronze_mask]
    rough[bronze_mask] = np.clip(0.36 + 0.18 * patina + 0.08 * (1.0 - hammer), 0.28, 0.64)[bronze_mask]
    metal[bronze_mask] = np.clip(0.88 - 0.16 * patina, 0.65, 0.94)[bronze_mask]

    # 3) Bottom-right quadrant (u >= 0.50, v < 0.50): Woven linen/burlap cloth lining
    cloth_mask = (u >= 0.50) & (v < 0.50)
    warp = 0.5 + 0.5 * np.sin(u * 140.0)
    weft = 0.5 + 0.5 * np.sin(v * 140.0)
    weave = np.clip(0.55 * warp + 0.45 * weft, 0.0, 1.0)
    fold_tone = 0.84 + 0.16 * np.sin(u * 24.0 + v * 16.0) * np.cos(v * 20.0 - u * 12.0)
    c_r = np.clip((0.52 + 0.14 * weave) * fold_tone, 0.18, 0.78)
    c_g = np.clip((0.44 + 0.12 * weave) * fold_tone, 0.14, 0.68)
    c_b = np.clip((0.30 + 0.09 * weave) * fold_tone, 0.10, 0.50)
    albedo[cloth_mask, 0] = c_r[cloth_mask]
    albedo[cloth_mask, 1] = c_g[cloth_mask]
    albedo[cloth_mask, 2] = c_b[cloth_mask]
    height[cloth_mask] = (weave * 0.65)[cloth_mask]
    rough[cloth_mask] = np.clip(0.84 + 0.10 * (1.0 - weave), 0.78, 0.96)[cloth_mask]
    metal[cloth_mask] = 0.0

    # Gently ground albedo with Cycles AO
    ao_albedo = 0.72 + 0.28 * ao_map[:, :, None]
    albedo = np.clip(albedo * ao_albedo, 0.0, 1.0)

    # Tangent-space normal from height Sobel gradient
    gx = np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)
    gy = np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)
    strength = 1.6
    nx = -gx * strength
    ny = -gy * strength
    nz = np.ones_like(height)
    nlen = np.sqrt(nx * nx + ny * ny + nz * nz) + 1e-6
    normal = np.stack([(nx / nlen) * 0.5 + 0.5, (ny / nlen) * 0.5 + 0.5, (nz / nlen) * 0.5 + 0.5], axis=-1)

    orm = np.stack([ao_map, rough, metal], axis=-1)

    write_rgb_png(
        os.path.join(out_dir, "hero_chest_albedo.png"),
        (np.clip(albedo, 0.0, 1.0) * 255.0).astype(np.uint8),
    )
    write_rgb_png(
        os.path.join(out_dir, "hero_chest_normal.png"),
        (np.clip(normal, 0.0, 1.0) * 255.0).astype(np.uint8),
    )
    write_rgb_png(
        os.path.join(out_dir, "hero_chest_orm.png"),
        (np.clip(orm, 0.0, 1.0) * 255.0).astype(np.uint8),
    )


def main():
    args = parse_args()
    os.makedirs(args.out, exist_ok=True)

    bpy.ops.wm.read_factory_settings(use_empty=True)
    lid_obj = build_lid_mesh()
    rim_cloth_obj = build_rim_and_cloth_mesh()

    ao_map = bake_cycles_ao([lid_obj, rim_cloth_obj], size=256)
    synthesise_maps(args.out, ao_map, size=256)

    # Strip bake material before exporting clean untextured GLB (runtime attaches external PBR maps)
    for obj in (lid_obj, rim_cloth_obj):
        obj.data.materials.clear()

    bpy.ops.object.select_all(action="DESELECT")
    lid_obj.select_set(True)
    rim_cloth_obj.select_set(True)
    bpy.context.view_layer.objects.active = lid_obj

    glb_path = os.path.join(args.out, "hero_chest.glb")
    bpy.ops.export_scene.gltf(
        filepath=glb_path,
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_apply=True,
        export_materials="NONE",
        export_normals=True,
        export_texcoords=True,
    )
    lid_tris = sum(len(p.vertices) - 2 for p in lid_obj.data.polygons)
    rim_tris = sum(len(p.vertices) - 2 for p in rim_cloth_obj.data.polygons)
    print(f"EXPORTED hero_chest.glb: lid={lid_tris} tris, rim_cloth={rim_tris} tris, total={lid_tris + rim_tris} tris")


if __name__ == "__main__":
    main()
