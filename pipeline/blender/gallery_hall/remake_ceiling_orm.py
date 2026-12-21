"""Kept remake script for public/assets/gallery/architecture/maps/ceiling_orm.png (Dec 14, 2026 remake).

Pure procedural 1024x1024 RGB ORM map (R=AO from plaster craze, G=roughness of painted plaster vs worn gold stars,
B=metalness of the 12x14 staggered gold star field). Deterministic across runs.
"""
import os, sys, numpy as np, cv2
from PIL import Image, ImageDraw
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import remake_maps_util as U

CEIL_TILE = 4.0


def generate():
    Wc, SS = 1024, 2
    w = Wc * SS
    ppm = w / CEIL_TILE
    # Procedural plaster roughness field matching the painted star ceiling
    rg = 0.65 * U.fbm(w, w, 1.5, 20) + 0.35 * U.fbm(w, w, 0.8, 21)
    # 12x14 staggered gold star grid aligned with ceiling_albedo.png (SEED + 11)
    im = Image.new('L', (w, w), 0)
    dr = ImageDraw.Draw(im)
    rng = np.random.default_rng(U.SEED + 11)
    cols, rows = 12, 14
    for r in range(rows):
        for c in range(cols):
            cx = (c + 0.5 + (0.5 if r % 2 else 0)) * w / cols
            cy = (r + 0.5) * w / rows
            rot = float(rng.normal(0.0, 0.05))
            for ox in (-w, 0, w):
                dr.polygon(U.star_mask(cx + ox, cy, 0.052 * ppm, rot), fill=255)
    stars = cv2.GaussianBlur(np.asarray(im).astype(np.float32) / 255.0, (0, 0), 0.8)
    worn = np.clip(1.15 - 0.9 * (U.fbm(w, w, 1.3, 52) > 0.78), 0.0, 1.0)
    sm = np.clip(stars * worn * 0.72, 0.0, 0.75)
    craze = np.clip((np.abs(U.fbm(w, w, 1.0, 53) - 0.5) < 0.012).astype(np.float32), 0.0, 1.0)
    craze = cv2.GaussianBlur(craze, (0, 0), 0.8) * (U.fbm(w, w, 2.0, 54) > 0.45)
    fl = ((U.fbm(w, w, 1.2, 55) > 0.86) & (U.fbm(w, w, 2.0, 56) > 0.5)).astype(np.float32)
    fl = cv2.GaussianBlur(fl, (0, 0), 1.0)
    metal = sm * (1.0 - fl)
    rough = U.mix(0.86 + 0.14 * rg, 0.36, metal)
    ao = np.clip(0.86 - 0.16 * craze - 0.04 * (1.0 - rg), 0.69, 1.0)
    orm = np.stack([U.down(ao, SS), U.down(rough, SS), U.down(metal, SS)], axis=-1)
    return U.u8(orm)


if __name__ == '__main__':
    out = U.parse_out('ceiling_orm.png')
    arr = generate()
    nb, sha = U.write_deterministic_png(arr, out)
    print(f'ceiling_orm -> {out} bytes={nb} sha256={sha}')
