#!/usr/bin/env python3
"""seat43.py (King 1, round 43): a TRIAL of one bounded shape change, on a scratch copy only. Nothing is installed, drawn or baked.

  python3 seat43.py <installed model.glb> <hands.json> <rodgrip43.json> <scratch copy out.glb> <out.json> [fade mm, default 70] [turn | shift, default turn] [part of the found move taken, default 1]
  (shift: the fist is shifted only, not turned; it then touches the rod at one place instead of along its length)

The change: each fist, and nothing else, is turned and shifted as one stiff piece until its rod-facing skin meets its rod. The move fades to
nothing at the wrist ring (the edge of the hand set), by distance along the skin, so every point outside the two hand sets keeps its bytes.
The rods are not touched. In the binary part only POSITION, NORMAL and TANGENT of moved points of primitive 0 change; the JSON part is kept letter for letter but for the
stated bounds of POSITION where a fist comes to reach past them.

How the move is found (no hand-set numbers by eye): at two stations along the rod (15 and 95 mm above its lower end) the skin point closest
to the rod is taken; the fist is turned by the least turn that lays the line through those two points along the rod, and shifted so both
touch the rod's surface; repeated six times; then the fist is backed off along the mean gap direction until no rod surface point lies
deeper than 1 mm inside the skin (the look kit names "a hand that passes through what it holds" as a fault).
"""
import sys, os, json, math, struct, hashlib, numpy as np
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib43 import load, weld, components, closest_on_tris, winding, ray_hits, raster
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
from scipy.spatial.transform import Rotation

glb, hands_path, grip_path, out_glb, out_json = sys.argv[1:6]
FADE = float(sys.argv[6]) / 1000 if len(sys.argv) > 6 else 0.070; TURN = (sys.argv[7] if len(sys.argv) > 7 else 'turn') == 'turn'; STATIONS = (0.015, 0.095); MAX_SINK = 0.001; PART = float(sys.argv[8]) if len(sys.argv) > 8 else 1.0
raw = bytearray(open(glb, 'rb').read()); nj = struct.unpack('<I', raw[12:16])[0]; J = json.loads(raw[20:20 + nj]); BIN = 20 + nj + 8
sha, nbytes, prims = load(glb); P = prims[0]['P']; N = prims[0]['N']; I = prims[0]['I']
first, wid = weld(P); L = components(wid[I], len(first))[wid]; comp = L[I[:, 0]]; labs, cnt = np.unique(L, return_counts=True); BODY = labs[cnt.argmax()]
H = json.load(open(hands_path)); G = json.load(open(grip_path)); assert H['model']['sha256'] == sha == G['model']['sha256']
def expand(r): return np.array([i for a, b in r for i in range(a, b + 1)], dtype=np.int64)
body = I[comp == BODY]; WB = wid[body]; nw = len(first); Pw = P[first]
e = np.unique(np.sort(np.concatenate([WB[:, [0, 1]], WB[:, [1, 2]], WB[:, [2, 0]]]), axis=1), axis=0)
elen = np.linalg.norm(Pw[e[:, 0]] - Pw[e[:, 1]], axis=1); graph = coo_matrix((elen, (e[:, 0], e[:, 1])), shape=(nw, nw)).tocsr()
fn = np.cross(P[body[:, 1]] - P[body[:, 0]], P[body[:, 2]] - P[body[:, 0]]); ORIENT = 1.0 if (fn * N[body[:, 0]]).sum() > 0 else -1.0     # do the faces' own normals point out, as the file's normals do?
rng = np.random.default_rng(43)
def surface(Pp, T, n):
    u = rng.random((len(T), n, 1)); v = rng.random((len(T), n, 1)); f = u + v > 1; u = np.where(f, 1 - u, u); v = np.where(f, 1 - v, v)
    a, b, c = Pp[T[:, 0]][:, None], Pp[T[:, 1]][:, None], Pp[T[:, 2]][:, None]; return (a + (b - a) * u + (c - a) * v).reshape(-1, 3)

Pn = P.copy(); Nn = N.copy(); moved_all = np.zeros(len(P), bool); report = {}; rotv = {}
hand_info = {}
for hn, s in H['sets'].items():
    idx = expand(s['ranges']); inset = np.zeros(len(P), bool); inset[idx] = True; inh = np.zeros(nw, bool); inh[np.unique(wid[idx])] = True
    bm = inh[e[:, 0]] != inh[e[:, 1]]; ring = np.unique(np.where(inh[e[bm, 0]], e[bm, 0], e[bm, 1])); p0 = Pw[ring].mean(0)
    # distance from the wrist ring along the skin, inside the hand only
    sub = np.flatnonzero(inh); loc = -np.ones(nw, int); loc[sub] = np.arange(len(sub)); g = graph[sub][:, sub]
    dist = dijkstra(g, directed=False, indices=loc[ring]).min(0); wv = np.clip(dist / FADE, 0, 1); wv = wv * wv * (3 - 2 * wv); wv[~np.isfinite(dist)] = 0
    ww = np.zeros(nw); ww[sub] = wv; w = ww[wid] * inset                                              # weight of each file vertex
    rod = [v for v in G['rods'].values() if v['hand'] == hn][0]; lo = np.array(rod['lowerEnd']); ax = np.array(rod['axis']); r = rod['radiusMm'] / 1000
    T = I[(comp == BODY) & inset[I].all(1)]
    rodT = I[comp == int([k for k, v in G['rods'].items() if v['hand'] == hn][0])]; S = surface(P, rodT, 60); S = S[((S - lo) @ ax) < 0.20]
    R = np.eye(3); tr = np.zeros(3)
    def apply(R, tr):
        rv = Rotation.from_matrix(R).as_rotvec(); X = P.copy(); m = w > 0
        Rm = Rotation.from_rotvec(rv[None] * w[m, None]); X[m] = p0 + Rm.apply(P[m] - p0) + w[m, None] * tr; return X, Rm, m
    def closest_at(X, ts):
        A, B, C = X[T[:, 0]], X[T[:, 1]], X[T[:, 2]]; a = lo + np.outer(ts, ax); d, cp, _ = closest_on_tris(a, A, B, C)
        ta = np.clip((cp - lo) @ ax, 0, None); foot = lo + np.outer(ta, ax); return cp, foot
    for it in range(6 if TURN else 0):
        X, _, _ = apply(R, tr); c, foot = closest_at(X, np.array(STATIONS)); out = c - foot; out /= np.linalg.norm(out, axis=1, keepdims=True); gt = foot + r * out
        d1 = c[1] - c[0]; d1 /= np.linalg.norm(d1); d2 = gt[1] - gt[0]; d2 /= np.linalg.norm(d2); k = np.cross(d1, d2); sn = np.linalg.norm(k)
        Ri = Rotation.from_rotvec(k / sn * math.asin(min(1.0, sn))).as_matrix() if (sn > 1e-9 and TURN) else np.eye(3)
        cb = c.mean(0); gb = gt.mean(0); tr = Ri @ (p0 + tr - cb) + gb - p0; R = Ri @ R
        print(hn, 'round', it, 'turn deg %.2f' % math.degrees(np.linalg.norm(Rotation.from_matrix(R).as_rotvec())), 'shift mm', (tr * 1000).round(1), 'gaps before this round mm', (np.linalg.norm(c - foot, axis=1) * 1000 - r * 1000).round(1), file=sys.stderr, flush=True)
    # back off until no rod surface point lies deeper than MAX_SINK inside the skin
    def sink(X, exact=False):
        Tb = body[np.linalg.norm(X[body].mean(1) - lo, axis=1) < 0.45]; A, B, C = X[Tb[:, 0]], X[Tb[:, 1]], X[Tb[:, 2]]
        d, cp, ti = closest_on_tris(S, A, B, C)
        if exact: inside = winding(S, X[body[:, 0]], X[body[:, 1]], X[body[:, 2]]) > 0.5                 # the closed skin's own inside
        else: nrm = np.cross(B - A, C - A)[ti] * ORIENT; inside = (((S - cp) * nrm).sum(1) < 0) & (d < 0.015)   # quick: just behind the closest face (far from the skin the face test is not to be trusted)
        return (float(d[inside].max()) if inside.any() else 0.0), d, cp, inside
    X, _, _ = apply(R, tr); c, foot = closest_at(X, np.linspace(0.005, 0.11, 22)); back = (c - foot).mean(0); back /= np.linalg.norm(back); backed = 0.0                 # from the rod toward the skin: the way out
    if not TURN:                                                                        # shift only: bring the one closest skin point to the rod's surface
        d, cp, _ = closest_on_tris(S, P[T[:, 0]], P[T[:, 1]], P[T[:, 2]]); k = int(d.argmin()); tr = S[k] - cp[k]; back = (cp[k] - S[k]) / d[k]
    for _ in range(40):
        X, Rm, m = apply(R, tr); deep, d, cp, inside = sink(X)
        if deep <= MAX_SINK: break
        step = max(0.0005, deep - MAX_SINK * 0.5); tr = tr + back * step; backed += step
    if PART < 1: R = Rotation.from_rotvec(Rotation.from_matrix(R).as_rotvec() * PART).as_matrix(); tr = tr * PART                 # only a part of the found move is taken
    X, Rm, m = apply(R, tr); deep, d, cp, inside = sink(X, exact=True); print(hn, 'backed off mm %.1f' % (backed * 1000), 'deepest mm %.2f' % (deep * 1000), file=sys.stderr, flush=True)
    Pn[m] = X[m]; Nn[m] = Rm.apply(N[m]); moved = np.linalg.norm(X - P, axis=1) > 0; moved_all |= moved; rotv[hn] = (Rotation.from_matrix(R).as_rotvec(), m.copy(), w.copy())
    disp = np.linalg.norm(X - P, axis=1)[inset] * 1000
    ts = (S - lo) @ ax; bands = []
    for t0 in np.arange(0, 0.14, 0.02):
        mm = (ts >= t0) & (ts < t0 + 0.02); sd = np.where(inside, -d, d)[mm]; bands.append(dict(fromMm=round(t0 * 1000), closestMm=round(float(sd.min()) * 1000, 1)))
    he = e[inh[e[:, 0]] | inh[e[:, 1]]]; Xw = X[first]; l0 = np.linalg.norm(Pw[he[:, 0]] - Pw[he[:, 1]], axis=1); l1 = np.linalg.norm(Xw[he[:, 0]] - Xw[he[:, 1]], axis=1); st = (l1 / l0 - 1) * 100
    report[hn] = dict(turnDeg=round(math.degrees(np.linalg.norm(Rotation.from_matrix(R).as_rotvec())), 2), turnAxis=[round(float(x), 3) for x in Rotation.from_matrix(R).as_rotvec() / max(1e-12, np.linalg.norm(Rotation.from_matrix(R).as_rotvec()))],
                      pivotWristRingCentre=[round(float(x), 4) for x in p0], shiftMm=[round(float(x) * 1000, 1) for x in tr], shiftLengthMm=round(float(np.linalg.norm(tr)) * 1000, 1), backedOffMm=round(backed * 1000, 1),
                      handSetPoints=int(inset.sum()), pointsMoved=int(moved[inset].sum()), pointsMovedOutsideTheSet=int(moved[~inset].sum()), pointsMovingInFull=int((w[inset] >= 0.999).sum()),
                      moveMm=dict(largest=round(float(disp.max()), 1), median=round(float(np.median(disp)), 1)),
                      rodSurfaceToSkinBy20mmBandsAfterMm=bands, deepestRodSurfaceInsideSkinMm=round(deep * 1000, 2),
                      edgeLengthChangePercent=dict(most=round(float(st.max()), 1), least=round(float(st.min()), 1), edgesOver10=int((np.abs(st) > 10).sum()), edges=int(len(st))))
    hand_info[hn] = dict(inset=inset, T=T, lo=lo)
    P_for_next = None
# write the scratch copy: only POSITION, NORMAL, TANGENT bytes of primitive 0
pr = J['meshes'][0]['primitives'][0]['attributes']
def view(i): a = J['accessors'][i]; bv = J['bufferViews'][a['bufferView']]; return BIN + bv.get('byteOffset', 0) + a.get('byteOffset', 0), a['count']
o, n = view(pr['POSITION']); newP = np.frombuffer(bytes(raw[o:o + n * 12]), '<f4').reshape(n, 3).copy(); newP[moved_all] = Pn[moved_all].astype('<f4'); raw[o:o + n * 12] = newP.tobytes()
o, n = view(pr['NORMAL']); newN = np.frombuffer(bytes(raw[o:o + n * 12]), '<f4').reshape(n, 3).copy(); newN[moved_all] = Nn[moved_all].astype('<f4'); raw[o:o + n * 12] = newN.tobytes()
if 'TANGENT' in pr:
    o, n = view(pr['TANGENT']); tg = np.frombuffer(bytes(raw[o:o + n * 16]), '<f4').reshape(n, 4).copy()
    for hn, (rv, m, w) in rotv.items(): mm = m & moved_all; tg[mm, :3] = Rotation.from_rotvec(rv[None] * w[mm, None]).apply(tg[mm, :3].astype(float)).astype('<f4')
    raw[o:o + n * 16] = tg.tobytes()
# the JSON part: byte for byte the same unless the fist now reaches past the stated bounds of POSITION; then only those bounds are restated
acc = J['accessors'][pr['POSITION']]; old_bounds = dict(min=list(acc['min']), max=list(acc['max'])); orig = open(glb, 'rb').read()
assert json.dumps(J, separators=(',', ':')).encode() == orig[20:20 + nj].rstrip(b' '), 'the JSON part cannot be rewritten letter for letter'
lo3 = newP.min(0); hi3 = newP.max(0); acc['min'] = [float(min(a, b)) for a, b in zip(acc['min'], lo3)]; acc['max'] = [float(max(a, b)) for a, b in zip(acc['max'], hi3)]
bounds_changed = acc['min'] != old_bounds['min'] or acc['max'] != old_bounds['max']
if bounds_changed:
    jb = json.dumps(J, separators=(',', ':')).encode(); jb += b' ' * (-len(jb) % 4); body_bin = bytes(raw[20 + nj:])
    raw = bytearray(b'glTF' + struct.pack('<II', 2, 12 + 8 + len(jb) + len(body_bin)) + struct.pack('<I', len(jb)) + b'JSON' + jb + body_bin)
open(out_glb, 'wb').write(bytes(raw))
same_len = len(orig) == len(raw)
diff = np.flatnonzero(np.frombuffer(orig, np.uint8) != np.frombuffer(bytes(raw), np.uint8)) if same_len else np.array([-1])
# what else it does: crossings of skin edges with other surfaces, before and after
def edges_of(T): return np.unique(np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), axis=1), axis=0)
def crossings(X, E, T2, X2=None):
    X2 = X if X2 is None else X2
    if not len(E) or not len(T2): return 0
    hits = ray_hits(X[E[:, 0]], X[E[:, 1]] - X[E[:, 0]], X2[T2[:, 0]], X2[T2[:, 1]], X2[T2[:, 2]], chunk=128); return int(sum(((h > 1e-4) & (h < 1 - 1e-4)).sum() for h in hits))
cross = {}
for hn, hi in hand_info.items():
    T = hi['T']; lo = hi['lo']; E = edges_of(T); other = body[~hi['inset'][body].any(1)]; other = other[np.linalg.norm(P[other].mean(1) - lo, axis=1) < 0.40]
    rows = {}
    for label, (Pa, Ta) in {'the rest of the body skin (other fist, forearms, chest)': (None, other),
                             'the other pieces of primitive 0 (rods, bands, collar)': (None, I[(comp != BODY) & (np.linalg.norm(P[I].mean(1) - lo, axis=1) < 0.40)])}.items():
        rows[label] = dict(before=crossings(P, E, Ta) + crossings(P, edges_of(Ta), T), after=crossings(Pn, E, Ta) + crossings(Pn, edges_of(Ta), T))
    for pi, p in enumerate(prims[1:], 1):
        Tp = p['I'][np.linalg.norm(p['P'][p['I']].mean(1) - lo, axis=1) < 0.40]
        if len(Tp):
            b = crossings(P, E, Tp, p['P']); a = crossings(Pn, E, Tp, p['P'])
            d0 = closest_on_tris(P[np.unique(T)], p['P'][Tp[:, 0]], p['P'][Tp[:, 1]], p['P'][Tp[:, 2]])[0].min(); d1 = closest_on_tris(Pn[np.unique(T)], p['P'][Tp[:, 0]], p['P'][Tp[:, 1]], p['P'][Tp[:, 2]])[0].min()
            rows[f'primitive {pi}'] = dict(before=b, after=a, closestMmBefore=round(float(d0) * 1000, 1), closestMmAfter=round(float(d1) * 1000, 1))
    cross[hn] = rows
# outline of the whole figure from each eye: cells that change between covered and open, in the judged still
V0 = [P[I]]; V1 = [Pn[I]]
for p in prims[1:]: V0.append(p['P'][p['I']]); V1.append(p['P'][p['I']])
V0 = np.concatenate(V0); V1 = np.concatenate(V1); centre = np.mean([v['lowerEnd'] for v in G['rods'].values()], axis=0) + np.array([0, 0.03, 0])
keep = np.linalg.norm(V0.mean(1) - centre, axis=1) < 0.9; V0 = V0[keep]; V1 = V1[keep]; ones = np.ones(len(V0), np.int8)
fp = (G['scene']['stillWidthPx'] / 2) / math.tan(math.radians(G['scene']['captureFovDegreesHorizontal'] / 2)); outline = {}
for en, eye in G['scene']['eyes'].items():
    eye = np.array(eye, float); dist = float(np.linalg.norm(centre - eye)); half = int(0.45 / dist * fp) + 4
    d0, n0 = raster(V0, ones, eye, centre, fp, half); d1, n1 = raster(V1, ones, eye, centre, fp, half); ch = (n0 > 0) != (n1 > 0)
    both = (n0 > 0) & (n1 > 0); dd = np.abs(d1 - d0)[both] * 1000
    outline[en] = dict(windowPx=2 * half + 1, figurePixelsBefore=int((n0 > 0).sum()), outlinePixelsChanged=int(ch.sum()), insidePixelsWhoseDepthChangedOver1mm=int((dd > 1).sum()))
res = dict(what='King 1, round 43: TRIAL of a bounded seating of each fist against its rod, on a scratch copy. Nothing installed, drawn or baked. Measured by code only; how it looks is not known.',
           source=dict(sha256=sha, bytes=nbytes), scratchCopy=dict(sha256=hashlib.sha256(bytes(raw)).hexdigest(), bytes=len(raw), bytesThatDiffer=int(len(diff)), firstDifferingByte=int(diff.min()), lastDifferingByte=int(diff.max()),
                                                                    jsonPartIdentical=bool(orig[:BIN] == bytes(raw[:BIN])), positionBoundsRestated=bool(bounds_changed), positionBoundsBefore=old_bounds, positionBoundsAfter=dict(min=acc['min'], max=acc['max']), binaryPartBytesThatDiffer=int((np.frombuffer(orig[BIN:], np.uint8) != np.frombuffer(bytes(raw[len(raw) - (len(orig) - BIN):]), np.uint8)).sum()), verticesMovedInPrimitive0=int(moved_all.sum()), verticesInPrimitive0=int(len(P))),
           settings=dict(fadeFromWristRingMm=FADE * 1000, turned=TURN, stationsAlongRodMm=[s * 1000 for s in STATIONS], deepestAllowedRodInSkinMm=MAX_SINK * 1000, **({'partOfTheFoundMoveTaken': PART} if PART < 1 else {})), fists=report, crossingsOfSkinEdgesWithOtherSurfaces=cross, outlineFromEachEyeInTheStill=outline)
json.dump(res, open(out_json, 'w'), indent=1); print(json.dumps(res, indent=1))
