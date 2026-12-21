"""Shared deterministic utilities for Area 7 gallery map remake scripts (Dec 14, 2026 remakes)."""
import os
import sys
import zlib
import struct
import hashlib
import math
import numpy as np

sys.dont_write_bytecode = True

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..'))
MAPS_DIR = os.path.join(REPO, 'public', 'assets', 'gallery', 'architecture', 'maps')
SEED = 1922


def parse_out(default_name):
    argv = sys.argv[1:]
    for i, a in enumerate(argv):
        if a == '--out' and i + 1 < len(argv):
            return argv[i + 1]
    return os.path.join(MAPS_DIR, default_name)


def write_deterministic_png(arr_u8, path):
    """Write a metadata-free 8-bit RGB or RGBA PNG (IHDR + IDAT + IEND only) with optimal PNG compression."""
    import io
    from PIL import Image
    assert arr_u8.dtype == np.uint8 and arr_u8.ndim == 3 and arr_u8.shape[2] in (3, 4)
    mode = 'RGB' if arr_u8.shape[2] == 3 else 'RGBA'
    buf = io.BytesIO()
    Image.fromarray(arr_u8, mode).save(buf, format='PNG', compress_level=9, optimize=True)
    data = buf.getvalue()
    # Keep strictly critical chunks (IHDR, IDAT, IEND) for 100% byte-for-byte determinism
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


def u8(a):
    return (np.clip(a, 0.0, 1.0) * 255.0 + 0.5).astype(np.uint8)


def down(a, f):
    if f == 1:
        return a
    h, w = a.shape[:2]
    sh = (h // f, f, w // f, f) + a.shape[2:]
    return a.reshape(sh).mean(axis=(1, 3))


def mix(a, b, m):
    if a.ndim == 3 and m.ndim == 2:
        m = m[..., None]
    return a * (1.0 - m) + b * m


def fbm(h, w, beta=1.8, seed=0):
    rng = np.random.default_rng(SEED + seed)
    f = np.fft.rfft2(rng.standard_normal((h, w)))
    fy = np.fft.fftfreq(h)[:, None]
    fx = np.fft.rfftfreq(w)[None, :]
    k = np.sqrt(fy * fy + fx * fx)
    k[0, 0] = 1.0
    a = np.fft.irfft2(f / (k ** beta), s=(h, w))
    a = (a - a.min()) / max(1e-12, float(a.max() - a.min()))
    return a.astype(np.float32)


def normal_from_height(hm, strength_px, wrap=(True, True)):
    p = np.pad(hm, 1, mode='wrap') if all(wrap) else np.pad(hm, 1, mode='edge')
    dx = (p[1:-1, 2:] - p[1:-1, :-2]) * 0.5 * strength_px
    dy = (p[2:, 1:-1] - p[:-2, 1:-1]) * 0.5 * strength_px
    nx = -dx
    ny = dy
    nz = np.ones_like(hm)
    inv = 1.0 / np.sqrt(nx * nx + ny * ny + nz * nz)
    return np.stack([nx * inv * 0.5 + 0.5, ny * inv * 0.5 + 0.5, nz * inv * 0.5 + 0.5], axis=-1).astype(np.float32)


def star_mask(cx, cy, r, rot=0.0):
    pts = []
    for k in range(10):
        ang = rot + k * math.pi / 5.0 - math.pi / 2.0
        rad = r if (k % 2 == 0) else r * 0.36
        pts.append((cx + math.cos(ang) * rad, cy + math.sin(ang) * rad))
    return pts
