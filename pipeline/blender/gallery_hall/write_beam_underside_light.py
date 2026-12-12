"""Gives the two aisle beams' undersides (the soffits beside the star ceiling) the torch light that was baked for them.

  python3 pipeline/blender/gallery_hall/write_beam_underside_light.py PACKS_IN_DIR PACKS_OUT_DIR

Run from the repo's root. Needs numpy and Pillow. No Blender, no new texture, no mesh change, no shader change.

WHY. The torch light of the beams was baked (Dec 3-4) on the first beam, whose second UV set unwrapped the beam round
its girth: the inner face in the upper 30 % of the beam's rectangle of the sheets, the 2.4 m underside in the lower
70 %. The carved beam that replaced it (Dec 6, beam.glb) carries a second UV set that only follows height: the inner
face spans the whole rectangle, and the whole underside reads the last three rows of it, which hold the light of the
underside's dim outer edge. So the soffits have read dark and flat, about a third of the light baked for them.

WHAT. For each beam and each of the sixteen torches' channels: the light baked for the underside, averaged across the
underside's width (rows UNDER_V of the rectangle) column by column and smoothed along the beam, is written into the
three rows the underside reads. The flat middle panel reads the last row (the full light); the two shallow recessed
bands along the beam's edges read the two rows above it, which get EDGE_1 and EDGE_2 of it, so the carved edge bands
sit a little darker than the panel. Each torch's channel is treated alone, so the light holds whichever torches burn,
and with the fires out the beams are as they were. Nothing outside those three rows of the two beams changes; the
inner face keeps its bytes but for its lowest 5 cm, which share the rows.

The rows written are not among the rows averaged, so a second run on its own output writes the same bytes.
Encoding as bake_lightmaps.py: light = range x (channel / 255)^4; alpha never 0. The PNG's own side chunks are carried.
"""
import sys, os, io, json, struct, zlib
import numpy as np
from PIL import Image

pin, pout = sys.argv[1], sys.argv[2]
A = 'public/assets/gallery/architecture/'
lm = json.load(open(A + 'lightmaps/lightmaps.json'))
placement = json.load(open(A + 'placement.json'))
RES = 1024
UNDER_V = (0.36, 0.94)        # the part of the rectangle's height that holds the underside's baked light, clear of both its edges
READ_FROM_V = 0.955           # the underside of beam.glb reads from here to the rectangle's end (least second-UV v on it: 0.9618)
P = dict(gain=1.0, edge_1=0.74, edge_2=0.55, smooth=1.5)   # light of the panel; of the two rows above it; smoothing along the beam (texels)
if os.environ.get('BEAM'):
    P.update(json.loads(os.environ['BEAM']))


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


def underside_v():
    """Least and greatest second-UV v on the beam's downward faces, read from the glb."""
    b = open(A + 'beam.glb', 'rb').read(); jl = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + jl]); bin0 = b[20 + jl + 8:]
    def acc(i):
        a = j['accessors'][i]; bv = j['bufferViews'][a['bufferView']]
        n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]; dt = {5126: '<f4', 5123: '<u2', 5125: '<u4'}[a['componentType']]
        return np.frombuffer(bin0, dt, a['count'] * n, bv.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, n)
    pr = j['meshes'][0]['primitives'][0]
    nor, uv = acc(pr['attributes']['NORMAL']), acc(pr['attributes']['TEXCOORD_1'])
    down = nor[:, 1] < -0.5
    return float(uv[down, 1].min()), float(uv[down, 1].max())


def smooth(a, sigma):
    if sigma <= 0: return a
    r = int(np.ceil(3 * sigma)); k = np.exp(-0.5 * (np.arange(-r, r + 1) / sigma) ** 2); k /= k.sum()
    return np.convolve(np.pad(a, r, mode='edge'), k, mode='valid')


v_lo, v_hi = underside_v()
assert v_lo > READ_FROM_V and v_hi <= 0.9981, 'the underside of beam.glb does not read the last rows of its rectangle: %.4f..%.4f' % (v_lo, v_hi)
beams = [p for p in placement['placements'] if p['part'] == 'beam']
assert len(beams) == 2
plan = []
for p in beams:
    x, y, w, h = p['lightmapRect']
    top = (1 - y - h) * RES; H = h * RES                              # row = top + v x H (row 0 the sheet's first)
    last = int(np.floor(top + 0.998 * H))                             # the row the flat panel reads
    first = int(np.floor(top + v_lo * H - 0.5))                       # the first row the underside reads at all
    rows = list(range(first, last + 1))
    assert len(rows) == 3 and top + READ_FROM_V * H < first + 0.5, rows
    a0 = int(np.ceil(top + UNDER_V[0] * H)); a1 = int(np.floor(top + UNDER_V[1] * H))
    assert a1 < first - 0 and a1 - a0 >= 24
    c0 = int(np.floor(x * RES)); c1 = int(np.ceil((x + w) * RES)) + 1
    plan.append((p['id'], rows, a0, a1, c0, c1))
    print(p['id'], '| rows written', rows, '| rows averaged %d..%d' % (a0, a1 - 1), '| columns %d..%d' % (c0, c1 - 1), '| underside v %.4f..%.4f' % (v_lo, v_hi))

os.makedirs(pout, exist_ok=True)
for name in lm['sheets']:
    like = open(os.path.join(pin, name), 'rb').read()
    old = np.asarray(Image.open(io.BytesIO(like))); assert old.shape == (RES, RES, 4) and old.dtype == np.uint8
    new = old.copy(); note = []
    for who, rows, a0, a1, c0, c1 in plan:
        band = (old[a0:a1, c0:c1].astype(np.float64) / 255.0) ** 4                 # light, each torch's channel alone
        mean = band.mean(0)                                                          # across the underside's width
        for ch in range(4):
            mean[:, ch] = smooth(mean[:, ch], P['smooth'])
        was = old[rows[0]:rows[-1] + 1, c0:c1]
        empty = (was[..., :3].max(-1) == 0) & (was[..., 3] <= 1)                    # texels outside the beam's chart stay as they are
        for r, share in zip(rows, (P['edge_2'], P['edge_1'], 1.0)):
            c8 = np.clip(np.rint(255.0 * (P['gain'] * share * mean) ** 0.25), 0, 255)
            c8[..., 3] = np.maximum(c8[..., 3], 1)
            k = r - rows[0]
            new[r, c0:c1] = np.where(empty[k][..., None], was[k], c8.astype(np.uint8))
        lit_was = ((was.astype(np.float64) / 255.0) ** 4).sum(-1)[-1]; lit_new = ((new[rows[-1], c0:c1].astype(np.float64) / 255.0) ** 4).sum(-1)
        note.append('%s: panel row light x1000 mean %.1f -> %.1f' % (who.split()[-2], 1000 * lit_was.mean(), 1000 * lit_new.mean()))
    data = png_bytes(new, like)
    open(os.path.join(pout, name), 'wb').write(data)
    back = np.asarray(Image.open(io.BytesIO(data)))
    changed = (back != old).any(-1)
    outside = changed.copy()
    for who, rows, a0, a1, c0, c1 in plan:
        outside[rows[0]:rows[-1] + 1, c0:c1] = False
    assert not outside.any() and (back == new).all()
    print(name, 'texels changed', int(changed.sum()), '; outside the six rows', int(outside.sum()), ';', '; '.join(note), '; bytes', len(like), '->', len(data),
          '; side chunks', [t.decode() for t, d in chunks(data) if t not in (b'IHDR', b'IDAT', b'IEND')])
