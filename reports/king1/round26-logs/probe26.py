"""probe26.py picks | compare <still json>: round 26, the independent trial's two ends on disk.
picks: from the glb on disk, vertex numbers of the gold part at eye and skin points (written to out/work/king1/r24/picks26.json).
compare: what the page held (probe26.mjs) against the files on disk: positions byte for byte per part, each sheet pixel for pixel, the values at the picks."""
import sys, json, hashlib, numpy as np
from PIL import Image
sys.path.insert(0, '/home/user/workspace/dte/out/work/king1'); sys.path.insert(0, '/home/user/workspace/dte/pipeline/kings/king1')
import glbio
from k1lib import weld, components
R = '/home/user/workspace/dte/'; B = R + 'public/assets/gallery/bay1/'; CZ = -75.4
j, prims = glbio.load(B + 'king_left1.glb'); d = prims[0]; P, I = d['POSITION'].astype(np.float64), d['I']
if sys.argv[1] == 'picks':
    _, wid = weld(P); lab = components(wid[I], int(wid.max()) + 1)[wid]; a = np.abs(P[:, 2] - CZ); sz = P[:, 2] - CZ
    nose = int(np.argmax(np.where((a < 0.01) & (P[:, 1] > -0.06) & (P[:, 1] < -0.02), P[:, 0], -99))); skin = lab == lab[nose]
    picks, notes = {}, {}
    eyes = []
    for l in np.unique(lab):
        m = lab == l
        if m.sum() > 20 and P[m, 1].min() > 0.03 and P[m, 1].max() < 0.10 and a[m].max() < 0.14 and P[m, 0].min() > -3.70 and not skin[m].any(): eyes.append((int(l), int(m.sum()), P[m].min(0).round(3).tolist(), P[m].max(0).round(3).tolist()))
    notes['pieces in the eye box that are not skin'] = eyes
    for l, n, lo, hi in eyes:
        m = np.nonzero(lab == l)[0]
        for side, mm in (('z-', m[sz[m] < 0]), ('z+', m[sz[m] > 0])):
            if len(mm) < 5: continue
            c = P[mm].mean(0); f = mm[np.argmax(P[mm, 0])]; picks['eye ball %s front (piece %d)' % (side, l)] = int(f)
            r = np.hypot(P[mm, 1] - P[f, 1], P[mm, 2] - P[f, 2]); vis = mm[(P[mm, 0] > c[0])]
            if len(vis): picks['eye ball %s off axis (piece %d)' % (side, l)] = int(vis[np.argmax(np.hypot(P[vis, 1] - P[f, 1], P[vis, 2] - P[f, 2]))])
    def near(name, y, z, xmin=-3.75):
        m = np.nonzero(skin & (P[:, 0] > xmin))[0]; k = m[np.argmin((P[m, 1] - y) ** 2 + (sz[m] - z) ** 2 - 0.0 * P[m, 0])]; picks[name] = int(k)
    near('skin cheek', -0.03, 0.08); near('skin forehead', 0.125, 0.0); near('skin between brows', 0.085, 0.0); near('skin nose ridge', 0.02, 0.0); near('skin lower lip', -0.125, 0.0)
    near('skin chin', -0.185, 0.0); near('skin temple', 0.08, 0.145); near('skin lid over eye', 0.078, 0.085); near('skin neck', -0.33, 0.0, -3.9)
    json.dump({'picks': picks, 'positions': {k: P[v].round(4).tolist() for k, v in picks.items()}, 'notes': notes}, open(R + 'out/work/king1/r24/picks26.json', 'w'), indent=1)
    print(json.dumps(picks)); print(notes)
else:
    MAPS = sys.argv[3] if len(sys.argv) > 3 else B + 'maps/'      # the sheets as committed (while another session has trial sheets swapped in, a copy taken from git is named here)
    rec = json.load(open(sys.argv[2])); D = rec['dump']; out = {'codeHash': rec['codeHash'], 'still': rec['still'], 'kings in scene': len(D['kings']), 'scenes seen': D['scenes'], 'renderers seen': D['renderers']}
    k = D['kings'][0]; out['king shown to root'] = k['shownToRoot']; out['parent chain'] = k['parentChain']
    rows = []
    for i, m in enumerate(k['meshes']):
        raw = prims[i]['POSITION'].astype('<f4').tobytes(); rows.append({'part': i, 'loaded vertices': m['attributes'].get('position'), 'loaded index count': m['indexCount'], 'file vertices': len(prims[i]['POSITION']), 'file index count': int(prims[i]['I'].size),
                     'positions byte for byte as the file': hashlib.sha256(raw).hexdigest() == m['positionSha256'], 'shown': m['shownToRoot'], 'matrixWorld identity': m['matrixWorldIsIdentity'], 'material': m['materialUuid'][:8], 'partId': m['userData'].get('partId'), 'standin': m['userData'].get('standin')})
    out['meshes'] = rows; out['parts in file'] = len(prims); out['glb sha256'] = hashlib.sha256(open(B + 'king_left1.glb', 'rb').read()).hexdigest()
    out['other meshes inside his volume (finite bounds)'] = [o for o in D['othersInVolume'] if all(v is not None for v in o['box']['min'] + o['box']['max'])]
    out['meshes with empty bounds the volume test also lists (not in his volume)'] = [o['name'] for o in D['othersInVolume'] if any(v is None for v in o['box']['min'] + o['box']['max'])]
    mats = []
    for mt in D['materials']:
        r = {x: mt[x] for x in ('name', 'type', 'color', 'roughness', 'metalness', 'aoMapIntensity', 'envMapIntensity', 'normalScale', 'hasEnvMap', 'hasLightMap', 'defines', 'userDataKeys', 'kingSatin', 'kingTune', 'programCacheKey', 'sameTextureFor')}
        r['maps'] = {n: (None if v is None else '%s %sx%s %s %s' % (v['src'], v['width'], v['height'], v['colorSpace'] or 'no colour space', 'flipY' if v['flipY'] else 'not flipped')) for n, v in mt['maps'].items()}
        r['sheets'] = {}
        for n, f in (('map', 'albedo'), ('normalMap', 'normal'), ('roughnessMap', 'orm')):
            if n not in mt['sheets']: continue
            im = np.asarray(Image.open(MAPS + 'king_left1_%s.png' % f).convert('RGBA')); s = mt['sheets'][n]
            r['sheets'][f] = {'loaded pixels equal the file on disk': hashlib.sha256(im.tobytes()).hexdigest() == s['rgbaSha256'], 'file sha256': hashlib.sha256(open(MAPS + 'king_left1_%s.png' % f, 'rb').read()).hexdigest(),
                              'at': {nm: {'loaded': v['rgb'], 'file': im[v['row'], v['col'], :3].tolist()} for nm, v in s['at'].items()}}
        mats.append(r)
    out['materials on his meshes'] = mats; out['programs with the king key'] = D['programs']; out['renderer'] = D['rendererInfo']
    pk = k.get('picks', {}); out['picks position as loaded equals the file'] = {nm: bool(np.allclose(v['position'], P[v['vertex']], atol=1e-6)) for nm, v in pk.items()}
    json.dump(out, open(R + 'out/work/king1/r24/probe26.json', 'w'), indent=1); print(json.dumps(out, indent=1))
