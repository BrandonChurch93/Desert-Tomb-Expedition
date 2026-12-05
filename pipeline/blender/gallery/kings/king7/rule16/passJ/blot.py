# pass J: the albedo (and orm) on the foot block's upper part, read from the glb's own places and uv, by code. usage: blot.py <glb> <albedo.png> [more pngs]
import json, struct, sys, numpy as np
from PIL import Image
b = open(sys.argv[1], 'rb').read()
n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); bin0 = 20 + n + 8
def acc(i):
    a = j['accessors'][i]; bv = j['bufferViews'][a['bufferView']]
    k = {'VEC3': 3, 'VEC2': 2, 'SCALAR': 1}[a['type']]; dt = {5126: 'f4', 5123: 'u2', 5125: 'u4'}[a['componentType']]
    off = bin0 + bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    st = bv.get('byteStride', 0)
    if st and st != k * np.dtype(dt).itemsize:
        raw = np.frombuffer(b, dtype=np.uint8, count=st * a['count'], offset=off).reshape(a['count'], st)[:, :k * np.dtype(dt).itemsize]
        return np.frombuffer(raw.tobytes(), dtype=dt).reshape(a['count'], k)
    return np.frombuffer(b, dtype=dt, count=a['count'] * k, offset=off).reshape(a['count'], k)
p = j['meshes'][0]['primitives'][0]
pos, uv = acc(p['attributes']['POSITION']), acc(p['attributes']['TEXCOORD_0'])
y0, y1 = pos[:, 1].min(), pos[:, 1].max(); H = y1 - y0
zl = (pos[:, 1] - y0) / H
print('glb bounds', pos.min(0), pos.max(0), 'H', H)
xm = 0.5 * (pos[zl < 0.05, 0].max() + pos[zl < 0.05, 0].min())
for f in sys.argv[2:]:
    im = np.asarray(Image.open(f).convert('RGB')).astype(float); hh, ww = im.shape[:2]
    px = np.clip((uv[:, 0] * ww).astype(int), 0, ww - 1); py = np.clip((uv[:, 1] * hh).astype(int), 0, hh - 1)
    c = im[py, px]; lum = c.mean(1)
    print(f)
    for z0 in (0.095, 0.085, 0.075, 0.06, 0.04):
        row = []
        for l0 in np.arange(-0.10, 0.10, 0.02):
            m = (zl >= z0) & (zl < z0 + 0.01) & ((pos[:, 0] - xm) / H >= l0) & ((pos[:, 0] - xm) / H < l0 + 0.02) & (pos[:, 2] > np.median(pos[zl < 0.1, 2]))
            row.append('%4.0f' % lum[m].mean() if m.sum() > 2 else '   .')
        print('  %.3f' % z0, ' '.join(row))
