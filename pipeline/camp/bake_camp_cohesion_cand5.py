#!/usr/bin/env python3
"""
Candidate 5 (ORDER 495he) — Dig Camp texture cohesion pass (zero GLB changes).

Regenerates WebP PBR maps for:
  - camp_red_rock_cliffs_{albedo,normal,orm}.webp  (fractured Wadi Rum / Petra sandstone)
  - camp_sand_dunes_{albedo,normal,orm}.webp       (luminous champagne-cream wind-swept sand)
  - camp_closed_crates_{albedo,normal,orm}.webp    (sun-bleached dusty driftwood matching open crate)
  - camp_metal_cans_{albedo,orm}.webp              (weathered dusty galvanized expedition tin)
  - camp_canvas_tent_albedo.webp                   (bleached oatmeal-linen + driftwood poles via build_canvas_tent)

All GLB geometry files remain byte-for-byte untouched.
"""
from __future__ import annotations

import math
import os
import sys
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(__file__))
import build_canvas_tent
from glb_writer import normal_from_height

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT_DIR = os.path.join(REPO_ROOT, "public", "assets", "camp")


def save_webp(arr01: np.ndarray, path: str, target_size: int, quality: int) -> int:
    img = Image.fromarray(np.clip(np.round(arr01 * 255.0), 0, 255).astype(np.uint8), mode="RGB")
    if img.size != (target_size, target_size):
        img = img.resize((target_size, target_size), Image.Resampling.LANCZOS)
    img.save(path, format="WEBP", quality=quality, method=6)
    return os.path.getsize(path)


def bake_red_rock_cliffs() -> None:
    size = 512
    u = np.linspace(0.0, 1.0, size, endpoint=False, dtype=np.float32)
    v = np.linspace(0.0, 1.0, size, endpoint=False, dtype=np.float32)
    uu, vv = np.meshgrid(u, v)
    tau = 2.0 * math.pi
    rng = np.random.default_rng(192202)

    def tile_noise(grid_n: int) -> np.ndarray:
        raw = rng.uniform(0.0, 1.0, (grid_n, grid_n)).astype(np.float32)
        tiled = np.tile(raw, (3, 3))
        im = Image.fromarray((tiled * 255).astype(np.uint8)).resize((size * 3, size * 3), Image.Resampling.BILINEAR)
        return np.asarray(im, dtype=np.float32)[size : 2 * size, size : 2 * size] / 255.0

    macro = 0.56 * tile_noise(8) + 0.28 * tile_noise(16) + 0.16 * tile_noise(32)
    tooth = 0.58 * tile_noise(32) + 0.42 * tile_noise(64)
    grit = tile_noise(128)

    warp_u = 0.038 * np.sin(tau * (1.0 * uu + 1.0 * vv) + 0.6) + 0.026 * (macro - 0.5)
    warp_v = (
        0.024 * np.sin(tau * (1.0 * uu + 0.2) + 0.5 * np.cos(tau * 1.0 * vv))
        + 0.014 * np.cos(tau * (2.0 * uu - 0.4) + 0.4 * np.sin(tau * 2.0 * vv))
        + 0.020 * (macro - 0.5)
    )
    wu = np.mod(uu + warp_u, 1.0)
    wv = np.mod(vv + warp_v, 1.0)

    # Strong vertical columnar sandstone fissures & cliff buttresses (matching Petra/Wadi Rum ref)
    v_col_a = 0.5 + 0.5 * np.sin(tau * (6.0 * wu) + 0.55 * np.sin(tau * 1.0 * wv) + 0.7)
    v_col_b = 0.5 + 0.5 * np.cos(tau * (13.0 * wu) - 0.45 * np.cos(tau * 2.0 * wv) + 1.4)
    v_col_c = 0.5 + 0.5 * np.sin(tau * (23.0 * wu) + 0.30 * np.sin(tau * 3.0 * wv) - 0.5)
    v_crack = (
        np.clip(1.0 - v_col_a * 1.85, 0.0, 1.0) ** 1.65 * 0.42
        + np.clip(1.0 - v_col_b * 2.05, 0.0, 1.0) ** 1.85 * 0.28
        + np.clip(1.0 - v_col_c * 2.25, 0.0, 1.0) ** 2.0 * 0.14
    )

    # Crisp horizontal sedimentary sandstone beds & weathered shelves
    bed_broad = 0.5 + 0.5 * np.sin(tau * (7.0 * wv) + 0.45 * np.sin(tau * 2.0 * wu) + 0.3)
    bed_fine = 0.5 + 0.5 * np.sin(tau * (18.0 * wv) + 0.55 * np.cos(tau * 3.0 * wu) + 1.8)
    bed_face = bed_broad * 0.60 + bed_fine * 0.40

    ledge_shadow = (
        np.clip(1.0 - bed_fine * 2.15, 0.0, 1.0) ** 1.85 * (0.40 + v_col_a * 0.42) * 0.44
        + np.clip(1.0 - bed_broad * 2.0, 0.0, 1.0) ** 1.9 * 0.28
    )
    ledge_dust = np.clip((bed_broad - 0.68) / 0.32, 0.0, 1.0) ** 1.5 * 0.24

    warm_ochre = macro * 0.42 + bed_broad * 0.36 + v_col_a * 0.22
    rock_relief = bed_face * 0.38 + macro * 0.22 + v_col_a * 0.18 + tooth * 0.15 + grit * 0.07
    crevice = np.clip(v_crack * 0.68 + ledge_shadow * 0.64, 0.0, 0.90)

    # Dusty weathered rose-terracotta / umber sandstone (cooler mauve-brown in crevices, dusty tan ledges)
    shade = (0.66 + rock_relief * 0.38 + (grit - 0.5) * 0.08) * (1.0 - crevice * 0.58)
    r = np.clip(((168.0 + warm_ochre * 34.0) * shade + ledge_dust * 36.0) / 255.0, 0.08, 0.92)
    g = np.clip(((126.0 + warm_ochre * 28.0) * shade + ledge_dust * 32.0 + crevice * 4.0) / 255.0, 0.07, 0.86)
    b = np.clip(((104.0 + warm_ochre * 22.0) * shade + ledge_dust * 28.0 + crevice * 10.0) / 255.0, 0.06, 0.80)
    albedo = np.stack([r, g, b], axis=-1)

    h_crisp = np.clip(0.38 + rock_relief * 0.42 + (grit - 0.5) * 0.06 - crevice * 0.48, 0.03, 0.97)
    nrm = normal_from_height(h_crisp, 5.4, 5.0)
    ao = np.clip(0.54 + 0.46 * h_crisp - crevice * 0.28, 0.28, 1.0)
    rough = np.clip(0.90 + crevice * 0.08 + ledge_dust * 0.05, 0.88, 0.99)
    orm = np.stack([ao, rough, np.full_like(h_crisp, 0.01)], axis=-1)

    b_a = save_webp(albedo, os.path.join(OUT_DIR, "camp_red_rock_cliffs_albedo.webp"), 384, 80)
    b_n = save_webp(nrm, os.path.join(OUT_DIR, "camp_red_rock_cliffs_normal.webp"), 256, 82)
    b_o = save_webp(orm, os.path.join(OUT_DIR, "camp_red_rock_cliffs_orm.webp"), 128, 76)
    print(f"camp_red_rock_cliffs textures: albedo={b_a} normal={b_n} orm={b_o} total={b_a+b_n+b_o}")


def bake_sand_dunes() -> None:
    size = 512
    u = np.linspace(0.0, 1.0, size, endpoint=False, dtype=np.float32)
    v = np.linspace(0.0, 1.0, size, endpoint=False, dtype=np.float32)
    uu, vv = np.meshgrid(u, v)
    tau = 2.0 * math.pi

    warp = (
        0.18 * np.sin(tau * (1.0 * uu) + 0.5 * np.cos(tau * 1.0 * vv))
        + 0.11 * np.cos(tau * (2.0 * uu - 1.0 * vv) + 1.1)
        + 0.07 * np.sin(tau * (3.0 * uu + 2.0 * vv) - 0.6)
        + 0.04 * np.cos(tau * (5.0 * uu - 3.0 * vv) + 1.9)
    )
    cross_warp = (
        0.10 * np.cos(tau * (1.0 * uu + 1.0 * vv) + 0.8)
        + 0.06 * np.sin(tau * (3.0 * uu + 2.0 * vv) - 1.4)
    )

    # Finer, silkier wind-swept sand ripples (less harsh furrow contrast than before)
    fine_phase = np.mod(vv * 28.0 + uu * 5.0 + warp * 5.2 + cross_warp * 2.5, 1.0)
    fine_asym = np.where(fine_phase < 0.72, fine_phase / 0.72, (1.0 - fine_phase) / 0.28)
    fine_ridge = fine_asym ** 1.15
    crest_lip = np.clip(1.0 - np.abs(fine_phase - 0.70) / 0.19, 0.0, 1.0) ** 1.9
    lee_shadow = np.clip(1.0 - np.abs(fine_phase - 0.87) / 0.15, 0.0, 1.0) ** 1.7

    broad_phase = np.mod(vv * 8.0 + uu * 2.0 + warp * 3.4 + cross_warp * 1.6, 1.0)
    broad_asym = np.where(broad_phase < 0.68, broad_phase / 0.68, (1.0 - broad_phase) / 0.32)
    broad_ridge = broad_asym ** 1.08

    rng = np.random.default_rng(192201)
    grain_raw = rng.uniform(0.0, 1.0, (256, 256)).astype(np.float32)
    grain = np.asarray(Image.fromarray((grain_raw * 255).astype(np.uint8)).resize((size, size), Image.Resampling.BILINEAR), dtype=np.float32) / 255.0
    grit_raw = rng.uniform(0.0, 1.0, (128, 128)).astype(np.float32)
    grit = np.asarray(Image.fromarray((grit_raw * 255).astype(np.uint8)).resize((size, size), Image.Resampling.BILINEAR), dtype=np.float32) / 255.0
    pebble_fleck = np.clip((grit - 0.88) / 0.12, 0.0, 1.0)

    # Reference-matched dusty champagne-cream desert sand (higher B so warm sun yields cream-tan, not mustard)
    crest = fine_ridge * 0.56 + broad_ridge * 0.44
    r = np.clip((218.0 + crest * 18.0 + crest_lip * 16.0 - lee_shadow * 12.0 + (grain - 0.5) * 14.0 - pebble_fleck * 38.0) / 255.0, 0.0, 1.0)
    g = np.clip((193.0 + crest * 17.0 + crest_lip * 15.0 - lee_shadow * 13.0 + (grain - 0.5) * 12.0 - pebble_fleck * 34.0) / 255.0, 0.0, 1.0)
    b = np.clip((169.0 + crest * 15.0 + crest_lip * 13.0 - lee_shadow * 12.0 + (grain - 0.5) * 11.0 - pebble_fleck * 28.0) / 255.0, 0.0, 1.0)
    albedo = np.stack([r, g, b], axis=-1)

    h = np.clip(0.28 + fine_ridge * 0.34 + broad_ridge * 0.22 + crest_lip * 0.04 + (grain - 0.5) * 0.07, 0.04, 0.96)
    nrm = normal_from_height(h, 3.2, 3.8)
    ao = np.clip(0.80 + 0.20 * crest - lee_shadow * 0.08, 0.68, 1.0)
    rough = np.clip(0.95 - crest_lip * 0.14 - fine_ridge * 0.04 + pebble_fleck * 0.04, 0.76, 0.98)
    orm = np.stack([ao, rough, np.zeros_like(h)], axis=-1)

    b_a = save_webp(albedo, os.path.join(OUT_DIR, "camp_sand_dunes_albedo.webp"), 384, 80)
    b_n = save_webp(nrm, os.path.join(OUT_DIR, "camp_sand_dunes_normal.webp"), 256, 80)
    b_o = save_webp(orm, os.path.join(OUT_DIR, "camp_sand_dunes_orm.webp"), 128, 76)
    print(f"camp_sand_dunes textures: albedo={b_a} normal={b_n} orm={b_o} total={b_a+b_n+b_o}")


def bake_closed_crates() -> None:
    size = 512
    u = np.linspace(0.0, 1.0, size, endpoint=False, dtype=np.float32)
    v = np.linspace(0.0, 1.0, size, endpoint=False, dtype=np.float32)
    uu, vv = np.meshgrid(u, v)
    tau = 2.0 * math.pi
    rng = np.random.default_rng(192205)

    def smooth_n(gx: int, gy: int) -> np.ndarray:
        raw = rng.uniform(0.0, 1.0, (gy, gx)).astype(np.float32)
        return np.asarray(Image.fromarray((raw * 255).astype(np.uint8)).resize((size, size), Image.Resampling.BILINEAR), dtype=np.float32) / 255.0

    albedo = np.zeros((size, size, 3), dtype=np.float32)
    height = np.full((size, size), 0.55, dtype=np.float32)
    ao = np.full((size, size), 0.90, dtype=np.float32)
    rough = np.full((size, size), 0.89, dtype=np.float32)
    metal = np.full((size, size), 0.01, dtype=np.float32)

    m_wood = vv < 0.62
    v_norm = np.clip(vv / 0.62, 0.0, 1.0)
    band_idx = np.floor(v_norm * 4.0).astype(np.int32)
    v_local = np.mod(v_norm * 4.0, 1.0)
    seam_dist = np.minimum(v_local, 1.0 - v_local)
    seam = np.where(seam_dist < 0.055, np.maximum(0.0, 1.0 - seam_dist / 0.055) ** 1.45, 0.0)
    bevel = np.where((seam_dist >= 0.055) & (seam_dist < 0.10), 1.0 - (seam_dist - 0.055) / 0.045, 0.0)

    plank_tones = np.array([0.07, -0.08, 0.05, -0.06], dtype=np.float32)
    tone = plank_tones[np.clip(band_idx, 0, 3)]
    phase = band_idx.astype(np.float32) * 1.91
    warp = (smooth_n(6, 16) - 0.5) * 0.24 + 0.06 * np.sin(uu * 3.0 * tau + phase)
    fibers = 0.5 + 0.5 * np.sin((v_local * 13.0 + warp * 8.0 + phase) * tau)
    fine_fibers = 0.5 + 0.5 * np.sin((v_local * 38.0 + warp * 12.0 - phase) * tau)
    grain_n = smooth_n(12, 96)
    dust_n = smooth_n(12, 12)
    split_n = smooth_n(8, 100)
    split = np.clip(1.0 - np.abs(split_n - 0.5) * 18.0, 0.0, 1.0) ** 2.2 * 0.24
    knot = np.exp(-(((uu - 0.36) / 0.045) ** 2 + ((v_local - 0.48) / 0.16) ** 2)) * 0.26

    # Sun-bleached dusty driftwood palette unified with Cand 4 foreground open crate
    wood_val = 0.78 + tone + (fibers - 0.5) * 0.25 + (fine_fibers - 0.5) * 0.12 + (grain_n - 0.5) * 0.15
    shade = np.clip(wood_val * (1.0 - seam * 0.62 - split * 0.34 - knot * 0.44) + bevel * 0.03, 0.16, 1.08)
    dust = np.clip((dust_n - 0.46) * 0.92 + seam * 0.24, 0.0, 0.34)
    albedo[m_wood] = np.stack([
        np.clip((178.0 * shade + dust * 52.0) / 255.0, 0.12, 0.88),
        np.clip((155.0 * shade + dust * 48.0) / 255.0, 0.10, 0.82),
        np.clip((129.0 * shade + dust * 44.0) / 255.0, 0.08, 0.74),
    ], axis=-1)[m_wood]
    height[m_wood] = np.clip(0.56 + (fibers - 0.5) * 0.24 + (fine_fibers - 0.5) * 0.10 + (grain_n - 0.5) * 0.12 - seam * 0.48 - split * 0.22 - knot * 0.18, 0.04, 0.96)[m_wood]
    ao[m_wood] = np.clip(0.92 - seam * 0.46 - split * 0.20 - knot * 0.24, 0.38, 1.0)[m_wood]
    rough[m_wood] = np.clip(0.88 + seam * 0.09 + dust * 0.14 - fibers * 0.05, 0.78, 0.98)[m_wood]

    # Sun-bleached dusty framing battens (no bright white edge lines)
    m_bat = (vv >= 0.62) & (uu < 0.66)
    bat_fibers = 0.5 + 0.5 * np.sin((uu * 42.0 + (smooth_n(16, 8) - 0.5) * 3.0) * tau)
    bat_shade = np.clip(0.86 + (bat_fibers - 0.5) * 0.22 + (grain_n - 0.5) * 0.12, 0.42, 1.06)
    albedo[m_bat] = np.stack([
        np.clip((186.0 * bat_shade + dust * 46.0) / 255.0, 0.20, 0.90),
        np.clip((163.0 * bat_shade + dust * 42.0) / 255.0, 0.17, 0.84),
        np.clip((136.0 * bat_shade + dust * 38.0) / 255.0, 0.13, 0.76),
    ], axis=-1)[m_bat]
    height[m_bat] = np.clip(0.60 + (bat_fibers - 0.5) * 0.22 + (grain_n - 0.5) * 0.10, 0.04, 0.96)[m_bat]
    ao[m_bat] = 0.88
    rough[m_bat] = 0.90

    m_rope = (vv >= 0.62) & (uu >= 0.66)
    twist = np.sin((uu * 65.0 + vv * 65.0) * math.pi) * 0.06
    albedo[m_rope] = np.stack([
        np.clip(0.20 + twist * 0.5, 0.06, 0.34),
        np.clip(0.16 + twist * 0.4, 0.05, 0.28),
        np.clip(0.12 + twist * 0.3, 0.04, 0.22),
    ], axis=-1)[m_rope]
    height[m_rope] = np.clip(0.48 + twist * 3.2, 0.0, 1.0)[m_rope]
    rough[m_rope] = 0.96
    ao[m_rope] = 0.65

    b_a = save_webp(albedo, os.path.join(OUT_DIR, "camp_closed_crates_albedo.webp"), 384, 80)
    b_n = save_webp(normal_from_height(height, 3.2, 3.2), os.path.join(OUT_DIR, "camp_closed_crates_normal.webp"), 256, 80)
    b_o = save_webp(np.clip(np.stack([ao, rough, metal], axis=-1), 0.0, 1.0), os.path.join(OUT_DIR, "camp_closed_crates_orm.webp"), 128, 76)
    print(f"camp_closed_crates textures: albedo={b_a} normal={b_n} orm={b_o} total={b_a+b_n+b_o}")


def bake_metal_cans() -> None:
    size = 256
    u = np.linspace(0.0, 1.0, size, endpoint=False, dtype=np.float32)
    v = np.linspace(0.0, 1.0, size, endpoint=False, dtype=np.float32)
    uu, vv = np.meshgrid(u, v)
    rng = np.random.default_rng(192208)

    def sn(g: int) -> np.ndarray:
        raw = rng.uniform(0.0, 1.0, (g, g)).astype(np.float32)
        return np.asarray(Image.fromarray((raw * 255).astype(np.uint8)).resize((size, size), Image.Resampling.BILINEAR), dtype=np.float32) / 255.0

    mottle = 0.60 * sn(16) + 0.40 * sn(48)
    dust = np.clip((sn(12) - 0.52) * 1.4 + np.clip((vv - 0.55) / 0.45, 0.0, 1.0) * 0.25, 0.0, 0.45)

    # Bright weathered galvanized expedition tin/steel catching golden sunset specular highlights
    base = 0.72 + (mottle - 0.5) * 0.14
    albedo = np.stack([
        np.clip(base + dust * 0.08, 0.42, 0.90),
        np.clip(base - 0.01 + dust * 0.06, 0.40, 0.88),
        np.clip(base - 0.03 + dust * 0.02, 0.36, 0.84),
    ], axis=-1)
    ao = np.clip(0.86 - dust * 0.12 + (mottle - 0.5) * 0.08, 0.65, 1.0)
    rough = np.clip(0.40 + dust * 0.36 + (mottle - 0.5) * 0.14, 0.28, 0.82)
    metal = np.clip(0.72 - dust * 0.35, 0.25, 0.82)
    orm = np.stack([ao, rough, metal], axis=-1)

    b_a = save_webp(albedo, os.path.join(OUT_DIR, "camp_metal_cans_albedo.webp"), 256, 80)
    b_o = save_webp(orm, os.path.join(OUT_DIR, "camp_metal_cans_orm.webp"), 128, 76)
    print(f"camp_metal_cans textures: albedo={b_a} orm={b_o} total={b_a+b_o}")


def bake_tent_albedo_only() -> None:
    # Run build_canvas_tent.build_maps() to generate fresh PNGs, then save ONLY albedo WebP
    # and clean up temporary PNGs so camp_canvas_tent.glb is untouched.
    build_canvas_tent.build_maps()
    im = Image.open(build_canvas_tent.ALBEDO_PATH).convert("RGB").resize((512, 512), Image.Resampling.LANCZOS)
    out = os.path.join(OUT_DIR, "camp_canvas_tent_albedo.webp")
    im.save(out, format="WEBP", quality=78, method=6)
    for tmp in (build_canvas_tent.ALBEDO_PATH, build_canvas_tent.NORMAL_PATH, build_canvas_tent.ORM_PATH):
        if os.path.exists(tmp):
            os.remove(tmp)
    print(f"camp_canvas_tent_albedo.webp: {os.path.getsize(out)}")


def main() -> None:
    bake_red_rock_cliffs()
    bake_sand_dunes()
    bake_closed_crates()
    bake_metal_cans()
    bake_tent_albedo_only()


if __name__ == "__main__":
    main()
