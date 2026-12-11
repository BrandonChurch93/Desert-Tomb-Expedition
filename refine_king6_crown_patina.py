#!/usr/bin/env python3
"""Trial 17 (Judge Gap 3b): Transform King 6's chalky white/grey stepped-ziggurat crown
into warm antique weathered sandstone/travertine with crevice patina and carved stone
relief, and bring King 6's gold robe and turquoise/lapis zigzag band to hammered antique
funerary patina parity with Kings 1, 2, 3, 4, 5, and 7."""

import hashlib
import json
import os
import numpy as np
from PIL import Image
from scipy.ndimage import binary_dilation, binary_erosion, distance_transform_edt, gaussian_filter, sobel

SRC_DIR = "/dev/shm/tmp-q3/king6-t17"
OUT_DIR = "/dev/shm/q3-kings/public/assets/gallery/kings/king6"


def fbm_2d(h, w, freqs, weights, seed=606):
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
    mx = np.maximum(np.maximum(R, G), B)
    mn = np.minimum(np.minimum(R, G), B)
    sat = (mx - mn) / (mx + 1e-5)

    # 1. Neutral chalky grey/white stepped-ziggurat crown islands (Met < 0.25, low saturation)
    is_crown = (orm[..., 2] < 0.25) & (sat < 0.20) & (mx > 0.20)
    # 2. Turquoise & lapis zigzag inlay tiles on King 6's robe (Met < 0.35, blue/cyan hue)
    is_inlay = (orm[..., 2] < 0.35) & (~is_crown) & ((B > R * 1.10) | (G > R * 1.08))
    # 3. Gold body & crown base
    is_gold = (orm[..., 2] > 0.55) & (~is_crown) & (~is_inlay)

    print(f"Masks: crown={int(is_crown.sum())} px, inlay={int(is_inlay.sum())} px, gold={int(is_gold.sum())} px")

    # Multi-scale stone & hammered gold procedural noise
    stone_coarse = fbm_2d(H, W, [18, 42, 88], [0.55, 0.30, 0.15], seed=611)
    stone_fine   = fbm_2d(H, W, [120, 260], [0.60, 0.40], seed=612)
    gold_hammer  = fbm_2d(H, W, [56, 128, 256], [0.45, 0.35, 0.20], seed=613)
    patina_blot  = fbm_2d(H, W, [14, 32], [0.65, 0.35], seed=614)

    new_alb = alb.copy()
    new_ao  = orm[..., 0].copy()
    new_rgh = orm[..., 1].copy()
    new_met = orm[..., 2].copy()
    height  = np.zeros((H, W), dtype=np.float32)

    # --- A. Warm weathered antique sandstone / travertine on stepped-ziggurat crown ---
    # Use existing crown luminance + AO to preserve baked step-edge shading while eliminating chalky white/grey!
    c_lum = (0.3 * R + 0.6 * G + 0.1 * B)
    c_ao  = orm[..., 0]
    # Warm weathered antique buff limestone / desert travertine (never chalky white, never dark red)
    grain_mod = 1.0 + 0.12 * stone_coarse + 0.06 * stone_fine
    crevice_dark = np.clip(0.66 + 0.44 * c_ao, 0.58, 1.04)
    new_alb[is_crown, 0] = np.clip((0.46 * c_lum[is_crown] + 0.28) * grain_mod[is_crown] * crevice_dark[is_crown], 0.28, 0.62)
    new_alb[is_crown, 1] = np.clip((0.42 * c_lum[is_crown] + 0.24) * grain_mod[is_crown] * crevice_dark[is_crown], 0.24, 0.56)
    new_alb[is_crown, 2] = np.clip((0.34 * c_lum[is_crown] + 0.17) * grain_mod[is_crown] * crevice_dark[is_crown], 0.17, 0.44)
    # Keep AO grounded (0.38..0.90) so front face stays readable in torchlight while step crevices stay crisp
    new_ao[is_crown]  = np.clip(c_ao[is_crown] * 1.02 + 0.06 + 0.02 * stone_coarse[is_crown], 0.38, 0.90)
    new_rgh[is_crown] = np.clip(0.78 + 0.06 * stone_fine[is_crown] - 0.04 * stone_coarse[is_crown], 0.66, 0.90)
    new_met[is_crown] = 0.0
    height[is_crown]  += 0.16 * stone_coarse[is_crown] + 0.09 * stone_fine[is_crown]

    # --- B. Recessed matte turquoise & lapis zigzag inlays with raised gold bezels ---
    if is_inlay.any():
        dist_in = distance_transform_edt(is_inlay)
        in_rim = is_inlay & (dist_in <= 2.5)
        dist_out = distance_transform_edt(~is_inlay)
        bezel = is_gold & (dist_out <= 3.0)

        # Deepen turquoise/lapis stone inlays and make them matte carved stone
        new_alb[is_inlay, 0] = np.clip(R[is_inlay] * 0.85, 0.02, 0.50)
        new_alb[is_inlay, 1] = np.clip(G[is_inlay] * 0.92 + 0.02, 0.06, 0.65)
        new_alb[is_inlay, 2] = np.clip(B[is_inlay] * 1.04 + 0.03, 0.12, 0.72)
        new_ao[is_inlay]  = np.clip(orm[is_inlay, 0] * 0.88, 0.30, 0.88)
        new_ao[in_rim]   *= 0.68
        new_rgh[is_inlay] = np.clip(0.72 + 0.05 * stone_fine[is_inlay], 0.62, 0.84)
        new_met[is_inlay] = 0.0
        height[is_inlay] -= 0.45
        height[bezel]    += 0.32
        new_alb[bezel, 0] = np.clip(R[bezel] * 1.06, 0.0, 0.92)
        new_alb[bezel, 1] = np.clip(G[bezel] * 1.05, 0.0, 0.74)
        new_rgh[bezel]    = np.clip(orm[bezel, 1] * 0.82, 0.22, 0.38)

    # --- C. Subtle hammered antique funerary patina on King 6's gold tunic & crown band ---
    g_mod = 1.0 + 0.045 * patina_blot[is_gold] + 0.025 * gold_hammer[is_gold]
    new_alb[is_gold, 0] = np.clip(new_alb[is_gold, 0] * 0.97 * g_mod, 0.12, 0.90)
    new_alb[is_gold, 1] = np.clip(new_alb[is_gold, 1] * 0.95 * g_mod, 0.08, 0.72)
    new_alb[is_gold, 2] = np.clip(new_alb[is_gold, 2] * 0.91 * g_mod, 0.04, 0.42)
    new_rgh[is_gold] = np.clip(new_rgh[is_gold] + 0.04 + 0.045 * patina_blot[is_gold] + 0.025 * gold_hammer[is_gold], 0.24, 0.56)
    height[is_gold] += 0.05 * gold_hammer[is_gold]

    # Perturb tangent-space normal map
    h_smooth = gaussian_filter(height, sigma=0.8)
    gx = sobel(h_smooth, axis=1) * 0.40
    gy = sobel(h_smooth, axis=0) * 0.40

    nx = (nrm[..., 0] * 2.0 - 1.0) - gx
    ny = (nrm[..., 1] * 2.0 - 1.0) + gy
    nz = (nrm[..., 2] * 2.0 - 1.0)
    nlen = np.sqrt(nx * nx + ny * ny + nz * nz) + 1e-6
    new_nrm = nrm.copy()
    new_nrm[..., 0] = np.clip((nx / nlen) * 0.5 + 0.5, 0.0, 1.0)
    new_nrm[..., 1] = np.clip((ny / nlen) * 0.5 + 0.5, 0.0, 1.0)
    new_nrm[..., 2] = np.clip((nz / nlen) * 0.5 + 0.5, 0.0, 1.0)
    new_orm = np.stack([new_ao, new_rgh, new_met], axis=-1)

    Image.fromarray(np.clip(new_alb * 255.0, 0, 255).astype(np.uint8)).save(f"{OUT_DIR}/king6_albedo.png", optimize=True)
    Image.fromarray(np.clip(new_orm * 255.0, 0, 255).astype(np.uint8)).save(f"{OUT_DIR}/king6_orm.png", optimize=True)
    Image.fromarray(np.clip(new_nrm * 255.0, 0, 255).astype(np.uint8)).save(f"{OUT_DIR}/king6_normal.png", optimize=True)

    # Update manifest.json hashes & sizes
    man_path = f"{OUT_DIR}/manifest.json"
    with open(man_path, "r") as f:
        man = json.load(f)

    def update_entries(obj):
        if isinstance(obj, dict):
            for k, v in obj.items():
                if isinstance(v, dict) and ("file" in v or "path" in v):
                    fn = os.path.basename(v.get("file") or v.get("path"))
                    if fn in ("king6_albedo.png", "king6_orm.png", "king6_normal.png"):
                        data = open(f"{OUT_DIR}/{fn}", "rb").read()
                        if "sha256" in v:
                            v["sha256"] = hashlib.sha256(data).hexdigest()
                        if "bytes" in v:
                            v["bytes"] = len(data)
                else:
                    update_entries(v)
        elif isinstance(obj, list):
            for item in obj:
                update_entries(item)

    update_entries(man)
    with open(man_path, "w") as f:
        json.dump(man, f, indent=2)
        f.write("\n")

    print("Updated King 6 maps + manifest.json!")
    print(f"  crown: alb={new_alb[is_crown].mean(axis=0).round(3)} AO={new_ao[is_crown].mean():.3f} Rgh={new_rgh[is_crown].mean():.3f}")
    print(f"  gold : alb={new_alb[is_gold].mean(axis=0).round(3)} AO={new_ao[is_gold].mean():.3f} Rgh={new_rgh[is_gold].mean():.3f}")


if __name__ == "__main__":
    main()
