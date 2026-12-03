"""Numbers of the hall of Area 7, shared by the Blender scripts and the map painter.

Pure Python (no bpy, no numpy): imported by build_hall.py inside Blender and by paint_maps.py
outside it. World axes as in world/layout.json: x across the hall, y up, z along it (the hall
runs toward -z). Sizes and places come from world/layout.json (read here, never copied by hand);
the splits the layout does not give (the pillar's bands, the capital, the wall's bands) come from
measure_table.md, which measure.py makes from LOOK and S08.
"""
import json, math, os

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..', '..'))
LAYOUT = json.load(open(os.path.join(REPO, 'world', 'layout.json')))
A7 = [a for a in LAYOUT['areas'] if a['id'] == '7'][0]
SOL = {s['name']: s for s in A7['solids']}

X0, Y0, Z1 = A7['bounds']['min']          # -4.4, -3.5, -104.5
X1, Y1, Z0 = A7['bounds']['max']          # +4.4, +3.0, -70.2
HALL_W, HALL_L, HALL_H = X1 - X0, Z0 - Z1, Y1 - Y0
ZC = (Z0 + Z1) / 2
FLOOR_Y, CEIL_Y = Y0, Y1

_p = [s for s in A7['solids'] if s['kind'] == 'pillar']
PILLARS = [(s['name'], s['centre'][0], s['centre'][2]) for s in _p]
PILLAR_D, PILLAR_H = _p[0]['size'][0], _p[0]['size'][1]
PILLAR_BASE_Y = _p[0]['centre'][1] - PILLAR_H / 2
PILLAR_TOP_Y = PILLAR_BASE_Y + PILLAR_H
_q = [s for s in A7['solids'] if s['kind'] == 'plinth']
PLINTHS = [(s['name'], s['centre'][0], s['centre'][1], s['centre'][2]) for s in _q]
PLINTH_SIZE = _q[0]['size']
BROKEN_PLINTH = 'Plinth, left 3'
_t = [s for s in A7['solids'] if s['name'].startswith('Wall torch')]
TORCHES = [(s['name'], s['centre'][0], s['centre'][1], s['centre'][2]) for s in _t]
TORCH_SIZE = _t[0]['size']
FIRES = [(f['name'], f['p']) for f in A7['fires']]
LOOK_LIT = ['Wall torch on pillar, left 2', 'Wall torch on pillar, left 3', 'Wall torch on pillar, left 4',
            'Wall torch on pillar, right 2', 'Wall torch on pillar, right 3', 'Wall torch on pillar, right 4']
BEAMS = [SOL['Beam along the left side'], SOL['Beam along the right side']]
BEAM_UNDER_Y = BEAMS[0]['centre'][1] - BEAMS[0]['size'][1] / 2          # +2.0
BEAM_INNER_X = abs(BEAMS[0]['centre'][0]) - BEAMS[0]['size'][0] / 2     # 2.0
CEIL = SOL['Star ceiling between the beams']
DOOR_END = [o for o in A7['openings'] if o['leads_to'] == '8'][0]
SAND_CONE = SOL['Sand cone under the ceiling crack']
CAMERAS = {c['picture']: c for c in A7['cameras']}

# ---- the pillar, split by measure_table.md -----------------------------------------------
# Pictured pillar (LOOK, pillars 2 and 3; S08 pillar 3), in metres at its own scale: foot disc to
# about 0.15, painted base band to 1.40, gold shaft to 4.45-4.85, painted top band to about 5.6,
# painted bell to 6.2-6.5, gold lip to 6.7 (S08) / 7.2 (LOOK), then the beam. As fractions of the
# pictured height and laid on the layout's 5.5 m:
PILLAR_FRAC = {'foot': 0.022, 'base_band': 0.195, 'shaft': 0.650, 'top_band': 0.800, 'bell_paint': 0.915, 'lip': 0.965}
R = PILLAR_D / 2
FOOT_R = 0.66            # the gold disc under the drum: about 1.45 x the shaft across in LOOK
BELL_R = 0.84            # the bell's rim: about 1.9 x the shaft across in LOOK (pillar 3)
ABACUS_R = 0.60
H = PILLAR_H
H_FOOT = PILLAR_FRAC['foot'] * H          # 0.12
H_BASE = PILLAR_FRAC['base_band'] * H     # 1.07
H_SHAFT = PILLAR_FRAC['shaft'] * H        # 3.58
H_TOPB = PILLAR_FRAC['top_band'] * H      # 4.40
H_BELLP = PILLAR_FRAC['bell_paint'] * H   # 5.03
H_LIP = PILLAR_FRAC['lip'] * H            # 5.31
CHEVRONS_ROUND = 6       # 2.5 to 3 across the half drum in view (LOOK, pillar 2)
CHEVRON_STRIPES = 5      # red, blue, green ... nested, parted by gold lines
PETALS_ROUND = 8         # the bell's pointed leaves


def pillar_profile():
    """(radius, height) pairs from the floor up; smooth except where 'sharp' is set."""
    pts = [(0.0, 0.0, 1), (FOOT_R - 0.03, 0.0, 1), (FOOT_R, 0.03, 0), (FOOT_R, H_FOOT - 0.03, 0), (FOOT_R - 0.04, H_FOOT, 1)]
    # the drum draws in a little at its foot, as a papyrus shaft does
    pts += [(R - 0.035, H_FOOT, 1), (R - 0.012, H_FOOT + 0.25, 0), (R, H_FOOT + 0.55, 0)]
    pts += [(R, H_BASE - 0.11, 1), (R + 0.012, H_BASE - 0.10, 1), (R + 0.012, H_BASE, 1), (R, H_BASE + 0.005, 1)]
    n = 6
    for i in range(1, n + 1):
        pts.append((R, H_BASE + (H_SHAFT - H_BASE) * i / n, 1 if i == n else 0))
    pts += [(R + 0.015, H_SHAFT + 0.005, 1), (R + 0.015, H_SHAFT + 0.09, 1), (R + 0.004, H_SHAFT + 0.095, 1),
            (R + 0.004, H_TOPB - 0.25, 1), (R + 0.014, H_TOPB - 0.245, 1), (R + 0.014, H_TOPB, 1)]
    m = 12
    for i in range(1, m + 1):
        t = i / m
        pts.append((R + 0.01 + (BELL_R - R - 0.01) * (t ** 2.3), H_TOPB + (H_LIP - 0.06 - H_TOPB) * t, 1 if i == m else 0))
    pts += [(BELL_R + 0.012, H_LIP - 0.03, 0), (BELL_R, H_LIP, 1), (ABACUS_R, H_LIP, 1), (ABACUS_R, H, 1)]
    return pts


def profile_lengths(pts):
    s = [0.0]
    for (r0, h0, _), (r1, h1, _) in zip(pts[:-1], pts[1:]):
        s.append(s[-1] + math.hypot(r1 - r0, h1 - h0))
    return s


def height_to_v(h):
    """v (0 at the floor, 1 at the top) on the pillar's map for a height on the drum's outside."""
    pts = pillar_profile(); s = profile_lengths(pts); tot = s[-1]
    best = None
    for i in range(2, len(pts) - 1):
        (r0, h0, _), (r1, h1, _) = pts[i], pts[i + 1]
        if h1 > h0 and h0 <= h <= h1:
            best = (s[i] + (s[i + 1] - s[i]) * (h - h0) / (h1 - h0)) / tot
            break
    return best if best is not None else (0.0 if h <= 0 else 1.0)


# ---- the wall, floor, beams (measure_table.md; the picture's wall is taller than 5.5 m, so its
# bands are laid by fraction of the wall under the beam) -------------------------------------
WALL_H = BEAM_UNDER_Y - FLOOR_Y            # 5.5 m shows under the beam; the layout's wall is 6.8 m high behind it
WALL_DADO = 1.42                           # dark red to here (LOOK left edge, S08 left: red to 1.68 with the bands)
WALL_BAND_TOP = 1.68                       # green and gold bands
WALL_FRIEZE = 4.45                         # blue field with stars and figures to here, then the frieze of blocks
WALL_TILE_L = 3.5                          # one bay of painting, the pillars' step
SLAB_ALONG, SLAB_ACROSS = 0.70, 1.6        # floor slabs: 0.61-0.64 along (LOOK centre line); about 1.6 by 0.8 in the inventory
FLOOR_TILE_L = 3.5
UPRIGHT_PITCH, UPRIGHT_W = 0.11, 0.06      # beam inner face (S08, y 2.2 and 2.5: pitch 0.10-0.11 m)
UPRIGHT_Y0, UPRIGHT_Y1 = 0.14, 0.80        # above the beam's underside
BEAM_TILE_L = 3.5
CEIL_TILE = 4.0
HOLDER = {'name': 'Iron wall holder for the walker\'s torch, gallery, left wall by the key-room door',
          'p': [X0, FLOOR_Y + 1.35, -72.0]}
# The ceiling crack (S08 and LOOK: from the left part of the ceiling near the camera, running
# away and to the right, with one wide gap near the middle). Points (x, z), widths in m.
CRACK = [(-0.95, -78.6, 0.0), (-0.70, -79.3, 0.03), (-0.45, -79.6, 0.02), (-0.30, -80.6, 0.035), (0.05, -81.0, 0.03),
         (0.10, -82.0, 0.05), (0.30, -82.5, 0.04), (0.42, -83.6, 0.09), (0.20, -84.4, 0.12), (0.05, -85.0, 0.14),
         (0.22, -85.6, 0.10), (0.60, -86.2, 0.06), (0.75, -87.3, 0.04), (1.05, -87.9, 0.03), (1.20, -89.0, 0.02), (1.55, -89.8, 0.0)]
