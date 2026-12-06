"""export37.py: round 37, read-only. Writes the two hand sets of round 36 (the vertices of primitive 0 of the model on main whose second UV equals a row of my pipeline's
geom.npz ex_src, parts 26 far and 24 near, exactly as fist36b.py took them) as index ranges into reports/king1/round37-hands/hands_king_left1.json, with the model's identity."""
import sys, json, struct, hashlib, subprocess, numpy as np
sys.dont_write_bytecode = True; sys.path.insert(0, '/home/user/workspace/dte/pipeline/kings/king1')
from k1lib import load_glb
R = '/home/user/workspace/dte/'; S = '/dev/shm/k1r36/'; sh = lambda c: subprocess.run(c, shell=True, cwd=R, capture_output=True).stdout
data = sh('git show origin/main:public/assets/gallery/bay1/king_left1.glb'); assert data == open(S + 'king_left1.glb', 'rb').read(); main = sh('git rev-parse origin/main').decode().strip(); blob = sh('git rev-parse origin/main:public/assets/gallery/bay1/king_left1.glb').decode().strip()
j, pr = load_glb(S + 'king_left1.glb'); d = pr[0]; U = d['TEXCOORD_1']; I = d['I']; g = np.load(R + 'out/work/king1/build/geom.npz'); ex = g['ex_src']
key = lambda a: np.round(a.astype(float) * 1e7).astype(np.int64) @ np.array([1, 20000003]); k0 = key(U)          # as fist36b.py
def ranges(v):
    v = np.sort(v); cut = np.nonzero(np.diff(v) != 1)[0]; st = np.concatenate([[0], cut + 1]); en = np.concatenate([cut, [len(v) - 1]]); return [[int(v[a]), int(v[b])] for a, b in zip(st, en)]
dig = lambda v: hashlib.sha256(np.asarray(v, '<u4').tobytes()).hexdigest(); sets = {}; exact = {}
for nm, e in (('far hand', 26), ('near hand', 24)):
    rows = ex[ex[:, 0] == e][:, 1:3]; v = np.nonzero(np.isin(k0, key(rows)))[0]
    # the same by exact value, with no key: a vertex is in if its second UV, as float32, equals a row's
    a = np.ascontiguousarray(U.astype('<f4')).view('V8').ravel(); b = np.ascontiguousarray(rows.astype('<f4')).view('V8').ravel(); exact[nm] = np.nonzero(np.isin(a, b))[0]
    t = np.nonzero(np.isin(I, v).all(1))[0]
    sets[nm] = {'pipelinePart': e, 'vertices': int(len(v)), 'ranges': ranges(v), 'indicesSha256': dig(v), 'secondUvSha256': hashlib.sha256(np.ascontiguousarray(U.astype('<f4')[v]).tobytes()).hexdigest(), 'trianglesWhollyInside': int(len(t)), 'trianglesSha256': dig(t)}
    print(nm, 'vertices', len(v), 'ranges', len(sets[nm]['ranges']), 'triangles', len(t), 'equal to the exact-value match:', bool(np.array_equal(v, exact[nm])), 'rows', len(rows), 'rows as float32 lossless:', bool((rows.astype('<f4').astype(float) == rows).all()))
    np.save('/dev/shm/k1r36/r36set_%d.npy' % e, v)
proof = {'what': "King 1, round 36: the two original hand sets in the installed source model, as vertex indices of primitive 0. A handoff of the membership round 36 used; not a determination of where a wrist lies.",
         'model': {'path': 'public/assets/gallery/bay1/king_left1.glb', 'readFrom': 'origin/main at ' + main, 'gitBlob': blob, 'sha256': hashlib.sha256(data).hexdigest(), 'bytes': len(data), 'mesh': 0, 'meshName': j['meshes'][0].get('name'), 'primitive': 0, 'primitiveVertices': int(len(U)), 'primitiveTriangles': int(len(I))},
         'indexing': 'An index is a vertex number of primitive 0 of mesh 0, counted from 0 in the order of that primitive\'s own accessors. A range [a, b] holds every index from a to b, both included. Ranges rise and do not touch.',
         'triangles': 'A hand\'s triangles are the triangles of primitive 0 with all three corners in its set (triangle k is indices 3k, 3k+1, 3k+2 of the primitive\'s index accessor).',
         'rule': 'Membership is a convention of King 1\'s pipeline: the skin within 0.255 m of each grip, measured along the skin (pipeline/kings/king1/shape_king1.py, HAND_CUT + 0.03), carried to this model by exact second UV (TEXCOORD_1). The model names no hand.',
         'digests': 'indicesSha256: the rising indices as unsigned 32-bit little-endian numbers. secondUvSha256: the 8 bytes of TEXCOORD_1 (two float32, little-endian) of each vertex of the set, in rising index order. trianglesSha256: the triangles\' numbers, as the indices.',
         'sets': sets}
txt = json.dumps(proof, indent=1); import re; txt = re.sub(r'\[\s+(\d+),\s+(\d+)\s+\]', r'[\1, \2]', txt); txt = re.sub(r'\],\s+\[', '], [', txt)
open(R + 'reports/king1/round37-hands/hands_king_left1.json', 'w').write(txt + '\n'); print('bytes', len(txt) + 1)
