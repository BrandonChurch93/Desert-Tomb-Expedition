# Review Stop 1 polish: clean the edges of the MPFB hands' baked maps. Plain numpy/scipy on the PNGs (no Blender).
# The first bake left every UV island standing in black with no bleed, and its outermost texels blended toward
# that black; mip-mapping then drew dark speckles along every seam and finger edge. Here each island is
# drawn in by RIM texels and then grown outward by BLEED texels with the nearest sound texel, in all three maps.
# Occlusion, which the bake left very deep, is lifted so the fingers part by form and not by black.
# Reads the first-baked maps (out/work/rstop1/orig/, or argv[1]); writes public/assets/hands/hands_{albedo,normal,orm}.png.
import sys, os, numpy as np
from PIL import Image
from scipy import ndimage as ndi
REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
SRC = sys.argv[1] if len(sys.argv) > 1 else os.path.join(REPO, 'out', 'work', 'rstop1', 'orig')
DST = os.path.join(REPO, 'public', 'assets', 'hands')
RIM, BLEED = 2, 32
def rd(n): return np.asarray(Image.open(os.path.join(SRC, n)).convert('RGB'))
alb, nrm, orm = rd('hands_albedo.png'), rd('hands_normal.png'), rd('hands_orm.png')
used = alb.astype(int).sum(2) > 0
core = ndi.binary_erosion(used, iterations=RIM)
dist, idx = ndi.distance_transform_edt(~core, return_indices=True)
grow = (~core) & (dist <= BLEED + RIM)
def bleed(a):
    out = a.copy(); out[grow] = a[idx[0][grow], idx[1][grow]]; return out
alb2, nrm2, orm2 = bleed(alb), bleed(nrm), bleed(orm)
inside = core | grow
o = orm2.astype(np.float32) / 255
o[..., 0] = np.where(inside, 0.52 + 0.48 * o[..., 0], o[..., 0])          # occlusion lifted off the floor
orm2 = (np.clip(o, 0, 1) * 255 + 0.5).astype(np.uint8)
# creases: where the baked occlusion falls below its own neighbourhood (between fingers, across knuckles), the
# skin colour is darkened and the normal steepened, so the five fingers part under a single close light
ob = bleed(orm)[..., 0].astype(np.float32) / 255
obs = ndi.gaussian_filter(ob, 3.0)                    # the bake's grain smoothed away first: grain here came out as speckle
crease = np.clip((ndi.gaussian_filter(ob, 16.0) - obs) / 0.07 - 0.30, 0, 1)
crease = ndi.gaussian_filter(crease, 1.5)
alb2 = (np.clip(alb2.astype(np.float32) * (1 - 0.62 * crease[..., None] * inside[..., None]), 0, 255) + 0.5).astype(np.uint8)
nn = nrm2.astype(np.float32) / 127.5 - 1; # the bake's pore grain (std 39/255 at texel scale) read as speckle under the close flame once the lit top of the
# fist faced the eye: the grain is smoothed out of the normal, the folds (wider than a few texels) stay
ns = np.stack([ndi.gaussian_filter(nn[..., c], 2.2) for c in range(3)], axis=2)
nn = np.where(inside[..., None], 0.18 * nn + 0.82 * ns, nn); nn[..., :2] *= np.where(inside, 1.35, 1.0)[..., None]
nn /= np.maximum(np.linalg.norm(nn, axis=2, keepdims=True), 1e-6)
nrm2 = np.where(inside[..., None], (np.clip(nn * 0.5 + 0.5, 0, 1) * 255 + 0.5).astype(np.uint8), nrm2)
print('crease share over 0.5 in core', float((crease[core] > 0.5).mean().round(3)))
for n, a in (('hands_albedo.png', alb2), ('hands_normal.png', nrm2), ('hands_orm.png', orm2)):
    Image.fromarray(a, 'RGB').save(os.path.join(DST, n), optimize=True); print(n, os.path.getsize(os.path.join(DST, n)))
rim = used & ~core
print('rim texels', int(rim.sum()), 'rim mean before', alb[rim].mean(0).round(1), 'after', alb2[rim].mean(0).round(1), 'core mean', alb[core].mean(0).round(1))
print('occlusion mean in core before', (orm[core][:, 0].mean() / 255).round(3), 'after', (orm2[core][:, 0].mean() / 255).round(3))
