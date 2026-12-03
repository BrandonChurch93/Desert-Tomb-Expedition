"""Step 5 of the architecture brief: the broken plinth at left 3 with its rubble, and the sand.

Imported by build_hall.py (part_funcs, placements). Pure geometry on build_hall's Part class.
- plinth_broken: the plinth at left 3 (layout centre [-3.45, -3.15, -82.4]) with its aisle side broken away.
  Its flat top stays at y -2.80 from the wall side (x -4.25) to the break line (x -3.35 at the nearest tooth,
  -3.13 at the furthest), over the plinth's full 1.2 m along the hall; from there a rough face falls to the
  floor. Five pieces of rubble lie on the aisle side. It reads the plinth's own maps (maps_of).
- sand: drifts along both walls, between wall and plinths, and the cone under the ceiling crack
  (layout: 'Sand cone under the ceiling crack', 0.5 m across, 0.2 m high). It reads the floor's maps.
- cobweb: two ragged sheets hung from under a pillar's bell toward the two kings beside it; maps with alpha.
Everything from the fixed seed 1922.
"""
import math, random
from mathutils import Vector

SEED = 1922
# Follow-up 6: King 3 bears on this plinth (kit/sheets/gallery.md: he leans "against its pillar on a broken plinth, as
# S08 shows it"). His builder places him by the layout's lean of 18 degrees about his forward axis plus an offset of
# (0, 0.0821, -0.2678) m (agent/king3-mpfb, lean_contact.json), so his soles lie in the plane
#   y = -2.7179 - tan(18 deg) * (z + 82.6678)      (world; in the plinth's own space y = 0.34509 - 0.32492 z)
# and the spear's butt ends at (-3.383, -2.658, -82.546), 0.10 m over that plane (MEASURED from his king3.glb at
# 44977ba by measure_king3_contact.py). The top therefore breaks across at z = ZH: on the pillar's side it stays the
# layout's flat top; from there to the far end the top slab has tipped up with the soles' plane, 2 mm under it; and a
# broken block lies on that slab under the spear's butt. The king is not moved.
SLAB_SLOPE = math.tan(math.radians(18.0))
SLAB_A = 0.34509 - 0.0021                     # 2 mm under the soles' plane, measured square to it
ZH = (SLAB_A - 0.35) / SLAB_SLOPE             # where the tipped slab leaves the flat top (z = -0.0215)
BUTT = (0.067, 0.492, -0.146)                 # the spear's butt, lowest point, in the plinth's own space
BLOCK = (0.035, 0.175, -0.235, -0.065)        # the block under it: x0, x1, z0, z1 of its top


def top_y(z, y1=0.35):
    """Height of the plinth's top at z (its own space): flat on the pillar's side, the tipped slab past ZH."""
    return max(y1, SLAB_A - SLAB_SLOPE * z)


BREAK_TOP = [(0.60, 0.30), (0.34, 0.12), (0.06, 0.32), (ZH, 0.27), (-0.24, 0.20), (-0.60, 0.24)]     # (z, x) of the break line on the top
BREAK_MID = [(0.60, 0.52), (0.33, 0.40), (0.05, 0.58), (-0.03, 0.50), (-0.26, 0.40), (-0.60, 0.50)]     # half way down
BREAK_FOOT = [(0.60, 0.74), (0.30, 0.62), (0.02, 0.80), (-0.05, 0.74), (-0.28, 0.60), (-0.60, 0.70)]    # on the floor
FRESH = (1.66, 0.02, 1.2, 1.2)      # the free square of the plinth's chart: broken stone (x, y, w, h in metres)


def part_funcs(Part, inset, plinth_uv):
    S = 2.9

    def fresh_uv(a, b):
        """a, b in 0..1 across the fresh-stone square of the plinth's chart."""
        uv = ((FRESH[0] + a * FRESH[2]) / S, (FRESH[1] + b * FRESH[3]) / S)
        return uv

    def part_plinth_broken():
        p = Part('plinth_broken', (S, S)); p.maps_of = 'plinth'
        x0, y0, y1 = -0.8, -0.35, 0.35
        def q(pts, n):
            pairs = [plinth_uv(Vector(a), Vector(n)) for a in pts]
            p.face(pts, [a for a, b in pairs], [b for a, b in pairs], want=n)
        # the top that is left, in strips from the wall side to the break line
        for (za, xa), (zb, xb) in zip(BREAK_TOP[:-1], BREAK_TOP[1:]):
            q([(x0, top_y(za), za), (xa, top_y(za), za), (xb, top_y(zb), zb), (x0, top_y(zb), zb)], (0, 1, 0))
        q([(x0, y0, -0.6), (x0, y1, -0.6), (x0, y1, 0.6), (x0, y0, 0.6)], (-1, 0, 0))                    # the wall side
        q([(x0, y1, ZH), (x0, y1, -0.6), (x0, top_y(-0.6), -0.6)], (-1, 0, 0))                           # and the tipped slab's edge over it
        for sgn, (zt, xt), (zm, xm), (zf, xf) in ((1, BREAK_TOP[0], BREAK_MID[0], BREAK_FOOT[0]), (-1, BREAK_TOP[-1], BREAK_MID[-1], BREAK_FOOT[-1])):
            z = 0.6 * sgn                                                                                    # the two ends
            q([(x0, y0, z), (x0, top_y(z), z), (xt, top_y(z), z), (xm, 0.0, z)], (0, 0, sgn))
            q([(x0, y0, z), (xm, 0.0, z), (xf, y0, z)], (0, 0, sgn))
        # the break: two bands of rough faces from the top's line down to the floor
        n = len(BREAK_TOP)
        for (ra, ya, rb, yb, b0, b1) in ((BREAK_TOP, None, BREAK_MID, 0.0, 1.0, 0.75), (BREAK_MID, 0.0, BREAK_FOOT, y0, 0.75, 0.5)):
            for i in range(n - 1):
                ha = (lambda z: top_y(z)) if ya is None else (lambda z: ya)
                pts = [(ra[i][1], ha(ra[i][0]), ra[i][0]), (ra[i + 1][1], ha(ra[i + 1][0]), ra[i + 1][0]), (rb[i + 1][1], yb, rb[i + 1][0]), (rb[i][1], yb, rb[i][0])]
                a0, a1 = i / (n - 1), (i + 1) / (n - 1)
                uvs = [fresh_uv(a0, b0), fresh_uv(a1, b0), fresh_uv(a1, b1), fresh_uv(a0, b1)]
                p.face([pts[0], pts[1], pts[2]], [uvs[0], uvs[1], uvs[2]], want=(1, 0.5, 0))
                p.face([pts[0], pts[2], pts[3]], [uvs[0], uvs[2], uvs[3]], want=(1, 0.5, 0))
        # rubble: five hewn lumps on the floor on the aisle side, each face in a cell of its own of the fresh square
        rng = random.Random(SEED + 3)
        lumps = [(0.98, 0.36, 0.34, 0.24, 0.30), (1.22, -0.18, 0.26, 0.17, 0.22), (0.92, -0.52, 0.20, 0.13, 0.24),
                 (1.48, 0.20, 0.16, 0.11, 0.15), (1.34, -0.62, 0.13, 0.09, 0.12)]             # x, z, size x, size y, size z
        cell = 0
        for (cx, cz, sx, sy, sz) in lumps:
            turn = rng.uniform(0, math.pi); ca, sa = math.cos(turn), math.sin(turn)
            def corner(i, j, k):
                jx = rng.uniform(-0.18, 0.18) * sx; jz = rng.uniform(-0.18, 0.18) * sz; jy = rng.uniform(-0.25, 0.0) * sy if j else 0.0
                lx = (i - 0.5) * sx + jx; lz = (k - 0.5) * sz + jz
                return (cx + lx * ca - lz * sa, y0 + j * sy + jy, cz + lx * sa + lz * ca)
            c = {(i, j, k): corner(i, j, k) for i in (0, 1) for j in (0, 1) for k in (0, 1)}
            faces = [([(0, 1, 0), (1, 1, 0), (1, 1, 1), (0, 1, 1)], (0, 1, 0)),
                     ([(1, 0, 0), (1, 1, 0), (1, 1, 1), (1, 0, 1)], (ca, 0, sa)), ([(0, 0, 0), (0, 1, 0), (0, 1, 1), (0, 0, 1)], (-ca, 0, -sa)),
                     ([(0, 0, 1), (1, 0, 1), (1, 1, 1), (0, 1, 1)], (-sa, 0, ca)), ([(0, 0, 0), (1, 0, 0), (1, 1, 0), (0, 1, 0)], (sa, 0, -ca))]
            for keys, want in faces:
                gx, gy = cell % 8, cell // 8; cell += 1
                a0, b0 = gx / 8 + 0.01, gy / 8 + 0.01; d = 1 / 8 - 0.02
                uvs = [fresh_uv(a0, b0 * 0.5), fresh_uv(a0 + d, b0 * 0.5), fresh_uv(a0 + d, (b0 + d) * 0.5), fresh_uv(a0, (b0 + d) * 0.5)]
                p.face([c[k] for k in keys], uvs, want=want)
        # the block under the spear's butt: a piece of the broken top, lying on the tipped slab; its top is parallel
        # to the slab and ends 2 mm under the butt's lowest point
        bx0, bx1, bz0, bz1 = BLOCK
        hb = BUTT[1] - 0.002 - top_y(BUTT[2])
        def bc(i, j, k):
            x = (bx0, bx1)[i]; z = (bz0, bz1)[k]
            if not j:                                                       # the foot spreads a little, unevenly
                x += (-0.012, 0.020)[i] * (1.0 if k else 0.6); z += (-0.018, 0.014)[k] * (1.0 if i else 0.5)
            return (x, top_y(z) + (hb if j else -0.004), z)
        c = {(i, j, k): bc(i, j, k) for i in (0, 1) for j in (0, 1) for k in (0, 1)}
        for keys, want in [([(0, 1, 0), (1, 1, 0), (1, 1, 1), (0, 1, 1)], (0, 1, 0)),
                           ([(1, 0, 0), (1, 1, 0), (1, 1, 1), (1, 0, 1)], (1, 0, 0)), ([(0, 0, 0), (0, 1, 0), (0, 1, 1), (0, 0, 1)], (-1, 0, 0)),
                           ([(0, 0, 1), (1, 0, 1), (1, 1, 1), (0, 1, 1)], (0, 0, 1)), ([(0, 0, 0), (1, 0, 0), (1, 1, 0), (0, 1, 0)], (0, 0, -1))]:
            gx, gy = cell % 8, cell // 8; cell += 1
            a0, b0 = gx / 8 + 0.01, gy / 8 + 0.01; d = 1 / 8 - 0.02
            uvs = [fresh_uv(a0, b0 * 0.5), fresh_uv(a0 + d, b0 * 0.5), fresh_uv(a0 + d, (b0 + d) * 0.5), fresh_uv(a0, (b0 + d) * 0.5)]
            p.face([c[k] for k in keys], uvs, want=want)
        return p

    def part_sand():
        import dims as D
        L = D.HALL_L; W = D.HALL_W
        p = Part('sand', (3.6, L), maps=(2048, 1024), wrap=True); p.maps_of = 'floor'
        rng = random.Random(SEED + 9)
        step = 0.49; nseg = int(round(L / step)); step = L / nseg
        def uv(pt):
            # follow-up 5: the floor map at the point's own place. The map is sand for sure from 2.75 m out and
            # feathered before it, so the bank's thin toe shows what the slabs under it show and ends on no line.
            return (pt[0] / W + 0.5, (L / 2 - pt[2]) / D.FLOOR_TILE_L)
        for side in (-1, 1):
            rows = []
            ph = rng.uniform(0, 6.28)
            for i in range(nseg + 1):
                z = L / 2 - i * step
                # deeper in the bays between the plinths, thinner where a pillar stands
                bay = 0.5 + 0.5 * math.cos(2 * math.pi * ((L / 2 - z) - 0.15 - 1.75) / 3.5)
                # LOOK: the sand lies deep at the walls and spills past the plinths' inner edge (2.65 m) into the aisle
                # follow-up 4: banked against the plinths' faces to about a third of their height, the toe in the aisle's edge
                wd = min(2.58, 1.95 + 0.35 * bay + 0.12 * math.sin(z * 1.7 + ph) + rng.uniform(-0.05, 0.05))
                # follow-up 5, by measure on LOOK (the colour's turn up the plinths' aisle faces): the sand stands
                # 0.05 to 0.2 m up them. Lower at the wall, and hollow across: steep at the wall, thin toward the aisle.
                ht = 0.16 + 0.26 * bay + 0.03 * math.sin(z * 2.3 + ph * 2) + rng.uniform(-0.015, 0.015)
                xw = side * W / 2
                rows.append([(xw, ht, z), (xw - side * wd * 0.30, ht * 0.72, z), (xw - side * wd * 0.55, ht * 0.46, z),
                             (xw - side * wd * 0.78, ht * 0.24, z), (xw - side * wd * 0.92, ht * 0.07, z), (xw - side * wd, -0.004, z)])
            for i in range(nseg):
                for j in range(5):
                    pts = [rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]]
                    def lm(pt):
                        a = abs(pt[0] - side * W / 2) / 2.6            # 0 at the wall, to about 1 at the drift's toe
                        u = (0.47 * min(a, 1.0)) if side < 0 else (1.0 - 0.47 * min(a, 1.0))
                        return (u, (L / 2 - pt[2]) / L)
                    p.face(pts, [uv(a) for a in pts], [lm(a) for a in pts], want=(0, 1, 0), smooth=True)
        # the cone under the crack: its place from the layout, its sand from the floor map's sandy side
        c = D.SAND_CONE['centre']; r = D.SAND_CONE['size'][0] / 2; h = D.SAND_CONE['size'][1]
        cx, cz = c[0], c[2] - D.ZC
        segs = 14
        for i in range(segs):
            a0, a1 = 2 * math.pi * i / segs, 2 * math.pi * (i + 1) / segs
            ring = lambda a, rr, y: (cx + rr * math.cos(a), y, cz + rr * math.sin(a))
            for (r0, y0, r1, y1) in ((r * 1.5, 0.004, r * 0.6, h * 0.45), (r * 0.6, h * 0.45, 0.0, h)):
                pts = [ring(a0, r0, y0), ring(a1, r0, y0), ring(a1, r1, y1), ring(a0, r1, y1)] if r1 > 0 else [ring(a0, r0, y0), ring(a1, r0, y0), (cx, y1, cz)]
                def cuv(pt):
                    return ((4.0 + (pt[0] - cx)) / W + 0.5, (L / 2 - pt[2]) / D.FLOOR_TILE_L)
                def clm(pt):
                    return (0.5 + (pt[0] - cx) / (r * 3) * 0.024, 0.004 + ((pt[2] - cz) / (r * 3) + 0.5) * 0.02)
                p.face(pts, [cuv(a) for a in pts], [clm(a) for a in pts], want=(0, 1, 0), smooth=True)
        return p

    def part_cobweb():
        """Two ragged sheets of web, hung from under a pillar's bell toward the heads of the two kings beside it.
        In the pillar's own frame (y from the floor, +x to the aisle). The sheet has no chart of its own in the baked
        light: it reads its pillar's, at the aisle side of the drum and at its own height (light_from)."""
        import dims as D
        p = Part('cobweb', None, maps=(1024, 512)); p.maps_of = 'cobweb'; p.alpha = True; p.light_from = 'pillar'
        prof = D.pillar_profile()[1:]; sl = D.profile_lengths(prof); tot = sl[-1]
        def v_of(hm):
            for i in range(3, len(prof) - 1):
                (r0, h0, _), (r1, h1, _) = prof[i], prof[i + 1]
                if h1 > h0 and h0 - 1e-9 <= hm <= h1 + 1e-9:
                    return (sl[i] + (sl[i + 1] - sl[i]) * (hm - h0) / (h1 - h0)) / tot
            return 0.6
        nu, nv = 6, 4
        for half, sgn in ((0, 1.0), (1, -1.0)):
            top_h = D.H_TOPB + 0.20; far_h = top_h - (0.95 if half == 0 else 0.78); span = 1.25 if half == 0 else 1.15
            drop = 1.55 if half == 0 else 1.25
            def pt(a, b):
                z = sgn * (0.22 + a * (span - 0.22))
                sag = 0.20 * math.sin(math.pi * a)                       # the top line hangs like a rope
                y = top_h + (far_h - top_h) * a - sag - b * drop * (0.55 + 0.45 * math.sin(math.pi * (0.15 + 0.7 * a)))
                x = 0.50 + 0.06 * a + 0.18 * math.sin(math.pi * a) * (0.3 + b) + 0.05 * b
                return (x, y, z)
            for i in range(nu):
                for j in range(nv):
                    a0, a1, b0, b1 = i / nu, (i + 1) / nu, j / nv, (j + 1) / nv
                    pts = [pt(a0, b0), pt(a1, b0), pt(a1, b1), pt(a0, b1)]
                    uvs = [((half + a) * 0.5, 1 - b) for a, b in ((a0, b0), (a1, b0), (a1, b1), (a0, b1))]
                    uv2 = [(0.5 - sgn * 0.09, min(0.97, v_of(max(1.3, q[1])))) for q in pts]
                    p.face(pts, uvs, uv2, want=(1, 0, 0), smooth=True)
        return p

    return {'plinth_broken': part_plinth_broken, 'sand': part_sand, 'cobweb': part_cobweb}


def placements(D):
    P = [('Sand in drifts along both sides and the cone under the crack', 'sand', (0, D.FLOOR_Y, D.ZC), 0)]
    # cobwebs between kings and pillars (S08, LOOK): at the pillars that have a king on both sides (2 to 8), not at all of them
    skip = {'left 5', 'right 4', 'right 7', 'left 8'}
    for name, x, z in D.PILLARS:
        tag = ' '.join(name.replace(',', '').split()[-2:])
        n = int(tag.split()[-1])
        if 2 <= n <= 8 and tag not in skip:
            P.append((f'Cobwebs at pillar, {tag}', 'cobweb', (x, D.PILLAR_BASE_Y, z), 0 if x < 0 else 180))
    return P
