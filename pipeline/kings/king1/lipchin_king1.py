"""Round 27 TRIAL (not installed, no acceptance): the lower lip's roll and the lip-to-chin groove of King 1, shaped on a copy of the built glb.

    python3 pipeline/kings/king1/lipchin_king1.py <glb in> <glb out> [strength 0..1.5]

What it does (numpy only, no bpy): on the skin's own piece, below the lips' parting and above the chin's point, each point is moved by a small
field (millimetres) that is a function of its height below the parting line and its distance from the face's middle line. The field was designed on the
middle line's profile (out/work/king1/lip1d27.py, kept beside the round's logs) so that the lower lip's turn is spread over four rows of the mesh
instead of two: MEASURED before, 45 and 39 degrees at two neighbouring rows 4.7 mm apart (11.0 degrees per mm between them).
The parting line is read from the upper lip's lower edge; the lower lip's contact row under it (0.9 mm) is held, so the closed parting stays closed.
Kept as they are: the parting line itself and everything above it, the mouth's width and corners, the chin's point and all below, the mouth's
inner pocket, every other piece (eyes, crown, fists), all triangles, all UVs, the one material. Shading normals are re-made only for the points moved
and their neighbours (area-weighted, keeping each point's own split, as the built file has them); tangents are squared to the new normals.
"""
import sys, os, json, hashlib
import numpy as np
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from k1lib import load_glb, save_glb, weld, components

CZ = -75.4                                   # the figure's middle line (world z)
# height below the parting (m) -> (forward +x, up +y) in millimetres, on the middle line. From lip1d27.py (weights 0.6, 1.0; the parting and the contact row held).
KNOTS = np.array([[0.0, 0.0, 0.0], [0.0009, 0.0, 0.0], [0.0041, -1.43, -0.22], [0.0088, -0.88, -0.71], [0.0177, 1.83, -0.33], [0.0292, 0.79, -0.25], [0.0402, -0.38, 0.06], [0.0457, 0.0, 0.0]])
T_HOLD = 0.0009                              # the lower lip's contact row (within 0.9 mm under the parting line) stays: a first trial moved it 0.7 mm down and the parting opened as a black line
Z_FULL, Z_END = [float(v) for v in os.environ.get('K1_LIP_Z', '0.030,0.041').split(',')]   # full strength within Z_FULL of the middle line, none beyond Z_END (the mouth's corners lie at 43 mm)
T_NARROW = float(os.environ.get('K1_LIP_NARROW', '0'))   # how much shorter the lip is taken to stand toward the corners (0 = the middle line's heights everywhere)
X_BACK = -3.585                              # behind this lies the mouth's inner pocket: untouched


def ss(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def group_normals(P, I, key, ng):
    fn = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]])
    G = np.zeros((ng, 3))
    for k in range(3):
        np.add.at(G, key[I[:, k]], fn)
    return G / np.maximum(np.linalg.norm(G, axis=1, keepdims=True), 1e-20)


def dihedrals(P, W, faces):
    """Angle between neighbouring triangles (degrees) across each welded edge shared by exactly two of the given faces."""
    fn = np.cross(P[faces[:, 1]] - P[faces[:, 0]], P[faces[:, 2]] - P[faces[:, 0]])
    fn /= np.maximum(np.linalg.norm(fn, axis=1, keepdims=True), 1e-20)
    e = np.concatenate([W[:, [0, 1]], W[:, [1, 2]], W[:, [2, 0]]]); e.sort(1)
    f = np.tile(np.arange(len(W)), 3)
    o = np.lexsort((e[:, 1], e[:, 0])); e, f = e[o], f[o]
    same = (e[1:] == e[:-1]).all(1)
    a, b = f[:-1][same], f[1:][same]
    return np.degrees(np.arccos(np.clip((fn[a] * fn[b]).sum(1), -1, 1))), e[:-1][same]


def main():
    src, dst = sys.argv[1], sys.argv[2]
    k = float(sys.argv[3]) if len(sys.argv) > 3 else 1.0
    j, prims = load_glb(src)
    d = prims[0]
    P, I, N, T = d['POSITION'].astype(np.float64), d['I'], d['NORMAL'].astype(np.float64), d['TANGENT'].astype(np.float64)
    first, wid = weld(P); nw = int(wid.max()) + 1
    lab = components(wid[I], nw)[wid]
    dz = P[:, 2] - CZ; az = np.abs(dz)
    nose = int(np.argmax(np.where((az < 0.01) & (P[:, 1] > -0.06) & (P[:, 1] < -0.02), P[:, 0], -99)))
    skin = lab == lab[nose]
    # the parting line: the upper lip's lower edge (front skin in the mouth's box whose normal looks down by over 30 degrees), its lowest points along the mouth
    # (the two lips' edges lie on one line but do not share points, so the line is read from the upper lip, which this trial never moves)
    box = skin & (az < 0.046) & (P[:, 1] > -0.122) & (P[:, 1] < -0.104) & (P[:, 0] > X_BACK) & (N[:, 1] < -0.5)
    idx = np.nonzero(box)[0]
    low = np.array([P[i, 1] <= P[idx, 1][np.abs(dz[idx] - dz[i]) < 0.003].min() + 0.0003 for i in idx])
    part = idx[low]
    po = np.argsort(dz[part]); pz, py = dz[part][po], P[part][po][:, 1]
    ypart = np.interp(dz, pz, py)
    t = (ypart - P[:, 1]) / (1 - T_NARROW * ss(0.010, 0.040, az))
    w = (1 - ss(Z_FULL, Z_END, az)) * k
    reg = skin & (P[:, 0] > X_BACK) & (N[:, 0] > 0) & (t > T_HOLD) & (t < KNOTS[-1, 0]) & (az < Z_END) & ~((t < 0.003) & (N[:, 1] < 0))
    # a point stands at one place under several UVs: all its copies move as one
    wreg = np.zeros(nw, bool); wreg[wid[reg]] = True
    reg = wreg[wid] & skin
    dxm = np.interp(t, KNOTS[:, 0], KNOTS[:, 1]) * 1e-3 * w
    dym = np.interp(t, KNOTS[:, 0], KNOTS[:, 2]) * 1e-3 * w
    P2 = P.copy()
    # one move per place (the mean over its copies), so no seam opens
    mx = np.zeros(nw); my = np.zeros(nw); c = np.zeros(nw)
    np.add.at(mx, wid[reg], dxm[reg]); np.add.at(my, wid[reg], dym[reg]); np.add.at(c, wid[reg], 1)
    P2[reg, 0] += (mx / np.maximum(c, 1))[wid[reg]]
    P2[reg, 1] += (my / np.maximum(c, 1))[wid[reg]]
    moved = np.linalg.norm(P2 - P, axis=1)
    # normals: each point's own group (place + stored normal), re-made from the triangles that use it
    q = np.round(N * 500).astype(np.int64)
    _, key = np.unique(np.concatenate([wid[:, None], q], 1), axis=0, return_inverse=True); key = key.ravel(); ng = int(key.max()) + 1
    G0, G1 = group_normals(P, I, key, ng), group_normals(P2, I, key, ng)
    touch = np.zeros(len(P), bool)
    fm = (moved[I] > 0).any(1); touch[I[fm].ravel()] = True
    wt = np.zeros(nw, bool); wt[wid[touch]] = True; touch = wt[wid] & skin
    N2 = N.copy()
    N2[touch] = N[touch] + G1[key[touch]] - G0[key[touch]]
    N2[touch] /= np.linalg.norm(N2[touch], axis=1, keepdims=True)
    agree = np.degrees(np.arccos(np.clip((N[touch] * G0[key[touch]]).sum(1), -1, 1)))
    T2 = T.copy()
    tt = T[touch, :3] - N2[touch] * (T[touch, :3] * N2[touch]).sum(1, keepdims=True)
    T2[touch, :3] = tt / np.maximum(np.linalg.norm(tt, axis=1, keepdims=True), 1e-20)
    # measures
    lower = skin & (P[:, 0] > X_BACK) & (az < 0.05) & (P[:, 1] > -0.17) & (P[:, 1] < -0.10)
    fl = lower[I].all(1)
    a0, e0 = dihedrals(P, wid[I[fl]], I[fl]); a1, _ = dihedrals(P2, wid[I[fl]], I[fl])
    below = (P[first[e0], 1].max(1) < np.interp(P[first[e0], 2].mean(1) - CZ, pz, py) - 0.0008)          # edges under the parting (the parting's own crease is meant to stay)
    turn = np.degrees(np.arccos(np.clip((N[touch] * N2[touch]).sum(1), -1, 1)))
    log = {
        'what': 'round 27 TRIAL, not installed', 'in': src, 'in_sha256': hashlib.sha256(open(src, 'rb').read()).hexdigest(), 'strength': k, 'z_full_end_m': [Z_FULL, Z_END], 't_narrow': T_NARROW,
        'parting_points': int(len(part)), 'parting_y_middle_m': float(np.interp(0, pz, py)), 'parting_y_ends_m': [float(py[0]), float(py[-1])], 'parting_z_ends_m': [float(pz[0]), float(pz[-1])],
        'held_under_parting_m': T_HOLD, 'moved_nearest_to_parting_mm': float(t[moved > 0].min() * 1e3) if (moved > 0).any() else None, 'points_moved': int((moved > 0).sum()), 'places_moved': int(len(np.unique(wid[moved > 0]))), 'points_of_skin': int(skin.sum()),
        'move_mm': {'max': float(moved.max() * 1e3), 'mean_of_moved': float(moved[moved > 0].mean() * 1e3), 'p95': float(np.percentile(moved[moved > 0], 95) * 1e3)},
        'moved_box_m': {'y': [float(P[moved > 0, 1].min()), float(P[moved > 0, 1].max())], 'z_off_middle': [float(dz[moved > 0].min()), float(dz[moved > 0].max())], 'x': [float(P[moved > 0, 0].min()), float(P[moved > 0, 0].max())]},
        'normals_remade': int(touch.sum()), 'stored_vs_remade_before_deg': {'median': float(np.median(agree)), 'p95': float(np.percentile(agree, 95)), 'max': float(agree.max())},
        'normal_turn_deg': {'max': float(turn.max()), 'mean': float(turn.mean())},
        'fold_under_parting_deg': {'edges': int(below.sum()), 'max_before': float(a0[below].max()), 'max_after': float(a1[below].max()),
                                   'over_40_before': int((a0[below] > 40).sum()), 'over_40_after': int((a1[below] > 40).sum()), 'over_30_before': int((a0[below] > 30).sum()), 'over_30_after': int((a1[below] > 30).sum()),
                                   'over_20_before': int((a0[below] > 20).sum()), 'over_20_after': int((a1[below] > 20).sum())},
        'all_lower_face_edges_deg': {'max_before': float(a0.max()), 'max_after': float(a1.max())},
        'triangles': int(len(I)), 'points': int(len(P)),
    }
    # by distance off the middle line: the largest fold under the parting and the steepest turn of the shading normal along an edge (degrees per mm), before and after
    ee = first[e0]; ez = np.abs(P[ee, 2].mean(1) - CZ); el0 = np.linalg.norm(P[ee[:, 0]] - P[ee[:, 1]], axis=1) * 1e3; el1 = np.linalg.norm(P2[ee[:, 0]] - P2[ee[:, 1]], axis=1) * 1e3
    nt0 = np.degrees(np.arccos(np.clip((N[ee[:, 0]] * N[ee[:, 1]]).sum(1), -1, 1))) / np.maximum(el0, 1e-6); nt1 = np.degrees(np.arccos(np.clip((N2[ee[:, 0]] * N2[ee[:, 1]]).sum(1), -1, 1))) / np.maximum(el1, 1e-6)
    lipz = below & (P[ee, 1].min(1) > np.interp(P[ee, 2].mean(1) - CZ, pz, py) - 0.022) & (el0 > 1.0)
    log['bands_off_middle_mm'] = []
    for b0 in range(0, 44, 8):
        mb = lipz & (ez * 1e3 >= b0) & (ez * 1e3 < b0 + 8)
        if mb.sum():
            log['bands_off_middle_mm'].append({'from': b0, 'to': b0 + 8, 'edges': int(mb.sum()), 'fold_max': [round(float(a0[mb].max()), 1), round(float(a1[mb].max()), 1)], 'fold_p90': [round(float(np.percentile(a0[mb], 90)), 1), round(float(np.percentile(a1[mb], 90)), 1)],
                                               'normal_turn_deg_per_mm_max': [round(float(nt0[mb].max()), 1), round(float(nt1[mb].max()), 1)], 'normal_turn_p90': [round(float(np.percentile(nt0[mb], 90)), 1), round(float(np.percentile(nt1[mb], 90)), 1)]})
    # middle line, before and after
    rows = []
    m = skin & (az < 0.004) & (P[:, 0] > X_BACK) & (P[:, 1] > -0.17) & (P[:, 1] < -0.10)
    for i in np.nonzero(m)[0][np.argsort(-P[m, 1])]:
        rows.append({'y': round(float(P[i, 1]), 4), 'x': round(float(P[i, 0]), 4), 'pitch': round(float(np.degrees(np.arcsin(N[i, 1]))), 1),
                     'y2': round(float(P2[i, 1]), 4), 'x2': round(float(P2[i, 0]), 4), 'pitch2': round(float(np.degrees(np.arcsin(np.clip(N2[i, 1], -1, 1)))), 1)})
    log['middle_line'] = rows
    d2 = dict(d); d2['POSITION'] = P2.astype(np.float32); d2['NORMAL'] = N2.astype(np.float32); d2['TANGENT'] = T2.astype(np.float32)
    # every point not touched keeps its stored bytes
    for kk, new in (('POSITION', P2), ('NORMAL', N2), ('TANGENT', T2)):
        keep = ~touch if kk != 'POSITION' else moved == 0
        d2[kk][keep] = d[kk][keep]
    out = [d2] + prims[1:]
    os.makedirs(os.path.dirname(os.path.abspath(dst)), exist_ok=True)
    save_glb(dst, j, out)
    j3, p3 = load_glb(dst)
    log['other_pieces_equal'] = bool(all(all(np.array_equal(a[kk], b[kk]) for kk in a) for a, b in zip(prims[1:], p3[1:])))
    log['uv_and_triangles_equal'] = bool(all(np.array_equal(d[kk], p3[0][kk]) for kk in ('I', 'TEXCOORD_0', 'TEXCOORD_1')))
    log['json_equal_but_bounds'] = bool(json.dumps({a: b for a, b in j.items() if a not in ('accessors', 'bufferViews', 'buffers', 'meshes')}, sort_keys=True) == json.dumps({a: b for a, b in j3.items() if a not in ('accessors', 'bufferViews', 'buffers', 'meshes')}, sort_keys=True))
    log['materials'] = [mm.get('name') for mm in j3.get('materials', [])]
    log['out'] = dst; log['out_sha256'] = hashlib.sha256(open(dst, 'rb').read()).hexdigest(); log['out_bytes'] = os.path.getsize(dst)
    json.dump(log, open(os.path.splitext(dst)[0] + '.shape.json', 'w'), indent=1)
    print(json.dumps({a: b for a, b in log.items() if a not in ('middle_line', 'bands_off_middle_mm')}, indent=1))
    for b in log['bands_off_middle_mm']:
        print('  band', json.dumps(b))
    for r in rows:
        print('  y %.4f x %.4f pitch %+6.1f  ->  y %.4f x %.4f pitch %+6.1f' % (r['y'], r['x'], r['pitch'], r['y2'], r['x2'], r['pitch2']))


if __name__ == '__main__':
    main()
