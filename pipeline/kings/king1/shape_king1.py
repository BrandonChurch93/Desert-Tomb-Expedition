"""King 1 (left 1): shape his delivered model by code, from the model on main at 0e3b5d5 (numpy only, no Blender).

  python3 pipeline/kings/king1/shape_king1.py <base dir> <out dir>

<base dir> holds the files of public/assets/gallery/bay1/ as they are on main; <out dir> gets king_left1.glb and
geom.npz (what the map step needs). Figures marked T-D were read from the design sheet by code (measure_td.py).
"""
import sys
import numpy as np
from k1lib import load_glb, save_glb, weld, components, smooth_normals, occupancy

BASE, OUT = sys.argv[1], sys.argv[2]
SOLE_Y, TOP_Y, HEIGHT = -2.8, 0.7, 3.5
CENTRE = np.array([-3.85, SOLE_Y, -75.4])          # layout box centre x, z; the soles
TD_CROWN_OVER_HEIGHT = 0.144                        # T-D: crown, bead band to tips, over the whole height
TD_DISC_OVER_HEIGHT = 0.066                          # T-D: a fan's disc across, over the whole height
FIST_RADIUS, FIST_SHIFT_MAX = 0.075, 0.055           # metres: the ball that finds a fist's middle; the farthest a handle may be moved
GRIP_ALONG = 0.10                                    # where a hand holds its handle, as a share of the handle's length from its foot
HAND_REACH = 0.11                                    # metres round that point that count as the hand (he is twice life size)
HAND_FILL_MM, HAND_STEPS = 11.0, 6                   # how far the ribbons are filled out, and in how many eased steps
HANDLE_GROW = 1.7                                    # the fans' handles, thicker about their own line
TRIM_STANDOFF = 0.3                                  # how far the rim and the hem band stand off the cloth, of what they did
ROBE_DEPTH = 0.86                                    # the robe's depth front to back, of what it was
LEAVES_PER_ROW = 5                                   # T-D: five tips show across the front (at 0, 0.05 and 0.08 of the height from the middle): one leaf in front, two behind it in the gaps, two at the sides
TD_CROWN_FOOT_OVER_HEAD, TD_CROWN_TOP_OVER_HEAD = 1.00, 1.33   # T-D: the crown's width over the head's, at its foot and across its tips
FEET_GROW = (1.28, 1.16, 1.42)                       # T-D: broad, deep feet that fill the hem's width (along his facing, up, across)
BEAD_GROW = 1.35


def ss(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


j, prims = load_glb(BASE + '/king_left1.glb')
gold, robe = prims[0], prims[1]
log = {}

# ---- 1. the robe: one smooth tapering surface in place of the ribbed one (same triangles, same UVs) ----
P = robe['POSITION']
ytop, ybot = P[:, 1].max(), P[:, 1].min()
cz = CENTRE[2]
cx_fit = np.polyfit(P[:, 1], P[:, 0], 1)            # the robe's axis leans a little: centre x as a line in y


def robe_coords(Q):
    cx = np.polyval(cx_fit, Q[:, 1])
    return np.arctan2(Q[:, 2] - cz, Q[:, 0] - cx), np.hypot(Q[:, 0] - cx, Q[:, 2] - cz), cx


def robe_basis(th, y):
    yn = (y - ybot) / (ytop - ybot) * 2 - 1
    cols = []
    for k in range(5):
        pk = yn ** k
        cols.append(pk)
        for m in range(1, 5):
            cols += [pk * np.cos(m * th), pk * np.sin(m * th)]
    return np.stack(cols, 1)


th, r, cx = robe_coords(P)
coef, *_ = np.linalg.lstsq(robe_basis(th, P[:, 1]), r, rcond=None)
r_fit = robe_basis(th, P[:, 1]) @ coef
log['robe_rms_ripple_removed_mm'] = float(np.sqrt(((r - r_fit) ** 2).mean()) * 1000)
log['robe_max_ripple_removed_mm'] = float(np.abs(r - r_fit).max() * 1000)
P[:, 0] = cx + r_fit * np.cos(th)
P[:, 2] = cz + r_fit * np.sin(th)
# the robe is slimmer front to back than it stood (S08 shows him from the side: a slender wrap, not a barrel); the body it
# hides, its top rim and its hem band go with it, and the body above the rim stays as it is
P[:, 0] = cx + ROBE_DEPTH * (P[:, 0] - cx)
G = gold['POSITION']
first0, wid0 = weld(G)
lab = components(wid0[gold['I']], len(first0))[wid0]
main = lab == np.bincount(lab).argmax()
cymin, cymax = np.zeros(lab.max() + 1) + 9, np.zeros(lab.max() + 1) - 9
np.minimum.at(cymin, lab, G[:, 1])
np.maximum.at(cymax, lab, G[:, 1])
trim = ~main & (cymin[lab] > ybot - 0.12) & (cymax[lab] < ytop + 0.06)       # the rim at the robe's top and the band at its hem
wg = np.where(trim, 1.0, main * np.clip((ytop - G[:, 1]) / 0.06, 0, 1) * np.clip((G[:, 1] - (ybot - 0.10)) / 0.08, 0, 1))
# the rim and the hem band lie close on the cloth (they stood off it as a ledge and a flare): T-D's hem is a thin flat band
thg, rg, gcx0 = robe_coords(G)
r_cloth = robe_basis(thg, np.clip(G[:, 1], ybot, ytop)) @ coef
r_new = r_cloth + 0.003 + TRIM_STANDOFF * np.maximum(rg - r_cloth, 0)
log['trim_standoff_before_mm'] = float((rg - r_cloth)[trim].max() * 1000)
G[trim, 0] = (gcx0 + r_new * np.cos(thg))[trim]
G[trim, 2] = (cz + r_new * np.sin(thg))[trim]
log['trim_standoff_after_mm'] = float((r_new - r_cloth)[trim].max() * 1000)
gcx = np.polyval(cx_fit, G[:, 1])
G[:, 0] = G[:, 0] + wg * (ROBE_DEPTH - 1) * (G[:, 0] - gcx)
log['robe_depth'] = {'factor': ROBE_DEPTH, 'depth_m': float(np.ptp(P[:, 0])), 'width_m': float(np.ptp(P[:, 2])), 'trim_vertices': int(trim.sum()), 'body_vertices_moved': int((wg > 0).sum() - trim.sum())}
first, wid = weld(P)
robe['NORMAL'] = smooth_normals(P, robe['I'], wid, len(first))
up = np.array([0.0, 1.0, 0.0])
T = np.cross(up, robe['NORMAL'])
T /= np.maximum(np.linalg.norm(T, axis=1, keepdims=True), 1e-9)
robe['TANGENT'][:, 3] = 1.0
robe['TANGENT'][:, :3] = T                           # the robe's normal map is laid flat, so only the frame's being sound matters

# the gold figure under and round the robe: nothing of the body may stand through the smooth cloth
G = gold['POSITION']
thg, rg, cxg = robe_coords(G)
in_y = (G[:, 1] > ybot + 0.03) & (G[:, 1] < ytop - 0.03)
rf = robe_basis(thg, np.clip(G[:, 1], ybot, ytop)) @ coef
poke = in_y & (rg > rf - 0.006) & (rg < rf + 0.02)
log['body_vertices_through_the_robe'] = int(poke.sum())

# ---- 2. the crown: the old one out (ten flat panels), leaves in ----
ymax = np.zeros(lab.max() + 1) - 9
np.maximum.at(ymax, lab, G[:, 1])
crown_v = ymax[lab] > 0.5
crown_t = crown_v[gold['I']].all(1)
old_crown = {'P': G[crown_v].copy(), 'N': gold['NORMAL'][crown_v].copy(), 'UV1': gold['TEXCOORD_1'][crown_v].copy()}
C = G[crown_v]
ccx, ccz = (C[:, 0].min() + C[:, 0].max()) / 2, (C[:, 2].min() + C[:, 2].max()) / 2
base = C[:, 1] < C[:, 1].min() + 0.08
ax0, az0 = np.abs(C[base, 0] - ccx).max(), np.abs(C[base, 2] - ccz).max()
old_base_y, old_top_y = C[:, 1].min(), C[:, 1].max()
log['old_crown'] = {'triangles': int(crown_t.sum()), 'base_y': float(old_base_y), 'top_y': float(old_top_y), 'half_x': float(ax0), 'half_z': float(az0), 'centre': [float(ccx), float(ccz)]}
beads_top = max(d['POSITION'][:, 1].max() for d in prims[2:5])
log['bead_band_top_y'] = float(beads_top)
log['old_crown_over_height'] = float((old_top_y - beads_top) / HEIGHT)
gold['I'] = gold['I'][~crown_t]
# the lashes: thin strips of the base figure at the lids, which drew as dark specks on a gold face. T-D's face is plain metal
cnt = np.bincount(lab)
cpt = np.zeros(lab.max() + 1)
np.maximum.at(cpt, lab, G[:, 1])
lash = (cnt[lab] < 200) & ((cymax - cymin)[lab] < 0.02) & (G[:, 1] > beads_top - 0.17) & (G[:, 1] < beads_top - 0.06) & (G[:, 0] > G[main, 0].max() - 0.20)
lash_t = lash[gold['I']].all(1)
log['lash_strips_removed'] = {'components': int(len(np.unique(lab[lash]))), 'triangles': int(lash_t.sum())}
gold['I'] = gold['I'][~lash_t]
# the brow's beads: each grown about its own middle, toward the sheet's band (T-D: the band is 0.011 of the height)
for d in prims[1:]:
    Q = d['POSITION']
    f1, w1 = weld(Q)
    lb = components(w1[d['I']], len(f1))[w1]
    for c in np.unique(lb[Q[:, 1] > beads_top - 0.12]):
        m = lb == c
        if Q[m, 1].min() > beads_top - 0.12 and np.ptp(Q[m], axis=0).max() < 0.08:
            mid = (Q[m].min(0) + Q[m].max(0)) / 2
            Q[m] = mid + BEAD_GROW * (Q[m] - mid)
            log['beads_grown'] = log.get('beads_grown', 0) + 1
beads_top = max(d['POSITION'][:, 1].max() for d in prims[2:5])

# ---- 3. the sheet's ratio: crown over height. The figure under the crown grows about the soles to make room ----
crown_h = TD_CROWN_OVER_HEIGHT * HEIGHT
s = (TOP_Y - crown_h - SOLE_Y) / (beads_top - SOLE_Y)
log['figure_scale'] = float(s)
for d in prims:
    d['POSITION'] = CENTRE + s * (d['POSITION'] - CENTRE)
G = gold['POSITION']
# ---- 3a. the two fans: T-D's discs are 0.066 of the height across and their handles are stout ----
fans = {}
for c in np.unique(lab):
    m = lab == c
    if m.sum() < 30 or m.sum() > 400 or c == lab[main.argmax()]:
        continue
    Q = G[m]
    ext = np.ptp(Q, axis=0)
    if ext[0] < 0.03 and 0.1 < ext[1] < 0.25 and 0.1 < ext[2] < 0.25 and Q[:, 1].min() > -0.4:     # a thin disc facing forward
        fans.setdefault('disc', []).append(c)
    elif ext[1] > 0.4 and ext.max() < 0.7 and m.sum() < 80 and Q[:, 1].max() < 0.0:               # a long thin handle
        fans.setdefault('stick', []).append(c)
log['fans'] = {'discs': len(fans.get('disc', [])), 'handles': len(fans.get('stick', []))}
grips = []
for c in fans.get('stick', []):
    m = lab == c
    Q = G[m]
    mid = Q.mean(0)
    u_, s_, vt = np.linalg.svd(Q - mid, full_matrices=False)
    axis = vt[0] * np.sign(vt[0][1])
    along = (Q - mid) @ axis
    perp = (Q - mid) - along[:, None] * axis
    log['fans']['handle_radius_before_m'] = float(np.linalg.norm(perp, axis=1).max())
    G[m] = mid + along[:, None] * axis + HANDLE_GROW * perp
    tip = mid + along.max() * axis
    grip = mid + (along.min() + GRIP_ALONG * np.ptp(along)) * axis
    # the handle goes through the middle of its fist: the fist's middle is where the body's vertices crowd nearest the handle's
    # foot (found by stepping to the local mean), and the handle leans sideways onto it about its own head, never along its own line
    fist = grip.copy()
    Gm = G[main]
    for _ in range(6):
        near = np.linalg.norm(Gm - fist, axis=1) < FIST_RADIUS
        if near.sum() < 20:
            break
        fist = Gm[near].mean(0)
    off = fist - grip
    off -= (off @ axis) * axis
    if np.linalg.norm(off) > FIST_SHIFT_MAX:
        off *= FIST_SHIFT_MAX / np.linalg.norm(off)
    log['fans'].setdefault('handle_moved_into_fist_mm', []).append(float(np.linalg.norm(off) * 1000))
    lean = 1 - np.clip((along - (along.min() + GRIP_ALONG * np.ptp(along))) / ((1 - GRIP_ALONG) * np.ptp(along)), 0, 1)
    G[m] += lean[:, None] * off                                # the foot goes into the fist; the head, with its disc, stays where it stood
    grips.append(grip + off)
    # the disc that sits on this handle: the nearer one
    best = min(fans.get('disc', []), key=lambda dc: np.linalg.norm(G[lab == dc].mean(0) - tip))
    md = lab == best
    D = G[md]
    foot = D[np.linalg.norm(D - tip, axis=1).argmin()]
    grow = TD_DISC_OVER_HEIGHT * HEIGHT / max(np.ptp(D[:, 1]), np.ptp(D[:, 2]))
    G[md] = foot + grow * (D - foot)
    log['fans']['disc_grow'] = float(grow)
    log['fans']['disc_across_m'] = float(max(np.ptp(G[md][:, 1]), np.ptp(G[md][:, 2])))
# ---- 3c. the hands: the fingers stood as thin flat ribbons round the handles; they are filled out into closed fists ----
Pw = G[first0].copy()
Wt = wid0[gold['I']]
ew = np.unique(np.concatenate([Wt[:, [0, 1]], Wt[:, [1, 2]], Wt[:, [2, 0]], Wt[:, [1, 0]], Wt[:, [2, 1]], Wt[:, [0, 2]]]), axis=0)
degw = np.maximum(np.bincount(ew[:, 0], minlength=len(Pw)), 1).astype(float)
mainw = main[first0]
dist = np.min([np.linalg.norm(Pw - gp, axis=1) for gp in grips], axis=0) if grips else np.full(len(Pw), 9.0)
wh = np.clip((HAND_REACH + 0.05 - dist) / 0.05, 0, 1) * mainw
wh = wh * wh * (3 - 2 * wh)


def wnormals(Q):
    fnw = np.cross(Q[Wt[:, 1]] - Q[Wt[:, 0]], Q[Wt[:, 2]] - Q[Wt[:, 0]])
    N_ = np.zeros_like(Q)
    for k_ in range(3):
        np.add.at(N_, Wt[:, k_], fnw)
    return N_ / np.maximum(np.linalg.norm(N_, axis=1, keepdims=True), 1e-12)


def wavg(V):
    return np.stack([np.bincount(ew[:, 0], weights=V[ew[:, 1], k_], minlength=len(V)) for k_ in range(V.shape[1])], 1) / degw[:, None]


for it in range(HAND_STEPS):
    Nn = wnormals(Pw)
    Nn = wavg(Nn)
    Nn /= np.maximum(np.linalg.norm(Nn, axis=1, keepdims=True), 1e-12)
    Pw = Pw + (HAND_FILL_MM / 1000 / HAND_STEPS) * wh[:, None] * Nn
    Pw = Pw + 0.35 * wh[:, None] * (wavg(Pw) - Pw)             # and rounded: each step eases a vertex toward its neighbours
moved = wh[wid0] > 0
log['hands'] = {'grips': [gp.tolist() for gp in grips], 'vertices_moved': int(moved.sum()), 'fill_mm': HAND_FILL_MM, 'reach_m': HAND_REACH,
                'largest_move_mm': float(np.linalg.norm(Pw[wid0] - G, axis=1).max() * 1000)}
G[moved] = Pw[wid0][moved]
gold['NORMAL'][moved] = wnormals(Pw)[wid0][moved]
tg = np.cross(up, gold['NORMAL'][moved])
tg /= np.maximum(np.linalg.norm(tg, axis=1, keepdims=True), 1e-9)
gold['TANGENT'][moved, :3] = tg
# ---- 3b. the feet: broader and deeper under the hem (the legs above are inside the robe) ----
hem_y = SOLE_Y + s * (ybot - SOLE_Y)
wgt = main * np.clip((hem_y + 0.06 - G[:, 1]) / 0.08, 0, 1)
wgt = wgt * wgt * (3 - 2 * wgt)
low = main & (G[:, 1] < hem_y - 0.05)
ankle = low & (G[:, 1] > hem_y - 0.12)
fx = float(G[ankle, 0].mean())
grown = np.stack([fx + FEET_GROW[0] * (G[:, 0] - fx), SOLE_Y + FEET_GROW[1] * (G[:, 1] - SOLE_Y), cz + FEET_GROW[2] * (G[:, 2] - cz)], 1)
before = [float(np.ptp(G[low, k])) for k in range(3)]
G[:] = G + wgt[:, None] * (grown - G)
log['feet'] = {'grow_x_y_z': list(FEET_GROW), 'about_x': fx, 'size_before_m': before, 'size_after_m': [float(np.ptp(G[low, k])) for k in range(3)], 'toe_x': float(G[low, 0].max()), 'heel_x': float(G[low, 0].min())}
band_top = float(SOLE_Y + s * (beads_top - SOLE_Y))
ccx = CENTRE[0] + s * (ccx - CENTRE[0])

# ---- 4. the leaves: slim, pointed leaves standing close as one bundle on the head's dome, the tips curling outward ----
# T-D (measure_td.py): the crown at its foot is as wide as the head (1.00), and across its tips 1.33 of the head.
NU, NT = 12, 26
y0 = band_top - 0.035 * s
headm = main & (G[:, 1] < band_top - 0.02) & (G[:, 1] > band_top - 0.24) & (np.abs(G[:, 2] - cz) < 0.30)
head_half = float(np.abs(G[headm, 2] - cz).max())
CUP = 0.014 * s
ring_z = TD_CROWN_FOOT_OVER_HEAD * head_half - CUP                 # the ring the leaves stand on: across
ring_x = 1.10 * ring_z                                             # and front to back, a little longer, as the head is
tip_out = 1.12 * (TD_CROWN_TOP_OVER_HEAD * head_half - ring_z)     # how far the tips stand out from the ring (the tips are points: a little is lost to their sides)
ax, az = ring_x, ring_z
rows = [dict(rad=1.0, h=1.0, off=0.0), dict(rad=0.88, h=0.95, off=0.5)]     # the front row (one leaf faces forward), then the row behind it in the gaps
leaf_P, leaf_N, leaf_uvw, leaf_I, leaf_id = [], [], [], [], []
nv = 0
for ri, row in enumerate(rows):
    Hl = (TOP_Y - y0) * row['h']
    for k in range(LEAVES_PER_ROW):
        phi0 = 2 * np.pi * (k + row['off']) / LEAVES_PER_ROW
        w0 = 2 * np.pi / LEAVES_PER_ROW * 0.43                     # half width at the foot, 31 degrees (T-D's front leaf: 29); with the row behind, the bundle closes
        u = np.linspace(-1, 1, NU + 1)[None, :].repeat(NT + 1, 0)
        t = np.linspace(0, 1, NT + 1)[:, None].repeat(NU + 1, 1)
        prof = (1 + 0.20 * t) * (1 - t ** 2.6)                     # a slim leaf that narrows from two thirds of its height to a point (T-D)
        phi = phi0 + u * w0 * prof / (1 + 0.30 * t ** 1.5)         # (the ring grows as it rises, so the angle shrinks)
        flare = (0.68 * t ** 1.5 + 0.32 * t ** 6) * tip_out        # the leaves lean out and the tips curl outward (metres)
        cup = CUP * (1 - u ** 2) * prof + 0.004 * np.exp(-(u / 0.16) ** 2) * (1 - t ** 6)   # cupped, with a raised rib
        droop = 0.030 * s * t ** 7                                 # the curled tip turns over a little
        for side in (0, 1):
            thick = 0.005 * (1 - u ** 4) * (1 - t ** 8)
            dirx, dirz = np.cos(phi), np.sin(phi)
            el = 1.0 / np.sqrt((dirx / ax) ** 2 + (dirz / az) ** 2)        # the ring's radius that way
            rad = el * row['rad'] + flare + cup - (thick if side else 0.0)
            X = np.stack([ccx + rad * dirx, y0 + Hl * t - droop + 0 * u, cz + rad * dirz], -1)
            idx = nv + np.arange((NT + 1) * (NU + 1)).reshape(NT + 1, NU + 1)
            a, b, c, d_ = idx[:-1, :-1].ravel(), idx[:-1, 1:].ravel(), idx[1:, 1:].ravel(), idx[1:, :-1].ravel()
            tri = np.concatenate([np.stack([a, c, b], 1), np.stack([a, d_, c], 1)]) if side == 0 else np.concatenate([np.stack([a, b, c], 1), np.stack([a, c, d_], 1)])
            leaf_P.append(X.reshape(-1, 3))
            leaf_uvw.append(np.stack([u.ravel(), t.ravel(), (prof * np.ones_like(u)).ravel()], 1))
            leaf_id.append(np.full(X.size // 3, (ri * LEAVES_PER_ROW + k) * 2 + side))
            leaf_I.append(tri)
            nv += X.size // 3
LP = np.concatenate(leaf_P)
LI = np.concatenate(leaf_I)
Luvw = np.concatenate(leaf_uvw)
Lid = np.concatenate(leaf_id)
# face the triangles outward on the front faces (side 0) and inward on the backs
fn = np.cross(LP[LI[:, 1]] - LP[LI[:, 0]], LP[LI[:, 2]] - LP[LI[:, 0]])
cen = LP[LI].mean(1)
radial = np.stack([cen[:, 0] - ccx, 0 * cen[:, 0], cen[:, 2] - cz], 1)
want = np.where(Lid[LI[:, 0]] % 2 == 0, 1.0, -1.0)
flip = np.sign((fn * radial).sum(1)) != want
LI[flip] = LI[flip][:, [0, 2, 1]]
LN = np.zeros_like(LP)
fn = np.cross(LP[LI[:, 1]] - LP[LI[:, 0]], LP[LI[:, 2]] - LP[LI[:, 0]])
for k in range(3):
    np.add.at(LN, LI[:, k], fn)
LN /= np.maximum(np.linalg.norm(LN, axis=1, keepdims=True), 1e-12)
LT = np.cross(up, LN)
LT /= np.maximum(np.linalg.norm(LT, axis=1, keepdims=True), 1e-9)
LP[:, 1] += TOP_Y - LP[:, 1].max()                            # the tips' turn-over is taken back, so the highest point stands at the top
log['leaves'] = {'count': 2 * LEAVES_PER_ROW, 'triangles': int(len(LI)), 'thickness_mm': 5.0, 'height_m': float(TOP_Y - y0), 'top_y': float(LP[:, 1].max())}
log['crown_over_height'] = float((LP[:, 1].max() - band_top) / HEIGHT)
lowm, topm = LP[:, 1] < y0 + 0.12 * (TOP_Y - y0) + 0.06, LP[:, 1] > TOP_Y - 0.06
log['crown_width'] = {'head_half_m': head_half, 'foot_half_m': float(np.abs(LP[lowm, 2] - cz).max()), 'tips_half_m': float(np.abs(LP[topm, 2] - cz).max()),
                      'foot_over_head': float(np.abs(LP[lowm, 2] - cz).max() / head_half), 'tips_over_head': float(np.abs(LP[topm, 2] - cz).max() / head_half),
                      'ring_half_x_m': float(ax), 'ring_half_z_m': float(az), 'TD_foot_over_head': TD_CROWN_FOOT_OVER_HEAD, 'TD_tips_over_head': TD_CROWN_TOP_OVER_HEAD}

# ---- 5. normals and tangents of the gold figure stay (a uniform scale leaves them true) ----
np.savez(OUT + '/geom.npz', LP=LP, LN=LN, LT=LT, LI=LI, Luvw=Luvw, Lid=Lid, n_gold=len(G), crown_v=crown_v,
         oc_P=old_crown['P'], oc_N=old_crown['N'], oc_UV1=old_crown['UV1'], scale=s, band_top=band_top, y0=y0,
         ccx=ccx, cz=cz, ax=ax, az=az, old_centre=np.array([log['old_crown']['centre'][0], cz]), old_ax=ax0, old_az=az0,
         old_base_y=old_base_y, old_top_y=old_top_y, robe_ybot=ybot, robe_ytop=ytop, robe_coef=coef, robe_cx_fit=cx_fit)
import json
json.dump(log, open(OUT + '/geom_log.json', 'w'), indent=1)
print(json.dumps(log, indent=1))
# a model without the leaves' UVs yet, for a look at the form (the map step writes the one that ships)
gold2 = {k: (np.concatenate([gold[k], v]) if k != 'I' else None) for k, v in (('POSITION', LP), ('NORMAL', LN), ('TEXCOORD_0', np.zeros((len(LP), 2))), ('TEXCOORD_1', np.zeros((len(LP), 2))), ('TANGENT', np.concatenate([LT, np.ones((len(LP), 1))], 1)))}
gold2['I'] = np.concatenate([gold['I'], LI + len(G)])
print('triangles', save_glb(OUT + '/form_only.glb', j, [gold2] + prims[1:]))
np.savez(OUT + '/prims_after_geom.npz', **{f'{k}_{i}': v for i, d in enumerate(prims) for k, v in d.items()})
