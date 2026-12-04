"""Paints the entry ramp's maps (albedo and normal) by code: python3 pipeline/blender/ramp/paint_maps.py
No picture is read; every map comes from numbers here and a fixed seed. Output: public/assets/ramp/maps/*.jpg
Sizes in metres: wall 8.4 x 4.2, floor 4.5 x 4.5, ceiling 4.5 x 4.5, sand 2 x 2, stone 1.5 x 1.5."""
import math, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'public', 'assets', 'ramp', 'maps')
SEED = 303


def fbm(h, w, beta, seed):
    """Periodic noise, 0..1, by a filtered spectrum."""
    r = np.random.default_rng(seed)
    f = np.fft.fft2(r.standard_normal((h, w)))
    fy = np.fft.fftfreq(h)[:, None] * h; fx = np.fft.fftfreq(w)[None, :] * w
    k = np.sqrt(fx * fx + fy * fy); k[0, 0] = 1.0
    n = np.real(np.fft.ifft2(f / k ** beta))
    n = (n - n.min()) / (n.max() - n.min())
    return n


def normal_from_height(hgt, strength, wrap_x=True, wrap_y=True):
    gx = (np.roll(hgt, -1, 1) - np.roll(hgt, 1, 1)) * strength
    gy = (np.roll(hgt, -1, 0) - np.roll(hgt, 1, 0)) * strength
    n = np.stack([-gx, gy, np.ones_like(hgt)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    return Image.fromarray(((n * 0.5 + 0.5) * 255).astype(np.uint8))


def save(img, name, q=88):
    os.makedirs(OUT, exist_ok=True)
    p = os.path.join(OUT, name); img.convert('RGB').save(p, quality=q, subsampling=0 if 'normal' in name else 1)
    print(name, img.size, os.path.getsize(p))


def star(d, cx, cy, r, fill, rot=-90.0):
    pts = []
    for i in range(10):
        a = math.radians(rot + i * 36.0); rr = r if i % 2 == 0 else r * 0.42
        pts.append((cx + rr * math.cos(a), cy + rr * math.sin(a)))
    d.polygon(pts, fill=fill)


def wall():
    W, H, S = 2048, 1024, 2                       # painted at twice the size, then brought down
    ppm = W * S / 8.4
    def Y(hm): return (4.2 - hm) * ppm            # metres above the floor -> row
    r = np.random.default_rng(SEED)
    im = Image.new('RGB', (W * S, H * S), (190, 134, 58)); d = ImageDraw.Draw(im)
    hgt = Image.new('L', (W * S, H * S), 128); hd = ImageDraw.Draw(hgt)
    LAPIS = (30, 48, 112); GOLD = (212, 166, 66); RED = (146, 46, 32)
    d.rectangle([0, Y(4.2), W * S, Y(3.94)], fill=(214, 176, 104))
    d.rectangle([0, Y(3.94), W * S, Y(3.90)], fill=GOLD)
    d.rectangle([0, Y(3.90), W * S, Y(3.62)], fill=LAPIS)
    d.rectangle([0, Y(3.62), W * S, Y(3.56)], fill=GOLD)
    d.rectangle([0, Y(1.40), W * S, Y(1.36)], fill=GOLD)
    d.rectangle([0, Y(1.36), W * S, Y(1.27)], fill=RED)
    d.rectangle([0, Y(1.27), W * S, Y(1.20)], fill=GOLD)
    d.rectangle([0, Y(1.20), W * S, Y(0.0)], fill=LAPIS)
    # stars of the upper band and of the dado
    n = 30
    for i in range(n):
        star(d, (i + 0.5) * W * S / n, Y(3.76), 0.055 * ppm, GOLD)
    cols = 30
    for row, hm in enumerate((1.03, 0.76, 0.49, 0.22)):
        for i in range(cols):
            x = (i + (0.5 if row % 2 else 0.0) + r.uniform(-0.12, 0.12)) * W * S / cols
            star(d, x % (W * S), Y(hm + r.uniform(-0.03, 0.03)), r.uniform(0.045, 0.062) * ppm, GOLD, rot=-90 + r.uniform(-8, 8))
    # the procession: twelve figures, 0.7 m apart, feet on the gold line
    robes = [(150, 50, 38), (62, 92, 152), (150, 50, 38), (226, 216, 196), (150, 50, 38), (62, 92, 152)]
    SKIN = (150, 92, 60); HAIR = (26, 24, 30)
    for i in range(12):
        cx = (i + 0.5) * 0.7 * ppm; base = 1.42; tall = 1.26 + 0.04 * math.sin(i * 1.7)
        robe = robes[i % len(robes)]; u = tall * ppm / 1.5
        def P(dx, hm): return (cx + dx * u, Y(base + hm * tall / 1.5))
        for dx in (-0.045, 0.075):                                         # feet
            d.polygon([P(dx - 0.03, 0.07), P(dx + 0.10, 0.0), P(dx - 0.05, 0.0)], fill=SKIN)
            d.rectangle([P(dx - 0.035, 0.16)[0], P(dx, 0.16)[1], P(dx + 0.025, 0.05)[0], P(dx, 0.05)[1]], fill=SKIN)
        d.polygon([P(-0.10, 0.92), P(0.10, 0.92), P(0.15, 0.13), P(-0.14, 0.13)], fill=robe)      # skirt
        d.polygon([P(-0.14, 1.22), P(0.14, 1.22), P(0.10, 0.90), P(-0.10, 0.90)], fill=robe)      # body
        d.rectangle([P(-0.14, 0.17)[0], P(0, 0.17)[1], P(0.15, 0.13)[0], P(0, 0.13)[1]], fill=GOLD)
        d.rectangle([P(-0.105, 0.93)[0], P(0, 0.93)[1], P(0.105, 0.89)[0], P(0, 0.89)[1]], fill=GOLD)
        d.line([P(-0.14, 1.20), P(-0.19, 0.95), P(-0.17, 0.70)], fill=SKIN, width=int(0.045 * u))     # arms
        d.line([P(0.14, 1.20), P(0.19, 0.95), P(0.16, 0.70)], fill=SKIN, width=int(0.045 * u))
        d.rectangle([P(-0.035, 1.30)[0], P(0, 1.30)[1], P(0.035, 1.20)[0], P(0, 1.20)[1]], fill=SKIN)
        d.pieslice([P(-0.15, 1.30)[0], P(0, 1.30)[1], P(0.15, 1.14)[0], P(0, 1.14)[1]], 0, 180, fill=GOLD)   # collar
        d.ellipse([P(-0.085, 1.47)[0], P(0, 1.47)[1], P(0.085, 1.27)[0], P(0, 1.27)[1]], fill=SKIN)       # head
        d.pieslice([P(-0.10, 1.50)[0], P(0, 1.50)[1], P(0.10, 1.28)[0], P(0, 1.28)[1]], 180, 360, fill=HAIR)
        d.rectangle([P(-0.10, 1.39)[0], P(0, 1.39)[1], P(-0.06, 1.22)[0], P(0, 1.22)[1]], fill=HAIR)
        d.rectangle([P(-0.10, 1.47)[0], P(0, 1.47)[1], P(0.10, 1.44)[0], P(0, 1.44)[1]], fill=GOLD)
        star(d, P(0.02, 1.56)[0], P(0, 1.56)[1], 0.055 * u, GOLD)
        hd.polygon([P(-0.14, 1.22), P(0.14, 1.22), P(0.15, 0.13), P(-0.14, 0.13)], fill=168)
        hd.ellipse([P(-0.09, 1.48)[0], P(0, 1.48)[1], P(0.09, 1.27)[0], P(0, 1.27)[1]], fill=168)
    # above the heads: sun discs and scorpions in turn
    for i in range(6):
        cx = (i + 0.5) * 1.4 * ppm; cy = Y(3.13)
        if i % 2 == 0:
            R = 0.15 * ppm
            for k in range(28):
                a = k * 2 * math.pi / 28; L = R * (2.05 if k % 2 == 0 else 1.6)
                d.polygon([(cx + R * 0.9 * math.cos(a - 0.07), cy + R * 0.9 * math.sin(a - 0.07)),
                           (cx + L * math.cos(a), cy + L * math.sin(a)),
                           (cx + R * 0.9 * math.cos(a + 0.07), cy + R * 0.9 * math.sin(a + 0.07))], fill=(196, 140, 44))
            d.ellipse([cx - R, cy - R * 1.12, cx + R, cy + R * 1.12], fill=(226, 186, 84))
            d.ellipse([cx - R * 0.72, cy - R * 0.82, cx + R * 0.72, cy + R * 0.82], fill=(238, 204, 110))
            hd.ellipse([cx - R, cy - R * 1.12, cx + R, cy + R * 1.12], fill=190)
        else:
            C = (40, 52, 104); u = 0.2 * ppm
            d.ellipse([cx - 0.35 * u, cy - 0.1 * u, cx + 0.35 * u, cy + 0.75 * u], fill=C)                # body
            tail = [(cx, cy - 0.05 * u), (cx + 0.25 * u, cy - 0.5 * u), (cx + 0.2 * u, cy - 1.0 * u), (cx - 0.15 * u, cy - 1.15 * u), (cx - 0.3 * u, cy - 0.9 * u)]
            d.line(tail, fill=C, width=int(0.16 * u), joint='curve')
            for sx in (-1, 1):
                d.line([(cx + sx * 0.25 * u, cy + 0.6 * u), (cx + sx * 0.6 * u, cy + 0.95 * u), (cx + sx * 0.45 * u, cy + 1.25 * u)], fill=C, width=int(0.12 * u))
                d.ellipse([cx + sx * 0.45 * u - 0.13 * u, cy + 1.15 * u, cx + sx * 0.45 * u + 0.13 * u, cy + 1.45 * u], fill=C)
                for k in range(3):
                    d.line([(cx + sx * 0.3 * u, cy + (0.1 + 0.2 * k) * u), (cx + sx * 0.75 * u, cy + (0.0 + 0.25 * k) * u)], fill=C, width=int(0.05 * u))
    im = im.resize((W, H), Image.LANCZOS); hgt = hgt.resize((W, H), Image.LANCZOS)
    a = np.asarray(im).astype(np.float32) / 255.0
    rows = (4.2 - (np.arange(H) + 0.5) / H * 4.2)[:, None]
    big = fbm(H, W, 1.8, SEED + 1); mid = fbm(H, W, 1.2, SEED + 2); fine = fbm(H, W, 0.4, SEED + 3)
    # plaster lost in patches: more of it low on the field and along the dado's top
    lose = big * 0.6 + mid * 0.4
    want = 0.76 - 0.06 * np.exp(-((rows - 1.3) / 0.4) ** 2) - 0.04 * np.exp(-((rows - 0.2) / 0.3) ** 2) + 0.04 * (rows > 2.2)
    lost = np.clip((lose - want) / 0.02, 0, 1)[..., None]
    plaster = np.array([0.86, 0.80, 0.68], np.float32) * (0.9 + 0.2 * fine[..., None])
    a = a * (1 - lost) + plaster * lost
    # hairline cracks
    cr = Image.new('L', (W, H), 0); cd = ImageDraw.Draw(cr); r2 = np.random.default_rng(SEED + 9)
    for _ in range(9):
        x = r2.uniform(0, W); y = r2.uniform(0, H * 0.5); pts = [(x, y)]
        for _ in range(14):
            x += r2.uniform(-22, 22); y += r2.uniform(18, 60); pts.append((x, y))
        cd.line(pts, fill=255, width=2)
    crack = np.asarray(cr.filter(ImageFilter.GaussianBlur(0.7))).astype(np.float32)[..., None] / 255.0
    a *= 1 - 0.6 * crack
    grime = 0.76 + 0.28 * (0.6 * big + 0.4 * fine)
    a *= grime[..., None]
    dust = np.clip((0.45 - rows) / 0.45, 0, 1)[..., None] * (0.35 + 0.4 * mid[..., None])
    a = a * (1 - dust) + np.array([0.74, 0.62, 0.44], np.float32) * dust
    save(Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)), 'wall_albedo.jpg')
    h = np.asarray(hgt).astype(np.float32) / 255.0 - 0.35 * lost[..., 0] - 0.5 * crack[..., 0] + 0.10 * fine
    save(normal_from_height(h, 5.0), 'wall_normal.jpg', 85)


def slabs(size, metres, rows_m, wmin, wmax, seed, base, joint, wrap_rows=True):
    """Flagstones in rows across x; rows repeat along v."""
    S = 2; N = size * S; ppm = N / metres; r = np.random.default_rng(seed)
    ident = Image.new('L', (N, N), 0); d = ImageDraw.Draw(ident)
    jm = Image.new('L', (N, N), 0); jd = ImageDraw.Draw(jm)
    y = 0.0; tones = [0]; k = 1
    for depth in rows_m:
        x = -r.uniform(0, wmin)
        while x < metres:
            w = r.uniform(wmin, wmax)
            box = [x * ppm, y * ppm, (x + w) * ppm, (y + depth) * ppm]
            d.rectangle(box, fill=k); jd.rectangle(box, outline=255, width=max(2, int(0.016 * ppm)))
            tones.append(r.uniform(-1, 1)); k += 1; x += w
        y += depth
    idx = np.asarray(ident.resize((size, size), Image.NEAREST))
    j = np.asarray(jm.filter(ImageFilter.GaussianBlur(1.5 * S)).resize((size, size), Image.LANCZOS)).astype(np.float32) / 255.0
    j = np.clip(j * 2.2, 0, 1)
    tone = np.array(tones, np.float32)[idx]
    big = fbm(size, size, 1.7, seed + 1); fine = fbm(size, size, 0.5, seed + 2)
    a = np.array(base, np.float32) / 255.0 * (1.0 + 0.07 * tone[..., None]) * (0.84 + 0.22 * big[..., None] + 0.10 * fine[..., None])
    a = a * (1 - j[..., None]) + np.array(joint, np.float32) / 255.0 * j[..., None] * (0.7 + 0.6 * fine[..., None])
    h = 0.5 + 0.05 * tone - 0.6 * j + 0.10 * fine + 0.06 * big
    return a, h


def floor():
    a, h = slabs(1024, 4.5, [0.72, 0.58, 0.86, 0.64, 0.92, 0.78], 0.85, 1.7, SEED + 20, (178, 152, 114), (96, 80, 58))
    sand = fbm(1024, 1024, 1.9, SEED + 25)
    s = np.clip((sand - 0.56) / 0.12, 0, 1)[..., None] * 0.55          # sand blown thin over the slabs
    a = a * (1 - s) + np.array([0.80, 0.67, 0.46], np.float32) * s
    save(Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)), 'floor_albedo.jpg')
    save(normal_from_height(h * (1 - 0.6 * s[..., 0]), 6.0), 'floor_normal.jpg', 85)


def ceiling():
    a, h = slabs(1024, 4.5, [1.5, 1.5, 1.5], 1.9, 2.6, SEED + 40, (126, 106, 82), (52, 44, 36))
    soot = fbm(1024, 1024, 2.0, SEED + 41)[..., None]
    a *= 0.72 + 0.4 * soot
    # what is left of a painted sky: a thin wash of blue and a few faded stars
    im = Image.new('RGB', (1024, 1024), (0, 0, 0)); m = Image.new('L', (1024, 1024), 0)
    d = ImageDraw.Draw(im); md = ImageDraw.Draw(m); r = np.random.default_rng(SEED + 42)
    for _ in range(46):
        x, y = r.uniform(20, 1004), r.uniform(20, 1004); star(d, x, y, 11, (200, 160, 70)); star(md, x, y, 11, 255)
    wash = np.clip((fbm(1024, 1024, 1.6, SEED + 43) - 0.5) / 0.2, 0, 1)[..., None]
    a = a * (1 - 0.30 * wash) + np.array([0.13, 0.18, 0.36], np.float32) * 0.30 * wash
    sm = np.asarray(m).astype(np.float32)[..., None] / 255.0 * 0.5 * wash
    a = a * (1 - sm) + np.asarray(im).astype(np.float32) / 255.0 * sm
    save(Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)), 'ceiling_albedo.jpg')
    save(normal_from_height(h, 5.0), 'ceiling_normal.jpg', 85)


def sand():
    n = 512; big = fbm(n, n, 1.8, SEED + 60); fine = fbm(n, n, 0.2, SEED + 61)
    yy = (np.arange(n) / n)[:, None]
    ripple = 0.5 + 0.5 * np.sin(2 * np.pi * (yy * 14 + 1.6 * big))
    a = np.array([206, 170, 116], np.float32) / 255.0 * (0.86 + 0.12 * big + 0.07 * ripple + 0.08 * fine)[..., None]
    save(Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)), 'sand_albedo.jpg')
    save(normal_from_height(0.5 * ripple + 0.3 * big + 0.12 * fine, 3.0), 'sand_normal.jpg', 85)


def stone():
    n = 512; big = fbm(n, n, 1.7, SEED + 70); fine = fbm(n, n, 0.5, SEED + 71)
    a = np.array([172, 146, 108], np.float32) / 255.0 * (0.82 + 0.24 * big + 0.12 * fine)[..., None]
    save(Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)), 'stone_albedo.jpg')


if __name__ == '__main__':
    which = sys.argv[1:] or ['wall', 'floor', 'ceiling', 'sand', 'stone']
    for w in which: globals()[w]()
