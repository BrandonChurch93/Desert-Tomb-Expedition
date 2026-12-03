"""King 7: one tile of the robe's scale pattern, cut from the generated sheet (round 11), in work.

The generated sheet (generated/king7_scale_inlay_gen.png, recipe in generated/RECIPE.md) is never changed. This module reads it
and cuts one period out of its lower rows (the tall U-shaped scales, nearest the sheet's own row pitch): one scale wide, two rows
high, set so that its drops lie where the bake's own tile has them. From it come:
- where gold lies (the double wire and the drops' settings): a soft mask, used as metalness and as relief;
- where the red stone lies, and how its colour runs inside one stone;
- the black field.
The gold's own colour, metalness and roughness are NOT taken from the generated sheet: they stay the hall's one gold.

Pure numpy; arrays are bottom-up (row 0 is the lowest row), sRGB 0..1, as Blender holds a picture.

A look by eye, outside Blender (unmarked):
  python3 pipeline/blender/gallery/kings/king7/sheet_tile.py out/work/king7/r11_tile_look.png
"""
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
GENERATED = os.path.join(HERE, "generated", "king7_scale_inlay_gen.png")


def _runs(profile, level):
    """Centres of the runs where profile > level."""
    on = profile > level
    out = []
    i = 0
    n = len(on)
    while i < n:
        if on[i]:
            j = i
            while j < n and on[j]:
                j += 1
            w = profile[i:j]
            out.append((float((np.arange(i, j) * w).sum() / w.sum()), j - i))
            i = j
        else:
            i += 1
    return out


def masks(rgb):
    """Soft masks (0..1) of gold and of red stone in an sRGB picture."""
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    lum = 0.2126 * r + 0.7152 * g + 0.0722 * b
    warm = np.clip((r - b) / np.maximum(r, 1e-4), 0, 1)           # 0 for grey, toward 1 for gold and red
    gr = g / np.maximum(r, 1e-4)
    red = np.clip((r - 0.16) / 0.10, 0, 1) * np.clip((0.50 - gr) / 0.10, 0, 1)
    bg = b / np.maximum(g, 1e-4)                                   # a lamp's glint on a stone is pink: blue near green
    gold = np.clip((lum - 0.10) / 0.12, 0, 1) * np.clip((gr - 0.42) / 0.10, 0, 1) * np.clip((warm - 0.25) / 0.15, 0, 1) * np.clip((0.75 - bg) / 0.15, 0, 1)
    return gold, red


def stone_discs(red, w, h, drop_at):
    """The two stones of one tile as whole discs (a glint in the picture leaves holes in the red mask): 0..1.

    Each stone is found in the mask itself, near where the pattern puts it: its breadth is the mask's widest reach (a glint sits
    high on the stone and leaves the breadth alone), its centre lies one radius above its lowest row."""
    x = np.arange(w) + 0.5
    y = np.arange(h) + 0.5
    X, Y = np.meshgrid(x, y)
    out = np.zeros((h, w))
    radii = []
    win = int(0.2 * w)
    for ex, ey in ((drop_at[0] * w, drop_at[1] * h), ((drop_at[0] + 0.5) * w, (drop_at[1] + 0.5) * h)):
        sx, sy = int(round(w / 2 - ex)), int(round(h / 2 - ey))       # roll the stone to the tile's middle
        m = np.roll(np.roll(red, sy, axis=0), sx, axis=1)[h // 2 - win: h // 2 + win, w // 2 - win: w // 2 + win] > 0.5
        cols = np.nonzero(m.any(axis=0))[0]
        rows = np.nonzero(m.any(axis=1))[0]
        if len(cols) < 4 or len(rows) < 4:
            continue
        r = 0.5 * (cols[-1] - cols[0] + 1)
        cx = (w // 2 - win + 0.5 * (cols[0] + cols[-1] + 1) - sx) % w
        cy = (h // 2 - win + rows[0] + r - sy) % h
        dx = np.abs(X - cx)
        dx = np.minimum(dx, w - dx)
        dy = np.abs(Y - cy)
        dy = np.minimum(dy, h - dy)
        out = np.maximum(out, np.clip((r - np.hypot(dx, dy)) / 1.5 + 0.5, 0, 1))
        radii.append(r)
    return out, (float(np.mean(radii)) if radii else 0.0)


def find_period(rgb):
    """The lower rows' period, in pixels, and one drop's centre there (bottom-up coordinates)."""
    h, w = rgb.shape[:2]
    _, red = masks(rgb)
    low = red[: int(0.52 * h)]                       # the lower half: the tall scales
    prow = low.sum(axis=1)
    bands = [c for c in _runs(prow, 0.3 * prow.max()) if c[1] > 0.01 * h]
    if len(bands) < 3:
        raise RuntimeError("sheet_tile: fewer than three rows of drops found in the lower half")
    ys = [c[0] for c in bands]
    py = float(np.mean(np.diff(ys)))                 # one row's pitch
    mid = bands[len(bands) // 2]
    y0, y1 = int(mid[0] - mid[1] / 2), int(mid[0] + mid[1] / 2) + 1
    pcol = low[y0:y1].sum(axis=0)
    cols = [c for c in _runs(pcol, 0.3 * pcol.max()) if c[1] > 0.01 * w]
    xs = [c[0] for c in cols]
    px = float(np.mean(np.diff(xs)))                 # one scale's width
    cx = min(xs, key=lambda x: abs(x - 0.5 * w))
    return px, py, cx, float(mid[0]), len(bands), len(cols)


def _sample(a, xs, ys):
    """Bilinear samples of a (rows, cols, ...) at the float columns xs and rows ys (a grid)."""
    x0 = np.clip(np.floor(xs).astype(int), 0, a.shape[1] - 2)
    y0 = np.clip(np.floor(ys).astype(int), 0, a.shape[0] - 2)
    fx = (xs - x0)[None, :, None]
    fy = (ys - y0)[:, None, None]
    a00 = a[y0][:, x0]
    a01 = a[y0][:, x0 + 1]
    a10 = a[y0 + 1][:, x0]
    a11 = a[y0 + 1][:, x0 + 1]
    return (a00 * (1 - fx) + a01 * fx) * (1 - fy) + (a10 * (1 - fx) + a11 * fx) * fy


def _blur(a, n):
    """A small box blur that wraps (the tile repeats)."""
    out = np.zeros_like(a)
    for dy in range(-n, n + 1):
        for dx in range(-n, n + 1):
            out += np.roll(np.roll(a, dy, axis=0), dx, axis=1)
    return out / float((2 * n + 1) ** 2)


def cut_tile(rgb, w, h, drop_at=(0.5, 0.476)):
    """One period of the lower rows as a (h, w, 3) sRGB tile; a drop's centre lies at drop_at (fractions from the left and from below)."""
    px, py, cx, cy, n_rows, n_cols = find_period(rgb)
    x_left = cx - drop_at[0] * px
    y_low = cy - drop_at[1] * 2 * py
    xs = x_left + (np.arange(w) + 0.5) / w * px
    ys = y_low + (np.arange(h) + 0.5) / h * 2 * py
    tile = _sample(rgb.astype(np.float64), xs, ys)
    # the tile must repeat: fade its last few rows and columns into what lies one period on (the same place, by the pattern)
    m = max(2, int(0.04 * min(w, h)))
    for k in range(m):
        f = 0.5 * (1 - k / m)
        a, b = tile[k].copy(), tile[h - 1 - k].copy()
        tile[k], tile[h - 1 - k] = a * (1 - f) + b * f, b * (1 - f) + a * f
        a, b = tile[:, k].copy(), tile[:, w - 1 - k].copy()
        tile[:, k], tile[:, w - 1 - k] = a * (1 - f) + b * f, b * (1 - f) + a * f
    info = {"period_px": [round(px, 2), round(2 * py, 2)], "drop_centre_px_bottom_up": [round(cx, 1), round(cy, 1)],
            "rows_found": n_rows, "drops_in_row": n_cols, "cut_px": [round(x_left, 1), round(y_low, 1), round(px, 1), round(2 * py, 1)]}
    return tile, info


def tile_maps(rgb, w, h, gold_lin, red_lin, black_lin, drop_at=(0.5, 0.476)):
    """The bake's tile from the generated sheet: colour (linear RGB) and data (metal, rough, height), both (h, w, 3)."""
    tile, info = cut_tile(rgb, w, h, drop_at)
    gold, red = masks(tile)
    disc, r_px = stone_discs(red, w, h, drop_at)
    red = np.maximum(red, disc)
    gold = np.clip(_blur(gold, 1) * 1.15, 0, 1) * (1 - disc)
    red = np.clip(red * (1 - gold), 0, 1)
    lum = 0.2126 * tile[..., 0] + 0.7152 * tile[..., 1] + 0.0722 * tile[..., 2]
    red_on = red > 0.5
    red_mid = float(np.median(lum[red_on])) if red_on.any() else 0.1
    # the stone's own run of colour: darker toward its rim, a little lighter inside; a lamp's glint in the picture is cut off
    stone = np.clip(lum / max(red_mid, 1e-3), 0.55, 1.35)[..., None] * np.array(red_lin)[None, None, :]
    black_on = (gold < 0.05) & (red < 0.05)
    black_mid = float(np.median(lum[black_on])) if black_on.any() else 0.02
    field = np.clip(lum / max(black_mid, 1e-3), 0.7, 1.6)[..., None] * np.array(black_lin)[None, None, :]
    col = field * (1 - red[..., None]) + stone * red[..., None]
    col = col * (1 - gold[..., None]) + np.array(gold_lin)[None, None, :] * gold[..., None]
    rough = 0.16 * (1 - red) + 0.22 * red
    rough = rough * (1 - gold) + 0.34 * gold
    # relief: the wire stands proud (rounded by a blur), each stone is a low dome
    dome = np.sqrt(np.clip(_blur(red, max(2, int(0.02 * w))), 0, 1))
    height = np.clip(np.maximum(_blur(gold, 1), 0.75 * dome * (1 - gold)), 0, 1)
    data = np.stack([gold, rough, height], axis=-1)
    info["stone_radius_px"] = round(float(r_px), 2)
    info["share"] = {"gold": round(float(gold.mean()), 4), "red": round(float(red.mean()), 4), "black": round(float(black_on.mean()), 4)}
    return col, data, info


if __name__ == "__main__":
    from PIL import Image
    out = sys.argv[1]
    a = np.asarray(Image.open(GENERATED).convert("RGB"), dtype=np.float64)[::-1] / 255.0
    lin = lambda c: tuple(((np.array(c) / 255.0 + 0.055) / 1.055) ** 2.4)
    col, data, info = tile_maps(a, 371, 664, (0.93, 0.595, 0.177), lin((166, 40, 26)), lin((24, 17, 14)))
    print("SHEET_TILE", info)
    enc = np.where(col <= 0.0031308, col * 12.92, 1.055 * np.clip(col, 0, 1) ** (1 / 2.4) - 0.055)
    Image.fromarray((np.clip(np.tile(enc, (2, 4, 1))[::-1], 0, 1) * 255 + 0.5).astype(np.uint8)).save(out)
    Image.fromarray((np.clip(np.tile(data, (2, 4, 1))[::-1], 0, 1) * 255 + 0.5).astype(np.uint8)).save(out.replace(".png", "_data.png"))
