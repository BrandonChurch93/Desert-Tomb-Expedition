"""Writes the near end wall's baked light (raw_wall/*.npy of south_bake.py --only end_wall_south) into its rectangle of
pack_0..3.png.

  python3 pipeline/blender/gallery_hall/write_end_wall_south_light.py RAW_DIR PACKS_IN_DIR PACKS_OUT_DIR 0.55,0.25,0.30,0.19168 OUT.glb 2.0

Run from the repo's root. PACKS_IN_DIR holds pack_0..3.png with the rectangle still EMPTY (the sheets as at 1e771565);
OUT.glb.surfaces.json must lie beside OUT.glb. The last argument is the chart's density against 15 texels a metre
(2.0 = 30 texels a metre). Needs numpy and Pillow. Recipe: reports/gallery/q3-end-wall-south-RECIPE.md.

The bake of so small a wall, lit mostly by bounced light, is speckled even at 2,048 samples. Each surface of the wall
(the face, the jambs, the panel over the door, the reveals, the thin sides) is cleaned by itself: a 5 x 5 median among its own texels, a gaussian
among its own texels (sigma 2 texels = 13 cm for the two torches whose direct light reaches the wall, torches 2;
sigma 4 texels for the fourteen that reach it by bounce only, whose light has no edges), then scaled so the surface
keeps the light the bake gave it in sum.
Those sizes are at 15 texels a metre; the last argument scales them (2.0 for the wall as committed, 30 texels a metre:
median radius 4 texels, sigma 4 and 8 texels).
Two rings of texels round each surface repeat its edge (the sampler's margin). Only texels of the rectangle and that
margin change; every other byte of pixel data stays. Encoding as bake_lightmaps.py: channel = rint(255 * (light / 12)^(1/4)
+ dither), alpha never 0. The PNG's own side chunks (gAMA, eXIf, oFFs, tEXt) are carried over as they stand.
"""
import sys, os, io, json, struct, zlib
import numpy as np
from PIL import Image, ImageDraw

raw, pin, pout = sys.argv[1], sys.argv[2], sys.argv[3]
x, y, w, h = [float(v) for v in sys.argv[4].split(',')]
glb = sys.argv[5]
SURF = json.load(open(glb + '.surfaces.json')); NAMES = sorted(set(SURF), key=SURF.index)
DENS = float(sys.argv[6]) if len(sys.argv) > 6 else 1.0     # texels a metre against the first cut's 15: sigmas are in the first cut's texels
A = 'public/assets/gallery/architecture/'
lm = json.load(open(A + 'lightmaps/lightmaps.json'))
RES = 1024; PACK_RANGE = 12.0; PAD = 3
X0, X1 = int(np.floor(x * RES)) - PAD, int(np.ceil((x + w) * RES)) + PAD
Y0, Y1 = int(np.floor((1 - y - h) * RES)) - PAD, int(np.ceil((1 - y) * RES)) + PAD


def islands():
    """Label of every texel of the window: 0 none, else 1 + the place of its surface in NAMES (the triangle's surface as
    make_end_wall_south.py wrote it beside the glb)."""
    b = open(glb, 'rb').read(); jl = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + jl]); bin0 = b[20 + jl + 8:]
    def acc(i):
        a = j['accessors'][i]; bv = j['bufferViews'][a['bufferView']]
        n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]; dt = {5126: '<f4', 5123: '<u2', 5125: '<u4'}[a['componentType']]
        return np.frombuffer(bin0, dt, a['count'] * n, bv.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, n)
    pr = j['meshes'][0]['primitives'][0]
    U = acc(pr['attributes']['TEXCOORD_1']); I = acc(pr['indices']).reshape(-1, 3)
    assert len(SURF) == len(I), (len(SURF), len(I))
    S = 8; lab = np.zeros((Y1 - Y0, X1 - X0), np.uint8)
    for k, name in enumerate(NAMES, 1):
        im = Image.new('L', ((X1 - X0) * S, (Y1 - Y0) * S), 0); dr = ImageDraw.Draw(im)
        for t, sname in zip(I, SURF):
            if sname != name: continue
            pts = [(((x + U[v][0] * w) * RES - X0) * S, ((1 - y - h + U[v][1] * h) * RES - Y0) * S) for v in t]
            dr.polygon(pts, fill=255)
        cov = np.asarray(im, np.float32).reshape(Y1 - Y0, S, X1 - X0, S).mean((1, 3)) / 255.0
        take = (cov >= 0.5) & (lab == 0)
        lab[take] = k
    return lab


def shifts(a, r):
    out = []
    for dy in range(-r, r + 1):
        for dx in range(-r, r + 1):
            out.append(np.roll(np.roll(a, dy, 0), dx, 1))
    return np.stack(out)


def clean(v, lab, sigma=1.0):
    out = np.zeros_like(v)
    for k in range(1, len(NAMES) + 1):
        m = lab == k
        if not m.any(): continue
        vv = np.where(m, v, np.nan)
        med = np.nanmedian(shifts(vv, MEDR), axis=0)                      # among the surface's own texels only
        med = np.where(m, med, 0.0)
        r = int(np.ceil(2.5 * sigma)); g = np.exp(-0.5 * (np.arange(-r, r + 1) / sigma) ** 2)
        def blur(a_):                                                   # separable, among the surface's own texels (zero outside)
            for ax in (0, 1):
                a_ = sum(np.roll(a_, d, ax) * g[d + r] for d in range(-r, r + 1))
            return a_
        f = np.where(m, blur(med) / np.maximum(blur(m.astype(np.float64)), 1e-9), 0.0)
        keep = v[m].mean() / max(f[m].mean(), 1e-12)                   # the median leans low on speckle: keep the sum
        out[m] = (f * min(max(keep, 1.0), 4.0 if m.sum() >= 2000 else 2.0))[m]          # few texels: a speck could rule the sum
    filled = lab > 0
    for _ in range(2):                                                  # the margin: two rings repeat the edge
        s = shifts(np.where(filled, out, 0.0), 1).sum(0); n = shifts(filled.astype(np.float64), 1).sum(0)
        ring = (~filled) & (n > 0)
        out[ring] = (s / np.maximum(n, 1))[ring]; filled = filled | ring
    return out, filled


def chunks(b):
    i = 8; out = []
    while i < len(b):
        n, t = struct.unpack('>I4s', b[i:i + 8]); out.append((t, b[i + 8:i + 8 + n])); i += 12 + n
    return out


def png_bytes(arr, like):
    buf = io.BytesIO(); Image.fromarray(arr, 'RGBA').save(buf, format='PNG', compress_level=9)
    new = chunks(buf.getvalue()); old = chunks(like)
    side = [(t, d) for t, d in old if t not in (b'IHDR', b'IDAT', b'IEND')]
    ihdr = [c for c in new if c[0] == b'IHDR'][0]; idat = [c for c in new if c[0] == b'IDAT']
    assert ihdr[1] == [c for c in old if c[0] == b'IHDR'][0][1], 'IHDR differs'
    out = b'\x89PNG\r\n\x1a\n'
    for t, d in [ihdr] + side + idat + [(b'IEND', b'')]:
        out += struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    return out


MEDR = int(round(2 * DENS))
lab = islands()
print('texels:', {n: int((lab == k).sum()) for k, n in enumerate(NAMES, 1)})
assert all((lab == k).sum() >= 6 for k in range(1, len(NAMES) + 1))
os.makedirs(pout, exist_ok=True)
cleaned = {}
for s, name in enumerate(lm['sheets']):
    like = open(os.path.join(pin, name), 'rb').read()
    old = np.asarray(Image.open(io.BytesIO(like))); assert old.shape == (RES, RES, 4) and old.dtype == np.uint8
    region = old[Y0:Y1, X0:X1]
    assert region[..., :3].max() == 0 and region[..., 3].max() <= 1, 'the rectangle is not empty in ' + name
    px = np.zeros((Y1 - Y0, X1 - X0, 4), np.float64); got = []; filled = None
    for L in lm['layers']:
        if L['file'] == name:
            v = np.load(os.path.join(raw, L['id'] + '.npy'))[Y0:Y1, X0:X1].astype(np.float64)
            c, filled = clean(v, lab, (2.0 if L['id'].endswith('_2') else 4.0) * DENS); px[..., L['channel']] = c; got.append(L['id']); cleaned[L['id']] = c
            print('  %-14s face mean baked %.4f cleaned %.4f, largest %.3f' % (L['id'], v[lab == 1].mean(), c[lab == 1].mean(), c.max()))
    assert len(got) == 4, got
    rng = np.random.default_rng(1922 + s)
    enc = (np.clip(px, 0, PACK_RANGE) / PACK_RANGE) ** 0.25 * 255.0 + rng.uniform(-0.5, 0.5, px.shape)
    enc = np.where(filled[..., None], enc, 0.0)                         # texels outside the surfaces and their margin stay empty
    c8 = np.clip(np.rint(enc), 0, 255); c8[..., 3] = np.maximum(c8[..., 3], 1)
    new = old.copy(); new[Y0:Y1, X0:X1] = c8.astype(np.uint8)
    data = png_bytes(new, like)
    open(os.path.join(pout, name), 'wb').write(data)
    back = np.asarray(Image.open(io.BytesIO(data)))
    changed = (back != old).any(-1)
    outside = changed.copy(); outside[Y0:Y1, X0:X1] = False
    assert not outside.any() and (back == new).all()
    print(name, 'layers', got, 'texels changed', int(changed.sum()), 'outside the window', int(outside.sum()), 'bytes', len(like), '->', len(data),
          'side chunks', [t.decode() for t, d in chunks(data) if t not in (b'IHDR', b'IDAT', b'IEND')])
np.savez_compressed(os.path.join(pout, 'cleaned.npz'), lab=lab, **cleaned)
