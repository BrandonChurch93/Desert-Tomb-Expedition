# World Map, second version: two strips at 31 px a metre, from the final layout JSON. No grid, no rulers, no stop or camera marks, no sizes.
# Names sit in bands over or under their own area. Every text is placed by trying places in order and must stay clear of every other text
# (48 px sideways, 42 px up and down), and 6 px clear of every path line, wall, thing and pointer. All counted again from scratch at the end.
import json, os, math
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.abspath(HERE + "/../.."); SH = OUT + "/planning/world-layout-sheets"
L = json.load(open(OUT + "/planning/Desert Tomb Expedition - World Layout.json")); AR = {a["id"]: a for a in L["areas"]}
def font(sz, bold=False): return ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf" % ("-Bold" if bold else ""), sz)
PPM = 31
STR = {"T": dict(z0=66, z1=-54.2, x0=-6.5, x1=28, ox=30, oy=310, tiles=["bmap2-T-0-0.png", "bmap2-T-1-0.png"]), "B": dict(z0=-53.2, z1=-113.6, x0=-5.6, x1=5.6, ox=0, oy=1540, tiles=["bmap2-B-0-0.png"])}
for st in STR.values(): st["w"] = round((st["z0"] - st["z1"]) * PPM); st["h"] = round((st["x1"] - st["x0"]) * PPM)
STR["B"]["ox"] = 3810 - STR["B"]["w"]
def PX(k, x, z): st = STR[k]; return (st["ox"] + (st["z0"] - z) * PPM, st["oy"] + (x - st["x0"]) * PPM)
def R(k): st = STR[k]; return (st["ox"], st["oy"], st["ox"] + st["w"], st["oy"] + st["h"])
RED, BLUE, INK = (205, 35, 28), (20, 90, 200), (25, 25, 25); RW, BW, BOFF, MARGIN, HGAP, VGAP, TT = 10, 8, 13, 12, 48, 42, 40
S = Image.new("RGB", (3840, 2160), "white"); d = ImageDraw.Draw(S)
for k, st in STR.items():
    x = st["ox"]
    for t in st["tiles"]: im = Image.open(HERE + "/renders/" + t).convert("RGB"); S.paste(im, (x, st["oy"])); x += im.width
def convex_hit(P, Q):
    for poly in (P, Q):
        for i in range(len(poly)):
            (x1, y1), (x2, y2) = poly[i], poly[(i + 1) % len(poly)]; nx, ny = y2 - y1, x1 - x2
            if nx == 0 and ny == 0: continue
            pa = [nx * x + ny * y for x, y in P]; qa = [nx * x + ny * y for x, y in Q]
            if max(pa) < min(qa) or max(qa) < min(pa): return False
    return True
def rect(b, mx=0, my=None): my = mx if my is None else my; return [(b[0] - mx, b[1] - my), (b[2] + mx, b[1] - my), (b[2] + mx, b[3] + my), (b[0] - mx, b[3] + my)]
def clip_poly(poly, r):
    for ax, lim, less in ((0, r[0], False), (0, r[2], True), (1, r[1], False), (1, r[3], True)):
        out = []
        for i in range(len(poly)):
            p, q = poly[i], poly[(i + 1) % len(poly)]; pi = (p[ax] <= lim) if less else (p[ax] >= lim); qi = (q[ax] <= lim) if less else (q[ax] >= lim)
            if pi: out.append(p)
            if pi != qi: t = (lim - p[ax]) / (q[ax] - p[ax]); out.append((p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t))
        poly = out
        if len(poly) < 3: return None
    return poly
def clip_seg(a, b, r):
    t0, t1 = 0.0, 1.0; dx, dy = b[0] - a[0], b[1] - a[1]
    for p, q in ((-dx, a[0] - r[0]), (dx, r[2] - a[0]), (-dy, a[1] - r[1]), (dy, r[3] - a[1])):
        if p == 0:
            if q < 0: return None
        else:
            t = q / p
            if p < 0: t0 = max(t0, t)
            else: t1 = min(t1, t)
    if t0 >= t1: return None
    return ((a[0] + dx * t0, a[1] + dy * t0), (a[0] + dx * t1, a[1] + dy * t1))
def inside_convex(p, poly):
    sg = None
    for i in range(len(poly)):
        (x1, y1), (x2, y2) = poly[i], poly[(i + 1) % len(poly)]; cr = (x2 - x1) * (p[1] - y1) - (y2 - y1) * (p[0] - x1)
        if cr != 0:
            if sg is None: sg = cr > 0
            elif (cr > 0) != sg: return False
    return True
# ---- walls and things, per strip, cut to the strip
solids = []; sand = None; floors = []
for k in STR:
    for a in L["areas"]:
        if a["id"] == "9": continue
        for s in a["solids"]:
            if s["kind"] in ("void", "ceiling") or s.get("overhead"): continue
            th = math.radians(s.get("turn_y_deg") or 0); c = s["centre"]; hx, hz = s["size"][0] / 2, s["size"][2] / 2
            if s.get("shape") == "cylinder": poly = [PX(k, c[0] + hx * math.cos(i * math.pi / 8), c[2] + hx * math.sin(i * math.pi / 8)) for i in range(16)]
            else: poly = [PX(k, c[0] + lx * math.cos(th) + lz * math.sin(th), c[2] - lx * math.sin(th) + lz * math.cos(th)) for lx, lz in ((-hx, -hz), (hx, -hz), (hx, hz), (-hx, hz))]
            cp = clip_poly(poly, R(k))
            if k == "T" and s["name"].startswith("Open sand"): sand = cp
            if s["kind"] != "floor" and cp: solids.append((cp, a["id"], s["name"]))
            if s["kind"] == "floor" and cp and not s["name"].startswith("Open sand"): floors.append(cp)
# ---- the two paths, per strip, cut to the strip
segs = []
def dashed(a, b, col, wd, on=30, off=18):
    Ln = math.dist(a, b); t = 0.0
    while t < Ln:
        t2 = min(t + on, Ln); d.line([(a[0] + (b[0] - a[0]) * t / Ln, a[1] + (b[1] - a[1]) * t / Ln), (a[0] + (b[0] - a[0]) * t2 / Ln, a[1] + (b[1] - a[1]) * t2 / Ln)], fill=col, width=wd); t += on + off
inL = outL = 0.0
for a in L["areas"]:
    n = sum(math.dist(a["path"][i]["p"], a["path"][i + 1]["p"]) for i in range(len(a["path"]) - 1))
    if a["id"] == "9": outL += n
    else: inL += n
for k in STR:
    for a in L["areas"]:
        if a["id"] == "9": continue
        pts = [PX(k, q["p"][0], q["p"][2]) for q in a["path"]]
        for i in range(len(pts) - 1):
            c = clip_seg(pts[i], pts[i + 1], R(k))
            if c: d.line(c, fill=RED, width=RW); segs.append((c[0], c[1], RW / 2, "way in"))
        for p in pts[1:-1]:
            if R(k)[0] + 6 < p[0] < R(k)[2] - 6 and R(k)[1] + 6 < p[1] < R(k)[3] - 6: d.ellipse([p[0] - RW / 2 + 0.5, p[1] - RW / 2 + 0.5, p[0] + RW / 2 - 0.5, p[1] + RW / 2 - 0.5], fill=RED)
    for a in L["areas"]:
        if a["id"] != "9": continue
        pts = [(p[0], p[1] + BOFF) for p in (PX(k, q["p"][0], q["p"][2]) for q in a["path"])]
        for i in range(len(pts) - 1):
            c = clip_seg(pts[i], pts[i + 1], R(k))
            if c: dashed(c[0], c[1], BLUE, BW); segs.append((c[0], c[1], BW / 2, "way out"))
start = PX("T", AR["1"]["path"][0]["p"][0], AR["1"]["path"][0]["p"][2])
# ---- texts
texts = []; leaders = []; fails = []   # texts: (box, text, area id or None)
def tsize(t, f): l, tp, r, b = f.getbbox(t); return r - l, b - tp, l, tp
def lead_bad(ld, aid):
    for (poly, sid, nm) in solids:
        if sid != aid and convex_hit(list(ld), poly): return "pointer crosses area " + sid
    for (p, q, nm, _) in leaders:
        if convex_hit(rect((min(ld[0][0], ld[1][0]), min(ld[0][1], ld[1][1]), max(ld[0][0], ld[1][0]), max(ld[0][1], ld[1][1])), 4), [p, q]): return "pointer crosses pointer"
    for t in texts:
        if convex_hit(rect(t[0], MARGIN + 2), list(ld)): return "pointer on text"
    return None
def clear(box, lead=None, aid=None, on_sand=False):
    if box[0] < 24 or box[1] < 24 or box[2] > 3816 or box[3] > 2136: return "off sheet"
    for t in texts:
        if convex_hit(rect(box, HGAP, VGAP), rect(t[0])): return "text " + t[1]
    for (p, q, hw, nm) in segs:
        if convex_hit(rect(box, MARGIN + hw), [p, q]): return "path"
    for (poly, sid, nm) in solids:
        if convex_hit(rect(box, MARGIN), poly): return "solid " + nm
    for (p, q, nm, _) in leaders:
        if convex_hit(rect(box, MARGIN + 2), [p, q]): return "pointer"
    if lead and lead_bad(lead, aid): return lead_bad(lead, aid)
    if on_sand and not all(inside_convex(c, sand) for c in rect(box, MARGIN)): return "not on sand"
    return None
def draw(box, t, f, aid=None): w, h, l, tp = tsize(t, f); d.text((box[0] - l, box[1] - tp), t, font=f, fill=INK); texts.append((box, t, aid))
def band(t, f, cx, rows, anchor=None, aid=None, lo=30, hi=3810):
    w, h, _, _ = tsize(t, f)
    for kk in range(0, 40):
        for sg in ((1,) if kk == 0 else (-1, 1)):
            for y in rows:
                x = min(max(cx + sg * kk * 20 - w / 2, lo), hi - w); box = (x, y, x + w, y + h); ld = None
                if anchor:
                    lx = min(max(anchor[0], box[0] + 20), box[2] - 20); ld = ((lx, box[3] + 6 if anchor[1] > box[3] else box[1] - 6), (lx, anchor[1]))
                if clear(box, ld, aid) is None:
                    if ld: d.line(ld, fill=(45, 45, 45), width=3); leaders.append((ld[0], ld[1], t, aid))
                    draw(box, t, f, aid); return box
    fails.append(t); return None
def free(t, f, anchor, on_sand=True, dirs=(180, 135, 225, 90, 270, 45, 315, 0)):
    w, h, _, _ = tsize(t, f)
    for rad in range(16, 500, 12):
        for ang in dirs:
            ca, sa = math.cos(math.radians(ang)), math.sin(math.radians(ang)); cx = anchor[0] + ca * (rad + w / 2); cy = anchor[1] - sa * (rad + h / 2); box = (cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2)
            if clear(box, None, None, on_sand) is None: draw(box, t, f); return box
    fails.append(t); return None
F = font(44); FB = font(44, True); FT = font(68, True)
w, h, _, _ = tsize("Desert Tomb Expedition - World Map", FT); draw((30, 30, 30 + w, 30 + h), "Desert Tomb Expedition - World Map", FT)
sub = f"The way in is {inL:.0f} metres. The way out is {outL:.0f} metres."; w, h, _, _ = tsize(sub, F); draw((30, 140, 30 + w, 140 + h), sub, F)
def bz(i): b = AR[i]["bounds"]; return (b["min"][2] + b["max"][2]) / 2
def nm(i): return f"{i} {AR[i]['name']}"
T, B = STR["T"], STR["B"]; TA = [T["oy"] - 72]; BA = [B["oy"] - 72]; BB = [B["oy"] + B["h"] + 34, B["oy"] + B["h"] + 120]
# top strip, names above: 1 and 2 with no pointer (a pointer would cross the cliff); 3 and 4 with a short upright pointer over blank paper
band(nm("1"), F, PX("T", 0, 46)[0], TA, None, "1"); band(nm("2"), F, PX("T", 0, 12)[0], TA, None, "2")
for i in ("3", "4"): band(nm(i), F, PX("T", 0, bz(i))[0], TA, PX("T", AR[i]["bounds"]["min"][0], bz(i)), i)
tb = max(p[1] for poly, sid, _ in solids if sid == "4a" for p in poly if p[1] < T["oy"] + T["h"] and p[0] < T["ox"] + T["w"] and poly[0][1] < B["oy"] - 200)
band(nm("4a"), F, PX("T", 0, bz("4a"))[0], [tb + 40, tb + 125], (PX("T", 0, bz("4a"))[0], tb + 2), "4a")
# bottom strip: 5, 7, 8 above; 6 and The sarcophagus below
for i in ("5", "7", "8"): band(nm(i), F, PX("B", 0, bz(i))[0], BA, PX("B", AR[i]["bounds"]["min"][0], bz(i)), i, lo=B["ox"])
band(nm("6"), F, PX("B", 0, bz("6"))[0], BB, PX("B", AR["6"]["bounds"]["max"][0], bz("6")), "6", lo=B["ox"])
sc = next(s for s in AR["8"]["solids"] if "arcophagus" in s["name"]); band("The sarcophagus", FB, PX("B", 0, sc["centre"][2])[0], BB, PX("B", sc["centre"][0] + sc["size"][0] / 2, sc["centre"][2]), "8", lo=B["ox"])
free("Start", FB, start)
tent = next(s for s in AR["1"]["solids"] if s["name"].startswith("Canvas ridge tent")); free("The camp", FB, PX("T", tent["centre"][0], tent["centre"][2]), dirs=(90, 45, 135, 0, 180, 270))
# the shaft: only if it sits cleanly beside the bridge
# the shaft: bold, on blank paper under room 5, left of "6 The key room", with one thin pointer up into the shaft beside the bridge
sha = PX("B", 1.9, -58.15); shaft = False   # pointer ends in the open shaft between blades 1 and 2, beside the bridge
for rows in ([BB[0]], [BB[1]]):
    n0 = len(fails)
    if band("The shaft", FB, sha[0] - 70, rows, sha, "5"): shaft = True; break
    del fails[n0:]
if not shaft: fails.append("The shaft")
# cues at the break between the strips
# "continues below": in the blank band between the strips, right-aligned with the right end of the hall, half way between the 4a name and the names over the bottom strip
w, h, _, _ = tsize("continues below", F); y4a = max(b[3] for b, t, _ in texts if t.startswith("4a ")); y8 = min(b[1] for b, t, _ in texts if t[:2] in ("5 ", "7 ", "8 ")); cy = (y4a + y8) / 2; kbox = (T["ox"] + T["w"] - w, cy - h / 2, T["ox"] + T["w"], cy + h / 2)
if clear(kbox) is None: draw(kbox, "continues below", F)
else: fails.append("continues below")
w, h, _, _ = tsize("continued", F); cy = PX("B", 0, 0)[1]; cbox = (B["ox"] - 40 - w, cy - h / 2, B["ox"] - 40, cy + h / 2)
if clear(cbox) is None: draw(cbox, "continued", F)
else: fails.append("continued")
# ---- scale bar and legend, on blank paper under the top strip, left
sx, sy = 1100, 1700; bl = 10 * PPM
d.rectangle([sx, sy, sx + bl, sy + 10], fill=INK); d.rectangle([sx, sy - 14, sx + 3, sy + 24], fill=INK); d.rectangle([sx + bl - 3, sy - 14, sx + bl, sy + 24], fill=INK)
w, h, _, _ = tsize("10 m", F); draw((sx + bl / 2 - w / 2, sy - 40 - h, sx + bl / 2 + w / 2, sy - 40), "10 m", F)
sandcol = S.getpixel(tuple(int(v) for v in PX("T", 8, 42))); rockcol = S.getpixel(tuple(int(v) for v in PX("T", 8, 16))); lx, ly = 60, 1560
for i, (t, kind) in enumerate((("The way in", "in"), (f"The way out ({nm('9')})", "out"), ("Open sand", sandcol), ("Rock", rockcol))):
    y = ly + i * 92; w, h, _, _ = tsize(t, F)
    if kind == "in": d.line([(lx, y + 20), (lx + 160, y + 20)], fill=RED, width=RW)
    elif kind == "out": dashed((lx, y + 20), (lx + 160, y + 20), BLUE, BW)
    else: d.rectangle([lx, y, lx + 160, y + 40], fill=kind, outline=(110, 100, 85))
    draw((lx + 200, y + 20 - h / 2, lx + 200 + w, y + 20 + h / 2), t, F)
# ---- the count, done again from scratch
res = {"texts": len(texts), "path_segments": len(segs), "solids_tested": len(solids), "pointers": len(leaders), "margin_text_to_line_or_thing_px": MARGIN, "margin_text_to_text_px": TT, "room_floors_tested": len(floors), "text_text": 0, "text_path": 0, "text_solid": 0, "text_pointer": 0, "pointer_pointer": 0, "pointer_other_area": 0, "pointer_text": 0, "texts_not_placed": len(fails), "off_sheet": 0}
gaps = []
for i, (box, t, aid) in enumerate(texts):
    res["text_text"] += sum(1 for j in range(i + 1, len(texts)) if convex_hit(rect(box, TT), rect(texts[j][0])))
    res["text_on_room_floor"] = res.get("text_on_room_floor", 0) + sum(1 for poly in floors if convex_hit(rect(box), poly))
    res["text_path"] += sum(1 for (p, q, hw, nm_) in segs if convex_hit(rect(box, MARGIN + hw), [p, q]))
    res["text_solid"] += sum(1 for (poly, sid, nm_) in solids if convex_hit(rect(box, MARGIN), poly))
    res["text_pointer"] += sum(1 for (p, q, nm_, _) in leaders if nm_ != t and convex_hit(rect(box, MARGIN + 2), [p, q]))
    res["off_sheet"] += int(box[0] < 0 or box[1] < 0 or box[2] > 3840 or box[3] > 2160)
    for j in range(i + 1, len(texts)):
        A_, B_ = box, texts[j][0]; gaps.append((round(math.hypot(max(A_[0] - B_[2], B_[0] - A_[2], 0), max(A_[1] - B_[3], B_[1] - A_[3], 0))), t, texts[j][1]))
for i, (p, q, nm_, aid) in enumerate(leaders):
    res["pointer_other_area"] += sum(1 for (poly, sid, _) in solids if sid != aid and convex_hit([p, q], poly))
    res["pointer_pointer"] += sum(1 for j in range(i + 1, len(leaders)) if convex_hit(rect((min(p[0], q[0]), min(p[1], q[1]), max(p[0], q[0]), max(p[1], q[1])), 4), [leaders[j][0], leaders[j][1]]))
    res["pointer_text"] += sum(1 for (box, t, _) in texts if t != nm_ and convex_hit(rect(box, MARGIN), [p, q]))
def bb_apart(p, q, a_, b_, m): return max(p[0], q[0]) + m < min(a_[0], b_[0]) or max(a_[0], b_[0]) + m < min(p[0], q[0]) or max(p[1], q[1]) + m < min(a_[1], b_[1]) or max(a_[1], b_[1]) + m < min(p[1], q[1])
res["pointer_path"] = sum(1 for (p, q, nm_, aid) in leaders for (a_, b_, hw, _) in segs if not bb_apart(p, q, a_, b_, hw + 2) and convex_hit([p, q], [a_, b_]))   # two segments in one line but apart are not a hit
res["smallest_gap_between_two_texts_px"] = min(gaps)[0]; res["smallest_gap_pair"] = min(gaps)[1:]; res["the_shaft_placed"] = shaft
res["cap_height_px"] = {"names, labels, legend (44)": min(tsize("H", F)[1], tsize("H", FB)[1]), "title (68)": tsize("H", FT)[1]}
p = f"{SH}/Desert Tomb Expedition - World Map - 3840x2160.jpg"; S.save(p, quality=92); json.dump({"result": res, "texts": [(t, [round(v) for v in b]) for b, t, _ in texts], "not_placed": fails}, open(HERE + "/map-check.json", "w"), indent=1)
print(res); print("not placed", fails); [print(t, [round(v) for v in b]) for b, t, _ in texts]
