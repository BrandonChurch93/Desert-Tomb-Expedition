"""Builds the entry ramp (Area 3) in Blender, bakes its light with Cycles and writes the mesh.
  blender -b --python pipeline/blender/ramp/build_ramp.py -- [--res 1024] [--samples 64] [--no-bake] [--only daylight] [--clay out.png]
Numbers come from world/layout.json (area 3). Coordinates here are the world's (x right, y up, -z into the site);
Blender's are (x, -z, y). The maps are painted first by paint_maps.py.
Raw light sheets go to out/work/ramp/raw (not committed); encode_lightmaps.py turns them into the files that ship."""
import bpy, bmesh, json, math, os, sys
import numpy as np
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.normpath(os.path.join(HERE, '..', '..', '..'))
ASSETS = os.path.join(ROOT, 'public', 'assets', 'ramp'); MAPS = os.path.join(ASSETS, 'maps')
RAW = os.environ.get('RAMP_RAW', os.path.join(ROOT, 'out', 'work', 'ramp', 'raw'))
ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(name, default=None):
    return ARGS[ARGS.index(name) + 1] if name in ARGS else default

L = json.load(open(os.path.join(ROOT, 'world', 'layout.json')))
AREA = next(a for a in L['areas'] if a['id'] == '3')
SOL = {s['name']: s for s in AREA['solids']}
FIRES = AREA['fires']; CAM = AREA['cameras'][0]
LEN = 28.0; DROP = 3.5; HALF = 2.25; HIGH = 4.2
def fy(z): return z * DROP / LEN                      # the floor's height at z (z runs 0 .. -28)
def B(p): return Vector((p[0], -p[2], p[1]))          # world -> Blender

MATS = {  # name: (map or None, colour if no map, roughness, metal)
    'ramp_floor': ('floor_albedo.jpg', None, 0.92, 0.0), 'ramp_wall': ('wall_albedo.jpg', None, 0.88, 0.0),
    'ramp_ceiling': ('ceiling_albedo.jpg', None, 0.95, 0.0), 'ramp_sand': ('sand_albedo.jpg', None, 0.97, 0.0),
    'ramp_stone': ('stone_albedo.jpg', None, 0.9, 0.0), 'ramp_trap': ('stone_albedo.jpg', None, 0.9, 0.0),
    'ramp_bronze': (None, (0.20, 0.12, 0.05), 0.55, 0.0), 'ramp_iron': (None, (0.035, 0.032, 0.03), 0.7, 0.0),
    'ramp_hole': (None, (0.012, 0.010, 0.008), 1.0, 0.0),
}
ORDER = list(MATS)

class Mesh:
    def __init__(self): self.v = []; self.f = []; self.uv = []; self.m = []
    def quad(self, pts, uvs, mat, out=None):
        """out: a direction the face must look along (world); the corners are turned round if it looks the other way."""
        if out is not None:
            p = [Vector(q) for q in pts]; n = Vector((0, 0, 0))
            for k in range(len(p)): n += p[k].cross(p[(k + 1) % len(p)])
            if n.dot(Vector(out)) < 0: pts = list(pts)[::-1]; uvs = list(uvs)[::-1]
        i = len(self.v); self.v += [B(p) for p in pts]; self.f.append(tuple(range(i, i + len(pts)))); self.uv.append(uvs); self.m.append(ORDER.index(mat))
    def box(self, lo, hi, mat, tile=1.5, skip=(), shear=0.0):
        """Axis box; shear lifts y by shear * (z - z_mid) so that a beam runs with the slope across its depth."""
        x0, y0, z0 = lo; x1, y1, z1 = hi; zm = 0.5 * (z0 + z1)
        def P(x, y, z): return (x, y + shear * (z - zm), z)
        faces = {'-x': [(x0, y0, z1), (x0, y0, z0), (x0, y1, z0), (x0, y1, z1)], '+x': [(x1, y0, z0), (x1, y0, z1), (x1, y1, z1), (x1, y1, z0)],
                 '-y': [(x0, y0, z1), (x1, y0, z1), (x1, y0, z0), (x0, y0, z0)], '+y': [(x0, y1, z0), (x1, y1, z0), (x1, y1, z1), (x0, y1, z1)],
                 '-z': [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0)], '+z': [(x1, y0, z1), (x0, y0, z1), (x0, y1, z1), (x1, y1, z1)]}
        # z0 is the far end (more negative), z1 the near end
        for k, q in faces.items():
            if k in skip: continue
            ax = k[1]
            def uv(p): return ((p[2] if ax == 'x' else p[0]) / tile, (p[2] if ax == 'y' else p[1]) / tile)
            sign = -1.0 if k[0] == '-' else 1.0
            self.quad([P(*p) for p in q], [uv(p) for p in q], mat, out={'x': (sign, 0, 0), 'y': (0, sign, 0), 'z': (0, 0, sign)}[ax])
    def bar(self, a, b, t, mat, t2=None):
        a = Vector(a); b = Vector(b); d = (b - a).normalized(); t2 = t if t2 is None else t2
        up = Vector((0, 1, 0)) if abs(d.y) < 0.9 else Vector((1, 0, 0))
        s = d.cross(up).normalized(); u = s.cross(d).normalized()
        ra = [a + (s * sx + u * sy) * t * 0.5 for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        rb = [b + (s * sx + u * sy) * t2 * 0.5 for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        for i in range(4):
            j = (i + 1) % 4; mid = (ra[i] + ra[j] + rb[i] + rb[j]) / 4 - (a + b) / 2
            self.quad([ra[j], ra[i], rb[i], rb[j]], [(0, 0), (0.1, 0), (0.1, 0.5), (0, 0.5)], mat, out=mid - d * mid.dot(d))
        self.quad([ra[0], ra[1], ra[2], ra[3]], [(0, 0)] * 4, mat, out=-d); self.quad([rb[3], rb[2], rb[1], rb[0]], [(0, 0)] * 4, mat, out=d)
    def lathe(self, c, prof, seg, mat, cap_top=False, inner=False):
        """inner: the faces look to the axis and up (the inside of a bowl)."""
        cx, cy, cz = c
        for k in range(len(prof) - 1):
            (r0, h0), (r1, h1) = prof[k], prof[k + 1]
            for i in range(seg):
                a0 = 2 * math.pi * i / seg; a1 = 2 * math.pi * (i + 1) / seg
                p = [(cx + r0 * math.cos(a1), cy + h0, cz + r0 * math.sin(a1)), (cx + r0 * math.cos(a0), cy + h0, cz + r0 * math.sin(a0)),
                     (cx + r1 * math.cos(a0), cy + h1, cz + r1 * math.sin(a0)), (cx + r1 * math.cos(a1), cy + h1, cz + r1 * math.sin(a1))]
                if r0 < 1e-5: p = p[1:]
                am = 0.5 * (a0 + a1); rad = Vector((math.cos(am), 0, math.sin(am)))
                slope = Vector((rad.x * (h1 - h0), -(r1 - r0), rad.z * (h1 - h0)))            # across the profile, away from the axis
                if slope.length < 1e-6: slope = Vector((0, -1, 0))
                self.quad(p, [(0, 0)] * len(p), mat, out=(-slope if inner else slope))
        if cap_top:
            r, h = prof[-1]
            self.quad([(cx + r * math.cos(-2 * math.pi * i / seg), cy + h, cz + r * math.sin(-2 * math.pi * i / seg)) for i in range(seg)], [(0, 0)] * seg, mat, out=(0, 1, 0))

def noise(z, k):
    return 0.5 + 0.25 * math.sin(z * 0.9 + k) + 0.15 * math.sin(z * 2.3 + 1.7 * k) + 0.10 * math.sin(z * 5.1 + 2.9 * k)

def build():
    M = Mesh()
    N = 14; zs = [-LEN * i / N for i in range(N + 1)]
    for i in range(N):
        za, zb = zs[i], zs[i + 1]
        # floor, ceiling (the ceiling looks down)
        M.quad([(-HALF, fy(za), za), (HALF, fy(za), za), (HALF, fy(zb), zb), (-HALF, fy(zb), zb)],
               [(0, -za / 4.5), (1, -za / 4.5), (1, -zb / 4.5), (0, -zb / 4.5)], 'ramp_floor')
        M.quad([(HALF, fy(za) + HIGH, za), (-HALF, fy(za) + HIGH, za), (-HALF, fy(zb) + HIGH, zb), (HALF, fy(zb) + HIGH, zb)],
               [(1, -za / 4.5), (0, -za / 4.5), (0, -zb / 4.5), (1, -zb / 4.5)], 'ramp_ceiling')
        # walls: the painting runs with the slope, 8.4 m to a repeat
        ua, ub = -za / 8.4, -zb / 8.4
        M.quad([(-HALF, fy(za) - 0.03, za), (-HALF, fy(zb) - 0.03, zb), (-HALF, fy(zb) + HIGH, zb), (-HALF, fy(za) + HIGH, za)],
               [(ua, 0), (ub, 0), (ub, 1), (ua, 1)], 'ramp_wall')
        M.quad([(HALF, fy(zb) - 0.03, zb), (HALF, fy(za) - 0.03, za), (HALF, fy(za) + HIGH, za), (HALF, fy(zb) + HIGH, zb)],
               [(-ub + 0.37, 0), (-ua + 0.37, 0), (-ua + 0.37, 1), (-ub + 0.37, 1)], 'ramp_wall')
    # sand along both walls
    S = 56; prof = [(0.0, 1.0), (0.22, 0.66), (0.5, 0.30), (0.8, 0.08), (1.0, -0.03)]
    for s in (-1, 1):
        rows = []
        for i in range(S + 1):
            z = -LEN * i / S; k = 0.0 if s < 0 else 4.2
            H = 0.06 + 0.24 * noise(z, k) + (0.16 if (s < 0 and z > -5.0) else 0.0); W = 0.35 + 0.6 * noise(z * 0.7, k + 2.0)
            rows.append([(s * (HALF - 0.004 - d * W), fy(z) + h * H, z) for d, h in prof])
        for i in range(S):
            for j in range(len(prof) - 1):
                a, b, c, d = rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]
                q = [a, b, c, d] if s < 0 else [d, c, b, a]
                M.quad(q, [(abs(p[0]) / 2.0, -p[2] / 2.0) for p in q], 'ramp_sand')
    # lintel beams under the ceiling, 4 m apart, and the two portal frames
    for z in (-4.0, -8.0, -12.0, -16.0, -20.0, -24.0):
        top = fy(z) + HIGH
        M.box((-HALF, top - 0.32, z - 0.24), (HALF, top + 0.02, z + 0.24), 'ramp_stone', skip=('+y', '-x', '+x'), shear=DROP / LEN)
    for z in (-0.28, -27.72):
        top = fy(z) + HIGH; bot = fy(z) - 0.1
        M.box((-HALF, bot, z - 0.2), (-HALF + 0.32, top, z + 0.2), 'ramp_stone', skip=('-x', '+y', '-y'))
        M.box((HALF - 0.32, bot, z - 0.2), (HALF, top, z + 0.2), 'ramp_stone', skip=('+x', '+y', '-y'))
        M.box((-HALF + 0.32, top - 0.45, z - 0.2), (HALF - 0.32, top, z + 0.2), 'ramp_stone', skip=('-x', '+x', '+y'))
        M.box((-HALF + 0.32, fy(z) - 0.1, z - 0.2), (HALF - 0.32, fy(z) + 0.05, z + 0.2), 'ramp_stone', skip=('-x', '+x', '-y'))       # the sill, a low step
    # the raised stone (it moves; split off after the bake) and the dark joint it sinks into
    t = SOL['Raised floor stone (dart trap)']; c = t['centre']; sx, sy, sz = t['size']; sh = DROP / LEN
    M.box((c[0] - sx / 2, c[1] - sy / 2 - 0.05, c[2] - sz / 2), (c[0] + sx / 2, c[1] + sy / 2, c[2] + sz / 2), 'ramp_trap', skip=('-y',), shear=sh, tile=1.5)
    g = 0.035
    for lo, hi in (((c[0] - sx / 2 - g, c[2] - sz / 2 - g), (c[0] + sx / 2 + g, c[2] - sz / 2)), ((c[0] - sx / 2 - g, c[2] + sz / 2), (c[0] + sx / 2 + g, c[2] + sz / 2 + g)),
                   ((c[0] - sx / 2 - g, c[2] - sz / 2), (c[0] - sx / 2, c[2] + sz / 2)), ((c[0] + sx / 2, c[2] - sz / 2), (c[0] + sx / 2 + g, c[2] + sz / 2))):
        M.quad([(lo[0], fy(hi[1]) + 0.004, hi[1]), (hi[0], fy(hi[1]) + 0.004, hi[1]), (hi[0], fy(lo[1]) + 0.004, lo[1]), (lo[0], fy(lo[1]) + 0.004, lo[1])], [(0, 0)] * 4, 'ramp_hole', out=(0, 1, 0))
    # dart holes: seven a wall, 0.6 m apart, 1.4 m above the floor
    for s, key in ((-1, 'Dart hole row, left wall'), (1, 'Dart hole row, right wall')):
        hc = SOL[key]['centre']
        for i in range(7):
            z = hc[2] + (i - 3) * 0.6; y = fy(z) + 1.4; x = s * (HALF - 0.005); n = 10
            ring = [(x, y + 0.06 * math.sin(2 * math.pi * k / n), z + 0.06 * math.cos(2 * math.pi * k / n) * (1 if s < 0 else -1)) for k in range(n)]
            M.quad(ring, [(0, 0)] * n, 'ramp_hole', out=(-s, 0, 0))
    # the brazier on its tripod
    b = SOL['Brazier on a tripod']['centre']; base = fy(b[2]); bx, bz = b[0], b[2]
    M.lathe((bx, base, bz), [(0.0, 0.80), (0.13, 0.82), (0.22, 0.90), (0.265, 1.01), (0.27, 1.05)], 14, 'ramp_bronze')
    M.lathe((bx, base, bz), [(0.27, 1.05), (0.24, 1.05), (0.21, 1.00)], 14, 'ramp_bronze', cap_top=True)
    feet = []
    for k in range(3):
        a = 2 * math.pi * k / 3 + 0.5
        top = (bx + 0.12 * math.cos(a), base + 0.86, bz + 0.12 * math.sin(a)); foot = (bx + 0.31 * math.cos(a), base + 0.0, bz + 0.31 * math.sin(a))
        M.bar(foot, top, 0.03, 'ramp_bronze'); feet.append((Vector(foot), Vector(top)))
    for k in range(3):
        (f0, t0), (f1, t1) = feet[k], feet[(k + 1) % 3]
        M.bar(f0.lerp(t0, 0.36), f1.lerp(t1, 0.36), 0.02, 'ramp_bronze'); M.bar(f0.lerp(t0, 0.8), f1.lerp(t1, 0.8), 0.02, 'ramp_bronze')
    # three wall sconces: an arm from the wall, a cup, the torch in it
    for name in ('Wall torch, left, first', 'Wall torch, right', 'Wall torch, left, second'):
        c = SOL[name]['centre']; s = -1 if c[0] < 0 else 1; x, y, z = c
        M.bar((s * HALF, y - 0.12, z), (x, y - 0.02, z), 0.035, 'ramp_iron')
        M.bar((s * HALF, y - 0.32, z), (x - s * 0.03, y - 0.06, z), 0.022, 'ramp_iron')
        M.bar((x, y - 0.30, z), (x, y + 0.14, z), 0.045, 'ramp_iron', 0.06)
        M.lathe((x, y, z), [(0.0, 0.10), (0.06, 0.12), (0.10, 0.20), (0.105, 0.25)], 8, 'ramp_bronze')
        M.lathe((x, y, z), [(0.105, 0.25), (0.085, 0.24)], 8, 'ramp_bronze', cap_top=True)
    # two holders for the walker's own torch (src/world/ramp/spec.ts: 1.45 m above the floor at z -6.4 and -24.2)
    for s, z in ((-1, -6.4), (1, -24.2)):
        y = fy(z) + 1.45; x = s * (HALF - 0.14)
        M.bar((s * HALF, y, z), (x, y, z), 0.03, 'ramp_iron')
        for k in range(6):
            a0 = 2 * math.pi * k / 6; a1 = 2 * math.pi * (k + 1) / 6
            M.bar((x - s * 0.05 + 0.05 * math.cos(a0), y, z + 0.05 * math.sin(a0)), (x - s * 0.05 + 0.05 * math.cos(a1), y, z + 0.05 * math.sin(a1)), 0.018, 'ramp_iron')
    return M

def make_material(name, target):
    tex, col, rough, metal = MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; p = nt.nodes['Principled BSDF']
    p.inputs['Roughness'].default_value = rough; p.inputs['Metallic'].default_value = metal
    if tex:
        n = nt.nodes.new('ShaderNodeTexImage'); n.image = bpy.data.images.load(os.path.join(MAPS, tex)); nt.links.new(n.outputs['Color'], p.inputs['Base Color'])
        uvn = nt.nodes.new('ShaderNodeUVMap'); uvn.uv_map = 'UVMap'; nt.links.new(uvn.outputs['UV'], n.inputs['Vector'])
    else:
        p.inputs['Base Color'].default_value = (*col, 1.0)
    b = nt.nodes.new('ShaderNodeTexImage'); b.image = target; b.name = 'bake'
    uv2 = nt.nodes.new('ShaderNodeUVMap'); uv2.uv_map = 'Light'; nt.links.new(uv2.outputs['UV'], b.inputs['Vector'])
    for n in nt.nodes: n.select = False
    b.select = True; nt.nodes.active = b
    return m

def main():
    res = int(arg('--res', 1024)); samples = int(arg('--samples', 64))
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    M = build()
    me = bpy.data.meshes.new('ramp_arch'); me.from_pydata(M.v, [], M.f); me.update()
    target = bpy.data.images.new('light', res, res, alpha=False, float_buffer=True)
    for n in ORDER: me.materials.append(make_material(n, target))
    for i, p in enumerate(me.polygons): p.material_index = M.m[i]; p.use_smooth = False
    uv = me.uv_layers.new(name='UVMap')
    for p in me.polygons:
        for k, li in enumerate(p.loop_indices): uv.data[li].uv = M.uv[p.index][k]
    ob = bpy.data.objects.new('ramp_arch', me); sc.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob; ob.select_set(True)
    # smooth the round and the soft parts
    smooth = {ORDER.index('ramp_sand'), ORDER.index('ramp_bronze')}
    for p in me.polygons: p.use_smooth = p.material_index in smooth
    lm = me.uv_layers.new(name='Light'); me.uv_layers.active = lm
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.remove_doubles(threshold=0.0005)
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.004, area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
    bpy.ops.uv.pack_islands(margin=0.004)
    bpy.ops.object.mode_set(mode='OBJECT')
    tris = sum(len(p.vertices) - 2 for p in me.polygons); print('RAMP triangles', tris)

    # lights: four fires and the daylight of the doorway at the top
    def B3(p): return B(p)
    lights = []
    for i, f in enumerate(FIRES):
        ld = bpy.data.lights.new('fire_%d' % i, 'POINT'); ld.energy = 520.0 if i == 0 else 320.0; ld.color = (1.0, 0.56, 0.22); ld.shadow_soft_size = 0.11
        lo = bpy.data.objects.new(ld.name, ld); lo.location = B3((f['p'][0], f['p'][1] + 0.06, f['p'][2])); sc.collection.objects.link(lo); lights.append(('fire_%d' % i, [lo]))
    sp = bpy.data.lights.new('day_spot', 'SPOT'); sp.energy = 5200.0; sp.color = (1.0, 0.90, 0.76); sp.spot_size = math.radians(17); sp.spot_blend = 0.5; sp.shadow_soft_size = 0.25      # round 2: tighter, so its edge leaves the near floor
    so = bpy.data.objects.new('day_spot', sp); src = Vector((0.9, 3.35, -1.0)); tgt = Vector((0.45, fy(-7.8) + 0.06, -7.8))        # round 2: onto the raised stone's middle
    so.location = B3(src); so.rotation_euler = (B3(tgt) - B3(src)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(so)
    ar = bpy.data.lights.new('day_door', 'AREA'); ar.energy = 130.0; ar.color = (1.0, 0.93, 0.82); ar.shape = 'RECTANGLE'; ar.size = 3.4; ar.size_y = 3.2
    ao = bpy.data.objects.new('day_door', ar); ao.location = B3((0.0, 1.9, -0.55)); ao.rotation_euler = (B3((0.0, 0.6, -9.0)) - B3((0.0, 1.9, -0.55))).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(ao)
    lights.append(('daylight', [so])); lights.append(('spill', [ao]))      # the shaft through the doorway, and the doorway's soft spill down the ramp
    world = bpy.data.worlds.new('w'); world.use_nodes = True; world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.0; sc.world = world

    cam = bpy.data.cameras.new('s03'); cam.sensor_fit = 'VERTICAL'; cam.angle_y = math.radians(CAM['vfov_deg']); cam.clip_start = 0.05; cam.clip_end = 200
    co = bpy.data.objects.new('s03', cam); co.location = B3(CAM['p']); co.rotation_euler = (B3(CAM['look_at']) - B3(CAM['p'])).to_track_quat('-Z', 'Y').to_euler()
    sc.collection.objects.link(co); sc.camera = co

    sc.render.engine = 'CYCLES'; c = sc.cycles; c.device = 'CPU'; c.samples = samples; c.use_adaptive_sampling = False
    c.max_bounces = 5; c.diffuse_bounces = 4; c.sample_clamp_indirect = 8.0; c.use_denoising = False
    sc.render.threads_mode = 'FIXED'; sc.render.threads = int(arg('--threads', 3))

    clay = arg('--clay')
    if clay:
        g = bpy.data.materials.new('clay'); g.use_nodes = True; pb = g.node_tree.nodes['Principled BSDF']
        pb.inputs['Base Color'].default_value = (0.62, 0.60, 0.57, 1.0); pb.inputs['Roughness'].default_value = 0.85
        bpy.context.view_layer.material_override = g
        sc.render.resolution_x = 2720; sc.render.resolution_y = 1530; sc.render.resolution_percentage = int(arg('--clay-percent', 100))
        c.samples = int(arg('--clay-samples', 48)); c.use_denoising = True
        sc.view_settings.view_transform = 'AgX'; sc.view_settings.exposure = float(arg('--clay-exposure', 1.0))
        sc.render.image_settings.file_format = 'PNG'; sc.render.filepath = os.path.abspath(clay)
        bpy.ops.render.render(write_still=True); print('RAMP clay', clay); return

    if '--no-bake' not in ARGS:
        os.makedirs(RAW, exist_ok=True)
        bk = sc.render.bake; bk.use_selected_to_active = False; bk.use_pass_direct = True; bk.use_pass_indirect = True; bk.use_pass_color = False
        bk.margin = 3; bk.margin_type = 'EXTEND'; bk.use_clear = True; bk.target = 'IMAGE_TEXTURES'
        only = arg('--only')                                                    # one layer again, the others' raw sheets stand
        for name, obs in lights:
            if only and name != only: continue
            for _, others in lights:
                for o in others: o.hide_render = True
            for o in obs: o.hide_render = False
            bpy.ops.object.bake(type='DIFFUSE')
            raw = np.empty(res * res * 4, np.float32); target.pixels.foreach_get(raw)
            np.save(os.path.join(RAW, name + '.npy'), raw.reshape(res, res, 4)[::-1, :, :3].copy())     # row 0 = top
            print('RAMP baked', name, float(raw.max()), flush=True)

    # split the raised stone off (it moves), then write the mesh
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='DESELECT')
    ob.active_material_index = ORDER.index('ramp_trap'); bpy.ops.object.material_slot_select(); bpy.ops.mesh.separate(type='SELECTED')
    bpy.ops.object.mode_set(mode='OBJECT')
    for o in bpy.context.selected_objects:
        if o is not ob: o.name = 'ramp_trap_stone'; o.data.name = 'ramp_trap_stone'
    bpy.ops.object.select_all(action='DESELECT')
    for o in sc.objects:
        if o.type == 'MESH': o.select_set(True)
    os.makedirs(ASSETS, exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(ASSETS, 'ramp.glb'), export_format='GLB', use_selection=True, export_texcoords=True, export_normals=True,
                              export_materials='EXPORT', export_image_format='NONE', export_yup=True, export_apply=True, export_cameras=False, export_lights=False,
                              export_animations=False)
    json.dump({'triangles': tris, 'res': res, 'samples': samples, 'layers': [n for n, _ in lights],
               'materials': {k: {'map': v[0], 'color': v[1], 'roughness': v[2], 'metalness': v[3]} for k, v in MATS.items()},
               'lightWatts': {'fire_0': 520, 'fire_1': 320, 'fire_2': 320, 'fire_3': 320, 'day_spot': 5200, 'day_door': 130}},
              open(os.path.join(RAW, 'build.json'), 'w'), indent=1)
    print('RAMP wrote ramp.glb')

main()
