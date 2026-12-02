# Desert Tomb Expedition - World Layout builder (throwaway planning code, not the build).
# 1 builds the boxes from the World Inventory sizes, 2 solves one camera per scene picture by least squares,
# 3 places loose props that only a picture locates (through that picture's solved camera), 4 writes the JSON.
import json, math, subprocess
import numpy as np
from scipy.optimize import least_squares

OUT = "/home/user/workspace/layout/desert"
W, H = 2720, 1530
EYE = 1.65
F = -3.5          # floor level of every room after the ramp (CHOSEN: ramp drop 3.5)
G = -1.2          # outside ground level (CHOSEN)
RAMP_A = math.degrees(math.atan(3.5 / 28.0))
ra = math.radians(RAMP_A)
RAMP_L = 28.0 / math.cos(ra)

def r3(v): return [round(float(x), 3) for x in v]

def S(name, kind, centre, size, shape="box", turn=0, moves=False, basis="ESTIMATED", note="", **extra):
    d = {"name": name, "kind": kind, "shape": shape, "centre": r3(centre), "size": r3(size),
         "turn_y_deg": turn, "moves": moves, "basis": basis, "note": note}
    d.update(extra)
    return d

def BX(name, kind, x0, x1, y0, y1, z0, z1, **kw):
    return S(name, kind, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], [abs(x1 - x0), abs(y1 - y0), abs(z1 - z0)], **kw)

def R(x, h, s):
    "ramp local (across, height above the ramp floor, distance down the slope from the door) to world"
    return np.array([x, -s * math.sin(ra) + h * math.cos(ra), -s * math.cos(ra) - h * math.sin(ra)])

def RS(name, kind, x, h, s, size, **kw):
    "ramp solid: centre in ramp local coordinates, size (across, height, along the slope)"
    return S(name, kind, R(x, h, s), size, tilt_x_deg=round(-RAMP_A, 3), **kw)

def wall_z(name, z0, z1, x0, x1, y0, y1, openings=(), **kw):
    "wall across the route (in an x-y plane), split round rectangular openings (xc, width, y_bottom, height)"
    out = []; xs = x0
    for i, (xc, w, yb, h) in enumerate(sorted(openings)):
        if xc - w / 2 > xs: out.append(BX(f"{name}, part left of opening {i+1}", "wall", xs, xc - w / 2, y0, y1, z0, z1, **kw))
        if yb + h < y1: out.append(BX(f"{name}, part over opening {i+1}", "wall", xc - w / 2, xc + w / 2, yb + h, y1, z0, z1, **kw))
        if yb > y0: out.append(BX(f"{name}, part under opening {i+1}", "wall", xc - w / 2, xc + w / 2, y0, yb, z0, z1, **kw))
        xs = xc + w / 2
    if xs < x1: out.append(BX(f"{name}, part right of the openings" if openings else name, "wall", xs, x1, y0, y1, z0, z1, **kw))
    return out

def wall_x(name, x0, x1, z0, z1, y0, y1, openings=(), **kw):
    "wall along the route (in a z-y plane), split round openings (zc, width, y_bottom, height); z0 > z1"
    out = []; zs = z0
    for i, (zc, w, yb, h) in enumerate(sorted(openings, reverse=True)):
        if zc + w / 2 < zs: out.append(BX(f"{name}, part before opening {i+1}", "wall", x0, x1, y0, y1, zs, zc + w / 2, **kw))
        if yb + h < y1: out.append(BX(f"{name}, part over opening {i+1}", "wall", x0, x1, yb + h, y1, zc + w / 2, zc - w / 2, **kw))
        zs = zc - w / 2
    if zs > z1: out.append(BX(f"{name}, part after the openings" if openings else name, "wall", x0, x1, y0, y1, zs, z1, **kw))
    return out

areas = {}
choices = []
def area(id_, name, bmin, bmax):
    areas[id_] = {"id": id_, "name": name, "bounds": {"min": bmin, "max": bmax}, "solids": [], "openings": [], "path": [], "fires": [], "cameras": []}
    return areas[id_]
def P(p, stop=0, note=""): return {"p": r3(p), "stop_s": stop, "note": note}
def O(name, centre, w, h, to, basis="CHOSEN"): return {"name": name, "centre": r3(centre), "width": w, "height": h, "leads_to": to, "basis": basis}
def FI(name, p, state): return {"name": name, "p": r3(p), "state": state}
LIT, BURN = "lit by the walker", "burning on arrival"

# ---------------------------------------------------------------- AREA 1 the dig camp
a = area("1", "The dig camp", [-6, G, 22], [6, G + 30, 37])
a["solids"] += [
    BX("Sand ground of the camp", "floor", -14, 14, G - 0.3, G, 22, 40, basis="CHOSEN", note="Inventory: camp 15 long, 12 wide, open sand. Drawn wider so the cameras see ground; the camp itself is the bounds."),
    BX("Cliff, left of the canyon gap", "rock", -31.25, -1.25, G, G + 30, 10, 22, note="Inventory: cliffs 30 high. One mass, 12 thick, cut by the slot canyon."),
    BX("Cliff, right of the canyon gap", "rock", 1.25, 31.25, G, G + 30, 10, 22, note="Inventory: cliffs 30 high."),
]
# camp props are placed after the P01 camera is set (see below)
a["openings"] += [O("Canyon gap in the cliff behind the camp", [0, G + 7.5, 22], 2.5, 15, "2", "ESTIMATED")]

# ---------------------------------------------------------------- AREA 2 canyon and tomb front
a = area("2", "The canyon and the tomb front", [-3.5, G, 0], [3.5, G + 15, 22])
a["solids"] += [
    BX("Canyon and court ground", "floor", -3.5, 3.5, G - 0.3, G, 0, 22, basis="CHOSEN", note="Level sand 1.2 below the threshold. Canyon length 12 CHOSEN (inventory: UNKNOWN); court 10 long, 7 wide (inventory)."),
    BX("Court wall of rock, left", "rock", -13.25, -3.5, G, G + 30, 0, 10, note="Court 7 wide (inventory)."),
    BX("Court wall of rock, right", "rock", 3.5, 13.25, G, G + 30, 0, 10, note="Court 7 wide (inventory)."),
    S("Sand drift up to the door", "floor", [0, -0.6 - 0.2 * math.cos(math.radians(10.62)), 3.8 + 0.2 * math.sin(math.radians(10.62))], [7, 0.4, 6.51], tilt_x_deg=10.62, basis="CHOSEN",
      note="Sand, drawn as a tilted slab: level with the threshold at the door, down to the court ground 6.4 m out. Inventory: drift 7 wide, rising about 2.5 from left to right; the left to right rise is drawn as the next box."),
    BX("Sand drift, high side burying the right figure to the lap", "floor", 0.75, 3.5, G, 0.3, 0.3, 3.2, basis="CHOSEN", note="Inventory: the right figure is buried to the lap."),
    BX("Tomb front, carved face left of the door", "wall", -2.2, -0.6, G, 3.7, 0, 0.3, note="Inventory: front 4.4 wide, 3.7 high above the sand."),
    BX("Tomb front, carved face right of the door", "wall", 0.6, 2.2, G, 3.7, 0, 0.3),
    BX("Tomb front, lintel and star frieze over the door", "wall", -0.6, 0.6, 3.2, 3.7, 0, 0.3, note="Frieze 4.2 long, 0.35 high sits at the top of the face."),
    BX("Cliff left of the recess", "rock", -3.5, -2.2, G, G + 30, 0, 1.1, basis="CHOSEN", note="Recess depth 0.8 CHOSEN (no source)."),
    BX("Cliff right of the recess", "rock", 2.2, 3.5, G, G + 30, 0, 1.1, basis="CHOSEN"),
    BX("Cliff over the recess", "rock", -2.2, 2.2, 3.7, G + 30, 0, 1.1, basis="CHOSEN"),
    BX("Seated stone figure, left", "statue", -2.25, -0.55, G, G + 3.6, 0.3, 1.8, note="Inventory: 3.6 high seated, 1.7 wide. Depth 1.5 CHOSEN."),
    BX("Seated stone figure, right", "statue", 0.55, 2.25, G, G + 3.6, 0.3, 1.8, note="Buried to the lap by the drift."),
    BX("Door slab with the socket ring", "wall", -0.6, 0.6, 0, 3.2, 0, 0.3, moves=True, basis="CHOSEN",
       note="Rest: shut, as P02. Travels 3.2 straight down into the floor when the sun disc is turned. Inventory: 1.2 wide (an assumption), 3.2 high above the sand, lower part buried; the buried part is not drawn: the sand at the door is taken as the threshold level."),
    S("Socket ring on the door slab", "prop", [0, 0.9, 0.32], [0.9, 0.9, 0.04], note="Inventory: 0.9 across, centre 0.9 above the sand. Travels down with the slab."),
]
for i, (x, z, s) in enumerate([(-2.6, 9.0, 0.9), (-1.9, 7.4, 0.5), (2.9, 8.6, 1.2), (2.0, 9.4, 0.6), (-0.9, 10.6, 0.4), (-2.4, 11.2, 1.0), (1.6, 10.8, 0.5), (-1.0, 11.6, 0.3)]):
    a["solids"].append(S(f"Loose rock {i+1} at the canyon mouth", "rock", [x if abs(x) < 1.25 or z < 10 else math.copysign(0.9, x), G + s * 0.3, z], [s, s * 0.6, s * 0.8], basis="CHOSEN", note="Inventory: about 8 rocks, 0.3 to 1.2 across. Positions CHOSEN near where P02 has them."))
a["openings"] += [O("Canyon mouth onto the court", [0, G + 7.5, 10], 2.5, 15, "2 (court)", "ESTIMATED"),
                  O("Tomb doorway (behind the door slab)", [0, 1.6, 0], 1.2, 3.2, "3", "ESTIMATED")]

# ---------------------------------------------------------------- AREA 3 entry ramp
a = area("3", "The entry ramp", [-2.25, F, -28], [2.25, 4.2, 0])
a["solids"] += [
    RS("Ramp floor of stone slabs", "floor", 0, -0.15, RAMP_L / 2, [4.5, 0.3, RAMP_L], basis="CHOSEN", note=f"Slope CHOSEN: 3.5 down over 28 ({RAMP_A:.1f} degrees, 1 in 8). Inventory: slope cannot be read in P03. Width 4.5 (inventory: 4 to 5.3)."),
    RS("Ramp ceiling", "ceiling", 0, 4.35, RAMP_L / 2, [4.5, 0.3, RAMP_L], basis="CHOSEN", note="Height 4.2 (inventory). P03 reads 3.1 to 3.6 by similar triangles: listed in choices."),
    RS("Ramp left wall with painted relief", "wall", -2.5, 2.1, RAMP_L / 2, [0.5, 4.8, RAMP_L]),
    RS("Ramp right wall with painted relief", "wall", 2.5, 2.1, RAMP_L / 2, [0.5, 4.8, RAMP_L]),
    RS("Raised floor stone (dart trap)", "step", 0.45, 0.06, 7.85, [1.4, 0.12, 0.9], moves=True, note="Rest: 0.12 proud. Presses down about 0.05. Position read from P03."),
    RS("Dart hole row, left wall", "prop", -2.24, 1.4, 8.0, [0.04, 0.14, 3.6], basis="CHOSEN", note="6 or 7 holes 0.12 across, 1.4 above the floor; the row is centred on the raised stone (CHOSEN)."),
    RS("Dart hole row, right wall", "prop", 2.24, 1.4, 8.0, [0.04, 0.14, 3.6], basis="CHOSEN", note="Darts cross 4.5 wall to wall."),
    RS("Brazier on a tripod", "prop", 1.85, 0.525, 5.3, [0.5, 1.05, 0.5], shape="cylinder", note="Inventory: 1.05 high, bowl 0.5 across. Position read from P03."),
    RS("Wall torch, left, first", "prop", -2.15, 2.4, 15, [0.15, 0.6, 0.15], basis="CHOSEN", note="Height 2.4 read from P03; distances down the ramp CHOSEN (15, 20, 25)."),
    RS("Wall torch, right", "prop", 2.15, 2.4, 20, [0.15, 0.6, 0.15], basis="CHOSEN"),
    RS("Wall torch, left, second", "prop", -2.15, 2.4, 25, [0.15, 0.6, 0.15], basis="CHOSEN"),
]
a["solids"] += wall_z("Wall at the foot of the ramp (hall near wall)", -27.5, -28, -5, 5, F, F + 9, [(0, 4.5, F, 4.2)], basis="CHOSEN", note="The ramp opens into the hall at its full section (CHOSEN; no picture shows this end).")
a["openings"] += [O("Foot of the ramp into the hall", [0, F + 2.1, -28], 4.5, 4.2, "4")]
a["fires"] += [FI("Brazier", R(1.85, 1.1, 5.3), BURN), FI("Wall torch, left, first", R(-2.15, 2.7, 15), LIT), FI("Wall torch, right", R(2.15, 2.7, 20), LIT), FI("Wall torch, left, second", R(-2.15, 2.7, 25), LIT)]

# ---------------------------------------------------------------- AREA 4 hall of pillars
a = area("4", "The hall of pillars", [-5, F, -53], [5, F + 9, -28])
COLZ = [-31.5, -37.0, -42.5, -48.0]
a["solids"] += [BX("Hall floor", "floor", -5, 5, F - 0.3, F, -53, -28, note="Inventory: 25 long, 10 wide, 9 high."),
                BX("Hall ceiling", "ceiling", -5, 5, F + 9, F + 9.3, -53, -28),
                S("Hole in the roof", "void", [0, F + 9.15, -40], [1.5, 0.4, 1.5], basis="CHOSEN", note="1.5 across (inventory). Position CHOSEN on the centre line, mid hall; the sun shaft falls from it to the big mirror.")]
a["solids"] += wall_x("Hall left wall", -5.5, -5, -28, -53, F, F + 9)
a["solids"] += wall_x("Hall right wall", 5, 5.6, -28, -53, F, F + 9, [(-39.75, 1.2, F, 2.0)], basis="CHOSEN", note="Treasury door position CHOSEN: right wall, between the second and third columns.")
for side, sx in (("left", -1), ("right", 1)):
    for i, z in enumerate(COLZ):
        a["solids"].append(S(f"Column block, {side} {i+1}", "plinth", [sx * 3.9, F + 0.25, z], [2.2, 0.5, 2.2], shape="cylinder", note="Inventory: 2.2 across, 0.5 high."))
        a["solids"].append(S(f"Column, {side} {i+1}", "pillar", [sx * 3.9, F + 0.5 + 4.25, z], [1.8, 8.5, 1.8], shape="cylinder", basis="CHOSEN", note="Inventory: 1.8 across, 8.5 high, 4 a side visible. Spacing 5.5 and row at x 3.9 CHOSEN from P04. In the escape: comes down."))
    if side == "left":
        a["solids"].append(BX("Oil trough, left", "prop", -2.85, -2.25, F, F + 0.7, -52, -29, note="Inventory: 0.6 wide, 0.7 high, the length of the hall; clear aisle 4.5."))
    else:
        a["solids"].append(BX("Oil trough, right, near part", "prop", 2.25, 2.85, F, F + 0.7, -39.05, -29, basis="CHOSEN", note="A 1.4 gap is CHOSEN in the right trough so the walker can reach the treasury door."))
        a["solids"].append(BX("Oil trough, right, far part", "prop", 2.25, 2.85, F, F + 0.7, -52, -40.45, basis="CHOSEN"))
a["solids"] += wall_z("Hall far wall", -53, -54, -5, 5, F, F + 9, [(0, 1.8, F, 3.1)], note="1.0 thick CHOSEN.")
a["solids"] += [BX("Far door frame, left jamb", "wall", -1.5, -0.9, F, F + 4.2, -53, -52.8, note="Inventory: frame 3.0 wide, 4.2 high."),
                BX("Far door frame, right jamb", "wall", 0.9, 1.5, F, F + 4.2, -53, -52.8),
                BX("Far door frame, lintel", "wall", -0.9, 0.9, F + 3.1, F + 4.2, -53, -52.8),
                BX("Far door leaf, left, with half the gold sun seal", "wall", -0.9, 0, F, F + 3.1, -53.25, -53, moves=True, basis="CHOSEN", note="Rest: shut. CHOSEN: slides 0.9 sideways into the wall when the seal glows (the outline does not say how it opens). Seal 1.0 across, centre 1.85 above the floor."),
                BX("Far door leaf, right, with half the gold sun seal", "wall", 0, 0.9, F, F + 3.1, -53.25, -53, moves=True, basis="CHOSEN", note="Rest: shut. Slides 0.9 sideways into the wall.")]
a["openings"] += [O("Far door of the hall", [0, F + 1.55, -53], 1.8, 3.1, "5", "ESTIMATED"), O("Treasury door", [5.3, F + 1.0, -39.75], 1.2, 2.0, "4a")]
a["fires"] += [FI("Oil trough, left", [-2.55, F + 0.8, -29.5], LIT), FI("Oil trough, right", [2.55, F + 0.8, -29.5], LIT)]

# ---------------------------------------------------------------- AREA 4a treasury
a = area("4a", "The side room (treasury)", [5.6, F, -42.25], [11.6, F + 2.6, -37.25])
a["solids"] += [BX("Treasury floor", "floor", 5.6, 11.6, F - 0.3, F, -42.25, -37.25, basis="CHOSEN", note="Inventory: 6 long, 5 wide, 2.6 high; the depth is a guess (back wall not visible). Long side runs away from the hall (CHOSEN)."),
                BX("Treasury rock ceiling", "ceiling", 5.6, 11.6, F + 2.6, F + 2.9, -42.25, -37.25),
                BX("Treasury carved wall (left as you enter)", "wall", 5.6, 11.6, F, F + 2.6, -42.55, -42.25, note="Carved panels 4 long, 2 high; the hidden drawing is on this wall."),
                BX("Treasury right wall", "wall", 5.6, 11.6, F, F + 2.6, -37.25, -36.95),
                BX("Treasury back wall", "wall", 11.6, 11.9, F, F + 2.6, -42.25, -37.25, basis="CHOSEN", note="Not visible in P05 (black).")]
a["openings"] += [O("Treasury door", [5.3, F + 1.0, -39.75], 1.2, 2.0, "4")]

# ---------------------------------------------------------------- AREA 5 blade bridge
BW = 2.75  # half width, CHOSEN
a = area("5", "The blade bridge", [-BW, F - 12, -65], [BW, F + 8, -54])
a["solids"] += [BX("Near ledge", "floor", -BW, BW, F - 12, F, -56, -54, basis="CHOSEN", note="Depth 2.0 CHOSEN (inventory: cut by the frame). Chamber width 5.5 CHOSEN (inventory 8; P06 reads 5 to 6)."),
                BX("Far ledge", "floor", -BW, BW, F - 12, F, -65, -63.5, note="Inventory: 1.5 deep."),
                BX("Shaft floor", "floor", -BW, BW, F - 12.3, F - 12, -63.5, -56, basis="CHOSEN", note="Depth 12 CHOSEN (inventory: UNKNOWN). Not meant to be seen: the shaft falls into black."),
                S("Shaft", "void", [0, F - 6, -59.75], [2 * BW, 12, 7.5], basis="CHOSEN", note="7.5 across (inventory)."),
                BX("Bridge chamber ceiling", "ceiling", -BW, BW, F + 8, F + 8.3, -65, -54, basis="CHOSEN", note="8 above the ledges CHOSEN (inventory: more than 6)."),
                S("Stone bridge, no rails", "platform", [0, F - 3.75, -63.3], [1.6, 0.4, 7.5], tilt_x_deg=90, moves=True, basis="CHOSEN",
                  note="Rest (CHOSEN): hinged at the far ledge, hanging straight down in the shaft. Travels a quarter turn (90 degrees) up to level when the chain is pulled; its free end moves about 10.6 m along the arc. Inventory: 7.5 long, 1.6 wide, 0.4 thick. In the escape: breaks apart behind the walker.",
                  shown={"centre": [0, F - 0.2, -59.75], "tilt_x_deg": 0}),
                S("Pull chain for the bridge", "prop", [2.2, F + 1.5, -55.6], [0.1, 3.0, 0.1], moves=True, basis="CHOSEN", note="No picture shows it. Position CHOSEN: near ledge, right of the bridge. Travels about 0.5 down when pulled."),
                S("Painted gilded pillar, left of the far door", "pillar", [-1.6, F + 4, -64.5], [0.85, 8, 0.85], shape="cylinder", note="Inventory: 0.85 across, over 6 high."),
                S("Painted gilded pillar, right of the far door", "pillar", [1.6, F + 4, -64.5], [0.85, 8, 0.85], shape="cylinder"),
                S("Fire bowl, left, on the far ledge", "prop", [-2.1, F + 0.3, -64.2], [1.0, 0.6, 1.0], shape="cylinder", note="Inventory: 1.0 across, 0.6 high."),
                S("Fire bowl, right, on the far ledge", "prop", [2.1, F + 0.3, -64.2], [1.0, 0.6, 1.0], shape="cylinder")]
a["solids"] += wall_x("Bridge chamber left wall", -BW - 0.5, -BW, -54, -65, F - 12, F + 8)
a["solids"] += wall_x("Bridge chamber right wall", BW, BW + 0.5, -54, -65, F - 12, F + 8)
a["solids"] += wall_z("Bridge chamber far wall", -65, -66, -BW, BW, F, F + 8, [(0, 1.2, F, 2.2)], basis="CHOSEN", note="Laid out as the outline has it: a plain doorway to the key room. P06 shows a shut gilded door under a sun disc (logged miss).")
BLZ = [-57.4, -58.9, -60.4, -61.9]
sw = math.degrees(math.asin(1.75 / 7.45))
for i, z in enumerate(BLZ):
    extra = {}
    if i == 0: extra["shown"] = {"centre": [-1.75, F + 0.55 + 0.21, z], "tilt_z_deg": round(-sw, 1)}
    if i == 1: extra["shown"] = {"centre": [1.75, F + 0.55 + 0.21, z], "tilt_z_deg": round(sw, 1)}
    a["solids"].append(S(f"Bronze blade {i+1}", "prop", [0, F + 0.55, z], [1.5, 0.7, 0.08], moves=True, basis="CHOSEN",
                         note="Rest: hanging plumb over the bridge centre line, lower edge 0.2 above the deck. Swings 1.75 to each side (3.5 in all; inventory 3 to 4) on chains 7.45 long from the ceiling, out of step with the others. Blade 1.5 x 0.7 (inventory; briefs STATED as tall as a person). Spacing 1.5 along the bridge CHOSEN. In the escape: falls into the shaft.", **extra))
a["openings"] += [O("Far door of the hall", [0, F + 1.55, -54], 1.8, 3.1, "4", "ESTIMATED"), O("Doorway on the far ledge", [0, F + 1.1, -65], 1.2, 2.2, "6", "ESTIMATED")]
a["fires"] += [FI("Fire bowl, left, far ledge", [-2.1, F + 0.7, -64.2], LIT), FI("Fire bowl, right, far ledge", [2.1, F + 0.7, -64.2], LIT)]

# ---------------------------------------------------------------- AREA 6 key room
GW0 = 4.4
KX = -0.6  # room centre x: P07 has the far door 0.6 right of the room centre, so the room sits 0.6 left of the route axis
KD = 0.0
a = area("6", "The key room", [KX - 2, F, -70], [KX + 2, F + 3, -66])
a["solids"] += [BX("Key room floor", "floor", KX - 2, KX + 2, F - 0.3, F, -70, -66, note="Inventory: 4 x 4 x 3."),
                BX("Key room fixed ceiling (above the spiked slab)", "ceiling", KX - 2, KX + 2, F + 3.45, F + 3.75, -70, -66, basis="CHOSEN"),
                BX("Pedestal", "plinth", KX - 0.4, KX + 0.4, F, F + 1.0, -68.4, -67.6, note="Inventory: 0.8 x 0.8, 1.0 high, in the middle."),
                S("Key on the pedestal", "prop", [KX, F + 1.04, -68], [0.35, 0.06, 0.12], moves=True, basis="CHOSEN", note="Lifted by the walker; lifting it starts the trap."),
                BX("Key room right wall", "wall", KX + 2, KX + 2.5, F, F + 3.75, -70, -66),
                BX("Entry door slab (way in)", "wall", -0.6, 0.6, F + 2.2, F + 4.4, -66, -65.7, moves=True, basis="CHOSEN", overhead=True,
                   note="Rest: up inside the wall over the doorway. Travels 2.2 down, shut, when the key is taken. CHOSEN: way in on the route axis, in line with the far door (no picture shows it; the P07 camera solves to this doorway)."),
                BX("Far door slab (way on)", "wall", KD - 0.5, KD + 0.5, F + 2.0, F + 4.0, -70.3, -70, moves=True, overhead=True,
                   note="Rest: up inside the wall. Travels 2.0 down when the key is taken (P07 shows it down), and 2.0 back up when the gears are jammed. Inventory: 1.0 wide, 2.0 high. On the route axis; the room centre is 0.6 to its left (read from P07).",
                   shown={"centre": [KD, F + 1.0, -70.15]}),
                BX("Spiked ceiling slab", "ceiling", KX - 1.5, KX + 1.5, F + 3.0, F + 3.45, -69.25, -66.75, moves=True, overhead=True,
                   note="Rest: underside 3.0 above the floor. Comes down: travel 3.0 to the floor (inventory); the spike tips reach the floor after 2.4. Slab 3.0 x 2.5, 0.45 thick. P07 shows it 0.7 down.",
                   shown={"centre": [KX, F + 2.525, -68]}),
                BX("Bronze spikes under the slab (about 45)", "prop", KX - 1.4, KX + 1.4, F + 2.4, F + 3.0, -69.15, -66.85, moves=True, overhead=True,
                   note="Spikes 0.5 to 0.7 long; drawn as one block 0.6 deep. Travels with the slab.", shown={"centre": [KX, F + 2.0, -68]}),
                BX("Gears in the recess (0.8 and 0.5 across)", "prop", KX - 2.35, KX - 2.2, F + 0.9, F + 1.9, -69.4, -68.6, moves=True, note="Turn while the ceiling comes down; stop when the pry bar is jammed in the teeth."),
                S("Wall torch, far wall", "prop", [KX - 0.89, F + 1.9, -69.9], [0.15, 0.6, 0.15], note="Position read from P07."),
                S("Wall torch, right wall", "prop", [KX + 1.9, F + 1.9, -67.4], [0.15, 0.6, 0.15], basis="CHOSEN", note="On the right wall (P07); distance along the wall CHOSEN.")]
a["solids"] += wall_x("Key room left wall with the gear recess", KX - 2.5, KX - 2, -66, -70, F, F + 3.75, [(-69.0, 1.0, F + 0.8, 1.4)], note="Recess 1.0 wide, 1.4 high, sill 0.8 above the floor (inventory); position along the wall read from P07.")
a["solids"] += [BX("Left wall under the gear recess (sill)", "wall", KX - 2.5, KX - 2, F, F + 0.8, -69.5, -68.5), BX("Back of the gear recess", "wall", KX - 2.9, KX - 2.5, F + 0.8, F + 2.2, -69.5, -68.5, basis="CHOSEN")]
a["solids"] += wall_z("Key room near wall", -65.99, -66, KX - 2, KX + 2, F, F + 3.75, [(0, 1.2, F, 2.2)], basis="CHOSEN")
a["solids"] += wall_z("Key room far wall", -70, -70.2, -GW0, GW0, F, F + 6.5, [(KD, 1.0, F, 2.0)], note="0.2 thick CHOSEN: P08 stands just through this doorway with the gallery wide open on both sides, so the wall cannot be thick. Drawn as wide and high as the gallery so it also closes the gallery's near end.")
a["openings"] += [O("Way in from the blade bridge", [0, F + 1.1, -66], 1.2, 2.2, "5"), O("Far door to the gallery", [KD, F + 1.0, -70], 1.0, 2.0, "7", "ESTIMATED")]
a["fires"] += [FI("Wall torch, far wall", [KX - 0.89, F + 2.2, -69.9], LIT), FI("Wall torch, right wall", [KX + 1.9, F + 2.2, -67.4], LIT)]

# ---------------------------------------------------------------- AREA 7 gallery of kings
GZ0, GZ1, GW = -70.2, -104.5, 4.4
KZ = [-75.4 - 3.5 * k for k in range(8)]
PZ = [-73.85 - 3.5 * k for k in range(9)]
a = area("7", "The gallery of kings", [-GW, F, GZ1], [GW, F + 6.5, GZ0])
a["solids"] += [BX("Gallery floor", "floor", -GW, GW, F - 0.3, F, GZ1, GZ0, basis="CHOSEN", note="Width 8.8 and height 6.5 CHOSEN from P08 (Look Round 2 brief STATED about 7 wide, 9 high). Length 34.3 CHOSEN (inventory 32): eight kings a side 3.5 apart, a 4.6 entry bay, a 2.2 end bay."),
                BX("Star ceiling between the beams", "ceiling", -2, 2, F + 6.5, F + 6.8, GZ1, GZ0, note="Inventory: 4 wide between the beams."),
                BX("Beam along the left side", "ceiling", -GW, -2, F + 5.5, F + 6.8, GZ1, GZ0, overhead=True, note="Underside at the pillar tops (5.5)."),
                BX("Beam along the right side", "ceiling", 2, GW, F + 5.5, F + 6.8, GZ1, GZ0, overhead=True),
                BX("Gallery left wall", "wall", -GW - 0.5, -GW, F, F + 6.8, GZ1, GZ0),
                BX("Gallery right wall", "wall", GW, GW + 0.5, F, F + 6.8, GZ1, GZ0),
                S("Sand cone under the ceiling crack", "prop", [0, F + 0.1, -85], [0.5, 0.2, 0.5], shape="cylinder", basis="CHOSEN", note="Inventory: 0.5 across; the trickle falls 6.5.")]
knames = {("left", 0): "King 1", ("left", 1): "King 6", ("left", 2): "King 3 (toppled against a pillar, broken plinth)", ("left", 3): "King 4",
          ("right", 0): "King 7", ("right", 1): "King 2", ("right", 2): "King 8 (P08: blue star robe, tall crown)", ("right", 3): "King 5 (probably)"}
for side, sx in (("left", -1), ("right", 1)):
    for k, z in enumerate(KZ):
        nm = knames.get((side, k), f"king {k+1} on the {side} (design not determined)")
        a["solids"].append(BX(f"Plinth, {side} {k+1}", "plinth", sx * 4.25, sx * 2.65, F, F + 0.7, z - 0.6, z + 0.6, note="Inventory: 1.6 wide, 1.2 deep, 0.7 high; aisle 5.3 between the plinths. P08 reads the 1.6 across the hall."))
        ex = {"tilt_z_deg": 18.0} if (side, k) == ("left", 2) else {}
        a["solids"].append(S(f"Gold king, {side} {k+1}: {nm}", "statue", [sx * 3.85, F + 0.7 + 1.75, z], [0.8, 3.5, 1.0], moves=True, basis="STATED",
                             note="3.5 high (STATED in the Look Round 2 and Design Studies briefs), 1.0 wide. Rest: standing. In the escape some topple across the aisle (a quarter turn about the front edge of the base). Order past the fourth on each side is not determined.", **ex))
    for k, z in enumerate(PZ):
        a["solids"].append(S(f"Painted gilded pillar, {side} {k+1}", "pillar", [sx * 3.95, F + 2.75, z], [0.9, 5.5, 0.9], shape="cylinder", basis="CHOSEN", note="Inventory: 0.9 across, 5.5 high. Against the wall, midway between the kings (CHOSEN from P08)."))
        if k >= 1:
            a["solids"].append(S(f"Wall torch on pillar, {side} {k+1}", "prop", [sx * 3.4, F + 2.0, z], [0.15, 0.9, 0.15], basis="CHOSEN", note="Inventory: 0.9 long, 3 a side visible. One on every pillar after the first CHOSEN."))
            a["fires"].append(FI(f"Wall torch on pillar, {side} {k+1}", [sx * 3.4, F + 2.5, z], LIT))
a["solids"] += wall_z("Gallery end wall", GZ1, GZ1 - 0.5, -GW, GW, F, F + 6.8, [(0, 2.2, F, 2.6)], basis="CHOSEN", note="Doorway to the burial chamber 2.2 wide (inventory, jambs in P10); height 2.6 CHOSEN.")
a["solids"].append(S("Giant scorpion", "prop", [-2.3, F + 0.6, -103.4], [1.6, 1.2, 3.0], turn=90, moves=True, basis="CHOSEN",
                     note="Rest (CHOSEN): in the dark end bay behind the last king on the left, lying along the end wall. Body 3.0 long (STATED); claws spread 6 to 7; sting carried 3.0 up. Comes out about 7 m to the middle of the aisle near z -96 for the fight (outline). P09 shows it at the other end of the hall, about 7.5 m from the P08 camera: drawn there for the camera match only.",
                     shown={"centre": [0, F + 0.9, -78.6], "turn_y_deg": 0, "size": [6.5, 1.8, 3.0]}))
a["openings"] += [O("Door from the key room", [KD, F + 1.0, GZ0], 1.0, 2.0, "6", "ESTIMATED"), O("Doorway to the burial chamber", [0, F + 1.3, GZ1], 2.2, 2.6, "8", "ESTIMATED")]

# ---------------------------------------------------------------- AREA 8 burial chamber
a = area("8", "The burial chamber", [-2.5, F, -111], [2.5, F + 3.5, -105])
PT = F + 0.4
a["solids"] += [BX("Burial chamber floor", "floor", -2.5, 2.5, F - 0.3, F, -111, -105, note="Inventory: 6 long, 5 wide, 3.5 high; the least sure of all the areas."),
                BX("Star ceiling", "ceiling", -2.5, 2.5, F + 3.5, F + 3.8, -111, -105, basis="CHOSEN", note="3.5 (inventory; hidden by smoke). P10 reads the star band top at about 2.4."),
                BX("Gold left wall", "wall", -3.0, -2.5, F, F + 3.5, -111, -105), BX("Gold right wall", "wall", 2.5, 3.0, F, F + 3.5, -111, -105),
                BX("Gold back wall with the sun disc", "wall", -2.5, 2.5, F, F + 3.5, -111.5, -111),
                BX("Star band round the wall top (back wall part)", "prop", -2.5, 2.5, F + 2.2, F + 2.4, -111, -110.98, note="0.2 high at 2.2 to 2.4 (inventory)."),
                BX("Raised floor: platform", "platform", -1.5, 1.5, F, PT, -110.4, -107.4, note="Inventory: 3.0 wide, 0.4 high, two steps. Length 3.0 CHOSEN."),
                BX("Raised floor: lower step", "step", -1.5, 1.5, F, F + 0.2, -107.4, -107.0, basis="CHOSEN"),
                BX("Sarcophagus box", "prop", -0.6, 0.6, PT, PT + 0.6, -110.3, -108.1, basis="CHOSEN", note="1.2 wide (inventory). Height 0.6 CHOSEN: inventory 1.2, P10 reads about 0.6 with the lid. Length 2.2 CHOSEN (inventory: not shown, 2.6 assumed). Foot toward the door."),
                BX("Sarcophagus lid", "prop", -0.6, 0.6, PT + 0.6, PT + 0.8, -110.3, -108.1, moves=True, basis="CHOSEN", note="Rest: on the box. Pushed 0.6 sideways toward +x (half its width, inventory), resting partly on the box. 0.2 thick CHOSEN (inventory 0.25).",
                   shown={"centre": [0.6, PT + 0.7, -109.2]}),
                S("Lock at the foot of the sarcophagus", "prop", [0, PT + 0.35, -108.08], [0.15, 0.15, 0.04], basis="CHOSEN", note="No picture shows the lock; centre of the foot end CHOSEN."),
                S("Gold burial mask on the body", "prop", [0, PT + 0.42, -109.95], [0.3, 0.2, 0.4], moves=True, basis="CHOSEN", note="Lifted by the walker; lifting it starts the collapse. Head end is the far end."),
                BX("Fire channel along the back wall", "prop", -2.5, 2.5, F, F + 0.3, -111, -110.6, note="Inventory: 5 long, 0.4 wide."),
                BX("Treasure along the left wall (chests, jars, stands)", "prop", -2.45, -1.75, F, F + 0.8, -110.2, -105.6, basis="CHOSEN", note="About 7 chests 0.5 to 0.7, 12 jars and vases, 6 bowls, 4 stands, in both heaps together; one block each side stands in for them."),
                BX("Treasure along the right wall (chests, jars, stands)", "prop", 1.75, 2.45, F, F + 0.8, -110.2, -105.6, basis="CHOSEN"),
                BX("Dark heap left of the platform", "prop", -2.3, -1.55, F, F + 0.3, -109.6, -108.8, note="0.8 across; coins or rubble, not determined."),
                BX("Dark heap right of the platform", "prop", 1.55, 2.3, F, F + 0.3, -109.6, -108.8)]
a["solids"] += wall_z("Burial chamber near wall (shared with the gallery end)", -105, -104.99, -2.5, 2.5, F, F + 3.5, [(0, 2.2, F, 2.6)], basis="CHOSEN")
a["openings"] += [O("Doorway from the gallery", [0, F + 1.3, -105], 2.2, 2.6, "7", "ESTIMATED")]
a["fires"] += [FI("Oil channel along the back wall", [0, F + 0.4, -110.8], LIT), FI("Short fire trough, left", [-0.65, F + 0.4, -106.0], LIT), FI("Short fire trough, right", [0.65, F + 0.4, -106.0], LIT)]

# ---------------------------------------------------------------- AREA 9 the escape (no copied boxes)
a = area("9", "The escape", [-GW, F, GZ1], [3.5, G + 15, 22])
a["solids"] += [
    S("Fallen king across the aisle (King 2 in P12), broken open at the waist", "statue", [-0.4, F + 0.35, -97.6], [3.5, 0.7, 1.0], turn=20, moves=True, basis="CHOSEN", note="State during the collapse only. 3.5 long. Lies about 6 m in front of the P12 camera. Which plinth it came from is not determined."),
    S("King falling from the right, caught at about 45 degrees (P12)", "statue", [2.0, F + 2.0, -92.9], [0.8, 3.5, 1.0], tilt_z_deg=45, moves=True, basis="CHOSEN", note="State during the collapse only. Turns about the front edge of its base; the base block lifts with it. Travels a quarter turn, its head about 5.5 m along the arc."),
    S("Sand cone on the gallery floor, 1", "prop", [-1.6, F + 0.3, -95.0], [1.5, 0.6, 1.5], shape="cylinder", basis="CHOSEN", note="Inventory: 3 cones, 0.5 to 1.5 across, under falling sand."),
    S("Sand cone on the gallery floor, 2", "prop", [0.2, F + 0.2, -90.0], [1.0, 0.4, 1.0], shape="cylinder", basis="CHOSEN"),
    S("Sand cone on the gallery floor, 3", "prop", [1.2, F + 0.1, -86.0], [0.5, 0.2, 0.5], shape="cylinder", basis="CHOSEN"),
    BX("Heap of boulders where the door was (about 20 blocks)", "rock", -3.0, 3.0, G, G + 2.5, 0.3, 3.0, moves=True, note="State after the collapse. Inventory: 6 wide, 2.5 high. The front falls in and seals the doorway as the walker gets out."),
    S("Large boulder on the sand, 1", "rock", [2.2, G + 0.6, 6.5], [2.6, 1.2, 1.6], turn=20, basis="CHOSEN", note="Inventory: 2 boulders 2 to 3 long on open sand (P13). Placed in the court CHOSEN, because the layout keeps the P02 canyon."),
    S("Large boulder on the sand, 2", "rock", [2.6, G + 0.4, 9.0], [2.0, 0.8, 1.2], basis="CHOSEN"),
    S("Camp lamp, seen far off", "prop", [1.5, G + 0.15, 31.0], [0.2, 0.3, 0.2], basis="CHOSEN", note="P13: a lantern standing on the sand (P01 has a small lamp on the table). Placed in the camp, in line with the straight canyon, so it can be seen from the court."),
]
a["changes"] = [
    {"area": "8", "what": "Floor shudders; sand pours through every seam; cracks run up the gold walls. Starts when the mask is lifted. Not pictured."},
    {"area": "7", "what": "Kings topple across the aisle (P12: one lying across it, one falling at 45 degrees); five or more sand streams fall the full 6.5 and build cones; about five ceiling chunks 0.6 to 1.0 across fall; pillars crack and shed their surface."},
    {"area": "6", "what": "The outline says nothing. CHOSEN: both doors stand open and the ceiling slab stays jammed, so the way back is clear."},
    {"area": "5", "what": "The bridge breaks apart behind the walker; the four blades fall into the shaft. Not pictured."},
    {"area": "4", "what": "Columns come down. Not pictured. Which columns, and where they land, is not determined; the aisle must stay passable."},
    {"area": "3", "what": "Sand pours down the ramp against the walker, who climbs 3.5 m over 28 m. Not pictured."},
    {"area": "2", "what": "The tomb front falls in and seals the doorway as the walker gets out: a heap of boulders 6 wide, 2.5 high where the door was, sand still pouring down the face. Night, stars, the camp lamp far off."},
]

# ================================================================ cameras
def cam_basis(p, yaw, pitch):
    f = np.array([math.sin(yaw) * math.cos(pitch), math.sin(pitch), -math.cos(yaw) * math.cos(pitch)])
    r = np.cross(f, [0, 1, 0]); r /= np.linalg.norm(r); u = np.cross(r, f)
    return f, r, u
def project(q, X):
    p, yaw, pitch, vf = np.array(q[:3]), q[3], q[4], q[5]
    f, r, u = cam_basis(p, yaw, pitch); Fp = (H / 2) / math.tan(math.radians(vf) / 2)
    d = np.asarray(X, float) - p; zc = max(d @ f, 1e-3)
    return np.array([W / 2 + Fp * (d @ r) / zc, H / 2 - Fp * (d @ u) / zc])
def backproject(q, px, py, plane_axis, plane_val):
    p, yaw, pitch, vf = np.array(q[:3]), q[3], q[4], q[5]
    f, r, u = cam_basis(p, yaw, pitch); Fp = (H / 2) / math.tan(math.radians(vf) / 2)
    d = f + r * (px - W / 2) / Fp - u * (py - H / 2) / Fp
    t = (plane_val - p[plane_axis]) / d[plane_axis]
    return p + t * d
def resid_one(q, lm):
    kind, name, pix, X = lm[0], lm[1], lm[2], lm[3]
    pr = project(q, X)
    if not isinstance(pix[0], (tuple, list)): return float(np.linalg.norm(pr - np.array(pix)))
    (x1, y1), (x2, y2) = pix
    n = np.array([y2 - y1, -(x2 - x1)], float); n /= np.linalg.norm(n)
    return float(abs((pr - np.array([x1, y1])) @ n))
def solve(q0, lms, free):
    q0 = np.array(q0, float); idx = [i for i in range(6) if free[i]]
    fit = [l for l in lms if l[0] in ("pt", "ln")]
    def fun(v):
        q = q0.copy(); q[idx] = v
        out = []
        for l in fit:
            pr = project(q, l[3])
            if l[0] == "pt": out += list(pr - np.array(l[2]))
            else:
                (x1, y1), (x2, y2) = l[2]; n = np.array([y2 - y1, -(x2 - x1)], float); n /= np.linalg.norm(n)
                out.append((pr - np.array([x1, y1])) @ n)
        return np.array(out)
    lo = np.array([-1e3, -1e3, -1e3, -math.pi, -1.2, 20.0])[idx]; hi = np.array([1e3, 1e3, 1e3, math.pi, 1.2, 85.0])[idx]
    if idx:
        res = least_squares(fun, q0[idx], bounds=(lo, hi), loss="soft_l1", f_scale=40.0)
        q = q0.copy(); q[idx] = res.x
    else: q = q0
    return q
def V(x): return ((x, 0), (x, H))   # vertical picture line

FITS = {}
def record(code, area_id, q, lms, words, verdict=None):
    f, r, u = cam_basis(q[:3], q[3], q[4])
    errs = [(l[1], l[0], resid_one(q, l)) for l in lms]
    fe = [e for (_, k, e) in errs if k in ("pt", "ln")]; ce = [e for (_, k, e) in errs if k == "chk"]
    mean = float(np.mean(fe)) if fe else None; worst = float(np.max(fe)) if fe else None
    cworst = float(np.max(ce)) if ce else None
    allworst = max([x for x in (worst, cworst) if x is not None], default=None)
    if verdict is None: verdict = "PASS" if (allworst is not None and allworst <= 0.05 * W) else "FAIL"
    num = (f"Solved by least squares on {len(fe)} landmarks: mean error {mean:.0f} px ({100*mean/W:.1f} percent of picture width), worst {worst:.0f} px ({100*worst/W:.1f} percent)." if fe else "Set by hand, not solved.")
    if ce: num += f" Checked, not used in the solve, {len(ce)} more: worst {cworst:.0f} px ({100*cworst/W:.1f} percent)."
    if words.startswith("Not solved"): num = num.replace("Solved by least squares on", "Measured on")
    fit = f"{verdict}. {num} {words}"
    cam = {"picture": code, "p": r3(q[:3]), "look_at": r3(np.array(q[:3]) + 10 * f), "vfov_deg": round(float(q[5]), 2), "fit": fit}
    areas[area_id]["cameras"].append(cam)
    FITS[code] = {"verdict": verdict, "mean_px": mean, "worst_px": worst, "check_worst_px": cworst, "n_fit": len(fe), "n_chk": len(ce),
                  "landmarks": [{"name": n, "used": k, "error_px": round(e, 1)} for (n, k, e) in errs], "area": area_id}
    return cam

# ---- P01 dig camp: hand-set (horizon and the canyon gap), props placed through it
q01 = np.array([0.5, G + 1.35, 36.3, 0.0, 0.0, 50.0])
q01 = solve(q01, [("ln", "canyon gap, centre line", V(1340), [0, G + 3, 22.0]), ("pt", "horizon (far ground straight ahead)", (1340, 520), [0.5, G, -5000.0])], [0, 0, 0, 1, 1, 0])
gp = lambda px, py, h=0.0: backproject(q01, px, py, 1, G + h)
crate = [gp(165, 1131, 0.3), gp(536, 1350, 0.3), gp(1519, 1147, 0.3), gp(1065, 994, 0.3)]
cc = np.mean(crate, axis=0); e1 = crate[2] - crate[1]; e2 = crate[0] - crate[1]
table = [gp(1839, 1176), gp(2348, 1264), gp(2491, 1182), gp(1982, 1110)]; tc = np.mean(table, axis=0); t1 = table[1] - table[0]; t2 = table[3] - table[0]
tent_door = gp(648, 920); stack = gp(1116, 860); crl = gp(322, 960); cre = gp(2633, 1250); cans = gp(1279, 900)
A1 = areas["1"]
A1["solids"] += [
    S("Open crate lined with straw (holds the torch, the pry bar and the sun disc)", "prop", [cc[0], G + 0.15, cc[2]], [1.1, 0.3, 0.6], turn=round(math.degrees(math.atan2(-e1[2], e1[0])), 1), note=f"Inventory: 1.1 x 0.6 x 0.3. Placed from P01 through its camera; the picture's rim reads {np.linalg.norm(e1):.2f} x {np.linalg.norm(e2):.2f} at that place."),
    S("Folding trestle map table", "prop", [tc[0], G + 0.375, tc[2]], [1.5, 0.75, 0.7], turn=round(math.degrees(math.atan2(-t1[2], t1[0])), 1), note=f"Inventory: 1.5 x 0.7, 0.75 high. Placed from P01 (feet); the feet read {np.linalg.norm(t1):.2f} x {np.linalg.norm(t2):.2f} apart."),
    S("Oil lamp on the table, lit", "prop", [tc[0] + 0.5, G + 0.875, tc[2] - 0.1], [0.12, 0.25, 0.12], basis="CHOSEN", note="0.25 high (inventory)."),
    S("Canvas ridge tent", "prop", [tent_door[0] - 1.2, G + 1.2, tent_door[2] - 1.6], [3.5, 2.4, 3.0], turn=-20, basis="CHOSEN", note="Inventory: 2.4 high, 3.5 wide, depth not shown (3.0 CHOSEN). Drawn as a box; the door pole was placed from P01."),
    S("Closed crates, stack of 3 right of the tent", "prop", [stack[0], G + 0.45, stack[2]], [1.6, 0.9, 0.5], note="Inventory: 0.8 x 0.5 x 0.45 each. Placed from P01."),
    S("Closed crate left of the tent", "prop", [crl[0], G + 0.225, crl[2]], [0.8, 0.45, 0.5], note="Placed from P01."),
    S("Closed crate at the right edge", "prop", [cre[0], G + 0.225, cre[2]], [0.8, 0.45, 0.5], note="Placed from P01."),
    S("Metal cans (2)", "prop", [cans[0], G + 0.175, cans[2]], [0.6, 0.35, 0.3], note="0.35 high. Placed from P01."),
]
A1["fires"] += [FI("Oil lamp on the map table", [tc[0] + 0.5, G + 1.0, tc[2] - 0.1], BURN)]
lm01 = [("ln", "canyon gap, centre line", V(1340), [0, G + 3, 22.0]), ("pt", "horizon (far ground straight ahead)", (1340, 520), [0.5, G, -5000.0]),
        ("chk", "tent ridge at the door (2.4 above the sand)", (631, 155), [tent_door[0], G + 2.4, tent_door[2]]),
        ("chk", "table top centre (0.75 above the middle of its feet)", (2170, 812), [tc[0], G + 0.75, tc[2]]),
        ("chk", "foot of the cliff at the gap", (1340, 545), [0, G, 22.0]),
        ("chk", "canyon gap, left edge at its base", (1293, 545), [-1.25, G, 22.0]), ("chk", "canyon gap, right edge at its base", (1420, 545), [1.25, G, 22.0])]
record("P01", "1", q01, lm01, "Set from the horizon and the canyon gap with the field of view CHOSEN at 50 degrees and the eye 1.35 above the sand. The camp pieces were placed on the sand from this picture through this camera, so their feet line up by construction; the checks are heights. Lines up: tent, crate, table, crates, the gap direction. Does not line up: the gap is about twice as wide in the grey boxes as in the picture (the cliff reads much farther off in P01 than the 15 m camp allows) and the cliff tops are out of frame.", verdict='PASS for the camp, FAIL at the cliff')

# ---- P02 tomb front
lm02 = [("pt", "door slab, top-left", (1305, 378), [-0.6, 3.2, 0.3]), ("pt", "door slab, top-right", (1499, 378), [0.6, 3.2, 0.3]),
        ("pt", "door slab at the sand, left", (1305, 880), [-0.6, 0, 0.3]), ("pt", "door slab at the sand, right", (1499, 880), [0.6, 0, 0.3]),
        ("pt", "socket ring centre", (1405, 728), [0, 0.9, 0.3]),
        ("pt", "recess, top-left corner", (1055, 262), [-2.2, 3.7, 1.1]), ("pt", "recess, top-right corner", (1768, 262), [2.2, 3.7, 1.1]),
        ("pt", "left figure, top of the rays", (1163, 476), [-1.4, G + 3.6, 1.05]), ("pt", "right figure, top of the rays", (1635, 476), [1.4, G + 3.6, 1.05]),
        ("pt", "left figure, feet on the sand", (1096, 1059), [-1.4, G, 1.8]),
        ("ln", "canyon mouth, left wall edge", ((963, 0), (740, 1150)), [-1.25, 2.0, 10.0]), ("ln", "canyon mouth, right wall edge", ((1840, 0), (1980, 1200)), [1.25, 2.0, 10.0])]
q02 = solve([0, G + EYE, 13, 0, 0, 45], lm02, [1, 0, 1, 1, 1, 1])
record("P02", "2", q02, lm02, "Lines up: the door slab, the socket, the recess, both seated figures, the canyon mouth. The drift is drawn as flat slabs, so its left to right rise is only roughly there.")

# ---- P03 entry ramp
lm03 = [("pt", "raised stone, near-left", (1153, 1157), R(-0.25, 0.12, 7.4)), ("pt", "raised stone, near-right", (1560, 1157), R(1.15, 0.12, 7.4)),
        ("pt", "raised stone, far-left", (1198, 1055), R(-0.25, 0.12, 8.3)), ("pt", "raised stone, far-right", (1534, 1055), R(1.15, 0.12, 8.3)),
        ("pt", "brazier bowl", (2063, 967), R(1.85, 1.0, 5.3)), ("pt", "brazier feet", (2090, 1450), R(1.85, 0, 5.3)),
        ("pt", "vanishing point of the corridor", (1250, 600), R(0, 1.9, 3000)),
        ("ln", "left floor edge", ((230, 1519), (1250, 600)), R(-2.25, 0, 4.5)), ("ln", "right floor edge", ((2470, 1519), (1250, 600)), R(2.25, 0, 4.5)),
        ("chk", "left ceiling edge", ((597, 0), (1250, 600)), R(-2.25, 4.2, 6)), ("chk", "right ceiling edge", ((2185, 0), (1250, 600)), R(2.25, 4.2, 6))]
lm03 = [(k if k != "chk" else "chk", n, p, X) for (k, n, p, X) in lm03]
q03 = solve([0, 1.6, -1.5, 0, -ra, 50], lm03, [1, 1, 1, 1, 1, 1])
def chk_line(q, lm):
    return resid_one(q, ("ln", lm[1], lm[2], lm[3]))

# ---- P04 hall of pillars
lm04 = [("pt", "column left 2, foot", (749, 1059), [-3.9, F + 0.5, COLZ[1]]), ("pt", "column left 3, foot", (967, 1008), [-3.9, F + 0.5, COLZ[2]]), ("pt", "column left 4, foot", (1085, 988), [-3.9, F + 0.5, COLZ[3]]),
        ("pt", "column right 2, foot", (1961, 1059), [3.9, F + 0.5, COLZ[1]]), ("pt", "column right 3, foot", (1747, 1008), [3.9, F + 0.5, COLZ[2]]), ("pt", "column right 4, foot", (1635, 988), [3.9, F + 0.5, COLZ[3]]),
        ("pt", "column left 4, capital top", (1085, 364), [-3.9, F + 9, COLZ[3]]),
        ("ln", "column left 1, inner edge", V(356), [-3.0, F + 3, COLZ[0]]), ("ln", "column right 1, inner edge", V(2358), [3.0, F + 3, COLZ[0]]),
        ("pt", "vanishing point of the hall", (1354, 924), [0, F + 1, -3000]),
        ("chk", "far door frame, top-left", (1177, 460), [-1.5, F + 4.2, -52.8]), ("chk", "far door frame, top-right", (1534, 460), [1.5, F + 4.2, -52.8]),
        ("chk", "far door frame, foot left", (1177, 1004), [-1.5, F, -52.8]), ("chk", "far door frame, foot right", (1534, 1004), [1.5, F, -52.8]),
        ("chk", "roof hole centre", (1344, 108), [0, F + 9, -40])]
q04 = solve([0, F + 1.0, -27, 0, 0, 55], lm04, [1, 1, 1, 1, 1, 1])
A4 = areas["4"]
for nm, (bx, by), big, turns in [("Bronze mirror on a stand, near right (the big one the sun shaft lands on)", (2006, 1335), True, True), ("Bronze mirror on a stand, left", (1092, 1117), False, True),
                                 ("Bronze mirror on a stand, far right", (1717, 1110), False, True), ("Bronze mirror on a stand, small, far", (1564, 1039), False, False)]:
    g = backproject(q04, bx, by, 1, F)
    g[2] = max(min(g[2], -29.5), -51.5); g[0] = max(min(g[0], 2.0), -2.0)
    A4["solids"].append(S(nm, "prop", [g[0], F + 0.8, g[2]], [0.6, 1.6, 0.3], moves=True, note="Inventory: stand 1.6 high, oval mirror 0.6 x 0.9. Turns on its stand by hand; does not travel. Foot placed from P04 through its solved camera, kept inside the aisle. P04 shows four mirrors, the outline three: see choices."))
MIR = [s for s in A4["solids"] if s["name"].startswith("Bronze mirror")]

# ---- P05 treasury: wall lines only, depth CHOSEN
ZL = -42.25; vp5 = (2643, 665)
lm05 = [("ln", "carved wall, floor line (near)", ((800, 1131), vp5), [8.0, F, ZL]), ("ln", "carved wall, floor line (far)", ((800, 1131), vp5), [10.5, F, ZL]),
        ("ln", "carved wall, top line (near)", ((536, 180), vp5), [8.0, F + 2.6, ZL]), ("ln", "carved wall, top line (far)", ((536, 180), vp5), [10.5, F + 2.6, ZL])]
q05 = solve([6.0, F + 1.35, -39.9, math.radians(90 - 38), 0, 50], lm05, [0, 1, 1, 1, 1, 0])
A4a = areas["4a"]
def fl5(px, py, h=0.0): return backproject(q05, px, py, 1, F + h)
wheel = backproject(q05, 851, 920, 2, ZL + 0.15)
c_low1 = fl5((1273 + 1676) / 2, 1233); c_low2 = fl5((1747 + 2022) / 2, 1335); c_open = fl5((1503 + 2083) / 2, 977, 0.45); jar1 = fl5(2165, 1499)
stat = backproject(q05, 1000, 800, 2, ZL + 0.35)
def clampT(g): return [min(max(g[0], 5.9), 11.3), g[1], min(max(g[2], ZL + 0.3), -37.55)]
A4a["solids"] += [
    S("Spoked wheel leaning on the carved wall", "prop", clampT([wheel[0], F + 0.5, wheel[2]]), [1.0, 1.0, 0.2], note="1.0 across. Placed from P05 through its camera."),
    S("Gold statue, toppled against the carved wall", "statue", clampT([stat[0], F + 0.8, stat[2]]), [0.5, 1.6, 0.5], tilt_z_deg=0, tilt_x_deg=-25, note="1.6 long, leaning. Placed from P05."),
    S("Chest, lower left of the stack", "prop", clampT([c_low1[0] + 0.25, F + 0.225, c_low1[2]]), [0.5, 0.45, 1.0], note="Chests 0.7 to 1.0 long, 0.45 high; 7 in all, 4 drawn. Placed from P05."),
    S("Chest, lower right of the stack", "prop", clampT([c_low2[0] + 0.25, F + 0.225, c_low2[2]]), [0.5, 0.45, 0.8], note="Placed from P05."),
    S("Open chest with the gold piece, on top of the stack", "prop", clampT([c_open[0] + 0.25, F + 0.675, c_open[2]]), [0.5, 0.45, 1.0], moves=True, note="The lid is levered up and tips back about 100 degrees. P05 shows it already open. Placed from P05."),
    S("Chest at the back, by the black", "prop", clampT([c_open[0] + 1.6, F + 0.225, c_open[2] + 0.3]), [0.5, 0.45, 0.9], basis="CHOSEN"),
    S("Clay jar, right foreground", "prop", clampT([jar1[0], F + 0.45, jar1[2]]), [0.55, 0.9, 0.55], shape="cylinder", note="0.9 high, 0.55 across; 3 in all. Placed from P05."),
    S("Clay jar, right, second", "prop", clampT([jar1[0] + 0.5, F + 0.45, jar1[2] + 0.55]), [0.55, 0.9, 0.55], shape="cylinder", basis="CHOSEN"),
    S("Clay jar, right, third", "prop", clampT([jar1[0] + 1.1, F + 0.45, jar1[2] + 0.7]), [0.55, 0.9, 0.55], shape="cylinder", basis="CHOSEN"),
    S("Gold vessels in a heap on drifted sand (about 12)", "prop", clampT([wheel[0] - 1.6, F + 0.2, ZL + 0.9]), [1.6, 0.4, 1.2], basis="CHOSEN", note="Left foreground in P05, in front of the carved wall."),
]
lm05c = lm05 + [("chk", "wheel centre (on the carved wall, 0.5 up)", (851, 920), [wheel[0], F + 0.5, ZL + 0.15])]
record("P05", "4a", q05, lm05c, "Solved from the two lines of the carved wall only (its floor line and its top line), with the field of view CHOSEN at 50 degrees and the camera CHOSEN 0.4 m inside the door. The wheel, chests, jars and statue were placed from this picture through this camera, so they line up by construction. Lines up: the carved wall, the room height 2.6, the props. Cannot be checked: the back wall and the room's depth (black in P05), the doorway (behind the viewer).", verdict="PASS, with the depth of the room unchecked")

# ---- P06 blade bridge
lm06 = [("pt", "bridge, near-left corner", (943, 1346), [-0.8, F, -56]), ("pt", "bridge, near-right corner", (1762, 1346), [0.8, F, -56]),
        ("pt", "bridge, far-left corner", (1204, 875), [-0.8, F, -63.5]), ("pt", "bridge, far-right corner", (1544, 875), [0.8, F, -63.5]),
        ("pt", "far doorway, top-left", (1244, 344), [-0.6, F + 2.2, -65]), ("pt", "far doorway, top-right", (1472, 344), [0.6, F + 2.2, -65]),
        ("pt", "far doorway, foot left", (1244, 824), [-0.6, F, -65]), ("pt", "far doorway, foot right", (1472, 824), [0.6, F, -65]),
        ("ln", "pillar left of the door, centre line", V(1024), [-1.6, F + 2, -64.5]), ("ln", "pillar right of the door, centre line", V(1692), [1.6, F + 2, -64.5]),
        ("pt", "fire bowl, left", (937, 732), [-2.1, F + 0.6, -64.2]), ("pt", "fire bowl, right", (1768, 742), [2.1, F + 0.6, -64.2]),
        ("chk", "far wall, left corner", V(851), [-BW, F + 3, -65]), ("chk", "far wall, right corner", V(1860), [BW, F + 3, -65])]
q06 = solve([0, F + 1.65, -52, 0, -0.1, 40], lm06, [1, 1, 1, 1, 1, 1])

# ---- P07 key room
lm07 = [("pt", "far door, foot left", (1737, 1254), [KD - 0.5, F, -70]), ("pt", "far door, foot right", (2114, 1254), [KD + 0.5, F, -70]),
        ("chk", "far door, top-left", (1737, 620), [KD - 0.5, F + 2, -70]), ("chk", "far door, top-right", (2114, 620), [KD + 0.5, F + 2, -70]),
        ("ln", "far wall, left corner", V(882), [KX - 2, F + 1.5, -70]), ("ln", "far wall, right corner", V(2495), [KX + 2, F + 1.5, -70]),
        ("pt", "pedestal top, front-left", (1018, 1110), [KX - 0.4, F + 1, -67.6]), ("pt", "pedestal top, front-right", (1727, 1094), [KX + 0.4, F + 1, -67.6]),
        ("pt", "pedestal top, back-left", (1147, 1059), [KX - 0.4, F + 1, -68.4]), ("pt", "pedestal top, back-right", (1656, 1049), [KX + 0.4, F + 1, -68.4]),
        ("chk", "gear recess sill, far end", (821, 1233), [KX - 2, F + 0.8, -69.5]), ("chk", "gear recess sill, near end", (118, 1397), [KX - 2, F + 0.8, -68.5]),
        ("chk", "far wall torch", (1330, 845), [KX - 0.89, F + 1.9, -69.9])]
q07 = solve([0.3, F + 1.5, -65.4, -0.2, 0, 50], lm07, [1, 1, 1, 1, 1, 1])

# ---- P08 gallery
lm08 = [("pt", "pillar left 1, foot", (576, 1151), [-3.95, F, PZ[1]]), ("pt", "pillar left 2, foot", (821, 1008), [-3.95, F, PZ[2]]), ("pt", "pillar left 3, foot", (953, 953), [-3.95, F, PZ[3]]), ("pt", "pillar left 4, foot", (1041, 920), [-3.95, F, PZ[4]]),
        ("pt", "pillar right 1, foot", (2140, 1151), [3.95, F, PZ[1]]), ("pt", "pillar right 2, foot", (1876, 1008), [3.95, F, PZ[2]]), ("pt", "pillar right 3, foot", (1747, 953), [3.95, F, PZ[3]]),
        ("ln", "pillar right 4, centre line", V(1656), [3.95, F + 2, PZ[4]]),
        ("pt", "vanishing point of the hall", (1350, 780), [0, F + 2, -5000]),
        ("pt", "nearest left plinth, top corner toward camera and aisle", (536, 1176), [-2.65, F + 0.7, KZ[0] + 0.6]), ("pt", "nearest right plinth, top corner toward camera and aisle", (2165, 1172), [2.65, F + 0.7, KZ[0] + 0.6]),
        ("chk", "nearest left king, crown top", (271, 104), [-3.85, F + 4.2, KZ[0]]), ("chk", "nearest right king, head top", (2420, 231), [3.85, F + 4.2, KZ[0]])]
q08 = solve([0, F + 2.0, -70.8, 0, 0, 55], lm08, [1, 1, 1, 1, 1, 1])

# ---- P10 burial chamber
lm10 = [("ln", "back wall, left corner", V(749), [-2.5, F + 1.2, -111]), ("ln", "back wall, right corner", V(1961), [2.5, F + 1.2, -111]),
        ("pt", "back wall, top of the star band", (1354, 344), [0, F + 2.4, -111]), ("pt", "back wall, floor line", (1354, 947), [0, F, -111]),
        ("pt", "sarcophagus foot, lid top-left", (1120, 855), [-0.6, PT + 0.8, -108.1]), ("pt", "sarcophagus foot, lid top-right", (1584, 855), [0.6, PT + 0.8, -108.1]),
        ("pt", "sarcophagus foot on the platform, left", (1120, 1086), [-0.6, PT, -108.1]), ("pt", "sarcophagus foot on the platform, right", (1584, 1086), [0.6, PT, -108.1]),
        ("ln", "doorway, left jamb", V(301), [-1.1, F + 1.5, -104.5]), ("ln", "doorway, right jamb", V(2420), [1.1, F + 1.5, -104.5]),
        ]
q10 = solve([0, F + 1.6, -103.3, 0, -0.05, 50], lm10, [1, 1, 1, 1, 1, 1])
areas["8"]["solids"] += [BX("Short fire trough, left of the steps", "prop", -0.85, -0.45, F, F + 0.3, -107.0, -105.4, basis="CHOSEN", note="Inventory: 1.6 long, 0.4 wide, 0.3 high. Set in front of the platform, either side of the way in. P10 has them 2 m deeper, where the inventory's platform stands (see the P10 camera)."),
                         BX("Short fire trough, right of the steps", "prop", 0.45, 0.85, F, F + 0.3, -107.0, -105.4, basis="CHOSEN")]
lm10 += [("chk", "short fire trough left, near end", (1091, 1275), [-0.65, F + 0.3, -105.4]), ("chk", "short fire trough right, near end", (1605, 1275), [0.65, F + 0.3, -105.4])]
lm10 += [("chk", "platform front step, foot", (1354, 1200), [0, F, -107.0])]

# ---- P11 mask close view: position CHOSEN, two angles solved
lm11 = [("pt", "mask face centre", (1330, 742), [0, PT + 0.42, -109.95]),
        ("ln", "box left rim, inner edge (near)", ((0, 1192), (1228, 47)), [-0.45, PT + 0.6, -109.3]), ("ln", "box left rim, inner edge (far)", ((0, 1192), (1228, 47)), [-0.45, PT + 0.6, -110.1]),
        ("chk", "lid left edge after the push (near)", ((2073, 0), (1849, 1519)), [0.0, PT + 0.8, -109.3])]
q11 = solve([0.25, PT + 1.45, -109.0, 0.0, -1.0, 50], lm11, [1, 0, 1, 1, 1, 0])

# ---- P13 escape outside: height and field of view CHOSEN
lm13 = [("pt", "left seated figure, head", (576, 517), [-1.4, G + 3.1, 1.05]), ("pt", "right seated figure, head", (1126, 640), [1.4, G + 3.1, 1.05]),
        ("pt", "boulder heap where the door was, centre", (902, 988), [0, G + 1.25, 1.6])]
q13 = solve([-2.5, G + EYE, 7.0, 0.5, 0.1, 50], lm13, [1, 0, 1, 1, 1, 0])
q13[0] = max(q13[0], -3.3)

def lines_as_ln(lms): return lms
record("P03", "3", q03, lm03, f"Laid out as the outline has it: the ramp drops 3.5 over 28 ({RAMP_A:.1f} degrees). The camera looks down along the slope, which is why the floor reads level in P03 (logged miss: the slope does not read). Lines up: the raised stone, the brazier, both floor edges, the vanishing point. Does not line up: the ceiling. The layout keeps the inventory's 4.2; P03 reads about 3.1 to 3.6. The raised stone stands 0.12 proud as the inventory has it; the outline wants it hard to spot (logged). Torch distances down the ramp are CHOSEN, not matched.", verdict='PASS on the floor, the stone and the brazier, FAIL on the right ceiling edge')
record("P04", "4", q04, lm04, "Lines up: both column rows (feet and the fourth capital), the aisle, the mirrors (placed from this picture). Does not line up: the far door. By the column rows the far wall is about 21 to 23 m from the camera, and at that distance the picture's door frame would be about 5.3 wide and 8 high; the layout keeps the inventory's 3.0 x 4.2, so the grey door is a little over half the size of the picture's. The picture is not consistent with itself here. The roof hole position is CHOSEN.", verdict='PASS on the hall, FAIL at the far door')
record("P06", "5", q06, lm06, "Laid out as the outline has it: a plain doorway to the key room (P06 shows a shut gilded door under a sun disc) and a shaft that falls into black, 12 deep (P06 shows about 3 m of lit wall). Lines up: the bridge, the far doorway, the two pillars, the fire bowls, the far ledge. The side walls follow the CHOSEN width of 5.5 (inventory 8). The two near blades are drawn at the ends of their swing as in P06; the picture's blades swing higher and wider than a 7.45 chain allows.")
record("P07", "6", q07, lm07, "Lines up: the foot of the far door (drawn down, as P07), the far wall corners, the pedestal top. The camera stands in the way in. Does not line up: heights. Through this camera the far door reads 1.65 high for 1.0 wide (layout and inventory: 2.0), the far wall torch reads 1.1 above the floor (layout 1.9) and the foot of the gear recess reads at the floor (inventory: sill 0.8 up) and about 1.9 long (inventory 1.0). The layout keeps the inventory's heights. P07 also has the far door 0.6 right of the room's centre; the layout keeps the door on the route and sets the room 0.6 to the left.", verdict='PASS on the floor plan, FAIL on heights')
record("P08", "7", q08, lm08, "Lines up: both pillar rows, the nearest plinths, the aisle, the star ceiling strip between the beams. The camera stands just inside the door from the key room. King 3 is drawn leaning. The far end (black in P08) is CHOSEN.")
lm09 = lm08 + [("chk", "scorpion body centre (drawn 7.5 m from the camera)", (1354, 906), [0, F + 1.0, -78.6])]
record("P09", "7", q08, lm09, "Same camera as P08: the near kings and pillars sit at the same pixels. The scorpion block is drawn where P09 has it, about 7.5 m from the camera at the key-room end. By the outline the fight is at the far end, about 20 m further on; the layout's rest place and fight place follow the outline. See choices.")
record("P10", "8", q10, lm10, "Lines up: the back wall and its star band, the doorway jambs, the foot of the sarcophagus. The camera stands in the gallery's end bay, about 2 m outside the doorway, and solves 2.7 above the floor with a narrow 40 degree view: P10 looks down from above head height, or the chamber floor lies about a metre below the gallery floor (UNKNOWN which; the layout keeps one floor level). Does not line up: the short troughs and the front step. Through this camera they read 2 m deeper into the room (z -107.3 to -108.7) than the inventory's 3 m platform allows; the layout keeps the inventory's platform and puts the troughs in front of it. The sarcophagus is drawn 0.8 high as the inventory has it; P10 reads about 0.6.", verdict='PASS on the room and the box, FAIL on the troughs and the front step')
record("P11", "8", q11, lm11, "Close view. Position CHOSEN (standing on the platform beside the box, leaning over the chest); the two angles were solved; field of view CHOSEN at 50 degrees. Lines up: the mask, the left rim of the box. Does not line up: the lid edge (P11 shows the lid pushed about 0.9, the layout has 0.6 as the inventory), and the fire: P11 has a trough close along the left side of the box, the layout has the channel along the back wall and two short troughs by the steps.", verdict='FAIL on the lid and the fire; the mask and the box rim line up (three lines only)')
# P12: mirror of the P08 camera about the middle of the pillar rows, looking back along the run
ZM = PZ[0] + PZ[-1]
q12 = np.array([-q08[0], q08[1], ZM - q08[2], q08[3] + math.pi, q08[4], q08[5]])
mir = lambda X: [-X[0], X[1], ZM - X[2]]
lm12 = [("pt", "pillar left 1, foot", (556, 1172), mir([-3.95, F, PZ[1]])), ("pt", "pillar right 1, foot", (2140, 1151), mir([3.95, F, PZ[1]])),
        ("chk", "end doorway, top-left", (1269, 630), [KD + 0.5, F + 2.0, GZ0]), ("chk", "end doorway, top-right", (1442, 630), [KD - 0.5, F + 2.0, GZ0]),
        ("chk", "end doorway, foot left", (1269, 947), [KD + 0.5, F, GZ0]), ("chk", "end doorway, foot right", (1442, 947), [KD - 0.5, F, GZ0])]
_h = backproject(q12, 560, 1400, 1, F + 0.35); _f = backproject(q12, 1560, 1230, 1, F + 0.35); _b = backproject(q12, 1340, 1100, 1, F)
for sd in areas["9"]["solids"]:
    if sd["name"].startswith("Fallen king across"):
        _c = (_h + _f) / 2; sd["centre"] = r3([_c[0], F + 0.35, _c[2]]); sd["turn_y_deg"] = round(math.degrees(math.atan2(-(_f[2] - _h[2]), _f[0] - _h[0])), 1)
        sd["basis"] = "ESTIMATED"; sd["note"] = f"State during the collapse only. 3.5 long. Placed from P12 through its camera: head and feet read {np.linalg.norm(_f - _h):.1f} apart on the floor, about {abs(_c[2] - q12[2]):.1f} m in front of the camera. Which plinth it came from is not determined."
    if sd["name"].startswith("King falling"):
        sd["centre"] = r3([_b[0] - 1.75 * math.sin(math.radians(45)), F + 1.75 * math.cos(math.radians(45)), _b[2]]); sd["basis"] = "ESTIMATED"
        sd["note"] = "State during the collapse only. Its base was placed from P12 through its camera (it reads in the aisle, off its plinth); leaning 45 degrees with the head toward the walker's left on the way in. Travels a quarter turn about its base."
print("DBG12", _h, _f, _b)
record("P12", "9", q12, lm12, "Not solved: this is the P08 camera turned round and placed at the burial end of the gallery, looking back along the run. Lines up: the pillar rows, the nearest plinths and kings, the fallen king and the falling king (drawn from P12). Does not line up: the end wall. P12 shows it about 13 m from the camera with a doorway 1.5 wide and 2.5 high in the middle; the layout has it 35 m away with the key room door 1.0 x 2.0, so the grey doorway is about a third of the picture's size. The camera stands 0.4 m inside the burial chamber doorway, which is where the reused P08 view puts it. The two kings in view in P12 are King 1 and King 7, which P08 has at the key-room end.", verdict="FAIL at the end wall; near pillars and kings pass")
record("P13", "9", q13, lm13, "Cannot be matched. P13 shows the fallen front on an open cliff with dunes beside it and the camp lamp across open sand; the layout keeps the P02 slot canyon and the 7 m court, so the camera, solved from the two seated figures and the boulder heap with the eye height and field of view CHOSEN, ends up at the left edge of the court with rock where P13 has open sky and dunes. Lines up: the two figures and the heap, roughly. Does not line up: everything to the right of the front, the horizon, the lamp. For Brandon: see choices.", verdict="FAIL (layout disagreement between P02 and P13)")

# ================================================================ walker path
def stops_len(path):
    L = 0.0
    for i in range(1, len(path)):
        L += float(np.linalg.norm(np.array(path[i]["p"]) - np.array(path[i - 1]["p"])))
    return L
areas["1"]["path"] = [P([2.0, G, 36.0], 0, "Start, in the camp."),
                      P([tc[0] - 0.2, G, tc[2] + 0.8], 8, "Read the map at the table. 8 s CHOSEN."),
                      P([cc[0] + 0.3, G, cc[2] + 0.9], 9, "Take the torch, the pry bar and the sun disc from the open crate, 3 s each. CHOSEN."),
                      P([0, G, 22.0], 0, "Canyon gap.")]
areas["2"]["path"] = [P([0, G, 22.0], 0, "Into the slot canyon."), P([0, G, 10.0], 0, "Out of the canyon shadow onto the court."), P([0, G, 7.0], 0, "Foot of the drift."),
                      P([0, -0.1, 1.1], 19, "At the door: brush the seal 6 s, fit and turn the sun disc 5 s, the slab grinds down 3.2 m in 8 s. CHOSEN."),
                      P([0, 0, 0], 0, "Threshold (the origin).")]
areas["3"]["path"] = [P(R(0, 0, 0), 0, "Threshold."), P(R(1.0, 0, 5.0), 4, "Light the torch at the brazier. 4 s CHOSEN."),
                      P(R(0.45, 0, 6.6), 6, "Torch held low: spot the raised stone, press it with the pry bar, darts cross. 6 s CHOSEN."),
                      P(R(-0.9, 0, 7.85), 0, "Step past the raised stone on its left."),
                      P(R(-1.5, 0, 15), 2, "Light the first left wall torch. 2 s CHOSEN."), P(R(1.5, 0, 20), 2, "Light the right wall torch."), P(R(-1.5, 0, 25), 2, "Light the second left wall torch."),
                      P(R(0, 0, RAMP_L), 0, "Foot of the ramp.")]
mz = sorted(MIR[:3], key=lambda s: -s["centre"][2])
areas["4"]["path"] = [P([0, F, -28], 0, "Into the hall."), P([-1.9, F, -29.6], 10, "Touch the torch to the left oil trough 4 s; fire runs round the hall 6 s. CHOSEN.")]
for m in mz:
    c = m["centre"]; areas["4"]["path"].append(P([c[0] - math.copysign(0.6, c[0]), F, c[2] + 0.3], 5, f"Turn the mirror ({m['name'].split(',')[1].strip()}). 5 s CHOSEN."))
areas["4"]["path"] += [P([0, F, -39.75], 0, "Level with the treasury door (side trip 4a leaves and returns here)."), P([0, F, -51.5], 6, "The beam lands on the seal, the seal glows, the door opens. 6 s CHOSEN."), P([0, F, -53], 0, "Through the far door.")]
areas["4a"]["path"] = [P([0, F, -39.75], 0, "Leave the aisle (optional side trip)."), P([2.55, F, -39.75], 0, "Through the gap in the right trough."), P([5.3, F, -39.75], 0, "Treasury door."),
                       P([c_open[0] - 0.6, F, c_open[2] - 0.2], 11, "Pry open the chest 8 s, take the gold piece 3 s. CHOSEN."),
                       P([7.6, F, ZL + 0.8], 6, "Brush dust off the carved wall to find the hidden drawing. 6 s CHOSEN."),
                       P([5.3, F, -39.75], 0, "Back out of the door."), P([0, F, -39.75], 0, "Back on the aisle.")]
areas["5"]["path"] = [P([0, F, -53], 0, "Through the hall's far door."), P([0, F, -54.5], 0, "Onto the near ledge."), P([1.8, F, -55.4], 11, "Pull the chain 5 s; the bridge swings up into place 6 s. CHOSEN."),
                      P([0, F, -56], 0, "Start of the bridge (set-back point)."), P([0, F, -57.0], 2, "Wait for blade 1. 2 s CHOSEN."), P([0, F, -58.5], 2, "Wait for blade 2."), P([0, F, -60.0], 2, "Wait for blade 3."), P([0, F, -61.5], 2, "Wait for blade 4."),
                      P([0, F, -63.5], 0, "Far ledge."), P([0, F, -65], 0, "Doorway to the key room.")]
areas["6"]["path"] = [P([0, F, -65], 0, "Doorway."), P([0, F, -66], 0, "Into the key room."), P([KX + 0.1, F, -67.2], 3, "Take the key. Both doors drop; the ceiling starts down. 3 s CHOSEN."),
                      P([KX - 1.3, F, -68.8], 5, "Jam the pry bar into the gears. 5 s CHOSEN."), P([KD, F, -69.5], 3, "The far door lifts 2.0. 3 s CHOSEN."), P([KD, F, -71], 0, "Through to the gallery.")]
gp7 = [P([KD, F, -71], 0, "Into the gallery."), P([0, F, -72.5], 0, "Centre of the aisle.")]
for k in range(1, 9):
    sx = -1 if k % 2 else 1
    gp7.append(P([sx * 2.6, F, PZ[k]], 2, f"Light the torch on the {'left' if sx < 0 else 'right'} pillar {k+1}. 2 s CHOSEN." + (" The scorpion comes out from the end bay about here." if k == 6 else "")))
    if k == 6: gp7.append(P([0, F, -96.0], 30, "The scorpion fight: step aside from each strike, three or four hits. 30 s CHOSEN (set-back point)."))
gp7 += [P([0, F, -103.5], 0, "End of the aisle."), P([0, F, -104.5], 0, "Doorway to the burial chamber.")]
areas["7"]["path"] = gp7
areas["8"]["path"] = [P([0, F, -104.5], 0, "Doorway."), P([-0.2, F, -105.3], 8, "Touch the torch to the left short trough 3 s; fire runs round, the chamber blazes 5 s. CHOSEN."),
                      P([0, F, -106.9], 0, "Foot of the steps."), P([0, PT, -107.75], 4, "At the foot of the sarcophagus: turn the key in the lock. 4 s CHOSEN."),
                      P([-1.05, PT, -109.2], 6, "Beside the box: push the lid aside with both hands. 6 s CHOSEN."), P([-1.05, PT, -109.9], 5, "Lift the mask. The collapse starts. 5 s CHOSEN.")]
areas["9"]["path"] = [P([-1.05, PT, -109.9], 0, "Mask in hand. Run."), P([-1.05, PT, -107.75], 0, ""), P([0, F, -106.9], 0, "Down the steps."), P([0, F, -104.5], 0, "Out of the burial chamber."),
                      P([0, F, -99.5], 0, "Kings topple across the aisle (P12)."), P([-1.2, F, -96.0], 0, "Round the fallen king's head."), P([0, F, -92.0], 0, ""), P([0, F, -72.5], 0, "Length of the gallery."), P([KD, F, -71], 0, "Key room door."),
                      P([KD, F, -69.5], 0, ""), P([0, F, -66], 0, "Through the key room."), P([0, F, -63.5], 0, "Onto the bridge; it breaks apart behind the walker and the blades fall."), P([0, F, -56], 0, "Near ledge."),
                      P([0, F, -53], 0, "Into the hall of pillars; columns come down."), P([0, F, -28], 0, "Foot of the ramp; sand pours down against the walker."), P([0, 0, 0], 0, "Top of the ramp, the doorway."),
                      P([0, -0.1, 1.1], 0, "Out, as the front falls in and seals itself."), P([0, G, 7.0], 0, "Down the drift."),
                      P([-1.0, G, 9.0], 6, "Turn and look: the sealed front, the stars, the camp lamp far off down the canyon, the mask in hand. 6 s CHOSEN. End.")]

# ================================================================ choices
def C(what, options, rec, why, who="manager"): choices.append({"what": what, "options": options, "recommended": rec, "why": why, "for": who})
C("The ending view: P13 shows the fallen front on an open cliff with dunes beside it and the camp lamp across open sand; P02 shows the front at the end of a slot canyon. The layout cannot hold both.",
  ["Keep the slot canyon and the closed court (the layout as drawn); the last view is taken in the court and the lamp is seen down the straight canyon; P13 is remade or dropped as a target", "Open one side of the court to the dunes so P13 can be matched; P02's closed canyon court is then changed", "Keep both pictures as look targets only and accept that P13 never matches"],
  "Keep the slot canyon and the closed court", "The outline has a narrow slot canyon that opens onto the tomb front, and P02 is the walk-in view the walker sees first. This changes a place, so it is Brandon's.", "Brandon")
C("Burial chamber scale: with the sarcophagus 1.2 wide (from the mask in P11) the chamber in P10 is 5 wide and 6 long, and the sarcophagus front reads only about 0.6 high. The outline calls for a great sarcophagus and a chamber that blazes.",
  ["Small chamber, 5 x 6 x 3.5, sarcophagus 1.2 x 2.2 x 0.8 with lid (the layout as drawn)", "Scale the chamber by 1.5: 7.5 x 9, sarcophagus 1.8 x 3.3 x 1.2", "Scale by 2: 10 x 12, sarcophagus 2.4 wide; the mask is then twice life size or P11 no longer matches"],
  "Small chamber as drawn, until Brandon has seen it", "It is the only version that agrees with both P10 and P11. Changing it changes a room, so it is Brandon's.", "Brandon")
C("Where the scorpion fight happens: the outline has the scorpion come out from behind the last king, at the far end; P09 shows it at the key-room end, on the same view as P08.",
  ["Far end, as the outline (rest place in the end bay, fight near z -96); P09 is a look target only", "Near end, as P09"], "Far end, as the outline", "The reveal of gold faces down the hall comes first in the outline, then the scorpion. P09 reuses the P08 plate. If the fight moves, the story order changes: Brandon's if anything but the outline is wanted.", "manager")
C("Where the scorpion waits: no king or plinth is big enough to hide a 3 m body behind (0.55 m between a plinth and the wall).",
  ["In a dark end bay 2.2 deep past the last king on the left, lying along the end wall (as drawn)", "In a side recess cut into the wall near the far end", "It drops from a hole in the ceiling"], "Dark end bay, as drawn", "Simplest; keeps the room as pictured and the outline's words. A recess or a hole changes the room.", "manager")
C("Gallery size: Look Round 2 brief STATED about 7 wide, 9 high; inventory ESTIMATED 8.8 wide, 6.5 high, 32 long from P08.", ["8.8 wide, 6.5 high, 34.3 long (as drawn)", "7 wide, 9 high (the brief)"], "8.8 wide, 6.5 high, 34.3 long",
  "P08 is the accepted picture and its pillar rows are evenly spaced and solve cleanly at this size. Length 34.3 (not 32): eight kings a side 3.5 apart, a 5.2 m entry bay so the P08 camera stands inside the hall, and a 2.2 m end bay for the scorpion.")
C("Number and order of kings: P08 shows four a side; the brief STATED at least eight a side; designs past the fourth are not determined.", ["Eight a side, 3.5 apart; the eight designs each used twice, order past the fourth open", "Four a side only, hall 19 long"], "Eight a side", "Keeps the brief and the long reveal. Which design stands where past the fourth is left for the plan.")
C("Blade bridge chamber width: inventory ESTIMATED 8; P06 reads 5 to 6 against the 1.2 door and the 1.6 bridge.", ["5.5 (as drawn)", "8 (inventory)"], "5.5", "At 8 the side walls sit far outside where P06 has them. 5.5 leaves 0.25 clear of the blades at the ends of a 3.5 swing.")
C("Bridge chamber depths and heights no picture gives: near ledge depth, shaft depth, ceiling height.", ["Near ledge 2.0, shaft 12 deep with black fog below about 4, ceiling 8 above the ledges (as drawn)", "Shallower shaft, 6, with a visible floor"], "Near ledge 2.0, shaft 12, ceiling 8", "The briefs want the shaft to fall into black; 12 m with fog is enough and bounds the build. The chains need more than 6.")
C("How the bridge swings into place (the outline: pull the chain to swing the bridge into place; no picture).", ["Hinged at the far ledge, hanging down in the shaft, swings up a quarter turn (as drawn)", "Turns on a pier in the middle of the shaft (needs a chamber at least 7.5 wide)", "Hinged at the far wall like a drawbridge and lowered (would pass through the blades)"], "Hinged at the far ledge, swings up", "Works at any chamber width, does not cross the blades, and reads clearly from the near ledge.")
C("The far door of the blade bridge: P06 shows a shut gilded door under a sun disc; the outline has the plain key room next.", ["Plain doorway 1.2 x 2.2 with the key room's drop slab behind it (as drawn, as ruled)", "Gilded door as P06"], "Plain doorway", "Already ruled: lay out as the outline has it.")
C("Hall of pillars far door size: inventory 3.0 x 4.2 frame (read against a mirror); by the column rows in P04 the same door would be about 5.3 x 8.", ["3.0 x 4.2 frame, 1.8 x 3.1 leaves (as drawn)", "About 4 x 6, between the two readings", "5.3 x 8, as P04's perspective has it"], "3.0 x 4.2 for now",
  "P04 is not consistent with itself, so no size matches both the mirrors and the columns. The other doors on the route are 1 to 2.2 wide. If the look of P04 matters more than the mirror puzzle's scale, take about 4 x 6.")
C("How the hall's far door opens (the outline does not say; P04 shows two leaves).", ["The leaves slide 0.9 sideways into the wall (as drawn)", "The leaves swing inward", "The leaves sink into the floor"], "Slide sideways", "Needs no clear floor on either side and cannot hit the walker or the near ledge beyond.")
C("Mirrors: the outline has three; P04 shows four.", ["Four stands as P04: three that turn, and the big near-right one fixed where the sun shaft lands (as drawn)", "Three only; one of P04's is removed", "Four that all turn"], "Four stands, three turn",
  "Matches the picture and keeps the outline's three turns.")
C("Oil troughs in the hall: the outline has a trough round the walls; P04 has two straight runs in front of the columns.", ["Two straight runs in front of the columns, as P04 (as drawn), with a 1.4 gap in the right run at the treasury door", "A run round the walls, as the outline"], "As P04, with the gap",
  "The picture is the accepted look. The gap is needed or the walker cannot reach the side room across burning oil.")
C("Treasury door and room placement (no picture shows the door).", ["In the hall's right wall between the second and third columns, the room running away from the hall, carved wall on the left as you enter (as drawn)", "In the left wall, mirrored", "In the near wall beside the ramp"], "Right wall, between columns 2 and 3", "Mid hall, so the side trip is short (about 21 m there and back) and the door is seen while turning the mirrors.")
C("Entry ramp slope (the outline: a sloping corridor down; P03: reads level).", ["3.5 down over 28, about 7 degrees, 1 in 8 (as drawn)", "2.0 down, about 4 degrees", "Level, with steps at the foot"], "3.5 down over 28", "Reads as a real descent in a headset, is comfortable to walk and to run up, and puts every room 3.5 below the threshold.")
C("Entry ramp section: inventory 4.5 wide (4 to 5.3) and 4.2 high; P03 reads 4.0 to 4.5 wide and 3.1 to 3.6 high.", ["4.5 x 4.2 (as drawn)", "4.5 x 3.5"], "4.5 x 4.2, as drawn", "At 4.2 the left ceiling line of P03 fits (60 px) and the right one misses by 300 px; the picture's two ceiling lines do not agree with each other, so no one height fits both. 3.5 would be nearer the right line and lose the left.")
C("Slot canyon: length UNKNOWN; straight or bent.", ["Straight, 12 long, 2.5 wide (as drawn)", "Straight, 20 long", "With a bend, so the front is a reveal"], "Straight, 12 long", "Short keeps the walk in nearer the outline's rough 100 m (it is about 146 m on the centre line as drawn). Straight lets the camp lamp be seen from the court at the end. A bend would make a better first reveal but hides the lamp.")
C("Outside levels: where the sand stands at the door, and the buried part of the slab.", ["Sand at the door is the threshold level; the court and canyon lie 1.2 lower; the drift ramps up to the door (as drawn)", "Threshold below the sand, with steps down inside the door"], "As drawn", "Simplest, and it matches P02: the left figure's feet read about 1.1 below the sand at the door.")
C("Key room: where its doors and its middle sit. No picture shows the way in; P07 has the far door 0.6 right of the room's middle. P07's heights also disagree with the inventory (far door reads 1.65 high against 2.0, the far wall torch 1.1 up against 1.9).", ["Both doors on the route's centre line and the room set 0.6 to the walker's left, inventory heights kept (as drawn)", "Room centred on the route with the far door 0.6 to the right; the gallery door is then 0.6 off the gallery's centre line", "Room and both doors centred; P07 then misses by about 0.6 m"], "As drawn", "Keeps one straight line from the bridge to the burial chamber, and keeps P07's off-centre door.")
C("How far the camp is from the cliff: the inventory has the camp 15 long, at the canyon mouth; through the P01 camera the cliff reads farther off: about 30 m by the width of the gap (if the gap is 2.5 wide) and about 90 m by where the foot of the cliff meets the sand (a rough reading, 25 px under the horizon).", ["Camp at the canyon mouth (as drawn): the walk to the canyon is about 14 m", "Camp out on open sand, 30 to 90 m from the cliff, as P01 reads; adds 15 to 75 m of walking (12 to 58 s)"], "Camp at the canyon mouth", "Keeps the walk short for a 3 minute film; P01's camp pieces still line up. P01 then fails only at the cliff.")
C("Burial chamber floor: the P10 camera solves 2.7 above the floor from the gallery's end bay. Either P10 is a raised view, or the chamber floor is about a metre below the gallery floor with steps down.", ["One floor level, P10 taken as a raised view (as drawn)", "Chamber floor sunk about 1 m, steps down inside the doorway"], "One floor level", "The outline and the inventory have no steps down. A sunk floor changes the room, so it is Brandon's if you want it.", "Brandon")
C("Length of the way in: the outline says roughly 100 m. As drawn the centre line from the camp to the sarcophagus is about 146 m and the walked path with every torch, the treasury and the gallery zigzag is about 205 m.", ["As drawn", "Shorten: gallery to 6 kings a side (minus 7 m), ramp to 20 m (minus 8 m, steeper at 10 degrees), canyon to 8 m (minus 4 m)"], "As drawn", "Each length comes from a picture or the brief (8 kings a side at the 3.5 spacing P08 shows; a ramp gentle enough to walk in a headset). The film is cut, so it does not need the full walk.")
C("Burial chamber details: sarcophagus height (inventory 1.2, P10 about 0.6 with lid), length (not shown), ceiling (inventory 3.5, P10 reads 2.4 at the star band).", ["Box 0.6 plus lid 0.2, 2.2 long, ceiling 3.5 (as drawn)", "Box 1.2 plus lid 0.25, 2.6 long (inventory)", "Ceiling 2.5"], "As drawn",
  "0.8 with the lid lines up with P10 and is a good height to push a lid from the platform. The ceiling stays at 3.5 because smoke hides it and 2.5 is low for a room that must blaze.")
C("Fires the outline is silent on, marked lit by the walker as ruled: the two fire bowls on the far ledge of the blade bridge; the two wall torches in the key room; the short troughs in the burial chamber (taken as part of its oil channel).",
  ["All lit by the walker (as marked)", "Bowls at the bridge burning on arrival; the rest lit by the walker"], "Bowls at the bridge burning on arrival; the rest lit by the walker",
  "The bowls stand on the far ledge: the walker cannot reach them until the bridge is crossed, so as marked the crossing happens by torchlight alone and P06's lit look is only seen looking back.")
C("The brazier on the ramp: the outline's route has the walker light the torch at it; the outline's light section lists braziers among things the walker lights.", ["Burning on arrival (as marked)", "Unlit; the walker needs another first flame"], "Burning on arrival", "It is the walker's only source of fire. The camp lamp is the only other flame before it.")
C("Gallery torches: P08 shows one on each pillar; lighting all 16 by hand means crossing the aisle 16 times.", ["One on every pillar after the first, 16 in all; the walker lights one per bay on alternate sides, 8 stops, and the one opposite catches with it (as drawn in the path)", "The walker lights all 16", "Torches on one side only"], "8 stops, the opposite torch catches with it", "Keeps the gold faces coming out of the dark on both sides at walking pace.")
C("Stop times: every stop_s in the path is my estimate, not a measurement.", ["Keep as planning numbers until a play test", "Have Brandon set them"], "Keep as planning numbers", "They only size the totals; the film cuts between moments.")
C("Key room in the escape: the outline's run names areas 7, 5, 4 and 3 and is silent on the key room.", ["Both doors stand open and the slab stays jammed (as listed)", "A second, shorter ceiling scare on the way out"], "Doors open, slab jammed", "A second trap would be new story: Brandon's if wanted.")

layout = {"project": "Desert Tomb Expedition", "written": None, "units": "metres", "up": "+y", "forward_into_site": "-z",
          "origin": "The centre of the tomb doorway threshold, on the floor, where area 2 meets area 3. The walker goes in along -z; +x is the walker's right when facing in.",
          "eye_height_m": EYE, "picture_size_px": [W, H],
          "added_fields": {"tilt_x_deg": "turn about the x axis after turn_y_deg (three.js rotation order YXZ); used for the ramp, the drift and leaning pieces",
                           "tilt_z_deg": "turn about the z axis, same order", "shown": "the state the accepted picture shows, where it differs from the rest position; used only for the camera-match renders",
                           "overhead": "true for pieces that hang over the walker; hidden in the plan sheet", "changes": "area 9 only: what changes in each reused area during the collapse",
                           "for": "choices only: who rules (manager or Brandon)"},
          "labels": "basis on a solid: ESTIMATED = the World Inventory's estimate used as it stands or read off a picture by eye; STATED = written in a brief; CHOSEN = picked here where the sources give a range, differ or are silent. Every CHOSEN that matters is in choices.",
          "areas": [areas[k] for k in ["1", "2", "3", "4", "4a", "5", "6", "7", "8", "9"]], "choices": choices}
layout["written"] = subprocess.check_output("TZ=America/Boise date '+%B %-d, %Y, %-I:%M %p MT'", shell=True).decode().strip() + ", by the manager's helper"

# ---- which pictures use a moving piece's "shown" state, and which leave a piece out
SHOWN_IN = {"Stone bridge": ["P06"], "Bronze blade": ["P06"], "Far door slab (way on)": ["P07"], "Spiked ceiling slab": ["P07"], "Bronze spikes": ["P07"], "Giant scorpion": ["P09"], "Sarcophagus lid": ["P11"]}
HIDDEN_IN = {"Giant scorpion": (["P10", "P11", "P12", "P13"], "Left out of these views: the pictures after the fight do not show it."),
             "Far door leaf": (["P06", "P12", "P13"], "Drawn slid open for these views."),
             "Gold king, left 7": (["P12"], "Left out of P12: this is the king drawn lying across the aisle (CHOSEN which king)."),
             "Gold king, right 6": (["P12"], "Left out of P12: this is the king drawn falling (CHOSEN which king)."),
             "Door slab with the socket ring": (["P13"], "Under the boulders in P13."), "Socket ring on the door slab": (["P13"], "Under the boulders in P13.")}
for a in layout["areas"]:
    for sd in a["solids"]:
        for k, v in SHOWN_IN.items():
            if sd["name"].startswith(k) and sd.get("shown"): sd["shown"]["pictures"] = v
        for k, (v, why) in HIDDEN_IN.items():
            if sd["name"].startswith(k): sd["hidden_in"] = v; sd["hidden_note"] = why
        if a["id"] == "9": sd["only_in"] = ["P12", "P13"]
layout["added_fields"].update({"could_not_determine": "what the sources do not settle", "shown.pictures": "the pictures drawn with the shown state", "hidden_in, hidden_note": "pictures a piece is left out of, and why", "only_in": "area 9 pieces are drawn only in the escape pictures"})

layout["could_not_determine"] = [
 "Camp: how far it is from the cliff (inventory: a 15 m camp at the canyon mouth; P01 reads the cliff 30 to 90 m off). UNKNOWN.",
 "Canyon: its length and whether it bends. No picture shows it end to end. Proposed: straight, 12 m.",
 "Tomb front: how much of the door slab is under the drift; P13's open cliff does not agree with P02's slot canyon.",
 "Ramp: the slope (P03 reads level; proposed 3.5 down over 28, 7.1 degrees) and the ceiling height (P03 reads 3.1 to 3.6; the inventory's 4.2 is drawn; the left ceiling edge fits and the right one does not).",
 "Hall of pillars: the true size of the far door. Two readings of P04 disagree (3.0 x 4.2 against a mirror, about 5.3 x 8 against the column rows).",
 "Treasury: where its door is and how deep the room is. P05 was solved from one wall only.",
 "Blade bridge: near ledge depth, shaft depth, ceiling height, how the bridge swings into place, blade pivot height. No picture gives them. Proposed in choices.",
 "Key room: where the way in is; heights (P07 reads the far door 1.65 high and the far torch 1.1 up; the inventory's 2.0 and 1.9 are drawn); the gear recess reads lower and longer in P07 than in the inventory.",
 "Gallery of kings: its far end is black in P08, so its length, the end wall, kings 5 to 8 and where the scorpion waits are proposals. P09 and P12 reuse the P08 view, so they give no second measurement of the hall.",
 "Burial chamber: whether its floor is level with the gallery (P10 looks down from 2.7 above the floor); where the platform's front step and the short troughs are (P10 puts them 2 m deeper than the inventory's platform allows); the sarcophagus length; how far the lid is pushed (P11 about 0.9, inventory 0.6); the ceiling height.",
 "Escape: which kings fall (drawn: left 7 lying, right 6 falling), where sand cones and ceiling chunks land beyond what P12 shows, and the last view (P13).",
 "Stop times: all are estimates.",
 "Left for the plan, as the brief says, and not settled here: what a dart does, how the pry bar comes back, whether the disc stays in the door, how messages look."]
json.dump(layout, open(f"{OUT}/planning/Desert Tomb Expedition - World Layout.json", "w"), indent=1)
json.dump(FITS, open(f"{OUT}/spikes/world-layout/fits.json", "w"), indent=1)
for code in sorted(FITS):
    f = FITS[code]; print(code, f["verdict"], "| mean", None if f["mean_px"] is None else round(f["mean_px"]), "worst", None if f["worst_px"] is None else round(f["worst_px"]), "chk worst", None if f["check_worst_px"] is None else round(f["check_worst_px"]))
    bad = [l for l in f["landmarks"] if l["error_px"] > 100]
    for l in bad: print("    ", l)
for a_ in layout["areas"]:
    for c in a_["cameras"]: print(c["picture"], c["p"], c["look_at"], c["vfov_deg"])
print("solids", sum(len(a_["solids"]) for a_ in layout["areas"]))
