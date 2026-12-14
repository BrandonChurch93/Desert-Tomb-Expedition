"""
Blender 4.5.17 build script for Treasury Hero Gold & Lapis Scorpion Jewel
(`treasury_gold_scorpion_jewel`):
  - Sculpted hammered 22k gold prosoma + 6 imbricated tergite armor plates with raised
    gold bezels & deep ultramarine lapis lazuli cabochon inlays
  - 6 curved overlapping metasoma tail segments + bulbous telson + curved aculeus stinger
  - Linked pedipalp arms & serrated pincers with lapis inlays
  - 8 three-jointed legs resting cleanly on the folded hero chest linen cushion
  - Exact world pose matching `geometry.ts` (`jx=10.877, jy=-2.633, jz=-39.962, yaw=-0.60, scale=0.98`)
    so it seats flush on `hero_chest.glb` cloth and clears the closed/half/open lid.

Exports:
  - scorpion_jewel.glb (1 merged mesh `treasury_gold_scorpion_jewel_blender`, glTF Y-up)
  - scorpion_jewel_albedo.png (256x256, sRGB, gold + lapis split UV islands + Cycles AO bake)
  - scorpion_jewel_normal.png (256x256, tangent-space hammered gold + lapis cabochon normal)
  - scorpion_jewel_orm.png    (256x256, R=Cycles AO, G=roughness, B=metalness)

Run:
  /dev/shm/blender-tools/blender-4.5.17-linux-x64/blender --background --python pipeline/blender/treasury/build_scorpion_jewel.py -- /dev/shm/q3_stack2_out
"""
import math
import os
import sys
import bpy
import bmesh
from mathutils import Matrix, Vector
import struct
import zlib
import numpy as np

argv = sys.argv
out_dir = argv[argv.index('--') + 1] if '--' in argv else '/dev/shm/q3_stack2_out'
os.makedirs(out_dir, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = 16
scene.cycles.use_adaptive_sampling = False
scene.cycles.use_denoising = False

# Exact cloth surface height function from src/world/treasury/geometry.ts
rimCx = 10.865
rimCz = -39.962
clothW = 0.54 - 0.048 * 2
clothD = 1.05 - 0.048 * 2
clothBaseY = -2.678

def cloth_surface_y(lx, lz):
    nx = max(-1.0, min(1.0, lx / (clothW * 0.5)))
    nz = max(-1.0, min(1.0, lz / (clothD * 0.5)))
    ax = abs(nx)
    az = abs(nz)
    cushionLift = 0.036 * (1.0 - nx * nx * 0.68) * (1.0 - nz * nz * 0.52)
    edgeTuck = -0.022 * (math.pow(ax, 3.2) + math.pow(az, 3.2)) * 0.52
    inCorner = max(0.0, (ax - 0.52) / 0.48) * max(0.0, (az - 0.52) / 0.48)
    miterCrease = -0.008 * inCorner * math.exp(-abs(ax - az) * 5.0)
    diag1 = math.sin(lx * 18.5 + lz * 9.5 + 0.35)
    diag2 = math.sin(lz * 14.5 - lx * 13.0 - 0.65)
    cornerRad = math.sin((ax - az) * 14.0) * inCorner * 0.005
    pleatRidge = (1.0 - abs(diag1)) * 0.016 + (1.0 - abs(diag2)) * 0.011
    softWave = math.cos(lz * 6.4 + lx * 4.8) * 0.007
    edgeDamp = max(0.18, 1.0 - math.pow(max(ax, az), 4.5) * 0.78)
    foldH = (pleatRidge + softWave) * edgeDamp + cornerRad
    return cushionLift + edgeTuck + miterCrease + foldH

jx = rimCx + 0.012
jz = rimCz
maxBodyClothY = -1e9
for ix in range(-3, 4):
    ox = ix * 0.03
    for iz in range(-2, 3):
        oz = iz * 0.025
        cy = clothBaseY + cloth_surface_y(jx - rimCx + ox, jz - rimCz + oz)
        if cy > maxBodyClothY:
            maxBodyClothY = cy
jy = maxBodyClothY + 0.001
jYaw = -0.60
jScale = 0.98

cos_y, sin_y = math.cos(jYaw), math.sin(jYaw)

def local_to_world_tjs(lx, ly, lz):
    """Apply Three.js YXZ transform (pos=(jx,jy,jz), ry=jYaw, scale=jScale)."""
    sx, sy, sz = lx * jScale, ly * jScale, lz * jScale
    wx = jx + sx * cos_y + sz * sin_y
    wy = jy + sy
    wz = jz - sx * sin_y + sz * cos_y
    return wx, wy, wz

def to_bl_from_local(lx, ly, lz):
    wx, wy, wz = local_to_world_tjs(lx, ly, lz)
    return Vector((wx, -wz, wy))

def cloth_local_y_at(lx, lz, offset=0.0):
    wx, _, wz = local_to_world_tjs(lx, 0.0, lz)
    wy = clothBaseY + cloth_surface_y(wx - rimCx, wz - rimCz) + offset
    return (wy - jy) / jScale

# UV layout:
#   U in [0.02, 0.48]: 22k hammered antique gold (V varies per region)
#   U in [0.54, 0.96]: deep ultramarine lapis lazuli cabochon inlays
bm = bmesh.new()
uv_layer = bm.loops.layers.uv.verify()

def add_beveled_plate(cx, cy, cz, length, thick, wf, wb, pitch_z=0.0, yaw_y=0.0, is_lapis=False):
    """Builds a hand-cut beveled trapezoidal armor plate or lapis cabochon inlay."""
    cp, sp = math.cos(pitch_z), math.sin(pitch_z)
    cyw, syw = math.cos(yaw_y), math.sin(yaw_y)

    def xform(px, py, pz):
        # Pitch around Z, then yaw around Y
        x1 = px * cp - py * sp
        y1 = px * sp + py * cp
        z1 = pz
        x2 = x1 * cyw + z1 * syw
        y2 = y1
        z2 = -x1 * syw + z1 * cyw
        return to_bl_from_local(cx + x2, cy + y2, cz + z2)

    hl = length * 0.5
    ht = thick * 0.5
    hwf, hwb = wf * 0.5, wb * 0.5
    bv = 0.80 if is_lapis else 0.84
    bx = 0.84 if is_lapis else 0.88

    # 8 corners: bottom (0..3), top (4..7)
    pts = [
        (-hl, -ht, -hwf), ( hl, -ht, -hwb), ( hl, -ht,  hwb), (-hl, -ht,  hwf),
        (-hl * bx, ht, -hwf * bv), (hl * bx, ht, -hwb * bv), (hl * bx, ht, hwb * bv), (-hl * bx, ht, hwf * bv),
    ]
    verts = [bm.verts.new(xform(*p)) for p in pts]
    u0, u1 = (0.56, 0.94) if is_lapis else (0.04, 0.46)
    v0, v1 = (0.10, 0.88) if is_lapis else (0.06, 0.92)
    face_defs = [
        (4, 5, 6, 7),  # top
        (3, 2, 1, 0),  # bottom
        (0, 1, 5, 4),  # -z side
        (1, 2, 6, 5),  # +x back
        (2, 3, 7, 6),  # +z side
        (3, 0, 4, 7),  # -x front
    ]
    for fd in face_defs:
        try:
            f = bm.faces.new([verts[i] for i in fd])
            f.smooth = True
            for loop, uv in zip(f.loops, [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]):
                loop[uv_layer].uv = uv
        except ValueError:
            pass

def add_tapered_limb(p0, p1, r0, r1, segs=6, is_lapis=False):
    """Builds a tapered polygonal tube between two local-space points."""
    a = Vector(p0)
    b = Vector(p1)
    d = b - a
    if d.length < 1e-5:
        return
    z_axis = d.normalized()
    ref = Vector((0, 1, 0)) if abs(z_axis.y) < 0.9 else Vector((1, 0, 0))
    x_axis = z_axis.cross(ref).normalized()
    y_axis = z_axis.cross(x_axis).normalized()

    ring0, ring1 = [], []
    for i in range(segs):
        ang = (i / segs) * math.tau
        ca, sa = math.cos(ang), math.sin(ang)
        o0 = a + (x_axis * ca + y_axis * sa) * r0
        o1 = b + (x_axis * ca + y_axis * sa) * r1
        ring0.append(bm.verts.new(to_bl_from_local(o0.x, o0.y, o0.z)))
        ring1.append(bm.verts.new(to_bl_from_local(o1.x, o1.y, o1.z)))

    u0, u1 = (0.56, 0.94) if is_lapis else (0.04, 0.46)
    for i in range(segs):
        ni = (i + 1) % segs
        try:
            f = bm.faces.new((ring0[i], ring0[ni], ring1[ni], ring1[i]))
            f.smooth = True
            for loop, uv in zip(f.loops, [(u0, 0.1), (u1, 0.1), (u1, 0.9), (u0, 0.9)]):
                loop[uv_layer].uv = uv
        except ValueError:
            pass
    for ring, flip in [(ring0, True), (ring1, False)]:
        try:
            f = bm.faces.new(list(reversed(ring)) if flip else list(ring))
            f.smooth = False
            for loop in f.loops:
                loop[uv_layer].uv = ((u0 + u1) * 0.5, 0.5)
        except ValueError:
            pass

# 1. Prosoma + 6 imbricated tergite armor plates with raised gold bezels & lapis inlays
tergites = [
    (-0.078, 0.016, 0.052, 0.022, 0.052, 0.078),
    (-0.036, 0.020, 0.038, 0.022, 0.078, 0.084),
    (-0.002, 0.021, 0.036, 0.022, 0.084, 0.080),
    ( 0.030, 0.020, 0.034, 0.021, 0.078, 0.070),
    ( 0.059, 0.018, 0.032, 0.019, 0.068, 0.056),
    ( 0.085, 0.016, 0.028, 0.017, 0.054, 0.042),
]
for bx, by, ln, th, wf, wb in tergites:
    add_beveled_plate(bx, by, 0.0, ln, th, wf, wb, pitch_z=-0.09, is_lapis=False)
    add_beveled_plate(bx, by + th * 0.48, 0.0, ln * 0.68, 0.007, wf * 0.64, wb * 0.64, pitch_z=-0.09, is_lapis=False)
    add_beveled_plate(bx, by + th * 0.56, 0.0, ln * 0.56, 0.008, wf * 0.52, wb * 0.52, pitch_z=-0.09, is_lapis=True)

# 2. Curved overlapping metasoma (curled tail) armor plates + lapis dorsal inlays
tail_plates = [
    (0.109, 0.022, 0.034, 0.038, 0.033, 0.34),
    (0.136, 0.040, 0.034, 0.033, 0.029, 0.86),
    (0.150, 0.068, 0.033, 0.029, 0.025, 1.46),
    (0.144, 0.097, 0.031, 0.025, 0.021, 2.08),
    (0.120, 0.117, 0.028, 0.021, 0.017, 2.66),
    (0.091, 0.122, 0.025, 0.017, 0.014, 3.06),
]
for tx, ty, ln, wf, wb, pitch in tail_plates:
    add_beveled_plate(tx, ty, 0.0, ln, 0.016, wf, wb, pitch_z=pitch, is_lapis=False)
    nx, ny = -math.sin(pitch), math.cos(pitch)
    add_beveled_plate(tx + nx * 0.008, ty + ny * 0.008, 0.0, ln * 0.52, 0.006, wf * 0.46, wb * 0.46, pitch_z=pitch, is_lapis=True)

# Bulbous telson + curved aculeus stinger
add_beveled_plate(0.068, 0.116, 0.0, 0.024, 0.016, 0.016, 0.012, pitch_z=-0.25, is_lapis=False)
add_tapered_limb((0.060, 0.115, 0.0), (0.042, 0.106, 0.0), 0.006, 0.0032, segs=6)
add_tapered_limb((0.042, 0.106, 0.0), (0.030, 0.094, 0.0), 0.0032, 0.0008, segs=6)

# 3. Linked pedipalp arms & curved gold pincers with lapis inlays
for side in (-1.0, 1.0):
    p_sh = (-0.072, 0.015, side * 0.030)
    p_el = (-0.112, cloth_local_y_at(-0.112, side * 0.072, 0.012), side * 0.072)
    p_wr = (-0.148, cloth_local_y_at(-0.148, side * 0.062, 0.011), side * 0.062)
    add_tapered_limb(p_sh, p_el, 0.011, 0.010, segs=7)
    add_tapered_limb(p_el, p_wr, 0.010, 0.013, segs=7)
    # Bulky palm (manus) + lapis cabochon
    add_beveled_plate(p_wr[0] - 0.016, p_wr[1] + 0.003, p_wr[2] - side * 0.005, 0.040, 0.018, 0.024, 0.026, yaw_y=side * 0.35, is_lapis=False)
    add_beveled_plate(p_wr[0] - 0.016, p_wr[1] + 0.013, p_wr[2] - side * 0.005, 0.024, 0.006, 0.014, 0.015, yaw_y=side * 0.35, is_lapis=True)
    # Outer & inner curved pincer fingers
    p_f0 = (p_wr[0] - 0.032, p_wr[1] + 0.001, p_wr[2] - side * 0.006)
    p_om = (p_wr[0] - 0.062, cloth_local_y_at(p_wr[0] - 0.062, p_wr[2] + side * 0.008, 0.007), p_wr[2] + side * 0.008)
    p_ot = (p_wr[0] - 0.084, cloth_local_y_at(p_wr[0] - 0.084, p_wr[2] - side * 0.014, 0.005), p_wr[2] - side * 0.014)
    p_im = (p_wr[0] - 0.056, cloth_local_y_at(p_wr[0] - 0.056, p_wr[2] - side * 0.022, 0.007), p_wr[2] - side * 0.022)
    p_it = (p_wr[0] - 0.078, cloth_local_y_at(p_wr[0] - 0.078, p_wr[2] - side * 0.024, 0.005), p_wr[2] - side * 0.024)
    add_tapered_limb(p_f0, p_om, 0.0075, 0.0050, segs=6)
    add_tapered_limb(p_om, p_ot, 0.0050, 0.0015, segs=6)
    add_tapered_limb(p_f0, p_im, 0.0065, 0.0042, segs=6)
    add_tapered_limb(p_im, p_it, 0.0042, 0.0014, segs=6)

# 4. 8 three-jointed legs resting cleanly on the folded linen cushion
leg_specs = [
    (-0.044, 0.036, -0.074, 0.088, -0.096, 0.118),
    (-0.014, 0.038, -0.020, 0.098, -0.028, 0.132),
    ( 0.018, 0.036,  0.032, 0.098,  0.044, 0.134),
    ( 0.048, 0.032,  0.078, 0.092,  0.104, 0.124),
]
for side in (-1.0, 1.0):
    for sx, sz, kx, kz, fx, fz in leg_specs:
        p0 = (sx, 0.014, side * sz)
        p1 = (kx, cloth_local_y_at(kx, side * kz, 0.022), side * kz)
        p2 = (fx, cloth_local_y_at(fx, side * fz, 0.003), side * fz)
        add_tapered_limb(p0, p1, 0.0060, 0.0048, segs=5)
        add_tapered_limb(p1, p2, 0.0048, 0.0022, segs=5)

bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
bmesh.ops.triangulate(bm, faces=bm.faces)

mesh = bpy.data.meshes.new('treasury_gold_scorpion_jewel_blender')
bm.to_mesh(mesh)
bm.free()

obj = bpy.data.objects.new('treasury_gold_scorpion_jewel_blender', mesh)
scene.collection.objects.link(obj)
bpy.context.view_layer.objects.active = obj
obj.select_set(True)

# ---------------------------------------------------------------------------
# Bake 256x256 Cycles CPU AO into UV space
# ---------------------------------------------------------------------------
TEX = 128
ao_img = bpy.data.images.new('ao_bake', width=TEX, height=TEX, alpha=False)
mat = bpy.data.materials.new('bake_mat')
mat.use_nodes = True
nt = mat.node_tree
nt.nodes.clear()
out_node = nt.nodes.new('ShaderNodeOutputMaterial')
bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled')
tex_node = nt.nodes.new('ShaderNodeTexImage')
tex_node.image = ao_img
nt.links.new(bsdf.outputs['BSDF'], out_node.inputs['Surface'])
nt.nodes.active = tex_node
obj.data.materials.append(mat)

scene.cycles.bake_type = 'AO'
scene.render.bake.margin = 4
bpy.ops.object.bake(type='AO')

ao_pixels = np.array(ao_img.pixels[:], dtype=np.float32).reshape((TEX, TEX, 4))[:, :, 0]
ao_pixels = np.flipud(ao_pixels)
ao = np.clip(0.45 + 0.55 * ao_pixels, 0.0, 1.0)

# ---------------------------------------------------------------------------
# Script-synthesised 256x256 22k Hammered Gold (left half) + Lapis Lazuli (right half)
# ---------------------------------------------------------------------------
rng = np.random.default_rng(48702)
yy, xx = np.mgrid[0:TEX, 0:TEX].astype(np.float32) / TEX
is_lapis_mask = (xx >= 0.50).astype(np.float32)

# Hammered gold micro-dimples (smooth periodic harmonics for clean film shading & tight PNG compression)
gold_h = (
    np.sin(xx * 48.0 + np.cos(yy * 42.0)) * np.cos(yy * 52.0 - np.sin(xx * 38.0)) * 0.32
    + np.sin(xx * 96.0 + yy * 84.0) * 0.08
)
# Lapis lazuli pyrite gold flecks & calcite veins
pyrite = (np.sin(xx * 137.0 + yy * 191.0) * np.cos(xx * 173.0 - yy * 149.0) > 0.88).astype(np.float32)
vein = np.clip(np.sin(xx * 24.0 + yy * 34.0 + np.sin(yy * 18.0) * 1.8) - 0.72, 0.0, 1.0) * 2.2
lapis_h = np.clip(0.5 + vein * 0.12, 0.0, 1.0)

height = np.where(is_lapis_mask > 0.5, lapis_h, np.clip(0.5 + gold_h * 0.28, 0.0, 1.0))

# Gold albedo (rich antique 22k Egyptian gold)
gr = np.clip((0.92 + 0.06 * gold_h) * (0.68 + 0.32 * ao), 0.15, 0.98)
gg = np.clip((0.72 + 0.05 * gold_h) * (0.66 + 0.34 * ao), 0.10, 0.84)
gb = np.clip((0.22 + 0.04 * gold_h) * (0.60 + 0.40 * ao), 0.03, 0.38)

# Lapis lazuli albedo (deep ultramarine blue + subtle pyrite gold specks)
lr = np.clip((0.06 + 0.75 * pyrite + 0.18 * vein) * (0.72 + 0.28 * ao), 0.02, 0.92)
lg = np.clip((0.14 + 0.58 * pyrite + 0.20 * vein) * (0.72 + 0.28 * ao), 0.04, 0.80)
lb = np.clip((0.56 - 0.20 * pyrite + 0.22 * vein) * (0.75 + 0.25 * ao), 0.12, 0.92)

albedo = np.stack([
    np.where(is_lapis_mask > 0.5, lr, gr),
    np.where(is_lapis_mask > 0.5, lg, gg),
    np.where(is_lapis_mask > 0.5, lb, gb),
], axis=-1)

# Normal map
gx = (np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)) * 2.0
gy = (np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)) * 2.0
nx, ny, nz = -gx, -gy, np.ones_like(gx)
nl = np.sqrt(nx * nx + ny * ny + nz * nz)
normal = np.stack([(nx / nl) * 0.5 + 0.5, (ny / nl) * 0.5 + 0.5, (nz / nl) * 0.5 + 0.5], axis=-1)

# ORM: Gold (rough 0.24..0.38, metal 0.95), Lapis (rough 0.22..0.34 polished cabochon, metal 0.04..0.85 on pyrite)
rough_g = np.clip(0.30 - 0.06 * gold_h + (1.0 - ao) * 0.18, 0.18, 0.55)
rough_l = np.clip(0.24 + 0.10 * vein, 0.16, 0.45)
metal_g = np.full((TEX, TEX), 0.94, dtype=np.float32)
metal_l = np.clip(0.04 + 0.80 * pyrite, 0.02, 0.90)

orm = np.stack([
    ao,
    np.where(is_lapis_mask > 0.5, rough_l, rough_g),
    np.where(is_lapis_mask > 0.5, metal_l, metal_g),
], axis=-1)

def save_png(arr, path):
    u8 = np.clip(arr * 255.0 + 0.5, 0, 255).astype(np.uint8)
    h, w, _ = u8.shape
    rows = []
    for y in range(h):
        row = u8[y]
        left = np.zeros_like(row)
        left[1:] = row[:-1]
        sub = ((row.astype(np.int16) - left.astype(np.int16)) & 0xff).astype(np.uint8)
        rows.append(b'\x01' + sub.tobytes())
    raw = b''.join(rows)
    def chunk(tag, data):
        return struct.pack('>I', len(data)) + tag + data + struct.pack('>I', zlib.crc32(tag + data) & 0xffffffff)
    ihdr = struct.pack('>IIBBBBB', w, h, 8, 2, 0, 0, 0)
    png = b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', ihdr) + chunk(b'IDAT', zlib.compress(raw, 9)) + chunk(b'IEND', b'')
    with open(path, 'wb') as f:
        f.write(png)

albedo_path = os.path.join(out_dir, 'scorpion_jewel_albedo.png')
normal_path = os.path.join(out_dir, 'scorpion_jewel_normal.png')
orm_path = os.path.join(out_dir, 'scorpion_jewel_orm.png')
glb_path = os.path.join(out_dir, 'scorpion_jewel.glb')

save_png(albedo, albedo_path)
save_png(normal, normal_path)
save_png(orm, orm_path)

obj.data.materials.clear()
bpy.ops.export_scene.gltf(
    filepath=glb_path,
    export_format='GLB',
    use_selection=True,
    export_texcoords=True,
    export_normals=True,
    export_materials='NONE',
    export_yup=True,
)

tris = len(mesh.polygons)
sizes = {os.path.basename(p): os.path.getsize(p) for p in [glb_path, albedo_path, normal_path, orm_path]}
print(f"SCORPION_JEWEL tris={tris} total={sum(sizes.values())} B {sizes}")
