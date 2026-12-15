"""Deterministic remake core for Area 7 plinth maps (Dec 14, 2026 remake).

IMPORTANT: This is a newly authored remake script (Dec 14, 2026), NOT the original unsaved Trial 40 source.
It deterministically generates public/assets/gallery/architecture/maps/plinth_{albedo,normal,orm}.png
from pipeline/blender/gallery_hall/inputs/t37_orig/ using fixed seeds (3701..3705 for limestone faces,
Trial 40 chamfer/corner/foot-lip catchlight, and seed 2212 for upper bevel chips).

Invoked by the per-map kept scripts:
  pipeline/blender/gallery_hall/remake_plinth_albedo.py
  pipeline/blender/gallery_hall/remake_plinth_normal.py
  pipeline/blender/gallery_hall/remake_plinth_orm.py
"""
import os
import sys
import io
import zlib
import struct
import hashlib
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

sys.dont_write_bytecode = True

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..'))
ORIG_DIR = os.path.join(REPO, 'pipeline', 'blender', 'gallery_hall', 'inputs', 't37_orig')
MAPS_DIR = os.path.join(REPO, 'public', 'assets', 'gallery', 'architecture', 'maps')

S = 1024
BEVEL = 0.3317 * S - 0.3241 * S
CM_BEVEL = 5.66 / BEVEL
CM_FACE = 100.0 / 361.0
FACE_ROWS = 16
PAD = 3
PALE = 0.15
EDGES = [
    ('front +z', 0.3241 * S, 0.0145 * S, 0.5510 * S),
    ('right +x', 0.3241 * S, 0.5800 * S, 0.9786 * S),
    ('back -z', 0.0690 * S, 0.0145 * S, 0.5510 * S),
    ('left -x', 0.0690 * S, 0.5800 * S, 0.9786 * S),
]


def parse_out(default_name):
    argv = sys.argv[1:]
    for i, a in enumerate(argv):
        if a == '--out' and i + 1 < len(argv):
            return argv[i + 1]
    return os.path.join(MAPS_DIR, default_name)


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


def _tile_fbm(H, W, octaves, seed):
    rng = np.random.default_rng(seed)
    acc = np.zeros((H, W), dtype=np.float32)
    amp_sum = 0.0
    for fx_n, fy_n, amp in octaves:
        grid = rng.standard_normal((fy_n, fx_n)).astype(np.float32)
        ys = np.linspace(0, fy_n, H, endpoint=False)
        xs = np.linspace(0, fx_n, W, endpoint=False)
        y0 = np.floor(ys).astype(int) % fy_n
        x0 = np.floor(xs).astype(int) % fx_n
        y1 = (y0 + 1) % fy_n
        x1 = (x0 + 1) % fx_n
        fy = ys - np.floor(ys)
        fy = fy * fy * (3 - 2 * fy)
        fx = xs - np.floor(xs)
        fx = fx * fx * (3 - 2 * fx)
        v = (
            (grid[np.ix_(y0, x0)] * (1 - fx[None, :]) + grid[np.ix_(y0, x1)] * fx[None, :]) * (1 - fy[:, None])
            + (grid[np.ix_(y1, x0)] * (1 - fx[None, :]) + grid[np.ix_(y1, x1)] * fx[None, :]) * fy[:, None]
        )
        acc += v * amp
        amp_sum += amp
    return acc / max(amp_sum, 1e-6)


def _chips_for(rng, c0, c1):
    n = (c1 - c0) / 549.0
    out = []
    for _ in range(int(round(11 * n))):
        out.append((rng.uniform(c0 + 8, c1 - 8), rng.uniform(2.5, 7.0), 0.0, rng.uniform(1.6, 4.2), rng.uniform(0.25, 0.6), 0))
    for _ in range(int(round(15 * n))):
        out.append((rng.uniform(c0 + 8, c1 - 8), rng.uniform(3.0, 9.0), rng.uniform(1.0, 3.2), rng.uniform(3.0, 11.0), rng.uniform(0.3, 0.8), 1))
    for _ in range(max(1, int(round(2 * n)))):
        out.append((rng.uniform(c0 + 30, c1 - 30), rng.uniform(6.0, 12.0), BEVEL, rng.uniform(6.0, 13.0), rng.uniform(0.6, 1.0), 2))
    for arris in (0, 1):
        for _ in range(int(round(38 * n))):
            out.append((rng.uniform(c0 + 4, c1 - 4), rng.uniform(1.4, 5.0), rng.uniform(0.8, 1.6) * arris,
                        rng.uniform(1.2, 2.6), rng.uniform(0.08, 0.22), arris))
    return out


def _depth_field(rng, row0, c0, c1):
    r_from = int(np.floor(row0)) - PAD
    r_to = int(np.ceil(row0 + BEVEL)) + FACE_ROWS
    ca, cb = int(np.ceil(c0)), int(np.floor(c1))
    rows = np.arange(r_from, r_to)[:, None] + 0.5
    cols = np.arange(ca, cb)[None, :] + 0.5
    t = np.maximum(rows - row0, 0.5)
    wob = gaussian_filter(rng.standard_normal((r_to - r_from, cb - ca)), 2.4)
    wob = wob / (wob.std() + 1e-9)
    depth = np.zeros((r_to - r_from, cb - ca))
    for (cc, half, up, down, deep, arris) in _chips_for(rng, c0, c1):
        t0 = 0.0 if arris == 0 else BEVEL
        dt = t - t0
        reach = np.where(dt < 0, max(up, 1e-3), down)
        r2 = ((cols - cc) / half) ** 2 + (dt / reach) ** 2
        r2 = r2 * (1.0 + 0.22 * wob) ** 2
        scoop = deep * np.clip(1.0 - r2, 0.0, 1.0)
        if arris != 0 and up <= 0.0:
            scoop = np.where(dt < 0, 0.0, scoop)
        depth = np.maximum(depth, scoop)
    ends = np.clip(np.minimum(cols - c0, c1 - cols) / 4.0, 0.0, 1.0)
    lower = np.clip((row0 + BEVEL + FACE_ROWS - rows) / 3.0, 0.0, 1.0)
    return r_from, ca, depth * ends * lower


def build_all_plinth_maps():
    alb_orig = np.array(Image.open(os.path.join(ORIG_DIR, 'plinth_albedo.png')), dtype=np.float32) / 255.0
    nrm_orig = np.array(Image.open(os.path.join(ORIG_DIR, 'plinth_normal.png')), dtype=np.float32) / 255.0
    orm_orig = np.array(Image.open(os.path.join(ORIG_DIR, 'plinth_orm.png')), dtype=np.float32) / 255.0
    H, W, _ = alb_orig.shape

    ys = np.arange(H, dtype=np.float32)
    def band(y0, y1, feather=8.0):
        return np.clip((ys - y0) / feather, 0.0, 1.0) * np.clip((y1 - ys) / feather, 0.0, 1.0)
    face_mask = (band(96, 322, 8.0) + band(358, 572, 8.0))[:, None]

    strata = _tile_fbm(H, W, [(8, 24, 0.55), (16, 48, 0.30), (32, 96, 0.15)], seed=3701)
    broad_weath = _tile_fbm(H, W, [(6, 6, 0.55), (12, 12, 0.30), (24, 24, 0.15)], seed=3702)
    fine_grain = _tile_fbm(H, W, [(48, 48, 0.50), (96, 96, 0.32), (192, 192, 0.18)], seed=3703)
    pit_field = _tile_fbm(H, W, [(28, 44, 0.60), (56, 88, 0.40)], seed=3704)
    pits = np.clip((pit_field - 0.34) / 0.28, 0.0, 1.0) ** 1.6
    crack_field = _tile_fbm(H, W, [(10, 10, 0.55), (20, 20, 0.30), (40, 40, 0.15)], seed=3705)
    crack_env = np.clip((broad_weath + 0.15) * 1.4, 0.0, 1.0)
    cracks = np.exp(-((crack_field / 0.042) ** 2)) * crack_env

    h_stone = (strata * 0.24 + broad_weath * 0.30 + fine_grain * 0.22 - pits * 0.52 - cracks * 0.42) * face_mask

    nx0 = nrm_orig[:, :, 0] * 2.0 - 1.0
    ny0 = nrm_orig[:, :, 1] * 2.0 - 1.0
    nz0 = np.maximum(nrm_orig[:, :, 2] * 2.0 - 1.0, 0.1)
    dh_dx = (np.roll(h_stone, -1, axis=1) - np.roll(h_stone, 1, axis=1)) * 0.5
    dh_dy = (np.roll(h_stone, -1, axis=0) - np.roll(h_stone, 1, axis=0)) * 0.5
    strength = 3.8
    nx = nx0 - dh_dx * strength
    ny = ny0 - dh_dy * strength
    nz = nz0
    inv = 1.0 / np.sqrt(nx * nx + ny * ny + nz * nz + 1e-8)
    nx *= inv; ny *= inv; nz *= inv

    patina_mod = (1.0 + broad_weath * 0.075 + fine_grain * 0.035 - pits * 0.13 - cracks * 0.18)
    mineral_shift = np.stack([
        1.0 + broad_weath * 0.025,
        1.0 + broad_weath * 0.012,
        1.0 - broad_weath * 0.015,
    ], axis=-1)
    alb_mod = alb_orig * patina_mod[:, :, None] * mineral_shift
    alb_new = alb_orig * (1.0 - face_mask[:, :, None]) + alb_mod * face_mask[:, :, None]

    ao_new = orm_orig[:, :, 0] * (1.0 - face_mask * (pits * 0.18 + cracks * 0.24))
    rough_new = np.clip(
        orm_orig[:, :, 1] + face_mask * (-broad_weath * 0.05 + pits * 0.09 + cracks * 0.08),
        0.55, 0.98
    )
    metal_new = orm_orig[:, :, 2]

    # Trial 40 edge-catchlight pass (deterministic)
    yy_t40, xx_t40 = np.mgrid[0:H, 0:W].astype(np.float32)
    top_chamfer = ((((yy_t40 >= 70) & (yy_t40 <= 80)) | ((yy_t40 >= 331) & (yy_t40 <= 341))) & (xx_t40 >= 10) & (xx_t40 <= 1014)).astype(np.float32)
    in_b1 = ((yy_t40 >= 70) & (yy_t40 <= 317)).astype(np.float32)
    in_b2 = ((yy_t40 >= 331) & (yy_t40 <= 578)).astype(np.float32)
    foot_lip = in_b1 * np.exp(-0.5 * ((yy_t40 - 304.5) / 6.0) ** 2) + in_b2 * np.exp(-0.5 * ((yy_t40 - 565.5) / 6.0) ** 2)
    in_vert = (((yy_t40 >= 78) & (yy_t40 <= 317)) | ((yy_t40 >= 339) & (yy_t40 <= 578))).astype(np.float32)
    vert_corners = in_vert * (
        0.96 * np.exp(-0.5 * ((xx_t40 - 15.5) / 5.5) ** 2)
        + 1.00 * np.exp(-0.5 * ((xx_t40 - 589.5) / 7.5) ** 2)
        + 1.00 * np.exp(-0.5 * ((xx_t40 - 1005.5) / 7.0) ** 2)
    )
    edge_lift = np.clip(top_chamfer * 0.55 + foot_lip * 0.90 + vert_corners * 0.95, 0.0, 1.5)
    alb_t40 = np.clip(
        alb_new + np.stack([edge_lift * 0.068, edge_lift * 0.048, edge_lift * 0.026], axis=-1),
        0.0, 1.0,
    )
    ny_t40 = ny + foot_lip * 0.145
    inv_t40 = 1.0 / np.sqrt(nx * nx + ny_t40 * ny_t40 + nz * nz + 1e-8)
    nrm_t40 = np.stack([
        np.clip((nx * inv_t40 * 0.5 + 0.5) * 255.0, 0, 255),
        np.clip((ny_t40 * inv_t40 * 0.5 + 0.5) * 255.0, 0, 255),
        np.clip((nz * inv_t40 * 0.5 + 0.5) * 255.0, 0, 255),
    ], axis=-1).astype(np.float64)
    alb_u = np.clip(alb_t40 * 255.0, 0, 255).astype(np.uint8).astype(np.float64)

    ao_t40 = np.clip(ao_new + top_chamfer * 0.055 + foot_lip * 0.084 + vert_corners * 0.118, 0.25, 1.0)
    rough_t40 = np.clip(rough_new - top_chamfer * 0.188 - foot_lip * 0.175 - vert_corners * 0.250, 0.35, 0.98)
    orm_u8 = np.clip(np.stack([ao_t40, rough_t40, metal_new], axis=-1) * 255.0, 0, 255).astype(np.uint8)

    # Upper bevel chipping pass (deterministic seed 2212)
    rng = np.random.default_rng(2212)
    for _, row0, c0, c1 in EDGES:
        r_from, ca, depth = _depth_field(rng, row0, c0, c1)
        h, w = depth.shape
        rows = np.arange(r_from, r_from + h)[:, None] + 0.5
        cm_down = np.where(rows < row0 + BEVEL, CM_BEVEL, CM_FACE)
        su = np.clip(np.gradient(depth, axis=1) / CM_FACE, -1.2, 1.2)
        sv = np.clip(np.gradient(depth, axis=0) / cm_down, -1.2, 1.2)
        tile = nrm_t40[r_from:r_from + h, ca:ca + w]
        n = tile / 127.5 - 1.0
        nz_c = np.maximum(n[..., 2], 0.05)
        sx, sy = n[..., 0] / nz_c + su, n[..., 1] / nz_c + sv
        ln = np.sqrt(sx * sx + sy * sy + 1.0)
        new_n = np.stack([sx / ln, sy / ln, 1.0 / ln], axis=-1)
        touched = (depth > 0)[..., None]
        nrm_t40[r_from:r_from + h, ca:ca + w] = np.where(touched, np.clip(np.rint((new_n + 1.0) * 127.5), 0, 255), tile)
        frac = np.clip(depth / 0.6, 0.0, 1.0)[..., None]
        at = alb_u[r_from:r_from + h, ca:ca + w]
        alb_u[r_from:r_from + h, ca:ca + w] = np.where(touched, np.clip(np.rint(at * (1.0 + PALE * frac)), 0, 255), at)

    return alb_u.astype(np.uint8), nrm_t40.astype(np.uint8), orm_u8
