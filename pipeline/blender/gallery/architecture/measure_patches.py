"""Fifteen fixed patches of a still at `gallery.look` against the same patches of LOOK (quality.measures.patchesPerView).

  python3 pipeline/blender/gallery/architecture/measure_patches.py <still.png> [--out patch_table.md]

Each patch is a square round a point of the hall, set through the layout's camera of `gallery.look` by code (no mark is
drawn on any picture). Read: mean luminance (linear, Rec. 709, 0..1) and mean colour (sRGB 0..255), LOOK and the still,
and both as a share of the picture's own brightest patch, so that the spread of the light is compared and not one gain.
"""
import json, math, os, sys
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..', '..'))
CAM_P = np.array([0.047, -1.911, -70.048]); CAM_AT = np.array([-0.011, -1.001, -80.006]); VFOV = 56.35   # world/layout.json, gallery.look
PATCHES = [
    ('floor near the camera', (0.0, -3.5, -74.5)),
    ('floor mid-hall, among the lit torches', (0.0, -3.5, -81.0)),
    ('floor past the lit torches', (0.0, -3.5, -90.0)),
    ('beam underside, left, between torches 2 and 3', (-2.5, 2.0, -79.1)),
    ('beam underside, right, between torches 2 and 3', (2.5, 2.0, -79.1)),
    ('beam underside, left, past the lit torches', (-2.5, 2.0, -89.6)),
    ('left wall beside torch 2', (-4.4, 1.2, -76.2)),
    ('pillar left 2, top band (until follow-up 5 named: left wall between torches 2 and 3)', (-4.4, 1.2, -79.1)),      # by a ray from the camera the wall's point lies behind pillar left 2: the patch is its top band at (-3.50, 0.57, -77.29)
    ('right wall beside torch 2', (4.4, 1.2, -76.2)),
    ('pillar shaft at its torch, left 2', (-3.5, -0.3, -77.35)),
    ('pillar shaft at its torch, right 3', (3.5, -0.3, -80.85)),
    ('pillar shaft past the lit torches, left 5', (-3.5, -0.3, -87.85)),
    ('star ceiling over the lit torches', (0.0, 3.0, -79.0)),
    ('plinth, left 1, face to the aisle', (-2.65, -3.15, -75.4)),
    ('far end', (0.0, -1.5, -104.5)),
]


def project(pt, aspect):
    f = CAM_AT - CAM_P; f /= np.linalg.norm(f)
    r = np.cross(f, np.array([0.0, 1.0, 0.0])); r /= np.linalg.norm(r); u = np.cross(r, f)
    d = np.array(pt) - CAM_P; z = d @ f
    t = math.tan(math.radians(VFOV) / 2)
    return 0.5 + (d @ r) / (z * t * aspect) / 2, 0.5 - (d @ u) / (z * t) / 2


def read(path):
    im = np.asarray(Image.open(path).convert('RGB')).astype(np.float32) / 255
    lin = np.where(im <= 0.04045, im / 12.92, ((im + 0.055) / 1.055) ** 2.4)
    return im, lin @ np.array([0.2126, 0.7152, 0.0722], np.float32)


def patch(im, lum, uv):
    h, w = lum.shape; r = max(4, int(0.012 * w)); x, y = int(uv[0] * w), int(uv[1] * h)
    x0, x1, y0, y1 = max(0, x - r), min(w, x + r + 1), max(0, y - r), min(h, y + r + 1)
    return float(lum[y0:y1, x0:x1].mean()), (im[y0:y1, x0:x1].reshape(-1, 3).mean(0) * 255).round().astype(int).tolist()


def main():
    still = sys.argv[1]; out = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else None
    keys = json.load(open(os.path.join(REPO, 'config', 'showcase.json')))['keys']
    look = next(os.path.join(REPO, v['file'] if isinstance(v, dict) else v) for k, v in (keys.items() if isinstance(keys, dict) else [(e.get('id') or e.get('name'), e) for e in keys]) if k == 'LOOK')
    a, la = read(look); b, lb = read(still)
    rows = []
    for name, pt in PATCHES:
        uv = project(pt, 16 / 9)
        assert 0.0 < uv[0] < 1.0 and 0.0 < uv[1] < 1.0, (name, uv)
        rows.append((name, uv, patch(a, la, uv), patch(b, lb, uv)))
    ma = max(r[2][0] for r in rows); mb = max(r[3][0] for r in rows)
    lines = ['| patch | at (u, v) | LOOK lum | still lum | LOOK share | still share | still / LOOK (shares) | LOOK sRGB | still sRGB |', '|---|---|---|---|---|---|---|---|---|']
    for name, uv, (l0, c0), (l1, c1) in rows:
        s0, s1 = l0 / ma, l1 / mb
        lines.append(f'| {name} | {uv[0]:.3f}, {uv[1]:.3f} | {l0:.4f} | {l1:.4f} | {s0:.3f} | {s1:.3f} | {s1 / max(s0, 1e-4):.2f} | {c0} | {c1} |')
    text = '\n'.join(lines)
    print(text)
    if out:
        open(out, 'w').write('# Patches at `gallery.look`: LOOK against the still\n\nMade by `measure_patches.py`. Luminance is linear (Rec. 709); a share is a patch over the picture\'s own brightest\npatch of the fifteen. In `LOOK` kings, dust and the scorpion stand where the world has other things: a patch on a\nhall surface can hold a part of them.\n\n' + text + '\n')


main()
