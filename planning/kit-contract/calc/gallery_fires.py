# The manager's check behind C129 and C150 (Desert): which of the gallery's sixteen torches
# burn in the two pictures the look sample is judged beside, S08 and LOOK?
#
# How: the sixteen fire points of world/layout.json, area 7, are drawn through each picture's
# camera as the layout gives it (a pinhole camera: place, look-at point, vertical field of view,
# up +y). The flames in the picture are then found as white-hot areas (red 250 or more, green 240
# or more, blue 225 or more, of 255; lit gold is as bright but far less blue, and is left out).
# Each flame is given to the nearest fire point that it is not on the wall side of: a torch hangs
# on the aisle side of its pillar, so its flame cannot stand between the torch and the wall.
# A flame may stand up to TOL pixels to the wall side and still count (the layout's own figure
# for how far a fitted camera is out on average). A white-hot area that stands further to the
# wall side of its nearest fire point is set beside that point's pillar: if it falls on the
# pillar it is the pillar's lit gold, and it is listed as that, not as a flame.
#
# What this is not: a survey. Each camera is a fit to its picture, and far down the aisle two
# neighbouring fire points are drawn only a few pixels apart. The builder checks the lit torches
# in the scene (kit/02-SUBJECT.md says so).
#
# Usage, from the root of the Desert repo:
#   python3 gallery_fires.py [layout.json] [picture of S08] [picture of LOOK]
import json, math, sys
import numpy as np
from PIL import Image
from scipy import ndimage

LAYOUT = sys.argv[1] if len(sys.argv) > 1 else 'planning/kit-draft/world/layout.json'
PICS = {
    'P08': sys.argv[2] if len(sys.argv) > 2 else 'references/drafts/scene-round-3/Desert Tomb Expedition - SR3 08 Gallery of Kings C - 2720x1530.png',
    'LOOK': sys.argv[3] if len(sys.argv) > 3 else 'references/drafts/round-2/Desert Tomb Expedition - R2 1B - 2720x1530.png',
}
NAMES = {'P08': 'S08 (the layout calls its camera P08)', 'LOOK': 'LOOK'}
TOL = 14       # pixels: the larger of the two fits' mean errors, as the layout states them
MIN_AREA = 80  # pixels: smaller white-hot specks are left out
FAR = 150      # pixels: a flame further than this from every fire point is listed apart

L = json.load(open(LAYOUT))
area = [a for a in L['areas'] if str(a['id']) == '7'][0]
fires = area['fires']
pillars = {}
for sd in area['solids']:
    if sd['name'].startswith('Painted gilded pillar, '):
        pillars[sd['name'].replace('Painted gilded pillar, ', '')] = (abs(sd['centre'][0]) - sd['size'][0] / 2, abs(sd['centre'][0]) + sd['size'][0] / 2)
cams = {c['picture']: c for c in area['cameras']}

def norm(v):
    n = math.sqrt(sum(x * x for x in v)); return [x / n for x in v]
def cross(a, b): return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
def dot(a, b): return sum(a[i] * b[i] for i in range(3))

def project(cam, q, W, H):
    f = norm([cam['look_at'][i] - cam['p'][i] for i in range(3)])
    r = norm(cross(f, [0, 1, 0])); u = cross(r, f)
    d = [q[i] - cam['p'][i] for i in range(3)]
    z = dot(d, f)
    F = (H / 2) / math.tan(math.radians(cam['vfov_deg']) / 2)
    return W / 2 + dot(d, r) / z * F, H / 2 - dot(d, u) / z * F, z, F

def order(name):
    side, n = name.split(); return (side, int(n))

verdicts = {}
for key in ('P08', 'LOOK'):
    cam = cams[key]
    im = np.asarray(Image.open(PICS[key]).convert('RGB')).astype(np.float32)
    H, W = im.shape[:2]
    R, G, B = im[..., 0], im[..., 1], im[..., 2]
    core = (R >= 250) & (G >= 240) & (B >= 225)
    # specks of one flame that lie within about 12 pixels of each other count as one flame
    lab, n = ndimage.label(ndimage.binary_dilation(core, structure=np.ones((13, 13), bool)))
    flames = []
    for i, sl in enumerate(ndimage.find_objects(lab), start=1):
        m = (lab[sl] == i) & core[sl]
        a = int(m.sum())
        if a < MIN_AREA:
            continue
        ys, xs = np.nonzero(m)
        flames.append((xs.mean() + sl[1].start, ys.mean() + sl[0].start, a))
    pts = []
    for fpt in fires:
        x, y, z, F = project(cam, fpt['p'], W, H)
        pts.append(dict(name=fpt['name'].replace('Wall torch on pillar, ', ''), x=x, y=y, z=z, F=F,
                        side=-1 if fpt['p'][0] < 0 else 1, onp=fpt['on_planned_path'], ax=abs(fpt['p'][0])))
    print('=== %s, picture %d x %d, camera at %s, vfov %.2f' % (NAMES[key], W, H, cam['p'], cam['vfov_deg']))
    print('-- the sixteen fire points as drawn through the camera (pixels from the top left; metres along the view)')
    for p in pts:
        print('   %-8s x %7.1f  y %6.1f  at %5.1f m  %s' % (p['name'], p['x'], p['y'], p['z'], 'on the planned path' if p['onp'] else ''))
    print('-- flames found in the picture (white-hot areas of %d pixels or more), left to right' % MIN_AREA)
    got = {}
    for cx, cy, a in sorted(flames):
        # toward the aisle is toward the middle of the picture: +x for a left torch, -x for a right one
        cands = []
        for p in pts:
            toward_aisle = (cx - p['x']) * (-p['side'])
            if toward_aisle >= -TOL:
                cands.append((math.hypot(p['x'] - cx, p['y'] - cy), toward_aisle, p))
        if not cands or min(cands, key=lambda c: c[0])[0] > FAR:
            near = min(pts, key=lambda p: math.hypot(p['x'] - cx, p['y'] - cy))
            wall_px = (cx - near['x']) * near['side']
            wall_m = wall_px * near['z'] / near['F']
            lo, hi = pillars.get(near['name'], (None, None))
            if lo is not None and lo - 0.05 <= near['ax'] + wall_m <= hi + 0.05:
                print('   area  at x %7.1f  y %6.1f  area %5d px  %3.0f px (%.2f m at that depth) to the wall side of %s: on its pillar, which stands %.2f to %.2f m to the wall side of the torch. Lit gold, not a flame' % (
                    cx, cy, a, wall_px, wall_m, near['name'], lo - near['ax'], hi - near['ax']))
            else:
                print('   area  at x %7.1f  y %6.1f  area %5d px  at no fire point and on no pillar (nearest point: %s)' % (cx, cy, a, near['name']))
            continue
        dist, toward, p = min(cands, key=lambda c: c[0])
        print('   flame at x %7.1f  y %6.1f  area %5d px  -> %-8s  %3.0f px toward the aisle (%.2f m at that depth), %3.0f px above' % (
            cx, cy, a, p['name'], toward, toward * p['z'] / p['F'], p['y'] - cy))
        got[p['name']] = got.get(p['name'], 0) + 1
    lit = sorted(got, key=order)
    dark = [p['name'] for p in pts if p['name'] not in got]
    verdicts[key] = lit
    print('-- fire points with a flame (%d): %s' % (len(lit), ', '.join(lit)))
    print('-- fire points with none (%d): %s' % (len(dark), ', '.join(dark)))

onpath = sorted([f['name'].replace('Wall torch on pillar, ', '') for f in fires if f['on_planned_path']], key=order)
print('=== set beside the planned path')
print('-- on the planned path in the layout (%d): %s' % (len(onpath), ', '.join(onpath)))
for key in ('P08', 'LOOK'):
    lit = verdicts[key]
    print('-- %s: lit in the picture and on the planned path: %s; lit in the picture and not on it: %s' % (
        'S08' if key == 'P08' else key,
        ', '.join(x for x in lit if x in onpath) or 'none', ', '.join(x for x in lit if x not in onpath) or 'none'))
