#!/usr/bin/env python3
"""Upgrade public/assets/burial/mummy/mummy_{albedo,normal,orm}.png to authentic woven antique Egyptian linen (S11)."""
import hashlib
import json
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path("public/assets/burial/mummy")
N = 2048


def fbm(shape, octaves, seed=42):
    rng = np.random.default_rng(seed)
    h, w = shape
    acc = np.zeros((h, w), dtype=np.float32)
    amp = 0.5
    total = 0.0
    for freq in octaves:
        gh, gw = max(2, freq), max(2, freq)
        grid = rng.random((gh, gw), dtype=np.float32)
        im = Image.fromarray((grid * 255).astype(np.uint8), mode="L").resize((w, h), Image.Resampling.BICUBIC)
        acc += (np.asarray(im, dtype=np.float32) / 255.0) * amp
        total += amp
        amp *= 0.52
    return acc / total


def main():
    yy, xx = np.mgrid[0:N, 0:N].astype(np.float32)
    u = xx / N
    v = yy / N

    # 1. Fine coarse-woven Egyptian linen warp & weft (plain weave with organic thread slubbing)
    slub_u = fbm((N, N), [16, 48, 128], seed=101)
    slub_v = fbm((N, N), [16, 48, 128], seed=202)
    # Slight organic warp distortion so threads aren't rigid digital grids
    du = (slub_u - 0.5) * 0.012
    dv = (slub_v - 0.5) * 0.012

    thread_freq = 320.0  # ~6.4 px per linen thread at 2048 -> crisp tactile weave at S11 close-up
    warp = 0.5 + 0.5 * np.sin((u + du) * thread_freq * 2.0 * np.pi)
    weft = 0.5 + 0.5 * np.sin((v + dv) * thread_freq * 2.0 * np.pi)
    # Alternating over-under plain weave
    checker = np.sin((u + du) * thread_freq * np.pi) * np.sin((v + dv) * thread_freq * np.pi)
    weave_h = 0.42 * warp + 0.42 * weft + 0.16 * (0.5 + 0.5 * checker)
    # Thread slub thickness variation
    slub_fine = fbm((N, N), [64, 192, 512], seed=303)
    weave_h = np.clip(weave_h * (0.78 + 0.44 * slub_fine), 0.0, 1.0)

    # 2. Broad organic overlapping linen bandage wraps & soft cloth folds (gentle, non-repetitive)
    fold_broad = fbm((N, N), [4, 8, 16, 32], seed=404)
    fold_mid = fbm((N, N), [12, 24, 48], seed=505)
    # Soft diagonal-draped bandage bands (wide ~240-320 px strips, gentle overlap shadow, NO hard dark stripes)
    band_coord = v * 7.5 + (u - 0.5) * 0.9 + (fold_broad - 0.5) * 0.95
    band_frac = band_coord - np.floor(band_coord)
    band_edge = np.clip(band_frac / 0.14, 0.0, 1.0) * np.clip((1.0 - band_frac) / 0.10, 0.0, 1.0)
    band_puff = np.sin(band_frac * np.pi) ** 0.45
    band_h = 0.55 * band_puff + 0.45 * band_edge

    # Subtle cloth crease ridges
    crease_n = fbm((N, N), [8, 20, 40], seed=606)
    crease_h = 1.0 - np.abs(crease_n * 2.0 - 1.0) ** 1.35

    # Combined height field for normal + AO
    height = 0.36 * band_h + 0.34 * fold_broad + 0.16 * crease_h + 0.14 * weave_h

    # 3. Albedo: aged antique dusty khaki-tan Egyptian linen matching S11 (#7d694e mid, #957f60 crests, #524330 troughs)
    mottle = fbm((N, N), [5, 13, 31], seed=707)
    dust = fbm((N, N), [10, 28, 72], seed=808)

    tone = 0.62 + 0.22 * band_h + 0.18 * (fold_broad - 0.5) + 0.08 * (crease_h - 0.5)
    tone *= 0.89 + 0.22 * weave_h
    # Subtle warm aged staining & dusty light patches
    stain = np.clip((mottle - 0.50) * 1.5, 0.0, 1.0)
    dust_veil = np.clip((dust - 0.54) * 1.2, 0.0, 1.0)

    r = tone * 124.0 - stain * 18.0 + dust_veil * 14.0
    g = tone * 105.0 - stain * 16.0 + dust_veil * 12.0
    b = tone * 78.0 - stain * 13.0 + dust_veil * 10.0

    # Preserve soft dark shadow tone in bottom-left UV patch (bier/underside region)
    bl_mask_x = np.clip((1260.0 - xx) / 40.0, 0.0, 1.0)
    bl_mask_y = np.clip((yy - 1536.0) / 40.0, 0.0, 1.0)
    bl_mask = bl_mask_x * bl_mask_y
    r = r * (1.0 - 0.45 * bl_mask)
    g = g * (1.0 - 0.45 * bl_mask)
    b = b * (1.0 - 0.45 * bl_mask)

    albedo = np.stack([np.clip(r, 0, 255), np.clip(g, 0, 255), np.clip(b, 0, 255)], axis=-1).astype(np.uint8)
    Image.fromarray(albedo, mode="RGB").save(ROOT / "mummy_albedo.png", optimize=True)

    # 4. Tangent-space Normal map from height field (crisp fine linen weave + gentle organic folds)
    h_norm = 0.42 * height + 0.58 * weave_h
    gx = (np.roll(h_norm, -1, axis=1) - np.roll(h_norm, 1, axis=1)) * 2.1
    gy = (np.roll(h_norm, -1, axis=0) - np.roll(h_norm, 1, axis=0)) * 2.1
    nz = np.ones_like(gx)
    inv_len = 1.0 / np.sqrt(gx * gx + gy * gy + nz * nz)
    nx = (-gx * inv_len) * 0.5 + 0.5
    ny = (-gy * inv_len) * 0.5 + 0.5
    nz = (nz * inv_len) * 0.5 + 0.5
    normal = np.stack([
        np.clip(nx * 255.0, 0, 255),
        np.clip(ny * 255.0, 0, 255),
        np.clip(nz * 255.0, 0, 255),
    ], axis=-1).astype(np.uint8)
    Image.fromarray(normal, mode="RGB").save(ROOT / "mummy_normal.png", optimize=True)

    # 5. ORM map: R = AO (0.70..1.0), G = Roughness (matte cloth 0.86..0.97), B = Metalness (0)
    ao = np.clip(0.72 + 0.22 * band_h + 0.08 * weave_h, 0.65, 1.0)
    rough = np.clip(0.87 + 0.08 * (1.0 - weave_h) + 0.04 * dust_veil, 0.84, 0.98)
    metal = np.zeros_like(ao)
    orm = np.stack([
        np.clip(ao * 255.0, 0, 255),
        np.clip(rough * 255.0, 0, 255),
        metal,
    ], axis=-1).astype(np.uint8)
    Image.fromarray(orm, mode="RGB").save(ROOT / "mummy_orm.png", optimize=True)

    # 6. Update manifest.json hashes & byte totals
    manifest_path = ROOT / "manifest.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    for fname in ("mummy_albedo.png", "mummy_normal.png", "mummy_orm.png"):
        data = (ROOT / fname).read_bytes()
        manifest["files"][fname] = {
            "bytes": len(data),
            "sha256": hashlib.sha256(data).hexdigest(),
        }
    manifest["totalBytes"] = sum(entry["bytes"] for entry in manifest["files"].values())
    manifest_path.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    print(f"Updated mummy_* maps; totalBytes={manifest['totalBytes']} ({manifest['totalBytes']/1e6:.2f} MB)")


if __name__ == "__main__":
    main()
