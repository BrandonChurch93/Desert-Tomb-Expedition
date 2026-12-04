# Corridors kit: the doorway throats between the tomb's rooms (ramp foot, hall far door, treasury door, bridge far
# doorway, key room far door, gallery end doorway) and bronze sconces at the ramp's and key room's wall torches.
# Every place and size is read from world/layout.json. One .glb, two meshes, two baked map sets (Cycles).
# Run: blender --background --python pipeline/blender/corridors/build_corridors.py
# Writes public/assets/corridors/corridors_hero.glb and manifest.json, and a working .blend under out/work/corridors/.
import bpy, bmesh, os, json, math, struct, hashlib
import numpy as np
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
OUT = os.path.join(REPO, 'public', 'assets', 'corridors')
WORK = os.path.join(REPO, 'out', 'work', 'corridors')
os.makedirs(OUT, exist_ok=True); os.makedirs(WORK, exist_ok=True)
SIZE = int(os.environ.get('CORRIDORS_MAP', '2048')); AO_SAMPLES = int(os.environ.get('CORRIDORS_AO', '16'))

LAYOUT = json.load(open(os.path.join(REPO, 'world', 'layout.json')))
def area(unit): return next(a for a in LAYOUT['areas'] if a.get('unit') == unit)
def opening(unit, name): return next(o for o in area(unit)['openings'] if o['name'] == name)
def solid(unit, name): return next(s for s in area(unit)['solids'] if s['name'] == name)
def span(s, i): return (s['centre'][i] - s['size'][i] / 2, s['centre'][i] + s['size'][i] / 2)
def h01(*k): return int(hashlib.md5(repr(k).encode()).hexdigest()[:8], 16) / 0xffffffff

MATS = ['stone', 'floor', 'sand', 'bronze']; MI = {m: i for i, m in enumerate(MATS)}
bm = bmesh.new(); uvL = bm.loops.layers.uv.new('UVMap')
grpL = bm.faces.layers.int.new('grp'); porL = bm.faces.layers.int.new('portal')
CUR = {'O': (0, 0, 0), 'U': (1, 0, 0), 'W': (0, 0, -1), 'grp': 0, 'portal': 0}

def P(x, y, z): return Vector((x, -z, y))          # layout (y up, -z in) -> Blender (z up)
def T(u, y, w):
    O, U, W = CUR['O'], CUR['U'], CUR['W']
    return (O[0] + u * U[0] + w * W[0], O[1] + y, O[2] + u * U[2] + w * W[2])
def Td(d):
    U, W = CUR['U'], CUR['W']
    return (d[0] * U[0] + d[2] * W[0], d[1], d[0] * U[2] + d[2] * W[2])
def add_face(pts, mat, want, smooth=False):
    f = bm.faces.new([bm.verts.new(P(*T(*p))) for p in pts]); f.normal_update()
    n = (f.normal.x, f.normal.z, -f.normal.y); w = Td(want)
    if n[0] * w[0] + n[1] * w[1] + n[2] * w[2] < 0: f.normal_flip()
    f.material_index = MI[mat]; f[grpL] = CUR['grp']; f[porL] = CUR['portal']; f.smooth = smooth
def box(u0, u1, y0, y1, w0, w1, mat, omit=''):
    u0, u1 = min(u0, u1), max(u0, u1); w0, w1 = min(w0, w1), max(w0, w1)
    if 'L' not in omit: add_face([(u0, y0, w0), (u0, y1, w0), (u0, y1, w1), (u0, y0, w1)], mat, (-1, 0, 0))
    if 'R' not in omit: add_face([(u1, y0, w0), (u1, y1, w0), (u1, y1, w1), (u1, y0, w1)], mat, (1, 0, 0))
    if 'D' not in omit: add_face([(u0, y0, w0), (u1, y0, w0), (u1, y0, w1), (u0, y0, w1)], mat, (0, -1, 0))
    if 'U' not in omit: add_face([(u0, y1, w0), (u1, y1, w0), (u1, y1, w1), (u0, y1, w1)], mat, (0, 1, 0))
    if 'A' not in omit: add_face([(u0, y0, w0), (u1, y0, w0), (u1, y1, w0), (u0, y1, w0)], mat, (0, 0, -1))
    if 'B' not in omit: add_face([(u0, y0, w1), (u1, y0, w1), (u1, y1, w1), (u0, y1, w1)], mat, (0, 0, 1))
def prism(poly, wf, d, s, mat, inset=0.2):
    # a boss standing d proud of the plane w = wf toward s, its front drawn in by `inset`
    n = len(poly); cu = sum(p[0] for p in poly) / n; cy = sum(p[1] for p in poly) / n
    fr = [(cu + (u - cu) * (1 - inset), cy + (y - cy) * (1 - inset)) for u, y in poly]
    add_face([(u, y, wf + s * d) for u, y in fr], mat, (0, 0, s))
    for i in range(n):
        j = (i + 1) % n; a, b, fa, fb = poly[i], poly[j], fr[i], fr[j]
        add_face([(a[0], a[1], wf), (b[0], b[1], wf), (fb[0], fb[1], wf + s * d), (fa[0], fa[1], wf + s * d)], mat,
                 ((a[0] + b[0]) / 2 - cu, (a[1] + b[1]) / 2 - cy, s * 0.5))
def tube(cu, cw, r0, r1, ya, yb, mat, n=10):
    for i in range(n):
        a0, a1 = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n; am = (a0 + a1) / 2
        def pt(r, y, a): return (cu + r * math.cos(a), y, cw + r * math.sin(a))
        add_face([pt(r1, ya, a0), pt(r1, yb, a0), pt(r1, yb, a1), pt(r1, ya, a1)], mat, (math.cos(am), 0, math.sin(am)), True)
        add_face([pt(r0, ya, a0), pt(r0, yb, a0), pt(r0, yb, a1), pt(r0, ya, a1)], mat, (-math.cos(am), 0, -math.sin(am)), True)
        add_face([pt(r0, yb, a0), pt(r1, yb, a0), pt(r1, yb, a1), pt(r0, yb, a1)], mat, (0, 1, 0))
        add_face([pt(r0, ya, a0), pt(r1, ya, a0), pt(r1, ya, a1), pt(r0, ya, a1)], mat, (0, -1, 0))

def winged_sun(wf, s, yc, lh, reach):
    r = 0.30 * lh
    prism([(r * math.cos(2 * math.pi * i / 16), yc + r * math.sin(2 * math.pi * i / 16)) for i in range(16)], wf, 0.055, s, 'stone', 0.18)
    prism([(0.5 * r * math.cos(2 * math.pi * i / 10), yc + 0.5 * r * math.sin(2 * math.pi * i / 10)) for i in range(10)], wf + s * 0.055, 0.02, s, 'stone', 0.3)
    for sd in (-1, 1):
        # long flight feathers lying one under the other, pointed at the tip, fanning a little downward and shorter toward the bottom
        root = r * 1.15; nf = 6; fh = 0.68 * lh / nf; top = yc + 0.40 * lh
        for j in range(nf):
            tip = reach * (1.0 - 0.055 * j - 0.012 * j * j); ya = top - j * fh; yb = ya - fh + 0.007; dr = 0.02 * lh * j; pt = 0.9 * fh
            prism([(sd * root, ya), (sd * (tip - pt), ya - dr), (sd * tip, (ya + yb) / 2 - dr), (sd * (tip - pt), yb - dr), (sd * root, yb)],
                  wf, 0.04, s, 'stone', 0.06)
        # two rows of rounded coverts over the roots, each lapping the next one out
        cw = 0.30 * (reach - root) / 3; ch = 0.68 * lh / 2
        for row in range(2):
            for col in range(3):
                u0 = root + col * cw; u1 = u0 + cw * 1.12; ya = top - row * ch; yb = ya - ch + 0.007; ym = (ya + yb) / 2; e = 0.45 * ch
                prism([(sd * u0, ya), (sd * (u1 - e), ya), (sd * (u1 - 0.3 * e), ym + 0.7 * (ya - ym)), (sd * u1, ym), (sd * (u1 - 0.3 * e), ym - 0.7 * (ya - ym)),
                       (sd * (u1 - e), yb), (sd * u0, yb)], wf, 0.062 - 0.006 * col, s, 'stone', 0.08)
def star_row(wf, s, yc, lh, reach):
    R = 0.30 * lh; n = max(3, int(2 * reach / (R * 3.1))); n -= (n + 1) % 2
    for k in range(n):
        cu = (k - (n - 1) / 2) * (2 * reach * 0.9 / n)
        poly = [(cu + (R if i % 2 == 0 else 0.42 * R) * math.sin(math.pi * i / 5), yc + (R if i % 2 == 0 else 0.42 * R) * math.cos(math.pi * i / 5)) for i in range(10)]
        prism(poly, wf, 0.04, s, 'stone', 0.3)

def portal(pid, O, U, W, Wd, H, y0, D, l0, l1, fl0, fl1, lift, frame_a, frame_b, relief, grp, t=0.045, fw=0.30, lh=0.5, liner=True):
    CUR.update(O=O, U=U, W=W, grp=grp, portal=pid); hw = Wd / 2; top = y0 + H
    # flagstones of the threshold
    nu = max(1, round(Wd / 0.62)); nw = max(1, round((fl1 - fl0) / 0.55))
    for i in range(nu):
        for j in range(nw):
            a = -hw + Wd * i / nu; b = -hw + Wd * (i + 1) / nu; c = fl0 + (fl1 - fl0) * j / nw; d = fl0 + (fl1 - fl0) * (j + 1) / nw
            h = y0 + lift - 0.005 * h01(pid, 'fl', i, j); g = 0.009; lo = y0 + lift - 0.016
            add_face([(a + g, h, c + g), (b - g, h, c + g), (b - g, h, d - g), (a + g, h, d - g)], 'floor', (0, 1, 0))
            add_face([(a, lo, c), (b, lo, c), (b - g, h, c + g), (a + g, h, c + g)], 'floor', (0, 1, -0.5))
            add_face([(a, lo, d), (b, lo, d), (b - g, h, d - g), (a + g, h, d - g)], 'floor', (0, 1, 0.5))
            add_face([(a, lo, c), (a, lo, d), (a + g, h, d - g), (a + g, h, c + g)], 'floor', (-0.5, 1, 0))
            add_face([(b, lo, c), (b, lo, d), (b - g, h, d - g), (b - g, h, c + g)], 'floor', (0.5, 1, 0))
    tmax = t
    if liner:
        zones = [(l0, l0 + 0.22, t), (l0 + 0.22, l1 - 0.22, t + 0.07), (l1 - 0.22, l1, t)] if l1 - l0 >= 0.6 else [(l0, l1, t)]
        tmax = max(z[2] for z in zones); nc = max(2, round(H / 0.45))
        for zi, (wa, wb, th) in enumerate(zones):
            for sd in (-1, 1):
                for k in range(nc):       # courses of blocks, none quite flush with the next
                    tk = th + 0.010 * (h01(pid, 'c', zi, sd, k) - 0.5)
                    box(sd * hw, sd * (hw - tk), y0 + H * k / nc, y0 + H * (k + 1) / nc, wa, wb, 'stone', omit='L' if sd < 0 else 'R')
            box(-hw, hw, top - th, top, wa, wb, 'stone', omit='U')
        # sand drifted against the foot of each jamb
        for sd in (-1, 1):
            ns = 5; sec = []
            for k in range(ns + 1):
                e = math.sin(math.pi * k / ns) ** 0.5
                sec.append((l0 + (l1 - l0) * k / ns, (0.03 + 0.07 * h01(pid, 'sh', sd, k)) * e + 0.004, (0.10 + 0.20 * h01(pid, 'sb', sd, k)) * e + 0.01))
            u0 = sd * (hw - tmax); yb = y0 + lift + 0.001
            for (wa, ha, ba), (wb, hb, bb) in zip(sec[:-1], sec[1:]):
                add_face([(u0, yb + ha, wa), (u0, yb + hb, wb), (u0 - sd * bb, yb, wb), (u0 - sd * ba, yb, wa)], 'sand', (-sd * 0.5, 1, 0))
    for flag, wf, s in ((frame_a, 0.0, -1), (frame_b, D, 1)):
        if not flag: continue
        om = 'A' if s > 0 else 'B'
        def fb(u0, u1, ya, yb, p): box(u0, u1, ya, yb, wf, wf + s * p, 'stone', omit=om)
        for sd in (-1, 1):
            fb(sd * (hw - t), sd * (hw + 0.12), y0, top + 0.12, 0.05)                 # inner band, set back
            fb(sd * (hw + 0.12), sd * (hw + fw), y0, top + 0.12, 0.10)                # outer band
            fb(sd * (hw + fw - 0.005), sd * (hw + fw + 0.05), y0, top + 0.12, 0.135)  # roll down the outer edge
            fb(sd * (hw + 0.10), sd * (hw + fw + 0.07), y0, y0 + 0.24, 0.16)          # foot block
            uc = sd * (hw + 0.12 + (fw - 0.12) / 2); a = 0.052
            for k in range(int((H - 0.5) / 0.27)):                                     # invented marks down the outer band
                yy = y0 + 0.42 + k * 0.27; rr = h01(pid, 'g', sd, k, s)
                if rr < 0.25: poly = [(uc - a, yy - a), (uc + a, yy - a), (uc + a, yy + a), (uc - a, yy + a)]
                elif rr < 0.5: poly = [(uc - a * 1.2, yy - 0.022), (uc + a * 1.2, yy - 0.022), (uc + a * 1.2, yy + 0.022), (uc - a * 1.2, yy + 0.022)]
                elif rr < 0.75: poly = [(uc + a * math.cos(2 * math.pi * i / 8), yy + a * math.sin(2 * math.pi * i / 8)) for i in range(8)]
                else: poly = [(uc - a, yy - a), (uc + a, yy - a), (uc, yy + a)]
                prism(poly, wf + s * 0.10, 0.016, s, 'stone', 0.25)
        fb(-hw + t, hw - t, top - t, top + 0.12, 0.05)
        L0 = top + 0.12; L1 = L0 + lh; sp = hw + fw + 0.06; bd = 0.05
        fb(-sp, sp, L0, L1, 0.11)                                                     # lintel: a sunk field inside a raised border
        fb(-sp, sp, L0, L0 + bd, 0.15); fb(-sp, sp, L1 - bd, L1, 0.15); fb(-sp, -sp + bd, L0 + bd, L1 - bd, 0.15); fb(sp - bd, sp, L0 + bd, L1 - bd, 0.15)
        fb(-sp - 0.02, sp + 0.02, L0 - 0.03, L0 + 0.03, 0.18)                         # roll under the lintel
        ns = 5; chh = 0.24                                                            # cornice flaring out in a curve
        for k in range(ns):
            pr = 0.15 + 0.17 * (1 - math.cos((k + 1) / ns * math.pi / 2))
            fb(-sp - (pr - 0.15), sp + (pr - 0.15), L1 + chh * k / ns, L1 + chh * (k + 1) / ns, pr)
        fb(-sp - 0.19, sp + 0.19, L1 + chh, L1 + chh + 0.05, 0.345)
        (winged_sun if relief == 'sun' else star_row)(wf + s * 0.11, s, (L0 + L1) / 2, lh, sp * 0.94)

FLOOR = area('pillars')['floor_level']; PORTALS = []
def zportal(pid, name, unit, oname, wall_unit, wall_solid, **kw):
    o = opening(unit, oname); za, zb = span(solid(wall_unit, wall_solid), 2); cx, cy, _ = o['centre']
    y0 = cy - o['height'] / 2; extra = kw.pop('extra', 0.0); D = (zb - za) + extra
    spec = dict(D=D, l0=0.0, l1=D, fl0=0.0, fl1=D, lift=0.0, frame_a=False, frame_b=False, relief='sun', grp=1); spec.update(kw)
    portal(pid, (cx, 0, zb), (1, 0, 0), (0, 0, -1), o['width'], o['height'], y0, **spec)
    PORTALS.append({'id': pid, 'name': name, 'opening': oname, 'axis': 'z', 'centre': [cx, cy, (za + zb) / 2 - extra / 2], 'width': o['width'], 'height': o['height'], 'from': zb, 'to': za - extra, **{k: spec[k] for k in ('l0', 'l1', 'fl0', 'fl1', 'frame_a', 'frame_b')}})

# CHOSEN: the hall's near wall is 0.25 thick behind the ramp's foot wall (src/world/pillars/geometry.ts keeps it in z -28.25..-28.0)
zportal(1, 'ramp_foot', 'ramp', 'Foot of the ramp into the hall', 'ramp', 'Wall at the foot of the ramp (hall near wall), part over opening 1',
        extra=0.25, fl0=0.5, fl1=1.15, lift=0.014, frame_b=True, relief='sun', grp=0, lh=0.62, fw=0.34, t=0.06)
# the ramp-side face over the opening, in place of the ramp's foot wall box (CUR still holds portal 1)
box(-2.25, 2.25, 0.7, 1.45, 0.0, 0.5, 'stone', omit='UB')
# the far door's leaves fill the first 0.25 of the wall; the lining starts behind them
leaf = span(solid('pillars', 'Far door leaf, left, with half the gold sun seal'), 2)
zportal(2, 'hall_to_bridge', 'pillars', 'Far door of the hall', 'pillars', 'Hall far wall, part over opening 1',
        l0=(leaf[1] - leaf[0]) + 0.02, frame_b=True, relief='star', grp=0, lh=0.56, fw=0.32, t=0.06)
slab = span(solid('keyroom', 'Entry door slab (way in)'), 2); far = span(solid('bridge', 'Bridge chamber far wall, part over opening 1'), 2)
zportal(4, 'bridge_to_keyroom', 'bridge', 'Doorway on the far ledge', 'bridge', 'Bridge chamber far wall, part over opening 1', l1=(far[1] - slab[1]) - 0.02)
zportal(5, 'keyroom_to_gallery', 'keyroom', 'Far door to the gallery', 'keyroom', 'Key room far wall, part over opening 1', liner=False)
zportal(6, 'gallery_to_burial', 'gallery', 'Doorway to the burial chamber', 'gallery', 'Gallery end wall, part over opening 1', l1=0.49)
# the treasury door runs along +x
o = opening('pillars', 'Treasury door'); xa, xb = span(solid('pillars', 'Hall right wall, part over opening 1'), 0)
portal(3, (xa, 0, o['centre'][2]), (0, 0, 1), (1, 0, 0), o['width'], o['height'], o['centre'][1] - o['height'] / 2, D=xb - xa, l0=0.0, l1=xb - xa,
       fl0=0.0, fl1=xb - xa, lift=0.0, frame_a=False, frame_b=False, relief='sun', grp=1)
PORTALS.append({'id': 3, 'name': 'hall_to_treasury', 'opening': 'Treasury door', 'axis': 'x', 'centre': o['centre'], 'width': o['width'], 'height': o['height'], 'from': xa, 'to': xb,
                'l0': 0.0, 'l1': xb - xa, 'fl0': 0.0, 'fl1': xb - xa, 'frame_a': False, 'frame_b': False})

# bronze sconces at the wall torches the layout gives (ramp: three, key room: two)
SCONCES = []
for unit, names in (('ramp', ['Wall torch, left, first', 'Wall torch, right', 'Wall torch, left, second']), ('keyroom', ['Wall torch, far wall', 'Wall torch, right wall'])):
    a = area(unit); bmin, bmax = a['bounds']['min'], a['bounds']['max']
    for nm in names:
        p = next(f for f in a['fires'] if f['name'] == nm)['p']
        cands = [(abs(p[0] - bmin[0]), (1, 0, 0)), (abs(p[0] - bmax[0]), (-1, 0, 0)), (abs(p[2] - bmin[2]), (0, 0, 1)), (abs(p[2] - bmax[2]), (0, 0, -1))]
        dist, n = min(cands); Uv = (0, 0, 1) if n[0] else (1, 0, 0)
        CUR.update(O=(p[0] - n[0] * dist, p[1], p[2] - n[2] * dist), U=Uv, W=n, grp=1, portal=10 + len(SCONCES))
        box(-0.06, 0.06, -0.66, -0.20, 0.0, 0.014, 'bronze', omit='A')
        box(-0.016, 0.016, -0.47, -0.435, 0.014, max(0.02, dist - 0.125), 'bronze', omit='AB')
        tube(0.0, dist, 0.118, 0.138, -0.485, -0.42, 'bronze')
        for yy in (-0.26, -0.60): prism([(0.02 * math.cos(2 * math.pi * i / 6), yy + 0.02 * math.sin(2 * math.pi * i / 6)) for i in range(6)], 0.014, 0.012, 1, 'bronze', 0.4)
        SCONCES.append({'fire': nm, 'unit': unit, 'p': p, 'wall_normal': list(n), 'to_wall': round(dist, 4)})

# ---- objects, UVs -----------------------------------------------------------------------------------------------
for ob in list(bpy.data.objects): bpy.data.objects.remove(ob, do_unlink=True)
sc = bpy.context.scene
def mk_mat(name, dark, light, tint, bscale, bstr, rough, metal):
    mt = bpy.data.materials.new('corridors_bake_' + name); mt.use_nodes = True; nt = mt.node_tree; nt.nodes.clear(); N = nt.nodes.new; L = nt.links.new
    out = N('ShaderNodeOutputMaterial'); pr = N('ShaderNodeBsdfPrincipled'); em = N('ShaderNodeEmission'); em.name = 'EM'; pr.name = 'PR'
    tc = N('ShaderNodeTexCoord')
    n1 = N('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = 1.7; n1.inputs['Detail'].default_value = 7; L(tc.outputs['Object'], n1.inputs['Vector'])
    n2 = N('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = bscale; n2.inputs['Detail'].default_value = 4; L(tc.outputs['Object'], n2.inputs['Vector'])
    n3 = N('ShaderNodeTexNoise'); n3.inputs['Scale'].default_value = bscale / 6; n3.inputs['Detail'].default_value = 3; L(tc.outputs['Object'], n3.inputs['Vector'])
    wv = N('ShaderNodeTexWave'); wv.bands_direction = 'Z'; wv.inputs['Scale'].default_value = 2.3; wv.inputs['Distortion'].default_value = 5.0; wv.inputs['Detail'].default_value = 3
    L(tc.outputs['Object'], wv.inputs['Vector'])
    m1 = N('ShaderNodeMixRGB'); m1.inputs[1].default_value = (*dark, 1); m1.inputs[2].default_value = (*light, 1); L(n1.outputs['Fac'], m1.inputs[0])
    m2 = N('ShaderNodeMixRGB'); m2.inputs[2].default_value = (*tint, 1); L(m1.outputs[0], m2.inputs[1])
    ms = N('ShaderNodeMath'); ms.operation = 'MULTIPLY'; ms.inputs[1].default_value = 0.34; L(wv.outputs['Fac'], ms.inputs[0]); L(ms.outputs[0], m2.inputs[0])
    m3 = N('ShaderNodeMixRGB'); m3.blend_type = 'MULTIPLY'; m3.inputs[0].default_value = 0.35; L(m2.outputs[0], m3.inputs[1]); L(n2.outputs['Fac'], m3.inputs[2])
    hs = N('ShaderNodeMath'); hs.operation = 'ADD'; L(n2.outputs['Fac'], hs.inputs[0]); L(n3.outputs['Fac'], hs.inputs[1])
    bp = N('ShaderNodeBump'); bp.inputs['Strength'].default_value = bstr; bp.inputs['Distance'].default_value = 0.012; L(hs.outputs[0], bp.inputs['Height'])
    rg = N('ShaderNodeMapRange'); rg.inputs[3].default_value = rough - 0.08; rg.inputs[4].default_value = min(1.0, rough + 0.08); L(n1.outputs['Fac'], rg.inputs[0])
    cc = N('ShaderNodeCombineColor'); cc.name = 'RM'; L(rg.outputs[0], cc.inputs[1]); cc.inputs[2].default_value = metal; cc.inputs[0].default_value = 0.0
    L(m3.outputs[0], pr.inputs['Base Color']); L(rg.outputs[0], pr.inputs['Roughness']); L(bp.outputs[0], pr.inputs['Normal'])
    pr.inputs['Metallic'].default_value = 0.0      # metal is written to the map by the RM bake, never lit during a bake
    L(pr.outputs[0], out.inputs[0])
    mt['col_from'] = m3.name; return mt
BAKE = {'stone': mk_mat('stone', (0.33, 0.215, 0.105), (0.56, 0.395, 0.215), (0.47, 0.27, 0.13), 70.0, 0.55, 0.84, 0.0),
        'floor': mk_mat('floor', (0.27, 0.19, 0.105), (0.46, 0.34, 0.20), (0.36, 0.25, 0.14), 45.0, 0.30, 0.72, 0.0),
        'sand': mk_mat('sand', (0.50, 0.37, 0.21), (0.66, 0.51, 0.31), (0.60, 0.44, 0.25), 160.0, 0.18, 0.95, 0.0),
        'bronze': mk_mat('bronze', (0.060, 0.038, 0.020), (0.150, 0.095, 0.045), (0.07, 0.15, 0.11), 90.0, 0.25, 0.52, 0.85)}
GROUPS = ['corridors_portals_major', 'corridors_portals_minor']; objs = []; imgs = {}
for g, gname in enumerate(GROUPS):
    b = bm.copy(); l = b.faces.layers.int['grp']
    bmesh.ops.delete(b, geom=[f for f in b.faces if f[l] != g], context='FACES')
    bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-6)
    bmesh.ops.triangulate(b, faces=[f for f in b.faces if len(f.verts) > 4])   # tangents need tris and quads
    me = bpy.data.meshes.new(gname); b.to_mesh(me); b.free()
    for m in MATS: me.materials.append(BAKE[m].copy())
    ob = bpy.data.objects.new(gname, me); sc.collection.objects.link(ob); objs.append(ob)
    img = bpy.data.images.new(gname + '_bake', SIZE, SIZE, alpha=False, float_buffer=True); img.colorspace_settings.name = 'Non-Color'; imgs[g] = img
    for mt in me.materials:
        tn = mt.node_tree.nodes.new('ShaderNodeTexImage'); tn.image = img; tn.name = 'BAKE'; mt.node_tree.nodes.active = tn
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.0025, area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
    bpy.ops.object.mode_set(mode='OBJECT')
bm.free()

# ---- Cycles bakes: colour, normal, occlusion, roughness and metal ---------------------------------------------------
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.render.threads_mode = 'FIXED'; sc.render.threads = 3
sc.world = bpy.data.worlds.new('white'); sc.world.use_nodes = True
def wire(ob, kind):
    for mt in ob.data.materials:
        nt = mt.node_tree; out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'); em = nt.nodes['EM']; pr = nt.nodes['PR']
        for l in list(out.inputs[0].links): nt.links.remove(l)
        for l in list(em.inputs['Color'].links): nt.links.remove(l)
        if kind == 'albedo': nt.links.new(nt.nodes[mt['col_from']].outputs[0], em.inputs['Color']); nt.links.new(em.outputs[0], out.inputs[0])
        elif kind == 'rm': nt.links.new(nt.nodes['RM'].outputs[0], em.inputs['Color']); nt.links.new(em.outputs[0], out.inputs[0])
        else: nt.links.new(pr.outputs[0], out.inputs[0])
def grab(g): return np.array(imgs[g].pixels[:], dtype=np.float32).reshape(SIZE, SIZE, 4)[:, :, :3].copy()
def srgb(a): return np.where(a <= 0.0031308, a * 12.92, 1.055 * np.clip(a, 0, None) ** (1 / 2.4) - 0.055)
FINAL = {}
for g, ob in enumerate(objs):
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob
    res = {}
    for kind, btype, samples in (('albedo', 'EMIT', 1), ('rm', 'EMIT', 1), ('normal', 'NORMAL', 1), ('ao', 'AO', AO_SAMPLES)):
        wire(ob, kind); sc.cycles.samples = samples
        bpy.ops.object.bake(type=btype, margin=8)
        res[kind] = grab(g); print('BAKED', ob.name, kind, float(res[kind].mean()), flush=True)
    ao = res['ao'][:, :, 0]
    for _ in range(2): ao = (ao + np.roll(ao, 1, 0) + np.roll(ao, -1, 0) + np.roll(ao, 1, 1) + np.roll(ao, -1, 1)) / 5.0
    maps = {'albedo': (np.clip(srgb(res['albedo']), 0, 1), 'sRGB'), 'normal': (np.clip(res['normal'], 0, 1), 'Non-Color'),
            'orm': (np.clip(np.stack([ao, res['rm'][:, :, 1], res['rm'][:, :, 2]], -1), 0, 1), 'Non-Color')}
    FINAL[g] = {}
    for k, (a, cs) in maps.items():
        im = bpy.data.images.new('%s_%s' % (ob.name, k), SIZE, SIZE, alpha=False); im.colorspace_settings.name = cs
        rgba = np.concatenate([a, np.ones((SIZE, SIZE, 1), np.float32)], -1).astype(np.float32); im.pixels.foreach_set(rgba.ravel())
        im.filepath_raw = os.path.join(WORK, 'maps', '%s_%s.png' % (ob.name, k)); im.file_format = 'PNG'; os.makedirs(os.path.dirname(im.filepath_raw), exist_ok=True); im.save()
        FINAL[g][k] = im

# ---- final materials (one per mesh), zero emissive -------------------------------------------------------------------
gl = bpy.data.node_groups.new('glTF Material Output', 'ShaderNodeTree')
gl.interface.new_socket('Occlusion', in_out='INPUT', socket_type='NodeSocketFloat')
for g, ob in enumerate(objs):
    mt = bpy.data.materials.new(ob.name); mt.use_nodes = True; nt = mt.node_tree; nt.nodes.clear(); N = nt.nodes.new; L = nt.links.new
    out = N('ShaderNodeOutputMaterial'); pr = N('ShaderNodeBsdfPrincipled'); L(pr.outputs[0], out.inputs[0])
    a = N('ShaderNodeTexImage'); a.image = FINAL[g]['albedo']; L(a.outputs[0], pr.inputs['Base Color'])
    o = N('ShaderNodeTexImage'); o.image = FINAL[g]['orm']; sep = N('ShaderNodeSeparateColor'); L(o.outputs[0], sep.inputs[0])
    L(sep.outputs[1], pr.inputs['Roughness']); L(sep.outputs[2], pr.inputs['Metallic'])
    gn = N('ShaderNodeGroup'); gn.node_tree = gl; L(sep.outputs[0], gn.inputs['Occlusion'])
    n = N('ShaderNodeTexImage'); n.image = FINAL[g]['normal']; nm = N('ShaderNodeNormalMap'); L(n.outputs[0], nm.inputs['Color']); L(nm.outputs[0], pr.inputs['Normal'])
    pr.inputs['Emission Strength'].default_value = 0.0; mt.use_backface_culling = True
    ob.data.materials.clear(); ob.data.materials.append(mt)
    for p in ob.data.polygons: p.material_index = 0
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(WORK, 'corridors.blend'))
bpy.ops.object.select_all(action='DESELECT')
for ob in objs: ob.select_set(True)
GLB = os.path.join(OUT, 'corridors_hero.glb')
KW = dict(filepath=GLB, export_format='GLB', use_selection=True, export_apply=True, export_yup=True, export_image_format='JPEG',
          export_materials='EXPORT', export_texcoords=True, export_normals=True, export_tangents=True, export_extras=False)
try: bpy.ops.export_scene.gltf(export_image_quality=88, **KW)
except TypeError: bpy.ops.export_scene.gltf(export_jpeg_quality=88, **KW)

# ---- manifest -----------------------------------------------------------------------------------------------------------
tris = {ob.name: sum(len(p.vertices) - 2 for p in ob.data.polygons) for ob in objs}
area_m2 = {ob.name: float(sum(p.area for p in ob.data.polygons)) for ob in objs}
def sha(p): return hashlib.sha256(open(p, 'rb').read()).hexdigest()
man = {'unit': 'corridors', 'built_by': 'pipeline/blender/corridors/build_corridors.py', 'coordinates': 'world/layout.json, metres, +y up, placed at the origin with no offset',
       'file': {'name': 'corridors_hero.glb', 'bytes': os.path.getsize(GLB), 'sha256': sha(GLB)},
       'meshes': [{'name': ob.name, 'triangles': tris[ob.name], 'surface_m2': round(area_m2[ob.name], 2), 'map_px': SIZE} for ob in objs],
       'triangles_total': sum(tris.values()), 'draw_calls': len(objs), 'emissive': 0,
       'maps': 'albedo, normal and ORM (R occlusion, G roughness, B metal) baked in Cycles onto one sheet per mesh, stored in the .glb as JPEG',
       'portals': PORTALS, 'sconces': SCONCES}
json.dump(man, open(os.path.join(OUT, 'manifest.json'), 'w'), indent=1)
print('DONE', json.dumps({k: man[k] for k in ('triangles_total', 'draw_calls', 'file')}))
open(os.path.join(WORK, 'build.done'), 'w').write('done')
