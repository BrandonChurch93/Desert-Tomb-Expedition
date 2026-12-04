# Shared helpers for the Hall of Pillars + Side Treasury Blender build (headless Blender 4.5, bpy + numpy).
# World space is the site's: metres, +y up, -z into the site. Meshes are built in world numbers and turned
# to Blender's z-up on the way in; the glTF exporter turns them back.
import bpy, bmesh, os, json, math, hashlib
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
OUT = os.path.join(ROOT, 'public', 'assets', 'pillars_treasury')
WORK = os.path.join(ROOT, 'out', 'work', 'pillars_treasury')
LAYOUT = json.load(open(os.path.join(ROOT, 'world', 'layout.json')))
AREA = {a['id']: a for a in LAYOUT['areas']}

GOLD = np.array((0.83, 0.62, 0.22)); GOLD_D = np.array((0.50, 0.34, 0.10))
BLUE = np.array((0.09, 0.15, 0.40)); RED = np.array((0.56, 0.15, 0.10)); GREEN = np.array((0.10, 0.33, 0.25))
STONE = np.array((0.63, 0.51, 0.36)); SAND = np.array((0.78, 0.64, 0.44))
WOOD = np.array((0.30, 0.20, 0.12)); BRONZE = np.array((0.52, 0.34, 0.16)); VERD = np.array((0.22, 0.42, 0.34))


def solid(area, name):
    for s in AREA[area]['solids']:
        if s['name'] == name:
            return s
    raise KeyError(name)


def rot_y(deg, c=(0, 0, 0)):
    a = math.radians(deg); ca, sa = math.cos(a), math.sin(a)
    M = np.eye(4); M[0, 0] = ca; M[0, 2] = sa; M[2, 0] = -sa; M[2, 2] = ca
    T = np.eye(4); T[:3, 3] = c
    return T @ M


def rot_axis(axis, deg):
    a = math.radians(deg); ca, sa = math.cos(a), math.sin(a)
    M = np.eye(4); i, j = [(1, 2), (2, 0), (0, 1)][axis]
    M[i, i] = ca; M[i, j] = -sa; M[j, i] = sa; M[j, j] = ca
    return M


def trans(x, y, z):
    T = np.eye(4); T[:3, 3] = (x, y, z); return T


def R(rect, s, t):
    return (rect[0] + (rect[2] - rect[0]) * s, rect[1] + (rect[3] - rect[1]) * t)


class Builder:
    """Collects faces with hand-set winding (never recalc_face_normals: it turns open sheets inside out)."""

    def __init__(self):
        self.v = []; self.f = []; self.uv = []; self.dup = []

    def face(self, pts, uvs, out, M=None, dup=False):
        p = [np.array(q, float) for q in pts]
        n = np.zeros(3)
        for i in range(len(p)):
            a, b = p[i], p[(i + 1) % len(p)]
            n += np.cross(a, b)
        if np.linalg.norm(n) < 1e-12:
            return
        uvs = list(uvs)
        if np.dot(n, np.array(out, float)) < 0:
            p = p[::-1]; uvs = uvs[::-1]
        if M is not None:
            p = [(M @ np.append(q, 1.0))[:3] for q in p]
        i = len(self.v); self.v += p
        self.f.append(tuple(range(i, i + len(p)))); self.uv.append(uvs); self.dup.append(dup)

    def hexa(self, c8, rect, M=None, dup=False, skip=(), mu=None, mv=None, so=0.0, to=0.0):
        """c8: corners indexed by bits (x, y, z) low/high. Faces named 'x-','x+','y-','y+','z-','z+'."""
        c8 = [np.array(q, float) for q in c8]
        cen = sum(c8) / 8.0
        faces = {'x-': (0, 4, 6, 2), 'x+': (1, 5, 7, 3), 'y-': (0, 1, 5, 4), 'y+': (2, 3, 7, 6),
                 'z-': (0, 1, 3, 2), 'z+': (4, 5, 7, 6)}
        for name, idx in faces.items():
            if name in skip:
                continue
            p = [c8[i] for i in idx]
            lu = np.linalg.norm(p[1] - p[0]); lv = np.linalg.norm(p[3] - p[0])
            fu = min(1.0 - so, lu / mu) if mu else 1.0 - so
            fv = min(1.0 - to, lv / mv) if mv else 1.0 - to
            uv = [R(rect, so, to), R(rect, so + fu, to), R(rect, so + fu, to + fv), R(rect, so, to + fv)]
            self.face(p, uv, sum(p) / 4.0 - cen, M, dup)

    def box(self, c, size, rect, **kw):
        c = np.array(c, float); h = np.array(size, float) / 2
        c8 = [c + h * np.array(((1 if i & 1 else -1), (1 if i & 2 else -1), (1 if i & 4 else -1))) for i in range(8)]
        self.hexa(c8, rect, **kw)

    def lathe(self, prof, rect, M=None, segs=28, dup=False):
        """prof: (r, y[, t]) walked with the outside on the right hand (up the outer wall, down the inner)."""
        prof = [tuple(p) for p in prof]
        if len(prof[0]) == 2:
            d = [0.0]
            for i in range(1, len(prof)):
                d.append(d[-1] + math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]))
            prof = [(p[0], p[1], d[i] / d[-1]) for i, p in enumerate(prof)]
        for i in range(len(prof) - 1):
            r0, y0, t0 = prof[i]; r1, y1, t1 = prof[i + 1]
            dr, dy = r1 - r0, y1 - y0
            if abs(dr) + abs(dy) < 1e-9:
                continue
            for j in range(segs):
                a0 = 2 * math.pi * j / segs; a1 = 2 * math.pi * (j + 1) / segs; am = (a0 + a1) / 2
                pts = [(r0 * math.cos(a0), y0, r0 * math.sin(a0)), (r0 * math.cos(a1), y0, r0 * math.sin(a1)),
                       (r1 * math.cos(a1), y1, r1 * math.sin(a1)), (r1 * math.cos(a0), y1, r1 * math.sin(a0))]
                uvs = [R(rect, j / segs, t0), R(rect, (j + 1) / segs, t0), R(rect, (j + 1) / segs, t1), R(rect, j / segs, t1)]
                if r0 < 1e-9:
                    pts = pts[1:]; uvs = uvs[1:]
                elif r1 < 1e-9:
                    pts = pts[:3]; uvs = uvs[:3]
                self.face(pts, uvs, (dy * math.cos(am), -dr, dy * math.sin(am)), M, dup)

    def objects(self, name):
        """Returns (main object, object of faces that share texture room, or None)."""
        res = []
        for want in (False, True):
            idx = [i for i, d in enumerate(self.dup) if d == want]
            if not idx:
                res.append(None); continue
            me = bpy.data.meshes.new(name + ('_dup' if want else ''))
            bm = bmesh.new(); uvl = bm.loops.layers.uv.new('UVMap')
            for i in idx:
                vs = [bm.verts.new((self.v[k][0], -self.v[k][2], self.v[k][1])) for k in self.f[i]]
                try:
                    fc = bm.faces.new(vs)
                except ValueError:
                    continue
                fc.smooth = True
                for lp, uv in zip(fc.loops, self.uv[i]):
                    lp[uvl].uv = uv
            bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
            bmesh.ops.triangulate(bm, faces=bm.faces)
            bm.to_mesh(me); bm.free()
            me.set_sharp_from_angle(angle=math.radians(38))
            ob = bpy.data.objects.new(me.name, me); bpy.context.scene.collection.objects.link(ob)
            res.append(ob)
        return res


# ---------------------------------------------------------------- painting (numpy, rows run bottom to top)

def vnoise(h, w, cy, cx, rng, tile=False):
    g = rng.random((cy + 2, cx + 2))
    if tile:
        g[:, cx] = g[:, 0]; g[:, cx + 1] = g[:, 1]
    ys = np.arange(h) * (cy / h); xs = np.arange(w) * (cx / w)
    y0 = ys.astype(int); x0 = xs.astype(int); fy = ys - y0; fx = xs - x0
    fy = fy * fy * (3 - 2 * fy); fx = fx * fx * (3 - 2 * fx)
    a = g[y0][:, x0]; b = g[y0][:, x0 + 1]; c = g[y0 + 1][:, x0]; d = g[y0 + 1][:, x0 + 1]
    return (a * (1 - fx) + b * fx) * (1 - fy)[:, None] + (c * (1 - fx) + d * fx) * fy[:, None]


def fbm(h, w, cy, cx, seed, octs=5, tile=False):
    rng = np.random.default_rng(seed); out = np.zeros((h, w)); amp = 1.0; tot = 0.0
    for o in range(octs):
        out += amp * vnoise(h, w, max(1, int(cy * 2 ** o)), max(1, int(cx * 2 ** o)), rng, tile); tot += amp; amp *= 0.5
    return out / tot


def sstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def mix(a, b, m):
    return a * (1 - m[..., None]) + np.asarray(b) * m[..., None]


def star_mask(dx, dy, Ro, Ri=None):
    Ri = Ro * 0.42 if Ri is None else Ri
    th = np.arctan2(dx, dy); s = 2 * math.pi / 5
    ph = np.abs(((th + s / 2) % s) - s / 2)
    bx, by = Ri * math.cos(s / 2), Ri * math.sin(s / 2)
    edge = (Ro * by) / (np.cos(ph) * by - np.sin(ph) * (bx - Ro))
    return np.hypot(dx, dy) < edge


def cracks(alb, hgt, seed, n, length, depth=0.006):
    rng = np.random.default_rng(seed); h, w = hgt.shape
    for _ in range(n):
        x, y = rng.uniform(2, w - 3), rng.uniform(2, h - 3); a = rng.uniform(0, 2 * math.pi)
        for _s in range(int(length * rng.uniform(0.4, 1.0))):
            a += rng.normal(0, 0.13); x += math.cos(a); y += math.sin(a)
            xi, yi = int(x), int(y)
            if xi < 1 or yi < 1 or xi > w - 2 or yi > h - 2:
                break
            hgt[yi, xi] -= depth; hgt[yi, xi + 1] -= depth * 0.5; hgt[yi + 1, xi] -= depth * 0.5
            alb[yi, xi] *= 0.45; alb[yi, xi + 1] *= 0.7; alb[yi + 1, xi] *= 0.7


class Atlas:
    def __init__(self, size, base=STONE):
        self.S = size
        self.alb = np.zeros((size, size, 3)); self.alb[:] = base
        self.hgt = np.zeros((size, size)); self.rgh = np.full((size, size), 0.85); self.met = np.zeros((size, size))
        self.ppx = np.full((size, size), 200.0); self.ppy = np.full((size, size), 200.0)
        self.rects = {}

    def region(self, name, x, y, w, h, mx, my):
        """Pixel room (x, y, w, h); mx, my = metres it stands for. Returns the four array views."""
        S = self.S; pad = 3.0
        self.rects[name] = ((x + pad) / S, (y + pad) / S, (x + w - pad) / S, (y + h - pad) / S)
        sl = (slice(y, y + h), slice(x, x + w))
        self.ppx[sl] = w / mx; self.ppy[sl] = h / my
        return self.alb[sl], self.hgt[sl], self.rgh[sl], self.met[sl]

    def normal(self, strength=1.0):
        gx = np.zeros_like(self.hgt); gy = np.zeros_like(self.hgt)
        gx[:, 1:-1] = (self.hgt[:, 2:] - self.hgt[:, :-2]) * 0.5; gy[1:-1, :] = (self.hgt[2:, :] - self.hgt[:-2, :]) * 0.5
        nx = -gx * self.ppx * strength; ny = -gy * self.ppy * strength; nz = np.ones_like(nx)
        l = np.sqrt(nx * nx + ny * ny + nz * nz)
        return np.stack([nx / l * 0.5 + 0.5, ny / l * 0.5 + 0.5, nz / l * 0.5 + 0.5], -1)


def save_png(arr, path, srgb):
    h, w = arr.shape[:2]
    img = bpy.data.images.new(os.path.basename(path), w, h, alpha=False)
    img.colorspace_settings.name = 'sRGB' if srgb else 'Non-Color'
    buf = np.ones((h, w, 4), np.float32); buf[..., :3] = np.clip(arr, 0, 1)
    img.pixels.foreach_set(buf.ravel())
    img.filepath_raw = path; img.file_format = 'PNG'; img.save()
    bpy.data.images.remove(img)


def bake_ao(ob, size, samples=24, distance=1.2):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = samples
    if sc.world is None:
        sc.world = bpy.data.worlds.new('w')
    sc.world.light_settings.distance = distance
    img = bpy.data.images.new('ao_bake', size, size, alpha=False); img.colorspace_settings.name = 'Non-Color'
    mat = bpy.data.materials.new('bake'); mat.use_nodes = True
    node = mat.node_tree.nodes.new('ShaderNodeTexImage'); node.image = img
    mat.node_tree.nodes.active = node
    ob.data.materials.clear(); ob.data.materials.append(mat)
    for o in bpy.context.scene.objects:
        o.select_set(False)
    ob.select_set(True); bpy.context.view_layer.objects.active = ob
    bpy.ops.object.bake(type='AO', margin=6, use_clear=True)
    buf = np.empty(size * size * 4, np.float32); img.pixels.foreach_get(buf)
    ao = buf.reshape(size, size, 4)[..., 0].astype(float)
    ob.data.materials.clear()
    return ao


def sha(path):
    return hashlib.sha256(open(path, 'rb').read()).hexdigest()


def export(name, main, dup, atlas, ao, emissive_note, replaces, extra):
    os.makedirs(OUT, exist_ok=True); os.makedirs(WORK, exist_ok=True)
    for o in bpy.context.scene.objects:
        o.select_set(False)
    if dup is not None:
        dup.select_set(True)
    main.select_set(True); bpy.context.view_layer.objects.active = main
    if dup is not None:
        bpy.ops.object.join()
    main.name = name; main.data.name = name
    glb = os.path.join(OUT, name + '.glb')
    bpy.ops.export_scene.gltf(filepath=glb, export_format='GLB', use_selection=True, export_materials='NONE',
                              export_yup=True, export_apply=True, export_normals=True, export_texcoords=True,
                              export_tangents=False)
    files = {}
    for kind, arr, srgb in (('albedo', atlas.alb, True), ('normal', atlas.normal(), False),
                            ('orm', np.stack([ao, atlas.rgh, atlas.met], -1), False)):
        p = os.path.join(OUT, f'{name}_{kind}.png'); save_png(arr, p, srgb)
        files[kind] = {'file': os.path.basename(p), 'px': atlas.S, 'bytes': os.path.getsize(p),
                       'mb': round(os.path.getsize(p) / 1e6, 3), 'sha256': sha(p)}
    tris = len(main.data.polygons)
    rec = {'id': name, 'glb': {'file': name + '.glb', 'bytes': os.path.getsize(glb), 'mb': round(os.path.getsize(glb) / 1e6, 3),
                               'sha256': sha(glb)},
           'triangles': tris, 'drawCalls': 1, 'textures': files,
           'textureMb': round(sum(f['bytes'] for f in files.values()) / 1e6, 3),
           'emissive': False, 'emissiveNote': emissive_note, 'replaces': replaces,
           'maps': 'albedo, normal (from the carved height) and roughness/metal are painted by code into the atlas; '
                   'occlusion (ORM red) is a Cycles AO bake on the asset\'s own mesh', **extra}
    json.dump(rec, open(os.path.join(WORK, name + '.record.json'), 'w'), indent=1)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(WORK, name + '.blend'))
    print('EXPORTED', name, tris, 'tris', rec['glb']['mb'], 'MB glb', rec['textureMb'], 'MB maps')
    return rec
