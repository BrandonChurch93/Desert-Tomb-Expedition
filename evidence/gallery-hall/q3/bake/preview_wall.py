"""Flat picture of the near end wall's face as its first UV set paints it (no light): a check of the paint."""
import sys, json, struct, numpy as np
from PIL import Image
glb, out = sys.argv[1], sys.argv[2]
b = open(glb, 'rb').read(); jl = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + jl]); bin0 = b[20 + jl + 8:]
def acc(i):
    a = j['accessors'][i]; bv = j['bufferViews'][a['bufferView']]; n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]
    dt = {5126: '<f4', 5123: '<u2'}[a['componentType']]
    return np.frombuffer(bin0, dt, a['count'] * n, bv['byteOffset']).reshape(-1, n)
pr = j['meshes'][0]['primitives'][0]['attributes']
P, N, T = acc(pr['POSITION']), acc(pr['NORMAL']), acc(pr['TEXCOORD_0'])
tex = np.asarray(Image.open('public/assets/gallery/architecture/maps/end_wall_albedo.png').convert('RGB')).astype(np.float32)
S = 110; img = np.zeros((int(6.5 * S), int(8.8 * S), 3), np.float32)
for q in range(0, len(P), 4):
    if N[q][2] < 0.5: continue
    p = P[q:q + 4]; t = T[q:q + 4]
    x0, x1, y0, y1 = p[0][0], p[1][0], p[0][1], p[2][1]
    X0, X1, Y0, Y1 = int(round((x0 + 4.4) * S)), int(round((x1 + 4.4) * S)), int(round(y0 * S)), int(round(y1 * S))
    xs = (np.arange(X0, X1) + 0.5 - X0) / max(X1 - X0, 1); ys = (np.arange(Y0, Y1) + 0.5 - Y0) / max(Y1 - Y0, 1)
    u = t[0][0] + (t[1][0] - t[0][0]) * xs; v = t[0][1] + (t[3][1] - t[0][1]) * ys
    uu = np.clip((u * 1024).astype(int), 0, 1023); vv = np.clip((v * 768).astype(int), 0, 767)
    img[img.shape[0] - 1 - np.arange(Y0, Y1)[:, None], np.arange(X0, X1)[None, :]] = tex[vv[:, None], uu[None, :]]
Image.fromarray(img.astype(np.uint8)).save(out, quality=88)
