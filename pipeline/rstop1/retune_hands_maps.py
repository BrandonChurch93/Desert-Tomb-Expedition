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
for n, a in (('hands_albedo.png', alb2), ('hands_normal.png', nrm2), ('hands_orm.png', orm2)):
    Image.fromarray(a, 'RGB').save(os.path.join(DST, n), optimize=True); print(n, os.path.getsize(os.path.join(DST, n)))
rim = used & ~core
print('rim texels', int(rim.sum()), 'rim mean before', alb[rim].mean(0).round(1), 'after', alb2[rim].mean(0).round(1), 'core mean', alb[core].mean(0).round(1))
print('occlusion mean in core before', (orm[core][:, 0].mean() / 255).round(3), 'after', (orm2[core][:, 0].mean() / 255).round(3))
