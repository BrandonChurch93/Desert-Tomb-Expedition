"""Weathers the Gallery floor's colour sheet (maps/floor_albedo.png) so the aisle stops reading as one even warm tan:
the joints between the flagstones go dark and a little wider (packed dirt in a recess, not a line of sand), dirt
gathers along each slab's edges, and each slab takes its own tone (lighter or darker limestone, a shade warmer or cooler).

  python3 pipeline/blender/gallery_hall/weather_floor_albedo.py IN_ALBEDO.png FLOOR_ORM.png OUT_ALBEDO.png

Run from anywhere, ONCE, on the sheet as at commit be1938ed903bf49463081b7752c7de5a6a9b5a71 (a second run on its own
output would darken twice). Needs numpy, scipy and Pillow. No Blender, no mesh, no shader, no new texture: the sheet keeps
its size (2048 x 1024), its mode (RGB) and its place; floor_orm.png and floor_normal.png are read or left alone.

Where things are in the sheet: U runs across the hall (sand at both side edges), V along it and repeats, so slabs cut by
the top and bottom rows are one slab. The joints are read from floor_orm.png: its red channel (the baked hollow: under 238
is a joint or a pit) and its green channel (the sand lying in a joint is rough, over about 170); the drifts are where
the green channel is rough over a wide patch. The drifts keep their bytes.
WEATHER='{"joint":0.6}' in the environment changes the figures.
"""
import sys, os, json
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

src, orm_p, out = sys.argv[1], sys.argv[2], sys.argv[3]
P = dict(
    joint=0.58,                      # how far the joint's colour goes to joint_rgb (0 none, 1 all the way)
    joint_rgb=(58, 46, 36),          # packed dirt in the recess
    joint_grow=1, joint_soft=1.2,    # the joint is widened by this many texels, then softened (texels; one texel is about 4.3 mm)
    edge=0.20, edge_px=12.0,         # dirt along the slab's edges: depth, e-fold (texels)
    tone_lo=0.80, tone_hi=1.07,      # each slab's own lightness
    tint=0.035,                      # each slab's own warmth (+) or coolness (-), as a share of red against blue
    keep=1.5,                        # the slab's own mean against the floor's mean is spread by this
    seed=1922,
)
if os.environ.get('WEATHER'):
    P.update(json.loads(os.environ['WEATHER']))

im = Image.open(src); assert im.mode == 'RGB' and im.size == (2048, 1024)
A = np.asarray(im).astype(np.float64)
O = np.asarray(Image.open(orm_p).convert('RGB')).astype(np.float64); assert O.shape == A.shape
H, Wd = A.shape[:2]
wrap = lambda f, a, **k: f(np.concatenate([a, a, a], 0), **k)[H:2 * H]            # V repeats: work on three sheets, keep the middle

stone = np.clip((200.0 - wrap(ndi.gaussian_filter, O[..., 1], sigma=12.0)) / 40.0, 0.0, 1.0)   # 1 on the flagstones, 0 on the sand drifts
inner = np.clip((stone - 0.8) / 0.2, 0.0, 1.0)                                     # 1 well inside the flagstones: the drift's feathered edge is no joint
hollow = np.maximum(np.clip((238.0 - O[..., 0]) / 40.0, 0.0, 1.0), np.clip((O[..., 1] - 150.0) / 60.0, 0.0, 1.0))   # the baked hollow, or sand lying in it
thin = ((O[..., 1] > 170.0) | (O[..., 0] < 236.0)) & (stone > 0.5)
# the joints proper are the long lines; the pits are small islands
lab3, n3 = ndi.label(np.concatenate([thin, thin, thin], 0), structure=np.ones((3, 3))); size = ndi.sum(np.ones(lab3.shape), lab3, np.arange(n3 + 1)); size[0] = 0
long_ = (size[lab3] > 600)[H:2 * H]
long_ = wrap(ndi.binary_closing, long_, structure=np.ones((5, 5)))
joint = hollow * long_ * inner
jw = wrap(ndi.maximum_filter, joint, size=(2 * P['joint_grow'] + 1,) * 2)
jw = np.clip(wrap(ndi.gaussian_filter, jw, sigma=P['joint_soft']) * 1.15, 0.0, 1.0)

# slabs: what the joints part, joined across the top and bottom rows
solid = (stone > 0.5) & ~wrap(ndi.binary_dilation, long_, iterations=1)
lab, n = ndi.label(solid)
parent = list(range(n + 1))
def find(a):
    while parent[a] != a:
        parent[a] = parent[parent[a]]; a = parent[a]
    return a
for x in range(Wd):
    a, b = lab[0, x], lab[H - 1, x]
    if a and b and find(a) != find(b):
        parent[find(a)] = find(b)
root = np.array([find(i) for i in range(n + 1)])
lab = root[lab]
# every texel of the stone takes the nearest slab's number (the joint takes its neighbour's tone before it goes dark)
idx = wrap(lambda a: ndi.distance_transform_edt(a == 0, return_distances=False, return_indices=True).transpose(1, 2, 0), np.concatenate([lab], 0))
lab3_ = np.concatenate([lab, lab, lab], 0)
near = lab3_[idx[..., 0], idx[..., 1]]
ids = np.unique(lab[lab > 0])
area = ndi.sum(np.ones(lab.shape), lab, ids)
rng = np.random.default_rng(P['seed'])
lum = A.mean(-1); mean_all = lum[solid].mean()
gain = np.ones(root.max() + 1); warm = np.zeros(root.max() + 1)
for i, a in zip(ids, area):
    own = ndi.mean(lum, lab, i) / mean_all
    g = 1.0 + (own - 1.0) * P['keep']
    if a > 4000:                                  # a slab, not a chip
        g *= rng.uniform(P['tone_lo'], P['tone_hi']); warm[i] = rng.uniform(-P['tint'], P['tint'])
    gain[i] = g
G = gain[near]; Wm = warm[near]
dist = wrap(ndi.distance_transform_edt, ~long_)
edge = 1.0 - P['edge'] * np.exp(-dist / P['edge_px'])
B = A * (G * edge)[..., None]
B[..., 0] *= 1.0 + Wm; B[..., 2] *= 1.0 - Wm
k = (P['joint'] * jw)[..., None]
B = B * (1.0 - k) + np.array(P['joint_rgb'], float) * k
R = A + (B - A) * stone[..., None]
R8 = np.clip(np.rint(R), 0, 255).astype(np.uint8)
R8[stone == 0] = np.asarray(im)[stone == 0]
Image.fromarray(R8, 'RGB').save(out, format='PNG', compress_level=9)
ch = (R8 != np.asarray(im)).any(-1)
print('slabs %d (chips %d); joint texels %d; texels changed %d of %d; sand texels kept %d; mean before %s after %s; least after %s; bytes %d -> %d' % (
    (area > 4000).sum(), (area <= 4000).sum(), int((jw > 0.5).sum()), int(ch.sum()), ch.size, int((stone == 0).sum()),
    A.reshape(-1, 3).mean(0).round(1), R8.reshape(-1, 3).mean(0).round(1), R8.reshape(-1, 3).min(0), os.path.getsize(src), os.path.getsize(out)))
