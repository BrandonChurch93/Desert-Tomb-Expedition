#!/usr/bin/env python3
"""Trial 15 (Judge Gap 1): Lift King 8's starry lapis robe to luminous royal lapis blue,
inlay crisp gold constellation lines connecting stars on the robe panels, and brighten gold stars."""

import hashlib
import json
import os
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import binary_dilation, gaussian_filter, label, sobel

SRC_DIR = "/dev/shm/tmp-q3/king8-bake"
OUT_DIR = "/dev/shm/q3-kings/public/assets/gallery/kings/king8"


def fbm_2d(h, w, freqs, weights, seed=808):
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
    valid = mx > 0.02

    # Lapis mask across King 8 (robe, sleeves, cap)
    is_lapis = valid & (B > R * 1.32) & (B > G * 1.12) & (orm[..., 2] < 0.35)

    # Starry robe panel region in UV space (bottom-left 3 main robe panels + shoulder caps)
    robe_roi = np.zeros((H, W), dtype=bool)
    robe_roi[1015:2045, 0:950] = True
    # Detect existing gold stars strictly inside the starry lapis robe panels
    lapis_dil = binary_dilation(is_lapis, iterations=6)
    is_star = robe_roi & lapis_dil & valid & (R > B * 1.15) & (R > 0.25) & (G > 0.18)

    # Connected components for individual stars
    lbl, n_stars = label(is_star)
    centroids = []
    for i in range(1, n_stars + 1):
        ys, xs = np.where(lbl == i)
        if 4 <= len(ys) <= 600:
            centroids.append((float(xs.mean()), float(ys.mean())))
    print(f"Detected {len(centroids)} gold stars on King 8 starry robe panels.")

    # Draw crisp constellation lines connecting nearby stars WITHIN the same lapis island
    # (ensure the midpoint & sampled points along each segment lie on valid lapis!)
    line_img = Image.new("L", (W, H), 0)
    draw = ImageDraw.Draw(line_img)

    # Partition into connected lapis robe panels so we never draw across UV seams
    robe_lapis = is_lapis & robe_roi
    # Dilate slightly to bridge star holes when finding panel IDs
    panel_lbl, _ = label(binary_dilation(robe_lapis, iterations=5))

    star_panels = []
    for cx, cy in centroids:
        pid = int(panel_lbl[int(round(cy)), int(round(cx))])
        star_panels.append(pid)

    edges = set()
    n_c = len(centroids)
    for i in range(n_c):
        xi, yi = centroids[i]
        pi = star_panels[i]
        if pi == 0:
            continue
        # Find 2 nearest neighbors on the same panel within 30..155 px
        dists = []
        for j in range(n_c):
            if i == j or star_panels[j] != pi:
                continue
            xj, yj = centroids[j]
            d = ((xi - xj) ** 2 + (yi - yj) ** 2) ** 0.5
            if 28.0 <= d <= 165.0:
                dists.append((d, j))
        dists.sort()
        added = 0
        for d, j in dists:
            if added >= 2:
                break
            xj, yj = centroids[j]
            # Verify entire line stays inside the lapis panel (no seam crossing!)
            ts = np.linspace(0.08, 0.92, 16)
            ok = True
            for t in ts:
                sx = int(round(xi + t * (xj - xi)))
                sy = int(round(yi + t * (yj - yi)))
                if not (0 <= sx < W and 0 <= sy < H and panel_lbl[sy, sx] == pi):
                    ok = False
                    break
            if ok:
                e = (min(i, j), max(i, j))
                if e not in edges:
                    edges.add(e)
                    draw.line([(xi, yi), (xj, yj)], fill=255, width=3)
                added += 1

    print(f"Inlaid {len(edges)} crisp gold constellation lines across King 8 robe panels.")
    line_mask = (np.array(line_img, dtype=np.float32) / 255.0) * (robe_lapis | is_star).astype(np.float32)
    # Soft anti-aliased core + crisp edge
    line_soft = np.clip(gaussian_filter(line_mask, sigma=0.65) * 1.25, 0.0, 1.0)

    # Multi-scale royal lapis stone veining & subtle calcite flecking
    vein = fbm_2d(H, W, [18, 42, 96], [0.55, 0.30, 0.15], seed=811)
    fine = fbm_2d(H, W, [128, 256], [0.6, 0.4], seed=812)
    calcite = np.clip((fbm_2d(H, W, [64, 140], [0.55, 0.45], seed=813) - 1.65) * 0.9, 0.0, 0.35)

    new_alb = alb.copy()
    new_ao = orm[..., 0].copy()
    new_rgh = orm[..., 1].copy()
    new_met = orm[..., 2].copy()
    height = np.zeros((H, W), dtype=np.float32)

    # 1. Lift royal lapis blue brightness & richness so it reads vividly royal blue under warm torchlight
    lapis_mod = 1.0 + 0.12 * vein + 0.05 * fine
    l_r = np.clip((R * 1.85 + 0.032) * lapis_mod + 0.14 * calcite, 0.06, 0.32)
    l_g = np.clip((G * 1.62 + 0.045) * lapis_mod + 0.18 * calcite, 0.14, 0.48)
    l_b = np.clip((B * 1.68 + 0.095) * lapis_mod + 0.20 * calcite, 0.36, 0.86)

    new_alb[is_lapis, 0] = l_r[is_lapis]
    new_alb[is_lapis, 1] = l_g[is_lapis]
    new_alb[is_lapis, 2] = l_b[is_lapis]
    # Lift AO slightly and bring roughness from chalky 0.88 -> satin-carved stone 0.60..0.70
    new_ao[is_lapis] = np.clip(orm[is_lapis, 0] * 1.06 + 0.04, 0.40, 0.96)
    new_rgh[is_lapis] = np.clip(0.62 + 0.06 * fine[is_lapis] - 0.05 * calcite[is_lapis], 0.48, 0.76)
    new_met[is_lapis] = 0.0
    height[is_lapis] += 0.04 * fine[is_lapis]

    # 2. Inlay crisp metallic gold constellation lines
    lm = line_soft > 0.05
    w = line_soft[lm]
    new_alb[lm, 0] = new_alb[lm, 0] * (1.0 - w) + 0.92 * w
    new_alb[lm, 1] = new_alb[lm, 1] * (1.0 - w) + 0.72 * w
    new_alb[lm, 2] = new_alb[lm, 2] * (1.0 - w) + 0.26 * w
    new_ao[lm] = new_ao[lm] * (1.0 - w) + 0.96 * w
    new_rgh[lm] = new_rgh[lm] * (1.0 - w) + 0.22 * w
    new_met[lm] = new_met[lm] * (1.0 - w) + 0.95 * w
    height[lm] += 0.35 * w

    # 3. Brighten & crispen every gold star on the robe panels
    star_dil = binary_dilation(is_star, iterations=1)
    star_core = is_star
    star_halo = star_dil & (~star_core) & robe_lapis
    new_alb[star_halo, 0] = new_alb[star_halo, 0] * 0.45 + 0.88 * 0.55
    new_alb[star_halo, 1] = new_alb[star_halo, 1] * 0.45 + 0.68 * 0.55
    new_alb[star_halo, 2] = new_alb[star_halo, 2] * 0.45 + 0.22 * 0.55
    new_met[star_halo] = 0.85
    new_rgh[star_halo] = 0.26

    new_alb[star_core, 0] = np.clip(alb[star_core, 0] * 1.25 + 0.14, 0.78, 0.98)
    new_alb[star_core, 1] = np.clip(alb[star_core, 1] * 1.25 + 0.10, 0.60, 0.84)
    new_alb[star_core, 2] = np.clip(alb[star_core, 2] * 1.10 + 0.04, 0.18, 0.38)
    new_ao[star_core] = 0.98
    new_rgh[star_core] = 0.18
    new_met[star_core] = 0.96
    height[star_core] += 0.55

    # 4. Perturb tangent-space normal map
    h_smooth = gaussian_filter(height, sigma=0.75)
    gx = sobel(h_smooth, axis=1) * 0.38
    gy = sobel(h_smooth, axis=0) * 0.38

    nx = (nrm[..., 0] * 2.0 - 1.0) - gx
    ny = (nrm[..., 1] * 2.0 - 1.0) + gy
    nz = (nrm[..., 2] * 2.0 - 1.0)
    nlen = np.sqrt(nx * nx + ny * ny + nz * nz) + 1e-6
    new_nrm = nrm.copy()
    new_nrm[valid, 0] = np.clip((nx[valid] / nlen[valid]) * 0.5 + 0.5, 0.0, 1.0)
    new_nrm[valid, 1] = np.clip((ny[valid] / nlen[valid]) * 0.5 + 0.5, 0.0, 1.0)
    new_nrm[valid, 2] = np.clip((nz[valid] / nlen[valid]) * 0.5 + 0.5, 0.0, 1.0)
    new_orm = np.stack([new_ao, new_rgh, new_met], axis=-1)

    Image.fromarray(np.clip(new_alb * 255.0, 0, 255).astype(np.uint8)).save(f"{OUT_DIR}/king8_albedo.png", optimize=True)
    Image.fromarray(np.clip(new_orm * 255.0, 0, 255).astype(np.uint8)).save(f"{OUT_DIR}/king8_orm.png", optimize=True)
    Image.fromarray(np.clip(new_nrm * 255.0, 0, 255).astype(np.uint8)).save(f"{OUT_DIR}/king8_normal.png", optimize=True)

    # Update manifest.json hashes & sizes
    man_path = f"{OUT_DIR}/manifest.json"
    with open(man_path, "r") as f:
        man = json.load(f)

    def update_entries(obj):
        if isinstance(obj, dict):
            for k, v in obj.items():
                if isinstance(v, dict) and ("file" in v or "path" in v):
                    fn = os.path.basename(v.get("file") or v.get("path"))
                    if fn in ("king8_albedo.png", "king8_orm.png", "king8_normal.png"):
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

    print("Updated King 8 maps + manifest.json!")
    print(f"  lapis: alb={new_alb[is_lapis].mean(axis=0).round(3)} AO={new_ao[is_lapis].mean():.3f} Rgh={new_rgh[is_lapis].mean():.3f}")
    print(f"  stars: alb={new_alb[star_core].mean(axis=0).round(3)} AO={new_ao[star_core].mean():.3f} Rgh={new_rgh[star_core].mean():.3f}")


if __name__ == "__main__":
    main()
