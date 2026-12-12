"""Settles golden sand into the Gallery floor's joints near the drifts (maps/floor_albedo.png).

  python3 pipeline/blender/gallery_hall/settle_sand_in_floor_joints.py IN_ALBEDO.png FLOOR_ORM.png OUT_ALBEDO.png

Run from anywhere, ONCE, on the sheet as at commit ec2f5f1fada66a618c91484b2c7b66abc5ddf087 (a second run on its own
output would fill further). Needs numpy, scipy and Pillow. No Blender, no mesh, no shader, no new texture: the sheet keeps
its size (2048 x 1024), its mode (RGB) and its place; floor_orm.png is only read.

Where things are in the sheet: U runs across the hall (8.8 m; one texel is about 4.3 mm), V along it and repeats every
4.4 m. The joints are found as weather_floor_albedo.py finds them (floor_orm.png: red under 238 is a hollow, green over
170 is rough). The sand drifts' mesh lies over the floor from each side wall inward to about 1.4-2.3 m from the hall's
middle line, its thin lip reaching further in; so the joints that show beside the drift are those 0.8 to 2 m out.

What it does: from REACH[0] m out from the middle line the joints begin to hold sand, and by REACH[1] m they are full,
in uneven patches (wind does not fill evenly): the joint's dark packed dirt gives way to the sand's colour, a little
sand spills over the joint's lips onto the slabs' edges, and the sand has its own fine grain. The middle of the aisle,
where feet go, keeps its dark joints. The slabs away from the joints and the sheet's own sand at the sides keep their bytes.
SAND='{"fill":0.7}' in the environment changes the figures.
"""
import sys, os, json
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

src, orm_p, out = sys.argv[1], sys.argv[2], sys.argv[3]
P = dict(
    reach=(0.75, 1.55),              # m from the hall's middle line: where the fill starts, where it is whole
    fill=0.88,                       # how far a full joint's colour goes to the sand's
    sand_rgb=(188, 160, 114),        # the sand in the joint (the sheet's own drift colour, a shade lighter)
    grow=1, soft=1.0,                # the filled line is the joint widened by this many texels, then softened
    spill=0.34, spill_px=5.0,        # sand over the joint's lips: weight at the lip, e-fold (texels)
    patch=0.55,                      # how uneven the fill is (0 even, 1 from none to all)
    patch_m=0.55,                    # size of the uneven patches (m)
    grain=0.07,                      # the sand's own grain (share of lightness)
    seed=1931,
)
if os.environ.get('SAND'):
    P.update(json.loads(os.environ['SAND']))

im = Image.open(src); assert im.mode == 'RGB' and im.size == (2048, 1024)
A = np.asarray(im).astype(np.float64)
O = np.asarray(Image.open(orm_p).convert('RGB')).astype(np.float64); assert O.shape == A.shape
H, Wd = A.shape[:2]
wrap = lambda f, a, **k: f(np.concatenate([a, a, a], 0), **k)[H:2 * H]            # V repeats: work on three sheets, keep the middle

# the joints, as weather_floor_albedo.py reads them
stone = np.clip((200.0 - wrap(ndi.gaussian_filter, O[..., 1], sigma=12.0)) / 40.0, 0.0, 1.0)
inner = np.clip((stone - 0.8) / 0.2, 0.0, 1.0)
hollow = np.maximum(np.clip((238.0 - O[..., 0]) / 40.0, 0.0, 1.0), np.clip((O[..., 1] - 150.0) / 60.0, 0.0, 1.0))
thin = ((O[..., 1] > 170.0) | (O[..., 0] < 236.0)) & (stone > 0.5)
lab3, n3 = ndi.label(np.concatenate([thin, thin, thin], 0), structure=np.ones((3, 3))); size = ndi.sum(np.ones(lab3.shape), lab3, np.arange(n3 + 1)); size[0] = 0
long_ = (size[lab3] > 600)[H:2 * H]
long_ = wrap(ndi.binary_closing, long_, structure=np.ones((5, 5)))
joint = hollow * long_ * inner
jw = wrap(ndi.maximum_filter, joint, size=(2 * P['grow'] + 1,) * 2)
jw = np.clip(wrap(ndi.gaussian_filter, jw, sigma=P['soft']) * 1.15, 0.0, 1.0)
dist = wrap(ndi.distance_transform_edt, ~long_)                                   # texels from the nearest joint

# how much sand: by the distance from the middle line, in uneven patches that repeat with the sheet
rng = np.random.default_rng(P['seed'])
x_m = np.abs((np.arange(Wd) + 0.5) / Wd * 8.8 - 4.4)[None, :]
t = np.clip((x_m - P['reach'][0]) / (P['reach'][1] - P['reach'][0]), 0.0, 1.0); side = t * t * (3.0 - 2.0 * t)
px = P['patch_m'] / (8.8 / Wd)
n = ndi.gaussian_filter(rng.standard_normal((H, Wd)), sigma=px / 2.0, mode=('wrap', 'reflect')); n = (n - n.min()) / (n.max() - n.min())
patch = np.clip((n - 0.5) * 2.4 + 0.5, 0.0, 1.0)
w = np.clip(side * (1.0 - P['patch']) + side * P['patch'] * 2.0 * patch, 0.0, 1.0) * inner
# near the drift even an "empty" patch holds some sand; far from it only the full patches do
w = np.clip(w + 0.35 * side * side, 0.0, 1.0) * inner
g = ndi.gaussian_filter(rng.standard_normal((H, Wd)), sigma=0.7, mode='wrap'); g /= np.abs(g).max()
sand = np.array(P['sand_rgb'], float)[None, None, :] * (1.0 + P['grain'] * g)[..., None]

k_fill = P['fill'] * w * jw
k_spill = P['spill'] * w * np.exp(-dist / P['spill_px']) * (0.45 + 0.55 * patch)
k = np.clip(np.maximum(k_fill, k_spill), 0.0, 1.0)[..., None]
R = A * (1.0 - k) + sand * k
R8 = np.clip(np.rint(R), 0, 255).astype(np.uint8)
keep = (k[..., 0] < 0.004)
R8[keep] = np.asarray(im)[keep]
tmp = out + '.new'
Image.fromarray(R8, 'RGB').save(tmp, format='PNG', compress_level=9); os.replace(tmp, out)
ch = (R8 != np.asarray(im)).any(-1)
cols = np.nonzero(ch.any(0))[0]
print('joint texels %d; joint texels over half full %d; texels changed %d of %d; columns changed %d..%d and %d..%d (%.2f m and more from the middle line); sheet\'s own sand texels changed %d; mean before %s after %s; bytes %d -> %d' % (
    int((jw > 0.5).sum()), int((k_fill > 0.44).sum()), int(ch.sum()), ch.size, cols[0], cols[cols < Wd // 2][-1], cols[cols >= Wd // 2][0], cols[-1],
    float(x_m[0, cols].min()), int((ch & (stone == 0)).sum()), A.reshape(-1, 3).mean(0).round(1), R8.reshape(-1, 3).mean(0).round(1), os.path.getsize(src), os.path.getsize(out)))
