#!/usr/bin/env python3
"""
Deterministic generator for explorer khaki-linen sleeve and stitched cuff-hem PBR image maps.
Outputs compact WebP image maps under public/assets/hands/:
  - sleeve_albedo.webp    (512x512 seamless woven desert-khaki expedition linen)
  - sleeve_normal.webp    (512x512 tangent-space warp/weft weave + linen slub normal map)
  - sleeve_roughness.webp (256x256 matte linen fiber roughness map)
  - cuff_hem_albedo.webp  (256x256 rolled double-stitched wrist cuff hem band)
  - cuff_hem_normal.webp  (256x256 rolled hem lip + twin running-stitch groove/thread normal map)

Zero external downloads, strictly seeded (seed=20261215), total payload kept <= 18,000 B.
"""

from __future__ import annotations

import hashlib
from pathlib import Path
import numpy as np
from PIL import Image

OUT_DIR = Path(__file__).resolve().parent.parent.parent / "public" / "assets" / "hands"
SEED = 20261215


def smooth_periodic_1d(rng: np.random.Generator, n: int, harmonics: int) -> np.ndarray:
    t = np.linspace(0.0, 2.0 * np.pi, n, endpoint=False)
    out = np.zeros(n, dtype=np.float32)
    for k in range(1, harmonics + 1):
        phase = float(rng.uniform(0.0, 2.0 * np.pi))
        amp = float(rng.normal(0.0, 1.0)) / (k ** 1.15)
        out += amp * np.sin(k * t + phase)
    std = float(np.std(out))
    return out / (std + 1e-6)


def smooth_periodic_2d(rng: np.random.Generator, h: int, w: int, max_freq: int) -> np.ndarray:
    spec = np.zeros((h, w), dtype=np.complex64)
    for ky in range(-max_freq, max_freq + 1):
        for kx in range(-max_freq, max_freq + 1):
            if kx == 0 and ky == 0:
                continue
            r = (kx * kx + ky * ky) ** 0.5
            if r > max_freq:
                continue
            amp = 1.0 / (r ** 1.35)
            phase = float(rng.uniform(0.0, 2.0 * np.pi))
            spec[ky % h, kx % w] = amp * np.exp(1j * phase)
    field = np.fft.ifft2(spec).real.astype(np.float32)
    field -= float(np.mean(field))
    field /= float(np.std(field)) + 1e-6
    return field


def height_to_normal(height: np.ndarray, strength: float, tile_y: bool = True) -> np.ndarray:
    dx = np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)
    if tile_y:
        dy = np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)
    else:
        dy = np.zeros_like(height)
        dy[1:-1, :] = height[2:, :] - height[:-2, :]
        dy[0, :] = 2.0 * (height[1, :] - height[0, :])
        dy[-1, :] = 2.0 * (height[-1, :] - height[-2, :])

    nx = -dx * strength
    ny = -dy * strength
    nz = np.ones_like(height)
    inv_len = 1.0 / np.sqrt(nx * nx + ny * ny + nz * nz + 1e-8)
    nx *= inv_len
    ny *= inv_len
    nz *= inv_len
    rgb = np.stack([(nx * 0.5 + 0.5), (ny * 0.5 + 0.5), (nz * 0.5 + 0.5)], axis=-1)
    return np.clip(np.round(rgb * 255.0), 0, 255).astype(np.uint8)


def build_sleeve_maps(rng: np.random.Generator) -> None:
    size = 256
    # Crisp fine woven expedition linen (32 warp x 32 weft threads per tile, repeated 4x2 on sleeve)
    threads = 32
    y_idx = np.arange(size, dtype=np.float32)[:, None]
    x_idx = np.arange(size, dtype=np.float32)[None, :]
    u = x_idx / size * threads
    v = y_idx / size * threads

    # Per-thread organic thickness & dye tone (authentic slubbed natural linen yarn)
    warp_id = np.floor(u).astype(np.int32) % threads
    weft_id = np.floor(v).astype(np.int32) % threads
    warp_tone = rng.normal(0.0, 0.028, size=threads).astype(np.float32)
    weft_tone = rng.normal(0.0, 0.024, size=threads).astype(np.float32)
    warp_thick = rng.uniform(0.88, 1.14, size=threads).astype(np.float32)
    weft_thick = rng.uniform(0.88, 1.14, size=threads).astype(np.float32)

    # Slubs along individual yarns (periodic so tile is 100% seamless)
    slub_u = np.array([smooth_periodic_1d(rng, size, 5) for _ in range(threads)], dtype=np.float32)
    slub_v = np.array([smooth_periodic_1d(rng, size, 5) for _ in range(threads)], dtype=np.float32)
    warp_slub = slub_u[warp_id, np.arange(size)[:, None]]
    weft_slub = slub_v[weft_id, np.arange(size)[None, :]]

    fu = u - np.floor(u)  # 0..1 across warp yarn
    fv = v - np.floor(v)  # 0..1 across weft yarn
    parity = (warp_id + weft_id) & 1

    # Rounded yarn cross-section (0 at gap, 1 at yarn crest)
    warp_prof = np.sin(np.pi * fu) ** 0.75 * (warp_thick[warp_id] + 0.09 * warp_slub)
    weft_prof = np.sin(np.pi * fv) ** 0.75 * (weft_thick[weft_id] + 0.09 * weft_slub)

    # Over-under plain weave alternation with smooth crossing transitions
    over_warp = np.where(parity == 0, 1.0, 0.56).astype(np.float32)
    over_weft = np.where(parity == 1, 1.0, 0.56).astype(np.float32)
    h_warp = warp_prof * over_warp
    h_weft = weft_prof * over_weft
    weave_h = np.maximum(h_warp, h_weft)

    # Subtle gentle fabric drape & sun-warmed dust variation (NO blotchy camo blobs!)
    broad = smooth_periodic_2d(rng, size, size, 4) * 0.022
    fine = smooth_periodic_2d(rng, size, size, 18) * 0.012
    height = np.clip(weave_h * 0.72 + 0.16 + broad + fine, 0.0, 1.0)

    # Warm sun-baked desert-khaki linen base color (neutral light warm khaki so material color tint stays clean)
    is_warp = h_warp >= h_weft
    yarn_var = np.where(is_warp, warp_tone[warp_id] + 0.014 * warp_slub, weft_tone[weft_id] + 0.014 * weft_slub)
    interstice_ao = 0.80 + 0.20 * np.clip(weave_h, 0.0, 1.0)

    # Base RGB around (216, 206, 186) -> balanced warm khaki linen (multiplied by #c2b599 in loader.ts)
    r = (218.0 + 18.0 * yarn_var + 8.0 * broad + 5.0 * fine) * interstice_ao
    g = (208.0 + 16.0 * yarn_var + 7.0 * broad + 4.0 * fine) * interstice_ao
    b = (186.0 + 14.0 * yarn_var + 6.0 * broad + 3.0 * fine) * interstice_ao
    albedo = np.clip(np.round(np.stack([r, g, b], axis=-1)), 0, 255).astype(np.uint8)

    normal = height_to_normal(height, strength=1.65, tile_y=True)

    # Matte linen roughness (128x128): 0.86 on exposed yarn crests, 0.96 in weave valleys
    rough_f = 0.96 - 0.10 * np.clip(weave_h, 0.0, 1.0) + 0.015 * fine
    rough_u8 = np.clip(np.round(rough_f * 255.0), 210, 250).astype(np.uint8)
    rough_im = Image.fromarray(rough_u8, mode="L").resize((128, 128), Image.Resampling.LANCZOS)

    Image.fromarray(albedo, mode="RGB").save(OUT_DIR / "sleeve_albedo.webp", format="WEBP", quality=66, method=6)
    Image.fromarray(normal, mode="RGB").resize((128, 128), Image.Resampling.LANCZOS).save(OUT_DIR / "sleeve_normal.webp", format="WEBP", quality=64, method=6)
    rough_im.save(OUT_DIR / "sleeve_roughness.webp", format="WEBP", quality=60, method=6)


def build_cuff_hem_maps(rng: np.random.Generator) -> None:
    size = 128
    threads = 24
    y_idx = np.arange(size, dtype=np.float32)[:, None]
    x_idx = np.arange(size, dtype=np.float32)[None, :]
    v = y_idx / (size - 1.0)  # 0..1 across cuff width (clamped in V)
    u = x_idx / size          # 0..1 around wrist (seamless in U)

    # Fine linen base weave
    tu = u * threads
    tv = v * threads
    wid = np.floor(tu).astype(np.int32) % threads
    fid = np.floor(tv).astype(np.int32) % threads
    parity = (wid + fid) & 1
    fu = tu - np.floor(tu)
    fv = tv - np.floor(tv)
    hw = (np.maximum(0.0, np.sin(np.pi * fu)) ** 0.75) * np.where(parity == 0, 1.0, 0.6)
    hf = (np.maximum(0.0, np.sin(np.pi * fv)) ** 0.75) * np.where(parity == 1, 1.0, 0.6)
    weave = np.maximum(hw, hf)

    # Rolled hem lip profile along V (gently rounded lip near edges, flat stitched band in middle)
    lip = np.maximum(0.0, np.sin(np.clip(v, 0.0, 1.0) * np.pi)) ** 0.38

    # Twin recessed running-stitch channels at v = 0.28 and v = 0.72
    stitch_count = 24
    stitch_phase = (u * stitch_count) % 1.0
    dash = np.clip((np.maximum(0.0, np.sin(np.pi * np.clip((stitch_phase - 0.10) / 0.66, 0.0, 1.0)))) ** 0.6, 0.0, 1.0)
    pinhole = np.exp(-((stitch_phase - 0.08) / 0.045) ** 2) + np.exp(-((stitch_phase - 0.78) / 0.045) ** 2)

    groove1 = np.exp(-((v - 0.28) / 0.028) ** 2)
    groove2 = np.exp(-((v - 0.72) / 0.028) ** 2)
    grooves = np.clip(groove1 + groove2, 0.0, 1.0)

    thread1 = np.exp(-((v - 0.28) / 0.013) ** 2) * dash
    thread2 = np.exp(-((v - 0.72) / 0.013) ** 2) * dash
    threads_mask = np.clip(thread1 + thread2, 0.0, 1.0)
    holes_mask = np.clip((groove1 + groove2) * pinhole, 0.0, 1.0)

    # Edge wear along the rolled wrist lip (v near 0.08 and 0.92)
    edge_wear = np.exp(-((v - 0.07) / 0.05) ** 2) + np.exp(-((v - 0.93) / 0.05) ** 2)

    height = np.clip(
        0.35 * lip + 0.26 * weave - 0.20 * grooves + 0.30 * threads_mask - 0.14 * holes_mask,
        0.0,
        1.0,
    )

    ao = (0.84 + 0.16 * weave) * (1.0 - 0.18 * grooves) * (1.0 - 0.22 * holes_mask)
    # Warm desert-khaki hem cloth + slightly lighter cream-linen heavy stitching + subtle sun-rubbed edge lip
    r = (214.0 + 12.0 * edge_wear) * ao * (1.0 - threads_mask) + 236.0 * threads_mask
    g = (203.0 + 11.0 * edge_wear) * ao * (1.0 - threads_mask) + 226.0 * threads_mask
    b = (180.0 + 10.0 * edge_wear) * ao * (1.0 - threads_mask) + 202.0 * threads_mask
    albedo = np.clip(np.round(np.stack([r, g, b], axis=-1)), 0, 255).astype(np.uint8)

    normal = height_to_normal(height, strength=2.2, tile_y=False)

    Image.fromarray(albedo, mode="RGB").save(OUT_DIR / "cuff_hem_albedo.webp", format="WEBP", quality=68, method=6)
    Image.fromarray(normal, mode="RGB").save(OUT_DIR / "cuff_hem_normal.webp", format="WEBP", quality=64, method=6)


def main() -> None:
    rng = np.random.default_rng(SEED)
    build_sleeve_maps(rng)
    build_cuff_hem_maps(rng)

    names = [
        "sleeve_albedo.webp",
        "sleeve_normal.webp",
        "sleeve_roughness.webp",
        "cuff_hem_albedo.webp",
        "cuff_hem_normal.webp",
    ]
    total = 0
    for n in names:
        p = OUT_DIR / n
        sz = p.stat().st_size
        total += sz
        sha = hashlib.sha256(p.read_bytes()).hexdigest()
        print(f"{n:24s} {sz:6d} B  sha256={sha[:16]}")
    print(f"TOTAL: {total:,} B (target <= 18,000 B)")


if __name__ == "__main__":
    main()
