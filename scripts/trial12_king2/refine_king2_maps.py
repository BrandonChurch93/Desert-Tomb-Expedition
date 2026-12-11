#!/usr/bin/env python3
"""Trial 12: Chiseled cloisonne scale borders, carved matte lapis beard, forged sickle,
and hammered antique gold patina for King 2 (public/assets/gallery/kings/king2/)."""

import hashlib
import json
import os
import numpy as np
from PIL import Image
from scipy.ndimage import binary_dilation, distance_transform_edt, gaussian_filter, sobel

SRC_DIR = "/dev/shm/tmp-q3/king2-bake"
OUT_DIR = "/dev/shm/q3-kings/public/assets/gallery/kings/king2"


def fbm_2d(h, w, freqs, weights, seed=42):
    rng = np.random.default_rng(seed)
    out = np.zeros((h, w), dtype=np.float32)
    for freq, wt in zip(freqs, weights):
        gh, gw = max(2, int(freq)), max(2, int(freq))
        grid = rng.uniform(-1.0, 1.0, (gh, gw)).astype(np.float32)
        im = Image.fromarray(grid, mode="F").resize((w, h), Image.BILINEAR)
        out += wt * np.array(im, dtype=np.float32)
    std = float(out.std()) + 1e-6
    return out / std


def main():
    alb = np.array(Image.open(f"{SRC_DIR}/orig_albedo.png").convert("RGB"), dtype=np.float32) / 255.0
    orm = np.array(Image.open(f"{SRC_DIR}/orig_orm.png").convert("RGB"), dtype=np.float32) / 255.0
    nrm = np.array(Image.open(f"{SRC_DIR}/orig_normal.png").convert("RGB"), dtype=np.float32) / 255.0
    H, W, _ = alb.shape

    R, G, B = alb[..., 0], alb[..., 1], alb[..., 2]
    mx = np.maximum(np.maximum(R, G), B)
    mn = np.minimum(np.minimum(R, G), B)
    sat = np.where(mx > 1e-4, (mx - mn) / np.maximum(mx, 1e-4), 0.0)
    valid = mx > 0.025

    # 1. Material masks
    is_grey = valid & (sat < 0.24) & (mx > 0.32)
    # Sickle blade islands sit around the grey crescents (dilate to catch the electric-blue edge bleed)
    sickle_dil = binary_dilation(is_grey, iterations=14)
    is_blue_raw = valid & (B > R * 1.38) & (B > G * 1.10) & (B > 0.10)
    sickle_blue_bleed = is_blue_raw & sickle_dil
    is_sickle = is_grey | sickle_blue_bleed

    is_blue = is_blue_raw & (~sickle_blue_bleed)
    is_red = valid & (R > G * 1.50) & (R > B * 1.60) & (R > 0.12) & (~is_sickle)
    is_green = valid & (G > R * 1.15) & (G > B * 1.02) & (G > 0.09) & (~is_sickle) & (~is_blue)
    is_stone = is_blue | is_red | is_green
    is_gold = valid & (~is_stone) & (~is_sickle)

    # Distance transforms for crisp cloisonne scale borders & recessed stone pockets
    # dist_in_stone: distance inside stone from nearest gold border
    dist_in_stone = distance_transform_edt(is_stone).astype(np.float32)
    # dist_in_gold: distance inside gold from nearest stone pocket
    dist_in_gold = distance_transform_edt(~is_stone).astype(np.float32)

    # Procedural multi-scale textures
    grain_fine = fbm_2d(H, W, [96, 192, 384], [0.50, 0.35, 0.15], seed=202)
    grain_med = fbm_2d(H, W, [24, 48, 96], [0.55, 0.30, 0.15], seed=203)
    hammer = fbm_2d(H, W, [64, 128, 256], [0.45, 0.35, 0.20], seed=204)
    pyrite_raw = fbm_2d(H, W, [256, 512], [0.5, 0.5], seed=205)
    pyrite_fleck = np.clip((pyrite_raw - 2.15) * 1.8, 0.0, 1.0)  # sparse tiny specks

    new_alb = alb.copy()
    new_ao = orm[..., 0].copy()
    new_rgh = orm[..., 1].copy()
    new_met = orm[..., 2].copy()

    # Height field for normal-map perturbation (in pixel-height units)
    height = np.zeros((H, W), dtype=np.float32)

    # ------------------------------------------------------------------
    # A. Carved matte funerary lapis lazuli (beard, mustache, blue scales)
    # ------------------------------------------------------------------
    # Deepen and warm-shift away from electric cyan-blue -> authentic ancient ultramarine-indigo
    luma_b = 0.25 * R + 0.35 * G + 0.40 * B
    lapis_r = np.clip(R * 0.62 + luma_b * 0.06 + 0.012 * grain_med, 0.015, 0.18)
    lapis_g = np.clip(G * 0.46 + 0.014 * grain_med, 0.025, 0.20)
    lapis_b = np.clip(B * 0.56 + 0.022 * grain_med + 0.012 * grain_fine, 0.06, 0.36)
    # Subtle pyrite gold flecks in lapis stone
    py = pyrite_fleck * 0.30
    lapis_r = lapis_r * (1.0 - py) + 0.58 * py
    lapis_g = lapis_g * (1.0 - py) + 0.44 * py
    lapis_b = lapis_b * (1.0 - py) + 0.16 * py

    new_alb[is_blue, 0] = lapis_r[is_blue]
    new_alb[is_blue, 1] = lapis_g[is_blue]
    new_alb[is_blue, 2] = lapis_b[is_blue]
    # Darken beard braid valleys (where orig AO is already lower)
    lapis_valley = np.clip((0.76 - orm[..., 0]) * 1.8, 0.0, 0.45)
    new_alb[is_blue] *= (1.0 - lapis_valley[is_blue, None] * 0.65)
    new_ao[is_blue] = np.clip(orm[is_blue, 0] * 0.88 - 0.05, 0.18, 0.92)
    new_rgh[is_blue] = np.clip(0.75 + 0.06 * grain_fine[is_blue] - 0.20 * py[is_blue], 0.50, 0.90)
    new_met[is_blue] = np.clip(0.0 + 0.60 * py[is_blue], 0.0, 0.45)
    height[is_blue] += -0.45 + 0.06 * grain_fine[is_blue]

    # ------------------------------------------------------------------
    # B. Recessed matte carnelian red scales
    # ------------------------------------------------------------------
    red_mod = 1.0 + 0.10 * grain_med + 0.05 * grain_fine
    new_alb[is_red, 0] = np.clip(R[is_red] * 0.78 * red_mod[is_red], 0.06, 0.52)
    new_alb[is_red, 1] = np.clip(G[is_red] * 0.64 * red_mod[is_red], 0.02, 0.24)
    new_alb[is_red, 2] = np.clip(B[is_red] * 0.58 * red_mod[is_red], 0.02, 0.18)
    new_ao[is_red] = np.clip(orm[is_red, 0] * 0.88, 0.20, 0.90)
    new_rgh[is_red] = np.clip(0.72 + 0.07 * grain_fine[is_red], 0.58, 0.88)
    new_met[is_red] = 0.0
    height[is_red] += -0.45 + 0.05 * grain_fine[is_red]

    # ------------------------------------------------------------------
    # C. Recessed matte malachite green scales
    # ------------------------------------------------------------------
    grn_mod = 1.0 + 0.10 * grain_med + 0.05 * grain_fine
    new_alb[is_green, 0] = np.clip(R[is_green] * 0.68 * grn_mod[is_green], 0.02, 0.18)
    new_alb[is_green, 1] = np.clip(G[is_green] * 0.74 * grn_mod[is_green], 0.05, 0.36)
    new_alb[is_green, 2] = np.clip(B[is_green] * 0.66 * grn_mod[is_green], 0.03, 0.26)
    new_ao[is_green] = np.clip(orm[is_green, 0] * 0.88, 0.20, 0.90)
    new_rgh[is_green] = np.clip(0.73 + 0.07 * grain_fine[is_green], 0.58, 0.88)
    new_met[is_green] = 0.0
    height[is_green] += -0.45 + 0.05 * grain_fine[is_green]

    # ------------------------------------------------------------------
    # D. Cloisonne stone-pocket inner rim darkening & proud raised gold borders
    # ------------------------------------------------------------------
    # Inner dark groove on the stone side within 1..3.5 px of gold border
    stone_rim = is_stone & (dist_in_stone <= 3.5)
    rim_t = np.clip(1.0 - dist_in_stone / 3.5, 0.0, 1.0)
    new_alb[stone_rim] *= (1.0 - 0.42 * rim_t[stone_rim, None])
    new_ao[stone_rim] *= (1.0 - 0.38 * rim_t[stone_rim])
    height[is_stone] += -0.35 * rim_t[is_stone]

    # Raised proud gold border within 1..6 px of any stone pocket
    gold_border = is_gold & (dist_in_gold <= 6.5)
    gb_t = np.clip(1.0 - (dist_in_gold - 1.0) / 5.5, 0.0, 1.0)
    # Crest slightly burnished antique gold, high metallic, crisp roughness
    new_alb[gold_border, 0] = np.clip(alb[gold_border, 0] * (1.04 + 0.06 * gb_t[gold_border]), 0.0, 0.88)
    new_alb[gold_border, 1] = np.clip(alb[gold_border, 1] * (1.02 + 0.04 * gb_t[gold_border]), 0.0, 0.70)
    new_alb[gold_border, 2] = np.clip(alb[gold_border, 2] * (0.94 + 0.02 * gb_t[gold_border]), 0.0, 0.34)
    new_rgh[gold_border] = np.clip(0.30 - 0.05 * gb_t[gold_border] + 0.03 * hammer[gold_border], 0.22, 0.42)
    new_met[gold_border] = np.clip(np.maximum(orm[gold_border, 2], 0.88) + 0.04 * gb_t[gold_border], 0.86, 0.95)
    height[gold_border] += 0.55 * gb_t[gold_border]

    # ------------------------------------------------------------------
    # E. Forged antique silver-bronze sickle blade (remove electric-blue rim bleed!)
    # ------------------------------------------------------------------
    # Replace blue rim bleed around sickle with dark forged iron/silver edge
    s_patina = 0.88 + 0.08 * hammer + 0.05 * grain_fine
    new_alb[is_grey, 0] = np.clip(alb[is_grey, 0] * 0.76 * s_patina[is_grey], 0.25, 0.72)
    new_alb[is_grey, 1] = np.clip(alb[is_grey, 1] * 0.74 * s_patina[is_grey], 0.24, 0.70)
    new_alb[is_grey, 2] = np.clip(alb[is_grey, 2] * 0.68 * s_patina[is_grey], 0.20, 0.64)
    new_alb[sickle_blue_bleed, 0] = 0.28 * s_patina[sickle_blue_bleed]
    new_alb[sickle_blue_bleed, 1] = 0.27 * s_patina[sickle_blue_bleed]
    new_alb[sickle_blue_bleed, 2] = 0.25 * s_patina[sickle_blue_bleed]
    new_rgh[is_sickle] = np.clip(0.36 + 0.06 * hammer[is_sickle], 0.26, 0.52)
    new_met[is_sickle] = np.clip(0.86 - 0.04 * np.abs(hammer[is_sickle]), 0.78, 0.92)
    height[is_sickle] += 0.06 * hammer[is_sickle]

    # ------------------------------------------------------------------
    # F. General antique gold patina & hammered micro-relief (body, crown, scroll, feet)
    # ------------------------------------------------------------------
    gold_body = is_gold & (~gold_border)
    crevice = np.clip((0.72 - orm[..., 0]) * 1.9, 0.0, 0.42)
    g_var = 0.95 + 0.045 * grain_med + 0.025 * hammer
    new_alb[gold_body, 0] = np.clip(alb[gold_body, 0] * g_var[gold_body] * (1.0 - 0.35 * crevice[gold_body]), 0.05, 0.85)
    new_alb[gold_body, 1] = np.clip(alb[gold_body, 1] * g_var[gold_body] * (1.0 - 0.40 * crevice[gold_body]), 0.03, 0.65)
    new_alb[gold_body, 2] = np.clip(alb[gold_body, 2] * g_var[gold_body] * (1.0 - 0.48 * crevice[gold_body]), 0.01, 0.30)
    new_ao[gold_body] = np.clip(orm[gold_body, 0] * (1.0 - 0.16 * crevice[gold_body]), 0.16, 0.98)
    new_rgh[gold_body] = np.clip(orm[gold_body, 1] * 0.98 + 0.045 * hammer[gold_body] + 0.12 * crevice[gold_body], 0.26, 0.68)
    height[gold_body] += 0.045 * hammer[gold_body]

    # ------------------------------------------------------------------
    # G. Perturb tangent-space normal map from smoothed height gradient
    # ------------------------------------------------------------------
    h_smooth = gaussian_filter(height, sigma=0.85)
    gx = sobel(h_smooth, axis=1) * 0.42
    gy = sobel(h_smooth, axis=0) * 0.42

    nx = (nrm[..., 0] * 2.0 - 1.0) - gx
    ny = (nrm[..., 1] * 2.0 - 1.0) + gy
    nz = (nrm[..., 2] * 2.0 - 1.0)
    nlen = np.sqrt(nx * nx + ny * ny + nz * nz) + 1e-6
    nx /= nlen
    ny /= nlen
    nz /= nlen
    # Keep background/unused texels untouched
    new_nrm = nrm.copy()
    new_nrm[valid, 0] = np.clip(nx[valid] * 0.5 + 0.5, 0.0, 1.0)
    new_nrm[valid, 1] = np.clip(ny[valid] * 0.5 + 0.5, 0.0, 1.0)
    new_nrm[valid, 2] = np.clip(nz[valid] * 0.5 + 0.5, 0.0, 1.0)

    new_orm = np.stack([new_ao, new_rgh, new_met], axis=-1)

    Image.fromarray(np.clip(new_alb * 255.0, 0, 255).astype(np.uint8)).save(f"{OUT_DIR}/king2_albedo.png", optimize=True)
    Image.fromarray(np.clip(new_orm * 255.0, 0, 255).astype(np.uint8)).save(f"{OUT_DIR}/king2_orm.png", optimize=True)
    Image.fromarray(np.clip(new_nrm * 255.0, 0, 255).astype(np.uint8)).save(f"{OUT_DIR}/king2_normal.png", optimize=True)

    # Update manifest.json hashes & sizes
    man_path = f"{OUT_DIR}/manifest.json"
    with open(man_path, "r") as f:
        man = json.load(f)

    def update_file_entries(obj):
        if isinstance(obj, dict):
            for k, v in obj.items():
                if isinstance(v, dict) and "file" in v:
                    fp = os.path.join(OUT_DIR, v["file"])
                    if os.path.isfile(fp) and v["file"] in ("king2_albedo.png", "king2_orm.png", "king2_normal.png"):
                        data = open(fp, "rb").read()
                        if "sha256" in v:
                            v["sha256"] = hashlib.sha256(data).hexdigest()
                        if "bytes" in v:
                            v["bytes"] = len(data)
                else:
                    update_file_entries(v)
        elif isinstance(obj, list):
            for item in obj:
                update_file_entries(item)

    update_file_entries(man)
    with open(man_path, "w") as f:
        json.dump(man, f, indent=2)
        f.write("\n")

    print("Updated King 2 maps + manifest.json!")
    for nm, m in [("blue", is_blue), ("red", is_red), ("green", is_green), ("sickle", is_sickle), ("gold_border", gold_border), ("gold_body", gold_body)]:
        print(f"  {nm:12s}: alb={new_alb[m].mean(axis=0).round(3)} AO={new_ao[m].mean():.3f} Rgh={new_rgh[m].mean():.3f} Met={new_met[m].mean():.3f}")


if __name__ == "__main__":
    main()
