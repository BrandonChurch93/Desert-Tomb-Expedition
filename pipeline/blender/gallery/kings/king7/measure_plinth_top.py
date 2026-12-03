"""King 7, round 13: the slanted stripes on the top of his plinth ("Plinth, right 1"), found by measure for the architecture's
builder. Reads only; changes nothing of the hall. No line is drawn.

python3 measure_plinth_top.py

The plinth's part (placement.json) and its glb are read; the triangles of its top face (normal up) give the top's rectangle in
the first coordinates (the maps) and in the second (the baked light, through the placing's lightmapRect). Each map's cut of the
top is read; its light, less its own blur, goes through a 2D Fourier transform; given: the strongest wave's share of the
energy, its pitch (metres across the top) and the slant of its stripes against the top's long edge (degrees).
"""
import json
import os
import sys

import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from measure_foot_front_glb import REPO, read_glb  # noqa: E402

A = os.path.join(REPO, "public/assets/gallery/architecture")


def wave(cut, size_m):
    g = cut.astype(np.float64)
    if g.ndim == 3:
        g = g[..., :3].mean(axis=2)
    h, w = g.shape
    if h < 8 or w < 8:
        return None
    g = g - g.mean()
    win = np.outer(np.hanning(h), np.hanning(w))
    F = np.abs(np.fft.fftshift(np.fft.fft2(g * win))) ** 2
    fy, fx = np.fft.fftshift(np.fft.fftfreq(h)), np.fft.fftshift(np.fft.fftfreq(w))
    FX, FY = np.meshgrid(fx * w / size_m[0], fy * h / size_m[1])   # waves per metre along the top's two edges
    R = np.hypot(FX, FY)
    F[R < 2.0] = 0.0                                               # nothing broader than half a metre
    i = int(np.argmax(F))
    px, py = FX.ravel()[i], FY.ravel()[i]
    return {"share_of_energy": round(float(F.ravel()[i] * 2 / max(F.sum(), 1e-12)), 4), "pitch_m": round(float(1.0 / np.hypot(px, py)), 4),
            "stripes_slant_deg_from_first_edge": round(float(np.degrees(np.arctan2(px, -py)) % 180.0), 1),
            "sd_over_mean": round(float(g.std() / max(cut.mean(), 1e-9)), 4), "cut_px": [w, h]}


def main():
    pl = json.load(open(os.path.join(A, "placement.json")))
    lay = json.load(open(os.path.join(REPO, "world/layout.json")))
    cands = [p for p in pl["placements"] if "plinth" in str(p.get("part", ""))]
    def pos_of(p):
        for k in ("position", "centre", "center", "at"):
            if k in p:
                return np.array(p[k], dtype=float)
        return None
    target = np.array([3.45, -3.15, -75.4])
    best = min(cands, key=lambda p: np.linalg.norm((pos_of(p) if pos_of(p) is not None else target + 99) - target) if pos_of(p) is not None else 99)
    out = {"placing": {k: v for k, v in best.items() if not isinstance(v, (dict,)) or k == "lightmapRect"}}
    part = pl["parts"][best["part"]]
    prims, _ = read_glb(os.path.join(A, part["glb"]))
    g = prims[0]
    P, N, U0, I = g["POSITION"], g["NORMAL"], g["TEXCOORD_0"], g["idx"]
    U1 = g.get("TEXCOORD_1")
    top = [t for t in I if N[t].mean(axis=0)[1] > 0.9 and P[t][:, 1].min() > P[:, 1].max() - 1e-3]
    vs = np.unique(np.array(top).ravel())
    ext = P[vs].max(axis=0) - P[vs].min(axis=0)
    out["top"] = {"triangles": len(top), "size_m_xz": [round(float(ext[0]), 3), round(float(ext[2]), 3)], "uv0_min": U0[vs].min(axis=0).round(4).tolist(), "uv0_max": U0[vs].max(axis=0).round(4).tolist()}
    # which image axis runs along the top's x: from the vertices
    du = U0[vs][:, 0].max() - U0[vs][:, 0].min()
    xs_along_u = abs(np.corrcoef(P[vs][:, 0], U0[vs][:, 0])[0, 1]) > 0.5
    size0 = (ext[0], ext[2]) if xs_along_u else (ext[2], ext[0])
    out["top"]["u_runs_along"] = "x" if xs_along_u else "z"
    for name in ("albedo", "normal", "orm"):
        im = np.asarray(Image.open(os.path.join(A, "maps", f"{part['mapsOf']}_{name}.png")).convert("RGB"), dtype=np.float64) / 255.0
        h, w = im.shape[:2]
        u0, v0 = U0[vs].min(axis=0)
        u1, v1 = U0[vs].max(axis=0)
        cut = im[int(round(v0 * h)):int(round(v1 * h)), int(round(u0 * w)):int(round(u1 * w))]
        chans = {"albedo": {"light": cut.mean(axis=2)}, "normal": {"x": cut[..., 0], "y": cut[..., 1]}, "orm": {"occlusion": cut[..., 0], "roughness": cut[..., 1]}}[name]
        out[name] = {k: wave(c, size0) for k, c in chans.items()}
    if U1 is not None and "lightmapRect" in best:
        x, y, w_, h_ = best["lightmapRect"]
        out["top"]["uv1_min"], out["top"]["uv1_max"] = U1[vs].min(axis=0).round(4).tolist(), U1[vs].max(axis=0).round(4).tolist()
        xs1 = abs(np.corrcoef(P[vs][:, 0], U1[vs][:, 0])[0, 1]) > 0.5
        size1 = (ext[0], ext[2]) if xs1 else (ext[2], ext[0])
        for f in sorted(os.listdir(os.path.join(A, "lightmaps"))):
            if not f.endswith(".png"):
                continue
            im = np.asarray(Image.open(os.path.join(A, "lightmaps", f)).convert("RGBA"), dtype=np.float64) / 255.0
            H_, W_ = im.shape[:2]
            a0, b0 = U1[vs].min(axis=0)
            a1, b1 = U1[vs].max(axis=0)
            # the placing's rectangle in the sheet (v up), the chart's coordinates inside it
            c0, c1 = (x + a0 * w_) * W_, (x + a1 * w_) * W_
            r0, r1 = (1.0 - (y + b1 * h_)) * H_, (1.0 - (y + b0 * h_)) * H_
            cut = im[int(round(r0)):int(round(r1)), int(round(c0)):int(round(c1))]
            # one channel a torch (lightmaps.json: packed4_pow4)
            out[f] = {"texel_m": round(float(size1[0] / max(cut.shape[1], 1)), 4)} | {"rgba"[c]: {"mean": round(float(cut[..., c].mean()), 4), "wave": wave(cut[..., c], size1)} for c in range(4) if cut[..., c].mean() > 0.02}
    print(json.dumps(out, indent=1))


if __name__ == "__main__":
    main()
