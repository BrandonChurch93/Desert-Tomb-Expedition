"""Build the three foreground Egyptian clay offering jars with tied flax-linen
mouth covers and braided hemp cord for Area 4a (Side Treasury).

Zero external assets: all geometry is procedural bmesh, surface maps are painted
with numpy, and occlusion (ORM R) is a Cycles AO bake on the exported mesh.

Run:
  blender -b --python pipeline/blender/treasury/build_clay_jars.py
"""
from __future__ import annotations

import math
from pathlib import Path

import bmesh
import bpy
import numpy as np
from mathutils import Euler, Vector

REPO_ROOT = Path(__file__).resolve().parents[3]
OUT_DIR = REPO_ROOT / "public" / "assets" / "treasury"
OUT_DIR.mkdir(parents=True, exist_ok=True)

FLOOR_Y = -3.5

# Exact Area 4a world coordinates from src/world/treasury/spec.ts (TREASURY_AMPHORAE)
# Blender glTF exporter with export_yup=True maps Blender (bx, by, bz) -> glTF/Three (bx, bz, -by)
JARS = [
    {
        "id": "amphora_fg",
        "centre": (8.894, -3.05, -38.575),
        "radius": 0.275,
        "height": 0.90,
        "turn_y_deg": 18.0,
        "h_scale": 0.96,
        "r_scale": 0.98,
        "belly_bias": 0.00,
        "neck_scale": 1.00,
        "tilt_x": 0.022,
        "tilt_z": -0.015,
        "phase": 0.4,
        "base_rgb": (0.48, 0.40, 0.31),
        "blush_rgb": (0.37, 0.29, 0.22),
        "cloth_rgb": (0.58, 0.54, 0.46),
        "u_jar": (0.01, 0.32),
        "u_cloth": (0.01, 0.22),
        "seed": 101,
    },
    {
        "id": "amphora_mid",
        "centre": (9.394, -3.05, -38.025),
        "radius": 0.275,
        "height": 0.90,
        "turn_y_deg": -42.0,
        "h_scale": 1.04,
        "r_scale": 0.95,
        "belly_bias": 0.03,
        "neck_scale": 0.96,
        "tilt_x": -0.018,
        "tilt_z": 0.020,
        "phase": 2.35,
        "base_rgb": (0.41, 0.29, 0.21),
        "blush_rgb": (0.30, 0.20, 0.14),
        "cloth_rgb": (0.53, 0.49, 0.42),
        "u_jar": (0.34, 0.65),
        "u_cloth": (0.24, 0.45),
        "seed": 202,
    },
    {
        "id": "amphora_rear",
        "centre": (9.994, -3.05, -37.875),
        "radius": 0.275,
        "height": 0.90,
        "turn_y_deg": 64.0,
        "h_scale": 0.92,
        "r_scale": 1.02,
        "belly_bias": -0.025,
        "neck_scale": 1.04,
        "tilt_x": 0.014,
        "tilt_z": 0.018,
        "phase": 4.15,
        "base_rgb": (0.39, 0.35, 0.30),
        "blush_rgb": (0.29, 0.26, 0.22),
        "cloth_rgb": (0.49, 0.46, 0.40),
        "u_jar": (0.67, 0.98),
        "u_cloth": (0.47, 0.68),
        "seed": 303,
    },
]


def three_to_blender(x: float, y: float, z: float) -> Vector:
    return Vector((x, -z, y))


def save_rgb_png(path: Path, rgb_bottom_up: np.ndarray, colorspace: str = "sRGB") -> None:
    """Save float32 [H, W, 3] (v=0 at bottom, Blender convention) as 8-bit RGB PNG."""
    h, w, _ = rgb_bottom_up.shape
    rgba = np.ones((h, w, 4), dtype=np.float32)
    rgba[:, :, :3] = np.clip(rgb_bottom_up, 0.0, 1.0)
    img = bpy.data.images.new(path.name, width=w, height=h, alpha=False)
    img.colorspace_settings.name = colorspace
    img.pixels.foreach_set(rgba.ravel())
    scene = bpy.context.scene
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.render.image_settings.color_depth = "8"
    scene.render.image_settings.compression = 100
    img.save_render(filepath=str(path), scene=scene)
    bpy.data.images.remove(img)


def bilinear_resize_2d(grid: np.ndarray, out_size: int) -> np.ndarray:
    h, w = grid.shape
    y = np.linspace(0.0, h - 1.0, out_size, dtype=np.float32)
    x = np.linspace(0.0, w - 1.0, out_size, dtype=np.float32)
    y0 = np.floor(y).astype(np.int32)
    x0 = np.floor(x).astype(np.int32)
    y1 = np.minimum(y0 + 1, h - 1)
    x1 = np.minimum(x0 + 1, w - 1)
    wy = (y - y0)[:, None]
    wx = (x - x0)[None, :]
    top = grid[y0[:, None], x0[None, :]] * (1.0 - wx) + grid[y0[:, None], x1[None, :]] * wx
    bot = grid[y1[:, None], x0[None, :]] * (1.0 - wx) + grid[y1[:, None], x1[None, :]] * wx
    return top * (1.0 - wy) + bot * wy


def box_downsample_2d(arr: np.ndarray, factor: int) -> np.ndarray:
    h, w = arr.shape
    return arr.reshape(h // factor, factor, w // factor, factor).mean(axis=(1, 3))


def ovoid_profile_r(t: float, belly_bias: float, neck_scale: float) -> float:
    if t <= 0.03:
        return 0.42 + 0.04 * (t / 0.03)
    if t <= 0.10:
        u = (t - 0.03) / 0.07
        return 0.46 + 0.14 * (u ** 0.85)
    if t <= 0.62:
        peak = 0.52 + belly_bias
        return 0.60 + 0.40 * math.sin(min(1.0, max(0.0, (t - 0.06) / (peak * 1.48))) * math.pi * 0.5) * (
            1.0 - 0.10 * max(0.0, (t - peak) / (0.62 - peak + 1e-4)) ** 2
        )
    if t <= 0.84:
        u = (t - 0.62) / 0.22
        s = u * u * (3.0 - 2.0 * u)
        return 0.96 * (1.0 - s) + 0.38 * neck_scale * s
    if t <= 0.94:
        u = (t - 0.84) / 0.10
        return (0.38 + 0.03 * math.sin(u * math.pi)) * neck_scale
    u = (t - 0.94) / 0.06
    return (0.38 + 0.09 * math.sin(u * math.pi * 0.85)) * neck_scale


def add_lathe_surface(
    bm: bmesh.types.BMesh,
    uv_layer,
    rings: list[list[Vector]],
    u_range: tuple[float, float],
    v_range: tuple[float, float],
    close_bottom: bool = False,
    close_top: bool = False,
) -> None:
    n_rings = len(rings)
    n_seg = len(rings[0])
    bm_rings = [[bm.verts.new(p) for p in ring] for ring in rings]

    u0, u1 = u_range
    v0, v1 = v_range
    for i in range(n_rings - 1):
        va = v0 + (v1 - v0) * (i / (n_rings - 1))
        vb = v0 + (v1 - v0) * ((i + 1) / (n_rings - 1))
        for j in range(n_seg):
            jn = (j + 1) % n_seg
            ua = u0 + (u1 - u0) * (j / n_seg)
            ub = u0 + (u1 - u0) * ((j + 1) / n_seg)
            try:
                f = bm.faces.new((bm_rings[i][j], bm_rings[i][jn], bm_rings[i + 1][jn], bm_rings[i + 1][j]))
                f.smooth = True
                f.loops[0][uv_layer].uv = (ua, va)
                f.loops[1][uv_layer].uv = (ub, va)
                f.loops[2][uv_layer].uv = (ub, vb)
                f.loops[3][uv_layer].uv = (ua, vb)
            except ValueError:
                pass

    if close_bottom:
        c = sum(rings[0], Vector((0, 0, 0))) / n_seg
        vc = bm.verts.new(c)
        um = 0.5 * (u0 + u1)
        for j in range(n_seg):
            jn = (j + 1) % n_seg
            try:
                f = bm.faces.new((vc, bm_rings[0][jn], bm_rings[0][j]))
                f.smooth = False
                for lp in f.loops:
                    lp[uv_layer].uv = (um, v0)
            except ValueError:
                pass

    if close_top:
        c = sum(rings[-1], Vector((0, 0, 0))) / n_seg
        vc = bm.verts.new(c)
        um = 0.5 * (u0 + u1)
        for j in range(n_seg):
            jn = (j + 1) % n_seg
            try:
                f = bm.faces.new((vc, bm_rings[-1][j], bm_rings[-1][jn]))
                f.smooth = True
                for lp in f.loops:
                    lp[uv_layer].uv = (um, v1)
            except ValueError:
                pass


def build_jar_mesh(bm: bmesh.types.BMesh, uv_layer, spec: dict) -> None:
    cx, _, cz = spec["centre"]
    r_max = spec["radius"] * spec["r_scale"]
    h_tot = spec["height"] * spec["h_scale"]
    yaw = math.radians(spec["turn_y_deg"])
    phase = spec["phase"]
    rot = Euler((spec["tilt_x"], yaw, spec["tilt_z"]), "YXZ").to_matrix().to_4x4()

    def to_world_blender(lx: float, ly: float, lz: float) -> Vector:
        v = rot @ Vector((lx, ly, lz))
        wy = FLOOR_Y + max(0.0, v.y)
        return three_to_blender(cx + v.x, wy, cz + v.z)

    # 1. Hand-turned ovoid clay body (24 radial x 20 height rings)
    n_seg = 24
    n_rings = 20
    jar_rings: list[list[Vector]] = []
    for i in range(n_rings):
        t = i / (n_rings - 1)
        y = t * h_tot
        r_base = ovoid_profile_r(t, spec["belly_bias"], spec["neck_scale"]) * r_max
        wheel_ridge = 1.0 + 0.008 * math.sin(t * 58.0 + phase)
        ring: list[Vector] = []
        for j in range(n_seg):
            ang = (j / n_seg) * math.tau
            wob = 1.0 + (0.018 * math.sin(ang * 2.0 + phase) + 0.010 * math.cos(ang * 3.0 - phase * 1.3)) * min(1.0, t * 4.0)
            r = r_base * wheel_ridge * wob
            ring.append(to_world_blender(r * math.cos(ang), y, r * math.sin(ang)))
        jar_rings.append(ring)

    add_lathe_surface(bm, uv_layer, jar_rings, spec["u_jar"], (0.01, 0.51), close_bottom=True, close_top=False)

    # 2. Tied flax-linen mouth cover with 4-corner gravity folds (24 radial x 12 profile rings)
    cloth_rings: list[list[Vector]] = []
    neck_r = ovoid_profile_r(0.86, spec["belly_bias"], spec["neck_scale"]) * r_max
    lip_r = ovoid_profile_r(0.97, spec["belly_bias"], spec["neck_scale"]) * r_max
    n_c = 12
    for i in range(n_c):
        s = i / (n_c - 1)
        ring = []
        for j in range(n_seg):
            ang = (j / n_seg) * math.tau
            corner = abs(math.cos(2.0 * (ang + phase * 0.5))) ** 1.4
            pleat = 0.006 * math.sin(ang * 8.0 + phase) + 0.004 * math.cos(ang * 12.0 - phase)
            if s <= 0.35:
                u = s / 0.35
                r = max(0.005, u * (lip_r + 0.010))
                y = h_tot + 0.018 * (1.0 - 0.65 * u * u) + 0.003 * math.sin(ang * 4.0 + phase) * u
            elif s <= 0.62:
                u = (s - 0.35) / 0.27
                r = (lip_r + 0.011) * (1.0 - u) + (neck_r + 0.009) * u + pleat * u
                y = (h_tot + 0.006) * (1.0 - u) + (h_tot * 0.865) * u
            else:
                u = (s - 0.62) / 0.38
                skirt_drop = (0.11 + 0.085 * corner) * u
                y = h_tot * 0.865 - skirt_drop
                t_body = max(0.50, min(0.92, y / h_tot))
                body_r = ovoid_profile_r(t_body, spec["belly_bias"], spec["neck_scale"]) * r_max
                flare = 0.011 + 0.016 * u + 0.012 * corner * u
                r = max(neck_r + 0.012, body_r + flare) + pleat * (1.0 + 1.5 * u)
            ring.append(to_world_blender(r * math.cos(ang), y, r * math.sin(ang)))
        cloth_rings.append(ring)

    add_lathe_surface(bm, uv_layer, cloth_rings, spec["u_cloth"], (0.55, 0.98), close_bottom=False, close_top=False)

    # 3. 3-turn braided hemp cord around neck cinch + twin hanging tails
    cord_r = neck_r + 0.013
    cord_y0 = h_tot * 0.865
    tube_r = 0.0052
    n_turns = 3
    n_path = 18 * n_turns
    n_tube = 6
    cord_rings = []
    for k in range(n_path + 1):
        f = k / n_path
        ang = f * n_turns * math.tau + phase
        cy = cord_y0 + (f - 0.5) * 0.022 + 0.0015 * math.sin(ang * 3.0)
        center = Vector((cord_r * math.cos(ang), cy, cord_r * math.sin(ang)))
        radial = Vector((math.cos(ang), 0.0, math.sin(ang)))
        up = Vector((0.0, 1.0, 0.0))
        ring = []
        for m in range(n_tube):
            ta = (m / n_tube) * math.tau
            p = center + radial * (tube_r * math.cos(ta)) + up * (tube_r * math.sin(ta))
            ring.append(to_world_blender(p.x, p.y, p.z))
        cord_rings.append(ring)
    add_lathe_surface(bm, uv_layer, cord_rings, (0.72, 0.98), (0.55, 0.98), close_bottom=True, close_top=True)

    knot_ang = phase + 0.85
    for side in (-1.0, 1.0):
        tail_rings = []
        for k in range(7):
            f = k / 6.0
            a = knot_ang + side * (0.04 + 0.10 * f)
            ty = cord_y0 - 0.005 - 0.095 * f
            t_body = max(0.55, min(0.90, ty / h_tot))
            tr = ovoid_profile_r(t_body, spec["belly_bias"], spec["neck_scale"]) * r_max + 0.024 + 0.008 * f
            center = Vector((tr * math.cos(a), ty, tr * math.sin(a)))
            radial = Vector((math.cos(a), 0.0, math.sin(a)))
            tang = Vector((-math.sin(a), 0.0, math.cos(a)))
            rad_t = tube_r * (1.15 - 0.35 * f)
            ring = []
            for m in range(n_tube):
                ta = (m / n_tube) * math.tau
                p = center + radial * (rad_t * math.cos(ta)) + tang * (rad_t * math.sin(ta))
                ring.append(to_world_blender(p.x, p.y, p.z))
            tail_rings.append(ring)
        add_lathe_surface(bm, uv_layer, tail_rings, (0.72, 0.98), (0.55, 0.98), close_bottom=True, close_top=True)


def paint_maps(albedo_px: int = 512, detail_px: int = 256) -> np.ndarray:
    S = albedo_px
    u = np.linspace(0.0, 1.0, S, endpoint=False, dtype=np.float32)
    v = np.linspace(0.0, 1.0, S, endpoint=False, dtype=np.float32)
    U, V = np.meshgrid(u, v)

    alb = np.full((S, S, 3), 0.55, dtype=np.float32)
    hgt = np.full((S, S), 0.5, dtype=np.float32)
    rgh = np.full((S, S), 0.88, dtype=np.float32)

    def fbm(seed: int, freqs=(8, 19, 43, 91)):
        r = np.random.default_rng(seed)
        acc = np.zeros((S, S), dtype=np.float32)
        amp = 0.5
        for f in freqs:
            grid = r.random((f, f), dtype=np.float32)
            acc += amp * bilinear_resize_2d(grid, S)
            amp *= 0.5
        return acc

    n1 = fbm(11)
    n2 = fbm(29)

    for spec in JARS:
        u0, u1 = spec["u_jar"]
        mask = (U >= u0 - 0.01) & (U <= u1 + 0.01) & (V <= 0.53)
        lu = np.clip((U - u0) / (u1 - u0), 0.0, 1.0)
        lv = np.clip((V - 0.01) / 0.50, 0.0, 1.0)

        base = np.array(spec["base_rgb"], dtype=np.float32)
        blush = np.array(spec["blush_rgb"], dtype=np.float32)
        blush_w = np.clip(0.35 + 0.55 * np.sin(lu * math.tau + spec["phase"]) * (0.4 + 0.6 * lv) + 0.35 * (n1 - 0.5), 0.0, 1.0)
        col = base[None, None, :] * (1.0 - blush_w[:, :, None]) + blush[None, None, :] * blush_w[:, :, None]

        throw = np.sin(lv * 180.0 + 1.5 * n2) * 0.5 + 0.5
        col *= (0.97 + 0.035 * throw[:, :, None]) * (0.86 + 0.24 * n2[:, :, None])

        sand_dust = np.clip((0.20 - lv) / 0.20, 0.0, 1.0) ** 1.5
        sand_rgb = np.array([0.46, 0.39, 0.30], dtype=np.float32)
        col = col * (1.0 - 0.50 * sand_dust[:, :, None]) + sand_rgb[None, None, :] * (0.50 * sand_dust[:, :, None])

        crack = np.zeros((S, S), dtype=np.float32)
        jr = np.random.default_rng(spec["seed"])
        for _ in range(2):
            cu = jr.uniform(0.18, 0.82)
            cv0 = jr.uniform(0.22, 0.48)
            cv1 = min(0.84, cv0 + jr.uniform(0.16, 0.28))
            wiggle = 0.014 * np.sin(lv * 28.0 + jr.uniform(0, 6.28)) + 0.006 * np.cos(lv * 68.0)
            dist = np.abs(lu - (cu + wiggle))
            seg = (lv >= cv0) & (lv <= cv1)
            crack = np.maximum(crack, np.where(seg, np.clip(1.0 - dist / 0.0042, 0.0, 1.0), 0.0))

        col *= (1.0 - 0.32 * crack[:, :, None])
        h = 0.52 + 0.035 * throw + 0.08 * (n2 - 0.5) - 0.24 * crack
        rg = np.clip(0.86 + 0.08 * (n1 - 0.5) + 0.08 * sand_dust, 0.76, 0.96)

        for c in range(3):
            alb[:, :, c] = np.where(mask, col[:, :, c], alb[:, :, c])
        hgt = np.where(mask, h, hgt)
        rgh = np.where(mask, rg, rgh)

    for spec in JARS:
        u0, u1 = spec["u_cloth"]
        mask = (U >= u0 - 0.01) & (U <= u1 + 0.01) & (V >= 0.53)
        lu = np.clip((U - u0) / (u1 - u0), 0.0, 1.0)
        lv = np.clip((V - 0.55) / 0.43, 0.0, 1.0)
        weave = 0.5 * (np.sin(lu * 190.0) * 0.5 + 0.5) + 0.5 * (np.sin(lv * 190.0) * 0.5 + 0.5)
        fold = np.sin(lu * math.tau * 4.0 + spec["phase"]) * 0.5 + 0.5
        base = np.array(spec["cloth_rgb"], dtype=np.float32)
        col = base[None, None, :] * (0.86 + 0.14 * weave[:, :, None]) * (0.90 + 0.12 * fold[:, :, None]) * (0.92 + 0.14 * n1[:, :, None])
        h = 0.50 + 0.10 * weave + 0.12 * fold
        rg = np.clip(0.92 + 0.05 * (n2 - 0.5), 0.86, 0.98)
        for c in range(3):
            alb[:, :, c] = np.where(mask, col[:, :, c], alb[:, :, c])
        hgt = np.where(mask, h, hgt)
        rgh = np.where(mask, rg, rgh)

    mask = (U >= 0.70) & (V >= 0.53)
    twist = np.sin((U * 85.0 + V * 140.0)) * 0.5 + 0.5
    hemp = np.array([0.28, 0.21, 0.13], dtype=np.float32)
    col = hemp[None, None, :] * (0.78 + 0.34 * twist[:, :, None]) * (0.90 + 0.16 * n2[:, :, None])
    for c in range(3):
        alb[:, :, c] = np.where(mask, col[:, :, c], alb[:, :, c])
    hgt = np.where(mask, 0.45 + 0.28 * twist, hgt)
    rgh = np.where(mask, 0.94, rgh)

    # Save 512x512 albedo (sRGB)
    save_rgb_png(OUT_DIR / "clay_jars_albedo.png", alb, colorspace="sRGB")

    # Downsample height & roughness 512 -> 256
    factor = S // detail_px
    h_small = box_downsample_2d(hgt, factor)
    rgh_small = box_downsample_2d(rgh, factor)

    # Tangent-space normal map (OpenGL +Y up)
    dx = (np.roll(h_small, -1, axis=1) - np.roll(h_small, 1, axis=1)) * 2.4
    dy = (np.roll(h_small, -1, axis=0) - np.roll(h_small, 1, axis=0)) * 2.4
    nx = -dx
    ny = -dy
    nz = np.ones_like(nx)
    norm = np.sqrt(nx * nx + ny * ny + nz * nz) + 1e-8
    n_rgb = np.stack([0.5 * (nx / norm + 1.0), 0.5 * (ny / norm + 1.0), 0.5 * (nz / norm + 1.0)], axis=2)
    save_rgb_png(OUT_DIR / "clay_jars_normal.png", n_rgb, colorspace="Non-Color")

    return rgh_small


def bake_ao_cycles(obj: bpy.types.Object, size: int = 256, samples: int = 16) -> np.ndarray:
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = samples
    scene.cycles.use_denoising = False

    mat = bpy.data.materials.new("bake_ao_mat")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out_n = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out_n.inputs["Surface"])

    ao_img = bpy.data.images.new("ao_bake", width=size, height=size, alpha=False)
    ao_img.colorspace_settings.name = "Non-Color"
    tex_n = nt.nodes.new("ShaderNodeTexImage")
    tex_n.image = ao_img
    nt.nodes.active = tex_n

    obj.data.materials.clear()
    obj.data.materials.append(mat)

    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.bake(type="AO", margin=4)

    px = np.array(ao_img.pixels[:], dtype=np.float32).reshape((size, size, 4))[:, :, 0]
    bpy.data.images.remove(ao_img)
    return np.clip(px, 0.18, 1.0)


def main() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    # Neutral linear view transform so save_render writes exact pixel values without filmic tone mapping
    bpy.context.scene.view_settings.view_transform = "Raw"

    mesh = bpy.data.meshes.new("treasury_clay_jars")
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")

    for spec in JARS:
        build_jar_mesh(bm, uv_layer, spec)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new("treasury_clay_jars", mesh)
    bpy.context.scene.collection.objects.link(obj)

    rgh_small = paint_maps(albedo_px=512, detail_px=256)
    ao_small = bake_ao_cycles(obj, size=256, samples=16)
    met_small = np.zeros_like(ao_small)
    orm = np.stack([ao_small, rgh_small, met_small], axis=2)
    save_rgb_png(OUT_DIR / "clay_jars_orm.png", orm, colorspace="Non-Color")

    clean_mat = bpy.data.materials.new("treasury_clay_jars_mat")
    clean_mat.use_nodes = True
    obj.data.materials.clear()
    obj.data.materials.append(clean_mat)

    glb_path = OUT_DIR / "clay_jars.glb"
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.export_scene.gltf(
        filepath=str(glb_path),
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_normals=True,
        export_texcoords=True,
        export_materials="EXPORT",
    )

    tris = sum(max(1, len(p.vertices) - 2) for p in obj.data.polygons)
    files = ["clay_jars.glb", "clay_jars_albedo.png", "clay_jars_normal.png", "clay_jars_orm.png"]
    total = 0
    for fn in files:
        sz = (OUT_DIR / fn).stat().st_size
        total += sz
        print(f"  {fn}: {sz} B")
    print(f"TOTAL clay_jars: {total} B ({total/1000:.1f} KB), tris={tris}")


if __name__ == "__main__":
    main()
