"""Kept remake script for public/assets/gallery/architecture/maps/floor_orm.png (Dec 14, 2026 remake).

Pure procedural 2048x1024 RGB ORM map (R=flagstone joint AO, G=roughness of worn limestone slabs vs drifted sand,
B=0 metal) aligned with the Area 7 floor slab grid (HALL_W=8.8, FLOOR_TILE_L=3.5, SLAB_ALONG=0.70, SEED+7).
Deterministic across runs.
"""
import os, sys, numpy as np, cv2
from PIL import Image, ImageDraw
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import remake_maps_util as U

HALL_W = 8.8
FLOOR_TILE_L = 3.5
SLAB_ALONG = 0.70


def floor_geometry():
    W, Hh = 2048, 1024
    ppm_u = W / HALL_W
    rng = np.random.default_rng(U.SEED + 7)
    rows = int(round(FLOOR_TILE_L / SLAB_ALONG))
    rh = Hh / rows
    jm = Image.new('L', (W, Hh), 0)
    dr = ImageDraw.Draw(jm)
    for r in range(rows):
        y = int(r * rh)
        dr.line([(0, y), (W, y)], fill=255, width=3)
        x = rng.uniform(0.2, 1.2) * ppm_u
        while x < W:
            dr.line([(x, y), (x + rng.normal(0, 2), y + rh)], fill=255, width=3)
            x += rng.uniform(1.15, 2.0) * ppm_u
            rng.uniform(0, 1)  # consume same RNG draw as slab_id
    joint = cv2.GaussianBlur(np.asarray(jm).astype(np.float32) / 255.0, (0, 0), 1.0)
    cr = Image.new('L', (W, Hh), 0)
    drc = ImageDraw.Draw(cr)
    for _ in range(7):
        x, y = rng.uniform(0.2, 0.8) * W, rng.uniform(0, Hh)
        for _ in range(18):
            nx, ny = x + rng.normal(0, 14), y + rng.uniform(4, 16)
            drc.line([(x, y % Hh), (nx, ny % Hh)], fill=200, width=1)
            x, y = nx, ny
    crk = cv2.GaussianBlur(np.asarray(cr).astype(np.float32) / 255.0, (0, 0), 0.7)
    X = (np.arange(W)[None, :] / W - 0.5) * HALL_W
    ax = np.abs(X)
    n = U.fbm(Hh, W, 2.2, 42)
    n2 = U.fbm(Hh, W, 1.4, 43)
    hf = U.fbm(Hh, W, 0.9, 44)
    edge = np.clip((ax - (1.62 + 0.9 * (n - 0.5))) / 0.9, 0.0, 1.0)
    edge = np.clip(edge * edge * (3.0 - 2.0 * edge) * 1.5 - 0.55 * hf * (1.0 - edge), 0.0, 1.0)
    edge = np.maximum(edge, np.clip((ax - 2.30) / 0.35, 0.0, 1.0))
    n3 = cv2.resize(U.fbm(Hh // 4, W // 16, 1.5, 46), (W, Hh), interpolation=cv2.INTER_CUBIC)
    thin = np.clip((n2 - 0.55) * 4.0, 0.0, 1.0) * 0.55 * (0.50 + 0.50 * np.clip(ax / 4.4, 0.0, 1.0)) + \
           np.clip((n3 - 0.60) * 3.5, 0.0, 1.0) * 0.45 * (0.35 + 0.65 * hf)
    injoint = np.clip(joint * 1.4, 0.0, 1.0) * np.clip((ax - 0.5) / 1.3, 0.25, 1.0) * 0.9
    Zt = (np.arange(Hh)[:, None] + 0.5) / Hh * FLOOR_TILE_L
    along = np.minimum(np.abs(Zt - 1.70), np.abs(Zt - 1.80))
    reach = 0.80 + 0.40 * U.fbm(Hh, W, 1.6, 45) + 0.18 * np.clip(1.0 - np.abs(along - 0.6) / 0.3, 0.0, 1.0)
    drift = np.clip(1.0 - (2.65 - ax) / reach, 0.0, 1.0) * np.clip((1.25 - along) / 0.45, 0.0, 1.0) * (ax < 2.75)
    drift = np.clip(drift * 2.4 - 0.45 * hf * (1.0 - drift), 0.0, 1.0)
    sm = np.clip(np.maximum(np.maximum(edge + thin, injoint), drift), 0.0, 1.0)
    return joint, crk, injoint, sm, n, ax, rng


def generate():
    joint, crk, injoint, sm, n, ax, _ = floor_geometry()
    Hh, W = joint.shape
    rg = 0.65 * U.fbm(Hh, W, 1.5, 47) + 0.35 * U.fbm(Hh, W, 0.8, 48)
    # Worn aisle slabs are smoother down the middle (rough ~0.36..0.52), drifted sand is rougher (~0.66..0.82)
    aisle_wear = np.exp(-(ax / 1.4) ** 2)
    slab_rough = np.clip(0.46 - 0.10 * aisle_wear + 0.10 * rg, 0.32, 0.68)
    rough = slab_rough * (1.0 - sm) + np.clip(0.68 + 0.12 * rg, 0.60, 0.94) * sm
    ao = np.clip(0.975 - 0.38 * np.clip(joint * 1.2, 0.0, 1.0) * (1.0 - sm) - 0.10 * crk * (1.0 - sm), 0.60, 0.985)
    metal = np.zeros((Hh, W), np.float32)
    return U.u8(np.stack([ao, rough, metal], axis=-1))


if __name__ == '__main__':
    out = U.parse_out('floor_orm.png')
    arr = generate()
    nb, sha = U.write_deterministic_png(arr, out)
    print(f'floor_orm -> {out} bytes={nb} sha256={sha}')
