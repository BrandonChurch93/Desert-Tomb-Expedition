#!/usr/bin/env python3
"""Deterministic Blender 4.5.17 build for `gallery_king3_rubble` (Area 7, Gallery of Kings).

Replaces the runtime procedural Icosahedron/Octahedron rubble generator in
`src/world/gallery/kings/loader.ts` with a pre-built, 2-run SHA-256 deterministic
Blender GLB (`public/assets/gallery/kings/king3/rubble.glb`).

Geometry & placement match `KING3_RUBBLE` in `src/world/gallery/kings/spec.ts`:
- 4 large fractured sandstone chunks broken from King 3's inner plinth corner
- 20 floor-scatter fractured limestone blocks & flat broken plinth slabs settled into the sand
- 6 plinth-top sandstone wedges tucked beside/under King 3's raised back heels
- 520 sand-dusted angular gravel chips fanning out from the broken plinth onto the aisle

Shading:
- Baked linear `COLOR_0` vertex colors (pillar-3 torch fire shading, fracture cleavage contrast,
  warm sandy-cream upward limestone dust, and soft sand-contact AO; gentler bounce-lit contact
  on plinth-top wedges).
- World-space box-projected `UV0` (zero stretch) paired at runtime with the existing deterministic
  offline limestone texture `public/assets/gallery/kings/shared/rubble_stone_albedo.png` (0 B extra maps).

Run:
    blender --background --factory-startup --python pipeline/blender/gallery_kings/build_king3_rubble.py -- \
        --out public/assets/gallery/kings/king3/rubble.glb
"""

from __future__ import annotations

import argparse
import math
import os
import sys
from pathlib import Path
from typing import Callable

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

# ---- Exact KING3_RUBBLE constants mirrored from src/world/gallery/kings/spec.ts ----
SEED = 30803
FLOOR_CENTRE = (-2.2, -81.55)
FLOOR_HALF = (0.62, 0.75)
FLOOR_Y = -3.5
FLOOR_COUNT = 20
FLOOR_SIZE = (0.094, 0.283)
CHUNKS = (
    (-2.42, -81.62, 0.35),
    (-2.3, -82.4, 0.31),
    (-2.8, -81.3, 0.28),
    (-1.95, -81.95, 0.23),
)
PLINTH_TOP_Y = -2.8
WEDGES = (
    (-3.02, -81.9, 0.1),
    (-2.82, -82.25, 0.085),
    (-3.5, -81.85, 0.075),
    (-2.9, -82.62, 0.07),
    # Broken sandstone plinth wedges tucked directly under King 3's raised back heels & south arch
    (-3.40, -82.32, 0.195),
    (-3.14, -82.42, 0.135),
)
SETTLE = (0.3, 0.85)
BOXINESS = 0.95
PIT = 0.085

GRAVEL_COUNT = 240
GRAVEL_CENTRE = (-2.25, -81.65)
GRAVEL_SIGMA = (0.52, 0.66)
GRAVEL_X_RANGE = (-2.95, -1.0)
GRAVEL_Z_RANGE = (-83.25, -80.15)
GRAVEL_SIZE = (0.016, 0.062)
GRAVEL_SETTLE = (0.35, 0.9)
GRAVEL_DUST = (0.4, 0.85)

# Warm rose-cream weathered sandstone matching Bay 3 broken plinth & aisle sand (sRGB 0..1)
LIT_SRGB = (0.95, 0.68, 0.50)
SHADE_SRGB = (0.36, 0.21, 0.14)
CONTACT_SRGB = (0.14, 0.085, 0.055)
DUST_SRGB = (0.96, 0.72, 0.53)
CONTACT_FADE_M = 0.3
FIRE_M = Vector((-3.4, -1.0, -80.85))
BLOCK_DUST = 0.62


def _u32(v: int) -> int:
    return v & 0xFFFFFFFF


def _imul(a: int, b: int) -> int:
    return ((a & 0xFFFFFFFF) * (b & 0xFFFFFFFF)) & 0xFFFFFFFF


def make_rng(seed: int) -> Callable[[], float]:
    state = _u32(seed)

    def rnd() -> float:
        nonlocal state
        state = _u32(state + 0x6D2B79F5)
        t = state
        t = _imul(t ^ (t >> 15), t | 1)
        t = _u32(t ^ _u32(t + _imul(t ^ (t >> 7), t | 61)))
        return _u32(t ^ (t >> 14)) / 4294967296.0

    return rnd


def rubble_hash(a: int, b: int, c: int, seed: int) -> float:
    h = _u32(_imul(a, 374761393) + _imul(b, 668265263) + _imul(c, 2147483647) + _imul(seed, 1274126177))
    h = _imul(h ^ (h >> 13), 1274126177)
    return _u32(h ^ (h >> 16)) / 4294967296.0


def srgb_to_linear(c: float) -> float:
    if c <= 0.04045:
        return c / 12.92
    return ((c + 0.055) / 1.055) ** 2.4


def rgb_srgb_to_lin(rgb: tuple[float, float, float]) -> tuple[float, float, float]:
    return (srgb_to_linear(rgb[0]), srgb_to_linear(rgb[1]), srgb_to_linear(rgb[2]))


def lerp3(a: tuple[float, float, float], b: tuple[float, float, float], t: float) -> tuple[float, float, float]:
    return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t)


def mul3(a: tuple[float, float, float], s: float) -> tuple[float, float, float]:
    return (a[0] * s, a[1] * s, a[2] * s)


def clamp01(v: float) -> float:
    return 0.0 if v < 0.0 else (1.0 if v > 1.0 else v)


def clamp(v: float, lo: float, hi: float) -> float:
    return lo if v < lo else (hi if v > hi else v)


def q3(v: float) -> int:
    return int(math.floor(v * 997.0 + 0.5))


def gltf_to_blender(p: Vector) -> Vector:
    # Blender glTF exporter with export_yup=True maps Blender (bx, by, bz) -> glTF (bx, bz, -by)
    return Vector((p.x, -p.z, p.y))


def compose_yxz_matrix(pos: tuple[float, float, float], turn: tuple[float, float, float], scale: tuple[float, float, float]) -> Matrix:
    # Three.js Euler(x, y, z, 'YXZ') = R_y(y) @ R_x(x) @ R_z(z)
    rot = Euler((turn[0], turn[1], turn[2]), "YXZ").to_matrix().to_4x4()
    mat_t = Matrix.Translation(Vector(pos))
    mat_s = Matrix.Diagonal((scale[0], scale[1], scale[2], 1.0))
    return mat_t @ rot @ mat_s


def generate_blocks() -> list[dict]:
    rnd = make_rng(SEED)
    blocks: list[dict] = []

    def on_floor(x: float, z: float, size: float) -> None:
        half = (
            size * (0.8 + 0.45 * rnd()),
            size * (0.5 + 0.35 * rnd()),
            size * (0.75 + 0.45 * rnd()),
        )
        settle = SETTLE[0] + (SETTLE[1] - SETTLE[0]) * rnd()
        blocks.append(
            {
                "position": (x, FLOOR_Y + half[1] * (1.0 - settle), z),
                "halfSize": half,
                "turn": ((rnd() - 0.5) * 0.6, rnd() * math.tau, (rnd() - 0.5) * 0.6),
                "baseY": FLOOR_Y,
            }
        )

    for x, z, size in CHUNKS:
        on_floor(x, z, size)

    for _ in range(FLOOR_COUNT):
        far = rnd()
        size = FLOOR_SIZE[1] - (FLOOR_SIZE[1] - FLOOR_SIZE[0]) * (far ** 0.6) * (0.6 + 0.4 * rnd())
        x = FLOOR_CENTRE[0] - FLOOR_HALF[0] + 2.0 * FLOOR_HALF[0] * far * (0.5 + 0.5 * rnd())
        z = FLOOR_CENTRE[1] + (rnd() * 2.0 - 1.0) * FLOOR_HALF[1]
        on_floor(x, z, size)

    for x, z, size in WEDGES:
        half = (size * 1.2, size * 0.6, size)
        blocks.append(
            {
                "position": (x, PLINTH_TOP_Y + half[1] * 0.8, z),
                "halfSize": half,
                "turn": ((rnd() - 0.5) * 0.4, rnd() * math.tau, (rnd() - 0.5) * 0.4),
                "baseY": PLINTH_TOP_Y,
            }
        )

    return blocks


def generate_chips() -> list[dict]:
    rnd = make_rng(SEED ^ 0x5BD1E995)

    def bell() -> float:
        return (rnd() + rnd() + rnd() - 1.5) * 2.0

    chips: list[dict] = []
    for _ in range(GRAVEL_COUNT):
        x = clamp(GRAVEL_CENTRE[0] + bell() * GRAVEL_SIGMA[0], GRAVEL_X_RANGE[0], GRAVEL_X_RANGE[1])
        z = clamp(GRAVEL_CENTRE[1] + bell() * GRAVEL_SIGMA[1], GRAVEL_Z_RANGE[0], GRAVEL_Z_RANGE[1])
        # Keep chips out of the plinth interior (x -4.25..-2.65, z -83.0..-81.8)
        if x < -2.62 and z < -81.78 and z > -83.02:
            x = -2.6 + rnd() * 0.3
        size = GRAVEL_SIZE[0] + (GRAVEL_SIZE[1] - GRAVEL_SIZE[0]) * (rnd() ** 1.8)
        half = (
            size * (0.8 + 0.6 * rnd()),
            size * (0.35 + 0.35 * rnd()),
            size * (0.7 + 0.6 * rnd()),
        )
        settle = GRAVEL_SETTLE[0] + (GRAVEL_SETTLE[1] - GRAVEL_SETTLE[0]) * rnd()
        chips.append(
            {
                "position": (x, FLOOR_Y + half[1] * (1.0 - settle), z),
                "halfSize": half,
                "turn": ((rnd() - 0.5) * 0.9, rnd() * math.tau, (rnd() - 0.5) * 0.9),
                "baseY": FLOOR_Y,
                "dust": GRAVEL_DUST[0] + (GRAVEL_DUST[1] - GRAVEL_DUST[0]) * rnd(),
            }
        )
    return chips


LIT_LIN = rgb_srgb_to_lin(LIT_SRGB)
SHADE_LIN = rgb_srgb_to_lin(SHADE_SRGB)
CONTACT_LIN = rgb_srgb_to_lin(CONTACT_SRGB)
DUST_LIN = rgb_srgb_to_lin(DUST_SRGB)


def shade_vertex(
    p: Vector,
    n: Vector,
    base_y: float,
    fade: float,
    dust_share: float,
    noise: float,
    noise2: float,
    on_plinth_top: bool,
    cleaved: bool,
) -> tuple[float, float, float, float]:
    to_fire = (FIRE_M - p).normalized()
    ndf = max(0.0, n.dot(to_fire))
    ny = max(0.0, n.y)
    if on_plinth_top:
        shade = min(1.0, 0.34 + 0.48 * ndf + 0.28 * ny)
    else:
        shade = min(1.0, 0.02 + 0.72 * ndf + 0.28 * ny)
    col = lerp3(SHADE_LIN, LIT_LIN, shade)

    # Freshly fractured cleavage planes expose slightly cleaner warm inner limestone
    if cleaved:
        col = mul3(col, 1.07)

    # Sand dust settles on upward-facing surfaces
    up = clamp01((n.y - 0.3) / 0.55)
    dust_lit = mul3(DUST_LIN, 0.5 + 0.5 * shade)
    dust_amt = min(1.0, dust_share * (0.35 + 0.65 * up) * (0.7 + 0.6 * noise2))
    col = lerp3(col, dust_lit, dust_amt)

    # Subtle weathered stone pits
    col = mul3(col, 0.76 + 0.32 * noise)

    # Soft dark dusty contact where stone meets floor sand (gentler bounce on plinth top)
    k = clamp01((p.y - base_y) / max(fade, 1e-4))
    contact_mix = (0.52 + 0.48 * k) if on_plinth_top else (0.06 + 0.94 * k * k)
    col = lerp3(CONTACT_LIN, col, contact_mix)
    return (clamp01(col[0]), clamp01(col[1]), clamp01(col[2]), 1.0)


def box_project_uv(p: Vector, face_n: Vector, uv_offset: float) -> tuple[float, float]:
    ax = abs(face_n.x)
    ay = abs(face_n.y)
    az = abs(face_n.z)
    uv_scale = 1.85
    if ay >= ax and ay >= az:
        return (p.x * uv_scale + uv_offset, p.z * uv_scale + uv_offset * 0.7)
    if ax >= az:
        return (p.z * uv_scale + uv_offset, p.y * uv_scale + uv_offset * 0.7)
    return (p.x * uv_scale + uv_offset, p.y * uv_scale + uv_offset * 0.7)


def make_unit_block_data() -> tuple[list[Vector], list[tuple[int, int, int]]]:
    """Deterministic fractured-cube base (cuts=1: 26 verts, 48 crisp angular tris)."""
    tmp = bmesh.new()
    bmesh.ops.create_cube(tmp, size=2.0)
    bmesh.ops.subdivide_edges(tmp, edges=tmp.edges[:], cuts=1, use_grid_fill=True)
    bmesh.ops.triangulate(tmp, faces=tmp.faces[:])
    verts_sorted = sorted(tmp.verts, key=lambda v: (round(v.co.x, 6), round(v.co.y, 6), round(v.co.z, 6)))
    vmap = {v: i for i, v in enumerate(verts_sorted)}
    verts = [v.co.copy() for v in verts_sorted]
    tris = []
    for f in tmp.faces:
        idxs = tuple(vmap[v] for v in f.verts)
        a, b, c = verts[idxs[0]], verts[idxs[1]], verts[idxs[2]]
        n = (b - a).cross(c - a)
        if n.dot((a + b + c) / 3.0) < 0.0:
            idxs = (idxs[0], idxs[2], idxs[1])
        tris.append(idxs)
    tris.sort()
    tmp.free()
    return verts, tris


def make_unit_octahedron_data() -> tuple[list[Vector], list[tuple[int, int, int]]]:
    verts = [
        Vector((1.0, 0.0, 0.0)),
        Vector((-1.0, 0.0, 0.0)),
        Vector((0.0, 1.0, 0.0)),
        Vector((0.0, -1.0, 0.0)),
        Vector((0.0, 0.0, 1.0)),
        Vector((0.0, 0.0, -1.0)),
    ]
    tris = [
        (0, 2, 4),
        (4, 2, 1),
        (1, 2, 5),
        (5, 2, 0),
        (0, 4, 3),
        (4, 1, 3),
        (1, 5, 3),
        (5, 0, 3),
    ]
    return verts, tris


def build_rubble_mesh() -> bpy.types.Object:
    blocks = generate_blocks()
    chips = generate_chips()

    blk_verts, blk_tris = make_unit_block_data()
    oct_verts, oct_tris = make_unit_octahedron_data()

    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")

    # CORNER-domain linear RGBA colors:
    # - 30 hero sandstone blocks use flat-faceted faces (`face.smooth = False`) + box-projected UVs
    #   for razor-sharp broken plinth cleavage edges.
    # - 360 small gravel chips share smooth vertex UVs & colors per vertex so Blender keeps them
    #   compactly indexed (~235 KB total GLB).
    loop_colors: list[tuple[float, float, float, float]] = []

    def chip_uv(p: Vector, vn: Vector, uv_offset: float) -> tuple[float, float]:
        uv_scale = 1.85
        u = (p.x * 0.78 + p.z * 0.62) * uv_scale + uv_offset
        v = (p.y * 0.85 + (p.z - p.x) * 0.35 + vn.y * 0.08) * uv_scale + uv_offset * 0.7
        return (u, v)

    # ---- 1. Build the 30 crisp flat-faceted fractured sandstone blocks ----
    for bi, blk in enumerate(blocks):
        slab = (bi % 3) == 1
        hs = blk["halfSize"]
        pos = (blk["position"][0], blk["position"][1] - (hs[1] * 0.58 if slab else 0.0), blk["position"][2])
        scale = (hs[0] * 1.3, hs[1] * 0.42, hs[2] * 1.15) if slab else hs
        mat = compose_yxz_matrix(pos, blk["turn"], scale)

        cut = Vector(
            (
                rubble_hash(bi, 1, 0, SEED) - 0.5,
                rubble_hash(bi, 2, 0, SEED) * 0.6,
                rubble_hash(bi, 3, 0, SEED) - 0.5,
            )
        ).normalized()
        cut_at = 0.48 + 0.28 * rubble_hash(bi, 4, 0, SEED)

        cut2 = Vector(
            (
                rubble_hash(bi, 5, 0, SEED) - 0.5,
                0.2 + rubble_hash(bi, 6, 0, SEED) * 0.5,
                rubble_hash(bi, 7, 0, SEED) - 0.5,
            )
        ).normalized()
        cut_at2 = 0.54 + 0.26 * rubble_hash(bi, 8, 0, SEED)

        uv_offset = rubble_hash(bi, 9, 0, SEED) * 3.7

        world_verts: list[Vector] = []
        cleaved_flags: list[bool] = []
        bm_verts: list[bmesh.types.BMVert] = []

        for d in blk_verts:
            pit_n = rubble_hash(q3(d.x), q3(d.y), q3(d.z), SEED + bi) * 2.0 - 1.0
            s = 0.86 * (1.0 + PIT * 1.15 * pit_n)
            w = Vector((d.x * s, d.y * s, d.z * s))
            was_cleaved = False
            over = w.dot(cut) - cut_at
            if over > 0.0:
                w = w - cut * (over * 0.96)
                was_cleaved = True
            over2 = w.dot(cut2) - cut_at2
            if over2 > 0.0:
                w = w - cut2 * (over2 * 0.92)
                was_cleaved = True
            wp = mat @ w
            world_verts.append(wp)
            cleaved_flags.append(was_cleaved)
            bm_verts.append(bm.verts.new(gltf_to_blender(wp)))

        acc = [Vector((0.0, 0.0, 0.0)) for _ in blk_verts]
        for i0, i1, i2 in blk_tris:
            fn = (world_verts[i1] - world_verts[i0]).cross(world_verts[i2] - world_verts[i0])
            acc[i0] += fn
            acc[i1] += fn
            acc[i2] += fn

        on_plinth_top = blk["baseY"] >= PLINTH_TOP_Y - 0.01
        block_fade = min(CONTACT_FADE_M, hs[1] * 0.9) if on_plinth_top else CONTACT_FADE_M

        for i0, i1, i2 in blk_tris:
            fn = (world_verts[i1] - world_verts[i0]).cross(world_verts[i2] - world_verts[i0])
            if fn.length < 1e-9:
                continue
            fn.normalize()
            face = bm.faces.new((bm_verts[i0], bm_verts[i1], bm_verts[i2]))
            face.smooth = False
            face_cleaved = cleaved_flags[i0] and cleaved_flags[i1] and cleaved_flags[i2]
            for loop, vid in zip(face.loops, (i0, i1, i2)):
                vn = acc[vid].normalized() if acc[vid].length > 1e-9 else fn
                nrm = (vn * 0.12 + fn).normalized()
                p = world_verts[vid]
                loop[uv_layer].uv = box_project_uv(p, fn, uv_offset)
                loop_colors.append(
                    shade_vertex(
                        p=p,
                        n=nrm,
                        base_y=blk["baseY"],
                        fade=block_fade,
                        dust_share=BLOCK_DUST,
                        noise=rubble_hash(vid, bi, 11, SEED),
                        noise2=rubble_hash(vid, bi, 23, SEED),
                        on_plinth_top=on_plinth_top,
                        cleaved=face_cleaved,
                    )
                )

    # ---- 2. Build the 360 indexed sand-dusted angular gravel chips ----
    for ci, chip in enumerate(chips):
        mat = compose_yxz_matrix(chip["position"], chip["turn"], chip["halfSize"])
        uv_offset = rubble_hash(ci, 13, 0, SEED) * 4.1
        world_verts = []
        bm_verts = []
        for vi, d in enumerate(oct_verts):
            jit = 0.88 + 0.24 * rubble_hash(ci, vi, 19, SEED)
            wp = mat @ (d * jit)
            world_verts.append(wp)
            bm_verts.append(bm.verts.new(gltf_to_blender(wp)))

        acc = [Vector((0.0, 0.0, 0.0)) for _ in oct_verts]
        for i0, i1, i2 in oct_tris:
            fn = (world_verts[i1] - world_verts[i0]).cross(world_verts[i2] - world_verts[i0])
            acc[i0] += fn
            acc[i1] += fn
            acc[i2] += fn

        fade = chip["halfSize"][1] * 1.2
        v_uvs: list[tuple[float, float]] = []
        v_cols: list[tuple[float, float, float, float]] = []
        for vid, wp in enumerate(world_verts):
            vn = acc[vid].normalized() if acc[vid].length > 1e-9 else Vector((0.0, 1.0, 0.0))
            v_uvs.append(chip_uv(wp, vn, uv_offset))
            v_cols.append(
                shade_vertex(
                    p=wp,
                    n=vn,
                    base_y=chip["baseY"],
                    fade=fade,
                    dust_share=chip["dust"],
                    noise=rubble_hash(ci, vid, 31, SEED),
                    noise2=rubble_hash(ci, vid, 47, SEED),
                    on_plinth_top=False,
                    cleaved=False,
                )
            )

        for i0, i1, i2 in oct_tris:
            fn = (world_verts[i1] - world_verts[i0]).cross(world_verts[i2] - world_verts[i0])
            if fn.length < 1e-9:
                continue
            face = bm.faces.new((bm_verts[i0], bm_verts[i1], bm_verts[i2]))
            face.smooth = True
            for loop, vid in zip(face.loops, (i0, i1, i2)):
                loop[uv_layer].uv = v_uvs[vid]
                loop_colors.append(v_cols[vid])

    mesh = bpy.data.meshes.new("gallery_king3_rubble")
    bm.to_mesh(mesh)
    bm.free()

    # Write linear RGBA vertex colors onto CORNER domain (exported as glTF COLOR_0)
    color_attr = mesh.color_attributes.new(name="Col", type="BYTE_COLOR", domain="CORNER")
    assert len(color_attr.data) == len(loop_colors), (
        f"loop color count mismatch: {len(color_attr.data)} != {len(loop_colors)}"
    )
    flat_rgba: list[float] = []
    for r, g, b, a in loop_colors:
        flat_rgba.extend((r, g, b, a))
    color_attr.data.foreach_set("color", flat_rgba)
    mesh.color_attributes.active_color = color_attr
    mesh.color_attributes.render_color_index = 0
    mesh.update()

    obj = bpy.data.objects.new("gallery_king3_rubble", mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def clear_scene() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)


def parse_args() -> argparse.Namespace:
    argv = sys.argv
    if "--" in argv:
        argv = argv[argv.index("--") + 1 :]
    else:
        argv = []
    p = argparse.ArgumentParser(description="Build gallery_king3_rubble GLB")
    p.add_argument(
        "--out",
        default="public/assets/gallery/kings/king3/rubble.glb",
        help="Output GLB path",
    )
    return p.parse_args(argv)


def main() -> None:
    args = parse_args()
    out_path = Path(args.out).resolve()
    out_path.parent.mkdir(parents=True, exist_ok=True)

    clear_scene()
    obj = build_rubble_mesh()

    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj

    bpy.ops.export_scene.gltf(
        filepath=str(out_path),
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_apply=True,
        export_normals=True,
        export_texcoords=True,
        export_vertex_color="ACTIVE",
        export_materials="NONE",
        export_tangents=False,
        export_animations=False,
        export_cameras=False,
        export_lights=False,
    )

    verts_n = len(obj.data.vertices)
    polys_n = len(obj.data.polygons)
    size_b = os.path.getsize(out_path)
    print(f"BUILT {out_path} ({size_b} B, {verts_n} verts, {polys_n} tris)")


if __name__ == "__main__":
    main()
