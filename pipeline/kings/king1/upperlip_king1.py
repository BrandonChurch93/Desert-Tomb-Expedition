"""Round 28 TRIAL (not installed, no acceptance): the upper lip's lower rim of King 1, eased on a copy of a built glb.

    python3 pipeline/kings/king1/upperlip_king1.py <glb in> <glb out> [strength 0..1.5]

What it does (numpy only, no bpy): on the skin's own piece, above the lips' parting line and below the upper lip's top edge, each point is moved by a
small field (millimetres) that is a function of its height above the parting line and its distance from the face's middle line. MEASURED before, on the
middle line: the shading normal turns from 8 degrees up at the lip's crest to 28 degrees down 3.3 mm lower (10.9 degrees per mm) and to 50 down at the
parting. The field draws the two rows above the parting 0.6 mm back and about 0.5 mm up, so the underside is less undercut and the turn is spread.
Kept as they are: the parting line and the upper lip's own edge row on it (0.9 mm), the lower lip and everything below, the nose, the mouth's width
and corners, the mouth's inner pocket, every other piece, all triangles, all UVs, the one material. Normals and tangents are re-made as
lipchin_king1.py re-makes them (only for the points moved and their neighbours). The input may be the installed glb or the round-27 lower-lip trial.
"""
import sys, os, json, hashlib
import numpy as np
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from k1lib import load_glb, save_glb, weld, components
from lipchin_king1 import ss, group_normals, dihedrals, CZ, X_BACK

# height above the parting (m) -> (forward +x, up +y) in millimetres, on the middle line (rows at 2.3, 5.6, 10.3 and 15.1 mm above the parting)
KNOTS = np.array([[0.0, 0.0, 0.0], [0.0009, 0.0, 0.0], [0.0023, -0.6, 0.5], [0.0056, -0.6, 0.4], [0.0103, -0.2, -0.3], [0.0151, 0.0, 0.0]])
T_HOLD = 0.0009
Z_FULL, Z_END = [float(v) for v in os.environ.get('K1_ULIP_Z', '0.030,0.041').split(',')]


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
    # the parting line, read as lipchin_king1.py reads it: the upper lip's lower edge
    box = skin & (az < 0.046) & (P[:, 1] > -0.122) & (P[:, 1] < -0.104) & (P[:, 0] > X_BACK) & (N[:, 1] < -0.5)
    idx = np.nonzero(box)[0]
    low = np.array([P[i, 1] <= P[idx, 1][np.abs(dz[idx] - dz[i]) < 0.003].min() + 0.0003 for i in idx])
    part = idx[low]
    po = np.argsort(dz[part]); pz, py = dz[part][po], P[part][po][:, 1]
    ypart = np.interp(dz, pz, py)
    t = P[:, 1] - ypart                                   # height above the parting
    w = (1 - ss(Z_FULL, Z_END, az)) * k
    reg = skin & (P[:, 0] > X_BACK) & (N[:, 0] > 0) & (t > T_HOLD) & (t < KNOTS[-1, 0]) & (az < Z_END)
    wreg = np.zeros(nw, bool); wreg[wid[reg]] = True
    reg = wreg[wid] & skin
    dxm = np.interp(t, KNOTS[:, 0], KNOTS[:, 1]) * 1e-3 * w
    dym = np.interp(t, KNOTS[:, 0], KNOTS[:, 2]) * 1e-3 * w
    P2 = P.copy()
    mx = np.zeros(nw); my = np.zeros(nw); c = np.zeros(nw)
    np.add.at(mx, wid[reg], dxm[reg]); np.add.at(my, wid[reg], dym[reg]); np.add.at(c, wid[reg], 1)
    P2[reg, 0] += (mx / np.maximum(c, 1))[wid[reg]]
    P2[reg, 1] += (my / np.maximum(c, 1))[wid[reg]]
    moved = np.linalg.norm(P2 - P, axis=1)
    q = np.round(N * 500).astype(np.int64)
    _, key = np.unique(np.concatenate([wid[:, None], q], 1), axis=0, return_inverse=True); key = key.ravel(); ng = int(key.max()) + 1
    G0, G1 = group_normals(P, I, key, ng), group_normals(P2, I, key, ng)
    touch = np.zeros(len(P), bool)
    fm = (moved[I] > 0).any(1); touch[I[fm].ravel()] = True
    wt = np.zeros(nw, bool); wt[wid[touch]] = True; touch = wt[wid] & skin
    N2 = N.copy()
    N2[touch] = N[touch] + G1[key[touch]] - G0[key[touch]]
    N2[touch] /= np.linalg.norm(N2[touch], axis=1, keepdims=True)
    T2 = T.copy()
    tt = T[touch, :3] - N2[touch] * (T[touch, :3] * N2[touch]).sum(1, keepdims=True)
    T2[touch, :3] = tt / np.maximum(np.linalg.norm(tt, axis=1, keepdims=True), 1e-20)
    # measures: folds and the shading normal's turn along edges of the upper lip (above the parting, up to 16 mm), before and after
    upper = skin & (P[:, 0] > X_BACK) & (az < 0.05) & (t > -0.0005) & (t < 0.016)
    fl = upper[I].all(1)
    a0, e0 = dihedrals(P, wid[I[fl]], I[fl]); a1, _ = dihedrals(P2, wid[I[fl]], I[fl])
    ee = first[e0]; ez = np.abs(P[ee, 2].mean(1) - CZ)
    el0 = np.linalg.norm(P[ee[:, 0]] - P[ee[:, 1]], axis=1) * 1e3; el1 = np.linalg.norm(P2[ee[:, 0]] - P2[ee[:, 1]], axis=1) * 1e3
    nt0 = np.degrees(np.arccos(np.clip((N[ee[:, 0]] * N[ee[:, 1]]).sum(1), -1, 1))) / np.maximum(el0, 1e-6)
    nt1 = np.degrees(np.arccos(np.clip((N2[ee[:, 0]] * N2[ee[:, 1]]).sum(1), -1, 1))) / np.maximum(el1, 1e-6)
    ok = (el0 > 1.0) & (ez < Z_FULL)
    turn = np.degrees(np.arccos(np.clip((N[touch] * N2[touch]).sum(1), -1, 1)))
    log = {
        'what': 'round 28 TRIAL, not installed', 'in': src, 'in_sha256': hashlib.sha256(open(src, 'rb').read()).hexdigest(), 'strength': k, 'z_full_end_m': [Z_FULL, Z_END],
        'parting_points': int(len(part)), 'parting_y_middle_m': float(np.interp(0, pz, py)), 'held_over_parting_m': T_HOLD,
        'points_moved': int((moved > 0).sum()), 'places_moved': int(len(np.unique(wid[moved > 0]))), 'points_of_skin': int(skin.sum()),
        'move_mm': {'max': float(moved.max() * 1e3), 'mean_of_moved': float(moved[moved > 0].mean() * 1e3)},
        'moved_nearest_to_parting_mm': float(t[moved > 0].min() * 1e3), 'moved_highest_over_parting_mm': float(t[moved > 0].max() * 1e3),
        'moved_box_m': {'y': [float(P[moved > 0, 1].min()), float(P[moved > 0, 1].max())], 'z_off_middle': [float(dz[moved > 0].min()), float(dz[moved > 0].max())], 'x': [float(P[moved > 0, 0].min()), float(P[moved > 0, 0].max())]},
        'normals_remade': int(touch.sum()), 'normal_turn_deg': {'max': float(turn.max()), 'mean': float(turn.mean())},
        'upper_lip_fold_deg': {'edges': int(ok.sum()), 'max': [float(a0[ok].max()), float(a1[ok].max())], 'p90': [float(np.percentile(a0[ok], 90)), float(np.percentile(a1[ok], 90))],
                               'over_40': [int((a0[ok] > 40).sum()), int((a1[ok] > 40).sum())], 'over_30': [int((a0[ok] > 30).sum()), int((a1[ok] > 30).sum())], 'over_20': [int((a0[ok] > 20).sum()), int((a1[ok] > 20).sum())]},
        'upper_lip_normal_turn_deg_per_mm': {'max': [float(nt0[ok].max()), float(nt1[ok].max())], 'p90': [float(np.percentile(nt0[ok], 90)), float(np.percentile(nt1[ok], 90))]},
        'triangles': int(len(I)), 'points': int(len(P)),
    }
    rows = []
    m = skin & (az < 0.004) & (P[:, 0] > X_BACK) & (t > -0.004) & (t < 0.022)
    for i in np.nonzero(m)[0][np.argsort(-P[m, 1])]:
        rows.append({'y': round(float(P[i, 1]), 4), 'x': round(float(P[i, 0]), 4), 'pitch': round(float(np.degrees(np.arcsin(np.clip(N[i, 1], -1, 1)))), 1),
                     'y2': round(float(P2[i, 1]), 4), 'x2': round(float(P2[i, 0]), 4), 'pitch2': round(float(np.degrees(np.arcsin(np.clip(N2[i, 1], -1, 1)))), 1)})
    log['middle_line'] = rows
    d2 = dict(d); d2['POSITION'] = P2.astype(np.float32); d2['NORMAL'] = N2.astype(np.float32); d2['TANGENT'] = T2.astype(np.float32)
    for kk in ('POSITION', 'NORMAL', 'TANGENT'):
        keep = ~touch if kk != 'POSITION' else moved == 0
        d2[kk][keep] = d[kk][keep]
    os.makedirs(os.path.dirname(os.path.abspath(dst)), exist_ok=True)
    save_glb(dst, j, [d2] + prims[1:])
    j3, p3 = load_glb(dst)
    log['other_pieces_equal'] = bool(all(all(np.array_equal(a[kk], b[kk]) for kk in a) for a, b in zip(prims[1:], p3[1:])))
    log['uv_and_triangles_equal'] = bool(all(np.array_equal(d[kk], p3[0][kk]) for kk in ('I', 'TEXCOORD_0', 'TEXCOORD_1')))
    below_same = (t < 0) | ~skin
    log['at_and_below_parting_equal'] = bool(np.array_equal(d['POSITION'][below_same & (moved == 0)], p3[0]['POSITION'][below_same & (moved == 0)]) and not (moved[t <= T_HOLD] > 0).any())
    log['materials'] = [mm.get('name') for mm in j3.get('materials', [])]
    log['out'] = dst; log['out_sha256'] = hashlib.sha256(open(dst, 'rb').read()).hexdigest(); log['out_bytes'] = os.path.getsize(dst)
    json.dump(log, open(os.path.splitext(dst)[0] + '.shape.json', 'w'), indent=1)
    print(json.dumps({a: b for a, b in log.items() if a != 'middle_line'}, indent=1))
    for r in rows:
        print('  y %.4f x %.4f pitch %+6.1f  ->  y %.4f x %.4f pitch %+6.1f' % (r['y'], r['x'], r['pitch'], r['y2'], r['x2'], r['pitch2']))


if __name__ == '__main__':
    main()
