"""eq33.py <glb a> <glb b> : by code, which points differ between two kings with equal layout; reports per mesh piece the count of differing points and the box of the differing points (world not applied: file coordinates)."""
import sys, json, struct, hashlib, numpy as np
def load(p):
    b = open(p, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); bin_ = b[28 + n:]
    return j, bin_, hashlib.sha256(b).hexdigest()
def acc(j, bin_, i):
    a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0)
    k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]; t = {5126: np.float32, 5125: np.uint32, 5123: np.uint16, 5121: np.uint8}[a['componentType']]
    return np.frombuffer(bin_, t, a['count'] * k, o).reshape(a['count'], k)
ja, ba, sa = load(sys.argv[1]); jb, bb, sb = load(sys.argv[2]); out = {'a': sys.argv[1], 'a_sha256': sa, 'b': sys.argv[2], 'b_sha256': sb, 'pieces': []}
for mi, (ma, mb) in enumerate(zip(ja['meshes'], jb['meshes'])):
    for pa, pb in zip(ma['primitives'], mb['primitives']):
        r = {'mesh': ma.get('name', mi)}
        for k in pa['attributes']:
            A = acc(ja, ba, pa['attributes'][k]); B = acc(jb, bb, pb['attributes'][k])
            if A.shape != B.shape: r[k] = 'shape differs'; continue
            d = (A != B).any(1); r[k + '_differ'] = int(d.sum())
            if k == 'POSITION':
                r['points'] = int(len(A))
                if d.any(): r['differ_box_min'] = [round(float(x), 3) for x in B[d].min(0)]; r['differ_box_max'] = [round(float(x), 3) for x in B[d].max(0)]; r['most_moved_m'] = round(float(np.linalg.norm(A[d] - B[d], axis=1).max()), 4)
        I, J = acc(ja, ba, pa['indices']), acc(jb, bb, pb['indices']); r['triangles_equal'] = bool(I.shape == J.shape and (I == J).all())
        out['pieces'].append(r)
print(json.dumps(out, indent=1))
