#!/usr/bin/env python3
"""select42.py (King 1, round 42): does the package hold, for each fist and each of the five fires, a sheet that is
indexed to that fire and carries his own shadow; what the runtime's own path keeps of it; and whether the other
sheet set in the package (baked on an earlier model) could be used. By code only: nothing is drawn, no picture made.

  python3 select42.py <installed.glb> <hands.json> <bay1Dir> <archDir> <archModel.glb> <branchModel.glb> <repoRoot> <out.json>
"""
import sys, json, struct, hashlib, math, os
import numpy as np
from PIL import Image
import multiprocessing as mp
Image.MAX_IMAGE_PIXELS = None
glb_path, hands_path, bay1_dir, arch_dir, arch_model, branch_model, root, out_path = sys.argv[1:9]

def load_glb(path):
    data = open(path, 'rb').read(); n = struct.unpack('<I', data[12:16])[0]; J = json.loads(data[20:20 + n]); B = data[20 + n + 8:]
    def acc(i):
        a = J['accessors'][i]; bv = J['bufferViews'][a['bufferView']]; dt = {5121: np.uint8, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}[a['componentType']]
        c = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]; assert not bv.get('byteStride') or bv['byteStride'] == np.dtype(dt).itemsize * c
        return np.frombuffer(B, dt, a['count'] * c, bv.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(a['count'], c).copy()
    prims = [dict({k: acc(v) for k, v in p['attributes'].items()}, I=acc(p['indices']).reshape(-1, 3).astype(np.int64)) for p in J['meshes'][0]['primitives']]
    return data, J, prims
data, J, prims = load_glb(glb_path); MODEL_SHA = hashlib.sha256(data).hexdigest()
P0 = prims[0]['POSITION'].astype(np.float64); N0 = prims[0]['NORMAL'].astype(np.float64); UV1 = prims[0]['TEXCOORD_1']; I0 = prims[0]['I']
TRI = np.concatenate([p['POSITION'].astype(np.float64)[p['I']] for p in prims]); TA = TRI[:, 0]; E1 = TRI[:, 1] - TA; E2 = TRI[:, 2] - TA

H = json.load(open(hands_path)); assert MODEL_SHA == H['model']['sha256']
hands = {}
for name, s in H['sets'].items():
    idx = np.array([i for a, b in s['ranges'] for i in range(a, b + 1)], dtype=np.int64); inside = np.zeros(len(P0), bool); inside[idx] = True; t = I0[inside[I0].all(axis=1)]
    area = 0.5 * np.linalg.norm(np.cross(P0[t[:, 1]] - P0[t[:, 0]], P0[t[:, 2]] - P0[t[:, 0]]), axis=1); w = np.zeros(len(P0)); np.add.at(w, t.ravel(), np.repeat(area / 3, 3))
    hands[name] = dict(idx=idx, w=w[idx])

layout = json.load(open(root + '/world/layout.json')); A7 = [a for a in layout['areas'] if a['id'] == '7'][0]
LAMPS = [np.array(f['p'], float) for f in A7['fires']]; LAMP_NAMES = [f['name'].split(', ')[1].replace(' ', '_') for f in A7['fires']]      # the order the torches are built in: left 2..9, right 2..9
pillars = [(s['centre'][0], s['centre'][2], s['size'][0] / 2, s['centre'][1] - s['size'][1] / 2, s['centre'][1] + s['size'][1] / 2) for s in A7['solids'] if s['kind'] == 'pillar']
kings = [(np.array(s['centre']) - np.array(s['size']) / 2, np.array(s['centre']) + np.array(s['size']) / 2) for s in A7['solids'] if s['kind'] == 'statue' and 'left 1' not in s['name']]

def own_cut(job, chunk=48):
    hn, ti = job; i = hands[hn]['idx']; nn = N0[i] / np.linalg.norm(N0[i], axis=1)[:, None]; orig = P0[i] + 0.002 * nn; target = LAMPS[ti]
    d = target - orig; L = np.linalg.norm(d, axis=1); d = d / L[:, None]; own = np.zeros(len(orig), bool)
    for s in range(0, len(orig), chunk):
        o = orig[s:s + chunk][:, None, :]; dd = d[s:s + chunk][:, None, :]
        pv = np.cross(dd, E2[None]); det = (E1[None] * pv).sum(-1); ok = np.abs(det) > 1e-12; inv = np.where(ok, 1 / np.where(ok, det, 1), 0)
        tv = o - TA[None]; u = (tv * pv).sum(-1) * inv; qv = np.cross(tv, E1[None]); v = (dd * qv).sum(-1) * inv; t = (E2[None] * qv).sum(-1) * inv
        own[s:s + chunk] = (ok & (u >= 0) & (v >= 0) & (u + v <= 1) & (t > 1e-4) & (t < L[s:s + chunk][:, None] - 1e-3)).any(axis=1)
    return own
def other_cut(orig, target):
    d = target - orig; L = np.linalg.norm(d, axis=1); d = d / L[:, None]; cut = np.zeros(len(orig), bool)
    for cx, cz, r, y0, y1 in pillars:
        ox = orig[:, 0] - cx; oz = orig[:, 2] - cz; a = d[:, 0] ** 2 + d[:, 2] ** 2; b = 2 * (ox * d[:, 0] + oz * d[:, 2]); c = ox ** 2 + oz ** 2 - r * r
        disc = b * b - 4 * a * c; okk = (disc > 0) & (a > 1e-12); sq = np.sqrt(np.where(okk, disc, 0)); aa = 2 * np.where(a > 1e-12, a, 1)
        for t in ((-b - sq) / aa, (-b + sq) / aa):
            y = orig[:, 1] + t * d[:, 1]; cut |= okk & (t > 1e-3) & (t < L - 0.12) & (y >= y0) & (y <= y1)
    for lo, hi in kings:
        with np.errstate(divide='ignore', invalid='ignore'): ta = (lo - orig) / d; tb = (hi - orig) / d
        tn = np.nanmax(np.minimum(ta, tb), axis=1); tf = np.nanmin(np.maximum(ta, tb), axis=1); cut |= (tn <= tf) & (tf > 1e-3) & (tn < L)
    return cut

def bil(img, uv):
    h, w = img.shape[:2]; x = np.clip(uv[:, 0].astype(np.float64) * w - 0.5, 0, w - 1); y = np.clip(uv[:, 1].astype(np.float64) * h - 0.5, 0, h - 1)
    x0 = np.floor(x).astype(int); y0 = np.floor(y).astype(int); x1 = np.minimum(x0 + 1, w - 1); y1 = np.minimum(y0 + 1, h - 1); fx = (x - x0)[:, None]; fy = (y - y0)[:, None]
    return (img[y0, x0] * (1 - fx) + img[y0, x1] * fx) * (1 - fy) + (img[y1, x0] * (1 - fx) + img[y1, x1] * fx) * fy
LUMA = np.array([0.3, 0.5, 0.2])
def read_set(d):
    doc = json.load(open(d + '/sheets.json')); out = {}
    for s in doc['sheets']:
        raw = open(d + '/' + s['file'], 'rb').read(); im = np.asarray(Image.open(d + '/' + s['file']).convert('RGBA'), np.float64) / 255
        exact = im[..., :3] * im[..., 3:] ** 4 * s['range']                                   # each texel decoded, as the single-sheet path decodes after the sampler
        e = im.reshape(im.shape[0] // 2, 2, im.shape[1] // 2, 2, 4).mean(axis=(1, 3))          # the sum pass: a 512 target reads the 1024 sheet through a linear sampler = the mean of four encoded texels
        summed = e[..., :3] * e[..., 3:] ** 4 * s['range']                                    # then decodes (KING1_SUM_FRAGMENT)
        out[s['torchIndex']] = dict(s, bytes=len(raw), sha256=hashlib.sha256(raw).hexdigest(), px=im.shape[0], exact=exact, summed=summed, encoded=im)
    return doc, out
bay_doc, BAY = read_set(bay1_dir); arch_doc, ARCH = read_set(arch_dir)

jobs = [(hn, ti) for hn in hands for ti in BAY]
with mp.get_context('fork').Pool(4) as pool: OWN = dict(zip(jobs, pool.map(own_cut, jobs, chunksize=1)))

def wmean(x, w): return float((x * w).sum() / w.sum()) if w.sum() > 0 else 0.0
def wcorr(a, b, w):
    if w.sum() <= 0: return 0.0
    ma = wmean(a, w); mb = wmean(b, w); va = wmean((a - ma) ** 2, w); vb = wmean((b - mb) ** 2, w); return float(wmean((a - ma) * (b - mb), w) / math.sqrt(va * vb)) if va > 0 and vb > 0 else 0.0
r5 = lambda v: round(float(v), 5)
out = dict(what=__doc__.split('\n\n')[0], model=dict(sha256=MODEL_SHA, bytes=len(data)), package=dict(), fists={})
# ---- 1. the package's own index ----
manifest = json.load(open(bay1_dir + '/manifest.json')); mfiles = {f['path'].split('/')[-1]: f for f in manifest['files']}
rows = []
for ti, s in sorted(BAY.items()):
    meta = json.load(open(bay1_dir + '/' + s['file'].replace('.png', '.json')))
    rows.append(dict(file=s['file'], bytes=s['bytes'], sha256=s['sha256'], px=s['px'], fireId=s['fireId'], torchIndex=ti, range=s['range'], layoutLampAtThatIndex=LAMP_NAMES[ti], layoutLampPlace=LAMPS[ti].tolist(),
                     ownNotes=dict(fireIndex=meta.get('fireIndex'), fireId=meta.get('fireId'), firePosition=meta.get('firePosition'), target=meta.get('target'), range=meta.get('range'), cyclesSamples=meta.get('cyclesSamples'), diffuseBounces=meta.get('diffuseBounces'), statesAModelDigest='modelSha256' in meta),
                     indexAgrees=bool(meta.get('fireIndex') == ti and meta.get('fireId') == s['fireId'] == LAMP_NAMES[ti] and np.allclose(meta.get('firePosition'), LAMPS[ti]) and abs(meta.get('range') - s['range']) < 1e-9),
                     inManifestWithSameSha=bool(mfiles.get(s['file'], {}).get('sha256') == s['sha256'])))
out['package']['bay1'] = dict(dir='public/assets/gallery/bay1', sheetsJsonModelSha256=bay_doc.get('modelSha256'), statedModelIsInstalledModel=bool(bay_doc.get('modelSha256') == MODEL_SHA), sheets=rows,
                              lampsOfTheSixteenWithNoSheet=[LAMP_NAMES[i] for i in range(len(LAMPS)) if i not in BAY])
out['package']['architectureKing1'] = dict(dir='public/assets/gallery/architecture/king1', model=arch_doc.get('model'), sheetsJsonModelSha256=arch_doc.get('modelSha256'), statedModelIsInstalledModel=bool(arch_doc.get('modelSha256') == MODEL_SHA),
                                           loaderAsksForCommit='e3f9fe8', passesLoaderCommitTest=bool('e3f9fe8' in str(arch_doc.get('model'))), sheets=[dict(file=s['file'], bytes=s['bytes'], sha256=s['sha256'], px=s['px'], torchIndex=ti, range=s['range']) for ti, s in sorted(ARCH.items())])
# ---- 2. each fist, each fire ----
for hn, h in hands.items():
    idx = h['idx']; w = h['w']; P = P0[idx]; N = N0[idx] / np.linalg.norm(N0[idx], axis=1)[:, None]; O = P + 0.002 * N; uv = UV1[idx]; hd = dict(points=int(len(idx)), fires={})
    geo = {}
    for ti in BAY:
        Lv = LAMPS[ti] - P; d = np.linalg.norm(Lv, axis=1); nl = (N * Lv).sum(1) / d; faces = nl > 0; cut = OWN[(hn, ti)] | other_cut(O, LAMPS[ti]); geo[ti] = (faces, faces & ~cut, np.clip(nl, 0, 1) / d ** 2 * (faces & ~cut))
    for ti, s in sorted(BAY.items()):
        faces, clear, direct = geo[ti]; ex = bil(s['exact'], uv) @ LUMA; su = bil(s['summed'], uv) @ LUMA; enc = bil(s['encoded'], uv); filt = (enc[:, :3] * enc[:, 3:] ** 4 * s['range']) @ LUMA   # filt: one sheet through a linear sampler, then decoded (the single-sheet path)
        ar = bil(ARCH[ti]['exact'], uv) @ LUMA
        hd['fires'][s['fireId']] = dict(
            torchIndex=ti,
            sheetAtTheSkin=dict(mean=r5(wmean(ex, w)), max=r5(ex.max()), shareOfSkinWithLight=round(wmean((ex > 0).astype(float), w), 3)),
            selfShadow=dict(shareFacing=round(wmean(faces.astype(float), w), 3), shareFacingClear=round(wmean(clear.astype(float), w), 3), meanOnFacingClear=r5(wmean(ex, w * clear)), meanOnFacingCut=r5(wmean(ex, w * (faces & ~clear))), meanOnTurnedAway=r5(wmean(ex, w * ~faces)),
                            cutOverClear=round(wmean(ex, w * (faces & ~clear)) / max(wmean(ex, w * clear), 1e-12), 3)),
            whichLampItFollows={BAY[tk]['fireId']: round(wcorr(ex, geo[tk][2], w), 3) for tk in sorted(BAY)},
            runtime=dict(sumPass512=dict(mean=r5(wmean(su, w)), max=r5(su.max()), meanOverSheet=round(wmean(su, w) / max(wmean(ex, w), 1e-12), 4), maxOverSheet=round(float(su.max() / max(ex.max(), 1e-12)), 4), meanAbsDifferenceOverMean=round(wmean(np.abs(su - ex), w) / max(wmean(ex, w), 1e-12), 4)),
                         singleSheetSampler1024=dict(mean=r5(wmean(filt, w)), meanOverSheet=round(wmean(filt, w) / max(wmean(ex, w), 1e-12), 4))),
            architectureSetSameFire=dict(mean=r5(wmean(ar, w)), max=r5(ar.max()), shareOfSkinWithLight=round(wmean((ar > 0).astype(float), w), 3), followsOwnSheet=round(wcorr(ar, ex, w), 3), followsThisLamp=round(wcorr(ar, geo[ti][2], w), 3), meanOverOwnSheet=round(wmean(ar, w) / max(wmean(ex, w), 1e-12), 3)))
    out['fists'][hn] = hd
# ---- 3. could another model's sheets serve these fists: do the fists' points exist there, same UV and same place ----
def carry(path):
    d2, J2, pr2 = load_glb(path); u2 = pr2[0]['TEXCOORD_1']; p2 = pr2[0]['POSITION']; look = {}
    for i, u in enumerate(u2): look.setdefault(u.tobytes(), []).append(i)
    res = dict(sha256=hashlib.sha256(d2).hexdigest(), bytes=len(d2), points=int(len(p2)), triangles=int(sum(len(p['I']) for p in pr2)))
    for hn, h in hands.items():
        same_uv = 0; same_both = 0
        for i in h['idx']:
            c = look.get(UV1[i].tobytes())
            if c: same_uv += 1; same_both += bool(np.abs(p2[c] - prims[0]['POSITION'][i]).max(axis=1).min() < 1e-5)
        res[hn] = dict(points=int(len(h['idx'])), sameSecondUv=same_uv, sameSecondUvAndPlace=same_both)
    return res
out['otherModels'] = dict(architectureSetsModel=carry(arch_model), branchTreeModel=carry(branch_model))
# ---- 4. cost of the selected set ----
px = BAY[0]['px']; out['cost'] = dict(sheetFilesBytes=sum(s['bytes'] for s in BAY.values()), sheetsOnGpuBytes=len(BAY) * px * px * 4, singleSheetAlsoLoadedGpuBytes=px * px * 4, sumTargetGpuBytes=512 * 512 * 8, sumPassPerFrame='up to %d additive quads over 512 x 512 = %d pixels each, when a lit flag or flicker changed' % (len(BAY), 512 * 512),
                               perSheetNotesBytes=sum(os.path.getsize(bay1_dir + '/' + s['file'].replace('.png', '.json')) for s in BAY.values()), sheetsJsonBytes=os.path.getsize(bay1_dir + '/sheets.json'))
json.dump(out, open(out_path, 'w'), indent=1); print('written', out_path)
