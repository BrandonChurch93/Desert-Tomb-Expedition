#!/usr/bin/env python3
"""Generate isolated R11 local material response variants for Hall of Pillars columns.

Only modifies column UV strip x in [0, 640) of hall_pillars_albedo.png and hall_pillars_orm.png.
Leaves x in [640, 2048) (walls, floor, lintels, ceiling) 100% byte-identical to main (fc16811d).

UV vertical layout in column strip x=[0..639]:
  y =    0.. 704 : upper capital & lotus/reed collar (near ceiling)
  y =  704.. 768 : upper indigo star band
  y =  768..1344 : tall gold shaft (bottom of gold shaft = y 1344, top = y 768)
  y = 1344..1408 : lower indigo star band
  y = 1408..1664 : scalloped scale painted band
  y = 1664..1920 : lower chevron/lotus painted band
  y = 1920..2048 : stone plinth/base (unchanged)
"""
from pathlib import Path
import numpy as np
from PIL import Image

ORIG_DIR = Path("out/work/r11/orig")
OUT_ROOT = Path("out/work/r11/variants")

alb_orig = np.array(Image.open(ORIG_DIR / "hall_pillars_albedo.png").convert("RGB"), dtype=np.float32)
orm_orig = np.array(Image.open(ORIG_DIR / "hall_pillars_orm.png").convert("RGB"), dtype=np.float32)

H, W, _ = alb_orig.shape
assert (H, W) == (2048, 2048), f"Unexpected size {(H, W)}"


def smooth_noise_2d(h: int, w: int, seed: int, scales=((16, 16, 0.50), (48, 48, 0.30), (140, 140, 0.20))):
    """Deterministic multi-octave tileable-X value noise in [0, 1]."""
    rng = np.random.default_rng(seed)
    acc = np.zeros((h, w), dtype=np.float32)
    wsum = 0.0
    for gh, gw, weight in scales:
        grid = rng.random((gh, gw), dtype=np.float32)
        img = Image.fromarray((grid * 255.0).astype(np.uint8), mode="L").resize((w, h), Image.Resampling.BICUBIC)
        acc += (np.array(img, dtype=np.float32) / 255.0) * weight
        wsum += weight
    return np.clip(acc / max(wsum, 1e-6), 0.0, 1.0)


# Precompute deterministic hammered-gold and stone-wear fields for x in [0, 640)
gold_patina = smooth_noise_2d(576, 640, seed=1101, scales=((10, 14, 0.45), (32, 42, 0.35), (110, 140, 0.20)))
gold_hammer = smooth_noise_2d(576, 640, seed=1102, scales=((64, 96, 0.55), (180, 240, 0.45)))
gold_streaks = smooth_noise_2d(576, 640, seed=1103, scales=((6, 48, 0.65), (16, 128, 0.35)))
band_wear = smooth_noise_2d(2048, 640, seed=1104, scales=((18, 18, 0.45), (64, 64, 0.35), (180, 180, 0.20)))


def apply_gold_shaft(alb: np.ndarray, orm: np.ndarray):
    """Trial 1: Worn hammered antique gold shaft with warm lower-edge trough response & darker upper carving."""
    y0, y1 = 768, 1344
    a = alb[y0:y1, :640].copy()
    o = orm[y0:y1, :640].copy()

    # Vertical coordinate v: 0.0 at bottom of gold shaft (y=1344, near trough firelight), 1.0 at top (y=768, near ceiling)
    v = np.linspace(1.0, 0.0, y1 - y0, dtype=np.float32)[:, None]

    # Detect existing dark cracks & flaking stone patches in original albedo
    luma = (0.299 * a[:, :, 0] + 0.587 * a[:, :, 1] + 0.114 * a[:, :, 2]) / 255.0
    intact_gold = np.clip((luma - 0.52) / 0.20, 0.0, 1.0)  # 1 on gold leaf, 0 on dark cracks/worn plaster

    # Add subtle organic worn-gold flaking spots (stronger in mid-upper shaft, matching S04 patina)
    wear_thresh = 0.24 + 0.10 * v
    extra_wear = np.clip((wear_thresh - gold_patina) / 0.10, 0.0, 1.0)
    gold_mask = np.clip(intact_gold * (1.0 - 0.65 * extra_wear), 0.0, 1.0)

    # Rich antique gold albedo: warm burnished gold near lower edge, grading to tarnished bronze-gold near upper band
    # Lower edge (v=0): ~0.82 of orig warm gold; Upper shaft (v=1): ~0.44 darker antique bronze-gold
    vert_shade = 0.84 - 0.40 * (v ** 1.15)
    # Subtle soot streaking from upper carving and hammered variation
    patina_mod = 0.86 + 0.24 * gold_patina + 0.10 * (gold_hammer - 0.5) - 0.12 * (1.0 - gold_streaks) * (v ** 0.8)

    # Shift hue slightly warmer antique gold (less lemon yellow, richer amber-gold)
    gold_r = a[:, :, 0] * vert_shade * patina_mod * 0.98
    gold_g = a[:, :, 1] * vert_shade * patina_mod * 0.88
    gold_b = a[:, :, 2] * vert_shade * patina_mod * 0.72

    # Worn plaster/stone undertone where gold leaf has flaked off
    stone_r = a[:, :, 0] * (0.42 - 0.14 * v) * (0.85 + 0.30 * gold_patina)
    stone_g = a[:, :, 1] * (0.39 - 0.13 * v) * (0.85 + 0.30 * gold_patina)
    stone_b = a[:, :, 2] * (0.46 - 0.12 * v) * (0.85 + 0.30 * gold_patina)

    a[:, :, 0] = np.clip(gold_r * gold_mask + stone_r * (1.0 - gold_mask), 14, 245)
    a[:, :, 1] = np.clip(gold_g * gold_mask + stone_g * (1.0 - gold_mask), 12, 210)
    a[:, :, 2] = np.clip(gold_b * gold_mask + stone_b * (1.0 - gold_mask), 8, 120)

    # ORM channels (0..255): R=AO, G=Roughness, B=Metalness
    # AO: warm open near lower firelit edge (0.94), grading to darker upper carving (0.46) + deep cracks (0.36)
    ao = (0.94 - 0.46 * (v ** 1.10)) * (0.88 + 0.16 * gold_patina)
    ao = ao * gold_mask + np.minimum(ao, 0.44) * (1.0 - gold_mask)

    # Roughness: burnished lower edge (0.28..0.38) catches trough firelight specularly; upper shaft tarnished (0.52..0.68)
    rough_gold = 0.28 + 0.30 * (v ** 1.05) + 0.12 * (gold_hammer - 0.5) + 0.08 * (1.0 - gold_patina)
    rough_stone = 0.86 + 0.06 * (gold_hammer - 0.5)
    rough = rough_gold * gold_mask + rough_stone * (1.0 - gold_mask)

    # Metalness: genuine worn gold leaf (0.76..0.86 lower, 0.64..0.76 upper), dropping to 0.08 on worn stone/cracks
    metal_gold = 0.82 - 0.14 * v + 0.06 * (gold_patina - 0.5)
    metal = metal_gold * gold_mask + 0.08 * (1.0 - gold_mask)

    o[:, :, 0] = np.clip(ao * 255.0, 50, 248)
    o[:, :, 1] = np.clip(rough * 255.0, 56, 244)
    o[:, :, 2] = np.clip(metal * 255.0, 10, 230)

    alb[y0:y1, :640] = a
    orm[y0:y1, :640] = o


def apply_painted_bands(alb: np.ndarray, orm: np.ndarray):
    """Trial 2: Worn matte painted stone bands (upper capital/collar, star bands, scales, chevrons)."""
    # 1. Upper capital & lotus/reed collar (y=0..704): darker upper carving, matte weathered pigment
    y0, y1 = 0, 704
    a = alb[y0:y1, :640].copy()
    o = orm[y0:y1, :640].copy()
    v_top = np.linspace(1.0, 0.0, y1 - y0, dtype=np.float32)[:, None]  # 1 at ceiling, 0 at upper star band
    w = band_wear[y0:y1, :640]

    gray = (0.299 * a[:, :, 0] + 0.587 * a[:, :, 1] + 0.114 * a[:, :, 2])[:, :, None]
    # Desaturate 22% and darken upper carving strongly toward ceiling
    a = a * 0.78 + gray * 0.22
    shade = (0.64 - 0.24 * v_top) * (0.86 + 0.24 * w)
    a = np.clip(a * shade[:, :, None], 10, 220)

    ao = (0.62 - 0.24 * v_top) * (0.84 + 0.24 * w)
    rough = 0.82 + 0.10 * w
    metal = 0.02 + 0.02 * (1.0 - w)
    o[:, :, 0] = np.clip(ao * 255.0, 48, 210)
    o[:, :, 1] = np.clip(rough * 255.0, 195, 246)
    o[:, :, 2] = np.clip(metal * 255.0, 0, 16)
    alb[y0:y1, :640] = a
    orm[y0:y1, :640] = o

    # 2. Upper & lower indigo star bands (y=704..768 and y=1344..1408)
    for (sy0, sy1, is_upper) in ((704, 768, True), (1344, 1408, False)):
        a = alb[sy0:sy1, :640].copy()
        o = orm[sy0:sy1, :640].copy()
        w = band_wear[sy0:sy1, :640]
        # Detect gold stars (warm yellow pixels where R > B + 40)
        is_star = np.clip((a[:, :, 0] - a[:, :, 2] - 35.0) / 50.0, 0.0, 1.0)
        base_shade = (0.62 if is_upper else 0.76) * (0.88 + 0.22 * w)
        a = np.clip(a * base_shade[:, :, None], 8, 225)
        ao = (0.58 if is_upper else 0.76) * (0.86 + 0.20 * w)
        rough = (0.84 + 0.08 * w) * (1.0 - is_star) + 0.42 * is_star
        metal = 0.02 * (1.0 - is_star) + 0.55 * is_star
        o[:, :, 0] = np.clip(ao * 255.0, 60, 225)
        o[:, :, 1] = np.clip(rough * 255.0, 96, 245)
        o[:, :, 2] = np.clip(metal * 255.0, 0, 160)
        alb[sy0:sy1, :640] = a
        orm[sy0:sy1, :640] = o

    # 3. Scalloped scale painted band (y=1408..1664): aged carved ochre stone, matte with darkened carved grooves
    y0, y1 = 1408, 1664
    a = alb[y0:y1, :640].copy()
    o = orm[y0:y1, :640].copy()
    w = band_wear[y0:y1, :640]
    luma = (0.299 * a[:, :, 0] + 0.587 * a[:, :, 1] + 0.114 * a[:, :, 2]) / 255.0
    groove = np.clip((0.55 - luma) / 0.25, 0.0, 1.0)  # 1 on dark scale outline grooves

    gray = (luma * 255.0)[:, :, None]
    # Weather & tone down cartoon yellow-orange into antique ochre stone
    a = a * 0.76 + gray * 0.24
    shade = (0.68 - 0.24 * groove) * (0.85 + 0.26 * w)
    a[:, :, 0] = np.clip(a[:, :, 0] * shade * 0.98, 10, 215)
    a[:, :, 1] = np.clip(a[:, :, 1] * shade * 0.90, 9, 185)
    a[:, :, 2] = np.clip(a[:, :, 2] * shade * 0.85, 8, 140)

    ao = (0.78 - 0.32 * groove) * (0.86 + 0.20 * w)
    rough = 0.80 + 0.12 * groove + 0.05 * w
    metal = 0.03 * (1.0 - groove)
    o[:, :, 0] = np.clip(ao * 255.0, 56, 224)
    o[:, :, 1] = np.clip(rough * 255.0, 195, 248)
    o[:, :, 2] = np.clip(metal * 255.0, 0, 14)
    alb[y0:y1, :640] = a
    orm[y0:y1, :640] = o

    # 4. Lower chevron/lotus painted band (y=1664..1920): weathered mineral pigment + lower trough soot/wear
    y0, y1 = 1664, 1920
    a = alb[y0:y1, :640].copy()
    o = orm[y0:y1, :640].copy()
    w = band_wear[y0:y1, :640]
    v_bot = np.linspace(0.0, 1.0, y1 - y0, dtype=np.float32)[:, None]  # 1 at bottom near trough/plinth
    luma = (0.299 * a[:, :, 0] + 0.587 * a[:, :, 1] + 0.114 * a[:, :, 2]) / 255.0
    groove = np.clip((0.36 - luma) / 0.18, 0.0, 1.0)

    gray = (luma * 255.0)[:, :, None]
    # Desaturate loud red/green/blue into authentic ancient mineral pigments + soot near bottom edge
    a = a * 0.68 + gray * 0.32
    soot = 1.0 - 0.28 * (v_bot ** 1.8) * (0.65 + 0.55 * (1.0 - w))
    shade = (0.74 - 0.22 * groove) * soot * (0.86 + 0.24 * w)
    a = np.clip(a * shade[:, :, None], 8, 210)

    ao = (0.76 - 0.24 * groove - 0.16 * (v_bot ** 1.6)) * (0.86 + 0.20 * w)
    rough = 0.84 + 0.08 * groove + 0.04 * w
    metal = np.full_like(ao, 0.01)
    o[:, :, 0] = np.clip(ao * 255.0, 48, 220)
    o[:, :, 1] = np.clip(rough * 255.0, 205, 248)
    o[:, :, 2] = np.clip(metal * 255.0, 0, 8)
    alb[y0:y1, :640] = a
    orm[y0:y1, :640] = o


def apply_reject_dead_matte(alb: np.ndarray, orm: np.ndarray):
    """Rejected control: flat over-darkened matte bronze shaft that kills warm lower-edge trough reflection."""
    y0, y1 = 768, 1344
    a = alb[y0:y1, :640].copy()
    o = orm[y0:y1, :640].copy()
    # Uniformly dim to 42% and strip metallic response (dead flat matte)
    a = np.clip(a * 0.42, 10, 160)
    o[:, :, 0] = 140  # flat AO ~0.55
    o[:, :, 1] = 240  # dead matte roughness ~0.94
    o[:, :, 2] = 10   # non-metallic ~0.04
    alb[y0:y1, :640] = a
    orm[y0:y1, :640] = o


def save_variant(name: str, alb: np.ndarray, orm: np.ndarray):
    d = OUT_ROOT / name
    d.mkdir(parents=True, exist_ok=True)
    # Sanity invariant: x >= 640 MUST be 100% byte-identical to original main
    assert np.array_equal(alb[:, 640:], alb_orig[:, 640:]), f"{name}: albedo x>=640 modified!"
    assert np.array_equal(orm[:, 640:], orm_orig[:, 640:]), f"{name}: orm x>=640 modified!"
    Image.fromarray(np.round(alb).astype(np.uint8), mode="RGB").save(d / "hall_pillars_albedo.png", optimize=True)
    Image.fromarray(np.round(orm).astype(np.uint8), mode="RGB").save(d / "hall_pillars_orm.png", optimize=True)
    print(f"wrote {name}: alb={(d / 'hall_pillars_albedo.png').stat().st_size}B orm={(d / 'hall_pillars_orm.png').stat().st_size}B")


# 1. r11-trial1-gold (ONLY gold shaft)
a1, o1 = alb_orig.copy(), orm_orig.copy()
apply_gold_shaft(a1, o1)
save_variant("r11-trial1-gold", a1, o1)

# 2. r11-trial2-band (ONLY worn painted bands)
a2, o2 = alb_orig.copy(), orm_orig.copy()
apply_painted_bands(a2, o2)
save_variant("r11-trial2-band", a2, o2)

# 3. r11-reject (rejected control: dead flat matte bronze shaft)
ar, or_ = alb_orig.copy(), orm_orig.copy()
apply_reject_dead_matte(ar, or_)
save_variant("r11-reject", ar, or_)

# 4. r11-combined (gold shaft + worn painted bands together)
ac, oc = alb_orig.copy(), orm_orig.copy()
apply_gold_shaft(ac, oc)
apply_painted_bands(ac, oc)
save_variant("r11-combined", ac, oc)
