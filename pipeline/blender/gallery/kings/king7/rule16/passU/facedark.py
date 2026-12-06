"""pass U, point 1: what darkened the face between pass S (S14) and pass T (T31), by code, no picture.
For each kept asset folder: the face's vertices of the glb (0.815 to 0.900 of the height, within 0.045 H of the mid line, on the
front half), and at them: the albedo's L* (texel at the vertex's uv), the ORM's occlusion (red), the fires' baked light where
present, and the normal's share toward the front. usage: facedark.py <pubdir> [<pubdir> ...]"""
import sys, json, numpy as np
from PIL import Image
sys.path.insert(0, "/home/user/workspace/dte/out/work/king7_r16")
import glbio
def lab_L(rgb):
    c = rgb / 255.0; lin = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    Y = lin @ np.array([0.2126, 0.7152, 0.0722]); return np.where(Y > 0.008856, 116 * np.cbrt(Y) - 16, 903.3 * Y)
def samp(img, uv):
    h, w = img.shape[:2]; x = np.clip((uv[:, 0] % 1.0) * w, 0, w - 1).astype(int); y = np.clip((uv[:, 1] % 1.0) * h, 0, h - 1).astype(int); return img[y, x]
for d in sys.argv[1:]:
    j, a = glbio.load(d + "/king7.glb"); pr = j["meshes"][0]["primitives"][0]; at = pr["attributes"]
    P = a[at["POSITION"]].astype(float); N = a[at["NORMAL"]].astype(float); UV = a[at["TEXCOORD_0"]].astype(float)
    y0 = P[:, 1].min(); Hh = 3.5 if P[:, 1].max() - y0 > 3.0 else (P[:, 1].max() - y0) / 0.999
    zf = (P[:, 1] - y0) / Hh
    hd = (zf > 0.83) & (zf < 0.90)
    # which horizontal axis is the front: the one along which the head band is narrower? take the nose: the head's farthest point at 0.855 H
    row = (np.abs(zf - 0.857) < 0.004)
    ext = [(P[row, k].max() - P[row, k].min()) for k in (0, 2)]
    ax_lat = 0 if True else 2
    # the ears stand along the lateral axis: breadth with ears > depth; test both
    cands = []
    for fa, la in ((0, 2), (2, 0)):
        c_l = 0.5 * (P[hd, la].min() + P[hd, la].max())
        for s in (-1, 1):
            # the nose: a narrow tip. how many of the row's vertices lie within 0.004 H of the extreme along s*fa and near the mid line
            e = (s * P[row, fa]).max(); tipm = row & (s * P[:, fa] > e - 0.004 * Hh)
            cands.append((np.abs(P[tipm, la] - c_l).max() / Hh, fa, la, s, c_l))
    cands.sort(); _, fa, la, s, c_l = cands[0]
    lat = np.abs(P[:, la] - c_l) / Hh
    fwd = s * N[:, fa]
    for name, m in (("face (0.815-0.900 H, within 0.045 H)", (zf > 0.815) & (zf < 0.900) & (lat < 0.045) & (fwd > -0.2)),
                    ("cheeks (0.840-0.872 H, 0.016-0.045 H beside)", (zf > 0.840) & (zf < 0.872) & (lat > 0.016) & (lat < 0.045) & (fwd > -0.2)),
                    ("orbits (0.874-0.890 H, 0.008-0.036 H beside)", (zf > 0.874) & (zf < 0.890) & (lat > 0.008) & (lat < 0.036) & (fwd > -0.2)),
                    ("forehead (0.892-0.905 H, within 0.03 H)", (zf > 0.892) & (zf < 0.905) & (lat < 0.03) & (fwd > -0.2)),
                    ("lower face (0.815-0.840 H, within 0.04 H)", (zf > 0.815) & (zf < 0.840) & (lat < 0.040) & (fwd > -0.2))):
        alb = np.asarray(Image.open(d + "/king7_albedo.png").convert("RGB")).astype(float)
        orm = np.asarray(Image.open(d + "/king7_orm.png").convert("RGB")).astype(float)
        nrm = np.asarray(Image.open(d + "/king7_normal.png").convert("RGB")).astype(float)
        A = samp(alb, UV[m]); O = samp(orm, UV[m]); NM = samp(nrm, UV[m])
        L = lab_L(A)
        print("%s | %s: n %d | albedo L* 10/50/90 %.1f %.1f %.1f, mean rgb %s | occlusion (ORM red) 10/50/90 %.0f %.0f %.0f | rough (green) median %.0f | normal toward the front 10/50/90 %.2f %.2f %.2f; share under 0.5: %.1f %% | normal map's blue median %.0f" % (
            d.split("/")[-1], name, int(m.sum()), *np.percentile(L, [10, 50, 90]), np.round(A.mean(0)).astype(int).tolist(), *np.percentile(O[:, 0], [10, 50, 90]), np.median(O[:, 1]),
            *np.percentile(fwd[m], [10, 50, 90]), 100 * (fwd[m] < 0.5).mean(), np.median(NM[:, 2])))
    print("  front axis %d sign %d; fires:" % (fa, s), end=" ")
    for f in ("king7_fires_left2.png", "king7_fires_right2.png"):
        try:
            im = np.asarray(Image.open(d + "/" + f).convert("RGB")).astype(float); mm = (zf > 0.815) & (zf < 0.900) & (lat < 0.045) & (fwd > -0.2)
            F = samp(im, UV[mm]); print(f, im.shape, "face median %s mean %s" % (np.median(F, 0).tolist(), np.round(F.mean(0), 1).tolist()), end="; ")
        except Exception as e: print(f, "not read", e, end="; ")
    print()
