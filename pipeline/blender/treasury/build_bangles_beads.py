"""Build the Treasury bangles and strings of beads (treasury.bangles-and-strings-of-beads).

Procedural Blender 4.5.17 bmesh asset:
- 6 hammered & chased Egyptian gold bangles / armlets (varied widths, flanged rims,
  twisted cable and fluted profiles, seated naturally around the front perimeter of
  the left gold heap in Area 4a).
- 3 draped strings of faceted lapis lazuli, carnelian, and hammered gold spacer beads
  strung on thin twisted linen cords resting on the stone floor.
- Single unified UV atlas (non-overlapping per-region tiles) so one draw call renders
  both metallic hammered gold (metalness ~0.92) and dielectric lapis/carnelian beads
  (metalness ~0.06) via the ORM blue channel, with a real Cycles AO bake in ORM red.

Exports into --out-dir:
  bangles_beads.glb
  bangles_beads_albedo.png  (256x256 RGB)
  bangles_beads_normal.png  (128x128 RGB)
  bangles_beads_orm.png     (128x128 RGB: R=Cycles AO, G=Roughness, B=Metalness)
"""

import argparse
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector


# World-space reference from src/world/treasury/spec.ts (Three.js Y-up coords).
# Blender Z-up -> Three.js Y-up conversion on export (export_yup=True):
#   Blender (x, y, z) -> Three.js (x, z, -y)
# So to place at Three.js (tx, ty, tz), Blender coords are (tx, -tz, ty).
HEAP_X = 7.232
HEAP_Z = -41.35
FLOOR_Y = -3.500


def to_blender(tx: float, ty: float, tz: float) -> Vector:
    return Vector((tx, -tz, ty))


def clear_scene() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)


def add_ring_mesh(
    bm: bmesh.types.BMesh,
    uv_layer,
    center_three: tuple[float, float, float],
    major_r: float,
    profile: list[tuple[float, float]],
    n_seg: int,
    tilt_x: float,
    tilt_y: float,
    rot_z: float,
    u_range: tuple[float, float],
    v_range: tuple[float, float],
    twist_turns: float = 0.0,
    open_gap_rad: float = 0.0,
) -> None:
    """Add a lathe/swept bangle or armlet ring with UV coordinates in [u_range, v_range]."""
    c_bl = to_blender(*center_three)
    rot_mat = (
        Matrix.Rotation(rot_z, 4, "Z")
        @ Matrix.Rotation(tilt_x, 4, "X")
        @ Matrix.Rotation(tilt_y, 4, "Y")
    )
    n_prof = len(profile)
    span = math.tau - open_gap_rad
    closed_u = open_gap_rad <= 1e-5
    rings: list[list[bmesh.types.BMVert]] = []

    steps = n_seg if closed_u else (n_seg + 1)
    for i in range(steps):
        frac = i / n_seg
        ang = frac * span + open_gap_rad * 0.5
        ca, sa = math.cos(ang), math.sin(ang)
        rad_dir = Vector((ca, sa, 0.0))
        up_dir = Vector((0.0, 0.0, 1.0))
        tw = frac * twist_turns * math.tau
        ct, st = math.cos(tw), math.sin(tw)

        ring_verts: list[bmesh.types.BMVert] = []
        for pr, pz in profile:
            # Optional cable twist in cross-section
            rr = pr * ct - pz * st
            zz = pr * st + pz * ct
            local = rad_dir * (major_r + rr) + up_dir * zz
            world = c_bl + (rot_mat @ local)
            ring_verts.append(bm.verts.new(world))
        rings.append(ring_verts)

    u0, u1 = u_range
    v0, v1 = v_range
    face_steps = n_seg if closed_u else n_seg
    for i in range(face_steps):
        r0 = rings[i]
        r1 = rings[(i + 1) % steps]
        ua = u0 + (u1 - u0) * (i / n_seg)
        ub = u0 + (u1 - u0) * ((i + 1) / n_seg)
        for j in range(n_prof):
            jn = (j + 1) % n_prof
            va = v0 + (v1 - v0) * (j / n_prof)
            vb = v0 + (v1 - v0) * ((j + 1) / n_prof)
            try:
                f = bm.faces.new((r0[j], r1[j], r1[jn], r0[jn]))
                f.smooth = True
                for loop, uv in zip(f.loops, ((ua, va), (ub, va), (ub, vb), (ua, vb))):
                    loop[uv_layer].uv = uv
            except ValueError:
                pass

    if not closed_u:
        # Cap both open ends (serpent/cuff terminals)
        for cap_verts, flip in ((rings[0], True), (rings[-1], False)):
            vs = list(reversed(cap_verts)) if flip else list(cap_verts)
            try:
                f = bm.faces.new(vs)
                f.smooth = False
                um = 0.5 * (u0 + u1)
                vm = 0.5 * (v0 + v1)
                for loop in f.loops:
                    loop[uv_layer].uv = (um, vm)
            except ValueError:
                pass


def add_bead(
    bm: bmesh.types.BMesh,
    uv_layer,
    pos_bl: Vector,
    tangent_bl: Vector,
    radius: float,
    length: float,
    n_seg: int,
    n_rings: int,
    u_range: tuple[float, float],
    v_range: tuple[float, float],
    faceted: bool = False,
) -> None:
    """Add an oriented barrel/oblate bead aligned along tangent_bl."""
    t = tangent_bl.normalized()
    up_ref = Vector((0.0, 0.0, 1.0))
    if abs(t.dot(up_ref)) > 0.95:
        up_ref = Vector((1.0, 0.0, 0.0))
    b1 = t.cross(up_ref).normalized()
    b2 = t.cross(b1).normalized()

    u0, u1 = u_range
    v0, v1 = v_range

    ring_verts: list[list[bmesh.types.BMVert]] = []
    for ri in range(n_rings + 1):
        vf = ri / n_rings
        phi = (vf - 0.5) * math.pi  # -pi/2 .. pi/2
        ax = math.sin(phi) * (length * 0.5)
        rad = max(0.0012, math.cos(phi) * radius)
        # Barrel profile: slightly flatter sides
        rad = rad * (1.0 + 0.08 * math.cos(phi * 2.0))
        rv: list[bmesh.types.BMVert] = []
        for si in range(n_seg):
            ang = (si / n_seg) * math.tau
            p = pos_bl + t * ax + (b1 * math.cos(ang) + b2 * math.sin(ang)) * rad
            rv.append(bm.verts.new(p))
        ring_verts.append(rv)

    for ri in range(n_rings):
        va = v0 + (v1 - v0) * (ri / n_rings)
        vb = v0 + (v1 - v0) * ((ri + 1) / n_rings)
        for si in range(n_seg):
            sn = (si + 1) % n_seg
            ua = u0 + (u1 - u0) * (si / n_seg)
            ub = u0 + (u1 - u0) * ((si + 1) / n_seg)
            try:
                f = bm.faces.new(
                    (ring_verts[ri][si], ring_verts[ri][sn], ring_verts[ri + 1][sn], ring_verts[ri + 1][si])
                )
                f.smooth = not faceted
                for loop, uv in zip(f.loops, ((ua, va), (ub, va), (ub, vb), (ua, vb))):
                    loop[uv_layer].uv = uv
            except ValueError:
                pass


def add_cord_tube(
    bm: bmesh.types.BMesh,
    uv_layer,
    pts_bl: list[Vector],
    radius: float,
    n_sides: int,
    u_range: tuple[float, float],
    v_range: tuple[float, float],
) -> None:
    """Add a thin curved cord connecting bead centers."""
    u0, u1 = u_range
    v0, v1 = v_range
    rings: list[list[bmesh.types.BMVert]] = []
    n_pts = len(pts_bl)
    for i, p in enumerate(pts_bl):
        if i == 0:
            t = (pts_bl[1] - pts_bl[0]).normalized()
        elif i == n_pts - 1:
            t = (pts_bl[-1] - pts_bl[-2]).normalized()
        else:
            t = (pts_bl[i + 1] - pts_bl[i - 1]).normalized()
        up = Vector((0.0, 0.0, 1.0))
        b1 = t.cross(up).normalized()
        b2 = t.cross(b1).normalized()
        rv = []
        for s in range(n_sides):
            ang = (s / n_sides) * math.tau
            rv.append(bm.verts.new(p + (b1 * math.cos(ang) + b2 * math.sin(ang)) * radius))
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


def build_geometry() -> bpy.types.Object:
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")

    # Cross-section profiles for authentic Egyptian gold bangles/armlets (radial_offset, z_offset)
    # 1. Broad chased cuff with rolled edges
    prof_cuff = [
        (-0.004, -0.015),
        (0.005, -0.016),
        (0.007, -0.012),
        (0.005, -0.006),
        (0.006, 0.000),
        (0.005, 0.006),
        (0.007, 0.012),
        (0.005, 0.016),
        (-0.004, 0.015),
        (-0.005, 0.000),
    ]
    # 2. Fluted tubular royal bangle
    prof_fluted = [
        (0.011 * math.cos(k * math.tau / 10) * (1.0 + 0.14 * math.cos(k * 5 * math.tau / 10)),
         0.011 * math.sin(k * math.tau / 10) * (1.0 + 0.14 * math.cos(k * 5 * math.tau / 10)))
        for k in range(10)
    ]
    # 3. Twisted 2-strand gold cable bangle
    prof_cable = [
        (0.0095 * math.cos(k * math.tau / 8) * (1.0 + 0.24 * math.cos(2 * k * math.tau / 8)),
         0.0095 * math.sin(k * math.tau / 8) * (1.0 + 0.24 * math.cos(2 * k * math.tau / 8)))
        for k in range(8)
    ]
    # 4. Beveled triangular-ridge armlet
    prof_ridge = [
        (-0.004, -0.012),
        (0.003, -0.013),
        (0.010, -0.003),
        (0.011, 0.000),
        (0.010, 0.003),
        (0.003, 0.013),
        (-0.004, 0.012),
        (-0.005, 0.000),
    ]

    # 6 gold bangles placed along the visible stone floor skirting the front/right edge
    # of the sand drift (clear of treasury.glb sand skirt), seated flush on floor (-3.500)
    # UV gold region: u in [0.02, 0.48], v split into 6 non-overlapping strips in [0.02, 0.86]
    bangle_specs = [
        # (dx, dz, y_center, major_r, profile, n_seg, tilt_x, tilt_y, rot_z, twist, gap)
        (0.15, 0.98, FLOOR_Y + 0.017, 0.056, prof_cuff, 16, 0.03, -0.02, 0.3, 0.0, 0.0),
        (0.32, 1.06, FLOOR_Y + 0.012, 0.050, prof_cable, 16, -0.04, 0.05, 1.1, 3.0, 0.0),
        (0.54, 0.96, FLOOR_Y + 0.014, 0.058, prof_ridge, 16, 0.03, 0.04, 2.0, 0.0, 0.42),
        (0.76, 0.82, FLOOR_Y + 0.012, 0.052, prof_fluted, 16, -0.04, -0.03, 0.8, 0.0, 0.0),
        (0.92, 0.62, FLOOR_Y + 0.017, 0.054, prof_cuff, 16, 0.05, -0.04, 1.7, 0.0, 0.35),
        (1.02, 0.36, FLOOR_Y + 0.012, 0.048, prof_cable, 16, -0.03, 0.04, 2.6, 4.0, 0.0),
    ]
    for idx, (dx, dz, cy, mr, prof, nseg, tx, ty, rz, tw, gap) in enumerate(bangle_specs):
        v0 = 0.02 + idx * 0.14
        v1 = v0 + 0.125
        add_ring_mesh(
            bm,
            uv_layer,
            (HEAP_X + dx, cy, HEAP_Z + dz),
            mr,
            prof,
            nseg,
            tx,
            ty,
            rz,
            (0.02, 0.48),
            (v0, v1),
            twist_turns=tw,
            open_gap_rad=gap,
        )

    # 3 draped strings of lapis lazuli, carnelian & gold spacer beads on the stone floor
    # Positioned clearly on the stone floor just outside the sand drift rim in s05
    strand_configs = [
        # (start_dx, start_dz, end_dx, end_dz, arch_dz, n_beads)
        (0.06, 1.06, 0.46, 0.98, 0.14, 11),
        (0.52, 0.92, 0.86, 0.68, 0.13, 11),
        (0.86, 0.56, 1.08, 0.24, 0.11, 9),
    ]

    lapis_tile_idx = 0
    carn_tile_idx = 0
    gold_bead_idx = 0

    for s_idx, (x0, z0, x1, z1, arch, n_beads) in enumerate(strand_configs):
        pts_bl: list[Vector] = []
        for k in range(n_beads):
            t = k / (n_beads - 1)
            # S-curve / natural draped loop on floor
            px = HEAP_X + x0 + (x1 - x0) * t
            pz = HEAP_Z + z0 + (z1 - z0) * t + math.sin(t * math.pi) * arch + math.sin(t * math.tau) * 0.022
            py = FLOOR_Y + 0.0145
            pts_bl.append(to_blender(px, py, pz))

        # Thin twisted cord along strand (carnelian/cord lower-right UV strip)
        cord_v0 = 0.02 + s_idx * 0.04
        add_cord_tube(bm, uv_layer, pts_bl, 0.0026, 4, (0.52, 0.98), (cord_v0, cord_v0 + 0.03))

        for k, pos_bl in enumerate(pts_bl):
            if k == 0:
                tang = pts_bl[1] - pts_bl[0]
            elif k == n_beads - 1:
                tang = pts_bl[-1] - pts_bl[-2]
            else:
                tang = pts_bl[k + 1] - pts_bl[k - 1]

            # Alternating pattern: lapis barrel -> gold spacer -> carnelian -> gold spacer -> lapis...
            mod = k % 4
            if mod == 0 or mod == 2:
                # Lapis lazuli bead (upper-right UV quadrant: u in [0.52, 0.98], v in [0.52, 0.98])
                col = lapis_tile_idx % 5
                row = (lapis_tile_idx // 5) % 5
                lapis_tile_idx += 1
                u0 = 0.52 + col * 0.09
                v0 = 0.52 + row * 0.09
                add_bead(
                    bm, uv_layer, pos_bl, tang,
                    radius=0.0145, length=0.021, n_seg=6, n_rings=3,
                    u_range=(u0, u0 + 0.08), v_range=(v0, v0 + 0.08),
                    faceted=True,
                )
            elif mod == 1:
                # Hammered gold spacer ring (top strip of gold UV region: u in [0.02, 0.48], v in [0.87, 0.98])
                col = gold_bead_idx % 12
                row = (gold_bead_idx // 12) % 2
                gold_bead_idx += 1
                u0 = 0.02 + col * 0.038
                v0 = 0.87 + row * 0.055
                add_bead(
                    bm, uv_layer, pos_bl, tang,
                    radius=0.0115, length=0.011, n_seg=6, n_rings=2,
                    u_range=(u0, u0 + 0.034), v_range=(v0, v0 + 0.048),
                    faceted=False,
                )
            else:
                # Carnelian accent bead (lower-right UV quadrant: u in [0.52, 0.98], v in [0.16, 0.48])
                col = carn_tile_idx % 4
                row = (carn_tile_idx // 4) % 3
                carn_tile_idx += 1
                u0 = 0.52 + col * 0.11
                v0 = 0.16 + row * 0.105
                add_bead(
                    bm, uv_layer, pos_bl, tang,
                    radius=0.0135, length=0.018, n_seg=6, n_rings=3,
                    u_range=(u0, u0 + 0.10), v_range=(v0, v0 + 0.095),
                    faceted=False,
                )

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("treasury_bangles_beads")
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new("treasury_bangles_beads", mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def fbm2d(u: np.ndarray, v: np.ndarray, seed: int = 0) -> np.ndarray:
    """Fast deterministic tileable-style multi-octave sin/cos procedural noise in [0, 1]."""
    out = np.zeros_like(u, dtype=np.float32)
    amp = 0.5
    freq = 1.0
    for oct_i in range(4):
        ph1 = (seed * 1.73 + oct_i * 2.11)
        ph2 = (seed * 3.19 + oct_i * 1.47)
        n = (
            np.sin(u * freq * 6.28318 * 3.0 + ph1) * np.cos(v * freq * 6.28318 * 3.0 + ph2)
            + np.sin((u * 1.7 - v * 1.3) * freq * 6.28318 * 2.0 + ph2)
        ) * 0.5
        out += amp * (0.5 + 0.5 * n)
        freq *= 2.07
        amp *= 0.5
    return np.clip(out, 0.0, 1.0)


def bake_cycles_ao(obj: bpy.types.Object, size: int) -> np.ndarray:
    """Bake real Cycles ambient occlusion onto a float image and return (size, size) array in [0, 1]."""
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = False

    # Add a ground plane at floor level so floor-contact AO is physically grounded
    bpy.ops.mesh.primitive_plane_add(size=6.0, location=(HEAP_X, -HEAP_Z, FLOOR_Y - 0.001))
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

    scene.render.bake.margin = 4
    bpy.ops.object.bake(type="AO")

    px = np.array(ao_img.pixels[:], dtype=np.float32).reshape((size, size, 4))
    ao = np.clip(px[:, :, 0], 0.25, 1.0)

    # Remove ground plane & temporary bake image
    bpy.data.objects.remove(ground, do_unlink=True)
    bpy.data.images.remove(ao_img)
    return ao


def save_rgb_png(arr_u8: np.ndarray, out_path: str) -> None:
    """Save (H, W, 3) uint8 RGB array as an exact 8-bit PNG via Blender's Raw save_render."""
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
    # 1. Albedo (128x128)
    h, w = 128, 128
    u = np.linspace(0.0, 1.0, w, dtype=np.float32)[None, :].repeat(h, axis=0)
    v = np.linspace(0.0, 1.0, h, dtype=np.float32)[:, None].repeat(w, axis=1)

    n1 = fbm2d(u * 4.0, v * 4.0, seed=11)
    n2 = fbm2d(u * 10.0, v * 10.0, seed=29)
    chased = 0.5 + 0.5 * np.sin(u * 260.0 + n1 * 2.0)

    albedo = np.zeros((h, w, 3), dtype=np.float32)

    # Left half (u < 0.5): Hammered & chased ancient Egyptian gold
    gold_mask = u < 0.5
    g_r = 0.80 + 0.10 * n1 + 0.04 * chased - 0.06 * (1.0 - n2)
    g_g = 0.62 + 0.09 * n1 + 0.03 * chased - 0.06 * (1.0 - n2)
    g_b = 0.24 + 0.05 * n1 - 0.03 * (1.0 - n2)
    albedo[:, :, 0] = np.where(gold_mask, g_r, albedo[:, :, 0])
    albedo[:, :, 1] = np.where(gold_mask, g_g, albedo[:, :, 1])
    albedo[:, :, 2] = np.where(gold_mask, g_b, albedo[:, :, 2])

    # Upper-right (u >= 0.5, v >= 0.5): Deep royal lapis lazuli with subtle pyrite gold flecks
    lapis_mask = (u >= 0.5) & (v >= 0.5)
    pyrite = (n2 > 0.83).astype(np.float32)
    l_r = (0.09 + 0.05 * n1) * (1.0 - pyrite) + 0.78 * pyrite
    l_g = (0.16 + 0.07 * n1) * (1.0 - pyrite) + 0.62 * pyrite
    l_b = (0.42 + 0.14 * n1) * (1.0 - pyrite) + 0.25 * pyrite
    albedo[:, :, 0] = np.where(lapis_mask, l_r, albedo[:, :, 0])
    albedo[:, :, 1] = np.where(lapis_mask, l_g, albedo[:, :, 1])
    albedo[:, :, 2] = np.where(lapis_mask, l_b, albedo[:, :, 2])

    # Lower-right (u >= 0.5, v < 0.5): Carnelian beads (v >= 0.14) and dark linen cord (v < 0.14)
    carn_mask = (u >= 0.5) & (v >= 0.14) & (v < 0.5)
    c_r = 0.54 + 0.12 * n1 + 0.04 * n2
    c_g = 0.16 + 0.06 * n1
    c_b = 0.08 + 0.03 * n1
    albedo[:, :, 0] = np.where(carn_mask, c_r, albedo[:, :, 0])
    albedo[:, :, 1] = np.where(carn_mask, c_g, albedo[:, :, 1])
    albedo[:, :, 2] = np.where(carn_mask, c_b, albedo[:, :, 2])

    cord_mask = (u >= 0.5) & (v < 0.14)
    albedo[:, :, 0] = np.where(cord_mask, 0.30 + 0.06 * n2, albedo[:, :, 0])
    albedo[:, :, 1] = np.where(cord_mask, 0.23 + 0.05 * n2, albedo[:, :, 1])
    albedo[:, :, 2] = np.where(cord_mask, 0.15 + 0.04 * n2, albedo[:, :, 2])

    albedo_u8 = np.clip(albedo * 255.0, 0, 255).astype(np.uint8)
    albedo_path = os.path.join(out_dir, "bangles_beads_albedo.png")
    save_rgb_png(albedo_u8, albedo_path)

    # 2. Normal (128x128)
    nh, nw = 128, 128
    un = np.linspace(0.0, 1.0, nw, dtype=np.float32)[None, :].repeat(nh, axis=0)
    vn = np.linspace(0.0, 1.0, nh, dtype=np.float32)[:, None].repeat(nw, axis=1)
    h_gold = 0.45 * fbm2d(un * 8.0, vn * 8.0, seed=41) + 0.30 * np.sin(un * 180.0)
    h_stone = 0.35 * fbm2d(un * 6.0, vn * 6.0, seed=53)
    height = np.where(un < 0.5, h_gold, h_stone)

    gy, gx = np.gradient(height)
    strength = 1.6
    nx = -gx * strength
    ny = -gy * strength
    nz = np.ones_like(nx)
    inv_len = 1.0 / np.sqrt(nx * nx + ny * ny + nz * nz)
    norm = np.stack([(nx * inv_len) * 0.5 + 0.5, (ny * inv_len) * 0.5 + 0.5, (nz * inv_len) * 0.5 + 0.5], axis=-1)
    normal_u8 = np.clip(norm * 255.0, 0, 255).astype(np.uint8)
    normal_path = os.path.join(out_dir, "bangles_beads_normal.png")
    save_rgb_png(normal_u8, normal_path)

    # 3. ORM (128x128): R=Cycles AO, G=Roughness, B=Metalness
    n_orm = fbm2d(un * 5.0, vn * 5.0, seed=77)
    ao_r = ao_map
    rough_g = np.where(
        un < 0.5,
        0.26 + 0.14 * n_orm,  # Hammered gold: glossy with antique wear
        np.where(vn >= 0.14, 0.28 + 0.10 * n_orm, 0.85 + 0.08 * n_orm),  # Polished lapis/carnelian vs matte cord
    )
    metal_b = np.where(
        un < 0.5,
        0.92,  # Real metallic gold
        np.where(vn >= 0.14, 0.06, 0.02),  # Dielectric stone beads & linen cord
    )
    orm = np.stack([ao_r, rough_g, metal_b], axis=-1)
    orm_u8 = np.clip(orm * 255.0, 0, 255).astype(np.uint8)
    orm_path = os.path.join(out_dir, "bangles_beads_orm.png")
    save_rgb_png(orm_u8, orm_path)

    return albedo_path, normal_path, orm_path


def assign_export_material(obj: bpy.types.Object) -> None:
    """Assign a clean placeholder PBR material (runtime binds external PNG maps)."""
    mat = bpy.data.materials.new("treasury_bangles_beads_mat")
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = (0.78, 0.60, 0.22, 1.0)
        bsdf.inputs["Metallic"].default_value = 0.85
        bsdf.inputs["Roughness"].default_value = 0.32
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

    # Triangulate cleanly for deterministic triangle counts
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.quads_convert_to_tris()
    bpy.ops.object.mode_set(mode="OBJECT")

    tri_count = len(obj.data.polygons)
    print(f"[build_bangles_beads] Triangles: {tri_count}")

    ao_map = bake_cycles_ao(obj, 128)
    albedo_p, normal_p, orm_p = generate_textures(ao_map, args.out_dir)

    assign_export_material(obj)
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj

    glb_path = os.path.join(args.out_dir, "bangles_beads.glb")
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
    print(f"[build_bangles_beads] TOTAL: {total_b:,} B")


if __name__ == "__main__":
    main()
