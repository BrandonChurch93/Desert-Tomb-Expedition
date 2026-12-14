"""Kept deterministic remake script for public/assets/gallery/architecture/maps/floor_albedo.png (Dec 14, 2026 remake).

IMPORTANT: This is a newly authored Dec 14, 2026 remake script.
It reads ONLY the committed CC0 Poly Haven source files under:
  pipeline/sources/polyhaven/coast_sand_01/coast_sand_01_{diff,rough,disp}_1k.png
(no network access at run time), regenerates the base flagstone + drifted sand floor sheet
(seed 1922), applies a deterministic Dec 14 remake of the unsaved Trial 31 slab-bevel highlight
pass, and then runs the two kept post-pass scripts in-tree:
  1. pipeline/blender/gallery_hall/weather_floor_albedo.py
  2. pipeline/blender/gallery_hall/settle_sand_in_floor_joints.py

Output: 2048x1024 8-bit RGB PNG (metadata-free, byte-for-byte deterministic across runs).
"""
import os
import sys
import io
import zlib
import struct
import hashlib
import tempfile
import subprocess
import numpy as np
import cv2
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

sys.dont_write_bytecode = True

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..'))
SRC_DIR = os.path.join(REPO, 'pipeline', 'sources', 'polyhaven', 'coast_sand_01')
HALL_DIR = os.path.join(REPO, 'pipeline', 'blender', 'gallery_hall')
DEFAULT_OUT = os.path.join(REPO, 'public', 'assets', 'gallery', 'architecture', 'maps', 'floor_albedo.png')

SEED = 1922
HALL_W = 8.8
FLOOR_TILE_L = 3.5

# Irregular flagstone course layout matching shipped floor_normal.png and floor_orm.png
# (measured in pixels on the 2048x1024 UV sheet; original Dec 5 r31b script was not kept).
COURSE_YS = (0, 168, 410, 594, 824)
COURSE_XS = (
    (460, 847, 1126, 1343, 1699),
    (313, 555, 902, 1102, 1293, 1555, 1787),
    (161, 400, 574, 856, 1074, 1359, 1671, 1857),
    (175, 482, 790, 1187, 1538, 1798),
    (210, 488, 887, 1218, 1613),
)


def parse_out():
    argv = sys.argv[1:]
    for i, a in enumerate(argv):
        if a == '--out' and i + 1 < len(argv):
            return argv[i + 1]
    return DEFAULT_OUT


def write_deterministic_rgb_png(arr_u8, path):
    assert arr_u8.dtype == np.uint8 and arr_u8.ndim == 3 and arr_u8.shape[2] == 3
    buf = io.BytesIO()
    Image.fromarray(arr_u8, 'RGB').save(buf, format='PNG', compress_level=9, optimize=True)
    data = buf.getvalue()
    i = 8
    kept = []
    while i < len(data):
        n, tag = struct.unpack('>I4s', data[i:i + 8])
        payload = data[i + 8:i + 8 + n]
        if tag in (b'IHDR', b'IDAT', b'IEND'):
            kept.append((tag, payload))
        i += 12 + n
    png = b'\x89PNG\r\n\x1a\n' + b''.join(
        struct.pack('>I', len(p)) + t + p + struct.pack('>I', zlib.crc32(t + p) & 0xFFFFFFFF)
        for t, p in kept
    )
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    tmp = path + '.tmp'
    with open(tmp, 'wb') as f:
        f.write(png)
    os.replace(tmp, path)
    return len(png), hashlib.sha256(png).hexdigest()


def _src(kind):
    im = Image.open(os.path.join(SRC_DIR, f'coast_sand_01_{kind}_1k.png')).convert('RGB' if kind == 'diff' else 'L')
    return np.asarray(im).astype(np.float32) / 255.0


def _tile(a, h, w, scale=1.0, off=(0, 0)):
    ys = ((np.arange(h) * scale + off[0]) % a.shape[0]).astype(np.int32)
    xs = ((np.arange(w) * scale + off[1]) % a.shape[1]).astype(np.int32)
    return a[ys][:, xs]


def _fbm(h, w, beta=1.8, seed=0):
    rng = np.random.default_rng(SEED + seed)
    f = np.fft.rfft2(rng.standard_normal((h, w)))
    fy = np.fft.fftfreq(h)[:, None]
    fx = np.fft.rfftfreq(w)[None, :]
    k = np.sqrt(fy * fy + fx * fx)
    k[0, 0] = 1.0
    a = np.fft.irfft2(f / (k ** beta), s=(h, w))
    a = (a - a.min()) / (a.max() - a.min())
    return a.astype(np.float32)


def _mix(a, b, m):
    m = m[..., None] if a.ndim == 3 and m.ndim == 2 else m
    return a * (1.0 - m) + b * m


def _stone(h, w, px_per_m, tint, seed, src_m=1.4):
    d = _src('diff')
    r = _src('rough')
    hm = _src('disp')
    sc = d.shape[0] / (src_m * px_per_m)
    alb = cv2.GaussianBlur(_tile(d, h, w, sc, (seed * 37, seed * 91)), (0, 0), 1.8)
    rg = cv2.GaussianBlur(_tile(r, h, w, sc, (seed * 37, seed * 91)), (0, 0), 1.4)
    hh = cv2.GaussianBlur(_tile(hm, h, w, sc, (seed * 37, seed * 91)), (0, 0), 1.4)
    lum = alb.mean(2, keepdims=True)
    alb = (lum * 0.55 + alb * 0.45) * (np.array(tint, np.float32) / max(1e-3, float(lum.mean())))
    return np.clip(alb, 0.0, 1.0), rg, hh


def build_base_floor():
    """Base flagstone + drifted sand floor sheet from committed CC0 coast_sand_01 1K source (SEED=1922)."""
    W, Hh = 2048, 1024
    ppm_u = W / HALL_W
    alb, rg, _ = _stone(Hh, W, ppm_u, (0.625, 0.555, 0.510), 5)
    rng = np.random.default_rng(SEED + 7)
    row_edges = list(COURSE_YS) + [Hh]
    slab_id = np.zeros((Hh, W), np.float32)
    jm = Image.new('L', (W, Hh), 0)
    dr = ImageDraw.Draw(jm)
    for r in range(len(COURSE_YS)):
        y0, y1 = row_edges[r], row_edges[r + 1]
        dr.line([(0, y0), (W - 1, y0)], fill=255, width=3)
        if y0 == 0:
            dr.line([(0, Hh - 1), (W - 1, Hh - 1)], fill=255, width=2)
        xs = list(COURSE_XS[r])
        bounds = [0] + xs + [W]
        for i in range(len(bounds) - 1):
            slab_id[y0:y1, bounds[i]:bounds[i + 1]] = rng.uniform(0, 1)
        for x in xs:
            dr.line([(x, y0), (x + rng.normal(0, 1.5), y1)], fill=255, width=3)
    joint = cv2.GaussianBlur(np.asarray(jm).astype(np.float32) / 255.0, (0, 0), 1.0)
    tone = 0.84 + 0.30 * slab_id + 0.10 * _fbm(Hh, W, 2.0, 41)
    alb = alb * tone[..., None]
    Xc = (np.arange(W)[None, :] / W - 0.5) * HALL_W
    alb = np.clip(alb * (0.87 + 0.2125 * np.exp(-(Xc / 0.95) ** 2))[..., None], 0.0, 0.92)
    alb = _mix(alb, np.array([0.10, 0.08, 0.06], np.float32)[None, None, :], np.clip(joint * 1.3, 0.0, 1.0) * 0.85)

    cr = Image.new('L', (W, Hh), 0)
    dr = ImageDraw.Draw(cr)
    for _ in range(7):
        x, y = rng.uniform(0.2, 0.8) * W, rng.uniform(0, Hh)
        for _ in range(18):
            nx, ny = x + rng.normal(0, 14), y + rng.uniform(4, 16)
            dr.line([(x, y % Hh), (nx, ny % Hh)], fill=200, width=1)
            x, y = nx, ny
    crk = cv2.GaussianBlur(np.asarray(cr).astype(np.float32) / 255.0, (0, 0), 0.7)
    alb = alb * (1.0 - 0.6 * crk[..., None])

    sd = _src('diff')
    sand = cv2.GaussianBlur(_tile(sd, Hh, W, sd.shape[0] / (1.5 * ppm_u)), (0, 0), 1.6)
    sand = sand / sand.mean((0, 1), keepdims=True) * np.array([0.72, 0.64, 0.53], np.float32)[None, None, :]
    X = (np.arange(W)[None, :] / W - 0.5) * HALL_W
    n = _fbm(Hh, W, 2.2, 42)
    n2 = _fbm(Hh, W, 1.4, 43)
    hf = _fbm(Hh, W, 0.9, 44)
    ax = np.abs(X)
    edge = np.clip((ax - (1.62 + 0.9 * (n - 0.5))) / 0.9, 0.0, 1.0)
    edge = np.clip(edge * edge * (3.0 - 2.0 * edge) * 1.5 - 0.55 * hf * (1.0 - edge), 0.0, 1.0)
    edge = np.maximum(edge, np.clip((ax - 2.30) / 0.35, 0.0, 1.0))
    n3 = cv2.resize(_fbm(Hh // 4, W // 16, 1.5, 46), (W, Hh), interpolation=cv2.INTER_CUBIC)
    thin = (
        np.clip((n2 - 0.55) * 4.0, 0.0, 1.0) * 0.55 * (0.50 + 0.50 * np.clip(ax / 4.4, 0.0, 1.0))
        + np.clip((n3 - 0.60) * 3.5, 0.0, 1.0) * 0.45 * (0.35 + 0.65 * hf)
    )
    injoint = np.clip(joint * 1.4, 0.0, 1.0) * np.clip((ax - 0.5) / 1.3, 0.25, 1.0) * 0.9
    Zt = (np.arange(Hh)[:, None] + 0.5) / Hh * FLOOR_TILE_L
    along = np.minimum(np.abs(Zt - 1.70), np.abs(Zt - 1.80))
    reach = 0.80 + 0.40 * _fbm(Hh, W, 1.6, 45) + 0.18 * np.clip(1.0 - np.abs(along - 0.6) / 0.3, 0.0, 1.0)
    drift = np.clip(1.0 - (2.65 - ax) / reach, 0.0, 1.0) * np.clip((1.25 - along) / 0.45, 0.0, 1.0) * (ax < 2.75)
    drift = np.clip(drift * 2.4 - 0.45 * hf * (1.0 - drift), 0.0, 1.0)
    sm = np.clip(np.maximum(np.maximum(edge + thin, injoint), drift), 0.0, 1.0)

    alb = alb * np.array([0.94, 1.06, 1.18], np.float32)[None, None, :]
    alb = _mix(alb, sand, sm)
    alb = alb * (1.0 - 0.20 * np.clip((ax - 2.0) / 0.7, 0.0, 1.0) * (1.0 - 0.5 * sm))[..., None]

    # Dec 14, 2026 remake of unsaved Trial 31 slab-bevel highlight step:
    # Subtle worn stone arris catchlight flanking the exposed flagstone joints (masked away from sand drifts).
    dist = ndi.distance_transform_edt(joint < 0.25).astype(np.float32)
    bevel_band = np.exp(-0.5 * ((dist - 3.5) / 2.2) ** 2) * (1.0 - sm) * (1.0 - np.clip(joint * 2.0, 0.0, 1.0))
    alb = np.clip(alb * (1.0 + 0.055 * bevel_band[..., None]), 0.0, 1.0)

    rough = np.clip(0.45 + 0.08 * rg, 0.0, 0.62) * (1.0 - sm) + 0.96 * sm
    ao = 1.0 - 0.55 * np.clip(joint * 1.2, 0.0, 1.0)
    metal = np.zeros((Hh, W), np.float32)

    alb_u8 = (np.clip(alb, 0.0, 1.0) * 255.0 + 0.5).astype(np.uint8)
    orm_u8 = (np.clip(np.dstack([ao, rough, metal]), 0.0, 1.0) * 255.0 + 0.5).astype(np.uint8)
    return alb_u8, orm_u8


def main():
    out = parse_out()
    alb_u8, orm_u8 = build_base_floor()
    with tempfile.TemporaryDirectory(prefix='remake_floor_albedo_') as td:
        base_p = os.path.join(td, 'base.png')
        orm_p = os.path.join(td, 'orm.png')
        weath_p = os.path.join(td, 'weath.png')
        final_p = os.path.join(td, 'final.png')
        Image.fromarray(alb_u8, 'RGB').save(base_p)
        Image.fromarray(orm_u8, 'RGB').save(orm_p)
        subprocess.run(
            [sys.executable, os.path.join(HALL_DIR, 'weather_floor_albedo.py'), base_p, orm_p, weath_p],
            check=True,
        )
        subprocess.run(
            [sys.executable, os.path.join(HALL_DIR, 'settle_sand_in_floor_joints.py'), weath_p, orm_p, final_p],
            check=True,
        )
        final_u8 = np.asarray(Image.open(final_p).convert('RGB'), dtype=np.uint8)
    nb, sha = write_deterministic_rgb_png(final_u8, out)
    print(f'floor_albedo -> {out} bytes={nb} sha256={sha}')


if __name__ == '__main__':
    main()
