# pass I: triangles, meshes, primitives and materials of the statue's glb (read from the file's own JSON)
import json, struct, sys
b = open(sys.argv[1], 'rb').read()
n = struct.unpack('<I', b[12:16])[0]
j = json.loads(b[20:20 + n])
tri = 0; prim = 0
for m in j['meshes']:
    for p in m['primitives']:
        prim += 1
        tri += j['accessors'][p['indices']]['count'] // 3
print('triangles', tri, 'meshes', len(j['meshes']), 'primitives', prim, 'materials', len(j.get('materials', [])), 'nodes', len(j['nodes']), 'bytes', len(b))
