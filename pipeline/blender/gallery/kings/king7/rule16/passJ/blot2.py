# pass J: the block's top under the hem: texel values inside the triangles there (not at the vertices), per map, by side. No picture.
import json, struct, sys, numpy as np
from PIL import Image, ImageDraw
b = open(sys.argv[1], 'rb').read()
n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); bin0 = 20 + n + 8
def acc(i):
    a = j['accessors'][i]; bv = j['bufferViews'][a['bufferView']]
    k = {'VEC3': 3, 'VEC2': 2, 'SCALAR': 1}[a['type']]; dt = {5126: 'f4', 5123: 'u2', 5125: 'u4'}[a['componentType']]
    off = bin0 + bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    return np.frombuffer(b, dtype=dt, count=a['count'] * k, offset=off).reshape(a['count'], k)
p = j['meshes'][0]['primitives'][0]
pos, uv, idx = acc(p['attributes']['POSITION']), acc(p['attributes']['TEXCOORD_0']), acc(p['indices']).reshape(-1, 3)
uv1 = acc(p['attributes']['TEXCOORD_1']) if 'TEXCOORD_1' in p['attributes'] else None
print('attrs', list(p['attributes']), 'uv1', uv1 is not None)
H = pos[:, 1].max() - pos[:, 1].min(); zl = (pos[:, 1] - pos[:, 1].min()) / H
zmid = np.median(pos[zl < 0.1, 2]); xmid = np.median(pos[zl < 0.1, 0])
tz = zl[idx].mean(1); tl = (pos[idx, 2].mean(1) - zmid) / H; tx = pos[idx, 0].mean(1)
for f in sys.argv[2:]:
    im = np.asarray(Image.open(f).convert('RGB')).astype(float); S = im.shape[0]
    U = uv1 if ('fires' in f and uv1 is not None) else uv
    print(f, im.shape)
    for z0, z1 in ((0.095, 0.104), (0.085, 0.095), (0.07, 0.085), (0.04, 0.07)):
        row = []
        for l0 in np.arange(-0.10, 0.10, 0.025):
            sel = np.nonzero((tz >= z0) & (tz < z1) & (tl >= l0) & (tl < l0 + 0.025) & (tx < xmid))[0]
            if len(sel) == 0:
                row.append('      .'); continue
            m = Image.new('L', (S, S), 0); d = ImageDraw.Draw(m)
            for t in sel:
                q = U[idx[t]] * S
                d.polygon([(float(q[k, 0]), float(q[k, 1])) for k in range(3)], fill=255)
            v = im[np.asarray(m) > 0].mean(1)
            row.append('%3.0f/%3.0f' % (v.mean(), v.min()) if len(v) else '      .')
        print('  %.3f-%.3f' % (z0, z1), ' '.join(row))
