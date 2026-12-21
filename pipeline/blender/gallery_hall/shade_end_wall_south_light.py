"""Shades the near end wall's baked torch light where it lies in pack_0..3.png, so the wall round the Key Room doorway
stops reading as one even sheet: the light pools round the doorway and falls away to the corners, the stone that
stands proud (the jambs, the panel over the door) throws a soft contact shade on the wall beside it, the foot of the
wall and its corners are dimmer, and old damp has left the plaster uneven.

  python3 pipeline/blender/gallery_hall/shade_end_wall_south_light.py PACKS_IN_DIR PACKS_OUT_DIR

Run from the repo's root, ONCE, on the four sheets as write_end_wall_south_light.py left them (the sheets as at commit
523077d0fdcf8b987d24173cd2b36625150cf567); a second run on its own output would shade twice. Needs numpy and Pillow. No Blender, no new texture, no
mesh change. Recipe: reports/gallery/q3-end-wall-south-RECIPE.md.

Only the wall's front chart changes (the painted face, the two jambs' fronts, the front of the panel over the door, and
their two rings of margin): 30 texels a metre, so nothing finer than about 10 cm is drawn here. The reveals, the thin
sides and every texel outside the wall's rectangle keep their bytes. Each of the sixteen torches' channels is scaled by
the same field, so the shading holds whichever torches burn, and with the fires out the wall is as it was.
Encoding as bake_lightmaps.py: light = range x (channel / 255)^4, so channel' = rint(channel x field^(1/4)); alpha never 0.
The PNG's own side chunks (gAMA, eXIf, oFFs, tEXt) are carried over as they stand.
"""
import sys, os, io, json, struct, zlib
import numpy as np
from PIL import Image

pin, pout = sys.argv[1], sys.argv[2]
A = 'public/assets/gallery/architecture/'
lm = json.load(open(A + 'lightmaps/lightmaps.json'))
RES = 1024
RECT = (0.55, 0.25, 0.30, 0.19168)                      # the wall's rectangle of the sheets (placement.json)
HALF_W, HEIGHT = 4.4, 6.5                               # the wall, metres (make_end_wall_south.py)
JAMB_IN, JAMB_OUT, DOOR_TOP, PANEL_TOP = 0.5, 0.9, 2.005, 4.15
TEXELS_M = 30.0
P = dict(
    pool_lo=0.45, pool_hi=8.0, pool_rx=0.9, pool_ry=1.3,    # light round the doorway: field far off, field at the pier, reach sideways and upward (m)
    pool_y0=2.2,                                            # the height up to which the pool is at its fullest (m)
    contact=0.75, contact_m=0.25,                           # shade on the wall beside the proud stone: depth, e-fold (m)
    lip=0.45, lip_m=0.12,                                   # shade on the jambs under the panel's 75 mm lip
    foot=0.55, foot_m=0.30,                                 # grime at the foot of the wall
    corner=0.40, corner_m=0.35,                             # the corners with the side walls
    head=0.25, head_m=0.30,                                 # under the ceiling
    blotch=0.20, streak=0.12,                               # uneven plaster: damp blotches, runs from above
    seed=1922,
)
if os.environ.get('SHADE'):
    P.update(json.loads(os.environ['SHADE']))


def chart():
    """The front chart's place in the sheet, read from the glb: texel = origin + metres x TEXELS_M (x to the right, y downward)."""
    b = open(A + 'end_wall_south.glb', 'rb').read(); jl = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + jl]); bin0 = b[20 + jl + 8:]
    def acc(i):
        a = j['accessors'][i]; bv = j['bufferViews'][a['bufferView']]
        n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]; dt = {5126: '<f4', 5123: '<u2', 5125: '<u4'}[a['componentType']]
        return np.frombuffer(bin0, dt, a['count'] * n, bv.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, n)
    pr = j['meshes'][0]['primitives'][0]
    pos, nor, uv = acc(pr['attributes']['POSITION']), acc(pr['attributes']['NORMAL']), acc(pr['attributes']['TEXCOORD_1'])
    x, y, w, h = RECT
    front = (nor[:, 2] > 0.9) & (np.abs(pos[:, 2] + 0.07) < 1e-4)          # the painted face
    tx = (x + uv[front, 0] * w) * RES; ty = (1 - y - h + uv[front, 1] * h) * RES
    ox = tx.min(); oy = ty.min()
    assert abs((tx.max() - ox) / (2 * HALF_W) - TEXELS_M) < 0.05 and abs((ty.max() - oy) / HEIGHT - TEXELS_M) < 0.05, 'the chart is not 30 texels a metre'
    assert abs(pos[front, 0].min() + HALF_W) < 1e-4 and abs(pos[front, 1].max() - HEIGHT) < 1e-4
    return ox, oy


def noise(shape_xy, cells_x, cells_y, rng):
    """Smooth value noise over the window: a lattice of cells_x by cells_y random values, eased between."""
    n, m = shape_xy
    g = rng.uniform(0.0, 1.0, (cells_y + 2, cells_x + 2))
    u = np.linspace(0, cells_x, m, endpoint=False); v = np.linspace(0, cells_y, n, endpoint=False)
    iu, iv = u.astype(int), v.astype(int); fu, fv = u - iu, v - iv
    fu = fu * fu * (3 - 2 * fu); fv = fv * fv * (3 - 2 * fv)
    a = g[iv][:, iu]; b_ = g[iv][:, iu + 1]; c = g[iv + 1][:, iu]; d = g[iv + 1][:, iu + 1]
    return (a * (1 - fu) + b_ * fu) * (1 - fv)[:, None] + (c * (1 - fu) + d * fu) * fv[:, None]


def field(ox, oy, X0, X1, Y0, Y1):
    """The factor on the light, texel by texel of the window (rows Y0..Y1, columns X0..X1)."""
    cx = (np.arange(X0, X1) + 0.5 - ox) / TEXELS_M - HALF_W              # metres across, 0 at the doorway's middle
    cy = HEIGHT - (np.arange(Y0, Y1) + 0.5 - oy) / TEXELS_M              # metres above the floor
    x, y = np.meshgrid(np.clip(cx, -HALF_W, HALF_W), np.clip(cy, 0.0, HEIGHT))   # the margin repeats the edge
    ax = np.abs(x)
    panel = (ax < JAMB_OUT) & (y >= DOOR_TOP) & (y < PANEL_TOP)
    jamb = (ax < JAMB_OUT) & (y < DOOR_TOP)
    face = ~(panel | jamb)
    dx = np.maximum(ax - JAMB_OUT, 0.0); dy = np.maximum(y - PANEL_TOP, 0.0)   # metres from the pier (jambs and panel)
    py = np.maximum(y - P['pool_y0'], 0.0)                                 # the pool is fullest from the floor to pool_y0, thinner above
    pool = P['pool_lo'] + (P['pool_hi'] - P['pool_lo']) * np.exp(-(dx / P['pool_rx']) ** 2 - (py / P['pool_ry']) ** 2)
    f = pool.copy()
    f *= np.where(face, 1.0 - P['contact'] * np.exp(-np.hypot(dx, dy) / P['contact_m']), 1.0)
    f *= np.where(jamb, 1.0 - P['lip'] * np.exp(-(DOOR_TOP - y) / P['lip_m']), 1.0)
    f *= np.where(panel, 1.0, 1.0 - P['foot'] * np.exp(-y / P['foot_m']))
    f *= 1.0 - P['corner'] * np.exp(-(HALF_W - ax) / P['corner_m'])
    f *= 1.0 - P['head'] * np.exp(-(HEIGHT - y) / P['head_m'])
    rng = np.random.default_rng(P['seed'])
    shp = x.shape
    blotch = (0.5 * noise(shp, 6, 4, rng) + 0.3 * noise(shp, 13, 9, rng) + 0.2 * noise(shp, 27, 19, rng)) - 0.5
    streak = (0.6 * noise(shp, 36, 3, rng) + 0.4 * noise(shp, 70, 5, rng)) - 0.5
    streak *= np.clip(y / HEIGHT, 0.0, 1.0) ** 0.7                         # the runs start under the ceiling and thin out downward
    f *= np.clip(1.0 + 2.0 * P['blotch'] * blotch + 2.0 * P['streak'] * streak, 0.6, 1.3)
    return f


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


ox, oy = chart()
X0, X1 = int(np.floor(ox)) - 3, int(np.ceil(ox + 2 * HALF_W * TEXELS_M)) + 2      # the front chart and its margin; the small charts begin 3 texels on
Y0, Y1 = int(np.floor(oy)) - 3, int(np.ceil(oy + HEIGHT * TEXELS_M)) + 3
F = field(ox, oy, X0, X1, Y0, Y1)
print('front chart origin %.2f, %.2f; window columns %d..%d rows %d..%d; field least %.3f greatest %.3f mean %.3f' % (ox, oy, X0, X1, Y0, Y1, F.min(), F.max(), F.mean()))
os.makedirs(pout, exist_ok=True)
for name in lm['sheets']:
    like = open(os.path.join(pin, name), 'rb').read()
    old = np.asarray(Image.open(io.BytesIO(like))); assert old.shape == (RES, RES, 4) and old.dtype == np.uint8
    reg = old[Y0:Y1, X0:X1].astype(np.float64)
    empty = (reg[..., :3].max(-1) == 0) & (reg[..., 3] <= 1)
    c8 = np.clip(np.rint(reg * (F ** 0.25)[..., None]), 0, 255)
    c8[..., 3] = np.maximum(c8[..., 3], 1)
    c8 = np.where(empty[..., None], reg, c8)                             # texels outside the surfaces and their margin stay as they are
    new = old.copy(); new[Y0:Y1, X0:X1] = c8.astype(np.uint8)
    data = png_bytes(new, like)
    open(os.path.join(pout, name), 'wb').write(data)
    back = np.asarray(Image.open(io.BytesIO(data)))
    changed = (back != old).any(-1)
    outside = changed.copy(); outside[Y0:Y1, X0:X1] = False
    assert not outside.any() and (back == new).all()
    lit = ~empty
    print(name, 'texels changed', int(changed.sum()), 'of', int(lit.sum()), 'lit in the window; outside the window', int(outside.sum()),
          '; greatest channel', int(old[Y0:Y1, X0:X1].max()), '->', int(new[Y0:Y1, X0:X1].max()), '; bytes', len(like), '->', len(data),
          '; side chunks', [t.decode() for t, d in chunks(data) if t not in (b'IHDR', b'IDAT', b'IEND')])
