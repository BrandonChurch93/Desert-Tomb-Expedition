"""satin_king1.py <glb> <maps in> <maps out> [peak roughness 0.45] : round 26, King 1's selective satin-gold finish CANDIDATE.

A finish-only step: the mesh is read and never written (the glb stays byte for byte as it is), the albedo and the normal map are copied
unchanged, and on the roughness sheet (the ORM map) ONE channel, G = roughness, is raised on four soft-edged places of the head's own skin:
  the temples       (the forehead's two sides where it turns away, eye height to the crown band's foot)
  the nose bridge   (the middle line from between the brows down the nose's ridge)
  the lips
  the chin          (under the mouth, round the chin, fading under it)
Round 25 measured (same mesh, camera, lights): the marks that show in gold and not in clay move with the gold's sharpness there, not with its
relief, cavity or roughness variation; a face held at roughness 0.45 took off 0.48 / 0.39 / 0.57 of the excess between the brows / along the nose /
under the mouth and still read as the body's gold. So here the level is not held flat: each place is LIFTED by (peak - the face's own median), so the
map's own wear and pits stay as they are, and the lift fades to nothing over 25 to 45 mm (round 25's flat trial showed a border under the chin and
at the temples).
Left as they are: every texel that is not full metal (the painted inlays, eyes' paint, stones: ORM B <= 150), every part that is not the skin's own
connected piece (the crown's leaves, its band, the collar, the armour, the robe and its stripes are other pieces or lie far below), the gold's base
colour, the normal relief, the cavity channel, the metal channel, and left_1 in surface.ts.
Run after paint_king1.py (it writes the maps anew); no bpy, no bake, no light sheet is touched."""
import sys, os, json, hashlib, shutil
import numpy as np
from PIL import Image
from k1lib import load_glb, weld, components, occupancy, raster

GLB, MIN, MOUT = sys.argv[1], sys.argv[2], sys.argv[3]
PEAK = float(sys.argv[4]) if len(sys.argv) > 4 else 0.45
RES, CZ = 4096, -75.4
os.makedirs(MOUT, exist_ok=True)
sha = lambda p: hashlib.sha256(open(p, 'rb').read()).hexdigest()


def ss(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def band(x, lo_out, lo_in, hi_in, hi_out):
    """1 between lo_in and hi_in, falling softly to 0 at lo_out and hi_out."""
    return ss(lo_out, lo_in, x) * (1 - ss(hi_in, hi_out, x))


glb_before = sha(GLB)
j, prims = load_glb(GLB)
d = prims[0]
P, I, U = d['POSITION'], d['I'], d['TEXCOORD_0']
_, wid = weld(P)
lab = components(wid[I], int(wid.max()) + 1)[wid]
a_ = np.abs(P[:, 2] - CZ)
nose = int(np.argmax(np.where((a_ < 0.01) & (P[:, 1] > -0.06) & (P[:, 1] < -0.02), P[:, 0], -99)))      # the nose's tip names the skin's own piece
skin = lab == lab[nose]
t = P[I]
head_t = skin[I].all(1) & (t[:, :, 1].min(1) > -0.34) & (t[:, :, 1].max(1) < 0.30) & (np.abs(t[:, :, 2] - CZ).max(1) < 0.30)
tri = I[head_t]
others = occupancy(prims, 'TEXCOORD_0', RES, skip={0: head_t})                     # every texel any other triangle of the statue lies on: never written, also not by the 2 texel margin
rows, cols, val, inside = raster(U, tri, P.astype(np.float32), RES, expand=2.0, blocked=others)
x, y, a = val[:, 0].astype(np.float64), val[:, 1].astype(np.float64), np.abs(val[:, 2].astype(np.float64) - CZ)
frontward = ss(-3.78, -3.71, x)                                                    # the head's front and sides, not its back
zones = {
    # outward of the eye's tail at eye height, and reaching inward over the brow's end above it (the eye's own lids and outline are not lifted)
    'temples': np.maximum(band(a, 0.095, 0.130, 0.165, 0.200) * band(y, -0.005, 0.035, 0.120, 0.147),
                          band(a, 0.060, 0.095, 0.165, 0.200) * band(y, 0.075, 0.100, 0.120, 0.147)) * frontward,
    'nose bridge': (1 - ss(0.020, 0.052, a)) * band(y, -0.045, -0.010, 0.100, 0.135) * frontward,
    'lips': (1 - ss(0.045, 0.080, a)) * band(y, -0.158, -0.132, -0.098, -0.072) * frontward,
    'chin': (1 - ss(0.050, 0.095, a)) * band(y, -0.262, -0.215, -0.140, -0.118) * frontward,
}
w = np.max(np.stack(list(zones.values())), 0)

orm = np.asarray(Image.open(MIN + '/king_left1_orm.png').convert('RGB')).copy()
g0 = orm[rows, cols, 1].astype(np.float64)
metal = orm[rows, cols, 2] > 150
facem = metal & (y > -0.22) & (y < 0.15) & (a < 0.15) & (x > -3.72)
median8 = float(np.median(g0[facem]))
lift8 = max(0.0, PEAK * 255 - median8)
g1 = np.where(metal, np.clip(np.round(g0 + w * lift8), 0, 255), g0)
out = orm.copy()
out[rows, cols, 1] = g1.astype(np.uint8)

changed = (out != orm)
log = {
    'what': 'pipeline/kings/king1/satin_king1.py', 'peak_roughness': PEAK, 'face_median_roughness8': median8, 'lift8_at_peak': lift8,
    'skin_piece_vertices': int(skin.sum()), 'head_triangles_laid': int(len(tri)), 'head_texels_laid': int(len(rows)),
    'texels_changed': int(changed.any(-1).sum()), 'changed_per_channel_R_G_B': [int(changed[..., c].sum()) for c in range(3)],
    'largest_change8': int(np.abs(out.astype(int) - orm.astype(int)).max()),
    'not_metal_texels_in_the_places (left alone)': int(((w > 0.02) & ~metal).sum()),
    'changed_texels_on_another_part (must be 0)': int((changed.any(-1) & others).sum()),
    'places': {},
}
for n, z in zones.items():
    m = (z > 0.5) & metal
    log['places'][n] = {'texels over half weight': int(m.sum()), 'texels touched': int(((z > 0.004) & metal).sum()),
                        'roughness before median / p5 / p95': [round(float(np.percentile(g0[m], q)) / 255, 3) for q in (50, 5, 95)],
                        'roughness after median / p5 / p95': [round(float(np.percentile(g1[m], q)) / 255, 3) for q in (50, 5, 95)]}
Image.fromarray(out, 'RGB').save(MOUT + '/king_left1_orm.png', compress_level=6)
for n in ('albedo', 'normal'):
    if os.path.abspath(MIN) != os.path.abspath(MOUT):
        shutil.copyfile(MIN + '/king_left1_%s.png' % n, MOUT + '/king_left1_%s.png' % n)
back = np.asarray(Image.open(MOUT + '/king_left1_orm.png').convert('RGB'))
assert (back == out).all()
log['sha256'] = {'glb before': glb_before, 'glb after': sha(GLB),
                 'orm in': sha(MIN + '/king_left1_orm.png') if os.path.abspath(MIN) != os.path.abspath(MOUT) else 'written in place',
                 'orm out': sha(MOUT + '/king_left1_orm.png'),
                 'albedo out': sha(MOUT + '/king_left1_albedo.png'), 'normal out': sha(MOUT + '/king_left1_normal.png')}
assert log['sha256']['glb before'] == log['sha256']['glb after']
json.dump(log, open(MOUT + '/satin_log.json', 'w'), indent=1)
print(json.dumps(log, indent=1))
