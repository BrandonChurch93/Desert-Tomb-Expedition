"""Median L* of the ramp's surfaces at the camera of picture P03, in a still of ours and in the approved SR3 03.
  python3 pipeline/blender/ramp/measure_lstar.py <our still.png> [out.md] [--before <still.png>]
Nothing is drawn on either picture. Each region is a patch of a surface in the world (world/layout.json, area 3):
its points are put through the camera by code and the pixels they land on are read in both pictures.
SR3 03 was not made from this layout (the camera is a fit: mean miss 32 px), so a region reads the same place only
roughly; the brazier and the figures on the walls are in the patches as they fall."""
import glob, json, math, os, sys
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.normpath(os.path.join(HERE, '..', '..', '..'))
L = json.load(open(os.path.join(ROOT, 'world', 'layout.json'))); AREA = next(a for a in L['areas'] if a['id'] == '3'); CAM = AREA['cameras'][0]
W, H = 2720, 1530
def fy(z): return z * 3.5 / 28.0

def target_path():
    hits = glob.glob(os.path.join(ROOT, 'references', 'approved', '*SR3 03 Entry Ramp*2720x1530.png'))
    assert len(hits) == 1, hits
    return hits[0]

def project(pts):
    p = np.array(CAM['p'], np.float64); f = np.array(CAM['look_at'], np.float64) - p; f /= np.linalg.norm(f)
    r = np.cross(f, [0, 1, 0]); r /= np.linalg.norm(r); u = np.cross(r, f)
    d = np.asarray(pts, np.float64) - p; k = (H / 2) / math.tan(math.radians(CAM['vfov_deg']) / 2)
    z = d @ f; x = W / 2 + (d @ r) / z * k; y = H / 2 - (d @ u) / z * k
    ok = (z > 0.1) & (x >= 0) & (x < W) & (y >= 0) & (y < H)
    return np.round(x[ok]).astype(int).clip(0, W - 1), np.round(y[ok]).astype(int).clip(0, H - 1)

def patch(kind, a0, a1, b0, b1, side=0, n=90):
    """floor/ceiling: a = x, b = z. wall: a = z, b = height above the floor; side -1 left, +1 right."""
    A, Bv = np.meshgrid(np.linspace(a0, a1, n), np.linspace(b0, b1, n))
    A = A.ravel(); Bv = Bv.ravel()
    if kind == 'floor': return np.stack([A, fy(Bv) + 0.01, Bv], 1)
    if kind == 'ceiling': return np.stack([A, fy(Bv) + 4.2 - 0.01, Bv], 1)
    return np.stack([np.full_like(A, side * 2.24), fy(A) + Bv, A], 1)

REGIONS = [
    ('floor, near (z -3.5..-6.5, the aisle)', patch('floor', -1.2, 0.9, -6.5, -3.5)),
    ('raised stone, top', patch('floor', -0.15, 1.05, -8.15, -7.45) + np.array([0, 0.125, 0])),
    ('floor, the pool of daylight past the stone (z -8.6..-11)', patch('floor', -1.0, 1.2, -11.0, -8.6)),
    ('floor, far (z -14..-22)', patch('floor', -1.0, 1.0, -22.0, -14.0)),
    ('left wall, painted field (z -3.5..-8, 1.5..3.4 m up)', patch('wall', -8.0, -3.5, 1.5, 3.4, -1)),
    ('left wall, dado (z -3.5..-8, 0.45..1.1 m up)', patch('wall', -8.0, -3.5, 0.45, 1.1, -1)),
    ('right wall, painted field (z -6.2..-9.5, 1.5..3.4 m up)', patch('wall', -9.5, -6.2, 1.5, 3.4, 1)),
    ('right wall, dado (z -6.6..-9.5, 0.45..1.1 m up)', patch('wall', -9.5, -6.6, 0.45, 1.1, 1)),
    ('walls, far (z -14..-22, 1..3 m up, both)', np.concatenate([patch('wall', -22.0, -14.0, 1.0, 3.0, -1), patch('wall', -22.0, -14.0, 1.0, 3.0, 1)])),
    ('ceiling (z -7..-14)', patch('ceiling', -1.4, 1.4, -14.0, -7.0)),
]

def lin(img):
    im = Image.open(img).convert('RGB')
    if im.size != (W, H):                       # a smaller trial still of the same view: read at the full size's places
        assert abs(im.size[0] / im.size[1] - W / H) < 0.01, im.size
        im = im.resize((W, H), Image.NEAREST)
    a = np.asarray(im).astype(np.float64) / 255.0
    return np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)

def lstar(y):
    return np.where(y > 0.008856, 116 * np.cbrt(y) - 16, 903.3 * y)

def read(a, xs, ys):
    px = a[ys, xs]; yl = px @ np.array([0.2126, 0.7152, 0.0722])
    m = np.median(yl); rgb = (np.median(px, 0) ** (1 / 2.2) * 255).round().astype(int).tolist()
    return float(lstar(m)), rgb

def main():
    args = sys.argv[1:]; before = None
    if '--before' in args:
        i = args.index('--before'); before = args[i + 1]; del args[i:i + 2]
    ours = lin(args[0]); tgt = lin(target_path()); bef = lin(before) if before else None
    out = ['# Entry ramp, round 1 (in work): median L* at `ramp.s03` beside `SR3 03`', '',
           'Regions are patches of the surfaces of `world/layout.json` (area 3) put through the camera of P03 by code; no picture is marked.',
           '`SR3 03` was not made from this layout, so a region reads the same place only roughly.', '',
           '| region | pixels | SR3 03 L* | ' + ('before L* | ' if before else '') + 'ours L* | ours - SR3 03 | SR3 03 rgb | ours rgb |', '|---|---|---|' + ('---|' if before else '') + '---|---|---|---|']
    for name, pts in REGIONS:
        xs, ys = project(pts); key = np.unique(ys.astype(np.int64) * W + xs); ys2 = key // W; xs2 = key % W
        lt, ct = read(tgt, xs2, ys2); lo, co = read(ours, xs2, ys2)
        row = '| %s | %d | %.2f | ' % (name, len(key), lt)
        if before: row += '%.2f | ' % read(bef, xs2, ys2)[0]
        out.append(row + '%.2f | %+.2f | %s | %s |' % (lo, lo - lt, ct, co))
    txt = '\n'.join(out) + '\n'; print(txt)
    if len(args) > 1: open(args[1], 'w').write(txt)

if __name__ == '__main__':
    main()
