# pass J: which texels lie under the dark blot of the close still: rays from the close view's eye through the still's pixels onto the glb
# (by code; no picture). usage: blotray.py  (reads the assets in public/)
import json, struct, sys, numpy as np
from PIL import Image
K = 'public/assets/gallery/kings/king7/'
b = open(K + 'king7.glb', 'rb').read()
n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); bin0 = 20 + n + 8
def acc(i):
    a = j['accessors'][i]; bv = j['bufferViews'][a['bufferView']]
    k = {'VEC3': 3, 'VEC2': 2, 'SCALAR': 1}[a['type']]; dt = {5126: 'f4', 5123: 'u2', 5125: 'u4'}[a['componentType']]
    off = bin0 + bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    return np.frombuffer(b, dtype=dt, count=a['count'] * k, offset=off).reshape(a['count'], k).astype(np.float64 if dt == 'f4' else np.int64)
p = j['meshes'][0]['primitives'][0]
pos, uv, uv1, idx = acc(p['attributes']['POSITION']), acc(p['attributes']['TEXCOORD_0']), acc(p['attributes']['TEXCOORD_1']), acc(p['indices']).reshape(-1, 3)
eye, tgt = np.array([-0.90, -1.75, -74.50]), np.array([3.65, -0.95, -75.40]); W, Hh, fov = 2720, 1530, 50.0
fw = tgt - eye; fw /= np.linalg.norm(fw); rt = np.cross(fw, [0, 1, 0]); rt /= np.linalg.norm(rt); up = np.cross(rt, fw)
th = np.tan(np.radians(fov) / 2)
A, B, C = pos[idx[:, 0]], pos[idx[:, 1]], pos[idx[:, 2]]; e1, e2 = B - A, C - A
maps = {k: np.asarray(Image.open(K + f).convert('RGB')).astype(float) for k, f in (('alb', 'king7_albedo.png'), ('orm', 'king7_orm.png'), ('fL', 'king7_fires_left2.png'), ('fR', 'king7_fires_right2.png'))}
maps['rawalb'] = np.asarray(Image.open('out/work/king7_r16_t3/raw/king7_albedo.png').convert('RGB')).astype(float)
maps['raworm'] = np.asarray(Image.open('out/work/king7_r16_t3/raw/king7_orm.png').convert('RGB')).astype(float)
still = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(float)
for px, py in [tuple(map(int, a.split(','))) for a in sys.argv[2:]]:
    d = fw + rt * ((px + 0.5) / W * 2 - 1) * th * W / Hh + up * (1 - (py + 0.5) / Hh * 2) * th; d /= np.linalg.norm(d)
    pv = np.cross(d, e2); det = (e1 * pv).sum(1); ok = np.abs(det) > 1e-12; inv = np.where(ok, 1 / np.where(ok, det, 1), 0)
    tv = eye - A; u = (tv * pv).sum(1) * inv; qv = np.cross(tv, e1); v = (qv * d).sum(1) * inv; t = (e2 * qv).sum(1) * inv
    hit = ok & (u >= 0) & (v >= 0) & (u + v <= 1) & (t > 0)
    if not hit.any():
        print(px, py, 'no hit', still[py, px]); continue
    k = np.nonzero(hit)[0][np.argmin(t[hit])]; w = np.array([1 - u[k] - v[k], u[k], v[k]])
    P = w @ pos[idx[k]]; q0 = w @ uv[idx[k]]; q1 = w @ uv1[idx[k]]
    s = '%d,%d still %s  h %.4f H  lat(z) %.3f  ' % (px, py, still[py, px].astype(int), (P[1] + 2.8) / 3.5, P[2])
    for nm, m in maps.items():
        S = m.shape[0]; q = q1 if nm.startswith('f') else q0
        s += '%s %s  ' % (nm, m[min(S - 1, int(q[1] * S)), min(S - 1, int(q[0] * S))].astype(int))
    print(s)
