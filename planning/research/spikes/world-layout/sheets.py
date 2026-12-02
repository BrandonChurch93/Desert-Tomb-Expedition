# Third pass: the Plan and Section sheets at 3840x2160. No grid: rulers with ticks in the outside margins only.
# Every text and every marker is placed through one list of boxes; a label may not touch another label or a marker. The overlap count is checked at the end.
import json, os, glob, math, textwrap, sys
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.abspath(HERE + "/../.."); SH = OUT + "/planning/world-layout-sheets"
L = json.load(open(OUT + "/planning/Desert Tomb Expedition - World Layout.json"))
def font(sz, bold=False): return ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf" % ("-Bold" if bold else ""), sz)
RED, BLUE, GREEN, PURPLE, INK = (200, 40, 30), (22, 104, 199), (10, 107, 45), (122, 31, 162), (20, 20, 20)
def hit(a, b): return a[0] < b[2] and b[0] < a[2] and a[1] < b[3] and b[1] < a[3]
def make(kind, ppm, strips, title, legend, legend_at):
    plan = kind == "plan"
    S = Image.new("RGB", (3840, 2160), "white"); d = ImageDraw.Draw(S)
    labels = []; markers = []; fails = []
    def tbox(x, y, t, f): l, tp, r, b = f.getbbox(t); return (x, y, x + (r - l) + 6, y + (b - tp) + 6), (x + 3 - l, y + 3 - tp)
    def put(x, y, t, f, col, what, halo=True):
        box, at = tbox(x, y, t, f); d.text(at, t, font=f, fill=col, stroke_width=2 if halo else 0, stroke_fill="white"); labels.append((box, what + ": " + t)); return box
    put(40, 16, title, font(34, True), INK, "title", False)
    OX = 110; y0s = 150
    for (n, z0, z1, v0, v1) in strips:
        w = round((z0 - z1) * ppm); h = round((v1 - v0) * ppm); oy = y0s
        X = lambda z: OX + (z0 - z) * ppm
        Y = (lambda v: oy + (v - v0) * ppm) if plan else (lambda v: oy + (v1 - v) * ppm)
        # the grey drawing, stitched from tiles
        tiles = sorted(glob.glob(f"{HERE}/renders/b{kind}-{n}-*.png")); nz = 1 + max(int(os.path.basename(t).split("-")[2]) for t in tiles); nv = 1 + max(int(os.path.basename(t).split("-")[3].split(".")[0]) for t in tiles)
        for i in range(nz):
            for j in range(nv):
                im = Image.open(f"{HERE}/renders/b{kind}-{n}-{i}-{j}.png").convert("RGB"); S.paste(im, (OX + i * (w // nz), oy + j * (h // nv)))
        strip = (OX, oy, OX + w, oy + h)
        lay = Image.new("RGBA", (w, h), (0, 0, 0, 0)); ld = ImageDraw.Draw(lay)   # everything drawn inside the strip goes on this layer, so it is clipped to the strip
        def lp(p): return (p[0] - OX, p[1] - oy)
        def dashed(a, b, col, wd, on=12, off=8):
            Ln = math.dist(a, b); t = 0.0
            while t < Ln:
                t2 = min(t + on, Ln); ld.line([lp((a[0] + (b[0] - a[0]) * t / Ln, a[1] + (b[1] - a[1]) * t / Ln)), lp((a[0] + (b[0] - a[0]) * t2 / Ln, a[1] + (b[1] - a[1]) * t2 / Ln))], fill=col, width=wd); t += on + off
        def inside(p): return strip[0] + 4 <= p[0] <= strip[2] - 4 and strip[1] + 4 <= p[1] <= strip[3] - 4
        # area bounds (plan), dashed
        if plan:
            for a in L["areas"]:
                if a["id"] == "9": continue
                b = a["bounds"]; c = [(X(b["max"][2]), Y(b["min"][0])), (X(b["min"][2]), Y(b["min"][0])), (X(b["min"][2]), Y(b["max"][0])), (X(b["max"][2]), Y(b["max"][0]))]
                for k in range(4): dashed(c[k], c[(k + 1) % 4], (70, 70, 70, 255), 1, 7, 6)
        # paths
        def PT(q, esc): return (X(q["p"][2]), Y(q["p"][0]) if plan else Y(q["p"][1] + (0.25 if esc else 0)))
        pend = []   # (anchor, text, font, colour, what)
        for a in L["areas"]:
            esc = a["id"] == "9"; pts = [PT(q, esc) for q in a["path"]]
            for k in range(len(pts) - 1):
                if esc: dashed(pts[k], pts[k + 1], BLUE + (255,), 3)
                else: ld.line([lp(pts[k]), lp(pts[k + 1])], fill=RED + (255,), width=4)
            if not plan and not esc and a["id"] != "4a":
                for k in range(len(pts) - 1): dashed((pts[k][0], pts[k][1] - 1.65 * ppm), (pts[k + 1][0], pts[k + 1][1] - 1.65 * ppm), RED + (255,), 1, 3, 6)
        for a in L["areas"]:
            esc = a["id"] == "9"
            for q in a["path"]:
                p = PT(q, esc)
                if q["stop_s"] > 0 and inside(p):
                    ld.ellipse([p[0] - OX - 7, p[1] - oy - 7, p[0] - OX + 7, p[1] - oy + 7], fill=(BLUE if esc else RED) + (255,), outline=(255, 255, 255, 255))
                    markers.append(((p[0] - 8, p[1] - 8, p[0] + 8, p[1] + 8), "stop")); pend.append((p, f"{q['stop_s']} s", font(17, True), BLUE if esc else RED, "stop"))
        seen = []
        for a in L["areas"]:
            if a["id"] == "9": continue
            for o in a["openings"]:
                if any(math.hypot(s[0] - o["centre"][0], s[2] - o["centre"][2]) < 1.2 for s in seen): continue
                seen.append(o["centre"]); p = (X(o["centre"][2]), Y(o["centre"][0]) if plan else Y(o["centre"][1] + o["height"] / 2))
                if not inside(p): continue
                ld.polygon([lp(p), lp((p[0] - 8, p[1] - 14)), lp((p[0] + 8, p[1] - 14))], fill=GREEN + (255,))
                markers.append(((p[0] - 9, p[1] - 15, p[0] + 9, p[1] + 1), "opening")); pend.insert(0, ((p[0], p[1] - 7), f"{o['width']} x {o['height']}", font(16), GREEN, "opening"))
        if plan:
            for a in L["areas"]:
                for c in a["cameras"]:
                    p = (X(c["p"][2]), Y(c["p"][0])); dx = -(c["look_at"][2] - c["p"][2]); dy = c["look_at"][0] - c["p"][0]; nn = math.hypot(dx, dy) or 1
                    if not inside(p): continue
                    e = (p[0] + dx / nn * 34, p[1] + dy / nn * 34); ld.line([lp(p), lp(e)], fill=PURPLE + (255,), width=3); ld.ellipse([p[0] - OX - 6, p[1] - oy - 6, p[0] - OX + 6, p[1] - oy + 6], fill=PURPLE + (255,))
                    markers.append(((p[0] - 7, p[1] - 7, p[0] + 7, p[1] + 7), "camera"))
                    for k in range(1, 7): q = (p[0] + dx / nn * 34 * k / 6, p[1] + dy / nn * 34 * k / 6); markers.append(((q[0] - 2, q[1] - 2, q[0] + 2, q[1] + 2), "camera line"))
                    pend.insert(0, (p, c["picture"].replace("P", "") if c["picture"].startswith("P") else c["picture"], font(17, True), PURPLE, "camera"))
        # labels inside the strip: each tries places round its marker until it touches no label and no marker
        for (p, t, f, col, what) in pend:
            l, tp, r, b = f.getbbox(t); bw = r - l + 6; bh = b - tp + 6; done = False
            for rad in (13, 20, 30, 42, 56, 72, 90, 112, 138, 168, 200, 240):
                for ang in (-45, 45, -135, 135, -90, 90, 0, 180, -20, 20, -160, 160, -70, 70, -110, 110):
                    ca, sa = math.cos(math.radians(ang)), math.sin(math.radians(ang))
                    cx = p[0] + ca * (rad + bw / 2); cy = p[1] + sa * (rad + bh / 2); box = (cx - bw / 2, cy - bh / 2, cx + bw / 2, cy + bh / 2)
                    if box[0] < strip[0] + 3 or box[1] < strip[1] + 3 or box[2] > strip[2] - 3 or box[3] > strip[3] - 3: continue
                    if any(hit(box, lb[0]) for lb in labels) or any(hit(box, m[0]) for m in markers): continue
                    e = (min(max(p[0], box[0]), box[2]), min(max(p[1], box[1]), box[3])); Ln = math.dist(p, e); lead = []
                    if rad > 20:
                        lead = [((p[0] + (e[0] - p[0]) * k / max(1, int(Ln / 5)) - 1.5, p[1] + (e[1] - p[1]) * k / max(1, int(Ln / 5)) - 1.5, p[0] + (e[0] - p[0]) * k / max(1, int(Ln / 5)) + 1.5, p[1] + (e[1] - p[1]) * k / max(1, int(Ln / 5)) + 1.5), "leader") for k in range(2, max(1, int(Ln / 5)))]
                        if any(hit(s[0], lb[0]) for s in lead for lb in labels): continue
                        ld.line([lp(p), lp(e)], fill=col + (255,), width=1)
                    ld.text((box[0] + 3 - l - OX, box[1] + 3 - tp - oy), t, font=f, fill=col + (255,), stroke_width=2, stroke_fill=(255, 255, 255, 255))
                    labels.append((box, what + ": " + t)); markers.extend(lead); done = True; break
                if done: break
            if not done: fails.append((what, t, p))
        S.paste(lay, (OX, oy), lay); d.rectangle([OX - 1, oy - 1, OX + w, oy + h], outline=INK, width=1)
        # rulers in the outside margins: ticks every metre, longer and numbered every 5
        for z in range(math.ceil(z1), math.floor(z0) + 1):
            x = round(X(z)); big = z % 5 == 0; d.line([(x, oy + h + 1), (x, oy + h + (16 if big else 7))], fill=INK, width=1)
            if big: t = f"z {z}"; f = font(17); tw = f.getbbox(t)[2]; put(x - tw / 2 - 3, oy + h + 18, t, f, INK, "ruler", False)
        for v in range(math.ceil(v0), math.floor(v1) + 1):
            yy = round(Y(v)); big = v % 5 == 0; d.line([(OX - (16 if big else 7), yy), (OX - 2, yy)], fill=INK, width=1); d.line([(OX + w + 1, yy), (OX + w + (16 if big else 7), yy)], fill=INK, width=1)
            if big: t = ("x " if plan else "y ") + str(v); f = font(17); tw = f.getbbox(t)[2]; put(OX - 22 - tw - 6, yy - 12, t, f, INK, "ruler", False)
        # area names in the margin above the strip, with a tick down to the strip edge
        # (placed from the right-hand area to the left; a name takes the lowest row where neither it nor its tick touches another name or tick)
        todo = []
        for a in L["areas"]:
            if a["id"] == "9": continue
            b = a["bounds"]; za = min(z0, b["max"][2]); zb = max(z1, b["min"][2])
            if za <= zb: continue
            sz = [b["max"][i] - b["min"][i] for i in range(3)]; todo.append((X(za), f"{a['id']} {a['name']}  {sz[2]:.1f} long x " + (f"{sz[0]:.1f} wide" if plan else f"{sz[1]:.1f} high")))
        f = font(19, True)
        for (xa, t) in sorted(todo, reverse=True):
            ok = False
            tw_ = tbox(0, 0, t, f)[0][2]
            for row in range(4):
                for xl in (xa + 5, xa - 5 - tw_):      # the name stands to the right of its tick, or to the left of it where the right is taken
                    box, _ = tbox(xl, oy - 27 - row * 24, t, f); tick = (xa - 1.5, box[1] + 2, xa + 1.5, oy - 2)
                    if xl < xa and any(box[0] - 4 <= x2 <= box[2] + 4 for (x2, _t2) in todo if x2 < xa): continue      # a name to the left of its tick may not cover the tick of an area still to be named
                    if box[0] >= OX and box[2] < 3830 and not any(hit(box, lb[0]) or hit(tick, lb[0]) for lb in labels) and not any(hit(box, m[0]) for m in markers): ok = True; break
                if ok: break
            if not ok: fails.append(("area", t, (xa, oy)))
            put(box[0], box[1], t, f, INK, "area", False); d.line([(xa, box[1] + 2), (xa, oy - 2)], fill=INK, width=1); markers.append((tick, "area tick"))
        y0s = oy + h + 46 + 106
    f = font(21); yy = legend_at[1]
    for para in legend:
        for ln in textwrap.wrap(para, legend_at[2]): put(legend_at[0], yy, ln, f, INK, "legend", False); yy += 31
        yy += 10
    # ---- the check, by boxes: a label against every other label and every marker
    n_ll = sum(1 for i in range(len(labels)) for j in range(i + 1, len(labels)) if hit(labels[i][0], labels[j][0]))
    n_lm = sum(1 for lb in labels for m in markers if hit(lb[0], m[0]))
    off = sum(1 for lb in labels if lb[0][0] < 0 or lb[0][1] < 0 or lb[0][2] > 3840 or lb[0][3] > 2160)
    for old in glob.glob(f"{SH}/Desert Tomb Expedition - World Layout {kind.capitalize()} - *.jpg"): os.remove(old)
    p = f"{SH}/Desert Tomb Expedition - World Layout {kind.capitalize()} - 3840x2160.jpg"; S.save(p, quality=92)
    S.resize((1600, 900), Image.LANCZOS).save(f"{HERE}/look/sheet-{kind}.jpg", quality=88)
    res = {"sheet": os.path.basename(p), "labels": len(labels), "markers": len(markers), "label_label_overlaps": n_ll, "label_marker_overlaps": n_lm, "labels_off_sheet": off, "labels_not_placed": len(fails)}
    print(res, fails); return res
sl = L["sight_line"]
r1 = make("plan", 30, [("A", 66, -28, -8, 32), ("B", -28, -114, -7, 12.5)], "Desert Tomb Expedition - World Layout - Plan (from above, metres; rulers in the margins, a tick every metre)",
     ["The walker goes left to right (into the site along -z); the walker's right (+x) is down the page. Top strip: areas 1 to 3. Bottom strip: areas 4 to 8.",
      f"The canyon is 20 m: 12 straight onto the court, a bend of 35 degrees, 8 more to the mouth. The tomb front is cut off from view {sl['from_the_tomb_front_m_inside_the_mouth']} m inside the mouth. The camp stands on open sand, its middle 30 m out.",
      "Red line: the way in. Red dots: stops, with seconds. Blue dashed line and blue dots: the escape (area 9).",
      "Green marks: openings, width x height. Purple: cameras and where they look (01 to 12, 13a, 13b and LOOK, the look pick).",
      "Dashed boxes: area bounds. Ceilings and overhead pieces are left out. Moving pieces are at rest (bridge hanging, doors shut, scorpion in the end bay).",
      "A thin line joins a label to its mark where the label had to stand off."], (3010, 1480, 68))
r2 = make("section", 39, [("A", 66, -28, -5, 12), ("B", -28, -114, -17, 7)], "Desert Tomb Expedition - World Layout - Section (cut along the route at x = 0, looking to the walker's left, metres; rulers in the margins, a tick every metre)",
     ["Dark: solids cut by the plane. Grey: what lies beyond the cut. Red line: the way in on the floor, red dots: stops with seconds. Dotted red: eye height 1.65. Blue dashed line and blue dots: the escape (drawn 0.25 above the floor). Green marks: tops of openings, width x height. A thin line joins a label to its mark where the label had to stand off.",
      "The treasury (4a) lies to the walker's right and is not in this cut. The shaft under the bridge is 12 deep. Outside ground is at y -1.2, the room floors at y -3.5. The bent leg of the canyon (35 degrees) and the camp lie to the walker's right of the cut and are not in it; their path is drawn by its z only. The cliffs rise to 28.8 above the threshold; the strip stops at y 12."], (110, 1960, 300))
json.dump([r1, r2], open(HERE + "/overlap-check.json", "w"), indent=1)
