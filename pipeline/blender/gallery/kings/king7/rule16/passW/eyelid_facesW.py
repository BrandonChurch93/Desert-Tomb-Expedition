"""pass W (diagnostic only, by code): the faces eyelidW.py names for a take, each with what it was in the comparison take U18:
how far its three vertices were moved by the take's shaping (mm), and whether the same three vertices, at U18's places, already
showed their back to that view (then the face is the base's own folded eye pocket, hidden in U18 and uncovered or reached now)
or were turned to the viewer (then the take's shaping turned it over). usage: eyelid_facesW.py <take> <eyelid json of the take>"""
import sys, json, numpy as np
tag, js = sys.argv[1], json.load(open(sys.argv[2]))
a = np.load(f'out/work/king7_J/{tag}_verts.npz'); u = np.load('out/work/king7_J/U18_verts.npz'); va, vu = a['v'].astype(float), u['v'].astype(float)
assert va.shape == vu.shape
mv = np.linalg.norm(va - vu, axis=1) * 1000.0
# vertices on an open rim (an edge that belongs to one face only), from the take's own triangle list
f = a['f']; ed = np.sort(np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), axis=1); key = ed[:, 0].astype(np.int64) * 1000003 + ed[:, 1]
uq, cnt = np.unique(key, return_counts=True); open_e = uq[cnt == 1]; rimv = set((open_e // 1000003).tolist()) | set((open_e % 1000003).tolist())
H = 3.5; z0 = va[:, 2].min(); zf = (va[:, 2] - z0) / H
rv = np.array(sorted(rimv)); rr = rv[(zf[rv] > 0.86) & (zf[rv] < 0.90)]
if len(rr):
    ymid = 0.5 * (va[rr, 1].min() + va[rr, 1].max())
    for sd, nm in ((1, 'plus y'), (-1, 'minus y')):
        q = rr[sd * (va[rr, 1] - ymid) > 0]
        if len(q): print(f'{tag} open rim near the eye, {nm} side: {len(q)} vertices, height {zf[q].min():.4f} to {zf[q].max():.4f} H, beside {np.abs(va[q, 1] - ymid).min() / H:.4f} to {np.abs(va[q, 1] - ymid).max() / H:.4f} H, front to back {(va[q, 0].max() - va[q, 0].min()) * 1000:.1f} mm, moved by the take {mv[q].min():.1f} to {mv[q].max():.1f} mm (median {np.median(mv[q]):.1f})')
allf = {}
for eye, E in js['eyes'].items():
    ang = 0.0 if eye.startswith('front') else (90.0 if eye.startswith('profile') else 45.0); th = np.radians(ang); dv = np.array([np.cos(th), np.sin(th), 0.0])
    for third in ('inner', 'middle', 'outer'):
        for kind, key in (('back', 'back_faces'), ('tooth', None)):
            fs = E[third][key] if key else E[third].get('step', {}).get('tooth_faces', [])
            if not fs: continue
            print(f'{tag} {eye}, {third} third, {kind}: {len(fs)} faces')
            for q in sorted(fs, key=lambda x: -x.get('samples', x.get('columns', 0))):
                t = q['verts']; n0 = np.cross(vu[t[1]] - vu[t[0]], vu[t[2]] - vu[t[0]]); n0 = n0 / max(np.linalg.norm(n0), 1e-20); tw0 = -float(n0 @ dv)
                n1 = np.cross(va[t[1]] - va[t[0]], va[t[2]] - va[t[0]]); n1 = n1 / max(np.linalg.norm(n1), 1e-20); tw1 = -float(n1 @ dv)
                was = 'back in U18 too' if tw0 < 0 else 'turned to the viewer in U18 (%.2f)' % tw0
                print(f"   tri {q['tri']:6d} verts {t[0]:6d} {t[1]:6d} {t[2]:6d} | beside {q['beside_H']:.4f} height {q['height_H']:.4f} depth {q['depth_H']:.4f} H | area {q['area_mm2']:6.2f} mm2 | {q.get('samples', q.get('columns'))} samples | toward viewer {tw1:+.2f} | moved {mv[t].min():.1f} to {mv[t].max():.1f} mm | {was} | on the open rim: {sum(1 for x in t if x in rimv)} of 3 vertices")
                allf.setdefault(q['tri'], set()).add(f'{eye}, {third}, {kind}')
print(f'{tag}: distinct faces named {len(allf)}; named in more than one reading: {sum(1 for k in allf.values() if len(k) > 1)}')
json.dump({str(k): sorted(x) for k, x in sorted(allf.items())}, open(sys.argv[2].replace('.json', '_faces.json'), 'w'), indent=1)
