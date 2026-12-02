# World Map for Brandon: one strip of the whole walk from above, from the final layout JSON. No grid, no rulers, no stop or camera marks.
# Texts are placed by trying places in order; each must stay 6 px clear of every other text, every path line, every wall and thing, and every leader line. Counted again at the end.
import json, os, math
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.abspath(HERE + "/../.."); SH = OUT + "/planning/world-layout-sheets"
L = json.load(open(OUT + "/planning/Desert Tomb Expedition - World Layout.json"))
def font(sz, bold=False): return ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf" % ("-Bold" if bold else ""), sz)
Z0, Z1, X0, X1, PPM = 66, -114, -7, 32, 21
T = 185; OX, OY = 30, 715 + T; MW, MH = (Z0 - Z1) * PPM, (X1 - X0) * PPM
def PX(x, z): return (OX + (Z0 - z) * PPM, OY + (x - X0) * PPM)
RED, BLUE, INK = (205, 35, 28), (20, 90, 200), (25, 25, 25); RW, BW, BOFF, MARGIN = 9, 7, 10, 6
S = Image.new("RGB", (3840, 2160), "white"); d = ImageDraw.Draw(S)
a_ = Image.open(HERE + "/renders/bmap-A-0-0.png").convert("RGB"); b_ = Image.open(HERE + "/renders/bmap-A-1-0.png").convert("RGB"); S.paste(a_, (OX, OY)); S.paste(b_, (OX + a_.width, OY))
# ---- geometry for the check
def convex_hit(P, Q):
    for poly in (P, Q):
        for i in range(len(poly)):
            (x1, y1), (x2, y2) = poly[i], poly[(i + 1) % len(poly)]; nx, ny = y2 - y1, x1 - x2
            if nx == 0 and ny == 0: continue
            pa = [nx * x + ny * y for x, y in P]; qa = [nx * x + ny * y for x, y in Q]
            if max(pa) < min(qa) or max(qa) < min(pa): return False
    return True
def rect(b, m=0): return [(b[0] - m, b[1] - m), (b[2] + m, b[1] - m), (b[2] + m, b[3] + m), (b[0] - m, b[3] + m)]
def clip(poly):   # keep only the part inside the strip, since nothing is drawn outside it
    for ax, lim, keep_less in ((0, OX, False), (0, OX + MW, True), (1, OY, False), (1, OY + MH, True)):
        out = []
        for i in range(len(poly)):
            p, q = poly[i], poly[(i + 1) % len(poly)]; pi = (p[ax] <= lim) if keep_less else (p[ax] >= lim); qi = (q[ax] <= lim) if keep_less else (q[ax] >= lim)
            if pi: out.append(p)
            if pi != qi: t = (lim - p[ax]) / (q[ax] - p[ax]); out.append((p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t))
        poly = out
        if len(poly) < 3: return None
    return poly
solids = []; sand = None
for a in L["areas"]:
    if a["id"] == "9": continue
    for s in a["solids"]:
        if s["kind"] in ("void", "ceiling") or s.get("overhead"): continue
        th = math.radians(s.get("turn_y_deg") or 0); c = s["centre"]; hx, hz = s["size"][0] / 2, s["size"][2] / 2
        if s.get("shape") == "cylinder": poly = [PX(c[0] + hx * math.cos(k * math.pi / 8), c[2] + hx * math.sin(k * math.pi / 8)) for k in range(16)]
        else: poly = [PX(c[0] + lx * math.cos(th) + lz * math.sin(th), c[2] - lx * math.sin(th) + lz * math.cos(th)) for lx, lz in ((-hx, -hz), (hx, -hz), (hx, hz), (-hx, hz))]
        if s["name"].startswith("Open sand"): sand = poly
        if s["kind"] != "floor":
            cp = clip(poly)
            if cp: solids.append((cp, a["id"] + ": " + s["name"]))
def inside_convex(p, poly):
    sg = None
    for i in range(len(poly)):
        (x1, y1), (x2, y2) = poly[i], poly[(i + 1) % len(poly)]; cr = (x2 - x1) * (p[1] - y1) - (y2 - y1) * (p[0] - x1)
        if cr != 0:
            if sg is None: sg = cr > 0
            elif (cr > 0) != sg: return False
    return True
# ---- the two paths
segs = []   # (a, b, half width, name)
def dashed(a, b, col, wd, on=26, off=16):
    Ln = math.dist(a, b); t = 0.0
    while t < Ln:
        t2 = min(t + on, Ln); d.line([(a[0] + (b[0] - a[0]) * t / Ln, a[1] + (b[1] - a[1]) * t / Ln), (a[0] + (b[0] - a[0]) * t2 / Ln, a[1] + (b[1] - a[1]) * t2 / Ln)], fill=col, width=wd); t += on + off
inL = outL = 0.0; start = None
for a in L["areas"]:
    if a["id"] == "9": continue
    pts = [PX(q["p"][0], q["p"][2]) for q in a["path"]]; inL += sum(math.dist(a["path"][i]["p"], a["path"][i + 1]["p"]) for i in range(len(pts) - 1))
    if start is None: start = pts[0]
    d.line(pts, fill=RED, width=RW, joint="curve")
    for k in range(len(pts) - 1): segs.append((pts[k], pts[k + 1], RW / 2, "way in"))
for a in L["areas"]:
    if a["id"] != "9": continue
    pts = [(p[0], p[1] + BOFF) for p in (PX(q["p"][0], q["p"][2]) for q in a["path"])]; outL = sum(math.dist(a["path"][i]["p"], a["path"][i + 1]["p"]) for i in range(len(pts) - 1))
    for k in range(len(pts) - 1): dashed(pts[k], pts[k + 1], BLUE, BW); segs.append((pts[k], pts[k + 1], BW / 2, "way out"))
# ---- texts
texts = []; leaders = []; fails = []
def tsize(t, f): l, tp, r, b = f.getbbox(t); return r - l, b - tp, l, tp
HGAP = 48
def clear(box, lead=None, on_sand=False, me=None):
    R6 = rect(box, MARGIN); RW_ = [(box[0] - HGAP, box[1] - MARGIN), (box[2] + HGAP, box[1] - MARGIN), (box[2] + HGAP, box[3] + MARGIN), (box[0] - HGAP, box[3] + MARGIN)]
    if box[0] < 20 or box[1] < 20 or box[2] > 3820 or box[3] > 2140: return "off sheet"
    for t in texts:
        if t[1] != me and convex_hit(RW_, rect(t[0])): return "text " + t[1]
    for (p, q, hw, nm) in segs:
        if convex_hit(rect(box, MARGIN + hw), [p, q]): return "path " + nm
    for (poly, nm) in solids:
        if convex_hit(R6, poly): return "solid " + nm
    for (p, q, nm) in leaders:
        if nm != me and convex_hit(rect(box, MARGIN + 2), [p, q]): return "leader " + nm
    if lead:
        for t in texts:
            if t[1] != me and convex_hit(rect(t[0], MARGIN + 2), list(lead)): return "own leader on text " + t[1]
    if on_sand and not all(inside_convex(c, sand) for c in rect(box, MARGIN)): return "not on sand"
    return None
def draw(box, t, f, col=INK): w, h, l, tp = tsize(t, f); d.text((box[0] - l, box[1] - tp), t, font=f, fill=col); texts.append((box, t))
def lead_to(box, anchor): return ((min(max(anchor[0], box[0] + 20), box[2] - 20), box[3] + 4 if anchor[1] > box[3] else box[1] - 4), anchor)
def band(t, f, cx, rows, anchor=None):
    w, h, _, _ = tsize(t, f)
    for k in range(0, 60):
        for sg in ((1,) if k == 0 else (-1, 1)):
            for y in rows:
                x = min(max(cx + sg * k * 20 - w / 2, 30), 3810 - w); box = (x, y, x + w, y + h); ld = lead_to(box, anchor) if anchor else None
                if clear(box, ld) is None:
                    if ld: d.line(ld, fill="white", width=7); d.line(ld, fill=(45, 45, 45), width=3); leaders.append((ld[0], ld[1], t))
                    draw(box, t, f); return box
    fails.append(t); return None
def free(t, f, anchor, on_sand=True, dirs=(180, 135, 225, 90, 270, 45, 315, 0)):
    w, h, _, _ = tsize(t, f)
    for rad in range(14, 420, 12):
        for ang in dirs:
            ca, sa = math.cos(math.radians(ang)), math.sin(math.radians(ang)); cx = anchor[0] + ca * (rad + w / 2); cy = anchor[1] - sa * (rad + h / 2); box = (cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2)
            if clear(box, None, on_sand) is None: draw(box, t, f); return box
    fails.append(t); return None
F = font(44); FB = font(44, True); FT = font(68, True)
tb = (30, 25 + T); w, h, _, _ = tsize("Desert Tomb Expedition - World Map", FT); draw((tb[0], tb[1], tb[0] + w, tb[1] + h), "Desert Tomb Expedition - World Map", FT)
sub = f"The way in is {inL:.0f} metres. The way out is {outL:.0f} metres."; w, h, _, _ = tsize(sub, F); draw((30, 125 + T, 30 + w, 125 + T + h), sub, F)
AR = {a["id"]: a for a in L["areas"]}
def bz(i): b = AR[i]["bounds"]; return (b["min"][2] + b["max"][2]) / 2
TOP = [OY - 75, OY - 150]; BOT = [OY + 410, OY + 480, OY + 550]
tf = PX(-2.5, 0.9); band("The tomb front", FB, tf[0], TOP, tf)
sc = next(s for s in AR["8"]["solids"] if "arcophagus" in s["name"]); sa = PX(sc["centre"][0] + sc["size"][0] / 2, sc["centre"][2]); band("The sarcophagus", FB, sa[0], BOT, sa)
for i, top, anch in (("2", True, PX(-1.25, 16)), ("4", True, None), ("6", True, None), ("8", True, None), ("3", False, None), ("4a", False, None), ("5", False, None), ("7", False, None)):
    b = AR[i]["bounds"]; an = anch or PX(b["min"][0] if top else b["max"][0], bz(i)); band(f"{i} {AR[i]['name']}", F, an[0], TOP if top else BOT, an)
b1 = AR["1"]["bounds"]; an = PX(b1["max"][0], bz("1")); band(f"1 {AR['1']['name']}", F, an[0], [OY + MH + 22], (an[0], OY + MH - 4))
free("Start", FB, start)
tent = next(s for s in AR["1"]["solids"] if s["name"].startswith("Canvas ridge tent")); free("The camp", FB, PX(tent["centre"][0], tent["centre"][2]), dirs=(90, 45, 135, 0, 180, 270))
# ---- scale bar and legend, in the blank part of the strip below the tomb
sx, sy = OX + 1750, OY + 690
d.rectangle([sx, sy, sx + 10 * PPM, sy + 10], fill=INK); d.rectangle([sx, sy - 14, sx + 3, sy + 24], fill=INK); d.rectangle([sx + 10 * PPM - 3, sy - 14, sx + 10 * PPM, sy + 24], fill=INK)
w, h, _, _ = tsize("10 m", F); draw((sx + 105 - w / 2, sy - 34 - h, sx + 105 + w / 2, sy - 34), "10 m", F)
sandcol = S.getpixel(tuple(int(v) for v in PX(8, 42))); lx, ly = OX + 2300, OY + 590
for k, (t, kind) in enumerate((("The way in", "in"), (f"The way out ({AR['9']['id']} {AR['9']['name']})", "out"), ("Open sand", "sand"))):
    y = ly + k * 78; w, h, _, _ = tsize(t, F)
    if kind == "in": d.line([(lx, y + 20), (lx + 150, y + 20)], fill=RED, width=RW)
    elif kind == "out": dashed((lx, y + 20), (lx + 150, y + 20), BLUE, BW)
    else: d.rectangle([lx, y, lx + 150, y + 40], fill=sandcol, outline=(120, 110, 90))
    draw((lx + 185, y + 20 - h / 2, lx + 185 + w, y + 20 + h / 2), t, F)
# ---- the count, done again from scratch over every text
res = {"texts": len(texts), "path_segments": len(segs), "solids_tested": len(solids), "leaders": len(leaders), "margin_px": MARGIN, "text_text": 0, "text_path": 0, "text_solid": 0, "text_leader": 0, "texts_not_placed": len(fails), "off_sheet": 0}
for i, (box, t) in enumerate(texts):
    res["text_text"] += sum(1 for j in range(i + 1, len(texts)) if convex_hit(rect(box, MARGIN), rect(texts[j][0])))
    res["text_path"] += sum(1 for (p, q, hw, nm) in segs if convex_hit(rect(box, MARGIN + hw), [p, q]))
    res["text_solid"] += sum(1 for (poly, nm) in solids if convex_hit(rect(box, MARGIN), poly))
    res["text_leader"] += sum(1 for (p, q, nm) in leaders if nm != t and convex_hit(rect(box, MARGIN + 2), [p, q]))
    res["off_sheet"] += int(box[0] < 0 or box[1] < 0 or box[2] > 3840 or box[3] > 2160)
gaps = []
for i in range(len(texts)):
    for j in range(i + 1, len(texts)):
        A, B = texts[i][0], texts[j][0]; dx = max(A[0] - B[2], B[0] - A[2], 0); dy = max(A[1] - B[3], B[1] - A[3], 0); gaps.append(round(math.hypot(dx, dy)))
res["smallest_gap_between_two_texts_px"] = min(gaps)
res["cap_height_px"] = {"names and legend (44)": tsize("H", F)[1], "bold labels (44)": tsize("H", FB)[1], "title (68)": tsize("H", FT)[1]}
p = f"{SH}/Desert Tomb Expedition - World Map - 3840x2160.jpg"; S.save(p, quality=92); json.dump({"result": res, "texts": [(t, [round(v) for v in b]) for b, t in texts], "not_placed": fails}, open(HERE + "/map-check.json", "w"), indent=1)
print(res); print("not placed", fails); [print(t, [round(v) for v in b]) for b, t in texts]
