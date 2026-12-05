"""pass S: the manifest's triangle field set from the glb's own JSON (the bake wrote the mesh's polygon count; a polygon with
four corners is two triangles in the glb). Changes that one number only; prints before and after. usage: mend_tris.py"""
import json, struct, re
K = 'public/assets/gallery/kings/king7/'
b = open(K + 'king7.glb', 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n])
tri = sum(j['accessors'][p['indices']]['count'] // 3 for m in j['meshes'] for p in m['primitives'])
s = open(K + 'manifest.json').read()
m = re.findall(r'"triangles": (\d+)', s); assert len(m) == 1, m
s2 = s.replace('"triangles": %s' % m[0], '"triangles": %d' % tri)
open(K + 'manifest.json', 'w').write(s2)
print('manifest triangles', m[0], '->', tri, '(glb)')
