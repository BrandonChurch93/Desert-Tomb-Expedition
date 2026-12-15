#!/usr/bin/env python3
"""Deterministic baker for Dig Camp golden sunset sky backdrop (Ruling 507e #5).

Produces two byte-reproducible RGBA textures under public/assets/camp/:
  - camp_sunset_sky.png (384x192 RGBA, film/preview)
  - camp_sunset_sky_playable.webp (384x192 RGBA, rough/playable)

Image orientation: visually right-side-up (y=0 zenith -> v=1, y=H-1 horizon -> v=0)
matching Three.js THREE.Texture default flipY=true on the inverted sky cylinder arc:
  - 4-stop natural desert dusk gradient (apricot-gold -> peach-coral -> dusty rose-taupe -> twilight slate-blue)
  - Warm golden solar bloom nestled in the upper-right sky notch (u=0.61, v=0.29)
  - 5 staggered wind-sheared high-altitude cirrus cloud ribbons with fine sunlit filaments
  - Subtle far-horizon layered desert mesa silhouettes in dusty rose-lavender mist
  - Wide horizontal and zenith alpha feathering so the arc dissolves seamlessly into the sky dome
"""

from __future__ import annotations

import hashlib
import math
from pathlib import Path
from PIL import Image

REPO_ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = REPO_ROOT / "public" / "assets" / "camp"
PNG_PATH = OUT_DIR / "camp_sunset_sky.png"
WEBP_PATH = OUT_DIR / "camp_sunset_sky_playable.webp"

WIDTH = 384
HEIGHT = 192


def clamp(v: float, lo: float = 0.0, hi: float = 1.0) -> float:
    return lo if v < lo else (hi if v > hi else v)


def smoothstep(e0: float, e1: float, x: float) -> float:
    t = clamp((x - e0) / (e1 - e0))
    return t * t * (3.0 - 2.0 * t)


def lerp(a: float, b: float, t: float) -> float:
    return a + (b - a) * t


def hash2(ix: int, iy: int) -> float:
    h = math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123
    return h - math.floor(h)


def vnoise2(x: float, y: float) -> float:
    ix = math.floor(x)
    iy = math.floor(y)
    fx = x - ix
    fy = y - iy
    ux = fx * fx * (3.0 - 2.0 * fx)
    uy = fy * fy * (3.0 - 2.0 * fy)
    a = hash2(ix, iy)
    b = hash2(ix + 1, iy)
    c = hash2(ix, iy + 1)
    d = hash2(ix + 1, iy + 1)
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy


def fbm_sky(x: float, y: float) -> float:
    return (
        vnoise2(x, y) * 0.50
        + vnoise2(x * 2.07 + 13.4, y * 2.03 + 7.1) * 0.28
        + vnoise2(x * 4.31 + 5.2, y * 4.19 + 19.8) * 0.14
        + vnoise2(x * 8.73 + 21.6, y * 8.41 + 3.9) * 0.08
    )


def bake_sunset_sky() -> Image.Image:
    img = Image.new("RGBA", (WIDTH, HEIGHT))
    px = img.load()
    assert px is not None

    for y in range(HEIGHT):
        # Image row y=0 is top (v=1 zenith), y=HEIGHT-1 is bottom (v=0 horizon)
        v = 1.0 - y / (HEIGHT - 1)
        t_low = smoothstep(0.24, 0.38, v)
        t_mid = smoothstep(0.36, 0.52, v)
        t_high = smoothstep(0.50, 0.74, v)

        base_r = lerp(240.0, 218.0, t_low)
        base_g = lerp(182.0, 156.0, t_low)
        base_b = lerp(128.0, 128.0, t_low)

        base_r = lerp(base_r, 156.0, t_mid)
        base_g = lerp(base_g, 132.0, t_mid)
        base_b = lerp(base_b, 148.0, t_mid)

        base_r = lerp(base_r, 106.0, t_high)
        base_g = lerp(base_g, 113.0, t_high)
        base_b = lerp(base_b, 148.0, t_high)

        cloud_band = smoothstep(0.30, 0.36, v) * (1.0 - smoothstep(0.82, 0.94, v))
        edge_top = clamp((0.98 - v) / 0.34)
        edge_top_smooth = math.pow(edge_top * edge_top * (3.0 - 2.0 * edge_top), 1.35)
        under_glow = smoothstep(0.76, 0.36, v)

        for x in range(WIDTH):
            u = x / (WIDTH - 1)
            r, g, b = base_r, base_g, base_b

            # Warm golden sunset bloom centered low in the upper-right sky notch
            dx = (u - 0.61) * 1.95
            dy = (v - 0.29) * 2.15
            d = math.hypot(dx, dy)
            sun_core = math.exp(-d * d * 15.0)
            sun_halo = math.exp(-d * 2.65) * 0.64
            r += sun_halo * 52.0 + sun_core * 70.0
            g += sun_halo * 44.0 + sun_core * 82.0
            b += sun_halo * 22.0 + sun_core * 76.0

            # High-altitude wind-sheared cirrus cloud wisps above cliff crest & canyon gap
            if cloud_band > 0.001:
                tilt_v = v + (u - 0.55) * 0.095
                warp = (vnoise2(u * 4.5 + 2.1, v * 10.0 + 1.3) - 0.5) * 0.030
                tv = tilt_v + warp

                band1 = math.exp(-math.pow((tv - 0.395) / 0.017, 2))
                band2 = math.exp(-math.pow((tv - 0.465) / 0.020, 2))
                band3 = math.exp(-math.pow((tv - 0.555) / 0.023, 2))
                band4 = math.exp(-math.pow((tv - 0.675) / 0.027, 2))
                band5 = math.exp(-math.pow((tv - 0.775) / 0.025, 2))
                ribbon = min(
                    1.0,
                    band1 * 0.92 + band2 * 1.00 + band3 * 0.90 + band4 * 0.95 + band5 * 0.85,
                )

                fbm_a = fbm_sky(u * 6.8 + tv * 3.2, tv * 34.0 + 4.1)
                fbm_b = fbm_sky(u * 13.5 - tv * 2.4 + 9.2, tv * 56.0 + 1.7)
                breakup = smoothstep(0.32, 0.64, fbm_a * 0.68 + fbm_b * 0.32)
                filament = smoothstep(0.40, 0.76, 1.0 - abs(fbm_b - 0.52) * 3.9)
                wisp_density = (
                    cloud_band
                    * ribbon
                    * (breakup * 0.80 + breakup * filament * 0.44)
                    * (1.0 - sun_core * 0.85)
                )

                if wisp_density > 0.004:
                    sun_lit = math.exp(-d * 1.65)
                    wr = 236.0 + sun_lit * 20.0 + under_glow * 12.0
                    wg = 178.0 + sun_lit * 38.0 + under_glow * 14.0
                    wb = 152.0 + sun_lit * 26.0 - under_glow * 10.0
                    alpha = min(0.80, wisp_density * 0.84)
                    r = r * (1.0 - alpha) + wr * alpha
                    g = g * (1.0 - alpha) + wg * alpha
                    b = b * (1.0 - alpha) + wb * alpha

            # Soft far-horizon layered mesa silhouettes in cool dusty rose-lavender mist
            far_ridge_h = (
                0.275
                + 0.032 * math.sin(u * math.pi * 3.4 + 0.7)
                + 0.016 * math.sin(u * math.pi * 8.2 - 0.4)
                + 0.008 * math.cos(u * math.pi * 15.0)
            )
            ridge_mask = (
                clamp((far_ridge_h - v) / 0.022)
                * (1.0 - sun_core * 0.92)
                * (1.0 - sun_halo * 0.45)
            )
            if ridge_mask > 0.001:
                ridge_weight = ridge_mask * 0.28
                r = r * (1.0 - ridge_weight) + 162.0 * ridge_weight
                g = g * (1.0 - ridge_weight) + 126.0 * ridge_weight
                b = b * (1.0 - ridge_weight) + 118.0 * ridge_weight

            # Wide horizontal and top alpha feathering so the arc dissolves seamlessly into the sky dome
            edge_u = clamp(min(u / 0.28, (1.0 - u) / 0.28))
            edge_u_smooth = math.pow(edge_u * edge_u * (3.0 - 2.0 * edge_u), 1.25)
            sky_alpha = edge_u_smooth * edge_top_smooth

            px[x, y] = (
                int(round(clamp(r, 0.0, 255.0))),
                int(round(clamp(g, 0.0, 255.0))),
                int(round(clamp(b, 0.0, 255.0))),
                int(round(clamp(sky_alpha, 0.0, 1.0) * 255.0)),
            )

    return img


def sha256_file(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    img = bake_sunset_sky()
    img.save(PNG_PATH, format="PNG", optimize=True)
    img.save(WEBP_PATH, format="WEBP", quality=82, method=6)
    print(f"Wrote {PNG_PATH.relative_to(REPO_ROOT)}: {PNG_PATH.stat().st_size} B  sha256={sha256_file(PNG_PATH)}")
    print(f"Wrote {WEBP_PATH.relative_to(REPO_ROOT)}: {WEBP_PATH.stat().st_size} B  sha256={sha256_file(WEBP_PATH)}")


if __name__ == "__main__":
    main()
