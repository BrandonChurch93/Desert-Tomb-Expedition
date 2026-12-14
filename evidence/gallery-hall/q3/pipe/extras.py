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
import json, math, os, random
from mathutils import Vector

SEED = 1922
# Follow-ups 6 and 7: King 3 bears on this plinth (kit/sheets/gallery.md: he leans "against its pillar on a broken
# plinth, as S08 shows it"). His own numbers are read from king3_footing.json, which take_king3_footing.py takes from
# his manifest on agent/king3-mpfb: the plane of both soles and the point of the spear's butt, in the world. The king
# is not moved: the stone comes to him. In S08 the plinth is broken into several blocks, tipped and at other heights,
# with chunks and rubble on the floor before it. Here: the top course on the far side of the break has tipped as one
# block with the soles' plane and bears both soles; the course under it is two blocks, stepped; on the pillar's side
# the plinth stands to its full height with a broken face; before it, toward the aisle, lie a fallen block, a low
# block and rubble. While the butt of the spear stands off the soles' plane (0.10 m at de37ed9) a thicker broken block
# of the same tipped course bears it; when his footing brings the butt into the plane, that block goes and the
# butt meets the block that bears the soles.
PLACE = (-3.45, -3.15, -82.4)
_F = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'king3_footing.json')))
_pw = _F['plane_of_both_soles_world']; _n = _pw['normal']; _pp = _pw['point']
SLAB_SLOPE = _n[2] / _n[1]                    # dy/dz of the soles' plane, with its sign: y falls toward +z
SLAB_SX = _n[0] / _n[1]
# the stone lies under the lowest vertex of the soles (his plane is fitted through them: the largest distance from it
# is in his manifest) and 1.5 mm more
SLAB_A = (_pp[1] - PLACE[1]) + SLAB_SLOPE * (_pp[2] - PLACE[2]) + SLAB_SX * (_pp[0] - PLACE[0]) - _F['largest_distance_from_plane_m'] - 0.0010      # follow-up 9: 1.0 mm (was 1.5): his sole points then stand 0.001 to 0.007 m over the stone
BUTT = tuple(_F['spear_butt_world'][i] - PLACE[i] for i in range(3))     # the spear's butt in the plinth's own space


def plane_y(x, z):
    """The tipped top under the soles (the plinth's own space)."""
    return SLAB_A - SLAB_SLOPE * z - SLAB_SX * x


BUTT_OFF = BUTT[1] - 0.0015 - plane_y(BUTT[0], BUTT[2])          # how far the butt stands off the stone of the soles
ZH = (SLAB_A - 0.35) / SLAB_SLOPE             # where the tipped block's top meets the layout's flat top (z about -0.02)
ZJ = ZH + 0.05                                 # follow-up 9: the tipped block runs 0.05 m past that line, so the pillar-side sole's last vertex (it lay 1.0 mm inside the flat top) has the tipped stone under it
FRESH = (1.66, 0.02, 1.2, 1.2)      # the free square of the plinth's chart: broken stone (x, y, w, h in metres)


def part_funcs(Part, inset, plinth_uv):
    S = 2.9

    def fresh_uv(a, b):
        """a, b in 0..1 across the fresh-stone square of the plinth's chart."""
        uv = ((FRESH[0] + a * FRESH[2]) / S, (FRESH[1] + b * FRESH[3]) / S)
        return uv

    def part_plinth_broken():
        p = Part('plinth_broken', (S, S)); p.maps_of = 'plinth'
        y0 = -0.35
        rng = random.Random(SEED + 3)
        faces = []                                      # (grid of points, normal wanted, kind): kind 'top' reads the plinth's dressed top, 'fresh' a rect of broken stone

        def jig(pt, amp):
            """A point's own small shift, the same from whichever face it is reached: edges stay closed."""
            r = random.Random(hash((round(pt[0], 4), round(pt[1], 4), round(pt[2], 4), SEED)))
            return (pt[0] + r.uniform(-amp, amp), pt[1] + r.uniform(-amp, amp), pt[2] + r.uniform(-amp, amp))

        def block(c, tops=None, amp=0.016, n=5, skip=(), top_kind='fresh', top_fn=None, rough=0.032):      # follow-up 11: 0.045 stood the break's triangles 22 degrees (median) off their face: crumpled, not broken
            """c[(i, j, k)]: eight corners (i across x, j up, k along z). Each face is a grid of n by n, its points
            shifted by jig; points of the top keep to top_fn(x, z) if given. skip: faces left out (hidden ones)."""
            F = {'+y': ([(0, 1, 0), (1, 1, 0), (1, 1, 1), (0, 1, 1)], (0, 1, 0)), '+x': ([(1, 0, 0), (1, 0, 1), (1, 1, 1), (1, 1, 0)], (1, 0, 0)),
                 '-x': ([(0, 0, 0), (0, 0, 1), (0, 1, 1), (0, 1, 0)], (-1, 0, 0)), '+z': ([(0, 0, 1), (1, 0, 1), (1, 1, 1), (0, 1, 1)], (0, 0, 1)),
                 '-z': ([(0, 0, 0), (1, 0, 0), (1, 1, 0), (0, 1, 0)], (0, 0, -1))}
            for name, (keys, want) in F.items():
                if name in skip:
                    continue
                q = [Vector(c[k]) for k in keys]; grid = []
                for a in range(n + 1):
                    row = []
                    for b in range(n + 1):
                        u, v = a / n, b / n
                        pt = (q[0] * (1 - u) + q[1] * u) * (1 - v) + (q[3] * (1 - u) + q[2] * u) * v
                        on_top = name == '+y' or (keys[2][1] == 1 and v == 1.0)        # the face's last row is its top edge
                        on_floor = name != '+y' and v == 0.0 and abs(pt.y - y0) < 1e-6
                        pj = jig(tuple(pt), amp)
                        if 0 < a < n and 0 < b < n and not (name == '+y' and top_fn is not None):
                            # a point within a break face: knocked in or out along the face, each on its own (the edges stay closed)
                            k = rng.uniform(-rough, rough * 0.35)
                            pj = (pj[0] + want[0] * k, pj[1] + want[1] * k, pj[2] + want[2] * k)
                        if on_floor:
                            pj = (pj[0], y0, pj[2])
                        if on_top and top_fn is not None:
                            pj = (pj[0], top_fn(pj[0], pj[2]), pj[2])
                        row.append(pj)
                    grid.append(row)
                faces.append((grid, want, top_kind if name == '+y' else 'fresh'))

        def hexa(xa, xb, za, zb, bot, top, lean=(0.0, 0.0), jit=0.0):
            """Corners of a block: bot and top are heights or functions of (x, z); lean shifts the top in x and z."""
            c = {}
            for i, x in enumerate((xa, xb)):
                for k, z in enumerate((za, zb)):
                    jx, jz = rng.uniform(-jit, jit), rng.uniform(-jit, jit)
                    yb = bot(x, z) if callable(bot) else bot; yt = top(x, z) if callable(top) else top
                    c[(i, 0, k)] = (x + jx, yb, z + jz); c[(i, 1, k)] = (x + jx + lean[0], yt, z + jz + lean[1])
            return c

        raised = BUTT_OFF > 0.012                       # the butt stands off the soles' plane: a thicker block bears it
        xs = BUTT[0] - 0.050 if raised else max(0.21, BUTT[0] + 0.10)        # the aisle edge of the block under the soles (and, once it lies in their plane, under the butt)
        # 1. the top course past the break, tipped with the soles' plane: it bears both soles (and the butt, once it lies in the plane)
        # (cracked across between the two soles: two blocks of one course, the far one shorter and thinner)
        block(hexa(-0.80, xs, -0.262, ZJ, lambda x, z: plane_y(x, z) - 0.25, plane_y), amp=0.012, top_kind='top', top_fn=plane_y, rough=0.020)
        block(hexa(-0.80, xs - 0.09, -0.60, -0.280, lambda x, z: plane_y(x, z) - 0.21, plane_y), amp=0.012, top_kind='top', top_fn=plane_y, rough=0.020)
        if raised:
            # 1b. a taller broken block beside it, standing on the floor: its top parallel to the soles' plane, under the butt
            off = BUTT_OFF - 0.0005
            block(hexa(xs + 0.024, xs + 0.35, -0.44, -0.005, y0, lambda x, z: plane_y(x, z) + off, jit=0.0),
                  amp=0.006, top_fn=lambda x, z: plane_y(x, z) + off)
            # 1c. and the lower piece beside it, toward the far end
            block(hexa(xs + 0.024, xs + 0.26, -0.60, -0.455, y0, lambda x, z: plane_y(x, z) - 0.075, jit=0.008), amp=0.012)
        # 2. the course under it: two blocks, stepped, their tops under the tipped block
        block(hexa(-0.80, -0.04, -0.60, -0.31, y0, lambda x, z: plane_y(x, z) - 0.205, jit=0.0), amp=0.014, skip=('+y', '+z'))
        block(hexa(-0.80, 0.11, -0.31, ZJ, y0, lambda x, z: plane_y(x, z) - 0.245, jit=0.0), amp=0.014, skip=('+y', '+z'))
        # 3. the pillar's side: the plinth to its full height, its face to the aisle broken away
        c = hexa(-0.80, 0.30, ZJ, 0.60, y0, 0.35); c[(1, 1, 0)] = (0.20, 0.35, ZJ); c[(1, 0, 0)] = (0.36, y0, ZJ); c[(1, 0, 1)] = (0.42, y0, 0.60)
        block(c, amp=0.014, top_kind='top', top_fn=lambda x, z: 0.35)
        # 4. before it, toward the aisle: a low block that has kept its place, and a block of the top that fell and leans there
        block(hexa(0.40, 0.70, 0.12, 0.58, y0, lambda x, z: -0.02 - 0.10 * (x - 0.40), jit=0.02), amp=0.016)
        block(hexa(xs + 0.36 if raised else 0.26, 0.82, -0.56, 0.02, y0, lambda x, z: 0.10 - 0.52 * (x - 0.26) + 0.10 * (z + 0.3), lean=(-0.05, 0.0), jit=0.025), amp=0.018)
        # 5. chunks and rubble on the floor before the plinth (x to 1.60 at most: the walker's path stays clear)
        lumps = [(1.02, 0.38, 0.34, 0.24, 0.30), (1.24, -0.16, 0.26, 0.17, 0.22), (1.00, -0.50, 0.22, 0.14, 0.26), (1.46, 0.20, 0.16, 0.11, 0.15),
                 (1.34, -0.60, 0.13, 0.09, 0.12), (0.92, 0.05, 0.15, 0.10, 0.13), (1.12, 0.62, 0.11, 0.07, 0.10), (1.40, -0.30, 0.09, 0.06, 0.08),
                 (0.88, -0.24, 0.10, 0.07, 0.09), (1.22, 0.14, 0.07, 0.05, 0.07), (1.50, -0.05, 0.06, 0.04, 0.06)]             # x, z, size x, size y, size z
        # follow-up 12: the lumps stood on the floor under the bank and showed thin slivers with dark under-edges. The five
        # smallest are out; the others are lifted onto the sand (0.07 m at 1.0 m before the plinth's middle, none from 1.4 m).
        # follow-up 13: three of the five still showed dark under-edges: where a lump stands in the sand its sides' few light
        # texels lie half under the sand and are dark. Only the large block (0.34 m), which reads as stone, stays.
        for (cx, cz, sx, sy, sz) in [l for l in lumps if l[3] >= 0.20]:
            y0l = y0 + 0.07 * max(0.0, min(1.0, (1.4 - cx) / 0.4))
            turn = rng.uniform(0, math.pi); ca, sa = math.cos(turn), math.sin(turn)
            c = {}
            for i in (0, 1):
                for k in (0, 1):
                    lx = (i - 0.5) * sx * rng.uniform(0.8, 1.15); lz = (k - 0.5) * sz * rng.uniform(0.8, 1.15)
                    px, pz = cx + lx * ca - lz * sa, cz + lx * sa + lz * ca
                    c[(i, 0, k)] = (px, y0l, pz); c[(i, 1, k)] = (cx + (px - cx) * 0.78, y0l + sy * rng.uniform(0.7, 1.0), cz + (pz - cz) * 0.78)
            block(c, amp=min(0.012, sx * 0.07), n=3, rough=min(0.014, sx * 0.06))
        # the faces of broken stone: each in a rect of its own of the fresh square, packed in shelves at one scale
        def size(grid):
            a = (Vector(grid[-1][0]) - Vector(grid[0][0])).length; b = (Vector(grid[0][-1]) - Vector(grid[0][0])).length
            return max(a, 0.02), max(b, 0.02)
        fresh = [(i, size(g)) for i, (g, w, kind) in enumerate(faces) if kind == 'fresh']
        pad = 0.012
        # follow-up 9: the break faces read soft at close range: packed side by side they had 0.20 to 0.60 of the map's
        # scale. Each face now takes the fresh square at the map's full scale (353 px to the metre) at a place of its
        # own; faces may lie over one another in the map, which is one broken stone (the light's UV set stays apart).
        rects = {}; scale = 1.0
        for i, (a_, b_) in fresh:
            sc = min(1.0, (FRESH[2] - 2 * pad) / a_, (FRESH[3] - 2 * pad) / b_); scale = min(scale, sc)
            wq, hq = a_ * sc, b_ * sc
            rects[i] = (rng.uniform(pad, FRESH[2] - pad - wq), rng.uniform(pad, FRESH[3] - pad - hq), wq, hq)
        p.fresh_scale = scale
        # follow-up 11: the light's own chart. Until now the second coordinates were the first ones, so every break face
        # lay in the one fresh square of the light's sheet too: by measure_break.py 275 of the part's 576 texels lay under
        # triangles more than 30 degrees apart (up to 16 under one), and the sides read blotched black and white. Each
        # break face now has a rectangle of its own in the light's chart, no two over one another, 1.3 texels of the
        # sheet (66 mm each) clear on every side; the dressed tops and the soles' seats share one rectangle, laid out in plan.
        TEX = 0.07; PADL = 0.09
        lm_items = [('top', 1.6, 1.2)] + [(i, max(a_, TEX), max(b_, TEX)) for i, (a_, b_) in fresh]
        order = sorted(range(len(lm_items)), key=lambda k: -lm_items[k][2])
        SL = 3.0
        while True:
            x = y = row_h = 0.0; lm_rects = {}; ok = True
            for k in order:
                key, w_, h_ = lm_items[k]; w2, h2 = w_ + 2 * PADL, h_ + 2 * PADL
                if x + w2 > SL:
                    x = 0.0; y += row_h; row_h = 0.0
                if y + h2 > SL or w2 > SL:
                    ok = False; break
                lm_rects[key] = (x + PADL, y + PADL, w_, h_); x += w2; row_h = max(row_h, h2)
            if ok:
                break
            SL += 0.1
        p.lm_size = (SL, SL); p.lm_faces = len(lm_items)
        tx, ty, _, _ = lm_rects['top']
        top_lm = lambda q: ((tx + q[0] + 0.8) / SL, (ty + q[2] + 0.6) / SL)
        p.top_lm = top_lm
        for i, (grid, want, kind) in enumerate(faces):
            n = len(grid) - 1
            for a in range(n):
                for b in range(n):
                    pts = [grid[a][b], grid[a + 1][b], grid[a + 1][b + 1], grid[a][b + 1]]
                    if kind == 'top':
                        pairs = [plinth_uv(Vector((q[0], 0.35, q[2])), Vector((0, 1, 0))) for q in pts]; uvs = [u for u, _ in pairs]
                        lms = [top_lm(q) for q in pts]
                    else:
                        rx, ry, rw, rh = rects[i]
                        uvs = [((FRESH[0] + rx + rw * u / n) / S, (FRESH[1] + ry + rh * v / n) / S) for (u, v) in ((a, b), (a + 1, b), (a + 1, b + 1), (a, b + 1))]
                        lx, ly, lw, lh = lm_rects[i]
                        lms = [((lx + lw * u / n) / SL, (ly + lh * v / n) / SL) for (u, v) in ((a, b), (a + 1, b), (a + 1, b + 1), (a, b + 1))]
                    sm = kind != 'top'                  # follow-up 11: a break face is shaded as one face (its arrises stay sharp, 40 degrees)
                    p.face([pts[0], pts[1], pts[2]], [uvs[0], uvs[1], uvs[2]], [lms[0], lms[1], lms[2]], want=want, smooth=sm)
                    p.face([pts[0], pts[2], pts[3]], [uvs[0], uvs[2], uvs[3]], [lms[0], lms[2], lms[3]], want=want, smooth=sm)
        # follow-up 9: a seat for each sole. His soles are not flat (their vertices stand up to 15 mm over the plane fitted
        # through them): under each sole the stone is cut to it, a low pad of the block's own top, 2 mm under the lowest
        # sole vertex near each of its points (king3_soles.json, written by measure_king3_contact.py --dump-soles).
        sp = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'king3_soles.json')
        p.seat_triangles = 0
        if os.path.exists(sp):
            SV = [(v[0] - PLACE[0], v[1] - PLACE[1], v[2] - PLACE[2]) for v in json.load(open(sp))['sole_vertices_world']]
            from mathutils.geometry import delaunay_2d_cdt
            for sel in (lambda v: v[2] >= -0.265, lambda v: v[2] < -0.265):          # the sole on the pillar's side, the sole away from it
                G = [v for v in SV if sel(v)]
                if len(G) < 3:
                    continue
                vc, _, tris, orig, _, _ = delaunay_2d_cdt([Vector((v[0], v[2])) for v in G], [], [], 0, 1e-5)
                # the stone 3 mm under each sole vertex, straight under it (the lowest where several stand over one place)
                node = [(c[0], min(G[o][1] for o in og) - 0.003, c[1]) for c, og in zip(vc, orig)]
                cx = sum(n[0] for n in node) / len(node); cz = sum(n[2] for n in node) / len(node)
                uvn = lambda q: plinth_uv(Vector((q[0], 0.35, q[2])), Vector((0, 1, 0)))[0]
                count = {}
                for t in tris:
                    pts = [node[i] for i in t]
                    p.face(pts, [uvn(q) for q in pts], [top_lm(q) for q in pts], want=(0, 1, 0)); p.seat_triangles += 1
                    for e in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])):
                        count[tuple(sorted(e))] = count.get(tuple(sorted(e)), 0) + 1
                for (i, j), c in count.items():
                    if c != 1:
                        continue                                                  # the pad's rim: a skirt 15 mm outward, down into the block's top
                    out = []
                    for q in (node[i], node[j]):
                        dx, dz = q[0] - cx, q[2] - cz; l = math.hypot(dx, dz) or 1.0
                        x, z = q[0] + dx / l * 0.015, q[2] + dz / l * 0.015
                        out.append((x, plane_y(x, z) - 0.004, z))
                    quad = [node[i], node[j], out[1], out[0]]
                    p.face([quad[0], quad[1], quad[2]], [uvn(q) for q in quad[:3]], [top_lm(q) for q in quad[:3]], want=(0, 1, 0))
                    p.face([quad[0], quad[2], quad[3]], [uvn(quad[0]), uvn(quad[2]), uvn(quad[3])], [top_lm(quad[0]), top_lm(quad[2]), top_lm(quad[3])], want=(0, 1, 0)); p.seat_triangles += 2
        return p

    def part_sand():
        import dims as D
        L = D.HALL_L; W = D.HALL_W
        p = Part('sand', (4.4, L), maps=(2048, 1024), wrap=True); p.maps_of = 'floor'      # follow-up 11: 4.4 (was 3.6): the wider bank at the sheet's own scale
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
                # follow-up 11: the wider bank. The bank as it stood keeps its shape to its old toe, which now stands 0.035 to
                # 0.065 m thick, and from there a thin apron runs 0.38 to 0.70 m further into the aisle (3.10 m from the wall
                # at most; the walker's middle stays clear). The light's chart is laid out to 3.15 m, so every texel it reads is baked.
                wd2 = min(3.10, wd + 0.38 + 0.22 * bay + 0.10 * math.sin(z * 1.1 + ph))
                # follow-up 5, by measure on LOOK (the colour's turn up the plinths' aisle faces): the sand stands
                # 0.05 to 0.2 m up them. Lower at the wall, and hollow across: steep at the wall, thin toward the aisle.
                ht = 0.16 + 0.26 * bay + 0.03 * math.sin(z * 2.3 + ph * 2) + rng.uniform(-0.015, 0.015)
                xw = side * W / 2
                # follow-up 10, beside LOOK: the sand stands about a third up the plinths' aisle faces. Only the heights change:
                # the bank's light sheet is laid out by the distance from the wall, and a wider bank reads texels that no
                # bake has written (a first take widened it and showed a dark rim at the toe)
                ht = ht + 0.04 * bay
                ht = ht * 1.2      # follow-up 12: a fifth higher; beside LOOK the bank lay lower
                f1, f2, f3, f4 = 0.72 + 0.08 * bay, 0.46 + 0.20 * bay, 0.24 + 0.26 * bay, 0.07 + 0.13 * bay
                rows.append([(xw, ht, z), (xw - side * wd * 0.30, ht * f1, z), (xw - side * wd * 0.55, ht * f2, z),
                             (xw - side * wd * 0.78, ht * f3, z), (xw - side * wd * 0.92, ht * f4, z), (xw - side * wd, 0.035 + 0.03 * bay, z), (xw - side * wd2, -0.004, z)])
            # follow-up 10: banked against the columns' feet: within 0.45 m of a drum the sand stands up to 0.12 m higher
            for r_ in rows:
                for k_, q in enumerate(r_[:-1]):
                    dmin = min(math.hypot(q[0] - px, q[2] - (pz - D.ZC)) for _, px, pz in D.PILLARS if px * side > 0)
                    r_[k_] = (q[0], q[1] + 0.12 * max(0.0, min(1.0, 1 - (dmin - 0.45) / 0.45)), q[2])
            for i in range(nseg):
                for j in range(6):
                    pts = [rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]]
                    def lm(pt):
                        a = abs(pt[0] - side * W / 2) / 3.15           # 0 at the wall, to about 1 at the drift's toe (follow-up 11: 3.15 m, was 2.6)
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
            # follow-up 10: King 3's builder measured the sheet at pillar left 3 crossing his king's face from the aisle
            # ([-3.2995, -0.1855, -81.824], 0.243 m before the face). The sheets hang high now, from under the bell toward
            # the crowns' tops, and their lowest edge stays 4.0 m over the floor (y +0.50) or more, over every face
            # (check_cobwebs.py); toward the far end they draw back from the aisle, to the line of the crowns.
            top_h = D.H_TOPB + 0.20; far_h = top_h - (0.20 if half == 0 else 0.16); span = 1.45 if half == 0 else 1.05
            drop = 0.26 if half == 0 else 0.22
            def pt(a, b):
                z = sgn * (0.22 + a * (span - 0.22))
                sag = 0.09 * math.sin(math.pi * a)                       # the top line hangs like a rope
                y = top_h + (far_h - top_h) * a - sag - b * drop * (0.55 + 0.45 * math.sin(math.pi * (0.15 + 0.7 * a)))
                x = 0.50 - 0.15 * a + 0.10 * math.sin(math.pi * a) * (0.3 + b) + 0.03 * b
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
