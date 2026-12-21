#!/usr/bin/env python3
"""decode_hands.py: reads King 1's two hand sets (round 36) out of hands_king_left1.json and checks them against the model on main. Python 3 standard library only.

  git show origin/main:public/assets/gallery/bay1/king_left1.glb > /tmp/king_left1.glb
  python3 decode_hands.py hands_king_left1.json /tmp/king_left1.glb            # checks, prints the counts
  python3 decode_hands.py hands_king_left1.json /tmp/king_left1.glb --list     # also prints every index, one set to a line
  git show origin/main:public/assets/gallery/bay1/king_left1.glb | python3 decode_hands.py hands_king_left1.json -

The sets are vertex indices into primitive 0 of mesh 0, in the order of that primitive's own accessors (0 is its first vertex). A range [a, b] means every index
from a to b, both included. The triangles of a hand are the triangles of primitive 0 whose three corners are all in its set. Nothing is written; exit code 0 means
every check held. The sets are a convention of King 1's pipeline (the skin within 0.255 m of each grip, along the skin); the model itself marks no hand."""
import sys, json, struct, hashlib

def read_glb(data):
    if data[:4] != b'glTF': raise SystemExit('not a binary glTF file')
    n = struct.unpack('<I', data[12:16])[0]; j = json.loads(data[20:20 + n]); return j, data[20 + n + 8:]

def accessor(j, blob, i):
    a = j['accessors'][i]; bv = j['bufferViews'][a['bufferView']]; fmt, size = {5120: ('b', 1), 5121: ('B', 1), 5122: ('h', 2), 5123: ('H', 2), 5125: ('I', 4), 5126: ('f', 4)}[a['componentType']]
    comps = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]; start = bv.get('byteOffset', 0) + a.get('byteOffset', 0); stride = bv.get('byteStride') or comps * size
    rows = [struct.unpack_from('<%d%s' % (comps, fmt), blob, start + k * stride) for k in range(a['count'])]; raw = b''.join(blob[start + k * stride:start + k * stride + comps * size] for k in range(a['count']))
    return rows, raw

def expand(ranges):
    out = []
    for a, b in ranges: out.extend(range(a, b + 1))
    return out

def digest(indices): return hashlib.sha256(b''.join(struct.pack('<I', i) for i in indices)).hexdigest()

def main():
    if len(sys.argv) < 3: raise SystemExit(__doc__)
    proof = json.load(open(sys.argv[1])); data = sys.stdin.buffer.read() if sys.argv[2] == '-' else open(sys.argv[2], 'rb').read(); m = proof['model']; ok = True
    def check(label, got, want):
        nonlocal ok; same = got == want; ok = ok and same; print(('ok   ' if same else 'FAIL ') + label + ': ' + str(got) + ('' if same else '  (the file says ' + str(want) + ')'))
    check('model bytes', len(data), m['bytes']); check('model sha256', hashlib.sha256(data).hexdigest(), m['sha256'])
    check('model git blob', hashlib.sha1(b'blob %d\0' % len(data) + data).hexdigest(), m['gitBlob'])
    j, blob = read_glb(data); prim = j['meshes'][m['mesh']]['primitives'][m['primitive']]; check('mesh name', j['meshes'][m['mesh']].get('name'), m['meshName'])
    idx, _ = accessor(j, blob, prim['indices']); idx = [r[0] for r in idx]; tris = [idx[k:k + 3] for k in range(0, len(idx), 3)]
    uv, uv_raw = accessor(j, blob, prim['attributes']['TEXCOORD_1']); check('primitive 0 vertices', len(uv), m['primitiveVertices']); check('primitive 0 triangles', len(tris), m['primitiveTriangles'])
    seen = {}
    for name, s in proof['sets'].items():
        v = expand(s['ranges']); check(name + ': indices rise and none repeats', all(a < b for a, b in zip(v, v[1:])), True); check(name + ': vertices', len(v), s['vertices'])
        check(name + ': sha256 of the indices (uint32, little-endian, rising)', digest(v), s['indicesSha256'])
        check(name + ': sha256 of those vertices\' second UV as the file holds it', hashlib.sha256(b''.join(uv_raw[8 * i:8 * i + 8] for i in v)).hexdigest(), s['secondUvSha256'])
        inside = set(v); t = [k for k, tr in enumerate(tris) if tr[0] in inside and tr[1] in inside and tr[2] in inside]; check(name + ': triangles wholly inside', len(t), s['trianglesWhollyInside'])
        check(name + ': sha256 of those triangles\' numbers', digest(t), s['trianglesSha256']); seen[name] = inside
        if '--list' in sys.argv: print(name + ' ' + ' '.join(map(str, v)))
    names = list(seen); check('vertices in both sets', len(seen[names[0]] & seen[names[1]]), 0)
    print('every check held' if ok else 'A CHECK FAILED'); sys.exit(0 if ok else 1)

if __name__ == '__main__': main()
