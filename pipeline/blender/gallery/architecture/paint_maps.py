"""Paints the maps of the hall's parts (albedo, normal, orm) straight into each part's own UV layout.

  python3 pipeline/blender/gallery/architecture/paint_maps.py        (system python3: numpy, Pillow, opencv)

The UV layouts are the ones build_hall.py writes (both read dims.py), so a map is made on the
part's own mesh without a ray-cast bake. Stone, plaster, sand and iron start from the CC0 sets
under pipeline/blender/look/sources/. Gold, the pillar's bands and chevrons, the star ceiling, the
wall's bands and frieze are drawn by this script to the measures in dims.py. The wall's painted
figure is cut from the sheet generated for the first bay
(pipeline/blender/look/generated/wall_left_bay1_painting_gen.png, recipe in that folder's RECIPE.md),
with its sand-coloured flake patches painted back to the blue ground.
ORM: R ambient occlusion, G roughness, B metal. Normal: OpenGL, green up in the picture.
Everything drawn from a fixed seed (config/showcase.json, seed 1922).
"""
import os, sys, math, json
sys.dont_write_bytecode = True
import numpy as np
import cv2
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import dims as D

SRC = os.path.join(D.REPO, 'pipeline', 'blender', 'look', 'sources')
OUT = os.path.join(D.REPO, 'public', 'assets', 'gallery', 'architecture', 'maps')
SEED = 1922
GOLD = np.array([255, 196, 96], np.float32) / 255
RED = np.array([158, 36, 28], np.float32) / 255
BLUE = np.array([26, 40, 132], np.float32) / 255
GREEN = np.array([24, 112, 84], np.float32) / 255
DEEP = np.array([18, 26, 86], np.float32) / 255
CREAM = np.array([222, 200, 150], np.float32) / 255


def src(name, kind, size=None):
    im = Image.open(os.path.join(SRC, name, f'{name}_{kind}_1k.png')).convert('RGB' if kind in ('diff', 'nor_gl') else 'L')
    a = np.asarray(im).astype(np.float32) / 255
    return a


def tile(a, h, w, scale=1.0, off=(0, 0)):
    """Tile a seamless source over h x w pixels, scale = source pixels per output pixel."""
    ys = ((np.arange(h) * scale + off[0]) % a.shape[0]).astype(np.int32)
    xs = ((np.arange(w) * scale + off[1]) % a.shape[1]).astype(np.int32)
    return a[ys][:, xs]


def fbm(h, w, beta=1.8, seed=0):
    """Periodic noise in 0..1 with a 1/f^beta spectrum."""
    rng = np.random.default_rng(SEED + seed)
    f = np.fft.rfft2(rng.standard_normal((h, w)))
    fy = np.fft.fftfreq(h)[:, None]; fx = np.fft.rfftfreq(w)[None, :]
    k = np.sqrt(fy * fy + fx * fx); k[0, 0] = 1
    a = np.fft.irfft2(f / k ** beta, s=(h, w))
    a = (a - a.min()) / (a.max() - a.min())
    return a.astype(np.float32)


def normal_from_height(hm, strength_px, wrap=(True, True)):
    """hm in arbitrary units; strength_px scales the slope. Rows run top to bottom, green points up."""
    p = np.pad(hm, 1, mode='wrap') if all(wrap) else np.pad(hm, 1, mode='edge')
    dx = (p[1:-1, 2:] - p[1:-1, :-2]) * 0.5 * strength_px
    dy = (p[:-2, 1:-1] - p[2:, 1:-1]) * 0.5 * strength_px      # toward the top of the picture
    n = np.dstack([-dx, -dy, np.ones_like(hm)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    return n * 0.5 + 0.5


def flat_small(a):
    """A map of one value everywhere is kept as 4 x 4: it costs the world no memory worth naming."""
    if int(a.max(axis=(0, 1)).astype(np.int32).max() - 0) >= 0 and np.all(a.reshape(-1, a.shape[2]).max(0) - a.reshape(-1, a.shape[2]).min(0) <= 1):
        return np.ascontiguousarray(a[:4, :4])
    return a


def save(name, albedo, normal, ao, rough, metal):
    os.makedirs(OUT, exist_ok=True)
    def u8(a):
        return (np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)
    Image.fromarray(u8(albedo)).save(os.path.join(OUT, f'{name}_albedo.png'), optimize=True)
    Image.fromarray(flat_small(u8(normal))).save(os.path.join(OUT, f'{name}_normal.png'), optimize=True)
    Image.fromarray(flat_small(u8(np.dstack([ao, rough, metal])))).save(os.path.join(OUT, f'{name}_orm.png'), optimize=True)
    print('painted', name, albedo.shape[1], 'x', albedo.shape[0], 'metal share', round(float((metal > 0.5).mean()), 3))


def down(a, f):
    h, w = a.shape[:2]
    return cv2.resize(a, (w // f, h // f), interpolation=cv2.INTER_AREA)


def mix(a, b, m):
    m = m[..., None] if a.ndim == 3 and m.ndim == 2 else m
    return a * (1 - m) + b * m


def gold_layer(h, w, seed):
    """Mirror gold, old and worked (kit/04-LOOK.md, 2): a deep colour and a low roughness, and in the surface the
    marks of the hand and of the years: hammer marks, a few dents, hairline cracks; dust lies in those creases only.
    No grain: between the marks the gold stays a mirror. Returns albedo, roughness, height; gold_layer.crease is the
    dust in the creases (0..1), for the metal map."""
    n1 = fbm(h, w, 2.6, seed); n2 = fbm(h, w, 1.6, seed + 1); fine = fbm(h, w, 1.2, seed + 3)
    rng = np.random.default_rng(SEED + seed)
    alb = GOLD[None, None, :] * (0.86 + 0.16 * n1[..., None])
    rough = 0.11 + 0.09 * n1 + 0.04 * (n2 > 0.72)                  # a mirror: measured mean on the bare gold was 0.33, too dull
    # old leaf: a few large, soft, darker and duller clouds
    tar = np.clip((fbm(h, w, 2.5, seed + 2) - 0.56) * 4.0, 0, 1)
    alb = alb * (1 - 0.22 * tar[..., None]) * np.array([1.0, 0.96, 0.90], np.float32)[None, None, :] ** tar[..., None]
    rough = rough + 0.12 * tar
    # hammer marks: shallow round dimples, one beside the other, each a few centimetres across
    im = Image.new('L', (w, h), 0); dr = ImageDraw.Draw(im)
    for _ in range(int(w * h / (20 * 20))):
        x, y = rng.uniform(0, w), rng.uniform(0, h); r = rng.uniform(3.5, 8.0); e = rng.uniform(0.8, 1.25)
        dr.ellipse([x - r * e, y - r / e, x + r * e, y + r / e], fill=int(rng.uniform(70, 210)))
    ham = cv2.GaussianBlur(np.asarray(im).astype(np.float32) / 255, (0, 0), 2.6)
    # dents: a few, a hand to two hands across
    im = Image.new('L', (w, h), 0); dr = ImageDraw.Draw(im)
    for _ in range(9):
        x, y = rng.uniform(0, w), rng.uniform(0, h); r = rng.uniform(26, 60); e = rng.uniform(0.7, 1.4)
        dr.ellipse([x - r * e, y - r / e, x + r * e, y + r / e], fill=int(rng.uniform(120, 255)))
    dent = cv2.GaussianBlur(np.asarray(im).astype(np.float32) / 255, (0, 0), 14.0)
    # hairline cracks: thin wandering lines, mostly up and down the drum
    im = Image.new('L', (w, h), 0); dr = ImageDraw.Draw(im)
    for _ in range(46):
        x, y = rng.uniform(0, w), rng.uniform(0, h); ang = rng.normal(np.pi / 2, 0.5)
        for _k in range(int(rng.integers(8, 26))):
            ang += rng.normal(0, 0.35); nx, ny = x + np.cos(ang) * rng.uniform(12, 30), y + np.sin(ang) * rng.uniform(12, 30)
            dr.line([(x, y), (nx, ny)], fill=int(rng.uniform(150, 255)), width=int(rng.integers(1, 3))); x, y = nx, ny
    hair = cv2.GaussianBlur(np.asarray(im).astype(np.float32) / 255, (0, 0), 0.9)
    # follow-up 3: the marks finer and shallower, so that they break the highlight up and never read as a pattern
    # follow-up 6, by measure_dents.py at the first two lit shafts: fine marks stood at 0.174 where LOOK reads 0.110, dents at 0.289
    # where LOOK reads 0.175 (ratios 0.63 and 0.60): both heights are brought down by those ratios (0.32 -> 0.20, 0.55 -> 0.33)
    height = n1 * 0.6 - ham * 0.20 - dent * 0.33 - hair * 2.0
    crease = np.clip(hair * 1.3 + np.clip(dent - 0.30, 0, 1) * 0.9 + np.clip(ham - 0.55, 0, 1) * 0.5, 0, 1) * (0.45 + 0.55 * fine)
    dust = np.array([0.55, 0.47, 0.34], np.float32)[None, None, :]
    alb = mix(alb, dust, crease * 0.6)
    rough = np.clip(rough + 0.07 * ham + 0.6 * crease, 0, 1)
    gold_layer.crease = crease
    return alb, rough, height


# ----------------------------------------------------------------------------------- pillar
def paint_pillar():
    W, Hh, SS = 1024, 2048, 2
    w, h = W * SS, Hh * SS
    prof = D.pillar_profile()[1:]; s = D.profile_lengths(prof); tot = s[-1]
    def v_of(hm):                      # arclength fraction of a height on the outside of the drum
        for i in range(len(prof) - 1):
            (r0, h0, _), (r1, h1, _) = prof[i], prof[i + 1]
            if h1 > h0 and h0 - 1e-9 <= hm <= h1 + 1e-9 and i >= 3:
                return (s[i] + (s[i + 1] - s[i]) * (hm - h0) / (h1 - h0)) / tot
        return 1.0
    V = (np.arange(h)[::-1] + 0.5) / h            # row 0 is the top of the map
    U = (np.arange(w) + 0.5) / w
    # height in metres along the drum for each row (piecewise from the profile)
    hs = np.array([p[1] for p in prof]); ss = np.array(s) / tot
    Hrow = np.interp(V, ss, hs)                    # exact where the profile climbs
    Hm = np.repeat(Hrow[:, None], w, 1); Um = np.repeat(U[None, :], h, 0)
    galb, grough, gheight = gold_layer(h, w, 10)
    alb = galb.copy(); rough = grough.copy(); metal = np.ones((h, w), np.float32); height = gheight * 0.6
    paint = np.zeros((h, w), np.float32)           # 1 where pigment lies over the gold
    col = np.zeros((h, w, 3), np.float32)
    def band(y0, y1, c):
        m = (Hm >= y0) & (Hm < y1); col[m] = c; paint[m] = 1
    # follow-up 9, by measure_bands.py (LOOK / the take before): base L 15.6 / 19.8, S 0.72 / 0.79, gold among the colours 0.28 / 0.24;
    # top L 17.0 / 18.4, S 0.59 / 0.79, gold 0.36 / 0.09, red 0.18 / 0.47. The colours stand apart with gold between them (wider
    # gaps and lines), the pigment is duller, deeper and flaked to the gold in more places, and the bell has less red.
    line = 0.032
    # ---- base band: a few large nested chevrons, points down ----
    # the band is painted to 1.60 m (the layout's plinth hides 0.70 m of it): over the plinth it then stands
    # to the gold shaft about as 1 to 2.2, which is what LOOK shows at the near pillars
    HB = 1.60
    y0, y1 = D.H_FOOT + 0.03, HB - 0.11
    amp = 0.62; pitch = 0.215; gap = 0.095      # follow-up 10: 0.095 (0.082: gold among the colours 0.23, LOOK 0.26, by the mended measure_bands.py)
    tri = np.abs(2 * ((Um * D.CHEVRONS_ROUND) % 1.0) - 1)         # 0 at the point, 1 between points
    wv = (Hm - y0) - tri * amp + amp
    k = np.floor(wv / pitch).astype(np.int32); fr = wv / pitch - k
    seq = [RED, GREEN, BLUE, RED, BLUE, GREEN, RED, BLUE, RED, GREEN, BLUE, RED]
    inb = (Hm >= y0) & (Hm < y1)
    for i, c in enumerate(seq):
        m = inb & (k == i) & (fr > gap / pitch / 2) & (fr < 1 - gap / pitch / 2)
        col[m] = c; paint[m] = 1
    band(y1 + line, HB - line, RED)                                 # the red ring over the chevrons
    # ---- top band: ring, upright bars, three rings ----
    t0 = D.H_SHAFT
    band(t0 + 0.005, t0 + 0.09, BLUE)
    b0, b1 = t0 + 0.09 + line * 1.5, D.H_TOPB - 0.25 - line
    nb = 30; fb = (Um * nb) % 1.0; kb = np.floor(Um * nb).astype(np.int32) % 3
    for i, c in enumerate((BLUE, GREEN, RED)):
        m = (Hm >= b0 + 0.02) & (Hm < b1 - 0.02) & (kb == i) & (fb > 0.29) & (fb < 0.71)      # follow-up 11: more gold between the bars (0.25 to 0.75)
        col[m] = c; paint[m] = 1
    r0 = D.H_TOPB - 0.245
    band(r0 + 0.004, r0 + 0.075, GREEN); band(r0 + 0.075 + line, r0 + 0.155, RED); band(r0 + 0.155 + line, D.H_TOPB - 0.004, GREEN)
    # ---- bell: nested zigzags, points down, painted along the surface up to the gold lip (LOOK and S08:
    #      the flare is painted to its rim, only a thin lip is bare gold). Measured in metres along the
    #      profile, not in height, so the zigzags keep their size where the bell turns outward ----
    vb0, vb1 = v_of(D.H_TOPB + 0.01), v_of(D.H_LIP - 0.075)
    Sm = np.repeat(((V - vb0) * tot)[:, None], w, 1)                # metres along the bell's surface
    ls = (vb1 - vb0) * tot
    tri2 = np.abs(2 * ((Um * D.PETALS_ROUND + 0.5) % 1.0) - 1)      # 0 at a point, 1 between points
    # follow-up 10, by the mended measure_bands.py (top band and bell, LOOK / the take before): L 26.7 / 13.2, S 0.68 / 0.85,
    # gold among the colours 0.54 / 0.24. Fewer, larger zigzags with as much gold between them as paint, the pigment duller.
    amp2 = ls * 0.42; pitch2 = ls / 3.6; gap2 = pitch2 * 0.54      # follow-up 11: 0.54 (0.47): gold among the colours stood at 0.22, LOOK 0.54
    wv2 = Sm - tri2 * amp2 + amp2
    k2 = np.floor(wv2 / pitch2).astype(np.int32); f2 = wv2 / pitch2 - k2
    inb = (Sm >= 0) & (Sm < ls)
    for i, c in enumerate((BLUE, GREEN, RED, GREEN, BLUE, GREEN, RED, GREEN, BLUE, GREEN, RED, GREEN)):
        m = inb & (k2 == i) & (f2 > gap2 / pitch2 / 2) & (f2 < 1 - gap2 / pitch2 / 2)
        col[m] = c; paint[m] = 1
    # ---- wear: pigment thinned and flaked in places, never the gold ----
    wear = fbm(h, w, 1.5, 21); flakes = (fbm(h, w, 1.1, 22) > 0.60) & (wear > 0.42)
    paint_eff = paint * (1 - 0.95 * flakes)
    shade = 0.80 + 0.30 * fbm(h, w, 2.0, 23)
    pc = col * shade[..., None]
    # follow-up 4: the paint read new. Old pigment: duller, thinned to a dusty film in blotches, and sooty and dark
    # toward the top, where the smoke of the torches has gone up the pillars for an age (kit/04-LOOK.md, 2)
    Hrow = np.interp(V, ss, hs)[:, None]
    soot = np.clip((Hrow - 2.6) / 2.4, 0, 1) * (0.60 + 0.40 * fbm(h, w, 1.8, 25))
    pc = (pc * 0.87 + pc.mean(-1, keepdims=True) * 0.13) * 0.80      # follow-up 9: deep, not chalky (a duller trial read pastel beside LOOK)
    pc = mix(pc, np.array([0.46, 0.40, 0.30], np.float32)[None, None, :], np.clip((wear - 0.40) * 1.0, 0, 0.22))
    pc = pc * (1 - 0.18 * soot[..., None])        # follow-up 5: 0.38 held the bell at 0.07 of the flame's height where LOOK reads 0.27
    # follow-up 6: the bell stood at 0.08 of the flame's height in the still where LOOK reads 0.27, though its sheet holds 0.50:
    # the bell's pigment was too deep. It is paler, chalky old paint there now (1.55 times, capped).
    pc = np.where(inb[..., None], np.clip((pc * 0.82 + pc.mean(-1, keepdims=True) * 0.18) * 1.0, 0, 0.86), pc)      # follow-up 9: the bell's pigment deep again (2.1 times made it bright and flat); its light comes from the gold between the colours         # follow-up 7: 0.10 against 0.27 still: 2.1 times
    # follow-up 11, by measure_bands.py: over the top band and bell 0.54 of the pixels read as colour (saturation over 0.25, lightness
    # over 8) where LOOK has 0.88, and L stood at 16.4 against 26.7: the pigment there was too deep to show its colour by
    # torchlight. From the shaft's top upward it was made 1.5 times as light, with less of its colour taken out.
    topz = (Hm >= D.H_SHAFT)[..., None]
    # The same round, after the take's close of King 3: at 1.5 times the top band read pastel beside the flame, and by rows of the
    # layout 0.49 of the band's pixels stood dark (L to 8) and none unsaturated: light is missing there, not colour. 1.2 times.
    pc = np.where(topz, np.clip(pc * 1.2 + (pc - pc.mean(-1, keepdims=True)) * 0.25, 0, 0.90), pc)
    alb = mix(alb, pc, paint_eff)
    rough = mix(rough, 0.52 + 0.2 * wear, paint_eff)
    metal = (1 - paint_eff) * (1 - 0.6 * gold_layer.crease)
    # follow-up 11: over the top band and bell the still held gold on 0.20 of the pixels where LOOK holds it on 0.54, and L 17.1
    # against 26.7 (measure_bands.py): the bare gold there, a mirror of the dark hall, read deep red-brown. From the shaft's top
    # upward the gilding is old and matt: 0.55 of the metal, so that it takes the torches' baked light as the paint beside it does.
    metal = np.where(Hm >= D.H_SHAFT, metal * float(os.environ.get('ARCH_BELL_METAL', 0.55)), metal)
    alb = np.where((paint_eff < 0.5)[..., None], alb * (1 - 0.22 * soot[..., None]), alb)        # a film of soot on the gold above the flame's height
    rough = rough + 0.16 * soot * (1 - paint_eff)
    height = height + paint_eff * 0.35
    # follow-up 5: the shaft's wear as LOOK shows it: clouds of dark patina on the bare gold, and a few small dark dings
    bare = (paint_eff < 0.5).astype(np.float32)
    pat = np.clip((fbm(h, w, 2.1, 31) - 0.57) * 5.0, 0, 1) * (0.50 + 0.50 * fbm(h, w, 1.2, 32))
    rngd = np.random.default_rng(SEED + 31)
    dg = Image.new('L', (w, h), 0); dr = ImageDraw.Draw(dg)
    for _ in range(26):
        x, y = rngd.uniform(0, w), rngd.uniform(0.12 * h, 0.80 * h); r = rngd.uniform(5, 13) * SS; e = rngd.uniform(0.7, 1.5)
        dr.ellipse([x - r * e, y - r / e, x + r * e, y + r / e], fill=int(rngd.uniform(150, 255)))
    ding = cv2.GaussianBlur(np.asarray(dg).astype(np.float32) / 255, (0, 0), 2.2 * SS)
    patm = np.clip(pat * 0.75 + ding * 0.45, 0, 1) * bare      # follow-up 8: the dings read as black dots; half as dark
    alb = mix(alb, np.array([0.17, 0.115, 0.06], np.float32)[None, None, :], patm * 0.8)
    rough = mix(rough, 0.62, patm * 0.8); metal = metal * (1 - 0.55 * patm)
    height = height - (ding * 0.96 + pat * 0.15) * bare          # follow-up 6: by the same ratio (1.6 -> 0.96, 0.25 -> 0.15)
    # follow-up 7: the gold is worn. LOOK's shafts carry a few large dark patches, a hand to two hands across, ragged, where the
    # leaf is gone to the dark ground under it (measure_wear.py). Three on the drum (five stood at 3.5 compact dark patches to a shaft's face where LOOK has 1.2); each pillar is turned otherwise.
    # follow-up 8: the three patches read as black blots, 3.0 to a shaft's face where LOOK has 1.2. Now three chipped places round the
    # whole drum (about one to a face), each one compact form a hand across, down to a dark brown ground (not black), and
    # the leaf beside it rubbed bright and smooth, so that the gold beside the chip glows as in LOOK.
    rngw = np.random.default_rng(SEED + 77); ppm_w = w / (math.pi * 0.9)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    wm = np.zeros((h, w), np.float32)
    for i_w in range(3):
        cx = (rngw.uniform(0, 1) + i_w) * w / 3.0; cy = h * (1 - v_of(rngw.uniform(1.2, 3.7))); rx = rngw.uniform(0.045, 0.065) * ppm_w; ry = rngw.uniform(0.05, 0.085) * ppm_w
        for _l in range(3):                                   # three lobes close together: one ragged form, no oval
            ox, oy = rngw.normal(0, 0.22) * rx, rngw.normal(0, 0.22) * ry; k = rngw.uniform(0.7, 1.0)
            dx = ((xx - cx - ox + w / 2) % w) - w / 2
            wm = np.maximum(wm, np.clip(1.25 - np.sqrt((dx / (rx * k)) ** 2 + ((yy - cy - oy) / (ry * k)) ** 2), 0, 1))
    worn_gold = np.clip((wm - 0.05 - 0.45 * fbm(h, w, 1.25, 78) - 0.55 * fbm(h, w, 5.0, 81)) * 6.0, 0, 1) * bare      # ragged at two scales
    wide = cv2.GaussianBlur(wm, (0, 0), 0.05 * ppm_w)
    halo = np.clip(wide * 2.2, 0, 1) * (0.55 + 0.45 * fbm(h, w, 1.6, 79)) * bare * (1 - worn_gold)
    alb = mix(alb, np.array([1.0, 0.83, 0.50], np.float32)[None, None, :], halo * 0.55)
    rough = mix(rough, 0.16, halo * 0.6)
    ground = np.array([0.27, 0.18, 0.105], np.float32)[None, None, :] * (0.75 + 0.5 * fbm(h, w, 2.0, 80))[..., None]
    alb = mix(alb, ground, worn_gold * 0.88)
    rough = mix(rough, 0.86, worn_gold); metal = metal * (1 - worn_gold); height = height - worn_gold * 1.2
    # dust on upward faces only (the top of the foot disc, the ledges of the rings, the lip): where the profile's
    # outward normal points up
    pr = np.array([q[0] for q in prof]); ph = np.array([q[1] for q in prof])
    seg = np.clip(np.searchsorted(ss, V) - 1, 0, len(prof) - 2)
    drr = pr[seg + 1] - pr[seg]; dhh = ph[seg + 1] - ph[seg]
    up_row = np.clip(-drr / np.maximum(np.hypot(drr, dhh), 1e-6), 0, 1)             # 1 on a face that looks straight up
    up = np.repeat(np.clip((up_row - 0.45) / 0.4, 0, 1)[:, None], w, 1) * (0.55 + 0.45 * fbm(h, w, 1.6, 24))
    alb = mix(alb, np.array([0.62, 0.55, 0.42], np.float32)[None, None, :], up * 0.8)
    rough = mix(rough, 0.93, up * 0.9); metal = metal * (1 - 0.85 * up)
    # the long black split in the gilding that LOOK shows on the near pillars (one, turned differently on each pillar)
    rng = np.random.default_rng(SEED + 5)
    crack = Image.new('L', (w, h), 0); dr = ImageDraw.Draw(crack)
    x = 0.31 * w; y = h * (1 - v_of(2.55))
    pts = [(x, y)]
    for i in range(26):
        x += rng.normal(0, 16) * SS / 2 + (6 if i < 13 else -5); y += rng.uniform(10, 34) * SS / 2; pts.append((x, y))
    for i in range(len(pts) - 1):
        dr.line([pts[i], pts[i + 1]], fill=255, width=int(round(max(1.0, (2.6 - abs(i - 9) * 0.12)) * SS)))      # follow-up 12: a hairline (to 7 mm), as LOOK's; it was a stroke 19 mm wide
    for j in (6, 11, 15):
        bx, by = pts[j]
        for i in range(7):
            nx, ny = bx + rng.uniform(8, 26) * SS * (1 if j % 2 else -1), by + rng.uniform(-6, 16) * SS
            dr.line([(bx, by), (nx, ny)], fill=255, width=int(round(max(0.5, 1.6 - i * 0.2) * SS))); bx, by = nx, ny
    cm = cv2.GaussianBlur(np.asarray(crack).astype(np.float32) / 255, (0, 0), 1.2)
    # follow-up 12: the cracks and holes read as flat black marks, "like ink". LOOK's splits are hairlines that run out of a
    # ragged break a hand across: a recess with a soft dark smudge round it, its upper part in the lip's shadow, its lower edge
    # and a lifted flake lit pale by the fires above. The baked light knows no normal, so the lit edge and the lip's shadow
    # are painted (the fires stand above most of the split: light from above), and the height map carries the recess for
    # the carried torch.
    bi = Image.new('L', (w, h), 0); bd = ImageDraw.Draw(bi)
    for j_b, (rxm, rym) in ((9, (0.085, 0.040)), (15, (0.045, 0.026))):
        bx, by = pts[j_b]; rx, ry = rxm * ppm_w, rym * ppm_w
        nv = 13; rad = rng.uniform(0.35, 1.25, nv); ang0 = rng.uniform(0, 6.28)      # an angular chip: sharp corners, no oval
        bd.polygon([(bx + rx * rad[q] * math.cos(ang0 + 6.2832 * (q + rng.uniform(-0.3, 0.3)) / nv), by + ry * rad[q] * math.sin(ang0 + 6.2832 * (q + rng.uniform(-0.3, 0.3)) / nv)) for q in range(nv)], fill=255)
    bm = np.asarray(bi).astype(np.float32) / 255
    brk = np.clip(cv2.GaussianBlur(bm, (0, 0), 0.9) * 1.25 - 0.20 * fbm(h, w, 3.0, 92), 0, 1)
    smudge = np.clip(cv2.GaussianBlur(bm, (0, 0), 0.035 * ppm_w) * 1.6, 0, 1) * (0.45 + 0.55 * fbm(h, w, 1.5, 93)) * (1 - brk)
    alb = alb * (1 - 0.42 * smudge[..., None]); rough = mix(rough, 0.60, smudge * 0.6)
    # the hairlines: deep brown, not black, with a thin rubbed-bright edge of leaf under them
    alb = mix(alb, np.array([0.12, 0.08, 0.045], np.float32)[None, None, :], cm * 0.85)
    r_h = int(round(0.0028 * ppm_w))
    edge_h = np.clip(np.roll(cm, r_h, axis=0) - cm, 0, 1)
    alb = mix(alb, np.array([1.0, 0.86, 0.56], np.float32)[None, None, :], edge_h * 0.55); rough = mix(rough, 0.18, edge_h * 0.5)
    # the breaks: the ground under the leaf, facetted; the lip's shadow above, the lit edge below
    gnd = np.array([0.30, 0.21, 0.125], np.float32)[None, None, :] * (0.62 + 0.76 * fbm(h, w, 1.1, 94))[..., None]
    alb = mix(alb, gnd, brk * 0.95)
    def lip_and_edge(a, m, r, k_sh, k_lit, lit_col):
        sh = m * (1 - np.roll(m, r, axis=0))        # under the upper lip
        sh = np.maximum(sh, m * (1 - np.roll(m, 2 * r, axis=0)) * 0.6)
        lit = m * (1 - np.roll(m, -r, axis=0))      # the lower edge, turned up to the fires
        a = a * (1 - k_sh * sh[..., None])
        return mix(a, np.asarray(lit_col, np.float32)[None, None, :], lit * k_lit), sh, lit
    r_b = int(round(0.008 * ppm_w))
    alb, sh_b, lit_b = lip_and_edge(alb, brk, r_b, 0.80, 0.80, (0.60, 0.46, 0.29))      # second pass: (0.74, 0.60, 0.40) read white beside the flame
    out_b = (1 - brk) * np.roll(brk, r_b // 2, axis=0)      # the leaf's edge just under the break, rubbed bright
    alb = mix(alb, np.array([1.0, 0.86, 0.56], np.float32)[None, None, :], out_b * 0.6); rough = mix(rough, 0.16, out_b * 0.6)
    rough = mix(rough, 0.88, np.maximum(cm, brk)); metal = metal * (1 - np.maximum(cm, brk)); height = height - cm * 2.0 - brk * 3.2 + lit_b * 1.2
    # the dings and the worn places take the same lip and edge, smaller
    holes = np.clip(np.maximum(np.clip(ding * 2.4 - 0.75, 0, 1) * bare, worn_gold) * (1 - brk), 0, 1)
    alb, sh_h, lit_h = lip_and_edge(alb, holes, int(round(0.0035 * ppm_w)), 0.45, 0.60, (0.95, 0.76, 0.46))
    height = height + lit_h * 0.6
    ao = 1 - 0.5 * cm - 0.35 * brk * (1 - lit_b)
    nrm = normal_from_height(cv2.GaussianBlur(height, (0, 0), 1.0 * SS), 3.4)
    save('pillar', down(alb, SS), down(nrm, SS), down(ao, SS), down(rough, SS), down(metal, SS))


# ------------------------------------------------------------------------------- stone parts
def stone(h, w, px_per_m, tint, seed, src_name='coast_sand_01', src_m=1.4):
    # the grain of coast_sand_01: a stone face with no courses of its own (the two sandstone sets carry block joints)
    d = src(src_name, 'diff'); r = src(src_name, 'rough'); hm = src(src_name, 'disp')
    sc = d.shape[0] / (src_m * px_per_m)
    alb = tile(d, h, w, sc, (seed * 37, seed * 91)); rg = tile(r, h, w, sc, (seed * 37, seed * 91)); hh = tile(hm, h, w, sc, (seed * 37, seed * 91))
    lum = alb.mean(2, keepdims=True)
    alb = (lum * 0.55 + alb * 0.45) * (np.array(tint, np.float32) / max(1e-3, float(lum.mean())))
    return np.clip(alb, 0, 1), rg, hh


def paint_plinth():
    """Hewn grey-buff blocks with worn, chipped arrises. Charts in metres inside a 2.9 m square, v up:
    top (0.02..1.62, 0.02..1.22), long sides (0.02..1.62, 1.26..1.96 and 2.0..2.7), short sides (1.66..2.86, same rows),
    and the free square (1.66..2.86, 0.02..1.22) holds fresh broken stone for the break at left 3 and its rubble."""
    Wp = 1024; S = 2.9; ppm = Wp / S
    alb, rg, hh = stone(Wp, Wp, ppm, (0.86, 0.83, 0.76), 3)      # grey-buff plinth stone
    # a dressed block, not gravel: the grain is kept faint and the tone grey
    g0 = alb.mean(2, keepdims=True); m0 = np.array([0.66, 0.635, 0.60], np.float32)[None, None, :]      # follow-up 11: a shade paler and less red (0.62, 0.585, 0.54): the faces' upper 0.30 m, where LOOK shows stone, stood at 0.36 of LOOK's and redder (sat 0.78 against 0.68)
    m0_old_note = None      # follow-up 10: grey-brown blocks (0.705, 0.70, 0.685 read as light sandy stone)
    #      # follow-up 9: grey cut stone (it read yellow)
    alb = m0 + (g0 - g0.mean()) * 0.55 + (alb - g0) * 0.25
    n = fbm(Wp, Wp, 1.7, 31); n2 = fbm(Wp, Wp, 1.2, 34)
    alb *= (0.86 + 0.28 * n[..., None])
    V = (Wp - 1 - np.arange(Wp))[:, None] / Wp * S + np.zeros((1, Wp), np.float32)
    U = np.arange(Wp)[None, :] / Wp * S + np.zeros((Wp, 1), np.float32)
    rects = {'top': (0.02, 1.62, 0.02, 1.22), 'z+': (0.02, 1.62, 1.26, 1.96), 'z-': (0.02, 1.62, 2.0, 2.7),
             'x+': (1.66, 2.86, 1.26, 1.96), 'x-': (1.66, 2.86, 2.0, 2.7)}
    edge = np.full((Wp, Wp), 9.0, np.float32)                     # metres to the nearest arris of the own face
    inside = np.zeros((Wp, Wp), bool)
    for u0, u1, v0, v1 in rects.values():
        m = (U >= u0) & (U <= u1) & (V >= v0) & (V <= v1)
        d = np.minimum(np.minimum(U - u0, u1 - U), np.minimum(V - v0, v1 - V))
        edge = np.where(m, d, edge); inside |= m
    # tool marks of the hewing: short slanting strokes, only in the height and a little in the tone
    strokes = np.sin((U * 0.55 + V) * 2 * np.pi / 0.045 + 6.0 * n2) * 0.5 + 0.5
    strokes = cv2.GaussianBlur((strokes * (n > 0.35)).astype(np.float32), (0, 0), 0.8)
    # follow-up 11: the strokes are out of the tone and of the height: they stood as fine slanted stripes on the tops
    # (pitch 39 mm, slant 28.5 degrees by King 7's builder's measure). The stone's grain is the source's own and the pixel's.
    strokes = strokes * 0.0
    # follow-up 9: sharp at close range: a grain of the map's own pixel (2.8 mm), unblurred, in tone and (below) in height
    fine = np.random.default_rng(SEED + 91).normal(0, 1, (Wp, Wp)).astype(np.float32)
    speck = (np.random.default_rng(SEED + 92).uniform(0, 1, (Wp, Wp)) > 0.985).astype(np.float32)
    alb *= (1 + 0.055 * fine[..., None]) * (1 - 0.30 * speck[..., None])
    # pale dust on the top
    top = (U > 0.02) & (U < 1.62) & (V > 0.02) & (V < 1.22)
    dust = top * (0.35 + 0.4 * fbm(Wp, Wp, 2.0, 32))
    alb = mix(alb, np.array([0.78, 0.735, 0.63], np.float32)[None, None, :] * (0.9 + 0.2 * n[..., None]), np.clip(dust, 0, 1))
    # follow-up 7, by measure_warmth.py: the tops stood at 4.96 times LOOK's median, the faces at 0.44. The top's stone and its dust
    # are deeper (the dust stays the paler of the two, as the kit has it); the faces a shade paler and redder.
    alb = np.where(top[..., None], alb * np.array([0.60, 0.565, 0.535], np.float32)[None, None, :], np.clip(alb * np.array([1.00, 1.00, 1.00], np.float32)[None, None, :], 0, 0.92))      # follow-up 15: 1.00 (1.03 stood at L* 32.90 under the tenth landing's look.json, gain 1.22 to 1.35, against LOOK's 31.79);      # follow-up 14: 1.03 (1.09 stood at L* 33.97 under the ninth landing's look.json against LOOK's 31.79);      # follow-up 13: 1.09 (1.2 stood at L* 35.20 against LOOK's 31.79, 1.23 times its luminance);      # follow-up 12: the fronts stood at L* 27.92 against LOOK's 31.79 (0.78 of its luminance, measure_lstar.py): 1.2 times as light;      # follow-up 8: tops deeper again (1.79 times LOOK's), faces to the cap
    # the sides darken a little toward the floor, with sand lying against the foot
    for oy in (1.26, 2.0):
        side = (V > oy) & (V < oy + 0.7)
        g = np.clip((V - oy) / 0.7, 0, 1)
        alb = np.where(side[..., None], alb * (0.90 + 0.10 * g[..., None]), alb)
        sand = cv2.GaussianBlur((side & (g < 0.05 + 0.12 * n)).astype(np.float32), (0, 0), 2.0)
        alb = mix(alb, np.array([0.72, 0.65, 0.52], np.float32)[None, None, :], sand * 0.6)
    # follow-up 11: the faces along the hall (the charts 1.6 m wide) stood at 0.35 of LOOK's in their upper 0.30 m, the faces to the
    # aisle at 0.73: the faces along the hall are painted 1.12 times paler
    for oy in (1.26, 2.0):
        zf = (U > 0.02) & (U < 1.62) & (V > oy) & (V < oy + 0.7)
        alb = np.where(zf[..., None], np.clip(alb * 1.12, 0, 0.92), alb)
    # worn arrises: the edge is rounded off (height falls), pale where the stone is rubbed, with larger chips knocked out
    wear_w = 0.010 + 0.034 * n2                                   # metres, uneven along the edge
    worn = np.clip(1 - edge / wear_w, 0, 1) * inside
    chip = ((fbm(Wp, Wp, 1.0, 33) > 0.60) & (edge < 0.025 + 0.07 * fbm(Wp, Wp, 1.3, 37)) & inside).astype(np.float32)
    chip = cv2.GaussianBlur(chip, (0, 0), 1.0)
    alb = mix(alb, np.array([0.66, 0.62, 0.57], np.float32)[None, None, :], worn * 0.45)
    alb = mix(alb, np.array([0.58, 0.545, 0.50], np.float32)[None, None, :] * (0.8 + 0.4 * n[..., None]), chip * 0.8)
    pits = (fbm(Wp, Wp, 1.2, 35) > 0.84).astype(np.float32)
    alb *= (1 - 0.22 * pits[..., None])
    hgt = hh * 1.0 + n * 0.6 + strokes * 0.5 - pits * 0.9 - worn ** 2 * 5.0 - chip * 3.0
    ao = 1 - 0.3 * pits - 0.15 * chip
    rough = np.clip(0.78 + 0.18 * rg, 0, 1)
    # the free square: fresh broken stone, paler and sharper
    fr = (U > 1.64) & (U < 2.88) & (V > 0.0) & (V < 1.24)
    fa, frg, fh = stone(Wp, Wp, ppm * 0.6, (0.69, 0.655, 0.58), 7)
    fg = fa.mean(2, keepdims=True); fa = np.array([0.55, 0.53, 0.505], np.float32)[None, None, :] + (fg - fg.mean()) * 0.35 + (fa - fg) * 0.1      # follow-up 10: the break no paler and no warmer than the hewn faces
    fa *= (1 + 0.07 * fine[..., None]) * (1 - 0.30 * speck[..., None])       # follow-up 9: fresh breaks grey, with the grain of the pixel
    facet = fbm(Wp, Wp, 1.0, 36)
    fa *= (0.88 + 0.22 * facet[..., None])
    # follow-up 12: the break faces read flat, as if cut. The baked light knows no normal, so the break's facets are painted:
    # cells 5 to 10 cm across, each one its own plane (lighter or deeper by its turn to the fires), a dark seam where two
    # planes meet in a hollow and a pale arris where they meet in a ridge; the height map tilts each cell for the carried torch.
    from scipy.spatial import cKDTree
    rngf = np.random.default_rng(SEED + 12)
    seeds = rngf.uniform((1.60, -0.04), (2.92, 1.28), (120, 2)).astype(np.float32)
    jit = 0.07 * (fbm(Wp, Wp, 1.4, 38) - 0.5); jit2 = 0.07 * (fbm(Wp, Wp, 1.4, 39) - 0.5)      # ragged seams
    d2, idx = cKDTree(seeds).query(np.stack([(U + jit).ravel(), (V + jit2).ravel()], 1), k=2)
    d2 = d2.reshape(Wp, Wp, 2).astype(np.float32); i0 = idx[:, 0].reshape(Wp, Wp); i1 = idx[:, 1].reshape(Wp, Wp)
    cb = rngf.uniform(0.80, 1.14, len(seeds)).astype(np.float32); tx = rngf.normal(0, 1, len(seeds)).astype(np.float32); ty = rngf.normal(0, 1, len(seeds)).astype(np.float32)
    seam = np.exp(-((d2[..., 1] - d2[..., 0]) / 0.007) ** 2) * (0.35 + 0.65 * fbm(Wp, Wp, 1.6, 40))
    ridge = (cb[i0] + cb[i1] > 1.9).astype(np.float32)           # two light planes meet in a ridge, others in a hollow
    plane = (U - seeds[i0, 0]) * tx[i0] + (V - seeds[i0, 1]) * ty[i0]
    fa = fa * cb[i0][..., None] * (1 + 3.0 * plane[..., None]).clip(0.70, 1.30)
    fa = fa * (1 - 0.38 * seam * (1 - ridge))[..., None] + (0.10 * seam * ridge)[..., None]
    alb = np.where(fr[..., None], np.clip(fa, 0, 0.92), alb)
    hgt = np.where(fr, fh * 1.2 + facet * 3.2 + plane * 60.0 - seam * (1 - ridge) * 2.5 + seam * ridge * 1.5, hgt)      # follow-up 11: the break's own relief milder (2.0 and 6.0 stood 19 degrees, median, off the face); ao = np.where(fr, 0.75 + 0.25 * facet, ao); rough = np.where(fr, 0.92, rough)
    # follow-up 11, by measure_break.py: with the pixel's grain at 0.22 and a strength of 6 the normal map stood 50 degrees (median) off the
    # face everywhere, each pixel its own way: the stone read as fur. Grain 0.03, pits of the speck 0.15, strength 3.
    save('plinth', alb, normal_from_height(cv2.GaussianBlur(hgt, (0, 0), 1.2) + fine * float(os.environ.get('ARCH_PLINTH_FINE', 0.03)) - speck * 0.15, float(os.environ.get('ARCH_PLINTH_NSTR', 3.0))), ao, rough, np.zeros((Wp, Wp), np.float32))


def paint_floor():
    W, Hh = 2048, 1024                       # 8.8 m across (u), 3.5 m along (v), tiles along the hall
    ppm_u, ppm_v = W / D.HALL_W, Hh / D.FLOOR_TILE_L
    # follow-up 6, by measure_regions.py: the aisle stood at 1.62 (before the fires), 1.28 (at them) and 1.17 (between) times LOOK's median
    # follow-up 7, by measure_warmth.py: the aisle's floor stood under LOOK (0.67 of its median between the fires, 0.81 at them),
    # yellower (hue 30 against 24 degrees) and darker down the middle than at its sides (0.73 where LOOK has 1.08). The slabs
    # are paler and a shade redder, and worn pale down the middle of the aisle where the feet went. The stone's albedo, not the light's colour.
    alb, rg, hh = stone(Hh, W, ppm_u, (0.60, 0.525, 0.485), 5)        # buff slabs
    rng = np.random.default_rng(SEED + 7)
    rows = int(round(D.FLOOR_TILE_L / D.SLAB_ALONG)); rh = Hh / rows
    joint = np.zeros((Hh, W), np.float32); slab_id = np.zeros((Hh, W), np.float32)
    jm = Image.new('L', (W, Hh), 0); dr = ImageDraw.Draw(jm)
    for r in range(rows):
        y = int(r * rh)
        dr.line([(0, y), (W, y)], fill=255, width=3)
        x = rng.uniform(0.2, 1.2) * ppm_u
        while x < W:
            dr.line([(x, y), (x + rng.normal(0, 2), y + rh)], fill=255, width=3)
            x0 = x; x += rng.uniform(1.15, 2.0) * ppm_u
            slab_id[y:int(y + rh) + 1, int(x0):int(x)] = rng.uniform(0, 1)
    joint = cv2.GaussianBlur(np.asarray(jm).astype(np.float32) / 255, (0, 0), 1.0)
    tone = 0.84 + 0.30 * slab_id + 0.10 * fbm(Hh, W, 2.0, 41)
    alb = alb * tone[..., None]
    Xc = (np.arange(W)[None, :] / W - 0.5) * D.HALL_W
    # (0.80 + 0.46 first: the middle then stood at 1.56 times the sides where LOOK has 1.08; this is by that measure)
    # follow-up 9, by measure_regions.py: the aisle's sides (1.6 to 2.6 m) stand to its middle as 0.86 in LOOK, 0.90 in the take before
    # follow-up 10, by measure_warmth.py: the middle (to 0.7 m) over the sides (1.4 to 2.4 m) stood at 1.18, LOOK 1.08: the worn
    # walk is 0.2125 (was 0.23; with paler sand at the sides 0.12 gave 0.86 in the still and 0.245 gave 1.14) and the fall begins further out (from 2.0 m, see the end)
    alb = np.clip(alb * (0.87 + 0.2125 * np.exp(-(Xc / 0.95) ** 2))[..., None], 0, 0.92)       # the worn walk down the middle
    alb = mix(alb, np.array([0.10, 0.08, 0.06], np.float32)[None, None, :], np.clip(joint * 1.3, 0, 1) * 0.85)
    # cracks across a few slabs
    cr = Image.new('L', (W, Hh), 0); dr = ImageDraw.Draw(cr)
    for i in range(7):
        x, y = rng.uniform(0.2, 0.8) * W, rng.uniform(0, Hh)
        for j in range(18):
            nx, ny = x + rng.normal(0, 14), y + rng.uniform(4, 16)
            dr.line([(x, y % Hh), (nx, ny % Hh)], fill=200, width=1); x, y = nx, ny
    crk = cv2.GaussianBlur(np.asarray(cr).astype(np.float32) / 255, (0, 0), 0.7)
    alb = alb * (1 - 0.6 * crk[..., None])
    # drifted sand: deep along both walls, thin drifts reaching into the aisle, dust in the joints
    sd = src('coast_sand_01', 'diff'); sh = src('coast_sand_01', 'disp')
    sand = tile(sd, Hh, W, sd.shape[0] / (1.5 * ppm_u)); sandh = tile(sh, Hh, W, sd.shape[0] / (1.5 * ppm_u))
    sand = sand / sand.mean((0, 1), keepdims=True) * np.array([0.76, 0.685, 0.60], np.float32)[None, None, :]      # follow-up 12: paler and less brown ([0.70, 0.615, 0.53] before); pale sand: the tint a channel, not the source's yellow
    X = (np.arange(W)[None, :] / W - 0.5) * D.HALL_W                 # metres from the centre line
    n = fbm(Hh, W, 2.2, 42); n2 = fbm(Hh, W, 1.4, 43)
    # follow-up 5: the sand's edge is feathered. It thins out over 0.9 m, broken by a fine noise so that it ends in
    # wisps and grains and not on a line, lies in the joints well into the aisle, and is sand for sure from 2.75 m out
    # (the plinths' aisle faces stand at 2.65 m): the banks' mesh reads this map at its own place, so its toe shows
    # what the floor under it shows.
    hf = fbm(Hh, W, 0.9, 44)
    ax = np.abs(X)
    edge = np.clip((ax - (1.62 + 0.9 * (n - 0.5))) / 0.9, 0, 1)      # follow-up 11: 0.13 m further into the aisle (1.75), under the wider bank's apron
    edge = np.clip(edge * edge * (3 - 2 * edge) * 1.5 - 0.55 * hf * (1 - edge), 0, 1)
    edge = np.maximum(edge, np.clip((ax - 2.30) / 0.35, 0, 1))      # follow-up 11: sand for sure from 2.65 m (was 2.75)
    # follow-up 10: thin drifts across the paving: more of them, and streaks drawn out across the hall
    n3 = cv2.resize(fbm(Hh // 4, W // 16, 1.5, 46), (W, Hh), interpolation=cv2.INTER_CUBIC)
    thin = np.clip((n2 - 0.55) * 4, 0, 1) * 0.55 * (0.50 + 0.50 * np.clip(ax / 4.4, 0, 1)) + np.clip((n3 - 0.60) * 3.5, 0, 1) * 0.45 * (0.35 + 0.65 * hf)
    injoint = np.clip(joint * 1.4, 0, 1) * np.clip((ax - 0.5) / 1.3, 0.25, 1.0) * 0.9
    # follow-up 9: a drift at each plinth's foot. The plinths stand 1.70 m into each 3.5 m of the floor's tile, 1.2 m long, their
    # aisle faces at 2.65 m: sand lies against the face and thins out 0.35 to 0.75 m into the aisle, widest at the corners
    Zt = (np.arange(Hh)[:, None] + 0.5) / Hh * D.FLOOR_TILE_L
    along = np.minimum(np.abs(Zt - 1.70), np.abs(Zt - 1.80))
    # follow-up 10: the bank's mesh stands a third up the aisle faces, its toe 0.83 m into the aisle there: the map is sand under it
    reach = 0.80 + 0.40 * fbm(Hh, W, 1.6, 45) + 0.18 * np.clip(1 - np.abs(along - 0.6) / 0.3, 0, 1)
    drift = np.clip(1 - (2.65 - ax) / reach, 0, 1) * np.clip((1.25 - along) / 0.45, 0, 1) * (ax < 2.75)
    drift = np.clip(drift * 2.4 - 0.45 * hf * (1 - drift), 0, 1)
    sm = np.clip(np.maximum(np.maximum(edge + thin, injoint), drift), 0, 1)
    alb = alb * np.array([0.94, 1.06, 1.18], np.float32)[None, None, :]      # follow-up 10: the slabs less red (the still's floor stood at sRGB [144, 77, 44] against LOOK's [140, 94, 65]); the sand keeps its own tint
    alb = mix(alb, sand, sm)
    alb = alb * (1 - 0.20 * np.clip((ax - 2.0) / 0.7, 0, 1) * (1 - 0.5 * sm))[..., None]      # follow-up 10: the slabs a shade deeper from 2.0 m out to the plinths, the sand half as much
    hgt = hh * 0.6 - joint * 3.0 * (1 - injoint) - crk * 1.5
    hgt = hgt * (1 - sm) + (sandh * 0.8 + 1.5 + n * 3.0) * sm
    rough = np.clip(0.72 + 0.2 * rg, 0, 1) * (1 - sm) + 0.95 * sm
    ao = 1 - 0.55 * np.clip(joint * 1.2, 0, 1) * (1 - sm)
    # grain: the sand's own fine tooth in the normal map, put in after the smoothing so that it stays
    grain = cv2.GaussianBlur(rng.normal(0, 1, (Hh, W)).astype(np.float32), (0, 0), 0.7)
    grain = grain / max(1e-6, float(grain.std()))
    hgt = cv2.GaussianBlur(hgt, (0, 0), 0.9) + grain * 0.42 * sm
    save('floor', alb, normal_from_height(hgt, 3.0), ao, rough, np.zeros((Hh, W), np.float32))


def star_mask(h, w, cx, cy, r, rot=0.0):
    pts = []
    for i in range(10):
        a = rot + math.pi * i / 5 - math.pi / 2; rr = r if i % 2 == 0 else r * 0.42
        pts.append((cx + rr * math.cos(a), cy + rr * math.sin(a)))
    return pts


def plaster(h, w, ppm, seed):
    d = src('blue_plaster_weathered', 'diff'); hm = src('blue_plaster_weathered', 'disp'); r = src('blue_plaster_weathered', 'rough')
    sc = d.shape[0] / (2.0 * ppm)
    return tile(d, h, w, sc, (seed * 53, seed * 17)).mean(2), tile(hm, h, w, sc, (seed * 53, seed * 17)), tile(r, h, w, sc, (seed * 53, seed * 17))


def paint_ceiling():
    Wc = 1024; SS = 2; w = Wc * SS; ppm = w / D.CEIL_TILE
    lum, hm, rg = plaster(w, w, ppm, 2)
    lum = lum / lum.mean()
    # a blue that stays blue under the torches' warm light (LOOK): lighter and cooler than the walls' deep field
    # follow-up 5: LOOK's ceiling reads [40, 34, 40] and the still's [43, 26, 18]: the field was near black and the
    # gold of the stars and the pale flakes carried the patch's colour. The field takes more blue, stars and flakes
    # less of the light, so that the patch's brightness stays.
    cblue = np.array([15, 31, 54], np.float32) / 255      # follow-up 15: under the tenth landing's look.json [16, 33, 56] stood at 1.27 of LOOK's luminance at z -78 to -82
    _cblue_14 = np.array([16, 33, 56], np.float32) / 255      # follow-up 14: under the ninth landing's look.json (glow 0.05 to 0.15) [17, 36, 57] stood at L* 12.28 against LOOK's 9.96
    _cblue_13 = np.array([17, 36, 57], np.float32) / 255      # follow-up 13: under the landed look.json the field stood at L* 7.80, [26, 21, 30], against LOOK's 9.96, [30, 26, 31]
    _cblue_12 = np.array([16, 32, 56], np.float32) / 255      # follow-up 12: LOOK L* 9.96, saturation 0.16, [30, 26, 31]; ours 7.55, 0.37, [30, 19, 29]: greyer and lighter
    _cblue_11 = np.array([16, 24, 53], np.float32) / 255      # second pass: with the fill the patch stood at 1.74 times LOOK's share
    #cblue = np.array([22, 42, 118], np.float32) / 255      # deeper: beside LOOK the first (30, 50, 150) read bright and violet
    base = cblue[None, None, :] * (0.60 + 0.55 * lum[..., None]) * (0.85 + 0.3 * fbm(w, w, 2.2, 51)[..., None])
    im = Image.new('L', (w, w), 0); dr = ImageDraw.Draw(im)
    rng = np.random.default_rng(SEED + 11)
    cols, rows = 12, 14
    for r in range(rows):
        for c in range(cols):
            cx = (c + 0.5 + (0.5 if r % 2 else 0)) * w / cols; cy = (r + 0.5) * w / rows
            for ox in (-w, 0, w):
                dr.polygon(star_mask(w, w, cx + ox, cy, 0.052 * ppm, rng.normal(0, 0.05)), fill=255)
    stars = cv2.GaussianBlur(np.asarray(im).astype(np.float32) / 255, (0, 0), 0.8)
    worn = np.clip(1.15 - 0.9 * (fbm(w, w, 1.3, 52) > 0.78), 0, 1)
    sm = stars * worn * 0.28                 # worn leaf: the stars carried most of the ceiling's light (measured)
    alb = mix(base, GOLD[None, None, :] * 0.97, sm)
    # cracked paint: fine dark craze and a few flakes down to pale plaster
    craze = np.clip((np.abs(fbm(w, w, 1.0, 53) - 0.5) < 0.012).astype(np.float32), 0, 1)
    craze = cv2.GaussianBlur(craze, (0, 0), 0.8) * (fbm(w, w, 2.0, 54) > 0.45)
    alb = alb * (1 - 0.65 * craze[..., None])
    fl = ((fbm(w, w, 1.2, 55) > 0.86) & (fbm(w, w, 2.0, 56) > 0.5)).astype(np.float32)
    fl = cv2.GaussianBlur(fl, (0, 0), 1.0)
    alb = mix(alb, np.array([0.30, 0.29, 0.27], np.float32)[None, None, :], fl * 0.32)
    metal = sm * (1 - fl); rough = mix(0.70 + 0.2 * rg, 0.22, metal)
    hgt = hm * 1.2 - craze * 2 - fl * 1.5 + sm * 0.3
    save('ceiling', down(alb, SS), down(normal_from_height(cv2.GaussianBlur(hgt, (0, 0), 1.2), 2.5), SS), down(1 - 0.4 * craze, SS), down(rough, SS), down(metal, SS))


def wall_bands(h, w, ppm_v, wall_h, U_m, Y_m, seed, tile_l):
    """The side wall's ground: dado, bands, blue field with stars, frieze. Returns layers."""
    lum, hm, rg = plaster(h, w, ppm_v, seed)
    lum = lum / lum.mean()
    alb = np.zeros((h, w, 3), np.float32); metal = np.zeros((h, w), np.float32)
    def band(y0, y1, c, m=0.0):
        k = (Y_m >= y0) & (Y_m < y1); alb[k] = c; metal[k] = m
    dado, bt, fz = D.WALL_DADO, D.WALL_BAND_TOP, D.WALL_FRIEZE
    # follow-up 6, by measure_regions.py: the lower band stood at 4.2 times LOOK's median on the left and at 9 to 13 times its p95
    # (the two gold bands were mirrors beside the fires). The dado is deeper; the bands are worn ochre paint, no metal.
    band(0, dado, np.array([62, 40, 36], np.float32) / 255)      # follow-up 16: back to follow-up 14's; under the eleventh landing [55, 36, 32] read L* 3.21 against LOOK's 4.01
    #band(0, dado, np.array([55, 36, 32], np.float32) / 255)      # follow-up 15: [62, 40, 36] stood at L* 5.13 under the tenth landing against LOOK's 4.01
    # follow-up 14, [62, 40, 36]: [78, 44, 38] read L* 5.94, [38, 10, 5], against LOOK's 4.01, [24, 10, 8]: darker and less red
    #band(0, dado, np.array([78, 44, 38], np.float32) / 255)      # second pass: [84, 32, 26] read [27, 5, 2], saturation 0.93;      # follow-up 12: LOOK's lower walls read L* 4.01, [24, 10, 8], saturation 0.67; ours 1.76, [16, 3, 1], 0.94 (RED * 0.40 = [63, 14, 11] before)
    band(dado, dado + 0.035, GOLD * 0.38); band(dado + 0.035, dado + 0.15, GREEN * 0.6); band(dado + 0.15, bt - 0.02, GOLD * 0.38); band(bt - 0.02, bt, RED * 0.6)
    band(bt, fz, np.array([28, 43, 70], np.float32) / 255)      # follow-up 16: back to follow-up 14's; under the eleventh landing [26, 40, 65] read L* 4.69 against LOOK's upper walls 6.09
    #band(bt, fz, np.array([26, 40, 65], np.float32) / 255)      # follow-up 15: [28, 43, 70] stood at L* 7.06 under the tenth landing against LOOK's upper walls 6.09
    # follow-up 14, [28, 43, 70]: [30, 46, 82] read L* 6.65, [28, 18, 20], on both sides against LOOK's upper walls 6.09, [26, 17, 14]: a shade darker, less blue
    #band(bt, fz, np.array([30, 46, 82], np.float32) / 255)      # follow-up 12: behind the first kings the field read [16, 9, 20] (C* 6.2) where LOOK reads [20, 12, 10] (C* 3.2): a dark slate, muted (BLUE * 0.92 = [24, 37, 121] before)
    # frieze: gold line, a row of coloured blocks, gold line, red and green bands, gold top
    FG = GOLD * 0.62      # follow-up 9: half was too deep (0.46 of LOOK's at the right wall's point; the frieze 0.80 of its median, 0.60 of its p95, measure_regions.py)
    FR = np.array([128, 84, 46], np.float32) / 255      # follow-up 12: LOOK [65, 45, 17], the take before [77, 29, 8]: half the way to ochre again
    _FR_11 = (RED * 0.50 + GOLD * 0.30) * 0.90      # follow-up 11: the frieze at the near left read [79, 26, 7] where LOOK reads [65, 45, 17]: the red toward ochre and a tenth deeper (0.72 red, 0.10 gold before)
    _FR_OLD = RED * 0.72 + GOLD * 0.10    # the frieze's red and green duller: LOOK's frieze reads [73, 47, 17], the take before [82, 27, 5]
    FGR = GREEN * 0.72 + GOLD * 0.14
    _FG_OLD = GOLD * 0.50      # follow-up 8: the frieze's gold stood at 2.17 times LOOK's at the right wall beside torch 2 (measure_patches.py): worn, half as light
    band(fz, fz + 0.05, FG, 1)
    b0, b1 = fz + 0.05, fz + 0.40
    nb = int(round(tile_l / 0.175)); kb = np.floor(U_m / tile_l * nb).astype(np.int32); fb = (U_m / tile_l * nb) % 1.0
    for i, c in enumerate((FR, FG, FGR, FG, BLUE, FG)):
        k = (Y_m >= b0) & (Y_m < b1) & (kb % 6 == i)
        alb[k] = c; metal[k] = 1.0 if i % 2 else 0.0
    band(b1, b1 + 0.05, FG, 1); band(b1 + 0.05, b1 + 0.25, FR); band(b1 + 0.25, b1 + 0.29, FG, 1)
    band(b1 + 0.29, b1 + 0.47, FGR); band(b1 + 0.47, wall_h + 1, FG, 1)
    return alb, metal, lum, hm, rg


def paint_wall():
    W, Hh = 1024, 2048; SS = 1
    ppm_u, ppm_v = W / D.WALL_TILE_L, Hh / D.WALL_H
    U_m = np.repeat((np.arange(W)[None, :] + 0.5) / ppm_u, Hh, 0); Y_m = np.repeat(((Hh - 1 - np.arange(Hh))[:, None] + 0.5) / ppm_v, W, 1)
    alb, metal, lum, hm, rg = wall_bands(Hh, W, ppm_v, D.WALL_H, U_m, Y_m, 4, D.WALL_TILE_L)
    # gold stars scattered on the blue field
    im = Image.new('L', (W, Hh), 0); dr = ImageDraw.Draw(im); rng = np.random.default_rng(SEED + 13)
    for i in range(0):        # the lead, Dec 3 08:24: LOOK's walls carry no stars; they were the brief's words, of no picture
        um = rng.uniform(0.2, 3.3); ym = rng.uniform(D.WALL_BAND_TOP + 0.3, D.WALL_FRIEZE - 0.25)
        dr.polygon(star_mask(Hh, W, um * ppm_u, Hh - ym * ppm_v, rng.uniform(0.07, 0.11) * ppm_v, rng.normal(0, 0.2)), fill=255)
    stars = np.asarray(im).astype(np.float32) / 255
    # the painted figure, from the first bay's generated sheet: its blue field only
    g = Image.open(os.path.join(D.REPO, 'pipeline', 'blender', 'look', 'generated', 'wall_left_bay1_painting_gen.png')).convert('RGB')
    gw, gh = g.size
    fy0, fy1 = int(gh * 0.085), int(gh * 0.685)
    field_h = D.WALL_FRIEZE - D.WALL_BAND_TOP
    panel_m = 1.36                                                            # one figure's panel on the wall, metres
    need_w = int((fy1 - fy0) * panel_m / field_h)
    cx = int(gw * 0.485)
    crop = g.crop((cx - need_w // 2, fy0, cx + need_w // 2, fy1))
    pw = int(panel_m * ppm_u); ph = int(field_h * ppm_v)
    fig = np.asarray(crop.resize((pw, ph), Image.LANCZOS)).astype(np.float32) / 255
    hsv = cv2.cvtColor((fig * 255).astype(np.uint8), cv2.COLOR_RGB2HSV).astype(np.float32)
    hue, sat, val = hsv[..., 0] * 2, hsv[..., 1] / 255, hsv[..., 2] / 255
    blue_ground = (hue > 200) & (hue < 270) & (sat > 0.35)
    sandy = (hue > 22) & (hue < 50) & (val > 0.62) & (sat > 0.22) & (sat < 0.75)        # the flake patches
    sandy = cv2.dilate(sandy.astype(np.uint8), np.ones((9, 9), np.uint8)) > 0
    keep = ~(blue_ground | sandy)
    keep = cv2.morphologyEx(keep.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)).astype(np.float32)
    keep = cv2.GaussianBlur(keep, (0, 0), 0.8)
    # fade the panel's edges so that only the figure is laid on the wall's own blue
    ex = np.clip(np.minimum(np.arange(pw), pw - 1 - np.arange(pw)) / (0.10 * pw), 0, 1)[None, :]
    keep = keep * ex
    y0 = Hh - int(D.WALL_FRIEZE * ppm_v)
    # two figures a bay, facing each other, in the gaps that pillar and king leave on either wall
    # (pillar axis at u 0.15 m; king at 1.70 m on the left wall and 2.10 m on the right)
    figm = np.zeros((Hh, W), np.float32)                              # where a figure is painted: it keeps its colour
    leaf = np.zeros((Hh, W), np.float32)
    for centre_m, flip in ((0.98, False), (2.78, True)):
        f2 = fig[:, ::-1] if flip else fig; k2 = keep[:, ::-1] if flip else keep
        x0 = int(centre_m * ppm_u) - pw // 2
        sub = alb[y0:y0 + ph, x0:x0 + pw]
        fh = cv2.cvtColor(np.clip(f2, 0, 1).astype(np.float32), cv2.COLOR_RGB2HSV); fh[..., 1] = np.clip(fh[..., 1] * 1.10, 0, 1); fh[..., 2] = np.clip(fh[..., 2] * 1.40, 0, 1)
        alb[y0:y0 + ph, x0:x0 + pw] = mix(sub, cv2.cvtColor(fh, cv2.COLOR_HSV2RGB), k2)
        # a line of gold leaf round each figure (kit/04-LOOK.md, 2, line 5): it glints where the torch reaches it
        hard = cv2.morphologyEx((k2 > 0.5).astype(np.uint8), cv2.MORPH_OPEN, np.ones((21, 21), np.uint8))      # the figure, not its crumbs
        rim = cv2.dilate(hard, np.ones((5, 5), np.uint8)) - hard
        rim = cv2.GaussianBlur(rim.astype(np.float32), (0, 0), 0.8)
        leaf[y0:y0 + ph, x0:x0 + pw] = np.maximum(leaf[y0:y0 + ph, x0:x0 + pw], rim)
        figm[y0:y0 + ph, x0:x0 + pw] = np.maximum(figm[y0:y0 + ph, x0:x0 + pw], k2)
        stars[y0:y0 + ph, x0:x0 + pw] *= (1 - np.clip(cv2.GaussianBlur(k2, (0, 0), 6) * 3, 0, 1))
    stars = np.maximum(stars, np.clip(leaf, 0, 1))
    alb = mix(alb, GOLD[None, None, :], stars); metal = np.maximum(metal, stars)
    # age: plaster tone, cracks, flaking to pale plaster, soot rising over the torch's place (the pillar axis at u 0.15 m)
    alb = alb * (0.62 + 0.42 * lum[..., None]) * (0.88 + 0.60 * fbm(Hh, W, 2.2, 61)[..., None])      # the field is blotched, not flat
    craze = (np.abs(fbm(Hh, W, 1.0, 62) - 0.5) < 0.014).astype(np.float32) * (fbm(Hh, W, 2.0, 63) > 0.42)
    craze = cv2.GaussianBlur(craze, (0, 0), 0.8)
    alb = alb * (1 - 0.7 * craze[..., None])
    fl = ((fbm(Hh, W, 1.15, 64) > 0.80) & (fbm(Hh, W, 2.0, 65) > 0.48)).astype(np.float32)
    # the figures wear as the wall does, and more: their paint lies thicker and flakes in scales, their leaf is rubbed
    fl = np.maximum(fl, ((fbm(Hh, W, 0.9, 68) > 0.66) & (figm > 0.3)).astype(np.float32))
    fl = cv2.GaussianBlur(fl, (0, 0), 1.0)
    rub = np.clip((fbm(Hh, W, 1.6, 69) - 0.35) * 2.2, 0, 1)
    alb = np.where((figm > 0.05)[..., None], alb * (0.74 + 0.26 * rub[..., None]), alb)
    alb = mix(alb, np.array([0.30, 0.27, 0.22], np.float32)[None, None, :] * (0.8 + 0.4 * lum[..., None]), fl * 0.75)
    metal = metal * (1 - fl) * (1 - craze)
    du = np.minimum(np.abs(U_m - 0.15), np.abs(U_m - 0.15 - D.WALL_TILE_L))
    soot = np.exp(-(du / 0.55) ** 2) * np.clip((Y_m - 2.3) / 1.2, 0, 1) * (0.55 + 0.45 * fbm(Hh, W, 2.0, 66))
    alb = alb * (1 - 0.82 * np.clip(soot, 0, 1)[..., None])
    # beside LOOK the field read too bright and too pure: an old, dusky paint (not metal: the gold leaf keeps its colour)
    grey = alb.mean(-1, keepdims=True); aged = (alb * 0.78 + grey * 0.22) * 0.96
    alb = mix(aged, alb, np.maximum(metal, figm * 0.5))       # the figures are dusked by half: old paint, not new
    # dust and sand lifted onto the foot of the wall
    foot = np.clip(1 - Y_m / (0.22 + 0.25 * fbm(Hh, W, 2.2, 67)), 0, 1)
    alb = mix(alb, np.array([0.66, 0.52, 0.33], np.float32)[None, None, :], foot * 0.8)
    # follow-up 9: the upper field's bright places stood at 5.27 times LOOK's p95 (measure_regions.py, upper walls): its gold leaf
    # mirrored the fires. In the blue field the leaf is worn thin (a third of the metal, deeper), and the field darkens upward.
    fld = (Y_m >= D.WALL_BAND_TOP) & (Y_m < D.WALL_FRIEZE)
    alb = np.where(fld[..., None], alb * (1 - 0.40 * np.clip(metal, 0, 1)[..., None]) * (0.94 * (1 - 0.30 * np.clip((Y_m - 2.4) / 2.0, 0, 1)))[..., None], alb)
    metal = np.where(fld, metal * 0.35, metal)
    rough = mix(np.clip(0.66 + 0.25 * rg, 0, 1), 0.30, metal)
    hgt = hm * 1.4 - craze * 2.0 - fl * 1.6
    save('wall_side', alb, normal_from_height(cv2.GaussianBlur(hgt, (0, 0), 1.0), 3.0), 1 - 0.35 * craze, rough, metal)


def paint_end_wall():
    W, Hh = 1024, 768
    ppm_u, ppm_v = W / D.HALL_W, Hh / D.HALL_H
    U_m = np.repeat((np.arange(W)[None, :] + 0.5) / ppm_u, Hh, 0); Y_m = np.repeat(((Hh - 1 - np.arange(Hh))[:, None] + 0.5) / ppm_v, W, 1)
    alb, metal, lum, hm, rg = wall_bands(Hh, W, ppm_v, D.HALL_H, U_m, Y_m, 6, 3.5)
    # a gold frame round the doorway
    X = U_m - D.HALL_W / 2; dw, dh = D.DOOR_END['width'] / 2, D.DOOR_END['height']
    fr = (np.abs(X) < dw + 0.22) & (Y_m < dh + 0.22) & ~((np.abs(X) < dw) & (Y_m < dh))
    alb[fr] = GOLD; metal[fr] = 1
    alb = alb * (0.60 + 0.42 * lum[..., None]) * (0.85 + 0.3 * fbm(Hh, W, 2.2, 71)[..., None])
    rough = mix(np.clip(0.66 + 0.25 * rg, 0, 1), 0.30, metal)
    save('end_wall', alb, normal_from_height(cv2.GaussianBlur(hm, (0, 0), 1.0), 3.0), np.ones((Hh, W), np.float32), rough, metal)


def paint_beam():
    Wb = 1024; ppm_u = Wb / D.BEAM_TILE_L
    # follow-up 6, by measure_regions.py: the soffits among the fires stood at 1.99 times LOOK's median (0.0688 against 0.0346)
    alb, rg, hh = stone(Wb, Wb, ppm_u, (0.136, 0.106, 0.093), 8)      # follow-up 15: a shade down ((0.146, 0.114, 0.100) stood at 1.2 to 1.6 of LOOK's luminance under the tenth landing; the inner faces keep theirs by 1.16)
    #     # follow-up 13: lighter and less red ((0.138, 0.093, 0.080) before: the soffits read [62, 24, 13] against LOOK's [80, 42, 23]; the audit's median of the map (37, 26, 21));      # follow-up 10: 0.80 (0.62 stood at 0.31 of LOOK's median under the audit's light)
    #      # follow-up 9: 0.62 of it: past the fires 2.17 times LOOK's, and the bounces are raised (1.32 there)       # follow-up 7: 0.79 of LOOK's median, hue 27 against 20 degrees: paler in red
    #       # the underside: dark stone in LOOK, not pale
    V = ((Wb - 1 - np.arange(Wb))[:, None] + 0.5) / Wb * np.ones((1, Wb)); U_m = (np.arange(Wb)[None, :] + 0.5) / ppm_u * np.ones((Wb, 1))
    metal = np.zeros((Wb, Wb), np.float32); rough = np.clip(0.78 + 0.18 * rg, 0, 1)
    face = V > 0.61
    y = np.clip((V - 0.62) / 0.38, 0, 1) * (D.CEIL_Y - D.BEAM_UNDER_Y)   # metres up the inner face
    lum, hm, rg2 = plaster(Wb, Wb, ppm_u, 9); lum = lum / lum.mean()
    f = np.zeros((Wb, Wb, 3), np.float32); fm = np.zeros((Wb, Wb), np.float32)
    # follow-up 6: the inner faces' p95 stood at 5 times LOOK's among the fires and 35 times past them: the gold lines
    # were mirrors of the lit hall. They are worn ochre paint now, no metal; the field a little deeper.
    OCHRE = GOLD * 0.38
    f[:] = DEEP * 0.72
    k = (y < 0.07); f[k] = OCHRE; fm[k] = 0
    k = (y >= 0.07) & (y < 0.12); f[k] = RED
    k = (y >= 0.86) & (y < 0.90); f[k] = RED
    k = (y >= 0.90); f[k] = OCHRE; fm[k] = 0
    # the uprights: gold-edged dark blue bars, one on each raised upright (pitch and width from dims)
    n = int(D.HALL_L / D.UPRIGHT_PITCH)
    off = (D.HALL_L - n * D.UPRIGHT_PITCH) / 2
    ph = ((U_m - off) / D.UPRIGHT_PITCH) % 1.0
    # 3.5 m is not a whole number of pitches: the paint is one flat blue-gold stripe set under the raised uprights
    bar = (y >= D.UPRIGHT_Y0) & (y < D.UPRIGHT_Y1)
    f[bar] = BLUE * 0.8
    k = bar & ((y < D.UPRIGHT_Y0 + 0.03) | (y > D.UPRIGHT_Y1 - 0.03)); f[k] = OCHRE; fm[k] = 0
    f = f * (0.62 + 0.42 * lum[..., None]) * 1.16      # follow-up 13: the inner faces a shade lighter (the audit's band under the ceiling stood 4 L* under LOOK's)
    alb = np.where(face[..., None], f, alb); metal = np.where(face, fm, metal)
    rough = np.where(face, mix(np.clip(0.66 + 0.25 * rg2, 0, 1), 0.3, fm), rough)
    hgt = np.where(face, hm * 1.2, hh * 1.5)
    save('beam', alb, normal_from_height(cv2.GaussianBlur(hgt, (0, 0), 1.0), 3.0), np.ones((Wb, Wb), np.float32), rough, metal)


def paint_metal(name, size, bronze_u_max):
    """Torch: bronze cone and bowl (u < bronze_u_max), iron arm. Holder: iron throughout (bronze_u_max 0)."""
    d = src('metal_plate_02', 'diff'); r = src('metal_plate_02', 'rough'); hm = src('metal_plate_02', 'disp')
    g = src('green_metal_rust', 'diff')
    a = tile(d, size, size, 2.0).mean(2); rr = tile(r, size, size, 2.0); hh = tile(hm, size, size, 2.0); rust = tile(g, size, size, 2.0).mean(2)
    U = (np.arange(size)[None, :] + 0.5) / size * np.ones((size, 1)); V = ((size - 1 - np.arange(size))[:, None] + 0.5) / size * np.ones((1, size))
    n = fbm(size, size, 1.8, 81)
    bronze = np.array([0.62, 0.40, 0.17], np.float32)[None, None, :] * (0.55 + 0.6 * (a / a.mean())[..., None]) * (0.8 + 0.4 * n[..., None])
    iron = np.array([0.20, 0.185, 0.17], np.float32)[None, None, :] * (0.6 + 0.6 * (a / a.mean())[..., None])
    iron = mix(iron, np.array([0.28, 0.14, 0.07], np.float32)[None, None, :], np.clip((rust / rust.mean() - 0.9) * 1.5, 0, 1) * 0.6)
    isb = U < bronze_u_max
    alb = np.where(isb[..., None], bronze, iron)
    # soot round the bowl's rim and inside it (the top of the cone's chart)
    soot = np.clip((V - 0.80) / 0.12, 0, 1) * isb
    alb = alb * (1 - 0.85 * soot[..., None])
    rough = np.where(isb, 0.38 + 0.25 * n, 0.62 + 0.3 * rr); rough = mix(rough, 0.95, soot)
    metal = np.where(isb, 1.0, 0.9) * (1 - 0.8 * soot)
    save(name, alb, normal_from_height(cv2.GaussianBlur(hh, (0, 0), 0.8), 4.0), np.ones((size, size), np.float32), rough, metal.astype(np.float32))


def paint_crack():
    s = 64
    alb = np.full((s, s, 3), 0.012, np.float32)
    nrm = np.zeros((s, s, 3), np.float32); nrm[...] = (0.5, 0.5, 1.0)
    save('ceiling_crack', alb, nrm, np.full((s, s), 0.3, np.float32), np.ones((s, s), np.float32), np.zeros((s, s), np.float32))


def paint_cobweb():
    """Two ragged sheets of old web side by side (left half, right half), with alpha: hung threads, cross threads,
    dusty torn film between them. Colour of pale dust. The top edge of the map is the line the web hangs from."""
    W, Hh, SS = 1024, 512, 2
    w, h = W * SS, Hh * SS
    rng = np.random.default_rng(SEED + 77)
    thr = Image.new('L', (w, h), 0); dr = ImageDraw.Draw(thr)
    film = Image.new('L', (w, h), 0); df = ImageDraw.Draw(film)
    for half in (0, 1):
        x0 = half * w // 2; hw = w // 2
        # the hanging lines: ropes of web from points along the top, each sagging to a point further on
        anchors = sorted(rng.uniform(0.03, 0.97, 9))
        ropes = []
        for i, a in enumerate(anchors):
            for _ in range(2):
                b = float(np.clip(a + rng.uniform(-0.5, 0.5), 0.02, 0.98)); depth = rng.uniform(0.25, 0.92) * h
                pts = []
                for t in np.linspace(0, 1, 40):
                    x = x0 + (a + (b - a) * t) * hw
                    y = 4 * depth * t * (1 - t) * (0.6 + 0.4 * t) + 0.02 * h
                    pts.append((x, y))
                ropes.append(pts)
                dr.line(pts, fill=int(rng.uniform(200, 255)), width=max(1, int(round(rng.uniform(0.8, 1.7) * SS))))   # follow-up 3: fine strands, not ropes
        # threads that fall straight from the ropes, with ragged ends
        for pts in ropes:
            for k in range(0, len(pts), 3):
                x, y = pts[k]; ln = rng.uniform(0.03, 0.16) * h
                if rng.uniform() < 0.50:
                    dr.line([(x, y), (x + rng.normal(0, 5) * SS, min(h * 0.97, y + ln))], fill=int(rng.uniform(90, 190)), width=max(1, int(round(rng.uniform(0.5, 1.2) * SS))))
        # two wheels of web between the ropes: spokes from a hub and sagging rings round it
        for _ in range(2):
            hx, hy = x0 + rng.uniform(0.25, 0.75) * hw, rng.uniform(0.18, 0.5) * h
            ns = int(rng.integers(9, 13)); rad = rng.uniform(0.22, 0.34) * hw
            angs = np.sort(rng.uniform(0, 2 * np.pi, ns)); lens = rad * rng.uniform(0.6, 1.25, ns)
            tips = [(hx + np.cos(a) * l, hy + np.sin(a) * l * 0.8) for a, l in zip(angs, lens)]
            for tpt in tips:
                dr.line([(hx, hy), tpt], fill=int(rng.uniform(100, 190)), width=max(1, int(round(rng.uniform(0.5, 1.0) * SS))))
            for ring in np.linspace(0.18, 0.95, 8):
                if rng.uniform() < 0.2:
                    continue
                for q in range(ns):
                    if rng.uniform() < 0.18:
                        continue                                    # torn
                    (ax, ay), (bx, by) = tips[q], tips[(q + 1) % ns]
                    a = (hx + (ax - hx) * ring, hy + (ay - hy) * ring); b = (hx + (bx - hx) * ring, hy + (by - hy) * ring)
                    mid = ((a[0] + b[0]) / 2 + (hx - (a[0] + b[0]) / 2) * 0.12, (a[1] + b[1]) / 2 + (hy - (a[1] + b[1]) / 2) * 0.12)
                    dr.line([a, mid, b], fill=int(rng.uniform(70, 150)), width=1)
        # the dusty film between neighbouring ropes
        for i in range(len(ropes) - 1):
            if rng.uniform() < 0.8:
                a, b = ropes[i], ropes[i + 1]
                df.polygon(a + b[::-1], fill=int(rng.uniform(120, 220)))
    t = np.asarray(thr).astype(np.float32) / 255; f = np.asarray(film).astype(np.float32) / 255
    t = np.maximum(t, cv2.GaussianBlur(t, (0, 0), 1.0 * SS) * 0.20)
    holes = fbm(h, w, 1.5, 78); fine = fbm(h, w, 0.9, 79)
    f = cv2.GaussianBlur(f, (0, 0), 3.0 * SS) * np.clip((holes - 0.42) * 5, 0, 1) * (0.55 + 0.45 * fine)
    alpha = np.clip(np.maximum(t * (0.50 + 0.25 * fine), f * 0.20), 0, 1)      # veils one sees through
    V = (np.arange(h) / h)[:, None]; Ux = ((np.arange(w) % (w // 2)) / (w // 2))[None, :]
    alpha *= np.clip((1 - V) / 0.10, 0, 1) * np.clip(Ux / 0.03, 0, 1) * np.clip((1 - Ux) / 0.03, 0, 1)     # nothing at the borders
    col = np.array([0.40, 0.355, 0.30], np.float32)[None, None, :] * (0.8 + 0.3 * fine[..., None])   # grey-brown: it takes the torches' light as stone does
    rgba = np.dstack([col, alpha])
    os.makedirs(OUT, exist_ok=True)
    def u8(a):
        return (np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)
    Image.fromarray(u8(down(rgba, SS)), 'RGBA').save(os.path.join(OUT, 'cobweb_albedo.png'), optimize=True)
    flat = np.zeros((Hh, W, 3), np.float32); flat[..., 0] = 0.5; flat[..., 1] = 0.5; flat[..., 2] = 1.0
    Image.fromarray(flat_small(u8(flat))).save(os.path.join(OUT, 'cobweb_normal.png'), optimize=True)
    orm = np.zeros((Hh, W, 3), np.float32); orm[..., 0] = 1.0; orm[..., 1] = 1.0
    Image.fromarray(flat_small(u8(orm))).save(os.path.join(OUT, 'cobweb_orm.png'), optimize=True)
    print('painted cobweb', W, 'x', Hh, 'cover', round(float((alpha > 0.1).mean()), 3))


PAINTERS = {'cobweb': paint_cobweb, 'pillar': paint_pillar, 'plinth': paint_plinth, 'floor': paint_floor, 'ceiling': paint_ceiling, 'wall_side': paint_wall,
            'end_wall': paint_end_wall, 'beam': paint_beam, 'torch': lambda: paint_metal('torch', 512, 0.60),
            'torch_holder': lambda: paint_metal('torch_holder', 256, 0.0), 'ceiling_crack': paint_crack}
try:
    import extras_paint as XP
    PAINTERS.update(XP.painters(sys.modules[__name__]))
except ImportError:
    pass

if __name__ == '__main__':
    want = sys.argv[1:] or list(PAINTERS)
    for k in want:
        PAINTERS[k]()
