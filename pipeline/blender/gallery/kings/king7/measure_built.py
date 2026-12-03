"""King 7: the table, sheet against built. Measured from the mesh by code.

Reads the triangles the build wrote (`out/work/king7/geom.npz`, king-local metres, +X = sheet right, z = 0 at
the soles), fills the front outline as a mask in memory at the sheet's own scale (H = 1223 px) and reads the same
rows the sheet was read at. No mark is drawn on any picture; the mask is never saved as a picture.

Run: python3 pipeline/blender/gallery/kings/king7/measure_built.py
Writes BUILT_TABLE.md beside itself.
"""
import json
import os

import numpy as np
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", "..", "..", "..", ".."))
WORK = os.path.join(REPO, "out", "work", "king7")
H = 3.5
PX = 1223  # the sheet's H in pixels


def main():
    sheet = json.load(open(os.path.join(HERE, "sheet_measure.json")))
    TH, TW = sheet["heights_frac_H"], sheet["widths_frac_H"]
    g = np.load(os.path.join(WORK, "geom.npz"))
    V, T = g["verts"], g["tris"]
    lm = json.load(open(os.path.join(WORK, "built_landmarks.json")))
    Wpx, Hpx = PX, int(PX * 1.06)
    im = Image.new("L", (Wpx, Hpx), 0)
    dr = ImageDraw.Draw(im)
    X = V[:, 0] / H * PX + Wpx / 2
    Y = Hpx - 20 - V[:, 2] / H * PX
    for a, b, c in T:
        dr.polygon([(X[a], Y[a]), (X[b], Y[b]), (X[c], Y[c])], fill=255)
    m = np.asarray(im) > 0

    def row(f):
        r = int(round(Hpx - 20 - f * PX))
        xs = np.where(m[r])[0]
        return ((xs.min() - Wpx / 2) / PX, (xs.max() - Wpx / 2) / PX) if len(xs) else (0.0, 0.0)

    def width(f):
        a, b = row(f)
        return b - a

    def wmax(f0, f1):
        return max(width(f) for f in np.arange(f0, f1, 0.002))

    def wmin(f0, f1):
        return min(width(f) for f in np.arange(f0, f1, 0.002))

    # shoulders and elbows by the sheet's own rules (measure_sheet.py), run on the built outline: the shoulder's top is the first
    # filled row in the columns 6 % of the arm span inside each outer edge; the elbows' row is the widest row above the step in.
    def frac(r):
        return (Hpx - 20 - r) / PX

    filled = [np.where(m[r])[0] for r in range(Hpx)]
    lefts = np.array([xs.min() if len(xs) else Wpx for xs in filled])
    rights = np.array([xs.max() if len(xs) else 0 for xs in filled])
    wpx = np.where(rights > lefts, rights - lefts, 0).astype(float)
    r0, r1 = int(Hpx - 20 - 0.80 * PX), int(Hpx - 20 - 0.45 * PX)
    lmin, rmax = lefts[r0:r1].min(), rights[r0:r1].max()
    span = rmax - lmin + 1
    sh_rows = [int(np.where(m[r0 - 40:r1, c])[0][0]) + r0 - 40 for c in (lmin + int(0.06 * span), rmax - int(0.06 * span))]
    sh_r = int(round(sum(sh_rows) / 2))
    ws = np.convolve(wpx, np.ones(5) / 5, mode="same")
    step_r = max(range(sh_r + int(0.08 * PX), int(Hpx - 20 - 0.40 * PX)), key=lambda r: ws[r] - ws[r + 8]) + 4
    wide_r = max(range(sh_r, step_r), key=lambda r: wpx[r])

    top = V[:, 2].max() / H
    bt = lm["blade_tips"]
    hrows = [
        ("crown top (horn tips)", TH["crown top (horn tips)"], top),
        ("ring top", TH["ring top"], lm["ring_t"] / H),
        ("crown base (ring bottom)", TH["crown base (ring bottom)"], lm["ring_b"] / H),
        ("eyes", TH["eyes"], lm["eyes_z"][0] / H),
        ("chin", TH["chin"], lm["Z_CHIN"] / H),
        ("blade tip, sheet right", TH["blade tip, sheet right"], max(bt["r"][2], bt["l"][2]) / H),
        ("blade tip, sheet left", TH["blade tip, sheet left"], min(bt["r"][2], bt["l"][2]) / H),
        ("collar top", TH["collar top"], lm["collar_top_z"] / H),
        ("collar bottom (front)", TH["collar bottom (beside the band)"], lm["collar_bot_z"] / H),
        ("shoulders (top of the arm), the sheet's rule on the outline", TH["shoulders (top of the arm)"], frac(sh_r)),
        ("wrists (crossing, mid)", TH["wrists (crossing, mid)"], float(np.mean(lm["wrist_z"])) / H),
        ("elbows (widest row), the sheet's rule on the outline", TH["elbows (widest row)"], frac(wide_r)),
        ("elbows (outline steps in), the sheet's rule on the outline", TH["elbows (outline steps in)"], frac(step_r)),
        ("hem", TH["hem"], lm.get("hem_z", 0) / H),
    ]
    wrows = [
        ("shoulders", TW["shoulders"], wmax(0.69, 0.735)),
        ("elbows (widest)", TW["elbows (widest)"], wmax(0.50, 0.62)),
        ("head at ears", TW["head at ears"], wmax(0.84, 0.89)),
        ("jaw", TW["jaw"], width(0.82)),
        ("neck", TW["neck"], wmin(0.775, 0.805)),
        ("crown at base (ring)", TW["crown at base (ring)"], wmax(lm["ring_b"] / H + 0.002, lm["ring_t"] / H - 0.002)),
        ("cap dome at mid height", TW["cap dome at mid height"], width(0.5 * (TH["ring top"] + TH["cap dome top"]))),
        ("crown at top (horn span)", TW["crown at top (horn span)"], wmax(0.975, 0.997)),
        ("collar reach", TW["collar reach"], lm["collar_w"] / H),
        ("robe at hips (widest below elbows)", TW["robe at hips (widest below elbows)"], wmax(0.40, 0.53)),
        ("robe at 0.30 H", TW["robe at 0.30 H"], width(0.30)),
        ("robe at hem", TW["robe at hem"], width(TH["hem"] + 0.01)),
        ("feet block", TW["feet block"], wmax(0.01, 0.10)),
        ("blade tips apart", TW["blade tips apart"], abs(bt["r"][0] - bt["l"][0]) / H),
    ]
    # outline: both edges, every 0.005 H, sheet against built
    dl, dr_ = [], []
    for f, a, b in sheet["outline_frac_H"]:
        ba, bb = row(f)
        dl.append(ba - a)
        dr_.append(bb - b)
    d = np.abs(np.array(dl + dr_))
    worst = sorted(((abs(x), f[0], "left") for x, f in zip(dl, sheet["outline_frac_H"])), reverse=True)[:1] + sorted(((abs(x), f[0], "right") for x, f in zip(dr_, sheet["outline_frac_H"])), reverse=True)[:1]
    out = ["# King 7: sheet against built, measured from the mesh by code", "",
           f"Made by `measure_built.py` from the build's triangles ({len(T)}). Fractions of H = 3.5 m.", "",
           "| Height | sheet | built | built minus sheet |", "|---|---|---|---|"]
    for n, s, b in hrows:
        out.append(f"| {n} | {s:.3f} | {b:.3f} | {b - s:+.3f} |")
    out += ["", f"Until round 7 the shoulder and elbow rows compared unlike things (the highest arm vertex, {lm.get('shoulder_top_z', 0) / H:.3f} H, and the elbow "
            f"joints, {float(np.mean(lm['elbow_z'])) / H:.3f} H, against the sheet's outline rows). The ring's rows are the sheet's at the outline; the build "
            "sets the band by the rows at the face's axis (the sheet is seen from below the head), so the band stands higher here.", ""]
    out += ["", "| Width | sheet | built | built minus sheet |", "|---|---|---|---|"]
    for n, s, b in wrows:
        out.append(f"| {n} | {s:.3f} | {b:.3f} | {b - s:+.3f} |")
    out += ["", f"Outline, both edges every 0.005 H ({len(d)} readings): mean gap {d.mean():.4f} H, 90 % under {np.percentile(d, 90):.4f} H, "
            f"largest {d.max():.4f} H (" + "; ".join(f"{w:.3f} H at {f:.3f} H, sheet {s}" for w, f, s in worst) + ").", ""]
    # the foot block, row by row: the sheet's edges (sheet_feet.json) against the mesh's
    feet = json.load(open(os.path.join(HERE, "sheet_feet.json")))
    out += ["| Foot block, height | sheet left | built left | sheet right | built right | sheet width | built width |", "|---|---|---|---|---|---|---|"]
    gaps = []
    for f, a, b, wd in feet["rows"]:
        ba, bb = row(f)
        gaps += [abs(ba - a), abs(bb - b)]
        out.append(f"| {f:.3f} | {a:+.4f} | {ba:+.4f} | {b:+.4f} | {bb:+.4f} | {wd:.4f} | {bb - ba:.4f} |")
    yv = V[:, 1][V[:, 2] < 0.10 * H]
    out += ["", f"Foot block edges, {len(gaps)} readings: mean gap {np.mean(gaps):.4f} H, largest {np.max(gaps):.4f} H. "
            f"The mesh's block stands {(lm.get('robe_front_y_hem', 0.0) - float(yv.min())) / H:.3f} H before the hem's front (the sheet is a front view and gives no depth).", ""]
    open(os.path.join(HERE, "BUILT_TABLE.md"), "w").write("\n".join(out))
    # the face: the sheet's numbers (measure_face.py) against the mesh's (face_measure in build_king7.py)
    sf = json.load(open(os.path.join(HERE, "sheet_face.json")))
    bf = lm.get("face", {})
    fo = ["# King 7: the face, sheet against mesh, measured by code", "",
          "Fractions of H. Sheet: `measure_face.py` (`sheet_face.json`). Mesh: `face_measure` in `build_king7.py`, by rays cast at the head from the front.", "",
          "| Measure | sheet | mesh | mesh minus sheet |", "|---|---|---|---|"]
    pairs = [("face width at the cheekbones", "face width at the cheekbones"), ("brow to chin", "brow to chin"), ("eye spacing (centre to centre)", "eye spacing (centre to centre)"),
             ("lid line height", "lid line height"), ("nose length (brow to nose base)", "nose length (brow to nose base)"), ("mouth width", "mouth width"),
             ("ear height", "ear height"), ("ear top", "ear top"), ("ear bottom", "ear bottom"), ("head width at the ears", "head width at the ears"), ("jaw", "jaw width just above the chin")]
    for ks, kb in pairs:
        if ks in sf and kb in bf:
            fo.append(f"| {ks} | {sf[ks]:.4f} | {bf[kb]:.4f} | {bf[kb] - sf[ks]:+.4f} |")
    fo += ["", f"Eye width: the sheet's lid line (its dark run) is {sf['eye width (lit side)']:.4f} H on the lit side and {sf['eye width (shaded side)']:.4f} H on the shaded side; "
           f"the mesh's closed lid is {bf.get('eye width', 0):.4f} H wide and {bf.get('lid height', 0):.4f} H high where it shows. The two are not the same thing: the lid is wider than its line.",
           "", f"Nose width: the sheet's is {sf['nose width']:.4f} H (the shadow under the nose). The mesh's is {bf.get('nose width', 0):.4f} H across the wings at half depth "
           "(where the skin has fallen back half way from the nose's ridge to the cheek 0.026 H off the mid line; the widest of six rows from the nose's base up). "
           "The two rules are of unlike kinds, so the two numbers are near each other and not the same measure. By the same rule the mesh stood at 0.0320 H "
           "before round 8's narrowing. A shadow cast by code on the mesh was tried first and gave 0.007 to 0.060 H by the light's angle: not sound.", ""]
    open(os.path.join(HERE, "FACE.md"), "w").write("\n".join(fo))
    print("\n".join(fo))
    print("\n".join(out))
    # where the outline is off, in bands of 0.05 H
    fs = np.array([f[0] for f in sheet["outline_frac_H"]])
    for lo in np.arange(0, 1.0, 0.05):
        k = (fs >= lo) & (fs < lo + 0.05)
        print(f"  {lo:.2f}-{lo + 0.05:.2f}: left {np.mean(np.array(dl)[k]):+.3f} right {np.mean(np.array(dr_)[k]):+.3f}")


if __name__ == "__main__":
    main()
