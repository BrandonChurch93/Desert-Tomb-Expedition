"""
Generate weathered PBR WebP texture maps for Dig Camp rolled maps (`camp.rolled-maps`)
and map-weight stones (`camp.stones-holding-the-map-down`) via pure Python + NumPy + Pillow.

Reproduces:
  public/assets/camp/camp_rolled_maps_albedo.webp
  public/assets/camp/camp_rolled_maps_normal.webp
  public/assets/camp/camp_rolled_maps_orm.webp
  public/assets/camp/camp_map_stones_albedo.webp
  public/assets/camp/camp_map_stones_normal.webp
  public/assets/camp/camp_map_stones_orm.webp
"""

import os
import numpy as np
from PIL import Image

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT_DIR = os.path.join(REPO_ROOT, "public", "assets", "camp")


def smooth_noise(grid_w, grid_h, W, H, seed):
    r = np.random.default_rng(seed)
    g = r.random((grid_h, grid_w)).astype(np.float32)
    ys = np.linspace(0, grid_h, H, endpoint=False)
    xs = np.linspace(0, grid_w, W, endpoint=False)
    y0 = np.floor(ys).astype(int) % grid_h
    x0 = np.floor(xs).astype(int) % grid_w
    y1 = (y0 + 1) % grid_h
    x1 = (x0 + 1) % grid_w
    fy = (ys - np.floor(ys))[:, None]
    fx = (xs - np.floor(xs))[None, :]
    fy = fy * fy * (3.0 - 2.0 * fy)
    fx = fx * fx * (3.0 - 2.0 * fx)
    v00 = g[np.ix_(y0, x0)]
    v10 = g[np.ix_(y0, x1)]
    v01 = g[np.ix_(y1, x0)]
    v11 = g[np.ix_(y1, x1)]
    return (v00 * (1 - fx) + v10 * fx) * (1 - fy) + (v01 * (1 - fx) + v11 * fx) * fy


def normal_from_height(h, strength=2.4):
    dx = (np.roll(h, -1, axis=1) - np.roll(h, 1, axis=1)) * strength
    dy = (np.roll(h, -1, axis=0) - np.roll(h, 1, axis=0)) * strength
    nz = np.ones_like(dx)
    nlen = np.sqrt(dx * dx + dy * dy + nz * nz)
    return np.clip(
        np.stack([(-dx / nlen) * 0.5 + 0.5, (-dy / nlen) * 0.5 + 0.5, (nz / nlen) * 0.5 + 0.5], axis=-1) * 255.0,
        0, 255,
    ).astype(np.uint8)


def build_rolled_maps():
    W, H = 256, 256
    u = np.linspace(0.0, 1.0, W, endpoint=False, dtype=np.float32)[None, :]
    v = np.linspace(0.0, 1.0, H, endpoint=False, dtype=np.float32)[:, None]

    # Multi-scale organic parchment fibers, stains, and longitudinal creases
    n_macro = smooth_noise(6, 6, W, H, 538101)
    n_med = smooth_noise(18, 18, W, H, 538102)
    n_fine = smooth_noise(56, 56, W, H, 538103)
    n_grain = smooth_noise(128, 96, W, H, 538104)
    n_crease = smooth_noise(48, 8, W, H, 538105)  # longitudinal roll creases along v

    mottle = np.clip(0.50 * n_macro + 0.30 * n_med + 0.20 * n_fine, 0.0, 1.0)

    # Calibrated warm aged antique parchment (never blows out to white under 15 cm lamp at night)
    p_dark = np.array([0.40, 0.31, 0.19], dtype=np.float32)
    p_mid = np.array([0.56, 0.46, 0.30], dtype=np.float32)
    p_light = np.array([0.65, 0.55, 0.38], dtype=np.float32)

    albedo = (
        p_dark[None, None, :] * (1.0 - mottle[:, :, None]) +
        p_mid[None, None, :] * mottle[:, :, None]
    )
    albedo = albedo * (0.90 + 0.16 * n_grain[:, :, None]) + p_light[None, None, :] * (0.08 * n_med[:, :, None])

    # Subtle inked expedition survey grid & contour lines on the scroll body (v in [0.05..0.45])
    in_body = ((v >= 0.05) & (v <= 0.45)).astype(np.float32)
    grid_u = np.exp(-((np.sin(u * np.pi * 6.0)) ** 2) * 380.0)
    grid_v = np.exp(-((np.sin((v - 0.02) * np.pi * 10.0)) ** 2) * 380.0)
    border_v = np.exp(-((v - 0.055) / 0.006) ** 2) + np.exp(-((v - 0.445) / 0.006) ** 2)
    # Organic topographic contour loops
    topo_field = np.sin(u * np.pi * 4.0 + n_macro * 4.5) * np.cos((v - 0.25) * np.pi * 7.0 + n_med * 2.5)
    contour = np.exp(-((topo_field * 4.0 - np.round(topo_field * 4.0)) / 0.09) ** 2) * in_body * 0.45
    ink = np.clip((grid_u * 0.22 + grid_v * 0.22 + border_v * 0.45 + contour) * in_body, 0.0, 0.65)
    ink_col = np.array([0.24, 0.17, 0.10], dtype=np.float32)
    albedo = albedo * (1.0 - ink[:, :, None] * 0.65) + ink_col[None, None, :] * (ink[:, :, None] * 0.65)

    # Frayed / tea-darkened scroll ends near v = 0.02 and v = 0.48
    end_edge = np.exp(-((v - 0.02) / 0.032) ** 2) + np.exp(-((v - 0.48) / 0.032) ** 2)
    # Compression darkening flanking the tie strap at v = 0.25
    strap_shadow = np.exp(-((v - 0.25) / 0.035) ** 2) * 0.26
    # Curled paper overlap lip & cast seam along u ~ 0.08 (and wrapped at u ~ 0.96)
    overlap_shadow = np.exp(-((u - 0.07) / 0.016) ** 2) * 0.36
    overlap_lip = np.exp(-((u - 0.055) / 0.008) ** 2) * 0.12
    # Gentle cylindrical contact darkening along tabletop underside (u ~ 0.25)
    underside = np.exp(-((u - 0.25) / 0.16) ** 2) * 0.18

    body_shade = np.clip(1.0 - end_edge * 0.34 - strap_shadow - overlap_shadow - underside + overlap_lip, 0.42, 1.08)
    albedo = albedo * np.where(v < 0.52, body_shade[:, :, None], 1.0)

    # Height for paper body
    height = 0.50 + 0.18 * n_crease + 0.14 * n_med + 0.10 * n_grain
    height = height + np.exp(-((u - 0.06) / 0.012) ** 2) * 0.28 - np.exp(-((u - 0.075) / 0.012) ** 2) * 0.22
    height = height - np.exp(-((v - 0.25) / 0.028) ** 2) * 0.16

    ao = np.clip(0.94 - 0.24 * (1.0 - mottle) - end_edge * 0.22 - strap_shadow - overlap_shadow * 0.7 - underside * 0.8, 0.42, 0.98)
    rough = np.clip(0.84 + 0.12 * n_grain - 0.06 * mottle, 0.78, 0.96)
    metal = np.zeros((H, W), dtype=np.float32)

    # Spiral roll ends (v in [0.52..0.76]): stepped darker inward per ring UV (v=0.58, 0.70, 0.86)
    in_rings = (v >= 0.52) & (v < 0.76)
    ring_depth = np.clip((v - 0.52) / 0.24, 0.0, 1.0)
    ring_col = (
        np.array([0.52, 0.42, 0.27], dtype=np.float32)[None, None, :] * (1.0 - ring_depth[:, :, None] * 0.58)
        * (0.88 + 0.22 * n_fine[:, :, None])
    )
    albedo = np.where(in_rings[:, :, None], ring_col, albedo)
    ao = np.where(in_rings, np.clip(0.82 - ring_depth * 0.36, 0.38, 0.86), ao)
    rough = np.where(in_rings, 0.92, rough)

    # Braided dark saddle-leather / hemp tie strap (v >= 0.76)
    in_strap = v >= 0.76
    braid = 0.5 + 0.5 * np.sin(u * np.pi * 34.0 + v * np.pi * 24.0) * np.cos(u * np.pi * 17.0 - v * np.pi * 18.0)
    strap_edge = np.exp(-((v - 0.785) / 0.012) ** 2) + np.exp(-((v - 0.955) / 0.012) ** 2)
    l_dark = np.array([0.22, 0.13, 0.07], dtype=np.float32)
    l_mid = np.array([0.36, 0.22, 0.12], dtype=np.float32)
    strap_col = (l_dark[None, None, :] * (1.0 - braid[:, :, None]) + l_mid[None, None, :] * braid[:, :, None]) * (0.86 + 0.24 * n_fine[:, :, None])
    strap_col = strap_col * (1.0 - strap_edge[:, :, None] * 0.32)
    albedo = np.where(in_strap[:, :, None], strap_col, albedo)
    height = np.where(in_strap, 0.35 + 0.48 * braid + 0.12 * n_grain - strap_edge * 0.25, height)
    ao = np.where(in_strap, np.clip(0.72 + 0.22 * braid - strap_edge * 0.22, 0.40, 0.94), ao)
    rough = np.where(in_strap, np.clip(0.60 + 0.16 * (1.0 - braid), 0.54, 0.80), rough)

    # Innermost spiral ring UV=(0.50, 0.86) and dark hollow core UV=(0.12, 0.92)
    inner_ring_mask = np.exp(-(((u - 0.50) / 0.025) ** 2 + ((v - 0.86) / 0.022) ** 2))
    core_mask = np.exp(-(((u - 0.12) / 0.025) ** 2 + ((v - 0.92) / 0.022) ** 2))
    albedo = albedo * (1.0 - inner_ring_mask[:, :, None] * 0.45) + np.array([0.20, 0.15, 0.09])[None, None, :] * (inner_ring_mask[:, :, None] * 0.45)
    albedo = albedo * (1.0 - core_mask[:, :, None] * 0.85) + np.array([0.09, 0.06, 0.04])[None, None, :] * (core_mask[:, :, None] * 0.85)

    albedo_u8 = np.clip(albedo * 255.0, 0, 255).astype(np.uint8)
    normal_u8 = normal_from_height(height, strength=2.6)
    orm_img = Image.fromarray(
        np.clip(np.stack([ao, rough, metal], axis=-1) * 255.0, 0, 255).astype(np.uint8), "RGB"
    ).resize((128, 128), Image.BILINEAR)

    Image.fromarray(albedo_u8, "RGB").save(os.path.join(OUT_DIR, "camp_rolled_maps_albedo.webp"), "WEBP", quality=84, method=6)
    Image.fromarray(normal_u8, "RGB").save(os.path.join(OUT_DIR, "camp_rolled_maps_normal.webp"), "WEBP", quality=78, method=6)
    orm_img.save(os.path.join(OUT_DIR, "camp_rolled_maps_orm.webp"), "WEBP", quality=80, method=6)


def build_map_stones():
    W, H = 256, 256
    u = np.linspace(0.0, 1.0, W, endpoint=False, dtype=np.float32)[None, :]
    v = np.linspace(0.0, 1.0, H, endpoint=False, dtype=np.float32)[:, None]

    # Desert sandstone / river-cobble sedimentary strata, mineral flecks, and weathered pits
    n_macro = smooth_noise(6, 6, W, H, 538201)
    n_med = smooth_noise(16, 16, W, H, 538202)
    n_fine = smooth_noise(48, 48, W, H, 538203)
    n_speck = smooth_noise(128, 128, W, H, 538204)
    n_pits = smooth_noise(36, 36, W, H, 538205)

    # Sedimentary banding warped by macro noise
    strata = 0.5 + 0.5 * np.sin((v * 14.0 + u * 5.0 + n_macro * 3.8 + n_med * 1.4) * np.pi)
    pits = np.clip((0.36 - n_pits) / 0.36, 0.0, 1.0) ** 1.6

    # Distinct warm desert sandstone (v >= 0.60, left stone) vs slightly darker iron-rich ochre cobble (v < 0.60, right stone)
    stone_b = (v < 0.60).astype(np.float32)

    s_dark = np.array([0.24, 0.19, 0.14], dtype=np.float32)
    s_mid = np.array([0.42, 0.34, 0.25], dtype=np.float32)
    s_ochre = np.array([0.51, 0.39, 0.25], dtype=np.float32)
    s_quartz = np.array([0.58, 0.51, 0.41], dtype=np.float32)

    mix_base = np.clip(0.45 * n_macro + 0.35 * strata + 0.20 * n_fine, 0.0, 1.0)
    albedo = s_dark[None, None, :] * (1.0 - mix_base[:, :, None]) + s_mid[None, None, :] * mix_base[:, :, None]
    albedo = albedo * (1.0 - stone_b[:, :, None] * 0.14) + s_ochre[None, None, :] * (0.18 * strata[:, :, None] * (0.4 + 0.6 * stone_b[:, :, None]))

    # Mineral speckles (dark mica + pale quartz flecks)
    dark_fleck = (n_speck < 0.16).astype(np.float32) * 0.38
    light_fleck = (n_speck > 0.86).astype(np.float32) * 0.28
    albedo = albedo * (1.0 - dark_fleck[:, :, None]) + s_quartz[None, None, :] * light_fleck[:, :, None]
    # Darken weathered pits and micro-cracks
    albedo = albedo * (1.0 - pits[:, :, None] * 0.42)

    # Tactile pitted desert sandstone heightfield
    height = 0.50 + 0.24 * n_med + 0.16 * strata + 0.14 * n_fine + 0.08 * n_speck - 0.38 * pits
    ao = np.clip(0.92 - 0.34 * pits - 0.18 * (1.0 - mix_base), 0.42, 0.96)
    rough = np.clip(0.84 + 0.12 * pits + 0.06 * (1.0 - n_speck), 0.78, 0.98)
    metal = np.zeros((H, W), dtype=np.float32)

    albedo_u8 = np.clip(albedo * 255.0, 0, 255).astype(np.uint8)
    normal_u8 = normal_from_height(height, strength=3.4)
    orm_img = Image.fromarray(
        np.clip(np.stack([ao, rough, metal], axis=-1) * 255.0, 0, 255).astype(np.uint8), "RGB"
    ).resize((128, 128), Image.BILINEAR)

    Image.fromarray(albedo_u8, "RGB").save(os.path.join(OUT_DIR, "camp_map_stones_albedo.webp"), "WEBP", quality=84, method=6)
    Image.fromarray(normal_u8, "RGB").save(os.path.join(OUT_DIR, "camp_map_stones_normal.webp"), "WEBP", quality=78, method=6)
    orm_img.save(os.path.join(OUT_DIR, "camp_map_stones_orm.webp"), "WEBP", quality=80, method=6)


def main():
    build_rolled_maps()
    build_map_stones()
    for name in (
        "camp_rolled_maps_albedo.webp",
        "camp_rolled_maps_normal.webp",
        "camp_rolled_maps_orm.webp",
        "camp_map_stones_albedo.webp",
        "camp_map_stones_normal.webp",
        "camp_map_stones_orm.webp",
    ):
        p = os.path.join(OUT_DIR, name)
        print(f"  {name}: {os.path.getsize(p):,} B")


if __name__ == "__main__":
    main()
