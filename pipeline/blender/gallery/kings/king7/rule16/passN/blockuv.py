"""pass N: where the foot block's front lies in the maps (reads the glb's positions and uvs; crops the albedo and the ORM there). No marks drawn."""
import json, struct, sys
import numpy as np
from PIL import Image
K = 'public/assets/gallery/kings/king7/'
b = open(K + 'king7.glb', 'rb').read()
jl = struct.unpack('<I', b[12:16])[0]; js = json.loads(b[20:20 + jl]); bo = 20 + jl + 8
pr = js['meshes'][0]['primitives'][0]
def acc(i):
    a = js['accessors'][i]; bv = js['bufferViews'][a['bufferView']]
    n = {'VEC3': 3, 'VEC2': 2, 'SCALAR': 1}[a['type']]
    dt = {5126: np.float32, 5123: np.uint16, 5125: np.uint32}[a['componentType']]
    st = bv.get('byteStride', 0)
    off = bo + bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    if st and st != n * np.dtype(dt).itemsize:
        raw = np.frombuffer(b, np.uint8, a['count'] * st, off).reshape(a['count'], st)[:, :n * np.dtype(dt).itemsize]
        return np.frombuffer(raw.tobytes(), dt).reshape(-1, n)
    return np.frombuffer(b, dt, a['count'] * n, off).reshape(-1, n)
p = acc(pr['attributes']['POSITION']); uv = acc(pr['attributes']['TEXCOORD_0'])
print('ext', p.min(0), p.max(0), 'uv', uv.min(0), uv.max(0))
up = int(np.argmax(p.max(0) - p.min(0))); z = p[:, up] - p[:, up].min(); H = z.max()
oth = [i for i in range(3) if i != up]
print('up axis', up, 'H', H)
zl = z / H
m = (zl > float(sys.argv[1])) & (zl < float(sys.argv[2]))
for ax in oth:
    print('axis', ax, 'range in band', p[m, ax].min(), p[m, ax].max())
np.savez('out/work/king7_N/glb_puv.npz', p=p, uv=uv, zl=zl)
