"""mk34.py <name> <glb on fist charts> <its plain shape> <maps folder> <flags: any of L N M O, or -> : round 34 TEST ONLY, never a candidate and never installed.
Writes /dev/shm/k1r34/states/<name>/ (memory, not disk): king_left1.glb and the three maps, in which ONLY the far (z-) fist is changed, one cause at a time:
 L  baked light: every triangle of the far fist reads ONE texel of the hall's baked light sheets (the second UV of a far-forearm point, ref.json), so R32's and F's far hands hold the
    same, even light; their own second UVs elsewhere stay.
 N  facing: every point of the far fist takes ONE normal (the mean normal of the far forearm ring's points that face the passing eye, ref.json).
 M  relief: the normal map is flat (128,128,255) in the far fist's own map footprint.
 O  occlusion: the occlusion channel (red of the orm map) is 255 in the far fist's own map footprint (no cavity term, no occlusion on its light).
 o  occlusion made even, not removed: the occlusion channel is 205 (0.804, the far forearm's median and the far fist's own median) in the far fist's own map footprint: the finger gaps and creases lose
    their darker occlusion and their cavity colour, the standing level every part of his skin carries stays (added 11:22 after FO: 255 also lifts the standing level, which the forearm keeps).
 c, r  the two halves of A apart: c the colour map alone, r the roughness channel alone (states FC and FR).
 A  the sheet's own gold: in the far fist's own map footprint the colour map is scaled (all three channels alike, in linear light) and the roughness channel shifted by ref.json's
    'albedo_gain' and 'roughness_shift', which bring the far fist's medians to its own forearm's (measured on the seen pixels of round 33's F still, p2, by cause34.py).
Points of the far fist shared with a triangle outside it are copied first, so every triangle outside the far fist keeps its corners equal in every attribute. Positions never move.
Maps are written at the strongest lossless packing so the trial takes less disk while it stands in public/ and dist/; pixels are checked equal where they should be. Prints what differs."""
import sys, os, json, hashlib, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
sys.dont_write_bytecode = True
sys.path.insert(0, '/home/user/workspace/dte/pipeline/kings/king1'); sys.path.insert(0, '/home/user/workspace/dte/out/work/king1')
from k1lib import load_glb, save_glb
import seen33
name, src, plain, maps, flags = sys.argv[1:6]; flags = '' if flags == '-' else flags
T = '/dev/shm/k1r34/'; out = T + 'states/' + name + '/'; os.makedirs(out, exist_ok=True); ref = json.load(open(T + 'ref.json'))
def sha(p): return hashlib.sha256(open(p, 'rb').read()).hexdigest()
j, pb = load_glb(src); d = pb[0]; P = d['POSITION'].astype(np.float64); I = d['I']; cls = seen33.classes(plain, P); far = cls == 2; near = cls == 1
tf = far[I].all(1); tn = near[I].all(1); vf = np.unique(I[tf]); shared = np.intersect1d(vf, np.unique(I[~tf])); base = len(P)
d2 = {k: (np.concatenate([d[k], d[k][shared]], 0) if k != 'I' else d[k].copy()) for k in d}
remap = np.arange(base); remap[shared] = base + np.arange(len(shared)); I2 = d2['I']; I2[tf] = remap[I[tf]]; own = np.unique(I2[tf])
if 'L' in flags: d2['TEXCOORD_1'][own] = np.array(ref['uv1'])
if 'N' in flags: d2['NORMAL'][own] = np.array(ref['normal'])
save_glb(out + 'king_left1.glb', j, [d2] + pb[1:]); j3, p3 = load_glb(out + 'king_left1.glb'); o = p3[0]
r = {'what': 'round 34 TEST ONLY, not a candidate, not installed', 'name': name, 'flags': flags, 'src': src, 'src_sha256': sha(src), 'maps_in': maps, 'glb_sha256': sha(out + 'king_left1.glb'), 'glb_bytes': os.path.getsize(out + 'king_left1.glb'),
     'points_before': int(base), 'points_after': int(len(o['POSITION'])), 'far_fist_triangles': int(tf.sum()), 'far_fist_points_own': int(len(own)), 'shared_points_copied': int(len(shared)),
     'positions_of_all_corners_equal': bool(np.array_equal(o['POSITION'][o['I']], d['POSITION'].astype(o['POSITION'].dtype)[I])),
     'corners_outside_far_fist_equal_every_attribute': bool(all(np.array_equal(o[k][o['I'][~tf]], d[k].astype(o[k].dtype)[I[~tf]]) for k in d if k != 'I')),
     'far_fist_corners_equal_but': sorted(k for k in d if k != 'I' and not np.array_equal(o[k][o['I'][tf]], d[k].astype(o[k].dtype)[I[tf]])),
     'other_pieces_equal': bool(all(all(np.array_equal(x[k], y[k]) for k in x) for x, y in zip(pb[1:], p3[1:])))}
# the far fist's own footprint in the first UV (map space, 4096, top row first), two texels wider; it must not touch the near fist's
R = 4096; U = d['TEXCOORD_0']
def foot(tm):
    im = Image.new('L', (R, R), 0); dr = ImageDraw.Draw(im)
    for t in I[tm]: dr.polygon([(float(U[k, 0] * R), float(U[k, 1] * R)) for k in t], fill=255, outline=255)
    return np.asarray(im) > 0
mf = ndimage.binary_dilation(foot(tf), iterations=2); mn = foot(tn); mo = foot(~tf & ~tn)
r['far_footprint_texels'] = int(mf.sum()); r['far_footprint_touching_near_fist_texels'] = int((mf & mn).sum()); r['far_footprint_touching_other_triangles_texels'] = int((mf & mo).sum())
for f in ('albedo', 'normal', 'orm'):
    p = os.path.realpath('%s/king_left1_%s.png' % (maps, f)); a = np.asarray(Image.open(p).convert('RGB')); b = a
    if f == 'orm' and 'O' in flags: b = a.copy(); b[..., 0][mf] = 255
    if f == 'orm' and 'o' in flags: b = a.copy(); b[..., 0][mf] = 205
    if f == 'normal' and 'M' in flags: b = a.copy(); b[mf] = (128, 128, 255)
    if f == 'albedo' and ('A' in flags or 'c' in flags): b = a.copy(); b[mf] = np.clip(np.round(a[mf].astype(np.float64) * ref['albedo_gain'] ** (1 / 2.2)), 0, 255).astype(np.uint8)
    if f == 'orm' and ('A' in flags or 'r' in flags): b = b.copy(); b[..., 1][mf] = np.clip(np.round(b[..., 1][mf].astype(np.float64) + 255 * ref['roughness_shift']), 0, 255).astype(np.uint8)
    key = 'k1_%s_%s.png' % (f, hashlib.sha256(b.tobytes()).hexdigest()[:16]); store = T + 'maps/' + key      # one packed file per distinct picture, shared by the states that hold it
    if not os.path.exists(store): Image.fromarray(b).save(store + '.tmp.png', compress_level=9); os.replace(store + '.tmp.png', store)
    back = np.asarray(Image.open(store).convert('RGB')); dst = out + 'king_left1_%s.png' % f
    if os.path.lexists(dst): os.remove(dst)
    os.symlink(store, dst)
    r[f] = {'in': p, 'in_bytes': os.path.getsize(p), 'in_sha256': sha(p), 'out_bytes': os.path.getsize(store), 'out_sha256': sha(store), 'pixels_read_back_equal_to_intended': bool(np.array_equal(back, b)),
            'texels_differing_from_input': int((b != a).any(-1).sum()), 'texels_differing_outside_far_footprint': int(((b != a).any(-1) & ~mf).sum())}
    if f == 'orm': r[f]['occlusion_in_far_footprint_in_q10_50_90'] = [int(v) for v in np.percentile(a[..., 0][mf], [10, 50, 90])]; r[f]['occlusion_in_far_footprint_out_q10_50_90'] = [int(v) for v in np.percentile(b[..., 0][mf], [10, 50, 90])]
json.dump(r, open(out + 'state.json', 'w'), indent=1); print(json.dumps(r, indent=1))
