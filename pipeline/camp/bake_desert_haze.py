#!/usr/bin/env python3
"""
Deterministic bake for Dig Camp desert haze wisps (Ruling 507e(2b) #2).

Synthesizes a 384x192 full-precision 32-bit RGBA wind-sheared, domain-warped
desert sand-drift plume texture with directional sunset forward-scattering
(warm golden-cream sunlit upper/right wisps over warm ochre-sand core) and
deeply feathered, noise-broken edges that drop cleanly to alpha = 0 before all
four borders.

Outputs (byte-deterministic):
  - public/assets/camp/camp_desert_haze.png            (384x192 RGBA, film / preview)
  - public/assets/camp/camp_desert_haze_playable.webp  (256x128 RGBA, rough / play-only)
"""
from __future__ import annotations

import hashlib
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

REPO = Path(__file__).resolve().parents[2]
OUT_PNG = REPO / "public" / "assets" / "camp" / "camp_desert_haze.png"
OUT_WEBP = REPO / "public" / "assets" / "camp" / "camp_desert_haze_playable.webp"

W = 384
H = 192
PLAY_W = 256
PLAY_H = 128


def _hash2(ix: np.ndarray, iy: np.ndarray, seed: int) -> np.ndarray:
    n = (ix.astype(np.int64) * 374761393 + iy.astype(np.int64) * 668265263 + seed * 1442695041) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    n = n ^ (n >> 16)
    return n.astype(np.float64) / 4294967295.0


def value_noise(x: np.ndarray, y: np.ndarray, seed: int) -> np.ndarray:
    ix = np.floor(x).astype(np.int64)
    iy = np.floor(y).astype(np.int64)
    fx = x - ix
    fy = y - iy
    ux = fx * fx * fx * (fx * (fx * 6.0 - 15.0) + 10.0)
    uy = fy * fy * fy * (fy * (fy * 6.0 - 15.0) + 10.0)

    v00 = _hash2(ix, iy, seed)
    v10 = _hash2(ix + 1, iy, seed)
    v01 = _hash2(ix, iy + 1, seed)
    v11 = _hash2(ix + 1, iy + 1, seed)

    nx0 = v00 + (v10 - v00) * ux
    nx1 = v01 + (v11 - v01) * ux
    return nx0 + (nx1 - nx0) * uy


def fbm(x: np.ndarray, y: np.ndarray, octaves: int, seed: int, lacunarity: float = 2.05, gain: float = 0.52) -> np.ndarray:
    total = np.zeros_like(x, dtype=np.float64)
    amp = 1.0
    freq = 1.0
    norm = 0.0
    for i in range(octaves):
        total += amp * value_noise(x * freq + i * 17.3, y * freq - i * 11.7, seed + i * 31)
        norm += amp
        amp *= gain
        freq *= lacunarity
    return total / norm


def smoothstep(e0: float, e1: float, x: np.ndarray) -> np.ndarray:
    t = np.clip((x - e0) / (e1 - e0), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def bake() -> None:
    # Three.js Texture with flipY = false:
    #   row 0 (top of PNG)    -> v = 0 (bottom of plane, sand/dune contact)
    #   row H-1 (bottom PNG)  -> v = 1 (top of plane, skyward wispy edge)
    u = np.linspace(0.0, 1.0, W, dtype=np.float64)[None, :]
    v = np.linspace(0.0, 1.0, H, dtype=np.float64)[:, None]
    U = np.broadcast_to(u, (H, W))
    V = np.broadcast_to(v, (H, W))

    # Wind shear: blowing right-to-left (-u) with gentle upward drift as sand trails leftward
    shear_u = U * 3.4 + V * 0.95
    shear_v = V * 2.8 - U * 0.22

    # Two-stage domain warp for natural billowing desert dust plumes
    warp_x1 = fbm(shear_u * 1.05 + 2.1, shear_v * 1.2 + 5.4, 4, seed=50721) - 0.5
    warp_y1 = fbm(shear_u * 1.05 + 9.7, shear_v * 1.2 + 1.8, 4, seed=50722) - 0.5

    wu = shear_u + warp_x1 * 1.15
    wv = shear_v + warp_y1 * 0.72

    warp_x2 = fbm(wu * 2.0 + 4.3, wv * 2.1 + 7.1, 3, seed=50723) - 0.5
    warp_y2 = fbm(wu * 2.0 + 12.6, wv * 2.1 + 3.2, 3, seed=50724) - 0.5

    # Soft billowing dust body + wind-streaked sand filaments
    billow = fbm(wu * 1.25 + warp_x2 * 0.45, wv * 1.45 + warp_y2 * 0.35, 5, seed=50725)
    filaments = fbm(wu * 2.6 + warp_x2 * 0.65, wv * 4.4 + warp_y2 * 0.28, 4, seed=50726)
    ridge = 1.0 - np.abs(2.0 * filaments - 1.0)
    ridge = np.power(np.clip(ridge, 0.0, 1.0), 1.45)

    # Smooth, continuous misty density (softer contrast than clouds, like sunlit blowing sand)
    body = smoothstep(0.18, 0.82, billow)
    raw_density = 0.74 * body + 0.26 * ridge * smoothstep(0.22, 0.76, billow)

    # Horizontal envelope: wide soft taper so adjacent cards overlap invisibly
    edge_u = smoothstep(0.02, 0.28, U) * smoothstep(0.98, 0.72, U)
    edge_u = np.power(edge_u, 1.35)

    # Vertical envelope:
    # - Deeply feathered ground-kiss entry near v = 0.10..0.48 so low sand mist dissolves seamlessly
    # - Organic noise-modulated upper dissolve well before v = 0.96
    bottom_fade = smoothstep(0.10, 0.48, V)
    top_ceiling = 0.66 + 0.24 * (billow - 0.35) + 0.08 * warp_y1
    top_fade = 1.0 - smoothstep(0.18, np.clip(top_ceiling, 0.44, 0.92), V)
    top_guard = smoothstep(0.98, 0.80, V)

    alpha = np.clip(edge_u * bottom_fade * top_fade * top_guard * raw_density * 1.18, 0.0, 1.0)

    # Directional sunset forward-scattering:
    # Warm sunlit sand-gold (#ffcf86) over warm desert ochre (#dca058) — no cool whitish-gray cast
    dy = np.gradient(billow, axis=0)
    dx = np.gradient(billow, axis=1)
    crest_light = np.clip(0.5 + 1.4 * (-dy) + 0.8 * dx, 0.0, 1.0)
    sun_scatter = np.clip(0.20 + 0.44 * V + 0.20 * U + 0.20 * crest_light - 0.16 * raw_density, 0.0, 1.0)

    r = 236.0 + (255.0 - 236.0) * sun_scatter
    g = 186.0 + (214.0 - 186.0) * sun_scatter
    b = 114.0 + (148.0 - 114.0) * sun_scatter

    # Silky photographic mist softening via wider Gaussian blur on alpha & color
    rgb_img = Image.fromarray(
        np.stack(
            [
                np.clip(np.round(r), 0, 255).astype(np.uint8),
                np.clip(np.round(g), 0, 255).astype(np.uint8),
                np.clip(np.round(b), 0, 255).astype(np.uint8),
            ],
            axis=-1,
        ),
        mode="RGB",
    ).filter(ImageFilter.GaussianBlur(radius=1.6))

    alpha_u8 = np.clip(np.round(alpha * 255.0), 0, 255).astype(np.uint8)
    alpha_img = Image.fromarray(alpha_u8, mode="L").filter(ImageFilter.GaussianBlur(radius=2.6))
    # Guarantee exact 0 alpha on the 2-px outer border for clamp-to-edge cleanliness
    a_arr = np.array(alpha_img, dtype=np.uint8)
    a_arr[:2, :] = 0
    a_arr[-2:, :] = 0
    a_arr[:, :2] = 0
    a_arr[:, -2:] = 0
    # Zero out imperceptible < 2/255 tail for clean PNG/WebP compression
    a_arr[a_arr < 2] = 0

    rgb_arr = np.array(rgb_img, dtype=np.uint8)
    # Neutralize RGB in fully transparent pixels so PNG deflate compresses cleanly without fringe
    mask0 = a_arr == 0
    rgb_arr[mask0] = (232, 184, 118)

    rgba = np.dstack([rgb_arr, a_arr])
    img = Image.fromarray(rgba, mode="RGBA")

    OUT_PNG.parent.mkdir(parents=True, exist_ok=True)
    img.save(OUT_PNG, format="PNG", optimize=True, compress_level=9)

    play_img = img.resize((PLAY_W, PLAY_H), Image.Resampling.LANCZOS)
    play_img.save(OUT_WEBP, format="WEBP", quality=80, method=6)

    for p in (OUT_PNG, OUT_WEBP):
        data = p.read_bytes()
        sha = hashlib.sha256(data).hexdigest()
        print(f"{p.relative_to(REPO)}: {len(data)} B  sha256={sha}")


if __name__ == "__main__":
    bake()
