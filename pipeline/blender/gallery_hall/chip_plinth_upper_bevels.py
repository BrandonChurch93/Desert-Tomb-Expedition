"""Chips the upper bevels of the hall's plinths (maps/plinth_albedo.png, maps/plinth_normal.png).

  python3 pipeline/blender/gallery_hall/chip_plinth_upper_bevels.py [OUT_DIR]

Run from the repo's root, ONCE, on the two maps as they stand at 62bbfc97 (their SHA-256 is checked; a second run
refuses). Needs numpy, scipy and Pillow. No Blender. Writes each map as a new file and renames it (OUT_DIR, if given,
takes the two maps instead of the hall's own folder).

WHY. plinth.glb is a block with a 4 cm bevel round its top (30 triangles). On the maps the four bevels are four clean
strips, 8 texels high, and the tops of the four side faces under them are clean too: the block's upper edge reads as
cut yesterday beside the worn pillar shafts.

WHAT. Only the texels of the four upper bevels and the top 16 texels (4.4 cm) of the four side faces under them, and
three padding rows above each bevel. Not the top face, not the corner bevels, not the texels plinth_broken.glb or the
rubble read (both read v >= 0.55 only), not the occlusion / roughness map. Along each of the four edges a fixed
(seeded) run of chips: small bites at the bevel's upper arris, larger ones at its lower arris that run down into the
side face, two that take the bevel's whole width, and a fine nibble along both arrises. Each chip is a shallow scoop
(a depth in cm): the normal map gets the scoop's slope added to the slope it holds (same sign as the map's own pits:
red = -dh/du, green = -dh/dv, v down), and the colour gets the paler tone of freshly broken limestone, by the scoop's
depth. Mesh, UVs, triangles: untouched.
"""
import sys, os, hashlib
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

A = 'public/assets/gallery/architecture/maps/'
OUT = sys.argv[1] if len(sys.argv) > 1 else A
WAS = {'plinth_albedo.png': '9d68327260c9c5588e94cb1c001d52c0f4e810e1648c2d257fd4ca73b3eaa12e', 'plinth_normal.png': 'cb2bac1e5da09bc5da1104baf3267ac692e8cd07cde03a93d2aacc9d1dd219d8'}
S = 1024
BEVEL = 0.3317 * S - 0.3241 * S          # the bevel's height on the sheet, texels (7.8)
CM_BEVEL = 5.66 / BEVEL                  # cm per texel across the bevel (5.66 cm of stone on 7.8 texels)
CM_FACE = 100.0 / 361.0                  # cm per texel on the side faces, and along every edge
FACE_ROWS = 16                           # how far down the side face a chip may reach, texels
PAD = 3                                  # padding rows above the bevel
PALE = 0.15                              # freshly broken stone: this much paler at a chip's deepest
STRENGTH = float(os.environ.get('CHIP_STRENGTH', '1.0'))
# the four edges: (name, first row of the bevel (v * 1024), first and last column)
EDGES = [
    ('front +z', 0.3241 * S, 0.0145 * S, 0.5510 * S),
    ('right +x', 0.3241 * S, 0.5800 * S, 0.9786 * S),
    ('back -z', 0.0690 * S, 0.0145 * S, 0.5510 * S),
    ('left -x', 0.0690 * S, 0.5800 * S, 0.9786 * S),
]


def chips_for(rng, c0, c1):
    """(centre column, half-length, reach up, reach down, depth cm, on which arris: 0 upper, 1 lower, 2 whole)"""
    n = (c1 - c0) / 549.0
    out = []
    for _ in range(int(round(11 * n))):          # upper arris: small bites into the bevel from the top face's edge
        out.append((rng.uniform(c0 + 8, c1 - 8), rng.uniform(2.5, 7.0), 0.0, rng.uniform(1.6, 4.2), rng.uniform(0.25, 0.6), 0))
    for _ in range(int(round(15 * n))):          # lower arris: up into the bevel a little, down into the side face
        out.append((rng.uniform(c0 + 8, c1 - 8), rng.uniform(3.0, 9.0), rng.uniform(1.0, 3.2), rng.uniform(3.0, 11.0), rng.uniform(0.3, 0.8), 1))
    for _ in range(max(1, int(round(2 * n)))):   # the bevel's whole width and on down
        out.append((rng.uniform(c0 + 30, c1 - 30), rng.uniform(6.0, 12.0), BEVEL, rng.uniform(6.0, 13.0), rng.uniform(0.6, 1.0), 2))
    for arris in (0, 1):                         # the fine nibble along both arrises
        for _ in range(int(round(38 * n))):
            out.append((rng.uniform(c0 + 4, c1 - 4), rng.uniform(1.4, 5.0), rng.uniform(0.8, 1.6) * arris,
                        rng.uniform(1.2, 2.6), rng.uniform(0.08, 0.22), arris))
    return out


def depth_field(rng, row0, c0, c1):
    """Depth in cm on the rows row0-PAD .. row0+BEVEL+FACE_ROWS, columns c0..c1; None outside."""
    r_from = int(np.floor(row0)) - PAD
    r_to = int(np.ceil(row0 + BEVEL)) + FACE_ROWS
    ca, cb = int(np.ceil(c0)), int(np.floor(c1))
    rows = np.arange(r_from, r_to)[:, None] + 0.5
    cols = np.arange(ca, cb)[None, :] + 0.5
    t = np.maximum(rows - row0, 0.5)             # texels below the upper arris; the padding rows repeat the first
    wob = gaussian_filter(rng.standard_normal((r_to - r_from, cb - ca)), 2.4)
    wob = wob / (wob.std() + 1e-9)               # the outline's wobble
    depth = np.zeros((r_to - r_from, cb - ca))
    for (cc, half, up, down, deep, arris) in chips_for(rng, c0, c1):
        t0 = 0.0 if arris == 0 else BEVEL
        if arris == 2:
            t0 = BEVEL
        dt = t - t0
        reach = np.where(dt < 0, max(up, 1e-3), down)
        r2 = ((cols - cc) / half) ** 2 + (dt / reach) ** 2
        r2 = r2 * (1.0 + 0.22 * wob) ** 2
        scoop = deep * np.clip(1.0 - r2, 0.0, 1.0)
        if arris != 0 and up <= 0.0:
            scoop = np.where(dt < 0, 0.0, scoop)
        depth = np.maximum(depth, scoop)
    ends = np.clip(np.minimum(cols - c0, c1 - cols) / 4.0, 0.0, 1.0)   # nothing at the corner bevels
    lower = np.clip((row0 + BEVEL + FACE_ROWS - rows) / 3.0, 0.0, 1.0)
    return r_from, ca, depth * ends * lower * STRENGTH


def main():
    paths = {k: A + k for k in WAS}
    for k, p in paths.items():
        got = hashlib.sha256(open(p, 'rb').read()).hexdigest()
        if got != WAS[k]:
            sys.exit(f'{k}: not the map of 62bbfc97 ({got[:16]}); this script runs once')
    alb = np.asarray(Image.open(paths['plinth_albedo.png']).convert('RGB')).astype(np.float64)
    nrm = np.asarray(Image.open(paths['plinth_normal.png']).convert('RGB')).astype(np.float64)
    alb_was, nrm_was = alb.copy(), nrm.copy()
    rng = np.random.default_rng(2212)
    for name, row0, c0, c1 in EDGES:
        r_from, ca, depth = depth_field(rng, row0, c0, c1)
        h, w = depth.shape
        rows = np.arange(r_from, r_from + h)[:, None] + 0.5
        cm_down = np.where(rows < row0 + BEVEL, CM_BEVEL, CM_FACE)     # cm per texel down the sheet
        # height = -depth; the map holds (-dh/du, -dh/dv) = (+d depth/du, +d depth/dv)
        su = np.gradient(depth, axis=1) / CM_FACE
        sv = np.gradient(depth, axis=0) / cm_down
        su, sv = np.clip(su, -1.2, 1.2), np.clip(sv, -1.2, 1.2)
        tile = nrm[r_from:r_from + h, ca:ca + w]
        n = tile / 127.5 - 1.0
        nz = np.maximum(n[..., 2], 0.05)
        sx, sy = n[..., 0] / nz + su, n[..., 1] / nz + sv
        ln = np.sqrt(sx * sx + sy * sy + 1.0)
        new = np.stack([sx / ln, sy / ln, 1.0 / ln], axis=-1)
        touched = (depth > 0)[..., None]
        nrm[r_from:r_from + h, ca:ca + w] = np.where(touched, np.clip(np.rint((new + 1.0) * 127.5), 0, 255), tile)
        frac = np.clip(depth / 0.6, 0.0, 1.0)[..., None]
        tile = alb[r_from:r_from + h, ca:ca + w]
        alb[r_from:r_from + h, ca:ca + w] = np.where(touched, np.clip(np.rint(tile * (1.0 + PALE * frac)), 0, 255), tile)
        print(f'{name}: rows {r_from}..{r_from + h - 1}, cols {ca}..{ca + w - 1}, texels chipped {int((depth > 0).sum())} '
              f'of {h * w}, deepest {depth.max():.2f} cm')
    os.makedirs(OUT, exist_ok=True)
    for k, arr, was in (('plinth_albedo.png', alb, alb_was), ('plinth_normal.png', nrm, nrm_was)):
        tmp = os.path.join(OUT, k + '.new')
        Image.fromarray(arr.astype(np.uint8), 'RGB').save(tmp, format='PNG', optimize=True)
        os.replace(tmp, os.path.join(OUT, k))
        ch = (arr != was).any(axis=2)
        rr = np.where(ch.any(axis=1))[0]
        print(f'{k}: {int(ch.sum())} texels changed, rows {rr.min()}..{rr.max()}, max step {int(np.abs(arr - was).max())}, '
              f'{os.path.getsize(os.path.join(OUT, k))} bytes')


if __name__ == '__main__':
    main()
