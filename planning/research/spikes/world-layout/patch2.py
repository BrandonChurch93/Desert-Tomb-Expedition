# Second pass: applies the manager's rulings to build_pass1.py and writes build.py
L = open("build_pass1.py").read().split("\n")
rep = {}; ins = {}
def R_(a, b, text): rep[(a, b)] = text      # replace lines a..b (1-based, inclusive)
def I_(a, text): ins[a] = text              # insert after line a

R_(64, 65, '''LIT, BURN = "lit by the walker", "burning on arrival"
def FI(name, p, state, lit_by=None, **extra):
    d = {"name": name, "p": r3(p), "state": state, "lit_by": lit_by or ("walker's torch" if state == LIT else "burning on arrival")}
    d.update(extra); return d''')
R_(68, 75, '''# canyon (ruling 2): straight leg z 10..22, then a bend of 30 degrees and 8 m more to the mouth
CB = np.array([0.0, 22.0]); CU = np.array([math.sin(math.radians(30)), math.cos(math.radians(30))]); CN = np.array([CU[1], -CU[0]])
CM = CB + 8.0 * CU                      # the canyon mouth, centre
def UV(o, un, nn, y=0.0):
    v = np.array(o) + un * CU + nn * CN; return [float(v[0]), y, float(v[1])]
CAMP_C = CM + 30.0 * CU                 # ruling 3: the camp's middle about 30 m out from the mouth
a = area("1", "The dig camp", [round(CAMP_C[0] - 8.95, 2), G, round(CAMP_C[1] - 9.5, 2)], [round(CAMP_C[0] + 8.95, 2), G + 3, round(CAMP_C[1] + 9.5, 2)])
a["turn_y_deg"] = 30
a["bounds_note"] = "The camp is 15 long and 12 wide (inventory), turned 30 degrees to face the canyon mouth; the bounds are the box round it. Its middle is 30 m out from the mouth along the line of the bent canyon (ruled)."
a["solids"] += [
    S("Open sand from the cliff out past the camp", "floor", UV(CM, 27.5, 0, G - 0.15), [64, 0.3, 55], turn=30, basis="CHOSEN", note="Open sand, level at y -1.2, from the foot of the cliff to 55 m out. The camp's middle is 30 m from the canyon mouth (ruled, from the width of the gap in P01)."),
    BX("Cliff, left of the straight canyon", "rock", -31.25, -1.25, G, G + 30, 10, 22, note="Inventory: cliffs 30 high (ruled: over 15)."),
    BX("Cliff, right of the straight canyon", "rock", 1.25, 16, G, G + 30, 10, 22, note="Inventory: cliffs 30 high. Stops at x 16 so that it stays behind the cliff face at the mouth; the block of the bent canyon carries the rock on from there."),
    S("Cliff, left of the bent canyon, out to the face at the mouth", "rock", UV(CB, 3.625, -17.25, G + 14.9), [32, 29.8, 8.75], turn=30, basis="CHOSEN", note="Ruled: one bend of about 30 degrees about 8 m in from the mouth. The cliff face at the mouth is square to this leg."),
    S("Cliff, right of the bent canyon, out to the face at the mouth", "rock", UV(CB, 4.0, 17.25, G + 14.9), [32, 29.8, 8.0], turn=30, basis="CHOSEN"),
    BX("Cliff, fill behind the outside of the bend, 1", "rock", -31.25, -1.44, G, G + 29.6, 22, 32, basis="CHOSEN", note="Solid rock behind the canyon wall; never seen from the path."),
    BX("Cliff, fill behind the outside of the bend, 2", "rock", -31.25, -17, G, G + 29.6, 32, 40.5, basis="CHOSEN"),
]
# camp props are placed after the P01 camera is set (see below)
a["openings"] += [O("Canyon gap in the cliff, seen from the camp", [CM[0], G + 7.5, CM[1]], 2.5, 15, "2", "ESTIMATED")]''')
R_(78, 78, 'a = area("2", "The canyon and the tomb front", [-3.5, G, 0], [5.5, G + 15, 29.6])')
R_(80, 80, '''    BX("Canyon and court ground", "floor", -3.5, 3.5, G - 0.3, G, 0, 22, basis="CHOSEN", note="Level sand 1.2 below the threshold. Court 10 long, 7 wide (inventory). Canyon 20 long in all (ruled): 12 straight onto the court, then a bend of 30 degrees and 8 more to the mouth."),
    S("Canyon ground, bent leg", "floor", UV(CB, 3.6, 0, G - 0.15), [2.5, 0.3, 9.6], turn=30, basis="CHOSEN", note="2.5 wide, 8 long from the bend to the mouth (ruled)."),''')
R_(100, 100, '''a["openings"] += [O("Canyon mouth onto the open sand", [CM[0], G + 7.5, CM[1]], 2.5, 15, "1", "CHOSEN"), O("Canyon mouth onto the court", [0, G + 7.5, 10], 2.5, 15, "2 (court)", "ESTIMATED"),''')
R_(139, 145, '''a["solids"] += wall_z("Hall far wall", -53, -54, -5, 5, F, F + 9, [(0, 2.8, F, 4.9)], note="1.0 thick CHOSEN.")
a["solids"] += [BX("Far door frame, left jamb", "wall", -2.0, -1.4, F, F + 6.0, -53, -52.8, note="Ruled: frame about 4.0 wide by 6.0 high (inventory 3.0 x 4.2; P04 reads about 5.3 x 8 by the column rows). Jambs 0.6 and lintel 1.1 kept from the first pass, so the opening is 2.8 x 4.9."),
                BX("Far door frame, right jamb", "wall", 1.4, 2.0, F, F + 6.0, -53, -52.8),
                BX("Far door frame, lintel", "wall", -1.4, 1.4, F + 4.9, F + 6.0, -53, -52.8),
                BX("Far door leaf, left, with half the gold sun seal", "wall", -1.4, 0, F, F + 4.9, -53.25, -53, moves=True, basis="CHOSEN", note="Rest: shut. Slides 1.4 sideways into the hall's far wall when the seal glows (ruled: slide, lengthened to suit). The pocket lies in the wall, which is 10 wide; the bridge chamber behind is 5.5 wide and the opening is 2.8, so it fits. Seal 1.0 across, centre 1.85 above the floor."),
                BX("Far door leaf, right, with half the gold sun seal", "wall", 0, 1.4, F, F + 4.9, -53.25, -53, moves=True, basis="CHOSEN", note="Rest: shut. Slides 1.4 sideways into the wall.")]
a["openings"] += [O("Far door of the hall", [0, F + 2.45, -53], 2.8, 4.9, "5", "CHOSEN"), O("Treasury door", [5.3, F + 1.0, -39.75], 1.2, 2.0, "4a")]''')
R_(175, 175, '''a["solids"] += wall_z("Bridge chamber far wall", -65, -66, -BW, BW, F, F + 8, [(0, 1.2, F, 2.2)], basis="CHOSEN", note="Ruled: the doorway stays open and plain inside, with the key room's drop slab behind it. P06's shut gilded leaves are not built (a settled difference).")
NP = "Not pictured, the manager's call."
a["solids"] += [BX("Gilded surround of the far doorway, left", "wall", -1.0, -0.6, F, F + 2.6, -65, -64.92, basis="CHOSEN", note="Kept as P06 shows (ruled). 0.4 wide CHOSEN; to be read from 06 in the kit."),
                BX("Gilded surround of the far doorway, right", "wall", 0.6, 1.0, F, F + 2.6, -65, -64.92, basis="CHOSEN"),
                BX("Gilded surround of the far doorway, top", "wall", -0.6, 0.6, F + 2.2, F + 2.6, -65, -64.92, basis="CHOSEN"),
                S("Sun disc above the far doorway", "prop", [0, F + 3.4, -64.95], [1.1, 1.1, 0.1], basis="CHOSEN", note="Kept as P06 shows (ruled). 1.1 across, centre 3.4 above the ledge CHOSEN; to be read from 06 in the kit."),
                BX("Stone oil gutter along the left wall", "prop", -BW, -BW + 0.2, F - 0.2, F, -65, -54, basis="CHOSEN", note=NP + " At ledge height, 0.2 wide and 0.2 deep, from the basin on the near ledge to the far ledge; over the shaft it stands out from the wall as a stone lip. The blades at the end of their swing reach 0.19 from the wall but pass 0.6 above the gutter, so it clears them."),
                S("Small oil basin on the near ledge", "prop", [-BW + 0.45, F + 0.2, -55.2], [0.5, 0.4, 0.5], shape="cylinder", basis="CHOSEN", note=NP + " 0.5 across, 0.4 high, against the left wall at the head of the gutter. The walker touches the torch to it."),
                BX("Oil channel in the far ledge floor, to the right bowl", "prop", -BW + 0.2, 2.1, F, F + 0.02, -64.9, -64.75, basis="CHOSEN", note=NP + " A cut channel 0.15 wide along the foot of the far wall, covered where it crosses the doorway, joining the gutter to both fire bowls.")]''')
R_(184, 185, '''a["openings"] += [O("Far door of the hall", [0, F + 2.45, -54], 2.8, 4.9, "4", "CHOSEN"), O("Doorway on the far ledge", [0, F + 1.1, -65], 1.2, 2.2, "6", "ESTIMATED")]
a["fires"] += [FI("Oil basin on the near ledge", [-BW + 0.45, F + 0.45, -55.2], LIT, "walker's torch", note=NP), FI("Oil gutter along the left wall", [-BW + 0.1, F + 0.05, -59.75], LIT, "oil basin on the near ledge", note=NP),
               FI("Fire bowl, left, far ledge", [-2.1, F + 0.7, -64.2], LIT, "oil gutter from the basin"), FI("Fire bowl, right, far ledge", [2.1, F + 0.7, -64.2], LIT, "oil gutter from the basin")]''')
R_(250, 251, '''a = area("8", "The burial chamber", [-3.125, F, -112.5], [3.125, F + 4.2, -105])
PT = F + 0.4
# ruling 4: the chamber and everything in it is scaled 1.25 about the middle of its doorway on the floor (the mask stays life size).
# The lines below keep the first-pass numbers; the scaling is applied after the P10 troughs are added.
S8 = 1.25; D8 = np.array([0.0, F, -105.0]); PT8 = F + 0.5
def SC8(X):
    X = np.array(X, float); return D8 + S8 * (X - D8) if X[2] < -104.9 else X
def sc_lms(lms): return [(l[0], l[1], l[2], [float(v) for v in SC8(l[3])]) for l in lms]''')
R_(269, 269, 'a["solids"] += wall_z("Burial chamber near wall (shared with the gallery end)", -105, -104.99, -3.125, 3.125, F, F + 4.2, [(0, 2.2, F, 2.6)], basis="CHOSEN")')
R_(274, 274, 'a = area("9", "The escape", [-GW, F, -112.5], [5.5, G + 15, 29.6])')
R_(284, 284, '''    S("Camp lamp, seen far off", "prop", [1.5, G + 0.15, 31.0], [0.12, 0.25, 0.12], basis="CHOSEN", note="The oil lamp on the camp map table, still burning; the last thing looked at, from the canyon mouth (ruled)."),''')
R_(360, 361, '''_c01 = CM + 34.0 * CU + 0.5 * CN
q01 = np.array([_c01[0], G + 1.35, _c01[1], -math.radians(30), 0.0, 50.0])
_far01 = [float(_c01[0] - 5000 * CU[0]), G, float(_c01[1] - 5000 * CU[1])]
q01 = solve(q01, [("ln", "canyon gap, centre line", V(1340), [CM[0], G + 3, CM[1]]), ("pt", "horizon (far ground straight ahead)", (1340, 520), _far01)], [0, 0, 0, 1, 1, 0])''')
R_(371, 384, '''    S("Oil lamp on the table, lit", "prop", [tc[0] + 0.5 * CN[0] - 0.1 * CU[0], G + 0.875, tc[2] + 0.5 * CN[1] - 0.1 * CU[1]], [0.12, 0.25, 0.12], basis="CHOSEN", note="0.25 high (inventory). Burning on arrival; the walker lights the torch here (ruled)."),
    S("Canvas ridge tent", "prop", [tent_door[0] - 1.2 * CN[0] - 1.6 * CU[0], G + 1.2, tent_door[2] - 1.2 * CN[1] - 1.6 * CU[1]], [3.5, 2.4, 3.0], turn=10, basis="CHOSEN", note="Inventory: 2.4 high, 3.5 wide, depth not shown (3.0 CHOSEN). Drawn as a box; the door pole was placed from P01."),
    S("Closed crates, stack of 3 right of the tent", "prop", [stack[0], G + 0.45, stack[2]], [1.6, 0.9, 0.5], turn=30, note="Inventory: 0.8 x 0.5 x 0.45 each. Placed from P01."),
    S("Closed crate left of the tent", "prop", [crl[0], G + 0.225, crl[2]], [0.8, 0.45, 0.5], turn=30, note="Placed from P01."),
    S("Closed crate at the right edge", "prop", [cre[0], G + 0.225, cre[2]], [0.8, 0.45, 0.5], turn=30, note="Placed from P01."),
    S("Metal cans (2)", "prop", [cans[0], G + 0.175, cans[2]], [0.6, 0.35, 0.3], turn=30, note="0.35 high. Placed from P01."),
]
LAMP = [tc[0] + 0.5 * CN[0] - 0.1 * CU[0], G + 1.0, tc[2] + 0.5 * CN[1] - 0.1 * CU[1]]
A1["fires"] += [FI("Oil lamp on the map table", LAMP, BURN, "burning on arrival (outside the tomb)"),
                FI("The walker's torch", [LAMP[0], G + 1.2, LAMP[2] + 0.4], LIT, "camp lamp", note="Ruled: the torch is lit at the oil lamp on the camp map table, not at the ramp brazier. It travels with the walker; this point is where it is lit.")]
for sd in areas["9"]["solids"]:
    if sd["name"].startswith("Camp lamp"): sd["centre"] = r3([LAMP[0], G + 0.875, LAMP[2]])
_gl = [CM[0] - 1.25 * CN[0], G, CM[1] - 1.25 * CN[1]]; _gr = [CM[0] + 1.25 * CN[0], G, CM[1] + 1.25 * CN[1]]
lm01 = [("ln", "canyon gap, centre line", V(1340), [CM[0], G + 3, CM[1]]), ("pt", "horizon (far ground straight ahead)", (1340, 520), _far01),
        ("chk", "tent ridge at the door (2.4 above the sand)", (631, 155), [tent_door[0], G + 2.4, tent_door[2]]),
        ("chk", "table top centre (0.75 above the middle of its feet)", (2170, 812), [tc[0], G + 0.75, tc[2]]),
        ("chk", "foot of the cliff at the gap", (1340, 545), [CM[0], G, CM[1]]),
        ("chk", "canyon gap, left edge at its base", (1293, 545), _gl), ("chk", "canyon gap, right edge at its base", (1420, 545), _gr)]
_gw01 = project(q01, _gr)[0] - project(q01, _gl)[0]
record("P01", "1", q01, lm01, f"Set from the horizon and the canyon gap with the field of view CHOSEN at 50 degrees and the eye 1.35 above the sand. Ruled: the camp stands on open sand with its middle about 30 m from the canyon mouth; the camera is 34 m from the mouth and the table, crates and tent stand about 28 to 33 m out. The camp pieces were placed on the sand from this picture through this camera, so their feet line up by construction; the checks are heights and the cliff. Lines up: tent, crate, table, crates, the gap (it reads {_gw01:.0f} px wide in the grey boxes against 127 in the picture). Does not line up: the cliff tops are out of frame in the grey boxes (30 high at 34 m); the picture has them lower.", verdict='PASS for the camp and the gap, PART at the cliff tops')''')
R_(415, 416, '''        ("chk", "far door frame, top-left", (1177, 460), [-2.0, F + 6.0, -52.8]), ("chk", "far door frame, top-right", (1534, 460), [2.0, F + 6.0, -52.8]),
        ("chk", "far door frame, foot left", (1177, 1004), [-2.0, F, -52.8]), ("chk", "far door frame, foot right", (1534, 1004), [2.0, F, -52.8]),''')
R_(489, 493, '''lm10 = sc_lms(lm10)
q10 = solve([0, F + 1.6, -103.3, 0, -0.05, 50], lm10, [1, 1, 1, 1, 1, 1])
areas["8"]["solids"] += [BX("Short fire trough, left of the steps", "prop", -0.85, -0.45, F, F + 0.3, -107.0, -105.4, basis="CHOSEN", note="Inventory: 1.6 long, 0.4 wide, 0.3 high. Set in front of the platform, either side of the way in. P10 has them deeper in the room (see the P10 camera)."),
                         BX("Short fire trough, right of the steps", "prop", 0.45, 0.85, F, F + 0.3, -107.0, -105.4, basis="CHOSEN")]
lm10 += sc_lms([("chk", "short fire trough left, near end", (1091, 1275), [-0.65, F + 0.3, -105.4]), ("chk", "short fire trough right, near end", (1605, 1275), [0.65, F + 0.3, -105.4])])
lm10 += sc_lms([("chk", "platform front step, foot", (1354, 1200), [0, F, -107.0])])
# ---- ruling 4 applied to the solids, fires and bounds of area 8
for sd in areas["8"]["solids"]:
    if sd["name"].startswith("Burial chamber near wall"): continue
    sd["centre"] = r3(D8 + S8 * (np.array(sd["centre"]) - D8))
    if not (sd["name"].startswith("Gold burial mask") or sd["name"].startswith("Lock at")): sd["size"] = r3(S8 * np.array(sd["size"]))
    if sd.get("shown") and "centre" in sd["shown"]: sd["shown"]["centre"] = r3(D8 + S8 * (np.array(sd["shown"]["centre"]) - D8))
    if sd["name"].startswith("Gold") and sd["kind"] == "wall": sd["centre"][1] = round(F + 2.1, 3); sd["size"][1] = 4.2
    if sd["name"] == "Star ceiling": sd["centre"][1] = round(F + 4.35, 3); sd["size"][1] = 0.3
    sd["note"] = (sd["note"] + " " if sd["note"] else "") + ("Life size, not scaled (ruled)." if sd["name"].startswith("Gold burial mask") else "Ruled: scaled 1.25 about the doorway; the centre and size here are 1.25 times any first-pass numbers quoted in this note" + ("; ceiling 4.2." if sd["kind"] in ("wall", "ceiling") else "."))
for fi in areas["8"]["fires"]: fi["p"] = r3(SC8(fi["p"]))''')
R_(496, 499, '''lm11 = sc_lms([("pt", "mask face centre", (1330, 742), [0, PT + 0.42, -109.95]),
        ("ln", "box left rim, inner edge (near)", ((0, 1192), (1228, 47)), [-0.45, PT + 0.6, -109.3]), ("ln", "box left rim, inner edge (far)", ((0, 1192), (1228, 47)), [-0.45, PT + 0.6, -110.1]),
        ("chk", "lid left edge after the push (near)", ((2073, 0), (1849, 1519)), [0.0, PT + 0.8, -109.3])])
q11 = solve([0.31, PT8 + 1.45, -110.0, 0.0, -1.0, 50], lm11, [1, 0, 1, 1, 1, 0])''')
I_(514, '''# ---- LOOK: the look pick, R2 1B (the gallery of kings). Landmarks read from two plain full-size crops.
lmL = [("pt", "pillar left 1, foot", (570, 1196), [-3.95, F, PZ[1]]), ("pt", "pillar left 2, foot", (832, 1115), [-3.95, F, PZ[2]]), ("pt", "pillar left 3, foot", (978, 1045), [-3.95, F, PZ[3]]),
       ("pt", "pillar right 1, foot", (2150, 1232), [3.95, F, PZ[1]]), ("pt", "pillar right 2, foot", (1887, 1113), [3.95, F, PZ[2]]),
       ("ln", "pillar left 4, centre line", V(1052), [-3.95, F + 2, PZ[4]]), ("ln", "pillar right 3, centre line", V(1755), [3.95, F + 2, PZ[3]]), ("ln", "pillar right 4, centre line", V(1673), [3.95, F + 2, PZ[4]]),
       ("pt", "nearest left plinth, top corner toward camera and aisle", (550, 1168), [-2.65, F + 0.7, KZ[0] + 0.6]), ("pt", "nearest right plinth, top corner toward camera and aisle", (2168, 1167), [2.65, F + 0.7, KZ[0] + 0.6]),
       ("pt", "second left plinth, top corner toward camera and aisle", (858, 1058), [-2.65, F + 0.7, KZ[1] + 0.6]), ("pt", "second right plinth, top corner toward camera and aisle", (1862, 1057), [2.65, F + 0.7, KZ[1] + 0.6]),
       ("chk", "nearest left king, crown top", (285, 118), [-3.85, F + 4.2, KZ[0]])]
qL = solve(list(q08), lmL, [1, 1, 1, 1, 1, 1])
_sc = backproject(qL, 1600, 1090, 1, F)
_dL = float(np.linalg.norm(np.array(qL[:3]) - np.array(q08[:3])))
print("LOOK q", qL, "scorpion floor", _sc, "dist from P08 cam", _dL)
record("LOOK", "7", qL, lmL, f"The look pick, R2 1B, the gallery of kings. It sits in the gallery as drawn, close to the P08 camera: {_dL:.2f} m from it, {qL[1] - F:.2f} above the floor (P08: {q08[1] - F:.2f}; eye height is 1.65), standing in the doorway from the key room {qL[2] - GZ0:.2f} m short of the gallery's near wall face (the view on stepping through the door), field of view {qL[5]:.1f} degrees (P08: {q08[5]:.1f}), pitch {math.degrees(qL[4]):.1f} degrees (P08: {math.degrees(q08[4]):.1f}). Landmarks were read by eye from two plain full-size crops, good to about 15 px: five pillar feet, three pillar centre lines, four plinth corners. Lines up: both pillar rows and the first two plinths on each side. The one height checked, the crown of the nearest left king (read from the 1600 wide copy, rougher), is {resid_one(qL, lmL[-1]):.0f} px off, just over the 136 px mark: the look pick's kings stand a little taller in the frame than 3.5 m kings on 0.7 m plinths. The scorpion in the look pick stands on the floor near x {_sc[0]:.1f}, z {_sc[2]:.1f}, about {abs(_sc[2] - qL[2]):.0f} m from the camera (a rough reading from its claws and legs) at the key-room end, as P09 has it; the layout keeps the fight at the far end (ruled). The far end is black, as in P08.", verdict=vd(qL, lmL, "PASS on the pillar rows and the plinths, PART at the height of the nearest king"))
''')
I_(507, '''def vd(q, lms, part):
    return None if max(resid_one(q, l) for l in lms) <= 0.05 * W else part
_e04 = max(resid_one(q04, l) for l in lm04 if "far door" in l[1])''')
R_(509, 510, '''record("P04", "4", q04, lm04, f"Lines up: both column rows (feet and the fourth capital), the aisle, the mirrors (placed from this picture). The far door: the frame is now 4.0 wide by 6.0 high (ruled); its corners sit up to {_e04:.0f} px from the picture's. By the column rows the picture's frame would be about 5.3 wide and 8 high, so the grey frame is about three quarters of the picture's. The picture is not consistent with itself here. The roof hole position is CHOSEN.", verdict=vd(q04, lm04, "PASS on the hall, PART at the far door"))
record("P06", "5", q06, lm06, "Laid out as ruled: the doorway to the key room stays open and plain inside the gilded surround, under the sun disc, between the two pillars; P06's shut gilded leaves are not built (a settled difference). The shaft falls into black, 12 deep (P06 shows about 3 m of lit wall). Lines up: the bridge, the far doorway, the two pillars, the fire bowls, the far ledge. The side walls follow the CHOSEN width of 5.5 (inventory 8). The two near blades are drawn at the ends of their swing as in P06; the picture's blades swing higher and wider than a 7.45 chain allows. The oil gutter along the left wall and the basin on the near ledge are not pictured (the manager's call). The camera stands in the hall and looks through the far door, now 2.8 wide by 4.9 high.")''')
R_(515, 516, '''record("P10", "8", q10, lm10, f"Ruled: the chamber is scaled 1.25 (6.25 wide, 7.5 long, ceiling 4.2) on one floor level, and P10 is a raised view: a target for the room, not for eye height. The camera solves {q10[1] - F:.1f} above the floor, {q10[2] + 105:.1f} m outside the doorway in the gallery's end bay, with a {q10[5]:.0f} degree view. The doorway keeps its 2.2 width; the camera moves back and up to hold both the jambs and the larger room. Lines up: the back wall and its star band, the doorway jambs, the foot of the sarcophagus. The short troughs and the front step read deeper in the room in P10 than they are drawn.", verdict=vd(q10, lm10, "PASS on the back wall, the box and the doorway, PART on the troughs and the front step"))
record("P11", "8", q11, lm11, "Close view. Position CHOSEN (standing on the raised floor beside the box, leaning over the chest); the two angles were solved; field of view CHOSEN at 50 degrees. The box is built 1.25 times the first pass (1.5 wide) and the mask stays life size (ruled), so the mask is smaller against the box than P11 has it. Does not line up: the lid edge (P11 shows the lid pushed about 0.9; the layout has half the lid's width, 0.75), and the fire: P11 has a trough close along the left side of the box, the layout has the channel along the back wall and two short troughs by the steps.", verdict=vd(q11, lm11, "FAIL on the lid and the fire; the mask and the box rim line up (three lines only)"))''')
R_(534, 534, '''record("P13", "9", q13, lm13, "Being remade (ruled): the layout keeps the slot canyon and the closed court and does not bend to P13. P13 shows the fallen front on an open cliff with dunes beside it and the camp lamp across open sand; this camera, solved from the two seated figures and the boulder heap with the eye height and field of view CHOSEN, ends up at the left edge of the court with rock where P13 has open sky and dunes. Cameras 13a and 13b stand in for the two views the remade picture may take.", verdict="FAIL (13 is being remade; a look target only)")
_f02 = cam_basis(q02[:3], q02[3], q02[4])[0]
areas["9"]["cameras"].append({"picture": "13a", "p": r3(q02[:3]), "look_at": r3(np.array(q02[:3]) + 10 * _f02), "vfov_deg": round(float(q02[5]), 2),
    "fit": "NO PICTURE. The camera of 02, at night: in the canyon's last straight, looking at the tomb front as it falls in and seals itself. Nothing to match yet; 13 is being remade."})
_p13b = np.array([CM[0], G + EYE, CM[1]]); _d13b = np.array([LAMP[0], G + 0.9, LAMP[2]]) - _p13b; _d13b /= np.linalg.norm(_d13b)
areas["9"]["cameras"].append({"picture": "13b", "p": r3(_p13b), "look_at": r3(_p13b + 10 * _d13b), "vfov_deg": 50.0,
    "fit": f"NO PICTURE. At the canyon mouth at eye height 1.65, looking out over open sand to the camp lamp on the map table, {np.linalg.norm(np.array([LAMP[0], G + 0.9, LAMP[2]]) - _p13b):.0f} m away, under the stars. The last view of the walk (ruled). Field of view CHOSEN at 50 degrees."})''')
R_(542, 549, '''_s01 = _c01 + 1.5 * CN - 0.3 * CU
areas["1"]["path"] = [P([_s01[0], G, _s01[1]], 0, "Start, at the outer edge of the camp."),
                      P([tc[0] - 0.2 * CN[0] + 0.8 * CU[0], G, tc[2] - 0.2 * CN[1] + 0.8 * CU[1]], 8, "Read the map at the table. 8 s CHOSEN."),
                      P([cc[0] + 0.3 * CN[0] + 0.9 * CU[0], G, cc[2] + 0.3 * CN[1] + 0.9 * CU[1]], 9, "Take the torch, the pry bar and the sun disc from the open crate, 3 s each. CHOSEN."),
                      P([tc[0] + 0.4 * CN[0] + 0.8 * CU[0], G, tc[2] + 0.4 * CN[1] + 0.8 * CU[1]], 4, "Back at the table: light the torch at the camp lamp (ruled). 4 s CHOSEN."),
                      P([CM[0], G, CM[1]], 0, "Across about 30 m of open sand to the canyon gap.")]
areas["2"]["path"] = [P([CM[0], G, CM[1]], 0, "Into the slot canyon."), P([0, G, 22.0], 0, "The bend, 8 m in: the tomb front comes into view down the last straight."), P([0, G, 10.0], 0, "Out of the canyon shadow onto the court."), P([0, G, 7.0], 0, "Foot of the drift."),
                      P([0, -0.1, 1.1], 19, "At the door: brush the seal 6 s, fit and turn the sun disc 5 s, the slab grinds down 3.2 m in 8 s. CHOSEN."),
                      P([0, 0, 0], 0, "Threshold (the origin).")]
areas["3"]["path"] = [P(R(0, 0, 0), 0, "Threshold. Top of the ramp."), P(R(1.0, 0, 5.0), 4, "Light the brazier with the torch (ruled: unlit on arrival). 4 s CHOSEN."),''')
R_(563, 564, '''areas["5"]["path"] = [P([0, F, -53], 0, "Through the hall's far door."), P([0, F, -54.5], 0, "Onto the near ledge."), P([-BW + 1.0, F, -55.2], 7, "Touch the torch to the oil basin 3 s; fire runs along the left wall to the two bowls 4 s. CHOSEN."), P([1.8, F, -55.4], 11, "Pull the chain 5 s; the bridge swings up into place 6 s. CHOSEN."),
                      P([0, F, -56], 0, "Start of the bridge."), P([0, F, -57.0], 2, "Wait for blade 1. 2 s CHOSEN."), P([0, F, -58.5], 2, "Wait for blade 2."), P([0, F, -60.0], 2, "Wait for blade 3."), P([0, F, -61.5], 2, "Wait for blade 4."),''')
R_(572, 572, '''    if k == 6: gp7.append(P([0, F, -96.0], 30, "The scorpion fight: step aside from each strike, three or four hits. 30 s CHOSEN."))''')
R_(582, 583, '''                      P([0, -0.1, 1.1], 0, "Out, as the front falls in and seals itself."), P([0, G, 7.0], 0, "Down the drift."),
                      P([q02[0], G, q02[2]], 4, "Turn and look back: the front falls in and seals itself (camera 13a). 4 s CHOSEN."),
                      P([0, G, 22.0], 0, "Round the bend."), P([CM[0], G, CM[1]], 6, "At the canyon mouth: look out over the open sand to the camp lamp under the stars, the mask in hand (camera 13b). 6 s CHOSEN. End.")]
for _k in ("8", "9"):
    for _p in areas[_k]["path"]: _p["p"] = r3(SC8(_p["p"]))
for fi in areas["7"]["fires"]:
    _side, _num = fi["name"].split(", ")[1].split(" "); _kk = int(_num) - 1
    fi["on_planned_path"] = (_side == "left") == (_kk % 2 == 1)
    if not fi["on_planned_path"]: fi["note"] = "May be lit, not on the planned path."''')

out = []
for i in range(1, len(L) + 1):
    k = next((kk for kk in rep if kk[0] == i), None)
    if k: out.append(rep[k])
    elif not any(a < i <= b for (a, b) in rep): out.append(L[i - 1])
    if i in ins: out.append(ins[i])
t = "\n".join(out)
def sub(old, new):
    global t
    assert t.count(old) == 1, (old, t.count(old)); t = t.replace(old, new)
sub('FI("Brazier", R(1.85, 1.1, 5.3), BURN)', 'FI("Brazier", R(1.85, 1.1, 5.3), LIT)')
sub('    _side, _num = fi["name"]', '    if not fi["name"].startswith("Wall torch on pillar"): continue\n    _side, _num = fi["name"]')
sub(' "Camp: how far it is from the cliff (inventory: a 15 m camp at the canyon mouth; P01 reads the cliff 30 to 90 m off). UNKNOWN.",', ' "Camp: how far it is from the cliff. P01 reads the cliff 30 to 90 m off; ruled: the camp\'s middle about 30 m from the canyon mouth.",')
sub(' "Canyon: its length and whether it bends. No picture shows it end to end. Proposed: straight, 12 m.",', ' "Canyon: no picture shows it end to end. Ruled: about 20 m, one bend of about 30 degrees 8 m in from the mouth. Which way it bends is CHOSEN (toward the walker\'s left going in).",')
sub('Two readings of P04 disagree (3.0 x 4.2 against a mirror, about 5.3 x 8 against the column rows).', 'Two readings of P04 disagree (3.0 x 4.2 against a mirror, about 5.3 x 8 against the column rows). Ruled: about 4.0 x 6.0.')
POST = r"""
# ================================================================ second pass: rulings, differences, kit fields
RULED = [
 "Keep the slot canyon and the closed court; 13 is being remade and the layout does not bend to it. The last view of the walk is from the canyon mouth out over open sand to the camp lamp. Cameras 13a and 13b added, with no picture.",
 "Scale the chamber and everything in it by 1.25: about 6.25 wide by 7.5 long, ceiling 4.2, sarcophagus 1.5 x 2.75 x 1.0. The gold mask stays life size.",
 "Accepted as recommended: the fight is at the far end, as the outline.",
 "Accepted as recommended: the dark end bay, as drawn. 09 is a look target only.",
 "Accepted as recommended: 8.8 wide, 6.5 high, 34.3 long.",
 "Accepted as recommended: eight kings a side.",
 "Accepted as recommended: 5.5 wide.",
 "Accepted as recommended: near ledge 2.0, shaft 12, ceiling 8.",
 "Accepted as recommended: hinged at the far ledge, swings up a quarter turn.",
 "The doorway stays open and plain inside, with the key room's drop slab behind it. The gilded surround, the sun disc above it and the two pillars are kept as 06 shows. Only the shut gilded leaves are not built: a settled difference.",
 "Frame about 4.0 wide by 6.0 high.",
 "Accepted as recommended: two leaves slide apart into the wall, the slide lengthened to suit (1.4 each).",
 "Accepted as recommended: four stands, three turn.",
 "Accepted as recommended: two straight runs as 04, with the gap at the treasury door.",
 "Accepted as recommended: right wall, between columns 2 and 3.",
 "Accepted as recommended: 3.5 down over 28.",
 "Accepted as recommended: 4.5 x 4.2.",
 "About 20 long, 2.5 wide, walls over 15, one bend of about 30 degrees about 8 m in from the mouth so the front cannot be seen from the camp; the last 12 m run straight onto the court, as 02 has it.",
 "Accepted as drawn.",
 "Accepted as recommended.",
 "The camp moves out onto open sand, about 30 m from the canyon mouth (from the width of the gap in 01). Camera 01 re-solved.",
 "One floor level. 10 is a raised view: a target for the room, not for eye height.",
 "Accepted as drawn, and longer after the canyon and camp rulings. A longer route is never a fault; nothing is shortened to fit the film.",
 "Box 0.75 and lid 0.25 (1.0 in all), about 1.5 wide by 2.75 long, on the raised stepped floor as 10 shows, foot toward the door. Ceiling 4.2.",
 "No fire inside the tomb burns before the walker lights it. Blade bridge: a stone oil gutter along the left wall at ledge height, from a small oil basin on the near ledge to the far ledge, joined to the two fire bowls (not pictured, the manager's call). Key room torches and burial troughs: lit by the walker.",
 "The brazier is unlit on arrival and lit by the walker. The walker's torch is lit at the oil lamp on the camp map table.",
 "Sixteen torches, one on each pillar after the first, all lit by the walker's touch; none catches by itself. The planned path keeps eight stops on alternate sides; the other eight may be lit, not on the planned path.",
 "Accepted as recommended: planning numbers until a play test.",
 "Accepted as recommended: both doors stand open and the slab stays jammed."]
assert len(RULED) == len(choices) == 29, len(choices)
for c_, r_ in zip(choices, RULED): c_["ruled"] = r_; c_["for"] = "ruled by the manager"
THINGS = {"P01": "the height of the cliff behind the camp (the grey cliff tops are out of frame)",
          "P02": "the drift's left to right rise",
          "P03": "the right ceiling edge of the ramp, and the slope (03 reads level; the ramp drops 3.5 over 28)",
          "P04": "the size of the far door (built 4.0 x 6.0; 04 reads about 5.3 x 8 by the column rows)",
          "P05": "the parts of the treasury off the carved wall", "P06": "the shut gilded leaves of the far door",
          "P07": "the heights in the key room (the far door reads 1.65 high against 2.0 built, the far torch 1.1 up against 1.9)",
          "P08": "the far end of the gallery (black in 08)",
          "P09": "where the scorpion stands (09 has it at the key room end; the fight is at the far end, as the outline)",
          "P10": "the eye height (a raised view, about 3 above the floor), the short troughs and the front step",
          "P11": "the lid's push and the fire beside the box",
          "P12": "the end wall of the gallery (12 shows it much nearer than the gallery's length allows)",
          "LOOK": "the height of the kings in the frame (the nearest crown is just over the mark) and where the scorpion stands",
          "P13": "the whole view: 13 is being remade and the layout keeps the slot canyon and the closed court"}
diffs = []
for code_ in sorted(FITS):
    v_ = FITS[code_]["verdict"]
    if "FAIL" in v_ or "PART" in v_ or code_ == "P09": diffs.append(f"{code_[1:] if code_ != 'LOOK' else 'Look pick R2 1B'} ({v_ if v_ != 'PASS' else 'passes as a picture'}): look target only for {THINGS[code_]}.")
diffs += ["06, the gilded leaves: look target only for the shut gilded door leaves; the doorway is built open and plain inside the gilded surround, under the sun disc, between the two pillars.",
          "10, the 1.25 scale: look target only for the room's proportions against its doorway; the chamber is built 1.25 times the size 10 reads (6.25 x 7.5 against 5 x 6, sarcophagus 1.0 high against about 0.6 to 0.8) while the doorway stays 2.2 wide, and the ceiling is 4.2. The camera that lines 10 up now stands 3.1 above the floor (2.7 before the scale).",
          "11, the 1.25 scale: look target only for the mask against the box; the box is built 1.5 wide and the mask stays life size, so the mask fills less of the box than 11 shows."]
layout["differences"] = diffs
UNIT = {"1": "camp", "2": "front", "3": "ramp", "4": "pillars", "4a": "treasury", "5": "bridge", "6": "keyroom", "7": "gallery", "8": "burial", "9": "escape"}
FLOOR = {"1": (G, "Open sand, level."), "2": (G, "Court and canyon sand; the drift rises to the threshold at 0."), "3": (0.0, "Slopes from 0 at the threshold down to -3.5 at the foot, 28 m on."),
         "4": (F, ""), "4a": (F, ""), "5": (F, "Both ledges and the bridge deck; the shaft floor is 12 lower."), "6": (F, ""), "7": (F, ""), "8": (F, "One floor level (ruled); the raised stepped floor under the sarcophagus is 0.5 higher."), "9": (F, "Runs from -3.5 in the tomb up the ramp to 0, then down the drift to -1.2 outside.")}
OBST = {"3": ("darts", [0, 0, 0], "The top of the ramp, on the threshold."), "5": ("blade bridge", [0, F, -55.0], "The near ledge."),
        "6": ("spiked ceiling", [0, F, -65.0], "The key room door, on the far ledge side."), "7": ("scorpion", [KD, F, GZ0], "The gallery door from the key room.")}
for a_ in layout["areas"]:
    a_["unit"] = UNIT[a_["id"]]; a_["floor_level"] = round(FLOOR[a_["id"]][0], 3)
    if FLOOR[a_["id"]][1]: a_["floor_note"] = FLOOR[a_["id"]][1]
    a_["doors"] = [{"name": o_["name"], "centre": o_["centre"], "width": o_["width"], "height": o_["height"], "leads_to": o_["leads_to"]} for o_ in a_["openings"]]
    if a_["id"] in OBST: a_["obstacle_start"] = {"obstacle": OBST[a_["id"]][0], "p": r3(OBST[a_["id"]][1]), "note": OBST[a_["id"]][2] + " A walker caught by this obstacle is set back to here."}
layout["added_fields"].update({"for": "choices only: who ruled", "ruled": "choices only: the manager's ruling in one line", "differences": "top level: what stays a look target only, for the kit's Settled differences",
    "lit_by": "fires: what lights it", "on_planned_path": "gallery torches: whether the planned path stops at it", "unit": "the kit's unit id for the area", "floor_level": "the area's walking floor, y in metres", "floor_note": "where the floor is not one level",
    "doors": "the area's openings again under the kit's name", "obstacle_start": "where a walker is set back to", "turn_y_deg (area)": "area 1 only: the camp is turned to face the canyon mouth", "bounds_note": "area 1 only"})
"""
sub('json.dump(layout, open(f"{OUT}/planning/', POST + 'json.dump(layout, open(f"{OUT}/planning/')
open("build.py", "w").write(t)
