# Third pass: takes patch2.py (the nine rulings), makes the bend 35 degrees, retires P13, solves 13a and 13b, and writes build.py
src = open("patch2.py").read()
def rp(a, b, n=None):
    global src
    c = src.count(a); assert c >= 1 and (n is None or c == n), (a, c); src = src.replace(a, b)
rp("math.sin(math.radians(30)), math.cos(math.radians(30))", "math.sin(math.radians(35)), math.cos(math.radians(35))", 1)
rp('a["turn_y_deg"] = 30', 'a["turn_y_deg"] = 35', 1)
rp("turn=30", "turn=35"); rp("-math.radians(30)", "-math.radians(35)", 1); rp("30 degree", "35 degree")
rp('"rock", 1.25, 16,', '"rock", 1.25, 13.9,', 1); rp("Stops at x 16", "Stops at x 13.9", 1)
rp("UV(CB, 4.0, 17.25, G + 14.9), [32, 29.8, 8.0]", "UV(CB, 4.2, 17.25, G + 14.9), [32, 29.8, 7.6]", 1)
rp("[5.5, G + 15, 29.6]", "[5.7, G + 15, 29.6]", 2)
POST3 = r'''
# ================================================================ third pass
W2, H2 = 2752, 1536
def T2(x, y): s_ = W / W2; return (x * s_, y * s_ + (H - H2 * s_) / 2)     # a 2752x1536 picture's pixel in the 2720x1530 frame the cameras use
def solve_b(q0, lms, free, vmin=6.0):
    q0 = np.array(q0, float); idx = [i for i in range(6) if free[i]]
    def fun(v):
        q = q0.copy(); q[idx] = v; out = []
        for l in lms:
            if l[0] not in ("pt", "ln"): continue
            pr = project(q, l[3])
            if l[0] == "pt": out += list(pr - np.array(l[2]))
            else:
                (x1, y1), (x2, y2) = l[2]; n = np.array([y2 - y1, -(x2 - x1)], float); n /= np.linalg.norm(n); out.append((pr - np.array([x1, y1])) @ n)
        return np.array(out)
    lo = np.array([-1e3, -1e3, -1e3, -2 * math.pi, -1.2, vmin])[idx]; hi = np.array([1e3, 1e3, 1e3, 2 * math.pi, 1.2, 85.0])[idx]
    q = q0.copy(); q[idx] = least_squares(fun, q0[idx], bounds=(lo, hi)).x; return q
layout["retired"] = ["13 (SR2 13 Escape Outside B): retired at the third pass. It showed the fallen front on an open cliff with dunes beside it; the layout keeps the slot canyon and the closed court. Its camera and match sheet are dropped; 13a (the front falls: the 02 view at night) and 13b (the last view, from the canyon mouth to the camp) take its place."]
for a_ in layout["areas"]:
    a_["cameras"] = [c_ for c_ in a_["cameras"] if c_["picture"] not in ("P13", "13a", "13b")]
    for sd in a_["solids"]:
        for k_ in ("only_in", "hidden_in"):
            if k_ in sd: sd[k_] = sorted(set("13a" if v_ == "P13" else v_ for v_ in sd[k_]) | ({"13b"} if k_ == "only_in" else set()))
        if "hidden_note" in sd: sd["hidden_note"] = sd["hidden_note"].replace("P13", "13a")
FITS.pop("P13", None)
layout["could_not_determine"] = [s_.replace("; P13's open cliff does not agree with P02's slot canyon.", ".").replace(", and the last view (P13).", ".") for s_ in layout["could_not_determine"]]
for c_ in layout["choices"]:
    if "bend" in c_["ruled"] and "35 degree" in c_["ruled"]: c_["ruled"] += " (Ruled 30 degrees at the second pass; made 35 at the third, on the helper's advice, for the sight line.)"
# ---- sight lines: how far inside the canyon mouth is the tomb front cut off
_rocks = [sd for a_ in layout["areas"] if a_["id"] in ("1", "2") for sd in a_["solids"] if sd["name"].startswith("Cliff")]
def _blocked(px, pz):
    out = np.zeros(px.shape, bool)
    for sd in _rocks:
        th = math.radians(sd.get("turn_y_deg") or 0); dx = px - sd["centre"][0]; dz = pz - sd["centre"][2]
        lx = dx * math.cos(th) - dz * math.sin(th); lz = dx * math.sin(th) + dz * math.cos(th)
        out |= (np.abs(lx) <= sd["size"][0] / 2) & (np.abs(lz) <= sd["size"][2] / 2)
    return out
def sight(z_from, x_half):
    best = -9.0; tt = np.arange(0.0, 14.0, 0.02)
    for ox in np.arange(-x_half, x_half + 1e-6, 0.05):
        for tx in np.arange(-1.24, 1.2401, 0.02):
            xa = ox + (tx - ox) * (10.0 - z_from) / (22.0 - z_from)
            if abs(xa) > 1.25: continue
            d_ = np.array([tx - ox, 22.0 - z_from]); d_ /= np.linalg.norm(d_)
            px = tx + tt * d_[0]; pz = 22.0 + tt * d_[1]; b_ = _blocked(px, pz)
            n_ = int(np.argmax(b_)) if b_.any() else len(tt)
            if n_ == 0: continue
            un_ = (px[:n_] - CB[0]) * CU[0] + (pz[:n_] - CB[1]) * CU[1]; best = max(best, float(un_.max()))
    return best
_s_front = sight(1.1, 2.2); _s_court = sight(10.0, 1.25)
layout["sight_line"] = {"bend_deg": 35, "from_the_tomb_front_m_inside_the_mouth": round(8.0 - _s_front, 2), "from_the_court_end_of_the_straight_m_inside_the_mouth": round(8.0 - _s_court, 2),
    "note": "MEASURED by casting rays in plan through the cliff blocks of this file: the farthest point of the bent leg that any straight line from the carved front (the recess, 4.4 wide) reaches, and the same from the court end of the straight leg. A walker nearer the mouth than this cannot see the front; from the camp nothing of it shows."}
print("SIGHT front", _s_front, "court", _s_court, layout["sight_line"])
# ---- 13a: SR4 13a Front Falls Take 2 (2752x1536). Landmarks read from an unmarked copy 1500 wide with rulers in the outside margin, good to about 15 px.
lm13a = [("pt", "recess, top-left corner", T2(1065, 262), [-2.2, 3.7, 1.1]), ("pt", "recess, top-right corner", T2(1785, 262), [2.2, 3.7, 1.1]),
         ("pt", "left figure, top of the rays", T2(1163, 479), [-1.4, G + 3.6, 1.05]), ("pt", "right figure, top of the rays", T2(1664, 475), [1.4, G + 3.6, 1.05]),
         ("pt", "left figure, feet on the sand", T2(1105, 1074), [-1.4, G, 1.8]),
         ("ln", "canyon mouth onto the court, left wall edge", (T2(965, 0), T2(752, 1163)), [-1.25, 2.0, 10.0]), ("ln", "canyon mouth onto the court, right wall edge", (T2(1845, 0), T2(2014, 1163)), [1.25, 2.0, 10.0])]
q13a = solve(list(q02), lm13a, [1, 0, 1, 1, 1, 1])
_d13a = float(np.linalg.norm(np.array(q13a[:3]) - np.array(q02[:3])))
record("13a", "9", q13a, lm13a, f"SR4 13a Front Falls Take 2 (2752x1536; its pixels are brought to the 2720 frame). The 02 view at night with the front fallen: the camera solves {_d13a:.2f} m from the P02 camera, in the canyon's straight leg {q13a[2] - 10:.1f} m back from the court, eye 1.65, field of view {q13a[5]:.1f} degrees (P02: {q02[5]:.1f}). Lines up: the recess, both seated figures, the canyon walls either side. The door slab of 02 is under fallen blocks and poured sand here, so it is not a landmark. Not built as boxes: the broken lintel, the cracks, the split right figure and the sand pour; the grey view has the boulder heap at the door only.")
# ---- 13b: SR4 13b Last View Take 3 (2752x1536). Camera on the centre line of the bent leg; yaw, pitch and field of view from the mouth's two edges and the horizon; how far in from the size of the tent.
_tent = next(sd for sd in areas["1"]["solids"] if sd["name"].startswith("Canvas ridge tent")); _tc3 = _tent["centre"]
_gL = [CM[0] + 1.25 * CN[0], G + EYE, CM[1] + 1.25 * CN[1]]; _gR = [CM[0] - 1.25 * CN[0], G + EYE, CM[1] - 1.25 * CN[1]]
_far13 = [float(CM[0] + 5000 * CU[0]), G, float(CM[1] + 5000 * CU[1])]
lm13b = [("ln", "canyon mouth, left rock edge at the horizon", V(T2(673, 0)[0]), _gL), ("ln", "canyon mouth, right rock edge at the horizon", V(T2(2244, 0)[0]), _gR),
         ("pt", "horizon (far sand straight out from the mouth)", T2(1458, 805), _far13)]
def _q13b(un_):
    p_ = CB + un_ * CU; return solve_b([p_[0], G + EYE, p_[1], math.radians(180 - 35), 0.0, 30.0], lm13b, [0, 0, 0, 1, 1, 1])
def _tent_px(q_): return float(project(q_, [_tc3[0], G, _tc3[2]])[1] - project(q_, [_tc3[0], G + 2.4, _tc3[2]])[1])
_T13 = 276 * W / W2
_uns = np.arange(0.0, 7.95, 0.05); _hs = np.array([_tent_px(_q13b(u_)) for u_ in _uns]); _i = int(np.argmin(np.abs(_hs - _T13))); _un13 = float(_uns[_i])
q13b = _q13b(_un13); _q13m = _q13b(7.9)
print("13b un", _un13, "tent px", _hs[_i], "target", _T13, "q", q13b, "range", _hs.min(), _hs.max())
_q50 = np.array([CM[0], G + EYE, CM[1], math.radians(145), 0.0, 50.0])
_items = [("the tent", [_tc3[0], G + 1.2, _tc3[2]], 1100), ("the map table", [tc[0], G + 0.75, tc[2]], 1720), ("the lamp", list(LAMP), 1774), ("the open crate", [cc[0], G + 0.3, cc[2]], 1910)]
_px = [(n_, float(project(q13b, X_)[0]), T2(x_, 0)[0]) for (n_, X_, x_) in _items]
_order = ", ".join(n_ for (n_, x_, _) in sorted(_px, key=lambda t_: t_[1]))
_dist = {n_: float((np.array([X_[0], X_[2]]) - CM) @ CU) for (n_, X_, _) in _items}
lm13b += [("chk", "tent, foot of the gable end toward the walker", T2(1236, 980), [_tc3[0], G, _tc3[2]]), ("chk", "map table, top centre", T2(1720, 909), [tc[0], G + 0.75, tc[2]]),
          ("chk", "lamp flame", T2(1774, 875), list(LAMP)), ("chk", "open crate, centre", T2(1910, 1045), [cc[0], G + 0.3, cc[2]])]
_w13 = (f"SR4 13b Last View Take 3 (2752x1536; its pixels are brought to the 2720 frame). The camera stands on the centre line of the bent leg at eye height 1.65, looking straight out of the mouth. Its direction and field of view come from the mouth's two rock edges and the horizon; how far in it stands comes from the size of the tent (2.4 high reads 276 px). It solves {8 - _un13:.1f} m inside the mouth with a {q13b[5]:.1f} degree view, pitched {math.degrees(q13b[4]):+.1f} degrees: a long-lens view. Standing in the mouth itself with a 50 degree view the layout's tent would be {_tent_px(_q50):.0f} px high against the picture's 276, so 13b reads the camp at about {(_dist['the tent'] * _tent_px(_q50) / _T13):.0f} m from the mouth where the layout has it {_dist['the tent']:.0f} m (ruled: about 30). "
        f"The camp from the mouth, layout against picture. The picture has, left to right: the tent (its closed end wall and one long side toward the walker), a stack of crates and two cans at the tent's right, the map table with the lamp, then an open crate to the right of the table and nearer the walker. The layout, which 01 fixes, has from the mouth, left to right: {_order}; at x " + ", ".join(f"{n_} {x_:.0f} px (picture {p_:.0f})" for (n_, x_, p_) in _px) + f"; distances out from the mouth: " + ", ".join(f"{n_} {d_:.0f} m" for n_, d_ in _dist.items()) + ". "
        "So the left to right order is the reverse of the picture's: 13b is the camp of 01 seen from the 01 side, not from the cliff side, and the open crate, which 01 has on the far side of the table from the cliff, stands on the near side in 13b. 01 and 13b cannot both sit on one camp; 01 wins (ruled). What does agree from the mouth: the tent shows its closed back wall and one side (its door faces away from the cliff, as 01 has it), and the lamp is on the table. The path's last stop stays at the mouth, as ruled.")
record("13b", "9", q13b, lm13b, _w13, verdict="PART: PASS on the canyon mouth, the horizon and the size of the camp; FAIL on where the camp's things stand (the reverse of 01's order)")
_dl = [d_ for d_ in layout["differences"] if not d_.startswith("13 (")]
_i6 = next(i_ for i_, d_ in enumerate(_dl) if d_.startswith("06, the gilded leaves"))
_new = []
if FITS["13a"]["verdict"] != "PASS": _new.append(f"13a ({FITS['13a']['verdict']}): look target only for the fallen front's broken stone and the night light.")
else: _new.append("13a (passes as a picture): look target only for the broken lintel, the cracks, the split figure and the sand pour, which are not built as boxes.")
_new.append("13b (part): look target only for where the camp's things stand and how near the camp looks. 13b has the tent, the table with the lamp and the open crate from left to right, and the camp about half as far off; from the mouth the layout has them in the reverse order, as 01 fixes, with the camp 30 m out. 01 wins.")
layout["differences"] = _dl[:_i6] + _new + _dl[_i6:]
def _walk(o_):
    if isinstance(o_, dict): return {k_: (v_ if k_ in ("only_in", "hidden_in", "picture") else _walk(v_)) for k_, v_ in o_.items()}
    if isinstance(o_, list): return [_walk(v_) for v_ in o_]
    if isinstance(o_, str): return o_.replace("P13's", "the retired 13's").replace("P13", "the retired 13")
    return o_
for k_ in ("areas", "choices", "could_not_determine", "differences"): layout[k_] = _walk(layout[k_])
layout["totals_note"] = "Running speed for the escape: 2.6 m/s (twice the walk of 1.3)."
layout["added_fields"].update({"retired": "top level: pictures dropped, one line each", "sight_line": "top level: how far inside the canyon mouth the tomb front is cut off", "totals_note": "top level"})
'''
rp("POST + 'json.dump(layout", "POST + POST3 + 'json.dump(layout", 1)
exec(compile(src, "patch2.py(third pass)", "exec"), {"POST3": POST3, "__name__": "__main__"})
