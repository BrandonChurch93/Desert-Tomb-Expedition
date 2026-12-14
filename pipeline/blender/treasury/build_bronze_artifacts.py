"""
Blender 4.5.17 build script for Treasury Bronze Artifacts (`treasury.gold-bowls-and-vessels`):
  1. South-wall Bronze Sun Disc on stepped cradle ([6.85, -3.50, -37.42]) with 12 sculpted rays
  2. Ceremonial Bronze Offering Goblet ([6.55, -3.50, -37.36]) with lathe-turned baluster stem
  3. West-wall Sconce Bronze Torch Cone & Flared Bowl ([6.02, -2.12..-1.72, -38.60])

Exports:
  - bronze_artifacts.glb (1 merged mesh `treasury_bronze_artifacts_blender`, glTF Y-up)
  - bronze_artifacts_albedo.png (256x256, sRGB, hammered patinated bronze + Cycles AO bake)
  - bronze_artifacts_normal.png (256x256, tangent-space hammered relief + bevel grooves)
  - bronze_artifacts_orm.png    (256x256, R=Cycles AO, G=roughness, B=metalness)

Run:
  /dev/shm/blender-tools/blender-4.5.17-linux-x64/blender --background --python pipeline/blender/treasury/build_bronze_artifacts.py -- /dev/shm/q3_stack2_out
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

def to_bl(x, y, z):
    """Three.js (X, Y, Z) -> Blender Z-up (X, -Z, Y)."""
    return Vector((x, -z, y))

def add_lathe(bm, profile_ry, center_tjs, segs=18, u_range=(0.0, 1.0), v_range=(0.0, 1.0), mat_idx=0):
    """Revolves (r, y_offset) profile around vertical Three.js Y axis."""
    cx, cy, cz = center_tjs
    rings = []
    n_p = len(profile_ry)
    for pi, (r, dy) in enumerate(profile_ry):
        ring = []
        for si in range(segs):
            a = (si / segs) * math.tau
            vx = cx + math.cos(a) * r
            vz = cz + math.sin(a) * r
            vy = cy + dy
            ring.append(bm.verts.new(to_bl(vx, vy, vz)))
        rings.append(ring)
    uv_layer = bm.loops.layers.uv.verify()
    for pi in range(n_p - 1):
        v0 = v_range[0] + (v_range[1] - v_range[0]) * (pi / max(1, n_p - 1))
        v1 = v_range[0] + (v_range[1] - v_range[0]) * ((pi + 1) / max(1, n_p - 1))
        for si in range(segs):
            sn = (si + 1) % segs
            u0 = u_range[0] + (u_range[1] - u_range[0]) * (si / segs)
            u1 = u_range[0] + (u_range[1] - u_range[0]) * ((si + 1) / segs)
            try:
                f = bm.faces.new((rings[pi][si], rings[pi][sn], rings[pi + 1][sn], rings[pi + 1][si]))
                f.smooth = True
                f.material_index = mat_idx
                uvs = [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]
                for loop, uv in zip(f.loops, uvs):
                    loop[uv_layer].uv = uv
            except ValueError:
                pass
    # Cap bottom & top if radius > 0.002
    for end_idx, flip in [(0, True), (-1, False)]:
        if profile_ry[end_idx][0] > 0.002:
            ring = rings[end_idx]
            verts = list(reversed(ring)) if flip else list(ring)
            try:
                f = bm.faces.new(verts)
                f.smooth = False
                f.material_index = mat_idx
                for loop in f.loops:
                    loop[uv_layer].uv = (
                        (u_range[0] + u_range[1]) * 0.5,
                        v_range[0] if end_idx == 0 else v_range[1],
                    )
            except ValueError:
                pass

def add_box(bm, center_tjs, size_tjs, rot_xyz=(0, 0, 0), u_range=(0.0, 0.3), v_range=(0.0, 0.3)):
    sx, sy, sz = size_tjs
    mat = Matrix.Translation(to_bl(*center_tjs))
    # Map Three.js XYZ Euler to Blender Z-up
    rx, ry, rz = rot_xyz
    if rx or ry or rz:
        rot_m = Matrix.Rotation(ry, 4, 'Z') @ Matrix.Rotation(rx, 4, 'X') @ Matrix.Rotation(-rz, 4, 'Y')
        mat = mat @ rot_m
    ret = bmesh.ops.create_cube(bm, size=1.0)
    verts = ret['verts']
    scale_m = Matrix.Diagonal((sx, sz, sy, 1.0))
    bmesh.ops.transform(bm, matrix=mat @ scale_m, verts=verts)
    uv_layer = bm.loops.layers.uv.verify()
    faces = set()
    for v in verts:
        for f in v.link_faces:
            faces.add(f)
    for f in faces:
        f.smooth = False
        for i, loop in enumerate(f.loops):
            u = u_range[0] if i in (0, 3) else u_range[1]
            v_c = v_range[0] if i in (0, 1) else v_range[1]
            loop[uv_layer].uv = (u, v_c)

bm = bmesh.new()
uv_layer = bm.loops.layers.uv.verify()

# ---------------------------------------------------------------------------
# 1. South-wall Bronze Sun Disc on Stepped Cradle ([6.85, -3.50, -37.42])
# ---------------------------------------------------------------------------
disc_x, disc_y0, disc_z = 6.85, -3.50, -37.42
disc_r = 0.19
disc_cy = disc_y0 + 0.24

# Stepped bronze plinth & twin uprights
add_box(bm, (disc_x, disc_y0 + 0.018, disc_z), (0.16, 0.036, 0.24), u_range=(0.02, 0.30), v_range=(0.02, 0.28))
add_box(bm, (disc_x, disc_y0 + 0.044, disc_z), (0.12, 0.020, 0.20), u_range=(0.02, 0.30), v_range=(0.02, 0.28))
for s in (-1, 1):
    add_box(bm, (disc_x, disc_y0 + 0.10, disc_z + s * 0.078), (0.042, 0.135, 0.032), u_range=(0.02, 0.30), v_range=(0.02, 0.28))

# Sculpted bevelled sun disc facing -Z (into room), axis along Three.js Z -> Blender Y
disc_segs = 24
# Profile in (radius, z_offset_from_disc_z)
disc_prof = [
    (0.001, -0.042),
    (0.036, -0.038),
    (0.064, -0.024),
    (0.072, -0.016),
    (0.118, -0.018),
    (0.126, -0.014),
    (0.168, -0.015),
    (0.184, -0.019),
    (0.192, -0.010),
    (0.192,  0.010),
    (0.182,  0.016),
    (0.001,  0.016),
]
disc_rings = []
for pi, (r, dz) in enumerate(disc_prof):
    ring = []
    for si in range(disc_segs):
        a = (si / disc_segs) * math.tau
        vx = disc_x + math.cos(a) * r
        vy = disc_cy + math.sin(a) * r
        vz = disc_z + dz
        ring.append(bm.verts.new(to_bl(vx, vy, vz)))
    disc_rings.append(ring)
for pi in range(len(disc_prof) - 1):
    v0 = 0.34 + 0.30 * (pi / (len(disc_prof) - 1))
    v1 = 0.34 + 0.30 * ((pi + 1) / (len(disc_prof) - 1))
    for si in range(disc_segs):
        sn = (si + 1) % disc_segs
        u0 = 0.02 + 0.44 * (si / disc_segs)
        u1 = 0.02 + 0.44 * ((si + 1) / disc_segs)
        try:
            f = bm.faces.new((disc_rings[pi][si], disc_rings[pi][sn], disc_rings[pi + 1][sn], disc_rings[pi + 1][si]))
            f.smooth = True
            for loop, uv in zip(f.loops, [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]):
                loop[uv_layer].uv = uv
        except ValueError:
            pass

# 12 sculpted tapering solar rays around the sun disc perimeter
for r_idx in range(12):
    a = (r_idx / 12.0) * math.tau
    ca, sa = math.cos(a), math.sin(a)
    px, py = -sa, ca
    base_r = disc_r - 0.004
    tip_r = disc_r + 0.068
    bw = 0.020
    bt = 0.011
    v_b = [
        bm.verts.new(to_bl(disc_x + ca * base_r + px * bw, disc_cy + sa * base_r + py * bw, disc_z - bt)),
        bm.verts.new(to_bl(disc_x + ca * base_r - px * bw, disc_cy + sa * base_r - py * bw, disc_z - bt)),
        bm.verts.new(to_bl(disc_x + ca * base_r - px * bw, disc_cy + sa * base_r - py * bw, disc_z + bt)),
        bm.verts.new(to_bl(disc_x + ca * base_r + px * bw, disc_cy + sa * base_r + py * bw, disc_z + bt)),
    ]
    v_tip = bm.verts.new(to_bl(disc_x + ca * tip_r, disc_cy + sa * tip_r, disc_z))
    for i in range(4):
        try:
            f = bm.faces.new((v_b[i], v_b[(i + 1) % 4], v_tip))
            f.smooth = False
            for loop, uv in zip(f.loops, [(0.06, 0.68), (0.28, 0.68), (0.17, 0.94)]):
                loop[uv_layer].uv = uv
        except ValueError:
            pass

# ---------------------------------------------------------------------------
# 2. Ceremonial Bronze Offering Goblet ([6.55, -3.50, -37.36], scale 0.92)
# ---------------------------------------------------------------------------
gs = 0.92
goblet_prof = [
    (0.066 * gs, 0.000),
    (0.068 * gs, 0.010 * gs),
    (0.048 * gs, 0.024 * gs),
    (0.022 * gs, 0.048 * gs),
    (0.028 * gs, 0.088 * gs),
    (0.020 * gs, 0.125 * gs),
    (0.038 * gs, 0.148 * gs),
    (0.084 * gs, 0.195 * gs),
    (0.096 * gs, 0.255 * gs),
    (0.099 * gs, 0.268 * gs),
    (0.088 * gs, 0.272 * gs),
    (0.078 * gs, 0.245 * gs),
    (0.056 * gs, 0.185 * gs),
    (0.002,      0.165 * gs),
]
add_lathe(bm, goblet_prof, (disc_x - 0.30, disc_y0, disc_z + 0.06), segs=18, u_range=(0.52, 0.98), v_range=(0.02, 0.48))

# ---------------------------------------------------------------------------
# 3. West-wall Sconce Bronze Torch Cone & Flared Bowl ([6.02, -2.10, -38.60])
# ---------------------------------------------------------------------------
sx, sy, sz = 6.02, -2.10, -38.60
sconce_prof = [
    (0.016, -0.31),
    (0.028, -0.28),
    (0.048, -0.08),
    (0.074,  0.18),
    (0.084,  0.23),
    (0.078,  0.25),
    (0.112,  0.33),
    (0.128,  0.37),
    (0.124,  0.39),
    (0.106,  0.37),
    (0.076,  0.28),
    (0.002,  0.24),
]
add_lathe(bm, sconce_prof, (sx, sy, sz), segs=18, u_range=(0.52, 0.98), v_range=(0.52, 0.98))

bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
bmesh.ops.triangulate(bm, faces=bm.faces)

mesh = bpy.data.meshes.new('treasury_bronze_artifacts_blender')
bm.to_mesh(mesh)
bm.free()

obj = bpy.data.objects.new('treasury_bronze_artifacts_blender', mesh)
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
ao = np.clip(0.38 + 0.62 * ao_pixels, 0.0, 1.0)

# ---------------------------------------------------------------------------
# Script-synthesised 256x256 Hammered Patinated Bronze PBR maps
# ---------------------------------------------------------------------------
rng = np.random.default_rng(48701)
yy, xx = np.mgrid[0:TEX, 0:TEX].astype(np.float32) / TEX

# Multi-octave hammered bronze dimples + concentric lathe turning rings
dimples = (
    np.sin(xx * 38.0 + np.cos(yy * 29.0) * 1.4) * np.cos(yy * 42.0 + np.sin(xx * 31.0) * 1.2) * 0.45
    + np.sin(xx * 76.0 - yy * 64.0) * 0.22
    + np.cos(yy * 128.0) * 0.14
)
noise = np.sin(xx * 113.0 + yy * 97.0) * 0.04
height = np.clip(0.5 + dimples * 0.28 + noise, 0.0, 1.0)

# Patinated bronze albedo: warm antique bronze highlights, verdigris tint in crevices (low AO)
crevice = np.clip((0.72 - ao) * 2.2, 0.0, 1.0)
burnish = np.clip((height - 0.45) * 1.6, 0.0, 1.0) * ao

r = np.clip((0.46 + 0.22 * burnish - 0.24 * crevice) * (0.62 + 0.38 * ao), 0.05, 0.92)
g = np.clip((0.34 + 0.16 * burnish - 0.08 * crevice) * (0.62 + 0.38 * ao), 0.05, 0.85)
b = np.clip((0.18 + 0.07 * burnish + 0.05 * crevice) * (0.62 + 0.38 * ao), 0.04, 0.65)
albedo = np.stack([r, g, b], axis=-1)

# Tangent-space normal map from height
gx = (np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)) * 2.4
gy = (np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)) * 2.4
nx, ny, nz = -gx, -gy, np.ones_like(gx)
nl = np.sqrt(nx * nx + ny * ny + nz * nz)
normal = np.stack([(nx / nl) * 0.5 + 0.5, (ny / nl) * 0.5 + 0.5, (nz / nl) * 0.5 + 0.5], axis=-1)

# ORM: R=AO, G=roughness (0.36 burnished .. 0.78 verdigris), B=metalness (0.86 bronze .. 0.35 verdigris)
roughness = np.clip(0.46 - 0.12 * burnish + 0.32 * crevice + noise * 0.12, 0.28, 0.88)
metalness = np.clip(0.86 - 0.48 * crevice, 0.25, 0.92)
orm = np.stack([ao, roughness, metalness], axis=-1)

def save_png(arr, path):
    u8 = np.clip(arr * 255.0 + 0.5, 0, 255).astype(np.uint8)
    h, w, _ = u8.shape
    # PNG Filter 1 (Sub) compresses smooth gradients & normal maps 3-5x tighter than Filter 0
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

albedo_path = os.path.join(out_dir, 'bronze_artifacts_albedo.png')
normal_path = os.path.join(out_dir, 'bronze_artifacts_normal.png')
orm_path = os.path.join(out_dir, 'bronze_artifacts_orm.png')
glb_path = os.path.join(out_dir, 'bronze_artifacts.glb')

save_png(albedo, albedo_path)
save_png(normal, normal_path)
save_png(orm, orm_path)

# Export clean untextured GLB (runtime loader attaches external PBR PNGs)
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
print(f"BRONZE_ARTIFACTS tris={tris} total={sum(sizes.values())} B {sizes}")
