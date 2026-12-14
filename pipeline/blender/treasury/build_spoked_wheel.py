"""Build the Area 4a (Side Treasury) 8-spoked bronze-bound Egyptian chariot wheel
leaning against the carved north wall at [8.832, -3.00, -41.95].

Zero external assets: all geometry is procedural bmesh, surface maps are painted
with numpy, and occlusion (ORM R) is a Cycles AO bake on the exported mesh.

Run:
  blender -b --python pipeline/blender/treasury/build_spoked_wheel.py
"""
from __future__ import annotations

import math
from pathlib import Path

import bmesh
import bpy
import numpy as np
from mathutils import Euler, Matrix, Vector

REPO_ROOT = Path(__file__).resolve().parents[3]
OUT_DIR = REPO_ROOT / "public" / "assets" / "treasury"
OUT_DIR.mkdir(parents=True, exist_ok=True)

# Exact Area 4a coordinates from src/world/treasury/spec.ts (TREASURY_SPOKED_WHEEL)
WHEEL_CENTER = (8.832, -3.0, -41.95)
WHEEL_R = 0.50
WHEEL_TILT_X = -0.18
N_SPOKES = 8


def three_to_blender(v: Vector) -> Vector:
    return Vector((v.x, -v.z, v.y))


def save_rgb_png(path: Path, rgb_bottom_up: np.ndarray, colorspace: str = "sRGB") -> None:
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


def add_ring_strip(
    bm: bmesh.types.BMesh,
    uv_layer,
    rings: list[list[Vector]],
    u_range: tuple[float, float],
    v_range: tuple[float, float],
    wrap_rings: bool = False,
    cap_start: bool = False,
    cap_end: bool = False,
) -> None:
    n_r = len(rings)
    n_s = len(rings[0])
    bm_r = [[bm.verts.new(p) for p in ring] for ring in rings]
    u0, u1 = u_range
    v0, v1 = v_range
    ring_pairs = n_r if wrap_rings else n_r - 1
    for i in range(ring_pairs):
        inext = (i + 1) % n_r
        va = v0 + (v1 - v0) * (i / max(1, ring_pairs))
        vb = v0 + (v1 - v0) * ((i + 1) / max(1, ring_pairs))
        for j in range(n_s):
            jn = (j + 1) % n_s
            ua = u0 + (u1 - u0) * (j / n_s)
            ub = u0 + (u1 - u0) * ((j + 1) / n_s)
            try:
                f = bm.faces.new((bm_r[i][j], bm_r[i][jn], bm_r[inext][jn], bm_r[inext][j]))
                f.smooth = True
                f.loops[0][uv_layer].uv = (ua, va)
                f.loops[1][uv_layer].uv = (ub, va)
                f.loops[2][uv_layer].uv = (ub, vb)
                f.loops[3][uv_layer].uv = (ua, vb)
            except ValueError:
                pass
    if cap_start:
        c = sum(rings[0], Vector((0, 0, 0))) / n_s
        vc = bm.verts.new(c)
        for j in range(n_s):
            jn = (j + 1) % n_s
            try:
                f = bm.faces.new((vc, bm_r[0][jn], bm_r[0][j]))
                f.smooth = False
                for lp in f.loops:
                    lp[uv_layer].uv = (0.5 * (u0 + u1), v0)
            except ValueError:
                pass
    if cap_end:
        c = sum(rings[-1], Vector((0, 0, 0))) / n_s
        vc = bm.verts.new(c)
        for j in range(n_s):
            jn = (j + 1) % n_s
            try:
                f = bm.faces.new((vc, bm_r[-1][j], bm_r[-1][jn]))
                f.smooth = False
                for lp in f.loops:
                    lp[uv_layer].uv = (0.5 * (u0 + u1), v1)
            except ValueError:
                pass


def build_wheel_mesh(bm: bmesh.types.BMesh, uv_layer) -> None:
    rot = Euler((WHEEL_TILT_X, 0.0, 0.0), "XYZ").to_matrix().to_4x4()
    ctr = Vector(WHEEL_CENTER)

    def to_b(lx: float, ly: float, lz: float) -> Vector:
        w = ctr + (rot @ Vector((lx, ly, lz)))
        return three_to_blender(w)

    # 1. Stepped wooden/bronze-bound felloe rim (36 angular segments x 10 profile pts)
    # UV band: u=[0.01, 0.48], v=[0.01, 0.48]
    felloe_prof = [
        (0.415, -0.022),
        (0.422, -0.036),
        (0.450, -0.040),
        (0.474, -0.034),
        (0.478, -0.022),
        (0.478,  0.022),
        (0.474,  0.034),
        (0.450,  0.040),
        (0.422,  0.036),
        (0.415,  0.022),
    ]
    n_rim = 36
    rim_rings: list[list[Vector]] = []
    for i in range(n_rim):
        ang = (i / n_rim) * math.tau
        ca, sa = math.cos(ang), math.sin(ang)
        wob = 1.0 + 0.004 * math.sin(ang * 3.0 + 0.5)
        ring = [to_b(r * wob * ca, r * wob * sa, z) for (r, z) in felloe_prof]
        rim_rings.append(ring)
    add_ring_strip(bm, uv_layer, rim_rings, (0.01, 0.48), (0.01, 0.48), wrap_rings=True)

    # 2. Forged outer iron-bronze tire band (36 seg x 6 profile pts)
    # UV band: u=[0.52, 0.99], v=[0.01, 0.48]
    tire_prof = [
        (0.474, -0.032),
        (0.494, -0.028),
        (0.500, -0.016),
        (0.500,  0.016),
        (0.494,  0.028),
        (0.474,  0.032),
    ]
    tire_rings: list[list[Vector]] = []
    for i in range(n_rim):
        ang = (i / n_rim) * math.tau
        ca, sa = math.cos(ang), math.sin(ang)
        wob = 1.0 + 0.004 * math.sin(ang * 3.0 + 0.5)
        tire_rings.append([to_b(r * wob * ca, r * wob * sa, z) for (r, z) in tire_prof])
    add_ring_strip(bm, uv_layer, tire_rings, (0.52, 0.99), (0.01, 0.48), wrap_rings=True)

    # 3. Turned central hub barrel with stepped bronze collars & hollow bore (20 radial x 14 axial)
    # UV band: u=[0.01, 0.48], v=[0.52, 0.99]
    hub_prof = [
        (0.036, -0.092),
        (0.068, -0.092),
        (0.074, -0.078),
        (0.068, -0.068),
        (0.088, -0.048),
        (0.098, -0.024),
        (0.102,  0.000),
        (0.098,  0.024),
        (0.088,  0.048),
        (0.068,  0.068),
        (0.074,  0.078),
        (0.068,  0.092),
        (0.036,  0.092),
        (0.032,  0.000),
    ]
    n_hub = 20
    hub_rings: list[list[Vector]] = []
    for (r, z) in hub_prof:
        ring = [to_b(r * math.cos((j / n_hub) * math.tau), r * math.sin((j / n_hub) * math.tau), z) for j in range(n_hub)]
        hub_rings.append(ring)
    add_ring_strip(bm, uv_layer, hub_rings, (0.01, 0.48), (0.52, 0.99), wrap_rings=True)

    # 4. 8 tapered turned spokes with mortise/tenon collars (8 radial x 8 stations each)
    # UV band: u=[0.52, 0.99], v=[0.52, 0.99]
    spoke_stations = [
        (0.088, 0.028),
        (0.115, 0.029),
        (0.130, 0.022),
        (0.220, 0.019),
        (0.320, 0.018),
        (0.395, 0.021),
        (0.412, 0.025),
        (0.428, 0.024),
    ]
    n_sp = 8
    for s in range(N_SPOKES):
        ang = (s / N_SPOKES) * math.tau
        ca, sa = math.cos(ang), math.sin(ang)
        u_vec = Vector((-sa, ca, 0.0))
        v_vec = Vector((0.0, 0.0, 1.0))
        sp_rings: list[list[Vector]] = []
        for (dist, rad) in spoke_stations:
            base = Vector((dist * ca, dist * sa, 0.0))
            ring = []
            for j in range(n_sp):
                ta = (j / n_sp) * math.tau
                p = base + u_vec * (rad * math.cos(ta)) + v_vec * (rad * 0.85 * math.sin(ta))
                ring.append(to_b(p.x, p.y, p.z))
            sp_rings.append(ring)
        add_ring_strip(bm, uv_layer, sp_rings, (0.52, 0.99), (0.52, 0.99), cap_start=False, cap_end=False)

    # 5. 16 forged bronze rim rivets (both front & rear faces of felloe)
    for k in range(16):
        ang = ((k + 0.5) / 16.0) * math.tau
        ca, sa = math.cos(ang), math.sin(ang)
        for side in (-1.0, 1.0):
            rc = Vector((0.452 * ca, 0.452 * sa, side * 0.039))
            r_rings = []
            for (dz, rr) in ((0.0, 0.009), (0.004 * side, 0.008), (0.007 * side, 0.003)):
                ring = [
                    to_b(rc.x + rr * math.cos(j * math.tau / 6), rc.y + rr * math.sin(j * math.tau / 6), rc.z + dz)
                    for j in range(6)
                ]
                r_rings.append(ring)
            add_ring_strip(bm, uv_layer, r_rings, (0.55, 0.72), (0.05, 0.22), cap_end=True)


def paint_maps(albedo_px: int = 512, detail_px: int = 256) -> tuple[np.ndarray, np.ndarray]:
    S = albedo_px
    u = np.linspace(0.0, 1.0, S, endpoint=False, dtype=np.float32)
    v = np.linspace(0.0, 1.0, S, endpoint=False, dtype=np.float32)
    U, V = np.meshgrid(u, v)

    def fbm(seed: int, freqs=(8, 21, 47, 97)):
        r = np.random.default_rng(seed)
        acc = np.zeros((S, S), dtype=np.float32)
        amp = 0.5
        for f in freqs:
            acc += amp * bilinear_resize_2d(r.random((f, f), dtype=np.float32), S)
            amp *= 0.5
        return acc

    n1 = fbm(41)
    n2 = fbm(73)

    alb = np.zeros((S, S, 3), dtype=np.float32)
    hgt = np.full((S, S), 0.5, dtype=np.float32)
    rgh = np.full((S, S), 0.55, dtype=np.float32)
    met = np.full((S, S), 0.78, dtype=np.float32)

    # Quadrant BL (felloe: aged bronze-sheathed acacia wood)
    m_felloe = (U < 0.50) & (V < 0.50)
    grain = np.sin(V * 240.0 + 3.0 * n1) * 0.5 + 0.5
    felloe_c = np.array([0.34, 0.24, 0.14], dtype=np.float32)[None, None, :] * (0.80 + 0.34 * grain[:, :, None]) * (0.84 + 0.30 * n2[:, :, None])
    # Verdigris & dust speckling
    patina = np.clip((n1 - 0.62) * 3.2, 0.0, 1.0)
    felloe_c = felloe_c * (1.0 - 0.32 * patina[:, :, None]) + np.array([0.16, 0.22, 0.16], dtype=np.float32)[None, None, :] * (0.32 * patina[:, :, None])

    # Quadrant BR (outer forged iron-bronze tire band)
    m_tire = (U >= 0.50) & (V < 0.50)
    hammer = np.sin(U * 140.0 + 4.0 * n2) * np.cos(V * 140.0 - 3.0 * n1) * 0.5 + 0.5
    tire_c = np.array([0.22, 0.17, 0.12], dtype=np.float32)[None, None, :] * (0.76 + 0.42 * hammer[:, :, None]) * (0.86 + 0.28 * n1[:, :, None])

    # Quadrant TL (turned bronze hub barrel)
    m_hub = (U < 0.50) & (V >= 0.50)
    lathe = np.sin(V * 190.0 + 1.2 * n2) * 0.5 + 0.5
    hub_c = np.array([0.42, 0.30, 0.15], dtype=np.float32)[None, None, :] * (0.82 + 0.30 * lathe[:, :, None]) * (0.85 + 0.28 * n1[:, :, None])
    hub_c = hub_c * (1.0 - 0.25 * patina[:, :, None]) + np.array([0.18, 0.23, 0.17], dtype=np.float32)[None, None, :] * (0.25 * patina[:, :, None])

    # Quadrant TR (turned spokes)
    m_sp = (U >= 0.50) & (V >= 0.50)
    sp_c = np.array([0.36, 0.25, 0.14], dtype=np.float32)[None, None, :] * (0.84 + 0.30 * grain[:, :, None]) * (0.86 + 0.26 * n2[:, :, None])

    for c in range(3):
        alb[:, :, c] = (
            np.where(m_felloe, felloe_c[:, :, c], 0.0)
            + np.where(m_tire, tire_c[:, :, c], 0.0)
            + np.where(m_hub, hub_c[:, :, c], 0.0)
            + np.where(m_sp, sp_c[:, :, c], 0.0)
        )

    hgt = (
        np.where(m_felloe, 0.5 + 0.10 * grain + 0.08 * (n2 - 0.5), 0.0)
        + np.where(m_tire, 0.5 + 0.14 * hammer + 0.08 * (n1 - 0.5), 0.0)
        + np.where(m_hub, 0.5 + 0.09 * lathe + 0.06 * (n1 - 0.5), 0.0)
        + np.where(m_sp, 0.5 + 0.08 * grain + 0.06 * (n2 - 0.5), 0.0)
    )
    rgh = np.clip(
        np.where(m_tire, 0.64, np.where(m_hub, 0.44, 0.54)) + 0.16 * (n1 - 0.5) + 0.14 * patina,
        0.30,
        0.88,
    )
    met = np.clip(
        np.where(m_tire, 0.72, np.where(m_hub, 0.84, 0.62)) - 0.25 * patina,
        0.25,
        0.90,
    )

    save_rgb_png(OUT_DIR / "spoked_wheel_albedo.png", alb, colorspace="sRGB")

    factor = S // detail_px
    h_s = box_downsample_2d(hgt, factor)
    r_s = box_downsample_2d(rgh, factor)
    m_s = box_downsample_2d(met, factor)

    dx = (np.roll(h_s, -1, axis=1) - np.roll(h_s, 1, axis=1)) * 2.6
    dy = (np.roll(h_s, -1, axis=0) - np.roll(h_s, 1, axis=0)) * 2.6
    nx, ny, nz = -dx, -dy, np.ones_like(dx)
    nlen = np.sqrt(nx * nx + ny * ny + nz * nz) + 1e-8
    n_rgb = np.stack([0.5 * (nx / nlen + 1.0), 0.5 * (ny / nlen + 1.0), 0.5 * (nz / nlen + 1.0)], axis=2)
    save_rgb_png(OUT_DIR / "spoked_wheel_normal.png", n_rgb, colorspace="Non-Color")

    return r_s, m_s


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
    return np.clip(px, 0.16, 1.0)


def main() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.view_settings.view_transform = "Raw"

    mesh = bpy.data.meshes.new("treasury_spoked_wheel")
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    build_wheel_mesh(bm, uv_layer)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new("treasury_spoked_wheel", mesh)
    bpy.context.scene.collection.objects.link(obj)

    r_s, m_s = paint_maps(albedo_px=256, detail_px=128)
    ao_s = bake_ao_cycles(obj, size=128, samples=16)
    orm = np.stack([ao_s, r_s, m_s], axis=2)
    save_rgb_png(OUT_DIR / "spoked_wheel_orm.png", orm, colorspace="Non-Color")

    clean_mat = bpy.data.materials.new("treasury_spoked_wheel_mat")
    clean_mat.use_nodes = True
    obj.data.materials.clear()
    obj.data.materials.append(clean_mat)

    glb_path = OUT_DIR / "spoked_wheel.glb"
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
    files = ["spoked_wheel.glb", "spoked_wheel_albedo.png", "spoked_wheel_normal.png", "spoked_wheel_orm.png"]
    total = sum((OUT_DIR / fn).stat().st_size for fn in files)
    for fn in files:
        print(f"  {fn}: {(OUT_DIR / fn).stat().st_size} B")
    print(f"TOTAL spoked_wheel: {total} B ({total/1000:.1f} KB), tris={tris}")


if __name__ == "__main__":
    main()
