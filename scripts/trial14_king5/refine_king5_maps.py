#!/usr/bin/env python3
"""Trial 14: Recessed matte carnelian/turquoise-lapis rosette & crown headband inlays,
raised chased gold bezels, and hammered antique funerary gold patina for King 5."""

import hashlib
import json
import os
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter, sobel

SRC_DIR = "/dev/shm/tmp-q3/king5-bake"
OUT_DIR = "/dev/shm/q3-kings/public/assets/gallery/kings/king5"
MAP_DIR = f"{OUT_DIR}/maps"


def fbm_2d(h, w, freqs, weights, seed=505):
    rng = np.random.default_rng(seed)
    out = np.zeros((h, w), dtype=np.float32)
    for freq, wt in zip(freqs, weights):
        gh, gw = max(2, int(freq)), max(2, int(freq))
        grid = rng.uniform(-1.0, 1.0, (gh, gw)).astype(np.float32)
        im = Image.fromarray(grid, mode="F").resize((w, h), Image.BILINEAR)
        out += wt * np.array(im, dtype=np.float32)
    return out / (float(out.std()) + 1e-6)


def main():
    alb = np.array(Image.open(f"{SRC_DIR}/orig_albedo.png").convert("RGB"), dtype=np.float32) / 255.0
    orm = np.array(Image.open(f"{SRC_DIR}/orig_orm.png").convert("RGB"), dtype=np.float32) / 255.0
    nrm = np.array(Image.open(f"{SRC_DIR}/orig_normal.png").convert("RGB"), dtype=np.float32) / 255.0
    H, W, _ = alb.shape

    R, G, B = alb[..., 0], alb[..., 1], alb[..., 2]
    is_inlay = orm[..., 2] < 0.35
    is_red = is_inlay & (R > G * 1.35) & (R > B * 1.35)
    is_blue = is_inlay & (B > R * 1.15)
    is_gold = ~is_inlay

    dist_in_inlay = distance_transform_edt(is_inlay).astype(np.float32)
    dist_in_gold = distance_transform_edt(~is_inlay).astype(np.float32)

    grain_fine = fbm_2d(H, W, [96, 192, 384], [0.50, 0.35, 0.15], seed=511)
    grain_med = fbm_2d(H, W, [24, 48, 96], [0.55, 0.30, 0.15], seed=512)
    hammer = fbm_2d(H, W, [64, 128, 256], [0.45, 0.35, 0.20], seed=513)

    new_alb = alb.copy()
    new_ao = orm[..., 0].copy()
    new_rgh = orm[..., 1].copy()
    new_met = orm[..., 2].copy()
    height = np.zeros((H, W), dtype=np.float32)

    # 1. Recessed matte carnelian red inlays
    red_mod = 1.0 + 0.11 * grain_med + 0.05 * grain_fine
    new_alb[is_red, 0] = np.clip((R[is_red] * 0.72 + 0.02) * red_mod[is_red], 0.08, 0.48)
    new_alb[is_red, 1] = np.clip((G[is_red] * 0.85 + 0.025) * red_mod[is_red], 0.02, 0.14)
    new_alb[is_red, 2] = np.clip((B[is_red] * 0.85 + 0.015) * red_mod[is_red], 0.01, 0.10)

    # 2. Recessed matte antique turquoise / lapis inlays (tone down neon cyan!)
    blu_mod = 1.0 + 0.11 * grain_med + 0.05 * grain_fine
    new_alb[is_blue, 0] = np.clip((R[is_blue] * 0.90 + 0.025) * blu_mod[is_blue], 0.02, 0.12)
    new_alb[is_blue, 1] = np.clip((G[is_blue] * 0.62) * blu_mod[is_blue], 0.06, 0.36)
    new_alb[is_blue, 2] = np.clip((B[is_blue] * 0.68) * blu_mod[is_blue], 0.08, 0.46)

    # Inner bevel darkening & matte stone roughness on all inlays
    inlay_rim = is_inlay & (dist_in_inlay <= 3.5)
    rim_t = np.clip(1.0 - dist_in_inlay / 3.5, 0.0, 1.0)
    new_alb[inlay_rim] *= (1.0 - 0.44 * rim_t[inlay_rim, None])
    new_ao[is_inlay] = np.clip(orm[is_inlay, 0] * 0.86 * (1.0 - 0.35 * rim_t[is_inlay]), 0.10, 0.88)
    new_rgh[is_inlay] = np.clip(0.74 + 0.06 * grain_fine[is_inlay], 0.60, 0.88)
    new_met[is_inlay] = 0.0
    height[is_inlay] += -0.52 - 0.30 * rim_t[is_inlay] + 0.04 * grain_fine[is_inlay]

    # 3. Raised proud gold bezels around every rosette petal & headband block
    gold_bezel = is_gold & (dist_in_gold <= 5.5)
    gb_t = np.clip(1.0 - (dist_in_gold - 1.0) / 4.5, 0.0, 1.0)
    new_alb[gold_bezel, 0] = np.clip(alb[gold_bezel, 0] * (0.94 + 0.06 * gb_t[gold_bezel]), 0.05, 0.86)
    new_alb[gold_bezel, 1] = np.clip(alb[gold_bezel, 1] * (0.90 + 0.05 * gb_t[gold_bezel]), 0.03, 0.68)
    new_alb[gold_bezel, 2] = np.clip(alb[gold_bezel, 2] * (0.76 + 0.04 * gb_t[gold_bezel]), 0.01, 0.34)
    new_rgh[gold_bezel] = np.clip(0.28 - 0.04 * gb_t[gold_bezel] + 0.025 * hammer[gold_bezel], 0.21, 0.40)
    new_met[gold_bezel] = np.clip(np.maximum(orm[gold_bezel, 2], 0.90) + 0.03 * gb_t[gold_bezel], 0.88, 0.96)
    height[gold_bezel] += 0.50 * gb_t[gold_bezel]

    # 4. Warm antique funerary gold patina & hammered micro-relief on gold body/crown/robe
    gold_body = is_gold & (~gold_bezel)
    crevice = np.clip((0.56 - orm[..., 0]) * 1.35, 0.0, 0.36)
    g_var = 0.95 + 0.045 * grain_med + 0.025 * hammer
    new_alb[gold_body, 0] = np.clip(alb[gold_body, 0] * 0.92 * g_var[gold_body] * (1.0 - 0.26 * crevice[gold_body]), 0.05, 0.82)
    new_alb[gold_body, 1] = np.clip(alb[gold_body, 1] * 0.86 * g_var[gold_body] * (1.0 - 0.32 * crevice[gold_body]), 0.03, 0.62)
    new_alb[gold_body, 2] = np.clip(alb[gold_body, 2] * 0.70 * g_var[gold_body] * (1.0 - 0.40 * crevice[gold_body]), 0.01, 0.28)
    new_ao[gold_body] = np.clip(orm[gold_body, 0] * (1.0 - 0.12 * crevice[gold_body]), 0.12, 0.98)
    new_rgh[gold_body] = np.clip(orm[gold_body, 1] * 1.02 + 0.045 * hammer[gold_body] + 0.10 * crevice[gold_body], 0.26, 0.70)
    height[gold_body] += 0.04 * hammer[gold_body]

    # 5. Perturb tangent-space normal map
    h_smooth = gaussian_filter(height, sigma=0.85)
    gx = sobel(h_smooth, axis=1) * 0.40
    gy = sobel(h_smooth, axis=0) * 0.40

    nx = (nrm[..., 0] * 2.0 - 1.0) - gx
    ny = (nrm[..., 1] * 2.0 - 1.0) + gy
    nz = (nrm[..., 2] * 2.0 - 1.0)
    nlen = np.sqrt(nx * nx + ny * ny + nz * nz) + 1e-6
    new_nrm = np.stack([
        np.clip((nx / nlen) * 0.5 + 0.5, 0.0, 1.0),
        np.clip((ny / nlen) * 0.5 + 0.5, 0.0, 1.0),
        np.clip((nz / nlen) * 0.5 + 0.5, 0.0, 1.0),
    ], axis=-1)
    new_orm = np.stack([new_ao, new_rgh, new_met], axis=-1)

    Image.fromarray(np.clip(new_alb * 255.0, 0, 255).astype(np.uint8)).save(f"{MAP_DIR}/king5_albedo.png", optimize=True)
    Image.fromarray(np.clip(new_orm * 255.0, 0, 255).astype(np.uint8)).save(f"{MAP_DIR}/king5_orm.png", optimize=True)
    Image.fromarray(np.clip(new_nrm * 255.0, 0, 255).astype(np.uint8)).save(f"{MAP_DIR}/king5_normal.png", optimize=True)

    # Update manifest.json hashes & byte sizes
    man_path = f"{OUT_DIR}/manifest.json"
    with open(man_path, "r") as f:
        man = json.load(f)
    for entry in man.get("files", []):
        p = entry.get("path", "")
        for fn in ("king5_albedo.png", "king5_orm.png", "king5_normal.png"):
            if p.endswith(fn):
                data = open(f"{MAP_DIR}/{fn}", "rb").read()
                entry["bytes"] = len(data)
                entry["sha256"] = hashlib.sha256(data).hexdigest()
    with open(man_path, "w") as f:
        json.dump(man, f, indent=2)
        f.write("\n")

    print("Updated King 5 maps + manifest.json!")
    for nm, m in [("red", is_red), ("blue", is_blue), ("gold_bezel", gold_bezel), ("gold_body", gold_body)]:
        print(f"  {nm:12s}: alb={new_alb[m].mean(axis=0).round(3)} AO={new_ao[m].mean():.3f} Rgh={new_rgh[m].mean():.3f} Met={new_met[m].mean():.3f}")


if __name__ == "__main__":
    main()
