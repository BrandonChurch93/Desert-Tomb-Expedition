"""Calms the speckle of the baked torch light on the aisle beams' undersides (lightmaps/pack_0..3.png).

  python3 pipeline/blender/gallery_hall/calm_beam_underside_light.py [OUT_DIR]

Run from the repo's root. Needs numpy, scipy and Pillow. No Blender. Writes each sheet as a new file and renames it
(OUT_DIR, if given, takes the four sheets instead of the hall's own folder).

WHY. The underside of each beam now reads the light baked for it across its width (wrap_beam_second_uv.py). That bake
(Dec 3-4) is grainy there: single texels (6.6 cm) stand out from their neighbours by a quarter and more, and in the
judged views they show as pale blocks on the stone. Before, the underside read three averaged rows and none of it
showed.

WHAT. Only the texels the undersides read: the rows from the aisle edge (v = 0.3207) to where the underside's second
UV is held (v = 0.9400) of the two beams' rectangles, per torch (each channel of each sheet is one torch, value =
light ** 1/4). Each texel is brought to within LIMIT of the median of its neighbours (its own row and the row on
either side, NINE texels along the beam, where the light changes slowly); then each torch's light on each underside
is scaled so that its sum is what it was (the bright texels of a grainy bake carry real light; the median alone would
take a tenth of it away). The fall of the light from the aisle to the wall and the dark round the pillars' heads stay;
the rows trial 17 wrote, and everything else outside those rows, are neither read nor written.
"""
import sys, os, json
import numpy as np
from PIL import Image
from scipy.ndimage import median_filter

A = 'public/assets/gallery/architecture/'
OUT = sys.argv[1] if len(sys.argv) > 1 else A + 'lightmaps/'
LIMIT = 0.12                      # a texel may stand this far (of the median, in light) from its row's local median
ALONG = 9                         # texels of the row the median is taken over
V_FROM, V_TO = 0.3207, 0.9400     # the underside's second UV (wrap_beam_second_uv.py)
SIZE = 1024

beams = [p for p in json.load(open(A + 'placement.json'))['placements'] if p['part'] == 'beam']
assert len(beams) == 2
spans = []
for p in beams:
    x, y, w, h = p['lightmapRect']
    top = (1 - y - h) * SIZE
    r0 = int(np.floor(top + V_FROM * h * SIZE - 0.5)); r1 = int(np.floor(top + V_TO * h * SIZE - 0.5)) + 1   # the two rows bilinear reads at each end
    c0 = int(np.floor((x + 0.002 * w) * SIZE - 0.5)); c1 = int(np.floor((x + 0.998 * w) * SIZE - 0.5)) + 1
    spans.append((p['id'], r0, r1, c0, c1))
for n in range(4):
    src = A + 'lightmaps/pack_%d.png' % n
    im = Image.open(src); assert im.mode == 'RGBA' and im.size == (SIZE, SIZE)
    a = np.asarray(im).copy(); was = a.copy()
    for name, r0, r1, c0, c1 in spans:
        reg = a[r0:r1 + 1, c0:c1 + 1].astype(np.float64)
        lin = (reg / 255.0) ** 4
        med = median_filter(lin, size=(3, ALONG, 1), mode='nearest')
        new = np.clip(lin, med * (1 - LIMIT), med * (1 + LIMIT))
        keep = lin.sum(axis=(0, 1)) / np.maximum(new.sum(axis=(0, 1)), 1e-9)      # per torch
        new = np.minimum(new * keep, 1.0)
        reg8 = a[r0:r1 + 1, c0:c1 + 1]
        reg8[:] = np.rint(255.0 * new ** 0.25).astype(np.uint8)
        ch = (reg8 != was[r0:r1 + 1, c0:c1 + 1])
        print('pack_%d %s: rows %d..%d cols %d..%d, texel values changed %d of %d (largest step %d of 255), light kept x %s' % (
            n, name, r0, r1, c0, c1, ch.sum(), ch.size, np.abs(reg8.astype(int) - was[r0:r1 + 1, c0:c1 + 1].astype(int)).max(), np.round(keep, 3)))
    out = a != was
    rows = np.nonzero(out.any(axis=(1, 2)))[0]
    allowed = set(); [allowed.update(range(r0, r1 + 1)) for _, r0, r1, _, _ in spans]
    assert set(rows.tolist()) <= allowed, 'a texel outside the undersides changed'
    dst = os.path.join(OUT, 'pack_%d.png' % n); tmp = dst + '.tmp'
    before = os.path.getsize(src)
    Image.fromarray(a, 'RGBA').save(tmp, format='PNG', compress_level=9); os.replace(tmp, dst)
    back = np.asarray(Image.open(dst)); assert (back == a).all()
    print('pack_%d: %d bytes -> %d bytes' % (n, before, os.path.getsize(dst)))
