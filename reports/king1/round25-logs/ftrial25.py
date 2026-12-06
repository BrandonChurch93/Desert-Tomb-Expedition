"""ftrial25.py <mode> <out folder>: round 25, the finish-only local trial. Mesh, cameras, lights and left_1 are not touched.
Writes copies of the three installed maps of King 1 in which, on the face only (a soft-edged region laid through the shipped mesh's own UVs,
from under the chin to the top of the forehead, to 150 mm either side of the middle line, the front of the head only), one part of the finish is held off:
  N  the normal map made flat (the hammer and wear relief off)
  R  the roughness channel held at the face's own median (roughness variation off)
  C  the occlusion channel made full (the shader's cavity darkening and cavity roughening off) and the gold's painted recess-brown held at the face's median colour
  A  all three
  H  the roughness channel held at 0.60 (153 of 255) on the face: a duller level, not only an even one (the face's median is 0.31, under left_1's floor of 0.32)
  H8 the same at 0.80 (204 of 255); H<nn> the same at 0.<nn> (H45 = 0.45)
Nothing is installed: the maps go to <out folder> and are swapped in for one still only."""
import sys, os, json, numpy as np
from PIL import Image
sys.path.insert(0, '/home/user/workspace/dte/out/work/king1'); sys.path.insert(0, '/home/user/workspace/dte/pipeline/kings/king1')
import glbio, k1lib
R = '/home/user/workspace/dte/'; M = R + 'public/assets/gallery/bay1/maps/'
mode, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True)
j, prims = glbio.load(R + 'public/assets/gallery/bay1/king_left1.glb'); d = prims[0]
P, I, U = d['POSITION'].astype(np.float64), d['I'], d['TEXCOORD_0'].astype(np.float64)
CZ = -75.4
front = float(np.percentile(P[(np.abs(P[:, 2] - CZ) < 0.03) & (P[:, 1] > -0.16) & (P[:, 1] < -0.08), 0], 99))
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
a = np.abs(P[:, 2] - CZ)
w = ss(-0.235, -0.215, P[:, 1]) * (1 - ss(0.150, 0.175, P[:, 1])) * (1 - ss(0.150, 0.170, a)) * ss(front - 0.20, front - 0.17, P[:, 0])
tri = I[(w[I] > 0).any(1)]
res = 4096
r = k1lib.raster(U, tri, w[:, None].astype(np.float32), res, expand=2.0)
rows, cols, val = r[0], r[1], r[2]
W = np.zeros((res, res), np.float32); W[rows, cols] = np.clip(np.asarray(val).reshape(len(rows), -1)[:, 0], 0, 1)
alb = np.asarray(Image.open(M + 'king_left1_albedo.png').convert('RGB')).astype(np.float32)
nrm = np.asarray(Image.open(M + 'king_left1_normal.png').convert('RGB')).astype(np.float32)
orm = np.asarray(Image.open(M + 'king_left1_orm.png').convert('RGB')).astype(np.float32)
core = (W > 0.5) & (orm[..., 2] > 150)
log = {'mode': mode, 'face_triangles': int(len(tri)), 'face_texels': int((W > 0).sum()), 'face_texels_full_metal': int(core.sum()), 'lips_front_x': front,
       'before': {'roughness8 median / p5 / p95': [float(np.percentile(orm[core, 1], q)) for q in (50, 5, 95)], 'occlusion8 median / p5 / p95': [float(np.percentile(orm[core, 0], q)) for q in (50, 5, 95)],
                  'albedo8 median': np.median(alb[core], 0).tolist(), 'albedo luma8 p5 / p95': [float(np.percentile(alb[core] @ np.array([0.2126, 0.7152, 0.0722]), q)) for q in (5, 95)],
                  'normal tilt deg median / p95': [float(np.percentile(np.degrees(np.arccos(np.clip((nrm[core, 2] / 127.5 - 1) / np.maximum(np.linalg.norm(nrm[core] / 127.5 - 1, axis=1), 1e-6), -1, 1))), q)) for q in (50, 95)]}}
Wm = (W * (orm[..., 2] > 150))[..., None]          # paint (not metal) on the face is left alone
if mode in ('N', 'A'): nrm = nrm * (1 - W[..., None]) + np.array([128, 128, 255], np.float32) * W[..., None]
if mode in ('R', 'A'): orm[..., 1] = orm[..., 1] * (1 - Wm[..., 0]) + np.median(orm[core, 1]) * Wm[..., 0]
if mode[0] == 'H':
    lvl = {'H': 0.60, 'H8': 0.80}.get(mode) or int(mode[1:]) / 100.0; log['roughness_level_held'] = lvl
    orm[..., 1] = orm[..., 1] * (1 - Wm[..., 0]) + round(lvl * 255) * Wm[..., 0]
if mode in ('C', 'A'):
    orm[..., 0] = orm[..., 0] * (1 - Wm[..., 0]) + 255 * Wm[..., 0]
    alb = alb * (1 - Wm) + np.median(alb[core], 0)[None, None] * Wm
for n, m in (('albedo', alb), ('normal', nrm), ('orm', orm)):
    Image.fromarray(np.clip(np.round(m), 0, 255).astype(np.uint8), 'RGB').save(out + '/king_left1_%s.png' % n, compress_level=6)
json.dump(log, open(out + '/log.json', 'w'), indent=1); print(json.dumps(log))
