"""Builds the architecture of the Gallery of Kings (Area 7) in headless Blender 4.5.17.

  B=.tools/blender-4.5.17-linux-x64/blender
  $B -b --python pipeline/blender/gallery/architecture/build_hall.py -- --table --export
  $B -b --python pipeline/blender/gallery/architecture/build_hall.py -- --clay out/work/arch/clay_gallery.look.png

Every part is one mesh with two UV sets (`UVMap` for its maps, `LightmapUV`, a unit chart that
the placement puts into its own rectangle of the hall's sheet of baked light). A part that
repeats is one mesh, placed by world/layout.json (placement.json lists every placing).
Nothing here is the figures', the scorpion's, the flames' or the dust's.
"""
import bpy, bmesh, sys, os, json, math, hashlib
sys.dont_write_bytecode = True
from mathutils import Vector, Matrix

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import dims as D

REPO = D.REPO
OUT_ASSETS = os.path.join(REPO, 'public', 'assets', 'gallery', 'architecture')
ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []


def arg(name, default=None):
    if name in ARGS:
        i = ARGS.index(name)
        return ARGS[i + 1] if i + 1 < len(ARGS) and not ARGS[i + 1].startswith('--') else True
    return default


class Part:
    """A mesh in the world's axes (x across, y up, z along), about its own origin."""

    def __init__(self, name, lm_size, maps=(1024, 1024), wrap=False):
        self.name = name; self.v = []; self.f = []; self.uv = []; self.uv2 = []; self.smooth = []
        self.lm_size = lm_size; self.maps = maps; self.wrap = wrap

    def vert(self, p):
        self.v.append(Vector(p)); return len(self.v) - 1

    def face(self, pts, uvs, uv2s=None, want=None, smooth=False):
        idx = [self.vert(p) if not isinstance(p, int) else p for p in pts]
        uvs = list(uvs); uv2s = list(uv2s) if uv2s is not None else list(uvs)
        if want is not None:
            a, b, c = self.v[idx[0]], self.v[idx[1]], self.v[idx[2]]
            n = (b - a).cross(c - a)
            if n.length < 1e-12 and len(idx) > 3:
                n = (self.v[idx[2]] - a).cross(self.v[idx[3]] - a)
            if n.dot(Vector(want)) < 0:
                idx.reverse(); uvs.reverse(); uv2s.reverse()
        self.f.append(idx); self.uv.append(uvs); self.uv2.append(uv2s); self.smooth.append(smooth)

    def box(self, lo, hi, uvfn, skip=()):
        """Axis box; uvfn(point, normal) -> (uv, uv2). skip: names of faces left out (+x,-x,+y,-y,+z,-z)."""
        x0, y0, z0 = lo; x1, y1, z1 = hi
        F = {'+x': ([(x1, y0, z0), (x1, y1, z0), (x1, y1, z1), (x1, y0, z1)], (1, 0, 0)),
             '-x': ([(x0, y0, z0), (x0, y1, z0), (x0, y1, z1), (x0, y0, z1)], (-1, 0, 0)),
             '+y': ([(x0, y1, z0), (x1, y1, z0), (x1, y1, z1), (x0, y1, z1)], (0, 1, 0)),
             '-y': ([(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)], (0, -1, 0)),
             '+z': ([(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)], (0, 0, 1)),
             '-z': ([(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0)], (0, 0, -1))}
        for k, (pts, n) in F.items():
            if k in skip:
                continue
            pairs = [uvfn(Vector(p), Vector(n)) for p in pts]
            self.face(pts, [a for a, b in pairs], [b for a, b in pairs], want=n)

    def lathe(self, profile, segs, uvfn, shear=0.0, shear_y0=0.0, centre=(0, 0, 0)):
        """profile: (r, y, sharp). uvfn(u_round, s_frac) -> (uv, uv2). The seam is at -x."""
        s = D.profile_lengths(profile); tot = s[-1] or 1.0
        rings = []
        for (r, y, _) in profile:
            ring = []
            for i in range(segs):
                a = 2 * math.pi * i / segs
                ring.append(self.vert((centre[0] - r * math.cos(a) + (y - shear_y0) * shear, centre[1] + y, centre[2] + r * math.sin(a))))
            rings.append(ring)
        for j in range(len(profile) - 1):
            (r0, y0, _), (r1, y1, _) = profile[j], profile[j + 1]
            if r0 < 1e-6 and r1 < 1e-6:
                continue
            nr = (y1 - y0); ny = -(r1 - r0)       # outward normal of the profile edge in (r, y)
            for i in range(segs):
                i2 = (i + 1) % segs
                am = 2 * math.pi * (i + 0.5) / segs
                want = (-nr * math.cos(am), ny, nr * math.sin(am))
                u0, u1 = i / segs, (i + 1) / segs
                q = [uvfn(u0, s[j] / tot), uvfn(u1, s[j] / tot), uvfn(u1, s[j + 1] / tot), uvfn(u0, s[j + 1] / tot)]
                self.face([rings[j][i], rings[j][i2], rings[j + 1][i2], rings[j + 1][i]], [a for a, b in q], [b for a, b in q], want=want, smooth=True)

    def area(self):
        t = 0.0
        for f in self.f:
            for k in range(1, len(f) - 1):
                t += (self.v[f[k]] - self.v[f[0]]).cross(self.v[f[k + 1]] - self.v[f[0]]).length / 2
        return t

    def tris(self):
        return sum(len(f) - 2 for f in self.f)

    def bounds(self):
        lo = [min(v[i] for v in self.v) for i in range(3)]; hi = [max(v[i] for v in self.v) for i in range(3)]
        return lo, hi

    def to_mesh(self):
        me = bpy.data.meshes.new(self.name)
        me.from_pydata([(v.x, -v.z, v.y) for v in self.v], [], self.f)
        me.update()
        for layer_name, data in (('UVMap', self.uv), ('LightmapUV', self.uv2)):
            layer = me.uv_layers.new(name=layer_name)
            k = 0
            for fi, poly in enumerate(me.polygons):
                for li in range(poly.loop_total):
                    layer.data[poly.loop_start + li].uv = data[fi][li]
        for fi, poly in enumerate(me.polygons):
            poly.use_smooth = self.smooth[fi]
        bm = bmesh.new(); bm.from_mesh(me)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
        bm.to_mesh(me); bm.free()
        me.set_sharp_from_angle(angle=math.radians(40))
        me.update()
        return me


def inset(uv, m=0.004):
    return (m + uv[0] * (1 - 2 * m), m + uv[1] * (1 - 2 * m))


# ------------------------------------------------------------------------------- the parts
def part_pillar():
    prof = D.pillar_profile()[1:]            # the underside is never seen
    s_tot = D.profile_lengths(prof)[-1]
    p = Part('pillar', (2 * math.pi * 0.5, s_tot), maps=(1024, 2048))
    p.lathe(prof, 40, lambda u, s: ((u, s), inset((u, s))))
    return p


PLINTH_S = 2.9   # side of the plinth's square chart in metres: top, then the four sides


def plinth_uv(pt, n, size=None):
    sx, sy, sz = size or D.PLINTH_SIZE
    ax = max(range(3), key=lambda i: abs(n[i]))
    if ax == 1:
        uv = (0.02 + pt.x + sx / 2, 0.02 + pt.z + sz / 2)
    elif ax == 2:
        uv = (0.02 + pt.x + sx / 2, (1.26 if n.z > 0 else 2.0) + pt.y + sy / 2)
    else:
        uv = (1.66 + pt.z + sz / 2, (1.26 if n.x > 0 else 2.0) + pt.y + sy / 2)
    uv = (uv[0] / PLINTH_S, uv[1] / PLINTH_S)
    return uv, uv


def part_plinth():
    sx, sy, sz = D.PLINTH_SIZE
    p = Part('plinth', (PLINTH_S, PLINTH_S))
    c = 0.022                                  # a worn arris, not a knife edge
    x, y, z = sx / 2, sy / 2, sz / 2
    def q(pts, n):
        pairs = [plinth_uv(Vector(a), Vector(n)) for a in pts]
        p.face(pts, [a for a, b in pairs], [b for a, b in pairs], want=n)
    q([(-x + c, y, -z + c), (x - c, y, -z + c), (x - c, y, z - c), (-x + c, y, z - c)], (0, 1, 0))
    for sgn in (1, -1):
        q([(sgn * x, -y, -z + c), (sgn * x, y - c, -z + c), (sgn * x, y - c, z - c), (sgn * x, -y, z - c)], (sgn, 0, 0))
        q([(-x + c, -y, sgn * z), (x - c, -y, sgn * z), (x - c, y - c, sgn * z), (-x + c, y - c, sgn * z)], (0, 0, sgn))
        # chamfers along the top
        q([(sgn * x, y - c, -z + c), (sgn * (x - c), y, -z + c), (sgn * (x - c), y, z - c), (sgn * x, y - c, z - c)], (sgn, 0.01, 0))
        q([(-x + c, y - c, sgn * z), (x - c, y - c, sgn * z), (x - c, y, sgn * (z - c)), (-x + c, y, sgn * (z - c))], (0, 0.01, sgn))
        for sg2 in (1, -1):                    # upright chamfers and corner
            q([(sgn * x, -y, sg2 * (z - c)), (sgn * (x - c), -y, sg2 * z), (sgn * (x - c), y - c, sg2 * z), (sgn * x, y - c, sg2 * (z - c))], (sgn, 0, sg2 * 0.99))
            q([(sgn * x, y - c, sg2 * (z - c)), (sgn * (x - c), y - c, sg2 * z), (sgn * (x - c), y, sg2 * (z - c))], (sgn, 0.02, sg2 * 0.99))
    return p


def part_wall():
    L = D.HALL_L; h = D.WALL_H
    p = Part('wall_side', (L, h), maps=(1024, 2048), wrap=True)
    pts = [(0, 0, L / 2), (0, 0, -L / 2), (0, h, -L / 2), (0, h, L / 2)]
    uv = [((L / 2 - z) / D.WALL_TILE_L, y / h) for (_, y, z) in pts]
    uv2 = [inset(((L / 2 - z) / L, y / h), 0.002) for (_, y, z) in pts]
    p.face(pts, uv, uv2, want=(1, 0, 0))
    return p


def part_floor():
    L = D.HALL_L; W = D.HALL_W
    p = Part('floor', (L, W), maps=(2048, 1024), wrap=True)
    pts = [(-W / 2, 0, L / 2), (W / 2, 0, L / 2), (W / 2, 0, -L / 2), (-W / 2, 0, -L / 2)]
    uv = [((x + W / 2) / W, (L / 2 - z) / D.FLOOR_TILE_L) for (x, _, z) in pts]
    uv2 = [inset(((L / 2 - z) / L, (x + W / 2) / W), 0.002) for (x, _, z) in pts]
    p.face(pts, uv, uv2, want=(0, 1, 0))
    return p


def part_ceiling():
    L = D.HALL_L; W = D.CEIL['size'][0]
    p = Part('ceiling', (L, W), maps=(1024, 1024), wrap=True)
    pts = [(-W / 2, 0, L / 2), (W / 2, 0, L / 2), (W / 2, 0, -L / 2), (-W / 2, 0, -L / 2)]
    uv = [((x + W / 2) / D.CEIL_TILE, (L / 2 - z) / D.CEIL_TILE) for (x, _, z) in pts]
    uv2 = [inset(((L / 2 - z) / L, (x + W / 2) / W), 0.002) for (x, _, z) in pts]
    p.face(pts, uv, uv2, want=(0, -1, 0))
    return p


def part_crack():
    """The one long crack, as a thin dark strip just under the ceiling (its path: S08, LOOK)."""
    p = Part('ceiling_crack', (11.5, 0.4), maps=(64, 64))
    pts = D.CRACK; zc = D.ZC
    for (x0, z0, w0), (x1, z1, w1) in zip(pts[:-1], pts[1:]):
        dx, dz = x1 - x0, z1 - z0; ln = math.hypot(dx, dz); nx, nz = -dz / ln, dx / ln
        quad = [(x0 - nx * w0 / 2, -0.004, z0 - zc - nz * w0 / 2), (x0 + nx * w0 / 2, -0.004, z0 - zc + nz * w0 / 2),
                (x1 + nx * w1 / 2, -0.004, z1 - zc + nz * w1 / 2), (x1 - nx * w1 / 2, -0.004, z1 - zc - nz * w1 / 2)]
        u0 = (pts[0][1] - z0) / 11.5; u1 = (pts[0][1] - z1) / 11.5
        uv = [(u0, 0.0), (u0, 1.0), (u1, 1.0), (u1, 0.0)]
        p.face(quad, uv, [inset(a, 0.02) for a in uv], want=(0, -1, 0))
    return p


def part_beam():
    L = D.HALL_L; bw = D.BEAMS[0]['size'][0]; ih = D.CEIL_Y - D.BEAM_UNDER_Y      # inner face shows 1.0 m
    p = Part('beam', (L, bw + ih + 0.1), maps=(1024, 1024), wrap=True)
    V0, V1 = 0.60, 0.62
    def under(x, z):
        return ((L / 2 - z) / D.BEAM_TILE_L, (x + bw / 2) / bw * V0), inset(((L / 2 - z) / L, (x + bw / 2) / bw * 0.68), 0.002)
    def inner(y, z):
        return ((L / 2 - z) / D.BEAM_TILE_L, V1 + y / ih * (1 - V1)), inset(((L / 2 - z) / L, 0.70 + y / ih * 0.30), 0.002)
    pts = [(-bw / 2, 0, L / 2), (bw / 2, 0, L / 2), (bw / 2, 0, -L / 2), (-bw / 2, 0, -L / 2)]
    pr = [under(x, z) for (x, _, z) in pts]
    p.face(pts, [a for a, b in pr], [b for a, b in pr], want=(0, -1, 0))
    pts = [(bw / 2, 0, L / 2), (bw / 2, 0, -L / 2), (bw / 2, ih, -L / 2), (bw / 2, ih, L / 2)]
    pr = [inner(y, z) for (_, y, z) in pts]
    p.face(pts, [a for a, b in pr], [b for a, b in pr], want=(1, 0, 0))
    # the row of small uprights on the inner face
    n = int(L / D.UPRIGHT_PITCH); z0 = L / 2 - (L - n * D.UPRIGHT_PITCH) / 2 - D.UPRIGHT_PITCH / 2
    dpt = 0.035
    for i in range(n):
        zc = z0 - i * D.UPRIGHT_PITCH
        p.box((bw / 2, D.UPRIGHT_Y0, zc - D.UPRIGHT_W / 2), (bw / 2 + dpt, D.UPRIGHT_Y1, zc + D.UPRIGHT_W / 2),
              lambda pt, nn: inner(pt.y + (0.004 if nn.y > 0 else -0.004 if nn.y < 0 else 0), pt.z), skip=('-x',))
    return p


def part_end_wall():
    W = D.HALL_W; h = D.WALL_H; H = D.HALL_H; dw = D.DOOR_END['width']; dh = D.DOOR_END['height']; t = 0.5
    p = Part('end_wall', (W, H), maps=(1024, 768))
    def uv(x, y, z=0.0):
        a = ((x + W / 2) / W, y / H)
        return a, inset(a, 0.003)
    def q(pts, want):
        pr = [uv(*a) for a in pts]
        p.face(pts, [a for a, b in pr], [b for a, b in pr], want=want)
    q([(-W / 2, 0, 0), (-dw / 2, 0, 0), (-dw / 2, h, 0), (-W / 2, h, 0)], (0, 0, 1))
    q([(dw / 2, 0, 0), (W / 2, 0, 0), (W / 2, h, 0), (dw / 2, h, 0)], (0, 0, 1))
    q([(-dw / 2, dh, 0), (dw / 2, dh, 0), (dw / 2, h, 0), (-dw / 2, h, 0)], (0, 0, 1))
    bx = D.BEAM_INNER_X
    q([(-bx, h, 0), (bx, h, 0), (bx, H, 0), (-bx, H, 0)], (0, 0, 1))
    # the doorway's reveals, 0.5 m deep (the layout's wall thickness)
    def rv(pts, want, u0, u1):
        us = [(u0 + (u1 - u0) * (-a[2] / t), a[1] / H) for a in pts]
        p.face(pts, us, [inset(a, 0.003) for a in us], want=want)
    rv([(-dw / 2, 0, 0), (-dw / 2, 0, -t), (-dw / 2, dh, -t), (-dw / 2, dh, 0)], (1, 0, 0), 0.375, 0.39)
    rv([(dw / 2, 0, 0), (dw / 2, 0, -t), (dw / 2, dh, -t), (dw / 2, dh, 0)], (-1, 0, 0), 0.625, 0.61)
    us = [((a[0] + W / 2) / W, (dh - 0.3 * (-a[2] / t)) / H) for a in [(-dw / 2, dh, 0), (dw / 2, dh, 0), (dw / 2, dh, -t), (-dw / 2, dh, -t)]]
    p.face([(-dw / 2, dh, 0), (dw / 2, dh, 0), (dw / 2, dh, -t), (-dw / 2, dh, -t)], us, [inset(a, 0.003) for a in us], want=(0, -1, 0))
    return p


def part_torch():
    """Bronze cone with a bowl top on an iron arm. Origin: the layout's torch centre; the pillar lies toward -x."""
    p = Part('torch', (1.2, 1.2), maps=(512, 512))
    prof = [(0.0, -0.45, 1), (0.012, -0.44, 0), (0.075, 0.22, 1), (0.082, 0.235, 1), (0.082, 0.26, 1), (0.10, 0.30, 0), (0.15, 0.37, 0),
            (0.168, 0.43, 0), (0.165, 0.45, 1), (0.150, 0.45, 1), (0.135, 0.41, 0), (0.06, 0.345, 0), (0.0, 0.335, 1)]
    lean = 0.10
    p.lathe(prof, 20, lambda u, s: ((0.02 + u * 0.56, 0.02 + s * 0.96), (0.02 + u * 0.56, 0.02 + s * 0.96)), shear=lean, shear_y0=0.45)
    def iron(pt, n):
        ax = max(range(3), key=lambda i: abs(n[i])); a, b = [(pt.z, pt.y), (pt.x, pt.z), (pt.x, pt.y)][ax]
        uv = (0.62 + (a + 0.2) * 0.9 % 0.36, 0.05 + ((b + 0.5) * 0.9) % 0.9)
        return uv, uv
    ya = 0.05; xa = (ya - 0.45) * lean
    p.box((-0.16, ya - 0.016, -0.016), (xa - 0.04, ya + 0.016, 0.016), iron)                 # the arm, from inside the pillar
    p.box((-0.115, ya - 0.11, -0.05), (-0.098, ya + 0.11, 0.05), iron)                        # the plate on the pillar
    rc = 0.012 + (0.075 - 0.012) * (ya + 0.44) / 0.66 + 0.004
    ring = [(rc, ya - 0.022, 1), (rc + 0.014, ya - 0.022, 1), (rc + 0.014, ya + 0.022, 1), (rc, ya + 0.022, 1)]
    p.lathe(ring, 20, lambda u, s: ((0.62 + u * 0.36, 0.96 + s * 0.03), (0.62 + u * 0.36, 0.96 + s * 0.03)), centre=(xa, 0, 0))
    return p


def part_holder():
    """Iron wall holder for the walker's own torch: a plate on the wall, an arm, a ring and a cup under it.
    Origin: on the wall's face; the wall lies toward -x."""
    p = Part('torch_holder', (0.7, 0.7), maps=(256, 256))
    def iron(pt, n):
        ax = max(range(3), key=lambda i: abs(n[i])); a, b = [(pt.z, pt.y), (pt.x, pt.z), (pt.x, pt.y)][ax]
        uv = (0.03 + ((a + 0.3) * 1.5) % 0.94, 0.03 + ((b + 0.3) * 1.5) % 0.94)
        return uv, uv
    p.box((0.0, -0.16, -0.045), (0.012, 0.16, 0.045), iron, skip=('-x',))
    p.box((0.012, 0.07, -0.012), (0.10, 0.094, 0.012), iron)
    p.box((0.012, -0.11, -0.012), (0.10, -0.086, 0.012), iron)
    for y, r0, r1 in ((0.082, 0.034, 0.046), (-0.098, 0.022, 0.034)):
        ring = [(r0, y - 0.014, 1), (r1, y - 0.014, 1), (r1, y + 0.014, 1), (r0, y + 0.014, 1), (r0, y - 0.014, 1)]
        p.lathe(ring, 16, lambda u, s: ((0.03 + u * 0.94, 0.03 + s * 0.94), (0.03 + u * 0.94, 0.03 + s * 0.94)), centre=(0.14, 0, 0))
    return p


PART_FUNCS = {'pillar': part_pillar, 'plinth': part_plinth, 'wall_side': part_wall, 'floor': part_floor, 'ceiling': part_ceiling,
              'ceiling_crack': part_crack, 'beam': part_beam, 'end_wall': part_end_wall, 'torch': part_torch, 'torch_holder': part_holder}
try:
    import extras as X                           # step 5: the broken plinth, rubble, sand, cobwebs
    PART_FUNCS.update(X.part_funcs(Part, inset, plinth_uv))
except ImportError:
    X = None


def placements():
    """Every placing: (id, part, position in the world, turn about y in degrees, layout name)."""
    P = []
    for name, x, z in D.PILLARS:
        P.append((name, 'pillar', (x, D.PILLAR_BASE_Y, z), 0 if x < 0 else 180))
    for name, x, y, z in D.PLINTHS:
        if X is not None and name == D.BROKEN_PLINTH:
            P.append((name, 'plinth_broken', (x, y, z), 0)); continue
        P.append((name, 'plinth', (x, y, z), 0 if x < 0 else 180))
    for name, x, y, z in D.TORCHES:
        P.append((name, 'torch', (x, y, z), 0 if x < 0 else 180))
    P.append(('Gallery left wall', 'wall_side', (D.X0, D.FLOOR_Y, D.ZC), 0))
    P.append(('Gallery right wall', 'wall_side', (D.X1, D.FLOOR_Y, D.ZC), 180))
    P.append(('Gallery floor', 'floor', (0, D.FLOOR_Y, D.ZC), 0))
    P.append(('Star ceiling between the beams', 'ceiling', (0, D.CEIL_Y, D.ZC), 0))
    P.append(('The long crack in the star ceiling', 'ceiling_crack', (0, D.CEIL_Y, D.ZC), 0))
    P.append(('Beam along the left side', 'beam', (D.BEAMS[0]['centre'][0], D.BEAM_UNDER_Y, D.ZC), 0))
    P.append(('Beam along the right side', 'beam', (D.BEAMS[1]['centre'][0], D.BEAM_UNDER_Y, D.ZC), 180))
    P.append(('Gallery end wall round the doorway to the burial chamber', 'end_wall', (0, D.FLOOR_Y, D.Z1), 0))
    P.append((D.HOLDER['name'], 'torch_holder', tuple(D.HOLDER['p']), 0))
    if X is not None:
        P += X.placements(D)
    return P


def pack_rects(items, pad=0.004):
    """Shelf-pack rectangles (metres) into the unit square at one scale; returns scale and rects."""
    k = 0.03
    order = sorted(range(len(items)), key=lambda i: (-items[i][1], -items[i][0]))
    while k > 0.002:
        x = y = 0.0; row_h = 0.0; rects = {}; ok = True
        for i in order:
            w, h = items[i][0] * k + pad, items[i][1] * k + pad
            if w > 1.0:
                ok = False; break
            if x + w > 1.0:
                x = 0.0; y += row_h; row_h = 0.0
            if y + h > 1.0:
                ok = False; break
            rects[i] = (x + pad / 2, y + pad / 2, w - pad, h - pad); x += w; row_h = max(row_h, h)
        if ok:
            return k, [rects[i] for i in range(len(items))]
        k *= 0.985
    raise RuntimeError('lightmap rects do not fit')


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def build(collection=None):
    """Makes every part's mesh and an object for every placing. Returns (parts, placings, objects)."""
    parts = {k: f() for k, f in PART_FUNCS.items()}
    meshes = {k: p.to_mesh() for k, p in parts.items()}
    P = placements()
    own = [i for i, (_, part, _, _) in enumerate(P) if parts[part].lm_size is not None]
    k, packed = pack_rects([parts[P[i][1]].lm_size for i in own])
    rects = {i: r for i, r in zip(own, packed)}
    for i, (_, part, pos, _) in enumerate(P):          # a part with no chart of its own reads the light of its neighbour
        if i not in rects:
            src_part = parts[part].light_from
            j = next(j for j in own if P[j][1] == src_part and abs(P[j][2][0] - pos[0]) < 1e-6 and abs(P[j][2][2] - pos[2]) < 1e-6)
            rects[i] = rects[j]
    rects = [rects[i] for i in range(len(P))]
    objs = []; rows = []
    for (name, part, pos, turn), rect in zip(P, rects):
        ob = bpy.data.objects.new(name, meshes[part])
        ob.location = (pos[0], -pos[2], pos[1]); ob.rotation_euler = (0, 0, math.radians(turn))
        (collection or bpy.context.scene.collection).objects.link(ob)
        objs.append(ob)
        rows.append({'id': name, 'part': part, 'position': [round(c, 4) for c in pos], 'turnYDeg': turn,
                     'lightmapRect': [round(c, 6) for c in rect]})
        if parts[part].lm_size is None:
            rows[-1]['lightFrom'] = parts[part].light_from
        if name == 'Gallery right wall':
            # the wall's painting repeats with the pillars (3.5 m); the right wall is the left one turned about y,
            # and the hall is not the same from both ends: slide its painting so that its soot lies at its own pillars
            zp = D.PILLARS[0][2] - D.ZC
            ul = (D.HALL_L / 2 - zp) / D.WALL_TILE_L; ur = (D.HALL_L / 2 + zp) / D.WALL_TILE_L
            rows[-1]['uvOffset'] = [round((ul - ur) % 1.0, 6), 0.0]
    return parts, rows, objs, k


def world_bounds(ob):
    pts = [ob.matrix_world @ v.co for v in ob.data.vertices]
    lo = [min(p[i] for p in pts) for i in range(3)]; hi = [max(p[i] for p in pts) for i in range(3)]
    # back to the world's axes: (x, y, z)_world = (x, z, -y)_blender
    return [lo[0], lo[2], -hi[1]], [hi[0], hi[2], -lo[1]]


def table(parts, rows, objs):
    bpy.context.view_layer.update()
    md = ['# The parts as large shapes: layout and pictures against built', '',
          'Made by `build_hall.py -- --table`. "Built" is measured from the meshes by code (bounds of the placed objects, in the world\'s axes).',
          'Every row is in work; none is called more than that.', '',
          '| part | count layout / placed | layout or picture | built (measured from the mesh) | differs |', '|---|---|---|---|---|']
    by = {}
    for r, ob in zip(rows, objs):
        by.setdefault(r['part'], []).append((r, ob))
    def f(v):
        return '[' + ', '.join(f'{c:.3f}' for c in v) + ']'
    def row(part, n_layout, want, got, diff):
        md.append(f'| {part} | {n_layout} / {len(by.get(part, []))} | {want} | {got} | {diff} |')
    lo, hi = world_bounds(by['pillar'][0][1]); sz = [hi[i] - lo[i] for i in range(3)]
    zs = sorted({round(r['position'][2], 2) for r, _ in by['pillar']}, reverse=True)
    row('pillar', len(D.PILLARS), f'drum {D.PILLAR_D} across, {D.PILLAR_H} high, base y {D.PILLAR_BASE_Y}, top y {D.PILLAR_TOP_Y}; x +-3.95; z {D.PILLARS[0][2]}..{D.PILLARS[8][2]} step 3.5',
        f'height {sz[1]:.3f}, y {lo[1]:.3f}..{hi[1]:.3f}; drum {2 * D.R:.3f} across; z {zs[0]}..{zs[-1]} step {zs[0] - zs[1]:.2f}',
        f'foot disc {2 * D.FOOT_R:.2f} and bell rim {2 * D.BELL_R:.2f} across are wider than the layout\'s 0.9 cylinder (from LOOK); the bell enters the wall by {D.BELL_R - 0.45:.2f} m')
    fr = D.PILLAR_FRAC
    row('pillar splits', '-', f'pictured (fractions of the pictured height): foot {fr["foot"]}, base band to {fr["base_band"]}, shaft to {fr["shaft"]}, top band to {fr["top_band"]}, painted bell to {fr["bell_paint"]}, lip to {fr["lip"]}',
        f'm above the floor: foot {D.H_FOOT:.2f}, base band {D.H_BASE:.2f}, shaft {D.H_SHAFT:.2f}, top band {D.H_TOPB:.2f}, painted bell {D.H_BELLP:.2f}, lip {D.H_LIP:.2f}, abacus {D.H:.2f}',
        'pictured pillar 6.7 m (S08) to 7.2 m (LOOK) by the layout cameras; the layout\'s 5.5 m holds')
    pl = [x for x in by.get('plinth', [])]
    lo, hi = world_bounds(pl[0][1]); sz = [hi[i] - lo[i] for i in range(3)]
    row('plinth', len(D.PLINTHS), f'{D.PLINTH_SIZE} m, top y -2.80, x +-3.45, z -75.4..-99.9 step 3.5', f'{f(sz)} m, top y {hi[1]:.3f}; first at {f(pl[0][0]["position"])}',
        'left 3 is the broken one (extras.py)' if 'plinth_broken' in by else 'left 3 not yet broken (step 5)')
    if 'plinth_broken' in by:
        lo, hi = world_bounds(by['plinth_broken'][0][1])
        row('plinth, broken, left 3', 1, 'centre [-3.45, -3.15, -82.4]; king 3 leans 18 deg about z, soles at y -2.80', f'bounds {f(lo)}..{f(hi)}', 'see extras.py for the top it leaves')
    for nm in ('wall_side', 'floor', 'ceiling', 'beam', 'end_wall'):
        for r, ob in by[nm]:
            lo, hi = world_bounds(ob)
            want = {'wall_side': 'inner face x -+4.40, 34.3 long, 6.8 high (y -3.5..3.3)', 'floor': '8.8 x 34.3, top y -3.50',
                    'ceiling': '4.0 x 34.3, underside y +3.00', 'beam': '2.4 x 1.3 x 34.3, underside y +2.00, centre x -+3.2',
                    'end_wall': 'z -104.5, doorway 2.2 x 2.6, three solids'}[nm]
            diff = {'wall_side': 'face made 5.5 m high: the 1.3 m above y +2.0 lies behind the beam', 'floor': '', 'ceiling': '',
                    'beam': f'underside and inner face only (the rest is never seen); uprights {int(D.HALL_L / D.UPRIGHT_PITCH)} a beam, {D.UPRIGHT_W} wide at {D.UPRIGHT_PITCH} pitch, 0.035 proud',
                    'end_wall': 'one mesh with the opening and its reveals; 6.5 high between the beams'}[nm]
            row(nm, 1, want, f'{f(lo)}..{f(hi)}', diff)
    lo, hi = world_bounds(by['torch'][0][1])
    row('torch', len(D.TORCHES), f'body {D.TORCH_SIZE} at [-+3.4, -1.5, z], flame point y -1.0', f'first: {f(lo)}..{f(hi)} (bowl rim top y {hi[1]:.2f}, bowl 0.33 across, cone 0.9 long, arm into the pillar)',
        'bowl wider than the layout\'s 0.15 box (from LOOK)')
    lo, hi = world_bounds(by['torch_holder'][0][1])
    row('torch_holder', 'none pictured', 'at least one in every inside room', f'{f(lo)}..{f(hi)} at {D.HOLDER["p"]}', 'placed by the builder; logged in ROWS.md')
    lo, hi = world_bounds(by['ceiling_crack'][0][1])
    row('ceiling_crack', 1, 'path from S08 and LOOK (not in the layout)', f'{f(lo)}..{f(hi)}', 'path set by eye from the two pictures; over the sand cone at z -85')
    for nm in sorted(by):
        if nm in ('pillar', 'plinth', 'plinth_broken', 'wall_side', 'floor', 'ceiling', 'beam', 'end_wall', 'torch', 'torch_holder', 'ceiling_crack'):
            continue
        lo, hi = world_bounds(by[nm][0][1])
        row(nm, '-', 'S08 / LOOK', f'first: {f(lo)}..{f(hi)}', '')
    md += ['', '## Triangles', '', '| part | triangles | placed | total |', '|---|---|---|---|']
    tot = 0
    for nm, lst in by.items():
        me = lst[0][1].data; t = sum(len(p.vertices) - 2 for p in me.polygons); tot += t * len(lst)
        md.append(f'| {nm} | {t} | {len(lst)} | {t * len(lst)} |')
    md.append(f'| all | | {len(rows)} | {tot} |')
    open(os.path.join(HERE, 'built_table.md'), 'w').write('\n'.join(md) + '\n')
    print('\n'.join(md))
    return tot


def export(parts, rows, objs, k):
    os.makedirs(OUT_ASSETS, exist_ok=True)
    seen = {}
    for r, ob in zip(rows, objs):
        if r['part'] in seen:
            continue
        tmp = bpy.data.objects.new('exp_' + r['part'], ob.data)
        bpy.context.scene.collection.objects.link(tmp)
        bpy.ops.object.select_all(action='DESELECT'); tmp.select_set(True); bpy.context.view_layer.objects.active = tmp
        path = os.path.join(OUT_ASSETS, r['part'] + '.glb')
        bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_materials='NONE', export_texcoords=True,
                                  export_normals=True, export_tangents=False, export_yup=True, export_apply=False, export_animations=False)
        bpy.data.objects.remove(tmp)
        me = ob.data
        seen[r['part']] = {'glb': r['part'] + '.glb', 'triangles': sum(len(p.vertices) - 2 for p in me.polygons),
                           'maps': list(parts[r['part']].maps), 'wrap': parts[r['part']].wrap, 'mapsOf': getattr(parts[r['part']], 'maps_of', None) or r['part'], 'lightmapChartM': [round(c, 3) for c in parts[r['part']].lm_size] if parts[r['part']].lm_size else None, 'alpha': bool(getattr(parts[r['part']], 'alpha', False))}
    json.dump({'what': 'Every placing of the hall of Area 7 (made by build_hall.py from world/layout.json). lightmapRect: x, y, w, h of the placing in the sheet of baked light, v up.',
               'lightmapScaleUnitsPerM': round(k, 6), 'parts': seen, 'placements': rows}, open(os.path.join(OUT_ASSETS, 'placement.json'), 'w'), indent=1)
    print('exported', len(seen), 'parts')


def clay(path, view='LOOK', samples=24):
    sc = bpy.context.scene
    cam_spec = D.CAMERAS[view]
    cd = bpy.data.cameras.new('cam'); cam = bpy.data.objects.new('cam', cd); sc.collection.objects.link(cam); sc.camera = cam
    p = Vector(cam_spec['p']); la = Vector(cam_spec['look_at'])
    def bl(v):
        return Vector((v[0], -v[2], v[1]))
    cam.location = bl(p)
    cam.rotation_euler = (bl(la) - bl(p)).to_track_quat('-Z', 'Y').to_euler()
    cd.sensor_fit = 'VERTICAL'; cd.angle_y = math.radians(cam_spec['vfov_deg']); cd.clip_start = 0.05; cd.clip_end = 200
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 2720, 1530, 100
    sc.render.engine = 'CYCLES'; sc.cycles.samples = samples; sc.cycles.use_denoising = True; sc.cycles.device = 'CPU'
    sc.cycles.max_bounces = 3; sc.render.threads_mode = 'AUTO'
    sc.view_settings.view_transform = 'Standard'
    mat = bpy.data.materials.new('clay'); mat.use_nodes = True
    mat.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.62, 0.60, 0.57, 1)
    mat.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.9
    for ob in sc.objects:
        if ob.type == 'MESH':
            if not ob.data.materials:
                ob.data.materials.append(mat)
    # neutral light: a row of soft white lamps down the aisle, none where a torch is
    for i, z in enumerate((-70.6, -76.0, -82.0, -88.0, -94.0, -100.0)):
        ld = bpy.data.lights.new(f'clay_{i}', 'POINT'); ld.energy = 170 if i else 110; ld.shadow_soft_size = 0.6
        lo = bpy.data.objects.new(f'clay_{i}', ld); lo.location = (0.0, -z, 0.6 if i else -1.2); sc.collection.objects.link(lo)
    sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True
    sc.world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.02, 0.02, 0.02, 1)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    sc.render.filepath = path; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGB'
    bpy.ops.render.render(write_still=True)
    print('clay still', path)


if __name__ == '__main__':
    clear_scene()
    parts, rows, objs, k = build()
    if arg('--table'):
        table(parts, rows, objs)
    if arg('--export'):
        export(parts, rows, objs, k)
    if arg('--clay'):
        clay(arg('--clay'), arg('--view', 'LOOK'), int(arg('--samples', 24)))
