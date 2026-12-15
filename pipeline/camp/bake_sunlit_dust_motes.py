#!/usr/bin/env python3
"""Deterministic baker for Dig Camp suspended sunlit dust motes texture (Ruling 507e #4).

Produces two byte-reproducible RGBA textures under public/assets/camp/:
  - camp_sunlit_dust_motes.png (64x64 RGBA, film/preview)
  - camp_sunlit_dust_motes_playable.webp (64x64 RGBA, rough/playable)

Mapped onto the 3D suspended OctahedronGeometry dust motes (spherical UVs:
u in [0..1] azimuth, v in [0..1] south-to-north elevation) in Dig Camp's low
golden sunset light:
  - Upper sunward crown catches radiant warm ivory-gold backlit scatter
  - Mid-body glows with translucent desert amber-gold
  - Lower shaded facets fall off to soft honey-ochre
  - Seamless azimuthal quartz micro-facet glint variation (pure cos/sin in 2*pi*u)
"""

from __future__ import annotations

import hashlib
import math
from pathlib import Path
from PIL import Image

REPO_ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = REPO_ROOT / "public" / "assets" / "camp"
PNG_PATH = OUT_DIR / "camp_sunlit_dust_motes.png"
WEBP_PATH = OUT_DIR / "camp_sunlit_dust_motes_playable.webp"

WIDTH = 64
HEIGHT = 64


def clamp(v: float, lo: float = 0.0, hi: float = 1.0) -> float:
    return lo if v < lo else (hi if v > hi else v)


def smoothstep(edge0: float, edge1: float, x: float) -> float:
    t = clamp((x - edge0) / (edge1 - edge0))
    return t * t * (3.0 - 2.0 * t)


def bake_sunlit_dust_motes() -> Image.Image:
    img = Image.new("RGBA", (WIDTH, HEIGHT))
    px = img.load()
    assert px is not None

    # Sunset sun direction in local mote spherical coordinates (upper-right golden backlight)
    sun_theta = math.radians(38.0)
    sun_elev = math.radians(28.0)
    sx = math.cos(sun_elev) * math.cos(sun_theta)
    sy = math.sin(sun_elev)
    sz = math.cos(sun_elev) * math.sin(sun_theta)

    for y in range(HEIGHT):
        # v = 1 at top (north pole), v = 0 at bottom (south pole)
        v = 1.0 - (y + 0.5) / HEIGHT
        lat = (v - 0.5) * math.pi
        cos_lat = math.cos(lat)
        sin_lat = math.sin(lat)

        for x in range(WIDTH):
            u = (x + 0.5) / WIDTH
            lon = u * 2.0 * math.pi
            nx = cos_lat * math.cos(lon)
            ny = sin_lat
            nz = cos_lat * math.sin(lon)

            # Directional sunset scatter + wrap illumination for translucent quartz dust grain
            ndotl = nx * sx + ny * sy + nz * sz
            sun_wrap = clamp((ndotl + 0.45) / 1.45)
            sun_rim = math.pow(clamp(ndotl * 0.5 + 0.5), 2.4)

            # Seamless azimuthal + latitudinal micro-facet shimmer (crystalline desert silt)
            shimmer = (
                0.50
                + 0.24 * math.sin(lon * 3.0 + lat * 2.5 + 0.7)
                + 0.16 * math.cos(lon * 5.0 - lat * 4.0 + 1.9)
                + 0.10 * math.sin(lon * 8.0 + lat * 6.0)
            )
            shimmer = clamp(shimmer)

            # Specular sunlit glint near sunward upper crown
            glint = math.pow(clamp(ndotl), 4.0) * (0.65 + 0.35 * shimmer)

            # Palette blend: shaded honey-ochre -> warm amber-gold -> radiant ivory-gold crown
            shade_r, shade_g, shade_b = 204.0, 152.0, 96.0
            mid_r, mid_g, mid_b = 244.0, 204.0, 138.0
            crown_r, crown_g, crown_b = 255.0, 244.0, 212.0

            t_mid = smoothstep(0.12, 0.78, sun_wrap)
            r = shade_r + (mid_r - shade_r) * t_mid
            g = shade_g + (mid_g - shade_g) * t_mid
            b = shade_b + (mid_b - shade_b) * t_mid

            t_crown = clamp(sun_rim * 0.55 + glint * 0.70)
            r = r + (crown_r - r) * t_crown
            g = g + (crown_g - g) * t_crown
            b = b + (crown_b - b) * t_crown

            # Soft translucent body alpha: brighter core + sunward rim, gentle polar softening
            equator_body = 0.76 + 0.24 * smoothstep(0.0, 0.35, cos_lat)
            alpha = clamp(equator_body * (0.82 + 0.18 * sun_wrap + 0.10 * glint), 0.0, 1.0)

            px[x, y] = (
                int(round(clamp(r, 0.0, 255.0))),
                int(round(clamp(g, 0.0, 255.0))),
                int(round(clamp(b, 0.0, 255.0))),
                int(round(alpha * 255.0)),
            )

    return img


def sha256_file(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    img = bake_sunlit_dust_motes()
    img.save(PNG_PATH, format="PNG", optimize=True)
    img.save(WEBP_PATH, format="WEBP", quality=82, method=6)
    print(f"Wrote {PNG_PATH.relative_to(REPO_ROOT)}: {PNG_PATH.stat().st_size} B  sha256={sha256_file(PNG_PATH)}")
    print(f"Wrote {WEBP_PATH.relative_to(REPO_ROOT)}: {WEBP_PATH.stat().st_size} B  sha256={sha256_file(WEBP_PATH)}")


if __name__ == "__main__":
    main()
