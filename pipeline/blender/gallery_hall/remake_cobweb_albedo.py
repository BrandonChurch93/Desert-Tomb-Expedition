"""Kept remake script for public/assets/gallery/architecture/maps/cobweb_albedo.png (Dec 14, 2026 remake).

Pure procedural 1024x512 RGBA web sheet (two ragged hanging webs side by side with spokes, sagging rings,
cross threads, and torn dusty veil film). Deterministic across runs.
"""
import os, sys, numpy as np, cv2
from PIL import Image, ImageDraw
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import remake_maps_util as U


def generate():
    W, Hh, SS = 1024, 512, 2
    w, h = W * SS, Hh * SS
    rng = np.random.default_rng(U.SEED + 77)
    thr = Image.new('L', (w, h), 0)
    dr = ImageDraw.Draw(thr)
    film = Image.new('L', (w, h), 0)
    df = ImageDraw.Draw(film)
    for half in (0, 1):
        x0 = half * w // 2
        hw = w // 2
        anchors = sorted(rng.uniform(0.03, 0.97, 9))
        ropes = []
        for a in anchors:
            for _ in range(2):
                b = float(np.clip(a + rng.uniform(-0.5, 0.5), 0.02, 0.98))
                depth = rng.uniform(0.25, 0.92) * h
                pts = []
                for t in np.linspace(0, 1, 40):
                    x = x0 + (a + (b - a) * t) * hw
                    y = 4.0 * depth * t * (1.0 - t) * (0.6 + 0.4 * t) + 0.02 * h
                    pts.append((x, y))
                ropes.append(pts)
                dr.line(pts, fill=int(rng.uniform(200, 255)), width=max(1, int(round(rng.uniform(0.8, 1.7) * SS))))
        for pts in ropes:
            for k in range(0, len(pts), 3):
                x, y = pts[k]
                ln = rng.uniform(0.03, 0.16) * h
                if rng.uniform() < 0.50:
                    dr.line([(x, y), (x + rng.normal(0, 5) * SS, min(h * 0.97, y + ln))],
                            fill=int(rng.uniform(90, 190)), width=max(1, int(round(rng.uniform(0.5, 1.2) * SS))))
        for _ in range(2):
            hx = x0 + rng.uniform(0.25, 0.75) * hw
            hy = rng.uniform(0.18, 0.50) * h
            ns = int(rng.integers(9, 13))
            rad = rng.uniform(0.22, 0.34) * hw
            angs = np.sort(rng.uniform(0, 2 * np.pi, ns))
            lens = rad * rng.uniform(0.6, 1.25, ns)
            tips = [(hx + np.cos(a) * l, hy + np.sin(a) * l * 0.8) for a, l in zip(angs, lens)]
            for tpt in tips:
                dr.line([(hx, hy), tpt], fill=int(rng.uniform(100, 190)), width=max(1, int(round(rng.uniform(0.5, 1.0) * SS))))
            for ring in np.linspace(0.18, 0.95, 8):
                if rng.uniform() < 0.2:
                    continue
                for q in range(ns):
                    if rng.uniform() < 0.18:
                        continue
                    (ax, ay), (bx, by) = tips[q], tips[(q + 1) % ns]
                    pa = (hx + (ax - hx) * ring, hy + (ay - hy) * ring)
                    pb = (hx + (bx - hx) * ring, hy + (by - hy) * ring)
                    mid = ((pa[0] + pb[0]) / 2 + (hx - (pa[0] + pb[0]) / 2) * 0.12,
                           (pa[1] + pb[1]) / 2 + (hy - (pa[1] + pb[1]) / 2) * 0.12)
                    dr.line([pa, mid, pb], fill=int(rng.uniform(70, 150)), width=1)
        for i in range(len(ropes) - 1):
            if rng.uniform() < 0.8:
                a, b = ropes[i], ropes[i + 1]
                df.polygon(a + b[::-1], fill=int(rng.uniform(120, 220)))
    t = np.asarray(thr).astype(np.float32) / 255.0
    f = np.asarray(film).astype(np.float32) / 255.0
    t = np.maximum(t, cv2.GaussianBlur(t, (0, 0), 1.0 * SS) * 0.20)
    holes = U.fbm(h, w, 1.5, 78)
    fine = U.fbm(h, w, 0.9, 79)
    f = cv2.GaussianBlur(f, (0, 0), 3.0 * SS) * np.clip((holes - 0.42) * 5.0, 0.0, 1.0) * (0.55 + 0.45 * fine)
    alpha = np.clip(np.maximum(t * (0.50 + 0.25 * fine), f * 0.20), 0.0, 1.0)
    V = (np.arange(h) / h)[:, None]
    Ux = ((np.arange(w) % (w // 2)) / (w // 2))[None, :]
    alpha *= np.clip((1.0 - V) / 0.10, 0.0, 1.0) * np.clip(Ux / 0.03, 0.0, 1.0) * np.clip((1.0 - Ux) / 0.03, 0.0, 1.0)
    col = np.array([0.40, 0.355, 0.30], np.float32)[None, None, :] * (0.8 + 0.3 * fine[..., None])
    rgba = np.dstack([col, alpha])
    return U.u8(U.down(rgba, SS))


if __name__ == '__main__':
    out = U.parse_out('cobweb_albedo.png')
    arr = generate()
    nb, sha = U.write_deterministic_png(arr, out)
    print(f'cobweb_albedo -> {out} bytes={nb} sha256={sha}')
