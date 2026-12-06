#!/usr/bin/env python3
"""Generate R12 stone floor strip variants on top of R11 columns.

Strictly modifies ONLY the stone floor UV strip x in [640, 1460) of
hall_pillars_albedo.png and hall_pillars_orm.png.
Leaves R11 columns x in [0, 640) and right wall reliefs x in [1460, 2048)
100% byte-identical to R11 (af510d87).
"""
from pathlib import Path
import numpy as np
from PIL import Image

R11_ALB = Path("out/work/r11/variants/r11-combined/hall_pillars_albedo.png")
R11_ORM = Path("out/work/r11/variants/r11-combined/hall_pillars_orm.png")
OUT_ROOT = Path("out/work/r12/variants")

alb_r11 = np.array(Image.open(R11_ALB).convert("RGB"), dtype=np.float32)
orm_r11 = np.array(Image.open(R11_ORM).convert("RGB"), dtype=np.float32)

H, W, _ = alb_r11.shape
assert (H, W) == (2048, 2048)


def smooth_noise_2d(h: int, w: int, seed: int, scales=((24, 16, 0.45), (96, 64, 0.35), (320, 200, 0.20))):
    rng = np.random.default_rng(seed)
    acc = np.zeros((h, w), dtype=np.float32)
    wsum = 0.0
    for gh, gw, wt in scales:
        grid = rng.random((gh, gw), dtype=np.float32)
        img = Image.fromarray((grid * 255.0).astype(np.uint8), mode="L").resize((w, h), Image.Resampling.BICUBIC)
        acc += (np.array(img, dtype=np.float32) / 255.0) * wt
        wsum += wt
    return np.clip(acc / max(wsum, 1e-6), 0.0, 1.0)


FX0, FX1 = 640, 1460
FW = FX1 - FX0

grit_fine = smooth_noise_2d(H, FW, seed=1201, scales=((120, 80, 0.45), (380, 240, 0.35), (800, 480, 0.20)))
dust_drift = smooth_noise_2d(H, FW, seed=1202, scales=((14, 10, 0.55), (48, 32, 0.45)))

# Build crisp weathered flagstone grid mask (recessed dark mortar seams matching S04 buff limestone slabs)
ys = np.arange(H, dtype=np.float32)[:, None]
xs = np.arange(FW, dtype=np.float32)[None, :]
row_h = 128.0  # 16 flagstone courses along hall length
col_w = 136.0  # ~6 flagstones across aisle width
row_idx = np.floor(ys / row_h)
stagger = (row_idx % 2) * (col_w * 0.5)
dy = np.minimum(ys % row_h, row_h - (ys % row_h))
dx = np.minimum((xs + stagger) % col_w, col_w - ((xs + stagger) % col_w))
seam_dist = np.minimum(dy, dx)
# Subtle organic jitter on mortar joints
seam_jitter = seam_dist + (grit_fine - 0.5) * 2.2
mortar_mask = np.clip((4.2 - seam_jitter) / 3.2, 0.0, 1.0)

# Per-slab subtle value variation
rng_slab = np.random.default_rng(1203)
slab_vals = rng_slab.uniform(0.90, 1.08, size=(32, 16)).astype(np.float32)
ri = np.clip(row_idx.astype(np.int32), 0, 31)
ci = np.clip(np.floor((xs + stagger) / col_w).astype(np.int32), 0, 15)
slab_tone = slab_vals[ri, ci]

# Edge AO darkening along left & right flanks (x near 640 and 1460 where floor meets oil trough curbs)
u_norm = np.linspace(0.0, 1.0, FW, dtype=np.float32)[None, :]
edge_dist = np.minimum(u_norm, 1.0 - u_norm)  # 0 at trough curb edge, 0.5 at aisle center
edge_ao = 0.68 + 0.32 * np.clip(edge_dist / 0.16, 0.0, 1.0)


def save_variant(name: str, alb: np.ndarray, orm: np.ndarray):
    d = OUT_ROOT / name
    d.mkdir(parents=True, exist_ok=True)
    # Invariant: R11 columns [0..640) and right walls [1460..2048) MUST be 100% byte-identical to R11
    assert np.array_equal(alb[:, :FX0], alb_r11[:, :FX0]), f"{name}: column strip modified!"
    assert np.array_equal(orm[:, :FX0], orm_r11[:, :FX0]), f"{name}: column ORM modified!"
    assert np.array_equal(alb[:, FX1:], alb_r11[:, FX1:]), f"{name}: right wall strip modified!"
    assert np.array_equal(orm[:, FX1:], orm_r11[:, FX1:]), f"{name}: right wall ORM modified!"
    Image.fromarray(np.round(alb).astype(np.uint8), mode="RGB").save(d / "hall_pillars_albedo.png", optimize=True)
    Image.fromarray(np.round(orm).astype(np.uint8), mode="RGB").save(d / "hall_pillars_orm.png", optimize=True)
    print(f"wrote {name}: alb={(d / 'hall_pillars_albedo.png').stat().st_size}B orm={(d / 'hall_pillars_orm.png').stat().st_size}B")


# 1. r12-winner: Cooler weathered buff limestone flagstones + recessed dark mortar + gritty sand dust + trough-edge AO
a_win = alb_r11.copy()
o_win = orm_r11.copy()
fa = a_win[:, FX0:FX1].copy()
fo = o_win[:, FX0:FX1].copy()

luma = (0.299 * fa[:, :, 0] + 0.587 * fa[:, :, 1] + 0.114 * fa[:, :, 2])[:, :, None]
# Neutralize excessive mustard-yellow saturation toward cooler weathered buff limestone (S04)
fa = fa * 0.68 + luma * 0.32
# Subtle cool-buff balance (slightly pull back orange-yellow, preserve pale limestone warmth)
fa[:, :, 0] *= 0.88
fa[:, :, 1] *= 0.89
fa[:, :, 2] *= 0.96

# Apply per-slab variation, gritty pebble micro-texture, pale dust drifts, and darkened mortar seams
grit_mod = 0.88 + 0.24 * grit_fine
dust_veil = 0.08 * dust_drift
seam_dark = 1.0 - 0.52 * mortar_mask
total_mod = (slab_tone * grit_mod * seam_dark * (0.78 + 0.22 * edge_ao))[:, :, None]
fa = np.clip(fa * total_mod + dust_veil[:, :, None] * 185.0 * (1.0 - 0.6 * mortar_mask[:, :, None]), 18, 225)

# ORM: deeper AO in mortar seams and along trough curbs, matte dusty limestone roughness (0.88..0.96)
orig_ao = fo[:, :, 0] / 255.0
new_ao = orig_ao * edge_ao * (1.0 - 0.45 * mortar_mask) * (0.90 + 0.14 * grit_fine)
new_rough = np.clip(0.88 + 0.07 * (1.0 - grit_fine) + 0.04 * mortar_mask, 0.82, 0.97)
new_metal = np.full_like(new_ao, 0.01)

fo[:, :, 0] = np.clip(new_ao * 255.0, 58, 232)
fo[:, :, 1] = np.clip(new_rough * 255.0, 210, 248)
fo[:, :, 2] = np.clip(new_metal * 255.0, 0, 6)

a_win[:, FX0:FX1] = fa
o_win[:, FX0:FX1] = fo
save_variant("r12-winner", a_win, o_win)

# 2. r12-reject: Failed control — over-darkened glossy charcoal-slate floor (kills S04 dusty buff sandstone relationship)
a_rej = alb_r11.copy()
o_rej = orm_r11.copy()
fr = a_rej[:, FX0:FX1].copy()
luma_r = (0.299 * fr[:, :, 0] + 0.587 * fr[:, :, 1] + 0.114 * fr[:, :, 2])[:, :, None]
fr = np.clip((fr * 0.25 + luma_r * 0.75) * 0.42, 12, 120)
a_rej[:, FX0:FX1] = fr
o_rej[:, FX0:FX1, 0] = 150  # flat AO
o_rej[:, FX0:FX1, 1] = 82   # wet glossy roughness ~0.32
o_rej[:, FX0:FX1, 2] = 20   # slight specular
save_variant("r12-reject", a_rej, o_rej)
