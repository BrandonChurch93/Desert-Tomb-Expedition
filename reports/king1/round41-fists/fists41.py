#!/usr/bin/env python3
"""fists41.py (King 1, round 41): what each of King 1's five fires gives his two fists when the matching baked
sheets are not there (the one-sheet fallback), worked out by code. Nothing is drawn, no picture is made.

It reads, all from main's installed files:
  the model (primitive 0 positions, normals, both UV sets; every primitive as an occluder),
  the two hand sets of round 37 (reports/king1/round37-hands/hands_king_left1.json),
  the king's albedo and ORM maps (sampled at the fists' own UV),
  the five baked sheets and their ranges (the matching set: what is lost in the fallback),
  the lamp places and pillars from world/layout.json, the live lights' numbers from the code and config/look.json.

For each fire alone and each fist it reports
  geometry: distance, share of the skin that faces the lamp;
  visibility: share of that skin with a clear line to the lamp (own body, the layout's pillars, other kings' boxes);
  the live sconce light as the shader draws it on this king: specular only, x torchLiveSpecularScale, never shadowed,
    at the three cameras the code holds (gallery.look, gallery.test, gallery.king1.close);
  the baked firelight terms from the matching sheet, for scale.
What it cannot work out is listed in the JSON under `cannot`.

  python3 fists41.py <model.glb> <hands.json> <mapsDir> <sheetsDir> <repoRoot> <out.json>
"""
import sys, json, struct, hashlib, math, re
import numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS = None

glb_path, hands_path, maps_dir, sheets_dir, root, out_path = sys.argv[1:7]

# ---------- model ----------
data = open(glb_path, 'rb').read()
n = struct.unpack('<I', data[12:16])[0]; J = json.loads(data[20:20 + n]); BLOB = data[20 + n + 8:]
def acc(i):
    a = J['accessors'][i]; bv = J['bufferViews'][a['bufferView']]
    dt = {5121: np.uint8, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}[a['componentType']]
    comps = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]
    start = bv.get('byteOffset', 0) + a.get('byteOffset', 0); stride = bv.get('byteStride') or np.dtype(dt).itemsize * comps
    if stride == np.dtype(dt).itemsize * comps:
        return np.frombuffer(BLOB, dt, a['count'] * comps, start).reshape(a['count'], comps).copy()
    return np.stack([np.frombuffer(BLOB, dt, comps, start + k * stride) for k in range(a['count'])])
node = J['nodes'][J['scenes'][0]['nodes'][0]]
assert not any(k in node for k in ('translation', 'rotation', 'scale', 'matrix')), 'the node carries a transform'
prims = J['meshes'][0]['primitives']
P0 = acc(prims[0]['attributes']['POSITION']).astype(np.float64); N0 = acc(prims[0]['attributes']['NORMAL']).astype(np.float64)
UV0 = acc(prims[0]['attributes']['TEXCOORD_0']).astype(np.float64); UV1 = acc(prims[0]['attributes']['TEXCOORD_1']).astype(np.float64)
I0 = acc(prims[0]['indices']).reshape(-1, 3).astype(np.int64)
tris = []
for p in prims:
    pos = acc(p['attributes']['POSITION']).astype(np.float64); idx = acc(p['indices']).reshape(-1, 3).astype(np.int64); tris.append(pos[idx])
TRI = np.concatenate(tris)                       # every triangle of the king, world metres
TA = TRI[:, 0]; E1 = TRI[:, 1] - TA; E2 = TRI[:, 2] - TA

# ---------- hands (round 37) ----------
H = json.load(open(hands_path)); assert hashlib.sha256(data).hexdigest() == H['model']['sha256'], 'not the model the hand sets were made on'
def expand(r): return np.array([i for a, b in r for i in range(a, b + 1)], dtype=np.int64)
hands = {}
for name, s in H['sets'].items():
    idx = expand(s['ranges']); assert hashlib.sha256(b''.join(struct.pack('<I', int(i)) for i in idx)).hexdigest() == s['indicesSha256']
    inside = np.zeros(len(P0), bool); inside[idx] = True; t = I0[inside[I0].all(axis=1)]; assert len(t) == s['trianglesWhollyInside']
    area = 0.5 * np.linalg.norm(np.cross(P0[t[:, 1]] - P0[t[:, 0]], P0[t[:, 2]] - P0[t[:, 0]]), axis=1)
    w = np.zeros(len(P0)); np.add.at(w, t.ravel(), np.repeat(area / 3, 3))
    hands[name] = dict(idx=idx, w=w[idx], area=float(area.sum()))

# ---------- scene numbers ----------
layout = json.load(open(root + '/world/layout.json')); A7 = [a for a in layout['areas'] if a['id'] == '7'][0]
FIRES = [('left_2', 0, 'left 2'), ('left_3', 1, 'left 3'), ('left_4', 2, 'left 4'), ('right_2', 8, 'right 2'), ('right_3', 9, 'right 3')]
fire_p = {f['name'].split(', ')[1]: np.array(f['p'], float) for f in A7['fires']}
pillars = [(s['centre'][0], s['centre'][2], s['size'][0] / 2, s['centre'][1] - s['size'][1] / 2, s['centre'][1] + s['size'][1] / 2, s['name']) for s in A7['solids'] if s['kind'] == 'pillar']
kings = [(np.array(s['centre']) - np.array(s['size']) / 2, np.array(s['centre']) + np.array(s['size']) / 2, s['name']) for s in A7['solids'] if s['kind'] == 'statue' and 'left 1' not in s['name']]
look = json.load(open(root + '/config/look.json'))['galleryLighting']
polish = open(root + '/src/world/gallery/polish.ts').read(); shift = [float(x) for x in re.search(r'king2TorchLightShiftM:\s*\[([^\]]+)\]', polish).group(1).split(',')]
torches = open(root + '/src/world/gallery/torches.ts').read()
assert 'const TORCH_LIGHT_DISTANCE = 14.5;' in torches and 'light.decay = 2.1;' in torches and 'TORCH_LIGHT_COLOR = 0xff8c34' in torches
engine = open(root + '/src/core/engine.ts').read()
assert "this.setCamera([-1.90, -0.05, -74.30], [-4.15, -0.08, -75.60], 48.0);" in engine and "p: [0.0, -2.014, -71.277]" in engine and "p: [-0.023, -1.479, -70.308]" in engine
CAMS = {'gallery.look': np.array([0.0, -2.014, -71.277]), 'gallery.test': np.array([-0.023, -1.479, -70.308]), 'gallery.king1.close': np.array([-1.90, -0.05, -74.30])}
surface = open(root + '/src/world/gallery/kings/surface.ts').read()
assert 'finish: { roughnessFloor: 0.32, mirrorFill: 0.68, kneeStart: 0.33, kneeCeiling: 2.6, cavityFloor: 0.6,' in surface and 'exposure: 0.94,' in surface and 'contrast: 1.75,' in surface
SAT = dict(metalness=0.86, warmTint=np.array([0.92, 1.28, 2.2]), ridgeGain=1.08, cavityFloor=0.6, cavityRoughness=0.3, roughnessFloor=0.32, mirrorFill=0.68, mirrorFillGain=0.32, exposure=0.94, contrast=1.75, kneeStart=0.33, kneeCeiling=2.6)
GAIN = look['gain'] * 1.28                        # uGalleryGain = gain x GALLERY_TORCH_LIFT (lighting.ts)
assert 'export const GALLERY_TORCH_LIFT = 1.28;' in open(root + '/src/world/gallery/lighting.ts').read()
srgb = lambda c: np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
LIGHT_RGB = srgb(np.array([0xff, 0x8c, 0x34]) / 255.0) * look['torchLiveStrength']      # flicker taken as 1
def live_light(fire):                             # where the live PointLight of a sconce stands, its decay
    p = fire_p[fire[2]].copy()
    if fire[0] == 'left_2': return p + np.array(shift), 2.1                              # torches.ts: off King 2's chest
    return p, look['torchLiveDecay']
def atten(d, decay): return 1.0 / np.maximum(d ** decay, 0.01) * np.clip(1 - (d / look['torchLiveDistanceM']) ** 4, 0, 1) ** 2

# ---------- maps at the fists ----------
def sample(img, uv):                              # bilinear, flipY false: v runs down the rows
    h, w = img.shape[:2]; x = np.clip(uv[:, 0] * w - 0.5, 0, w - 1); y = np.clip(uv[:, 1] * h - 0.5, 0, h - 1)
    x0 = np.floor(x).astype(int); y0 = np.floor(y).astype(int); x1 = np.minimum(x0 + 1, w - 1); y1 = np.minimum(y0 + 1, h - 1); fx = (x - x0)[:, None]; fy = (y - y0)[:, None]
    return (img[y0, x0] * (1 - fx) + img[y0, x1] * fx) * (1 - fy) + (img[y1, x0] * (1 - fx) + img[y1, x1] * fx) * fy
ALB = np.asarray(Image.open(maps_dir + '/king_left1_albedo.png').convert('RGB'), np.float32) / 255
ORM = np.asarray(Image.open(maps_dir + '/king_left1_orm.png').convert('RGB'), np.float32) / 255
sheets_doc = json.load(open(maps_dir + '/sheets.json')); notes = json.load(open(maps_dir + '/fires_left2_king1.json'))
TINT = np.array(look['flameColorLinear']) / np.array(sheets_doc['lightColor'])
SHEET = {}
for s in sheets_doc['sheets']:
    im = np.asarray(Image.open(sheets_dir + '/' + s['file']).convert('RGBA'), np.float64) / 255; SHEET[s['torchIndex']] = (im[..., :3] * (im[..., 3:] ** 4) * s['range'])   # linear, as the sum shader decodes it
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def dfg(rough, nv):                               # the analytic fit three used before its table; an approximation of dfgLUT
    c0 = np.array([-1, -0.0275, -0.572, 0.022]); c1 = np.array([1, 0.0425, 1.04, -0.04]); r = rough[:, None] * c0 + c1
    a004 = np.minimum(r[:, 0] ** 2, 2 ** (-9.28 * nv)) * r[:, 0] + r[:, 1]; return -1.04 * a004 + r[:, 2], 1.04 * a004 + r[:, 3]
def king_curve(x):                                # surface.ts, on the largest channel; saturation step left out
    m = np.maximum(x * SAT['exposure'], 1e-4); m = m * (m / SAT['kneeStart']) ** (SAT['contrast'] - 1)
    span = SAT['kneeCeiling'] - SAT['kneeStart']; over = np.maximum(m - SAT['kneeStart'], 0); return m - over + span * (1 - np.exp(-over / span))

# ---------- rays ----------
def own_cut(job, chunk=48):
    """for each origin: is the straight line to `target` cut by the king's own skin (every triangle of every primitive)"""
    orig, target = job; d = target - orig; L = np.linalg.norm(d, axis=1); d = d / L[:, None]; own = np.zeros(len(orig), bool)
    for s in range(0, len(orig), chunk):
        o = orig[s:s + chunk][:, None, :]; dd = d[s:s + chunk][:, None, :]
        pv = np.cross(dd, E2[None]); det = (E1[None] * pv).sum(-1); ok = np.abs(det) > 1e-12; inv = np.where(ok, 1 / np.where(ok, det, 1), 0)
        tv = o - TA[None]; u = (tv * pv).sum(-1) * inv; qv = np.cross(tv, E1[None]); v = (dd * qv).sum(-1) * inv; t = (E2[None] * qv).sum(-1) * inv
        own[s:s + chunk] = (ok & (u >= 0) & (v >= 0) & (u + v <= 1) & (t > 1e-4) & (t < L[s:s + chunk][:, None] - 1e-3)).any(axis=1)
    return own
OWN = {}                                          # filled below, four at a time: (hand, target) -> cut by own body
def blocked(hname, orig, target):
    """for each origin: is the straight line to `target` cut by the king's own skin, a layout pillar, another king's box"""
    d = target - orig; L = np.linalg.norm(d, axis=1); d = d / L[:, None]; own = OWN[(hname, tuple(float(v) for v in target))]
    pil = np.zeros(len(orig), bool)
    for cx, cz, r, y0, y1, _ in pillars:
        ox = orig[:, 0] - cx; oz = orig[:, 2] - cz; a = d[:, 0] ** 2 + d[:, 2] ** 2; b = 2 * (ox * d[:, 0] + oz * d[:, 2]); c = ox ** 2 + oz ** 2 - r * r
        disc = b * b - 4 * a * c; okk = (disc > 0) & (a > 1e-12); sq = np.sqrt(np.where(okk, disc, 0)); t0 = (-b - sq) / (2 * np.where(a > 1e-12, a, 1)); t1 = (-b + sq) / (2 * np.where(a > 1e-12, a, 1))
        for t in (t0, t1):
            y = orig[:, 1] + t * d[:, 1]; pil |= okk & (t > 1e-3) & (t < L - 0.12) & (y >= y0) & (y <= y1)   # 0.12: the lamp hangs just off its own pillar
    oth = np.zeros(len(orig), bool)
    for lo, hi, _ in kings:
        with np.errstate(divide='ignore', invalid='ignore'):
            ta = (lo - orig) / d; tb = (hi - orig) / d
        tn = np.nanmax(np.minimum(ta, tb), axis=1); tf = np.nanmin(np.maximum(ta, tb), axis=1); oth |= (tn <= tf) & (tf > 1e-3) & (tn < L)
    return own, pil, oth

# ---------- the work ----------
def wmean(x, w): return float((x * w).sum() / w.sum()) if w.sum() > 0 else 0.0
def wpct(x, w, q):
    if w.sum() <= 0: return 0.0
    o = np.argsort(x); c = np.cumsum(w[o]) / w.sum(); return float(x[o][min(np.searchsorted(c, q), len(x) - 1)])
out = dict(what=__doc__.split('\n\n')[0], model=dict(sha256=hashlib.sha256(data).hexdigest(), bytes=len(data), trianglesAsOccluders=int(len(TRI))),
           numbers=dict(torchLiveStrength=look['torchLiveStrength'], torchLiveSpecularScale=look['torchLiveSpecularScale'], torchLiveDistanceM=look['torchLiveDistanceM'], torchLiveDecay=look['torchLiveDecay'], stoneLiveSpecularScale=look['stoneLiveSpecularScale'],
                        left2LightShiftM=shift, left2LightDecay=2.1, lightColourLinearTimesStrength=[round(float(v), 4) for v in LIGHT_RGB], gain=GAIN, glow=look['glow'], goldGlowScale=look['goldGlowScale'], envKnee=look['envKnee'],
                        bakeTint=[round(float(v), 4) for v in TINT], king=dict((k, (v.tolist() if hasattr(v, 'tolist') else v)) for k, v in SAT.items())),
           cameras={k: v.tolist() for k, v in CAMS.items()}, hands={})
import multiprocessing as mp
TARGETS = list(CAMS.values()) + [fire_p[f[2]] for f in FIRES] + [live_light(FIRES[0])[0]]
jobs = [(hn, tuple(float(v) for v in t)) for hn in hands for t in TARGETS]
def _own(j):
    hn, t = j; i = hands[hn]['idx']; nn = N0[i] / np.linalg.norm(N0[i], axis=1)[:, None]; return own_cut((P0[i] + 0.002 * nn, np.array(t)))
with mp.get_context('fork').Pool(4) as pool:
    for j, r in zip(jobs, pool.map(_own, jobs, chunksize=1)): OWN[j] = r
for hname, h in hands.items():
    idx = h['idx']; w = h['w']; P = P0[idx]; N = N0[idx] / np.linalg.norm(N0[idx], axis=1)[:, None]; O = P + 0.002 * N
    alb = srgb(sample(ALB, UV0[idx]).astype(np.float64)); orm = sample(ORM, UV0[idx]).astype(np.float64)
    cav = 1 - smooth(0.05, 0.6, orm[:, 0]); metal_map = orm[:, 2]; metal = metal_map * SAT['metalness']
    gold = alb * SAT['warmTint'] * (SAT['ridgeGain'] + (SAT['cavityFloor'] - SAT['ridgeGain']) * cav)[:, None]
    rough = np.maximum(np.clip(orm[:, 1] + SAT['cavityRoughness'] * cav, 0, 1), SAT['roughnessFloor']); alpha = rough ** 2
    spec = 0.04 + (gold - 0.04) * metal[:, None]; diff = gold * (1 - metal)[:, None]
    hd = dict(vertices=int(len(idx)), areaM2=round(h['area'], 5), centre=[round(float(v), 3) for v in (P * w[:, None]).sum(0) / w.sum()],
              skin=dict(metalnessMapMean=round(wmean(metal_map, w), 3), shareMetalBelowHalf=round(wmean((metal_map < 0.5).astype(float), w), 4), roughnessMean=round(wmean(rough, w), 3), cavityMean=round(wmean(cav, w), 3),
                        specularColourMean=[round(wmean(spec[:, c], w), 3) for c in range(3)], aoMean=round(wmean(orm[:, 0], w), 3)), cameras={}, fires={})
    cam = {}
    for cname, cp in CAMS.items():
        V = cp - P; Vd = np.linalg.norm(V, axis=1); V = V / Vd[:, None]; nv = (N * V).sum(1); own, pil, oth = blocked(hname, O, cp)
        seen = (nv > 0) & ~own & ~pil & ~oth; cam[cname] = (V, np.clip(nv, 0, 1), seen)
        hd['cameras'][cname] = dict(distanceM=round(wmean(Vd, w), 2), shareOfSkinSeen=round(wmean(seen.astype(float), w), 3))
    for fid, tindex, lname in FIRES:
        lp = fire_p[lname]; Lv = lp - P; d = np.linalg.norm(Lv, axis=1); Ld = Lv / d[:, None]; nl = (N * Ld).sum(1); faces = nl > 0
        own, pil, oth = blocked(hname, O, lp); clear = faces & ~own & ~pil & ~oth
        llp, decay = live_light((fid, tindex, lname)); Lv2 = llp - P; d2 = np.linalg.norm(Lv2, axis=1); L2 = Lv2 / d2[:, None]; nl2 = np.clip((N * L2).sum(1), 0, 1)
        own2, pil2, oth2 = blocked(hname, O, llp); clear2 = (nl2 > 0) & ~own2 & ~pil2 & ~oth2
        gl = sample(SHEET[tindex], UV1[idx]) * TINT                                              # this fire's baked light at the skin (matching sheets)
        fd = dict(lamp=lp.tolist(), liveLightAt=[round(float(v), 3) for v in llp], liveLightDecay=decay,
                  geometry=dict(distanceM=dict(min=round(float(d.min()), 2), mean=round(wmean(d, w), 2), max=round(float(d.max()), 2)), shareFacingLamp=round(wmean(faces.astype(float), w), 3), meanCosine=round(wmean(np.clip(nl, 0, 1), w), 3)),
                  visibility=dict(shareFacingWithClearLine=round(wmean(clear.astype(float), w), 3), shareOfFacingCutByOwnBody=round(wmean((faces & own).astype(float), w) / max(wmean(faces.astype(float), w), 1e-9), 3),
                                  shareOfFacingCutByPillar=round(wmean((faces & pil).astype(float), w) / max(wmean(faces.astype(float), w), 1e-9), 3), shareOfFacingCutByOtherKingBox=round(wmean((faces & oth).astype(float), w) / max(wmean(faces.astype(float), w), 1e-9), 3)),
                  liveLight=dict(irradianceAtSkinMaxChannel=dict(mean=round(wmean(LIGHT_RGB[0] * atten(d2, decay) * nl2, w), 5), max=round(float((LIGHT_RGB[0] * atten(d2, decay) * nl2).max()), 5)), shareLitThoughLineIsCut=round(wmean(((nl2 > 0) & ~clear2).astype(float), w), 3)),
                  bakedMatchingSheet=dict(lightAtSkinLuma=dict(mean=round(wmean(gl @ np.array([0.3, 0.5, 0.2]), w), 5), p90=round(wpct(gl @ np.array([0.3, 0.5, 0.2]), w, 0.9), 5), max=round(float((gl @ np.array([0.3, 0.5, 0.2])).max()), 5))), cameras={})
        for cname, (V, nv, seen) in cam.items():
            ws = w * seen
            Hh = L2 + V; Hh = Hh / np.linalg.norm(Hh, axis=1)[:, None]; nh = np.clip((N * Hh).sum(1), 0, 1); vh = np.clip((V * Hh).sum(1), 0, 1)
            F = spec + (1 - spec) * ((1 - vh) ** 5)[:, None]; a2 = alpha ** 2
            Vis = 0.5 / np.maximum(nl2 * np.sqrt(a2 + (1 - a2) * nv ** 2) + nv * np.sqrt(a2 + (1 - a2) * nl2 ** 2), 1e-6); D = a2 / (math.pi * (nh ** 2 * (a2 - 1) + 1) ** 2)
            live = (LIGHT_RGB[None] * (atten(d2, decay) * nl2 * Vis * D)[:, None] * F * look['torchLiveSpecularScale']).max(axis=1)      # as drawn under the room capture: no shadow
            live_shadowed = live * clear2                                                                                              # what a true line of sight would leave
            own_scale = look['stoneLiveSpecularScale'] + (look['torchLiveSpecularScale'] - look['stoneLiveSpecularScale']) * metal     # lighting.ts: mix(stone, torch, metalness) under the king's own capture
            live_own = live * own_scale / look['torchLiveSpecularScale']
            fa, fb = dfg(rough, nv); env_brdf = spec * fa[:, None] + fb[:, None]
            so = np.clip((nv + orm[:, 0]) ** (2 ** (-16 * rough - 1)) - 1 + orm[:, 0], 0, 1)                                              # three's specular occlusion from the AO map
            fill = (SAT['mirrorFill'] * gl * GAIN * SAT['mirrorFillGain'] * env_brdf * so[:, None]).max(axis=1)                          # the baked light's share of the mirror (surface.ts)
            glow_zone = ((1 - SAT['mirrorFill']) * gl * look['glow'] * (1 - 0.72 * metal)[:, None] * env_brdf * so[:, None]).max(axis=1)   # only under the room capture; 0 under the king's own capture
            dif = (diff * gl * GAIN / math.pi * orm[:, 0:1]).max(axis=1)
            baked = fill + dif
            row = lambda x: dict(mean=round(wmean(x, ws), 5), p90=round(wpct(x, ws, 0.9), 5), max=round(float((x * seen).max()), 5))
            env_weight_zone = (gl @ np.array([0.3, 0.5, 0.2])) / ((gl @ np.array([0.3, 0.5, 0.2])) + look['envKnee'])
            fd['cameras'][cname] = dict(
                liveSpecularAsDrawn=row(live), liveSpecularIfShadowed=row(live_shadowed), shareOfSeenSkinOverOneHundredth=round(wmean((live > 0.01).astype(float), ws), 3),
                liveSpecularUnderOwnCapture=row(live_own), ownCaptureScaleMean=round(wmean(own_scale, ws), 3), shareOfSeenSkinOverOneHundredthOwnCapture=round(wmean((live_own > 0.01).astype(float), ws), 3),
                shareOfSeenSkinLiveOverBakedMatching=round(wmean((live > baked).astype(float), ws), 3),
                bakedMatching=dict(mirrorFillPlusDiffuse=row(baked), glowUnderRoomCapture=row(glow_zone), roomMirrorWeightUnderRoomCapture=round(wmean(env_weight_zone, ws), 3)),
                afterKingCurve=dict(liveAlone=row(king_curve(live)), liveAloneOwnCapture=row(king_curve(live_own)), bakedMatchingAlone=row(king_curve(baked)), bakedMatchingPlusLive=row(king_curve(baked + live))))
        hd['fires'][fid] = fd
    out['hands'][hname] = hd
out['fallbackKnows'] = dict(sheet='fires_left2_king1.png', fire='left_2', range=notes['range'], otherFiresBakedLight=0.0,
                            note='In the one-sheet path the loader sets uGalleryIntensity from torch 0 alone (setLitTorches): left_3, left_4, right_2, right_3 add nothing to galleryLight.')
out['cannot'] = ['what the mirror shows the fists (the room capture, or the king\'s own capture on the film tier): 32% of the indirect mirror; it needs a capture', 'the scene exposure, tone mapping and the film grade after the king\'s own curve',
                 'the flicker of each flame (taken as 1 here)', 'the normal map\'s fine tilt (vertex normals used) and three\'s multi-scatter term and its DFG table (an analytic fit is used)', 'the walker\'s carried torch, which lights in full and is not a sconce',
                 'occlusion by the built architecture\'s real meshes (the layout\'s pillars and other kings\' boxes stand in)']
json.dump(out, open(out_path, 'w'), indent=1)
print('written', out_path)
