"""King 7, in work, round 12: what the bake takes from the five generated surface sheets (generated/RECIPE.md, sheets 2 to 6).

The generated pictures are never changed. This module only reads them (arrays as Blender holds a picture: bottom-up, sRGB 0..1)
and returns working arrays that live in memory during the bake; the maps made from them are the three baked maps.
The gold's own colour and metalness are NOT taken from any of them: they stay the hall's one gold. Taken are relief and the
roughness's small swing (light in the picture read as height: STATED, a flat picture holds no height), the dust's cover, and the
two stones' colours of the cap's ring.

Pure numpy. A look by eye, outside Blender (unmarked): python3 sheets_r12.py out/work/king7/r12_sheets_look.png
"""
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
GEN = {k: os.path.join(HERE, "generated", f"king7_{k}_gen.png") for k in ("gold_hammer", "dust", "collar", "ring", "dagger")}
GEN["gold_hammer"] = os.path.join(HERE, "generated", os.environ.get("K7_GOLD_TAKE", "king7_gold_hammer_gen_take4.png"))  # round 16: take 4 of 4 is laid (short hammer marks); round 15: take 3 of 4 was laid (takes 1 and 2 stay beside it, untouched)
HAMMER_SIZE = float(os.environ.get("K7_HAMMER_SIZE", "0.85"))  # metres the gold sheet's picture spans on the figure. Round 16, take 4: 0.85 m (a pixel 0.415 mm, a mark of 14 to 18 px comes to 6 to 7.5 mm; 0.80 for take 3). Round 15, take 3 (a brushed sheet: hairlines
                    # 1.8 px broad and 32 px long, small dents of 20 to 40 px): a picture pixel comes to 0.39 mm, a dent to 8 to 16 mm, a map texel
                    # (2.4 mm) is 6 px of the picture. Round 13, take 2: 0.40 m (13 hammer facets across, 31 mm each: they read as scales beside
                    # the sheet's brushed gold). Round 12, take 1: 1.5 m.
_T4 = "take4" in os.path.basename(GEN["gold_hammer"])
FINE_OVER, FINE_SOFT = float(os.environ.get("K7_FINE_OVER", "16.0" if _T4 else "40.0")), float(os.environ.get("K7_FINE_SOFT", "2.0" if _T4 else "3.0"))
# round 19: the marks made longer across with their rows left where they are: the height is softened across alone by FINE_ACROSS px
# more (a pixel is 0.415 mm on the figure), before its own blur is taken off; the sheet is laid 1 to 1 again (HAMMER_ACROSS 1.0)
FINE_ACROSS = float(os.environ.get("K7_FINE_ACROSS", "3.5" if _T4 else "0.0"))
BROAD_SOFT = float(os.environ.get("K7_BROAD_SOFT", "120.0" if _T4 else "30.0"))
DUST_SIZE = 1.2     # metres the dust sheet's picture spans


def lum(a):
    return 0.2126 * a[..., 0] + 0.7152 * a[..., 1] + 0.0722 * a[..., 2]


def blur(x, sigma, axes=(0, 1)):
    """Gaussian, by FFT (the picture taken as running round its edges)."""
    f = np.fft.fftn(x, axes=axes)
    for ax in axes:
        k = np.fft.fftfreq(x.shape[ax])
        g = np.exp(-2.0 * (np.pi * k * sigma) ** 2)
        shape = [1] * x.ndim
        shape[ax] = -1
        f = f * g.reshape(shape)
    return np.real(np.fft.ifftn(f, axes=axes))


def mirror2(x):
    """A tile twice as broad and high that repeats: the picture beside its mirror pictures."""
    top = np.concatenate([x, x[:, ::-1]], axis=1)
    return np.concatenate([top, top[::-1]], axis=0)


def wrap2(x, border=0.12):
    """Round 13: a tile twice as broad and high that repeats with no mirror picture in it. The picture beside its mirror pictures
    drew a shape of two like halves at each mirror line (seen on the foot's front in the hall). Here the picture is laid over a
    copy of itself shifted by half its breadth and height; near its own edges (border, a share of its breadth) the copy shows,
    whose own seam lies in the picture's middle and stays hidden. So it runs on over all four edges."""
    n0, n1 = x.shape[:2]
    def ramp(n):
        t = np.minimum(np.arange(n), np.arange(n)[::-1]) / max(1.0, border * n)
        t = np.clip(t, 0.0, 1.0)
        return t * t * (3.0 - 2.0 * t)
    w = np.minimum.outer(ramp(n0), ramp(n1))
    s = w * x + (1.0 - w) * np.roll(np.roll(x, n0 // 2, axis=0), n1 // 2, axis=1)
    return np.tile(s, (2, 2))


def relief(arr, sigma, soft=1.0, across=0.0):
    """Light as height: the picture's light less its own blur (broad stains and the lamp's patches fall out), over three
    standard deviations, to 0..1 about 0.5."""
    l = lum(arr)
    if soft > 0:
        l = blur(l, soft)
    if across > 0:
        l = blur(l, across, axes=(1,))  # along the rows: across the figure
    hp = l - blur(l, sigma)
    return np.clip(0.5 + 0.5 * hp / max(1e-6, 3.0 * hp.std()), 0.0, 1.0)


def data(h):
    """R height, G roughness's swing (bright rubbed metal is smoother), B unused."""
    return np.stack([h, 1.0 - h, np.zeros_like(h)], axis=-1)


def hammer_tile(arr):
    # round 15, take 3: the sheet's gold is brushed and worn, with no facets (looked at beside T-E, unmarked; measure_gold_grain.py).
    # Height: the picture's light softened by 3 px (half a map texel), less its own blur over 40 px: the brushing's streaks and the small
    # dents. Roughness: the same, with the picture's broad dull and rubbed patches (softened by 30 px, less its blur over 400 px) laid
    # over it: worn patches change how the gold shines, not its form. Laid with wrap2 (no mirror picture).
    # (round 13, take 2: relief(arr, 110.0, 5.0) for both; round 12, take 1: 40 px and 2 px)
    # round 16, take 4 (short hammer marks, 14 to 18 px each, on a wavy ground with strong worn patches): the height keeps the marks
    # alone (less its blur over 12 px; over 40 px the wavy ground came through as marks of 20 to 45 mm, the facets' share rose from
    # 0.233 to 0.333), and the worn patches are taken broader (softened by 120 px), so that they lie over the facets' band.
    # round 17, take 4 again (no new take): less its blur over 22 px, between round 16's two tries (12 px: facets' share 0.130; 40 px:
    # 0.333). A blur over 22 px lets 0.82 of the 20 to 45 mm band through (12 px: 0.40), so the wavy ground comes back in part:
    # facets' share 0.240, marks 6.6 across and 6.2 up mm (the sheet: 0.233, 8.1, 6.0; measure_gold_grain.py on the maps still).
    # round 18: the sheet is drawn out sideways on the figure by 1.23 (bake_king7.py, HAMMER_ACROSS); the dents' rows then enter the
    # 20 to 45 mm band (facets' share 0.382 at 22 px), so the blur is taken over 15 px: 0.318, marks 7.3 across and 6.3 up mm.
    # round 19: laid 1 to 1 again; the height softened across alone by 3.5 px more and less its blur over 16 px (20 px: facets' share
    # 0.280, marks 7.9 and 6.1 mm, swing 0.0551): facets' share 0.225, marks 7.4 across and 5.7 up mm, swing 0.0618.
    fine = relief(arr, FINE_OVER, FINE_SOFT, FINE_ACROSS)
    broad = relief(arr, 400.0, BROAD_SOFT)
    rub = np.clip(0.5 + 0.6 * (fine - 0.5) + 0.7 * (broad - 0.5), 0.0, 1.0)
    return np.stack([wrap2(fine), 1.0 - wrap2(rub), np.zeros((2 * arr.shape[0], 2 * arr.shape[1]))], axis=-1)


def blade_tile(arr):
    return data(relief(arr, 120.0, 9.0))  # softened by 9 px: the blade is 0.40 m long, a map texel is 17 px of this picture


def dust_tile(arr):
    """How much dust lies: pale and grey against the dark gold. 0..1 between the picture's 10th and 90th percentile."""
    a = arr[::2, ::2]
    l = blur(lum(a), 1.0)
    lo, hi = np.percentile(l, 10), np.percentile(l, 90)
    c = np.clip((l - lo) / max(1e-6, hi - lo), 0.0, 1.0)
    return np.stack([mirror2(c)] * 3, axis=-1), {"p10": float(lo), "p90": float(hi), "mean_cover": float(c.mean())}


def band_profile(arr, top_first, n=512, sigma_share=0.06):
    """The band's relief across its breadth: each row's median light along the band (the studs and stains fall out), less its own
    blur. top_first: t = 0 is the picture's top row (the collar's neck side); else its lowest row (the ring's lower edge)."""
    row = np.median(lum(arr), axis=1)          # bottom-up
    if top_first:
        row = row[::-1]
    row = blur(np.pad(row, 64, mode="edge"), 8.0, axes=(0,))  # the rims, not the brushing
    hp = (row - blur(row, sigma_share * len(row), axes=(0,)))[64:-64]
    p = np.interp(np.linspace(0, len(hp) - 1, n), np.arange(len(hp)), hp)
    p = np.clip(0.5 + 0.5 * p / max(1e-6, np.abs(p).max()), 0.0, 1.0)
    img = np.repeat(np.stack([p, p, p], axis=-1)[None, :, :], 4, axis=0)
    return img, {"rows": int(len(hp)), "rise_and_fall_runs": int((np.abs(np.diff(np.sign(p - 0.5))) > 0).sum())}


def stone_colours(arr):
    """The ring's two stones: the medians of the strip's red pixels and of its black ones (sRGB 0..255)."""
    r, g, b = arr[..., 0], arr[..., 1], arr[..., 2]
    red = (r > 0.35) & (r > 2.2 * g) & (r > 2.2 * b)
    blk = lum(arr) < 0.06
    out = {"red_share": float(red.mean()), "black_share": float(blk.mean())}
    out["red_srgb"] = [int(round(255 * float(np.median(c[red])))) for c in (r, g, b)] if red.sum() > 500 else None
    out["black_srgb"] = [int(round(255 * float(np.median(c[blk])))) for c in (r, g, b)] if blk.sum() > 500 else None
    return out


if __name__ == "__main__":
    from PIL import Image

    def load(k):
        return np.asarray(Image.open(GEN[k]).convert("RGB"), dtype=np.float64)[::-1] / 255.0
    ring = load("ring")
    print("stones", stone_colours(ring))
    print("ring profile", band_profile(ring, False)[1], "collar profile", band_profile(load("collar"), True)[1])
    d, info = dust_tile(load("dust"))
    print("dust", info, d.shape)
    h = hammer_tile(load("gold_hammer"))
    b = blade_tile(load("dagger"))
    print("hammer tile", h.shape, float(h[..., 0].std()), "blade tile", b.shape, float(b[..., 0].std()))
    if len(sys.argv) > 2 and sys.argv[1] == "--maps":
        # each map made from a generated picture, as a new file (grey, 8 bit) beside its recipe: generated/maps/MAPS.md
        import hashlib
        import json
        folder = sys.argv[2]
        os.makedirs(folder, exist_ok=True)
        half = h.shape[0] // 2
        cp, rp = band_profile(load("collar"), True)[0], band_profile(ring, False)[0]
        made = {"king7_gold_hammer_relief_" + os.path.basename(GEN["gold_hammer"]).split("_")[-1]: ("gold_hammer", h[:half, :half, 0]), "king7_dust_cover.png": ("dust", d[:d.shape[0] // 2, :d.shape[1] // 2, 0]),
                "king7_dagger_relief.png": ("dagger", b[..., 0]), "king7_collar_profile.png": ("collar", np.repeat(cp[:1, :, 0], 16, axis=0)),
                "king7_ring_profile.png": ("ring", np.repeat(rp[:1, :, 0], 16, axis=0))}
        rows = {}
        for name, (src, a_) in made.items():
            path = os.path.join(folder, name)
            Image.fromarray(np.round(a_[::-1] * 255).astype(np.uint8)).save(path, optimize=True)
            rows[name] = {"from": os.path.basename(GEN[src]), "size": [int(a_.shape[1]), int(a_.shape[0])], "bytes": os.path.getsize(path),
                          "sha256": hashlib.sha256(open(path, "rb").read()).hexdigest()}
        rows["stones"] = stone_colours(ring)
        json.dump(rows, open(os.path.join(folder, "maps.json"), "w"), indent=1)
        print(json.dumps(rows, indent=1))
    elif len(sys.argv) > 1:
        tiles = [h[:1024, :1024, 0], d[:1024, :1024, 0], b[::2, ::2, 0][:1024, :768]]
        w = sum(t.shape[1] for t in tiles)
        out = np.zeros((1024, w))
        x = 0
        for t in tiles:
            out[:t.shape[0], x:x + t.shape[1]] = t
            x += t.shape[1]
        Image.fromarray((out[::-1] * 255).astype(np.uint8)).save(sys.argv[1])
