# Review Stop 1 polish: retune the hero scorpion's baked maps so the chitin shows a surface in torchlight.
# Plain numpy/scipy on the PNGs (no Blender): reads the maps as first baked (kept under out/work/rstop1/orig/,
# or passed as argv[1]) and writes public/assets/creatures/scorpion/scorpion_{albedo,normal,orm}.png.
#  - albedo: lifted from near black to a dark obsidian-brown (the detail already baked in is kept and widened)
#  - normal: the flat baked normal gains pitted, granulated chitin relief (seeded noise, the same on every run)
#  - ORM: roughness raised from mirror-smooth to a gloss that holds a broad streak; occlusion lifted off the floor
# Run: python3 pipeline/rstop1/retune_scorpion_maps.py [dir with the first-baked maps]
import sys, os, numpy as np
from PIL import Image
from scipy import ndimage as ndi
REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
SRC = sys.argv[1] if len(sys.argv) > 1 else os.path.join(REPO, 'out', 'work', 'rstop1', 'orig')
DST = os.path.join(REPO, 'public', 'assets', 'creatures', 'scorpion')
def rd(n): return np.asarray(Image.open(os.path.join(SRC, n)).convert('RGB')).astype(np.float32) / 255
def wr(n, a): Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8), 'RGB').save(os.path.join(DST, n), optimize=True)
alb, nrm, orm = rd('scorpion_albedo.png'), rd('scorpion_normal.png'), rd('scorpion_orm.png')
H, W = alb.shape[:2]; rng = np.random.default_rng(709)
def noise(sig): 
    n = ndi.gaussian_filter(rng.standard_normal((H, W)).astype(np.float32), sig, mode='wrap'); return (n - n.mean()) / (n.std() + 1e-6)
lum = alb @ np.array([0.2126, 0.7152, 0.0722], np.float32)
used = lum > 0.004                                   # texels the bake wrote (the rest is padding, left black)
fine, mid, broad = noise(1.2), noise(4.0), noise(14.0)
pits = np.clip(-fine - 0.6, 0, None)                 # sparse small pits
# height: plates' own baked light and dark, granulation, pits
height = 0.9 * ndi.gaussian_filter(lum, 1.0) / max(lum[used].mean(), 1e-3) * 0.12 + 0.05 * mid + 0.022 * fine - 0.06 * pits
gx = ndi.sobel(height, axis=1, mode='wrap') / 8; gy = ndi.sobel(height, axis=0, mode='wrap') / 8
n = nrm * 2 - 1; n[..., 0] -= 5.5 * gx; n[..., 1] -= 5.5 * gy
n /= np.linalg.norm(n, axis=2, keepdims=True); wr('scorpion_normal.png', n * 0.5 + 0.5)
tint = np.array([0.034, 0.031, 0.032], np.float32)   # obsidian black, no warm cast: the amber comes from the flame (kit/04-LOOK)
a = alb * 0.42 + tint * (0.80 + 0.22 * broad[..., None] + 0.10 * mid[..., None]) - 0.012 * pits[..., None]
a = np.where(used[..., None], a, alb); wr('scorpion_albedo.png', a)
o = orm.copy()
o[..., 0] = np.where(used, 0.50 + 0.50 * orm[..., 0], orm[..., 0])                                   # occlusion
# roughness, from the bake's own (plates smooth, joints rough): plates and ridges 0.08-0.16, recessed joints about 0.45
r0 = orm[..., 1]
rough = 0.08 + 0.05 * np.clip((r0 - 0.08) / 0.12, 0, 1) + 0.34 * np.clip((r0 - 0.20) / 0.36, 0, 1) + 0.015 * mid + 0.08 * pits
o[..., 1] = np.where(used, np.clip(rough, 0.08, 0.60), orm[..., 1])
r_used = o[..., 1][used]; print('roughness p10/p50/p90', np.percentile(r_used, [10, 50, 90]).round(3))
wr('scorpion_orm.png', o)
for f in ('albedo', 'normal', 'orm'):
    x = np.asarray(Image.open(os.path.join(DST, f'scorpion_{f}.png'))).astype(np.float32) / 255
    print(f, 'mean of used', x[used].mean(0).round(3), 'bytes', os.path.getsize(os.path.join(DST, f'scorpion_{f}.png')))
print('used share', used.mean().round(3))
