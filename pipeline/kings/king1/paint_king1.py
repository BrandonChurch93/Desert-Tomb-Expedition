"""King 1 (left 1): his maps and his baked light for the form shape_king1.py made (numpy only, no Blender).

  python3 pipeline/kings/king1/paint_king1.py <base dir> <work dir> <out dir = public/assets/gallery/bay1>

Robe: flat inlaid chevron bands of lapis and gold, laid by each texel's place on the smooth cloth (T-D figures below).
Leaves: an island of their own on the albedo sheet, and a cell each on the light sheets, filled from the old crown's light.
Gold: darker, browner and rougher in the creases, brighter and smoother on the worn high places, with a slow drift of tone.
"""
import sys, json, hashlib
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
from scipy import sparse
from scipy.sparse import csgraph
from k1lib import load_glb, save_glb, weld, components, occupancy, raster, waves, rgbm_decode, rgbm_encode

Image.MAX_IMAGE_PIXELS = None
BASE, WORK, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
RES, LRES = 4096, 1024
HEIGHT = 3.5
TD_PITCH_OVER_HEIGHT = 0.0545       # T-D: one lapis band and one gold band, at the robe's middle line, over the whole height
LAPIS_SRGB8 = (26, 53, 118)         # the stone's own colour (the old map held T-D's lit pixel, 26/25/64, which the hall's warm light takes to black; S08 shows a full blue)
LAPIS_ROUGH8 = 112                   # the stone polished but not wet (it stood at 87 and took a pale sheen from the fire)
GOLD_TINT = (0.915, 1.01, 0.94)       # nearer yellow: at gallery.look the gold's green over red stood at 0.44-0.54 where the LOOK key has 0.52-0.58 and T-D 0.65 (round 8 had it at 1.0, 0.87, 0.68: orange copper)
ROBE_GOLD_DEEPER = (0.76, 0.80, 0.82)   # the robe's gold bands, a little deeper than the body's gold (they stood cream under the fire in gallery.test)
BODY_EVEN, PATCH_DARK = 0.30, 0.0          # round 12: how much of the old map's own change of tone is kept; how brown the slow tarnish patches go (0.14 before)
WEAR_BRIGHT, RECESS_DARK = 0.16, 0.80      # round 11: the high points rubbed brighter; how brown the recesses go
SCRATCH_SETS, SCRATCH_PITCH, SCRATCH_TONE, SCRATCH_ROUGH = 7, 0.0045, 0.012, 0.012   # fine scratches: directions, metres between lines, their tone and their roughness
GOLD_ROUGH_ADD8 = 10                   # the planes that face the fire take a brighter light
LAPIS_METAL8 = 225                   # the stone answers the fire in its own blue: as plain paint its sheen was the fire's orange, as strong as its blue, and the robe read violet
FACE_CREASE_CAP = 0.0                # the face's creases: brown, never black
LID_LINE_DOWN, LID_LINE_HALF = 0.0057, 0.0030   # metres under the eye's middle where the lids meet, and the line's half width
COLLAR_STONE_ROUGH8 = 150                            # round 12: the collar's stones are glassy (105 before: they read as cloth)
LEAF_ROUGHER8 = 12                                    # the leaves, discs and fists a little less mirror-bright (they stood smoother than the body's rubbed gold)
DISC_HAMMER, LEAF_HAMMER_SHARE = 0.20, 1.0           # round 12: the hammer's blows on the discs' polished faces, and on the leaves and the fists, of the body's depth
LEAF_MOTTLE = 0.03                                   # the share the leaves', the discs' and the fists' gold changes in tone, slowly, as the body's does
COLLAR_LAPIS, COLLAR_RED, COLLAR_TURQ = (32, 40, 126), (128, 36, 44), (36, 122, 142)   # sRGB8, after T-D's collar
EYE_PALE_SRGB8, EYE_PALE, EYE_METAL8, EYE_ROUGH8 = (236, 204, 132), 0.0, 130, 150   # round 12: the ball under the lids is a paler, matt gold (as a mirror in its socket it showed the dark hall and read as a hole)
IRIS_R, IRIS_DOWN, IRIS_SRGB8, IRIS_ROUGH8 = 0.92, 0.0, (58, 34, 16), 70     # round 12: the iris: its radius and how far under the eye's middle it sits, of the eye's half height; its dark bronze; its polish
EYE_LINE18, EYE_LINE_HALF18, EYE_LINE_LONG18 = 0.0, 0.0016, 1.05   # round 18: the eye's painted outline on the skin: its strength, its half width in metres, its length over the ball's
LID_PAINT_TONE18, LID_PAINT_ROUGH8, LID_PAINT_METAL8 = 0.22, 190, 40   # round 18: the eye's outline as dark paint: its tone (of the crease brown), its roughness and metal
LID_AT, LID_EDGE_LINE = 1.60, 0.0                    # the upper lid's edge over the ball, of its half height above the middle (shape_king1.py: LID_LINE_AT); how dark the line along it
# round 20 (the lead, T-D at native size: the eyes are gold all through; what reads as an outline is the shade of the modelled lids): no paint on the eyes,
# the lids or the brows: EYE_LINE18, LID_EDGE_LINE, BROW_LINE, EYE_EDGE and EYE_PALE are 0
IRIS_DARK, ARM_EVEN, ARM_FLAT = 0.0, 0.25, 0.85   # round 13 (T-D: the eyes are the face's gold, large and lidded, with no dark iris): how much of the dark iris is laid; the near upper arm's streaks: how much of the old map's change of tone is kept on the upper arms, and how much of the old normal map's relief is laid flat there
BROW_LINE, EYE_EDGE = 0.0, 0.0    # round 11: how brown the cut under the brow and the eye's edge under its lids go
LID_LINE = 0.0                       # the closed lids' meeting line, how brown
UB_CHART_USE = False                   # round 17: tried and left off: on that chart the stepped patches went, but the neck stood as a pale patch with a ragged edge against the jaw (the head's own chart) and the trunk's shading washed out in clay; the collar's chart stays
UB_CHART_SOFT = 3.0                    # texels: how far each point's light is spread on that chart
UB_CHART = (96, 48)                    # round 17: texels round the body and up it, the upper body's one chart of baked light (at most)
COLLAR_CHART = (96, 20)                # round 17: texels round the neck and across, the collar's one chart of baked light (at most)
UPPER_BODY_LIGHT_FLAT = 0.8            # round 17: how far the upper body's baked light is drawn toward one value
UPPER_BODY_FROM_Y, UPPER_BODY_LIGHT_REACH = -1.30, 0.07   # the skin that moved in the new pose (above this height), and how far its baked light is evened, metres
COLLAR_GRAIN = 0.13
HEAD_EDGE_FILL19 = 4                    # round 19: texels of bare ground round the head's gold islands that take the gold beside them
DISC_METAL19, DISC_ROUGHER19 = 170, 22   # round 19: the discs' metal in the map, of 255, and the roughness added
COLLAR_RIM_METAL19 = 120                # round 19: the collar's gold rims' metal in the map, of 255
COLLAR_RELIEF18, COLLAR_STONE_DOME18, COLLAR_RELIEF_SOFT18 = 0.0012, 0.40, 0.8   # round 18: the collar's relief: metres the gold rims stand over the stones' beds, how high a stone's cushion stands of that, how soft (texels)
INLAY20_SPECK, INLAY20_TONE = 0.007, 0.26               # round 20 (T-D: tiny speckled inlay; his: joints that ran across the bands like fur): a speck's size in metres, and how far its tone stands from the band's
DISC_PALE20, FIST_METAL20, LEAF_RIM20, LEAF_FOOT_DARK20 = 1.06, 210, 0.30, 0.15    # round 20: the discs' gold paler (T-D: pale and bright, lighter than the face); the fists' metal in the map, of 255 (as full mirrors they showed the dark hall from the front); a leaf's bright rim; how dark a leaf's foot
INLAY_ROW = 0.011                                     # round 16: metres from one row of stones to the next
INLAY_ROUND, INLAY_JOINT, INLAY_TONE, INLAY_GRAIN, INLAY_JOINT_DARK = 132, 0.14, 0.16, 0.10, 0.34   # round 16: the collar's small stones: how many round the neck, a joint's half width (of a stone), each stone's own tone, its grain, how dark a joint
# round 15 (T-D: a deep polished gold: clear soft reflections, a darker bronze shade in the hollows, fine pits; no brush streaks or smudges)
HOLLOW_PROBE, HOLLOW_R, HOLLOW_DARK, HOLLOW_ROUGH = 0.060, 0.050, 0.40, 0.05   # metres off the skin where other skin is looked for, within what radius; how bronze a hollow goes; how much rougher
BRONZE_SRGB8 = (96.0, 56.0, 22.0)
PIT_CELL, PIT_R, PIT_DEPTH, PIT_DARK, PIT_ROUGH, PIT_ON_FACE = 0.017, 0.0026, 0.0, 0.0, 0.0, 0.4   # round 18 (the lead: the chest pitted; T-D smooth): the pits' depth, tone and roughness are nought (0.00042, 0.20, 0.14 before)  #  # fine pits, a fingertip's breadth on a figure twice life size: one per cell at most, radius, depth, tone, roughness
HOLLOW_AO, COLLAR_GOLD_ROUGH_ADD8 = 0.30, 40       # how much less of the hall's even light a hollow takes; the collar's thin gold lines a little rougher than the body's gold (polished, they mirrored the dark hall and stood as brown lines; T-D's are bright)
COLLAR15_LAPIS, COLLAR15_RED, COLLAR15_TURQ = (40, 62, 150), (150, 44, 40), (40, 135, 150)    # the collar's own bands, after T-D's measured stripes (the robe's stripes stay as left)
HEAD_EVEN, HEAD_FLAT = 0.0, 1.0           # round 14: how much of the old map's own tone and roughness the head keeps; how much of its old relief is laid flat
HEAD_LIGHT_REACH, HEAD_LIGHT_EVEN = 0.050, 1.0   # round 14: metres, share
HEAD_LIGHT_PASSES18, UPPER_BODY_LIGHT_PASSES18, HEAD_LIGHT_FLAT18 = 4, 4, 0.5   # round 18: the stepped patches of light on the neck, the jaw and the arm: the evening is run in passes; the head's light is drawn half way toward the trunk's one value
IRIS_OUT = 0.007                       # round 16: metres the iris sits outward of the ball's middle (the lids' opening lies outward of it: the eyes looked crossed)
PUPIL_DARK = 0.0                       # round 16: how dark the pupil's drilled dot is laid
IRIS_RING = 0.0                        # round 16: how dark the iris's cut outline is laid
HEAD_CHART_BEHIND = 0.35               # round 16: metres behind the head's middle from where the chart is seen
HEAD_CHART_DOWN19 = 0.50                # round 19: metres under the band's top the head's one chart of baked light reaches (0.40: the jaw's underside and the neck stayed on small old islands, the jaw's streak)
HEAD_CHART_REACH = 2.0                 # round 16: radians from straight ahead: islands whose middle lies within it join the head's one chart of baked light
UB_LIGHT_GAIN20, PARTS_LIGHT_GAIN20, HEAD_LIGHT_GAIN20 = 1.85, 2.6, 0.78
PART_LIGHT_FLOOR20 = 0.75                              # round 20 (the fists and one disc stayed dark from the front): each added part's baked light is no less than this share of the brightest part's   # round 20 (from the front the chest, the fists and the discs were a dark knot, the face pale): the baked light of the upper body, of the discs and the fists, and of the head, of what it was
HEAD_LIGHT_FLOOR = 0.35              # no texel of the head holds less than this share of the head's median baked light
EYE_BALL_BACK = 0.012                 # metres behind an eye's middle where its ball's centre is taken: the lid's normals are a ball's, the iris' hollow is not shaded
HAMMER_PITCH, HAMMER_R, HAMMER_DEPTH = 0.013, 0.0095, 0.00060   # metres: the hammer's blows on the gold: how far apart, a dish's radius, its depth (T-D's gold is hammered and worn)
HAMMER_ON_FACE, HAMMER_TONE, HAMMER_ROUGH = 0.70, 0.060, 0.05    # the face is planished finer; the ridges are rubbed brighter and smoother than the dishes' floors
FACE_HAMMER23 = (0.0055, 0.0042, 0.00009, 0.45)          # round 23 (the lead: hammer marks far finer on the face): the face's and neck's own blows: metres apart, a dish's radius, its depth; the share of the ridges' tone and smoothness kept
LEAVES_ROW, LEAF_SHADE = 7, 0.2      # leaves in a row of the crown; how much of its light a leaf loses right beside the edge of the leaf that lies over it
EYE_AO8 = 205                       # round 21: the balls' occlusion in the map (they held the old map's median, 92 of 255: the shader read a crease and the hall's light was cut to a third: dark eyes)
EYE_ROUGHER8 = 12                   # the closed lids are matt beside the skin: as a mirror ball each showed the dark hall as a pupil
BAND_PROUD_MM, BEVEL_MM = 8.0, 12.0   # the gold bands' step above the stone and the bevel's width
LAPIS_FLECK21 = 0.008                # round 21 (T-D: the lapis dark, with gold flecks): the share of the stone's texels that are a gold fleck (0.006 before)
BAND_STONE22, BAND_STONE_ROUGH22, BAND_SPECK22, BAND_SPECK_SHARE22 = (16, 172, 222), 240, 0.0035, 0.06   # round 22: the crown band's stones: T-D's turquoise, matt, a speck's size in metres, the share of dark specks
WRAP22_PHASE = 0.455                # round 22 (T-D, measured down its middle line: gold at the hem for 0.59 of a pitch, then the first lapis band; the eighth lies right under the wrists): the bands begin with gold at the hem (they began with lapis, and under the forearms stood gold)
TD_LAPIS_SHARE = 0.455              # T-D: the lapis band's share of that pitch
TD_RISE_1, TD_RISE_2 = 0.42, 0.20    # T-D: the V's rise = R1 * d + R2 * d^2 / a  (d sideways from the middle, a the robe's half width)
log = {}

j, _ = load_glb(BASE + '/king_left1.glb')
z = np.load(WORK + '/prims_after_geom.npz')
prims = [{k: z[f'{k}_{i}'] for k in ('POSITION', 'NORMAL', 'TEXCOORD_0', 'TEXCOORD_1', 'TANGENT', 'I')} for i in range(6)]
g = np.load(WORK + '/geom.npz')
gold, robe = prims[0], prims[1]
s = float(g['scale'])


def empty_rect(occ):
    H, W = occ.shape
    h = np.zeros(W, int)
    best = (0, 0, 0, 0, 0)
    for y in range(H):
        h = np.where(occ[y], 0, h + 1)
        st = []
        for x in range(W + 1):
            cur = h[x] if x < W else 0
            start = x
            while st and st[-1][1] >= cur:
                sx, sh = st.pop()
                if sh * (x - sx) > best[0]:
                    best = (sh * (x - sx), sx, y - sh + 1, x - sx, sh)
                start = sx
            st.append((start, cur))
    return best[1:]


# ---- where the leaves go on the sheets ----
occ0 = ndi.binary_dilation(occupancy(prims, 'TEXCOORD_0', 1024), iterations=2)
x, y, w, h = empty_rect(occ0)
EW = 32                                                        # round 16: the eyes' place is the leaves' island's last 32 columns (of 1024)
assert w > 3 * EW and h >= 56, 'no room on the albedo sheet for the eyes'
w -= EW
EX, EY, EH = x + w, y, h
log['leaf_island_albedo_px'] = [int(v * 4) for v in (x, y, w, h)]
u0, v0, du, dv = (x + 1) / 1024, (y + 1) / 1024, (w - 2) / 1024, (h - 2) / 1024
# round 16: the eyes' balls take a place of their own on the albedo sheet (each ball held some 1,400 stretched texels: an iris drew as stripes)
log['eye_island_albedo_px'] = [int(v * 4) for v in (EX, EY, EW, EH)]
occ1 = ndi.binary_dilation(occupancy(prims, 'TEXCOORD_1', LRES), iterations=2)
cells = []
o = occ1.copy()
CW, CH = 20, 40
NLV = 4 * LEAVES_ROW                                         # the leaves' ids: two faces each
while len(cells) < NLV + 8:
    x, y, w, h = empty_rect(o)
    assert w >= CW and h >= CH, 'no room on the light sheets for the leaves'
    for cy in range(h // CH):
        for cx in range(w // CW):
            cells.append((x + cx * CW, y + cy * CH))
    o[y:y + h, x:x + w] = True
cells = cells[:NLV + 8]
log['leaf_light_cells'] = len(cells)

# ---- round 16 (T-D: a young smooth face; his: hard planes on the cheeks): the head's baked light lay on the light sheets in 196 small islands for the
# face's front alone, 14.5 mm to the texel, a triangle 0.13 of a texel: every texel lay on an island's edge and held light of some other place, and the
# cheeks, the nose's sides and the jaw stood in saw-toothed patches. The head's islands are laid as ONE chart on an empty place of the sheets (by the
# direction from the head's middle, flattened about its front), and their light is laid there anew from the old sheets, evened over the skin.
_P = gold['POSITION'].astype(np.float64)
_I = gold['I']
_bt, _cz = float(g['band_top']), float(g['cz'])
_t = _P[_I]
_hl = (_t[:, :, 1].min(1) > _bt - HEAD_CHART_DOWN19) & (_t[:, :, 1].max(1) < _bt - 0.02) & (np.abs(_t[:, :, 2] - _cz).max(1) < 0.25)
_lab = csgraph.connected_components(sparse.coo_matrix((np.ones(len(_I) * 3), (np.concatenate([_I[:, 0], _I[:, 1], _I[:, 2]]), np.concatenate([_I[:, 1], _I[:, 2], _I[:, 0]]))), shape=(len(_P), len(_P))), directed=False)[1]
_tl = _lab[_I[:, 0]]
_C = np.array([_P[np.unique(_I[_hl])][:, 0].mean(), _bt - 0.21, _cz])
_d = _P - (_C - np.array([HEAD_CHART_BEHIND, 0, 0]))            # seen from a point behind the head: every side of the head lies within a right angle of straight ahead, and no fold of the chart falls on the skin
_d /= np.maximum(np.linalg.norm(_d, axis=1, keepdims=True), 1e-9)
_th, _ph = np.arccos(np.clip(_d[:, 0], -1, 1)), np.arctan2(_d[:, 1], _d[:, 2])
_n_in, _n_all = np.bincount(_tl[_hl], minlength=_lab.max() + 1), np.bincount(_tl, minlength=_lab.max() + 1)
_thmax = np.zeros(_lab.max() + 1)
np.maximum.at(_thmax, _lab, _th)
_sumd = np.zeros((_lab.max() + 1, 3))
np.add.at(_sumd, _lab, _d)
_thc = np.arccos(np.clip(_sumd[:, 0] / np.maximum(np.linalg.norm(_sumd, axis=1), 1e-9), -1, 1))
_ok = (_n_in > 0) & (_n_in >= 0.6 * _n_all) & (_thc < HEAD_CHART_REACH) & (_thmax < 2.9)
head_chart_t = _ok[_tl]
head_chart_front_t = head_chart_t & (_t[:, :, 0].mean(1) > _C[0] - 0.08)      # the chart's light is laid by what is seen: the face, the sides, the ears (the back of the head lies under them on the chart and takes their light)
_cv = np.unique(_I[head_chart_t])
_uv = np.stack([_th * np.cos(_ph), _th * np.sin(_ph)], 1)
_lo, _hi = _uv[_cv].min(0), _uv[_cv].max(0)
o = ndi.binary_dilation(occupancy(prims, 'TEXCOORD_1', LRES, skip={0: head_chart_t}), iterations=2)     # the sheets' ground without the head's old islands, with only the cells the leaves, the discs and the fists took
for _x, _y in cells:
    o[max(_y - 2, 0):_y + CH + 2, max(_x - 2, 0):_x + CW + 2] = True
_o2 = o.copy()
for _ in range(12):                                            # the largest empty place that is not a thin strip
    HCX, HCY, HCW, HCH = empty_rect(_o2)
    if min(HCW, HCH) >= 44:
        break
    _o2[HCY:HCY + HCH, HCX:HCX + HCW] = True
assert max(HCW, HCH) >= 120 and min(HCW, HCH) >= 44, 'no room on the light sheets for the head\'s chart'
o[HCY:HCY + HCH, HCX:HCX + HCW] = True
head_chart_v, head_chart_P = _cv, _P[_cv]
head_chart_old_px = np.clip((gold['TEXCOORD_1'][_cv] * LRES).astype(int), 0, LRES - 1)
if HCH > HCW:                                                  # a tall place: the chart lies on its side
    _uv, _lo, _hi = _uv[:, ::-1], _lo[::-1], _hi[::-1]
gold['TEXCOORD_1'][_cv] = np.stack([(HCX + 3 + (_uv[_cv, 0] - _lo[0]) / (_hi[0] - _lo[0]) * (HCW - 6)) / LRES, (HCY + 3 + (_uv[_cv, 1] - _lo[1]) / (_hi[1] - _lo[1]) * (HCH - 6)) / LRES], 1).astype(gold['TEXCOORD_1'].dtype)
log['head_light_chart'] = {'triangles': int(head_chart_t.sum()), 'of_head_triangles': int(_hl.sum()), 'head_triangles_left_on_old_islands': int((_hl & ~head_chart_t).sum()), 'islands_joined': int(_ok.sum()), 'vertices': int(len(_cv)), 'rect_texels_x_y_w_h': [int(HCX), int(HCY), int(HCW), int(HCH)], 'metres_per_texel_about': [float(0.2 * (_hi[0] - _lo[0]) / (HCW - 6)), float(0.2 * (_hi[1] - _lo[1]) / (HCH - 6))]}
print('head light chart', log['head_light_chart'])

Luvw, Lid = g['Luvw'], g['Lid']
lu, lt, lprof = Luvw[:, 0], Luvw[:, 1], Luvw[:, 2]
side = Lid % 2
across = 0.5 + 0.5 * lu * lprof / 1.2                       # 0..1 across the leaf's own width
# On the albedo sheet a leaf takes a tile four texels by four that lies inside ONE cell of the kings' grain (the shared gold
# shader, src/world/gallery/kings/surface.ts, changes the gold's tone and roughness cell by cell, 900 and 240 cells across the
# sheet's UV: 4.55 and 17.07 texels). A leaf laid over many of those cells drew them as square patches, about 21 mm each, on its
# smooth metal; laid inside one cell it holds one tone. The four texels each way still carry the foot's soot, the rib and the rim.
GRAIN_FINE, GRAIN_COARSE = RES / 900.0, RES / 240.0
# round 12: the leaves, the discs and the fists each take a place of their own on that ground at the body's own texels to the metre (about 280): as
# four-texel tiles inside one cell of the grain they held one flat tone, smoother and cleaner than the body beside them. A leaf's two faces share its
# place (the outer face is laid last and holds it), and so do a disc's and a fist's two sides.
part = Lid // 2                                             # 0..9 the leaves, then the discs, then the fists
SLOT_W, SLOT_H = 126, 84
n_col = int((du * RES - 8) // SLOT_W)
n_parts = int(part.max()) + 1
assert n_col * int((dv * RES - 4) // SLOT_H) >= n_parts, 'no room on the strip for the leaves, the discs and the fists'
slot_x = int(u0 * RES) + 4 + (np.arange(n_parts) % n_col) * SLOT_W
slot_y = int(v0 * RES) + 2 + (np.arange(n_parts) // n_col) * SLOT_H
leaf_m = Lid < NLV
L_px = np.zeros((len(Lid), 2))
L_px[leaf_m, 0] = slot_x[part[leaf_m]] + 5 + (SLOT_W - 10) * np.clip(lt[leaf_m], 0, 1)
L_px[leaf_m, 1] = slot_y[part[leaf_m]] + 5 + (SLOT_H - 10) * np.clip(across[leaf_m], 0, 1)
disc_rr = np.zeros(len(Lid))                                # on a disc: how far out from its middle, of its radius
slot_log = {}
for p_ in np.unique(part[~leaf_m]):
    m_ = part == p_
    Q_ = g['LP'][m_].astype(np.float64)
    c_ = (Q_.min(0) + Q_.max(0)) / 2
    if Lid[m_][0] in (NLV, NLV + 2):                              # a disc: laid flat on its own plane
        Vt_ = np.linalg.svd(Q_ - Q_.mean(0), full_matrices=False)[2]
        a1, a2 = (Q_ - c_) @ Vt_[0], (Q_ - c_) @ Vt_[1]
        R_ = np.hypot(a1, a2).max()
        disc_rr[m_] = np.hypot(a1, a2) / R_
        sc_ = (SLOT_H - 8) / 2 / R_
    else:                                                   # a fist with its wrist band: as it is seen from his front
        q_ = (Q_ - c_)[:, [2, 1]]
        Vt_ = np.linalg.svd(q_ - q_.mean(0), full_matrices=False)[2]
        a1, a2 = q_ @ Vt_[0], q_ @ Vt_[1]
        a1, a2 = a1 - (a1.min() + a1.max()) / 2, a2 - (a2.min() + a2.max()) / 2
        sc_ = min((SLOT_W - 10) / 2 / np.abs(a1).max(), (SLOT_H - 10) / 2 / np.abs(a2).max())
    L_px[m_, 0] = slot_x[p_] + SLOT_W / 2 + sc_ * a1
    L_px[m_, 1] = slot_y[p_] + SLOT_H / 2 + sc_ * a2
    slot_log[int(p_)] = {'texels_per_metre': float(sc_)}
L_uv0 = (L_px + 0.5) / RES
log['leaf_slots'] = {'slot_px': [SLOT_W, SLOT_H], 'columns': n_col, 'parts': n_parts, 'leaf_texels_per_metre_along': (SLOT_W - 10) / float(np.ptp(g['LP'][Lid == 0][:, 1])), 'discs_and_fists': slot_log, 'grain_cell_texels': [GRAIN_FINE, GRAIN_COARSE]}
cell = np.array(cells)[Lid]
L_uv1 = np.stack([(cell[:, 0] + 3 + across * (CW - 6)) / LRES, (cell[:, 1] + 3 + (1 - lt) * (CH - 6)) / LRES], 1)

alb = np.asarray(Image.open(BASE + '/maps/king_left1_albedo.png').convert('RGB')).copy()
nrm = np.asarray(Image.open(BASE + '/maps/king_left1_normal.png').convert('RGB')).copy()
orm = np.asarray(Image.open(BASE + '/maps/king_left1_orm.png').convert('RGB')).copy()

# ---- the robe ----
others = occupancy(prims, 'TEXCOORD_0', RES, skip={1: np.ones(len(robe['I']), bool)})
rows, cols, val, exact = raster(robe['TEXCOORD_0'], robe['I'], robe['POSITION'], RES, expand=3.0, blocked=others)
old_a, old_o = alb[rows, cols].astype(float), orm[rows, cols].astype(float)
was_blue = old_a[:, 2] > old_a[:, 0]
band_gold = np.median(old_a[~was_blue], 0)
lapis = np.array(LAPIS_SRGB8, float)
lapis_orm, gold_orm = np.median(old_o[was_blue], 0), np.median(old_o[~was_blue], 0)
lapis_orm[1] = LAPIS_ROUGH8
lapis_orm[2] = LAPIS_METAL8
log['robe'] = {'texels': int(len(rows)), 'lapis_srgb8': lapis.tolist(), 'gold_srgb8': band_gold.tolist(), 'lapis_orm8': lapis_orm.tolist(), 'gold_orm8': gold_orm.tolist()}
P = val.astype(np.float64)
ybot = -2.8 + s * (float(g['robe_ybot']) + 2.8)
ytop = -2.8 + s * (float(g['robe_ytop']) + 2.8)
d = np.abs(P[:, 2] - float(g['cz']))
mid = np.abs(robe['POSITION'][:, 1] - (ybot + ytop) / 2) < 0.1
a_half = np.abs(robe['POSITION'][mid, 2] - float(g['cz'])).max()
pitch = TD_PITCH_OVER_HEIGHT * HEIGHT
rise = TD_RISE_1 * d + TD_RISE_2 * d * d / a_half
q = (P[:, 1] - rise - ybot) / pitch + WRAP22_PHASE
f = q - np.floor(q)
blue = f < TD_LAPIS_SHARE
edge_m = np.minimum(np.minimum(f, np.abs(f - TD_LAPIS_SHARE)), 1 - f) * pitch
log['robe'].update({'pitch_m': pitch, 'lapis_share': TD_LAPIS_SHARE, 'half_width_m': float(a_half), 'bands_hem_to_top': float((ytop - ybot) / pitch)})
n1 = waves(P, 11, n=18, lo=0.015, hi=0.09)
n2 = waves(P, 12, n=12, lo=0.10, hi=0.5)
rng = np.random.default_rng(5)
fleck = rng.random(len(P)) < LAPIS_FLECK21
wire = edge_m < 0.0035
a_new = np.where(blue[:, None], lapis[None] * (1 + 0.12 * n1 + 0.10 * n2)[:, None], band_gold[None] * (1 + 0.05 * n1 + 0.07 * n2)[:, None])
a_new[~blue] *= (np.array(GOLD_TINT) * np.array(ROBE_GOLD_DEEPER))[None]
a_new[blue & fleck] = band_gold * 0.9
a_new[blue & wire] *= 0.55                                   # the stone sits a hair below the wire: a dark line on its side
a_new[~blue & wire] *= 1.10                                  # the wire's worn edge
o_new = np.where(blue[:, None], lapis_orm[None], gold_orm[None]).astype(float)
o_new[:, 1] += np.where(blue, 14 * n1, 10 * n2)
o_new[blue & wire, 0] *= 0.6
o_new[blue & fleck] = gold_orm
alb[rows, cols] = np.clip(a_new, 0, 255).astype(np.uint8)
orm[rows, cols] = np.clip(o_new, 0, 255).astype(np.uint8)
# the gold bands stand a little proud of the stone, flat on top with a bevel at each edge (T-D: each band takes a line of light
# at its lip). The robe's frame is tangent = level round the body, bitangent = up (shape_king1.py), so the slope is written straight.
bev = BEVEL_MM / 1000 / pitch                                  # the bevel's width as a share of the pitch
slope = BAND_PROUD_MM / BEVEL_MM                               # metres up per metre across the bevel
hq = np.where(~blue & (f < TD_LAPIS_SHARE + bev), slope, 0.0) - np.where(~blue & (f > 1 - bev), slope, 0.0)   # dh/d(height along the band's normal)
thn = np.arctan2(P[:, 2] - float(g['cz']), P[:, 0] - np.median(P[:, 0]))
sgn = np.sign(P[:, 2] - float(g['cz']))
rise_d = TD_RISE_1 + 2 * TD_RISE_2 * d / a_half
nt = np.stack([-hq * rise_d * sgn * np.cos(thn), -hq, np.ones(len(P))], 1)
nt[:, :2] += (0.035 * np.stack([waves(P, 41, n=10, lo=0.006, hi=0.02), waves(P, 42, n=10, lo=0.006, hi=0.02)], 1)) * blue[:, None]   # the stone's fine pits
nt /= np.linalg.norm(nt, axis=1, keepdims=True)
nrm[rows, cols] = np.clip(np.round((nt * 0.5 + 0.5) * 255), 0, 255).astype(np.uint8)
log['robe'].update({'band_proud_mm': BAND_PROUD_MM, 'bevel_mm': BEVEL_MM})

# ---- the gold: age ----
G = gold['POSITION']
first, wid = weld(G)
Wt = wid[gold['I']]
nw = len(first)
Pw = G[first]
e = np.unique(np.concatenate([Wt[:, [0, 1]], Wt[:, [1, 2]], Wt[:, [2, 0]], Wt[:, [1, 0]], Wt[:, [2, 1]], Wt[:, [0, 2]]]), axis=0)
deg = np.maximum(np.bincount(e[:, 0], minlength=nw), 1).astype(float)
Nw = np.zeros((nw, 3))
fn = np.cross(G[gold['I'][:, 1]] - G[gold['I'][:, 0]], G[gold['I'][:, 2]] - G[gold['I'][:, 0]])
for k in range(3):
    np.add.at(Nw, Wt[:, k], fn)
Nw /= np.maximum(np.linalg.norm(Nw, axis=1, keepdims=True), 1e-12)
el = np.linalg.norm(Pw[e[:, 0]] - Pw[e[:, 1]], axis=1)
elm = np.maximum(np.bincount(e[:, 0], weights=el, minlength=nw) / deg, 1e-5)


def avg(V):
    return np.stack([np.bincount(e[:, 0], weights=V[e[:, 1], k], minlength=nw) for k in range(V.shape[1])], 1) / deg[:, None]


S = Pw.copy()
cav = np.zeros(nw)
for it in range(8):
    S = avg(S)
    if it in (0, 3, 7):
        cav += ((S - Pw) * Nw).sum(1) / elm / (it + 1) ** 0.5
for _ in range(4):
    cav = 0.5 * cav + 0.5 * avg(cav[:, None])[:, 0]
cav /= np.percentile(np.abs(cav), 93)
cav = np.clip(cav, -1, 1)[wid]
# round 15: the wide hollows (under the collar, between the arms, by the neck): how much other skin stands near a point held off the skin
_tp, _ta = [], []
for d_ in prims[:5]:
    T_ = d_['POSITION'][d_['I']].astype(np.float64)
    _tp.append(T_); _ta.append(0.5 * np.linalg.norm(np.cross(T_[:, 1] - T_[:, 0], T_[:, 2] - T_[:, 0]), axis=1))
_tp, _ta = np.concatenate(_tp), np.concatenate(_ta)
_rng = np.random.default_rng(15)
_n_s = 400000
_pick = _rng.choice(len(_ta), _n_s, p=_ta / _ta.sum())
_bc = _rng.dirichlet((1, 1, 1), _n_s)
_cloud = (_tp[_pick] * _bc[:, :, None]).sum(1)
_cnt = cKDTree(_cloud).query_ball_point(Pw + HOLLOW_PROBE * Nw, HOLLOW_R, return_length=True)
hollow_w = np.clip(_cnt / (_n_s / _ta.sum() * np.pi * HOLLOW_R ** 2 * 1.2), 0, 1)
for _ in range(3):
    hollow_w = 0.5 * hollow_w + 0.5 * avg(hollow_w[:, None])[:, 0]
log['hollows'] = {'probe_m': HOLLOW_PROBE, 'radius_m': HOLLOW_R, 'share_of_vertices_over_half': float((hollow_w > 0.5).mean()), 'mean': float(hollow_w.mean())}
rows, cols, val, exact = raster(gold['TEXCOORD_0'], gold['I'], np.concatenate([G, cav[:, None], gold['NORMAL'], gold['TANGENT']], 1), RES, expand=0.0)
Pg, c = val[:, :3].astype(np.float64), val[:, 3].astype(np.float64)
metal = orm[rows, cols, 2] > 150
# the head is all gold, as T-D's: the old map's painted brows, lash lines, lips and nostrils (texels that are not metal) drew as dark specks
head_t = (Pg[:, 1] > float(g['band_top']) - 0.40) & (Pg[:, 1] < float(g['band_top']) - 0.02) & (np.abs(Pg[:, 2] - float(g['cz'])) < 0.25)
paint_t = head_t & ~metal
log['face'] = {'head_texels': int(head_t.sum()), 'painted_texels_made_gold': int(paint_t.sum()), 'painted_median_srgb8': (np.median(alb[rows[paint_t], cols[paint_t]], 0).tolist() if paint_t.any() else None)}
alb[rows[paint_t], cols[paint_t]] = np.median(alb[rows[metal], cols[metal]], 0).astype(np.uint8)
orm[rows[paint_t], cols[paint_t]] = np.median(orm[rows[metal], cols[metal]], 0).astype(np.uint8)
nrm[rows[paint_t], cols[paint_t]] = (128, 128, 255)
metal = metal | paint_t
# round 16 (T-D: a smooth neck; his: thick and knotted with lumps, dark): the neck's texels kept the old map's paint (not metal, in patches), its
# occlusion (0.4 of the cheek's) and its relief. The neck is the head's gold: metal, even, with the head's own occlusion.
neck_t = (Pg[:, 1] > float(g['band_top']) - 0.53) & (Pg[:, 1] <= float(g['band_top']) - 0.38) & (np.abs(Pg[:, 2] - float(g['cz'])) < 0.22)
paint_n = neck_t & ~metal
log['neck'] = {'texels': int(neck_t.sum()), 'painted_texels_made_gold': int(paint_n.sum()), 'occlusion8_before_mean': float(orm[rows[neck_t], cols[neck_t], 0].mean()), 'metal8_before_std': float(orm[rows[neck_t], cols[neck_t], 2].std())}
alb[rows[paint_n], cols[paint_n]] = np.median(alb[rows[metal], cols[metal]], 0).astype(np.uint8)
orm[rows[paint_n], cols[paint_n]] = np.median(orm[rows[metal], cols[metal]], 0).astype(np.uint8)
nrm[rows[neck_t], cols[neck_t]] = (128, 128, 255)
metal = metal | paint_n
arm_w = np.clip((np.abs(Pg[:, 2] - float(g['cz'])) - 0.31) / 0.05, 0, 1) * np.clip((-0.30 - Pg[:, 1]) / 0.12, 0, 1) * np.clip((Pg[:, 1] + 1.20) / 0.10, 0, 1)     # round 13: the upper arms, where the old map is drawn out lengthwise as streaks
c = c * (1 - 0.7 * arm_w)
cp, cn = np.clip(c, 0, 1), np.clip(-c, 0, 1)
tone = waves(Pg, 21, n=14, lo=0.18, hi=0.9)
grain = waves(Pg, 22, n=16, lo=0.02, hi=0.10)
a = alb[rows, cols].astype(float)
a = np.where(metal[:, None], np.median(a[metal], 0)[None] + BODY_EVEN * (a - np.median(a[metal], 0)[None]), a)     # round 12: the old map's own light and dark patches are drawn in toward the gold's middle tone (brown patches, streaks on the near upper arm)
a = np.where(metal[:, None], np.median(a[metal], 0)[None] + (1 - (1 - ARM_EVEN) * arm_w[:, None]) * (a - np.median(a[metal], 0)[None]), a)
# round 14: the face is modelled anew, and the old map still held the old face (its light and dark, its relief, its shade: the fold by the nose, the old
# lips, a pale plate on the cheek); on the head the old map's tone, roughness, shade and relief are drawn in toward plain gold
a = np.where((metal & head_t)[:, None], np.median(a[metal], 0)[None] + HEAD_EVEN * (a - np.median(a[metal], 0)[None]), a)
brown = np.array([112.0, 74.0, 34.0])
patch = np.clip(waves(Pg, 23, n=12, lo=0.07, hi=0.30) * 1.6 - 0.25, 0, 1)                 # tarnish in slow patches
k_dark = np.clip(RECESS_DARK * cp ** 0.8 + PATCH_DARK * patch, 0, 0.88)
k_dark = np.where(head_t, np.minimum(k_dark, FACE_CREASE_CAP), k_dark)
a_new = a * (1 - k_dark[:, None]) + brown[None] * k_dark[:, None] * 0.75
a_new *= (1 + 0.04 * tone + 0.012 * grain + WEAR_BRIGHT * cn)[:, None]
# round 11 (T-D: polished, darker in the recesses, fine scratches, wear on the high points): fine scratches laid by each texel's place, in a few
# directions, each a thin bright or dull hair; the high points are rubbed brighter and smoother
def scratch_field(P_):
    rng_s = np.random.default_rng(57)
    scr_ = np.zeros(len(P_))
    for _ in range(SCRATCH_SETS):
        d1 = rng_s.normal(size=3)
        d1 /= np.linalg.norm(d1)
        d2 = np.cross(d1, rng_s.normal(size=3))
        d2 /= np.linalg.norm(d2)
        u1, u2 = P_ @ d1, P_ @ d2
        line = np.floor(u2 / SCRATCH_PITCH)
        hsh = np.modf(np.sin(line * 12.9898 + _ * 7.1) * 43758.5453)[0]
        onl = (np.abs(hsh) < 0.16) * np.exp(-0.5 * (((u2 / SCRATCH_PITCH) % 1.0 - 0.5) / 0.11) ** 2)       # one line in six carries a scratch
        seg = np.sin(u1 / (0.05 + 0.10 * np.abs(hsh)) + 40 * hsh) > 0.2                                        # broken along its length
        scr_ += onl * seg * np.sign(hsh + 0.07)
    return np.clip(scr_, -1, 1)


hollow = hollow_w[cKDTree(Pw).query(Pg)[1]]
a_new = a_new * (1 - HOLLOW_DARK * hollow[:, None]) + np.array(BRONZE_SRGB8)[None] * HOLLOW_DARK * hollow[:, None]
scr = scratch_field(Pg)
a_new *= (1 + SCRATCH_TONE * scr)[:, None]
a_new *= np.array(GOLD_TINT)[None]
o = orm[rows, cols].astype(float)
o_new = o.copy()
o_new[:, 1] = np.where(metal, np.median(o[metal, 1]) + (1 - (1 - ARM_EVEN) * arm_w) * (o_new[:, 1] - np.median(o[metal, 1])), o_new[:, 1])
o_new[:, 0] *= 1 - np.where(head_t, 0.15, 0.40) * cp
o_new[head_t, 0] = 238 - 70 * cp[head_t]
o_new[:, 1] = np.where(metal & head_t, np.median(o[metal, 1]) + HEAD_EVEN * (o_new[:, 1] - np.median(o[metal, 1])), o_new[:, 1])
o_new[:, 1] += GOLD_ROUGH_ADD8 + 255 * (0.22 * cp - 0.09 * cn + 0.02 * tone + 0.008 * grain + 0.02 * patch + SCRATCH_ROUGH * np.abs(scr))
# hammered and worn (T-D, round 10: the gold was one smooth gloss): shallow dishes side by side, each a hammer's blow, laid by each texel's place on the
# figure; the ridges between them are rubbed bright and the dishes' floors are a little duller and darker
rng_h = np.random.default_rng(31)
cell_h = np.floor(Pg / HAMMER_PITCH).astype(np.int64)
key_h = cell_h[:, 0] * 73856093 ^ cell_h[:, 1] * 19349663 ^ cell_h[:, 2] * 83492791
ord_h = rng_h.permutation(len(Pg))
blows = Pg[ord_h[np.unique(key_h[ord_h], return_index=True)[1]]]
tree_h = cKDTree(blows)


def dish(Q):
    return np.clip(1 - (tree_h.query(Q)[0] / HAMMER_R) ** 2, 0, 1)


Ng = val[:, 4:7].astype(np.float64)
Ng /= np.maximum(np.linalg.norm(Ng, axis=1, keepdims=True), 1e-9)
Tg = val[:, 7:10].astype(np.float64)
Tg -= (Tg * Ng).sum(1, keepdims=True) * Ng
Tg /= np.maximum(np.linalg.norm(Tg, axis=1, keepdims=True), 1e-9)
Bg = np.cross(Ng, Tg) * np.sign(val[:, 10:11].astype(np.float64))
# round 18: which way the sheet's rows and columns run against the tangent and the bitangent (for relief written straight into the map)
_Pi = np.full((RES, RES, 3), np.nan, np.float32); _Pi[rows, cols] = Pg
_dr, _dc = _Pi[np.minimum(rows + 1, RES - 1), cols] - Pg, _Pi[rows, np.minimum(cols + 1, RES - 1)] - Pg
_okr, _okc = np.isfinite(_dr[:, 0]) & (np.linalg.norm(_dr, axis=1) < 0.01), np.isfinite(_dc[:, 0]) & (np.linalg.norm(_dc, axis=1) < 0.01)
_sr, _sc = (_dr * Bg).sum(1)[_okr], (_dc * Tg).sum(1)[_okc]
UV_SGN_V, UV_SGN_U = float(np.sign(np.median(_sr))), float(np.sign(np.median(_sc)))
log['map_axes'] = {'row_along_bitangent': UV_SGN_V, 'col_along_tangent': UV_SGN_U, 'share_rows_agree': float((np.sign(_sr) == UV_SGN_V).mean()), 'share_cols_agree': float((np.sign(_sc) == UV_SGN_U).mean())}
print('map axes', log['map_axes'])
del _Pi, _dr, _dc
eps_h = 0.0015
h0 = dish(Pg)
k_h = HAMMER_DEPTH / eps_h * np.where(head_t | neck_t, HAMMER_ON_FACE, 1.0)      # round 16: the neck is planished as fine as the face (the blows stood on it as knots)
sT, sB = k_h * (dish(Pg + eps_h * Tg) - h0), k_h * (dish(Pg + eps_h * Bg) - h0)      # a dish is a hollow: its floor lies lower, so the normal leans toward the blow's middle
_fc23 = head_t | neck_t
if _fc23.any():                                                                # round 23: the face and the neck carry their own, far finer blows
    _fp, _fr, _fd, _ft = FACE_HAMMER23
    _Pf = Pg[_fc23]
    _cf = np.floor(_Pf / _fp).astype(np.int64)
    _kf = _cf[:, 0] * 73856093 ^ _cf[:, 1] * 19349663 ^ _cf[:, 2] * 83492791
    _of = np.random.default_rng(37).permutation(len(_Pf))
    _tf = cKDTree(_Pf[_of[np.unique(_kf[_of], return_index=True)[1]]])
    _df = lambda Q: np.clip(1 - (_tf.query(Q)[0] / _fr) ** 2, 0, 1)
    _ef = 0.0008
    _h0f = _df(_Pf)
    sT[_fc23], sB[_fc23] = _fd / _ef * (_df(_Pf + _ef * Tg[_fc23]) - _h0f), _fd / _ef * (_df(_Pf + _ef * Bg[_fc23]) - _h0f)
    _wf = 0.35 + _ft * (np.clip(1 - _h0f, 0, 1) ** 2 - 0.35)                   # the ridges' tone and smoothness, a share of the body's
    h0[_fc23] = 1 - np.sqrt(np.clip(_wf, 0, 1))
    log['face_hammer_r23'] = {'texels': int(_fc23.sum()), 'blows': int(_tf.n), 'pitch_m': _fp, 'dish_radius_m': _fr, 'depth_m': _fd, 'steepest_deg': float(np.degrees(np.arctan(2 * _fd / _fr)))}
nb = nrm[rows, cols].astype(np.float64) / 127.5 - 1
nb[:, :2] *= (1 - ARM_FLAT * arm_w)[:, None]
nb[:, :2] *= (1 - HEAD_FLAT * head_t)[:, None]
nb[:, 0] += sT
nb[:, 1] += sB
nb /= np.maximum(np.linalg.norm(nb, axis=1, keepdims=True), 1e-9)
nrm[rows[metal], cols[metal]] = np.clip(nb[metal] * 127.5 + 127.5, 0, 255).astype(np.uint8)
worn = np.clip(1 - h0, 0, 1) ** 2                                             # 1 on the ridges between the blows
a_new *= (1 + HAMMER_TONE * (worn - 0.35))[:, None]
o_new[:, 1] += 255 * HAMMER_ROUGH * (0.35 - worn)
# round 15: fine pits, far apart (T-D), each a small dark hollow with a rough floor
cell_p = np.floor(Pg / PIT_CELL).astype(np.int64)
key_p = cell_p[:, 0] * 73856093 ^ cell_p[:, 1] * 19349663 ^ cell_p[:, 2] * 83492791
ord_p = np.random.default_rng(37).permutation(len(Pg))
pits_at = Pg[ord_p[np.unique(key_p[ord_p], return_index=True)[1]]]
pits_at = pits_at[np.random.default_rng(38).random(len(pits_at)) < 0.55]
tree_p = cKDTree(pits_at)
def pit(Q):
    return np.clip(1 - (tree_p.query(Q)[0] / PIT_R) ** 2, 0, 1)
p0 = pit(Pg)
k_p = PIT_DEPTH / eps_h * np.where(head_t | neck_t, PIT_ON_FACE, 1.0)
nb2 = nrm[rows, cols].astype(np.float64) / 127.5 - 1
nb2[:, 0] += k_p * (pit(Pg + eps_h * Tg) - p0)
nb2[:, 1] += k_p * (pit(Pg + eps_h * Bg) - p0)
nb2 /= np.maximum(np.linalg.norm(nb2, axis=1, keepdims=True), 1e-9)
nrm[rows[metal], cols[metal]] = np.clip(nb2[metal] * 127.5 + 127.5, 0, 255).astype(np.uint8)
a_new *= (1 - PIT_DARK * p0 * np.where(head_t, PIT_ON_FACE, 1.0))[:, None]
o_new[:, 1] += 255 * (PIT_ROUGH * p0 + HOLLOW_ROUGH * hollow)
o_new[:, 0] *= 1 - HOLLOW_AO * hollow
o_new[neck_t, 0] = (232 - 70 * cp[neck_t]) * (1 - HOLLOW_AO * hollow[neck_t])
o_new[neck_t, 2] = np.median(o[metal, 2])
log['pits'] = {'pits': int(len(pits_at)), 'cell_m': PIT_CELL, 'radius_m': PIT_R, 'depth_m': PIT_DEPTH}
log['hammer'] = {'blows': int(len(blows)), 'pitch_m': HAMMER_PITCH, 'dish_radius_m': HAMMER_R, 'depth_m': HAMMER_DEPTH, 'on_face': HAMMER_ON_FACE, 'steepest_deg': float(np.degrees(np.arctan(2 * HAMMER_DEPTH / HAMMER_R)))}
# round 11: the brow's cut line reads dark from far off (T-D: a cut brow line)
bz_, bdy_, eh_ = g['brow_z'] * s, g['brow_dy'] * s, g['eye_half'] * s
e5 = prims[5]['POSITION'].astype(np.float64).copy()
# round 13: the eyes were moved to T-D's row and made longer (shape_king1.py); the old iris discs, which only mark where each eye lies, stayed at the
# old row, so the brow's line was laid 64 mm too high and no eye's ball was found. Each mark is set on its eye's own middle as built.
for e_ in json.load(open(WORK + '/geom_log.json'))['eyes']:
    me5 = np.sign(e5[:, 2] - float(g['cz'])) == e_['side']
    e5[me5, 1:] += np.array(e_['middle'][1:]) - e5[me5, 1:].mean(0)
brow_w = np.zeros(len(Pg))
for sgn in (-1, 1):
    ecm = e5[np.sign(e5[:, 2] - float(g['cz'])) == sgn].mean(0)
    zr = sgn * (Pg[:, 2] - ecm[2])
    dyb = Pg[:, 1] - (ecm[1] + np.interp(zr, bz_, bdy_))
    ends = np.clip((zr - bz_[0] + 0.012 * s) / (0.016 * s), 0, 1) * np.clip((bz_[-1] + 0.01 * s - zr) / (0.03 * s), 0, 1)
    brow_w = np.maximum(brow_w, np.exp(-0.5 * ((dyb + 0.0060 * s) / (0.0042 * s)) ** 2) * ends * head_t * (Pg[:, 0] > ecm[0] - 0.02 * s))
a_new = a_new * (1 - BROW_LINE * brow_w[:, None]) + brown[None] * 0.55 * BROW_LINE * brow_w[:, None]
o_new[:, 1] += 40 * brow_w
# round 18 (T-D: almond eyes under lids with a dark painted outline): the lids cover the ball's rim now, so the outline is laid on the skin itself, round
# the opening the lids leave (shape_king1.py: the upper lid dropped, the lower raised), as dark paint
eye_ln18 = np.zeros(len(Pg))
_e18 = json.load(open(WORK + '/geom_log.json'))
for e_ in _e18['eyes']:
    ecm = np.array(e_['middle'])
    _top18, _bot18 = e_['half_height_m'] - _e18['eyes_r17']['lid_drop_m'], -e_['half_height_m'] + _e18['eyes_r17']['lower_up_m']
    _zr18 = np.abs(Pg[:, 2] - ecm[2]) / (e_['half_width_m'] * EYE_LINE_LONG18)
    _b18 = 0.5 * (_top18 - _bot18) * np.clip(1 - _zr18 ** 2, 0, 1) ** 0.7
    _d18 = np.abs(Pg[:, 1] - ecm[1] - 0.5 * (_top18 + _bot18)) - _b18
    eye_ln18 = np.maximum(eye_ln18, np.exp(-0.5 * (_d18 / EYE_LINE_HALF18) ** 2) * np.clip((1.12 - _zr18) / 0.12, 0, 1) * head_t * (Pg[:, 0] > ecm[0] - 0.02 * s))
eye_ln18 *= EYE_LINE18
a_new = a_new * (1 - eye_ln18[:, None]) + brown[None] * LID_PAINT_TONE18 * eye_ln18[:, None]
o_new[:, 1] = o_new[:, 1] * (1 - eye_ln18) + LID_PAINT_ROUGH8 * eye_ln18
o_new[:, 2] = o_new[:, 2] * (1 - eye_ln18) + LID_PAINT_METAL8 * eye_ln18
log['eye_outline_texels'] = int((eye_ln18 > 0.4).sum())
log['brow_line_texels'] = int((brow_w > 0.5).sum())
alb[rows[metal], cols[metal]] = np.clip(a_new[metal], 0, 255).astype(np.uint8)
orm[rows[metal], cols[metal]] = np.clip(o_new[metal], 0, 255).astype(np.uint8)
gold_srgb = np.median(a[metal], 0)
rows_gold, cols_gold, metal_gold = rows, cols, metal
# round 19 (the dark slot with saw teeth at the lips, the ragged marks at the nostrils and the lids): the gold's texels are laid with no margin, so at
# each island's edge on the head the picture is read half from bare ground beside it (the old map's mouth and paint). The ground within
# HEAD_EDGE_FILL19 texels of the head's and the neck's gold, where no triangle of any part lies, takes the nearest gold texel's colour, finish and relief.
_hs19 = metal & (head_t | neck_t)
_r0, _r1, _c0, _c1 = max(rows[_hs19].min() - 8, 0), min(rows[_hs19].max() + 9, RES), max(cols[_hs19].min() - 8, 0), min(cols[_hs19].max() + 9, RES)
_hm19 = np.zeros((RES, RES), bool); _hm19[rows[_hs19], cols[_hs19]] = True
_cov19 = occupancy(prims, 'TEXCOORD_0', RES, skip={0: np.ones(len(gold['I']), bool)}); _cov19[rows, cols] = True
_d19, _ix19 = ndi.distance_transform_edt(~_hm19[_r0:_r1, _c0:_c1], return_indices=True)
_f19 = (_d19 > 0) & (_d19 <= HEAD_EDGE_FILL19) & ~_cov19[_r0:_r1, _c0:_c1]
_fr, _fc = np.nonzero(_f19)
for _im19 in (alb, orm, nrm):
    _im19[_fr + _r0, _fc + _c0] = _im19[_ix19[0][_fr, _fc] + _r0, _ix19[1][_fr, _fc] + _c0]
log['head_edge_fill_r19'] = {'texels': int(len(_fr)), 'reach_texels': HEAD_EDGE_FILL19}
print('head edge fill', log['head_edge_fill_r19'])
# the face is all gold, as T-D's: the painted eyes go (the lashes' strips are taken off in shape_king1.py)
er, ec, ev, _ = raster(prims[5]['TEXCOORD_0'], prims[5]['I'], e5.astype(np.float32), RES, expand=2.0)
# each eye is a ball (a small part of the gold figure) with a disc before it (the old iris): the disc drew darker and matt and read as an open eye's iris.
# Ball and disc are one gold lid now, with one soft brown line across where the lids meet.
gw_ = wid[gold['I']]
labw = components(gw_, len(first))
tlab = labw[gw_[:, 0]]
ball_t = np.zeros(len(gold['I']), bool)
eye_c = {}
for sgn in (-1, 1):
    me = np.sign(e5[:, 2] - float(g['cz'])) == sgn
    eye_c[sgn] = e5[me].mean(0)
    near_e = np.linalg.norm(G[gold['I']] - eye_c[sgn][None, None], axis=2).max(1) < 0.09       # round 13: the eyes are longer (0.06 m missed the ball's ends, so no eye was painted)
    for l_ in np.unique(tlab[near_e]):
        if (tlab == l_).sum() < 400 and near_e[tlab == l_].all():
            ball_t |= tlab == l_
_ex, _ey, _ew, _eh = [v * 4 + (8 if i < 2 else -16) for i, v in enumerate((EX, EY, EW, EH))]
_side_by = _ew > 2.5 * _eh
_bw, _bh = (_ew // 2, _eh) if _side_by else (_ew, _eh // 2)
log['eye_island'] = []
for _k, sgn in enumerate((-1, 1)):
    _bt = ball_t & (np.sign(G[gold['I']][:, :, 2].mean(1) - float(g['cz'])) == sgn)
    _bv = np.unique(gold['I'][_bt])
    assert not np.isin(_bv, gold['I'][~ball_t]).any(), 'an eye ball shares corners with the skin'
    _z0, _z1, _y0, _y1 = G[_bv, 2].min(), G[_bv, 2].max(), G[_bv, 1].min(), G[_bv, 1].max()
    _s = min((_bw - 12) / (_z1 - _z0), (_bh - 12) / (_y1 - _y0), 2600.0)                     # texels a metre, the same both ways
    _bx, _by = _ex + (_k * _bw if _side_by else 0), _ey + (0 if _side_by else _k * _bh)
    gold['TEXCOORD_0'][_bv] = np.stack([(_bx + 6 + (G[_bv, 2] - _z0) * _s) / RES, (_by + 6 + (_y1 - G[_bv, 1]) * _s) / RES], 1).astype(gold['TEXCOORD_0'].dtype)
    log['eye_island'].append({'side': int(sgn), 'corners': int(len(_bv)), 'mm_a_texel': float(1000 / _s), 'box_px': [int(_bx), int(_by), int(_bw), int(_bh)]})
blr, blc, blv, _ = raster(gold['TEXCOORD_0'], gold['I'][ball_t], G.astype(np.float32), RES, expand=2.0)
er, ec, ev = np.concatenate([er, blr]), np.concatenate([ec, blc]), np.concatenate([ev[:, :3], blv[:, :3]])
alb[er, ec] = np.clip(gold_srgb * np.array(GOLD_TINT), 0, 255).astype(np.uint8)
orm[er, ec] = np.clip(np.median(o[metal], 0) + np.array([0, GOLD_ROUGH_ADD8 + EYE_ROUGHER8, 0]), 0, 255).astype(np.uint8)
orm[er, ec, 0] = EYE_AO8
nrm[er, ec] = (128, 128, 255)
for sgn in (-1, 1):
    me = np.sign(ev[:, 2] - float(g['cz'])) == sgn
    if me.sum() > 10:
        wl = np.exp(-0.5 * ((ev[me, 1] - (eye_c[sgn][1] - LID_LINE_DOWN)) / LID_LINE_HALF) ** 2) * LID_LINE
        alb[er[me], ec[me]] = np.clip(alb[er[me], ec[me]] * (1 - wl[:, None]) + brown[None] * 0.75 * wl[:, None], 0, 255).astype(np.uint8)
# round 12 (T-D: large lidded eyes with a dark line round them; "give the eyes an iris and a lid line"): the ball is measured where it lies; the upper
# lid (shape_king1.py raises it over the ball above LID_AT) stays gold, a dark line runs along its edge and round the eye, and an iris of dark bronze
# with a darker middle looks out from under it
log['eyes_paint'] = []
for sgn in (-1, 1):
    me = np.sign(ev[:, 2] - float(g['cz'])) == sgn
    mb_ = np.sign(blv[:, 2] - float(g['cz'])) == sgn
    if me.sum() > 10 and mb_.sum() > 10:
        yc_, hh_ = (blv[mb_, 1].min() + blv[mb_, 1].max()) / 2, np.ptp(blv[mb_, 1]) / 2
        zc_, hw_ = (blv[mb_, 2].min() + blv[mb_, 2].max()) / 2, np.ptp(blv[mb_, 2]) / 2
        vy_ = (ev[me, 1] - yc_) / hh_
        el_ = np.hypot(vy_, (ev[me, 2] - zc_) / hw_)
        r_ir = np.hypot(ev[me, 1] - (yc_ + IRIS_DOWN * hh_), ev[me, 2] - (zc_ + sgn * IRIS_OUT)) / (IRIS_R * hh_)
        under = 1 - np.clip((vy_ - (LID_AT - 0.06)) / 0.06, 0, 1)
        w_ir = np.clip((1.0 - r_ir) / 0.08, 0, 1) * under * IRIS_DARK
        w_pu = np.clip((0.36 - r_ir) / 0.06, 0, 1) * under * PUPIL_DARK
        c_ = alb[er[me], ec[me]].astype(np.float64)
        w_pl = EYE_PALE * under * np.clip((1.0 - el_) / 0.2, 0, 1)
        c_ = c_ * (1 - w_pl[:, None]) + np.array(EYE_PALE_SRGB8)[None] * w_pl[:, None]
        c_ = c_ * (1 - w_ir[:, None]) + np.array(IRIS_SRGB8)[None] * w_ir[:, None]
        c_ = c_ * (1 - w_pu[:, None]) + brown[None] * 0.30 * w_pu[:, None]
        w_rg = IRIS_RING * under * np.exp(-0.5 * ((r_ir - 1.0) / 0.075) ** 2)      # round 16 (T-D: a carved iris): the iris's cut outline
        c_ = c_ * (1 - w_rg[:, None]) + brown[None] * 0.40 * w_rg[:, None]
        w_ln = np.exp(-0.5 * ((vy_ - LID_AT) / 0.09) ** 2) * LID_EDGE_LINE
        we = np.clip((el_ - 0.86) / 0.14, 0, 1) ** 1.4 * EYE_EDGE
        w_d = np.clip(np.maximum(w_ln, we), 0, 1)
        c_ = c_ * (1 - w_d[:, None]) + brown[None] * LID_PAINT_TONE18 * w_d[:, None]
        alb[er[me], ec[me]] = np.clip(c_, 0, 255).astype(np.uint8)
        o_ = orm[er[me], ec[me]].astype(np.float64)
        o_[:, 1] = o_[:, 1] * (1 - w_pl) + EYE_ROUGH8 * w_pl
        o_[:, 2] = o_[:, 2] * (1 - w_pl) + EYE_METAL8 * w_pl
        o_[:, 1] = o_[:, 1] * (1 - w_ir) + IRIS_ROUGH8 * w_ir
        o_[:, 0] *= 1 - 0.5 * w_rg
        o_[:, 1] = o_[:, 1] * (1 - w_d) + LID_PAINT_ROUGH8 * w_d       # round 18 (T-D: a dark painted outline): the line is paint, not dark metal
        o_[:, 2] = o_[:, 2] * (1 - w_d) + LID_PAINT_METAL8 * w_d
        orm[er[me], ec[me]] = np.clip(o_, 0, 255).astype(np.uint8)
        log['eyes_paint'].append({'side': int(sgn), 'middle_y_z': [float(yc_), float(zc_)], 'half_height_m': float(hh_), 'half_width_m': float(hw_), 'iris_texels': int((w_ir > 0.5).sum()), 'lid_line_texels': int((w_ln > 0.4).sum())})
log['eye_ball_triangles'] = int(ball_t.sum())
log['eye_texels_made_gold'] = int(len(er))
gold_orm_med = np.median(o[metal], 0)
log['gold'] = {'texels_aged': int(metal.sum()), 'median_srgb8_before': gold_srgb.tolist(), 'median_orm8_before': gold_orm_med.tolist(),
               'crease_share(cav>0.5)': float((cp[metal] > 0.5).mean()), 'median_srgb8_after': np.median(alb[rows[metal], cols[metal]], 0).tolist()}

# ---- the leaves' own island ----
LA = np.concatenate([np.stack([lu * lprof / 1.2, lt, lprof, side.astype(float), (Lid // 2).astype(float), disc_rr], 1), g['LP'], g['LN'], g['LT']], 1)
# the faces that are seen are laid last and hold the texels: a leaf's outer face, and a disc's and a fist's front
LI_ = g['LI']
tri_front = np.where(Lid[LI_[:, 0]] < NLV, side[LI_[:, 0]] == 0, g['LN'][LI_].mean(1)[:, 0] > 0)
rows, cols, val, exact = raster(L_uv0, LI_[np.argsort(tri_front, kind='stable')], LA, RES, expand=2.0)
t_ = np.clip(val[:, 1].astype(np.float64), 0, 1)
part_t = np.round(val[:, 4]).astype(int)
leaf_t, disc_t = part_t < NLV // 2, np.isin(part_t, np.unique(part[np.isin(Lid, (NLV, NLV + 2))]))
ul_ = np.clip(np.abs(val[:, 0].astype(np.float64)) * 1.2 / np.maximum(val[:, 2].astype(np.float64), 0.05), 0, 1)      # across a leaf: 0 on its middle line, 1 at its edge
foot = np.clip(1 - t_ / 0.22, 0, 1) * leaf_t                                  # dust and soot where the leaves meet the band
rim = np.clip((ul_ - 0.88) / 0.08, 0, 1) * leaf_t                             # T-D: a bright rolled edge on each leaf
rr_ = val[:, 5].astype(np.float64)
rim_d = np.clip((rr_ - 0.905) / 0.05, 0, 1) * disc_t                          # a disc: its raised rim, rubbed bright
groove = np.exp(-0.5 * ((rr_ - 0.875) / 0.018) ** 2) * disc_t                 # and the dark line where the rim meets the face
Pl = val[:, 6:9].astype(np.float64)
Nl = val[:, 9:12].astype(np.float64)
Nl /= np.maximum(np.linalg.norm(Nl, axis=1, keepdims=True), 1e-9)
Tl = val[:, 12:15].astype(np.float64)
Tl -= (Tl * Nl).sum(1, keepdims=True) * Nl
Tl /= np.maximum(np.linalg.norm(Tl, axis=1, keepdims=True), 1e-9)
Bl = np.cross(Nl, Tl)
# round 12: the body's own wear, laid by each texel's place on the figure as the body's is: the slow change of tone, the grain, the tarnish, the fine
# scratches and the hammer's blows (the discs' faces are polished: lighter blows, finer marks)
tone_l = waves(Pl, 21, n=14, lo=0.18, hi=0.9)
grain_l = waves(Pl, 22, n=16, lo=0.02, hi=0.10)
patch_l = np.clip(waves(Pl, 23, n=12, lo=0.07, hi=0.30) * 1.6 - 0.25, 0, 1)
scr_l = scratch_field(Pl)
cell_l = np.floor(Pl / HAMMER_PITCH).astype(np.int64)
key_l = cell_l[:, 0] * 73856093 ^ cell_l[:, 1] * 19349663 ^ cell_l[:, 2] * 83492791
ord_l = np.random.default_rng(37).permutation(len(Pl))
tree_l = cKDTree(Pl[ord_l[np.unique(key_l[ord_l], return_index=True)[1]]])


def dish_l(Q):
    return np.clip(1 - (tree_l.query(Q)[0] / HAMMER_R) ** 2, 0, 1)


hl0 = dish_l(Pl)
k_l = HAMMER_DEPTH / 0.0015 * np.where(disc_t, DISC_HAMMER, LEAF_HAMMER_SHARE)
nl_ = np.stack([k_l * (dish_l(Pl + 0.0015 * Tl) - hl0), k_l * (dish_l(Pl + 0.0015 * Bl) - hl0), np.ones(len(Pl))], 1)
nl_ /= np.linalg.norm(nl_, axis=1, keepdims=True)
worn_l = np.clip(1 - hl0, 0, 1) ** 2
dark = np.clip(LEAF_FOOT_DARK20 * foot + 0.85 * groove, 0, 1)
gold_leaf = 0.92 * 0.30 * gold_srgb * np.array(GOLD_TINT) + 0.92 * 0.70 * np.median(alb[rows_gold[metal_gold], cols_gold[metal_gold]], 0)    # round 11: the leaves, the discs and the fists take the body's own aged gold (they stood a cleaner, yellower gold than the body)
k_dl = np.clip(0.5 * dark + PATCH_DARK * patch_l, 0, 0.88)
a_new = gold_leaf[None] * (1 - k_dl[:, None]) + brown[None] * k_dl[:, None] * 0.8
a_new *= (1 + 0.08 * tone_l + 0.03 * grain_l + LEAF_RIM20 * rim + 0.30 * rim_d)[:, None]
a_new *= np.where(disc_t, DISC_PALE20, 1.0)[:, None]
a_new *= (1 + SCRATCH_TONE * np.where(disc_t, 1.4, 1.0) * scr_l)[:, None]
a_new *= (1 + HAMMER_TONE * (worn_l - 0.35))[:, None]
mot = np.random.default_rng(73).uniform(-1, 1, 64)[np.clip(part_t, 0, 63)]
a_new *= (1 + LEAF_MOTTLE * mot)[:, None]
o_new = np.tile(gold_orm_med[None], (len(rows), 1))
o_new[:, 0] = 205 * (1 - 0.30 * np.clip(foot + groove, 0, 1))
o_new[:, 1] = gold_orm_med[1] + GOLD_ROUGH_ADD8 + LEAF_ROUGHER8 + 255 * (0.04 * tone_l + 0.015 * grain_l + 0.09 * patch_l + SCRATCH_ROUGH * np.abs(scr_l) + HAMMER_ROUGH * (0.35 - worn_l) + 0.12 * dark - 0.11 * rim - 0.10 * rim_d) - 34 * disc_t * (rr_ < 0.86)       # round 13 (T-D: polished faces with a raised rim that catch the fire)
o_new[:, 2] = np.where(disc_t, DISC_METAL19, np.where(leaf_t, o_new[:, 2], FIST_METAL20))                   # round 19 (T-D: thin plain plates, pale and bright): as full mirrors the discs showed the dark hall and stood brown
o_new[:, 1] = o_new[:, 1] + DISC_ROUGHER19 * disc_t
lx, ly, lw, lh = log['leaf_island_albedo_px']                                # the island's ground is gold too, so that no black bleeds in at a leaf's edge
alb[ly:ly + lh, lx:lx + lw, :3] = np.clip(gold_leaf * 0.85, 0, 255).astype(np.uint8)
orm[ly:ly + lh, lx:lx + lw, :3] = np.clip(gold_orm_med + np.array([0, GOLD_ROUGH_ADD8, 0]), 0, 255).astype(np.uint8)
nrm[ly:ly + lh, lx:lx + lw, :3] = (128, 128, 255)
alb[rows, cols] = np.clip(a_new, 0, 255).astype(np.uint8)
orm[rows, cols] = np.clip(o_new, 0, 255).astype(np.uint8)
nrm[rows, cols] = np.clip(nl_ * 127.5 + 127.5, 0, 255).astype(np.uint8)
log['leaves'] = {'texels': int(len(rows)), 'leaf_texels': int(leaf_t.sum()), 'disc_texels': int(disc_t.sum()), 'fist_texels': int((~leaf_t & ~disc_t).sum()), 'hammer_blows': int(tree_l.n)}

# ---- the baked light: the leaves take the old crown's light; the robe's light loses its ribs ----
LP = g['LP']
oc_P, oc_N, oc_UV1 = g['oc_P'], g['oc_N'], g['oc_UV1']
ocx, ocz = g['old_centre']
orad = np.stack([(oc_P[:, 0] - ocx) / float(g['old_ax']), (oc_P[:, 2] - ocz) / float(g['old_az'])], 1)
ophi = np.arctan2(orad[:, 1], orad[:, 0])
ot = (oc_P[:, 1] - float(g['old_base_y'])) / (float(g['old_top_y']) - float(g['old_base_y']))
ofac = np.sign(oc_N[:, 0] * np.cos(ophi) + oc_N[:, 2] * np.sin(ophi))
tree = cKDTree(np.stack([np.cos(ophi), np.sin(ophi), 1.2 * ot, 0.6 * ofac], 1))
nphi = np.arctan2((LP[:, 2] - float(g['cz'])) / float(g['az']), (LP[:, 0] - float(g['ccx'])) / float(g['ax']))
nt_ = (LP[:, 1] - float(g['y0'])) / (0.7 - float(g['y0']))
feat = np.stack([np.cos(nphi), np.sin(nphi), 1.2 * nt_, 0.6 * np.where(side == 0, 1.0, -1.0)], 1)
# round 10: a leaf that lies under another holds that leaf's shade along its edge (T-D: separate petals, each dark where the next lies over it;
# without it the crown read as one cone with a notched top)
leafn = Lid // 2
rank = np.where(leafn // LEAVES_ROW == 0, np.minimum(leafn % LEAVES_ROW, LEAVES_ROW - leafn % LEAVES_ROW), np.where(leafn < 2 * LEAVES_ROW, LEAVES_ROW, LEAVES_ROW + 1))
shade = np.ones(len(LP))
for r_ in range(1, int(rank.max()) + 1):
    over, under = (rank < r_) & (side == 1), (rank == r_) & (side == 0)
    if over.any() and under.any():
        d_ = cKDTree(LP[over]).query(LP[under])[0]
        shade[under] = 1 - LEAF_SHADE * (1 - np.clip((d_ - 0.02) / 0.06, 0, 1)) ** 1.5
lr, lc, lval, _ = raster(L_uv1, g['LI'], np.concatenate([feat, shade[:, None], Lid[:, None].astype(float), g['LN']], 1), LRES, expand=2.5)
l_part = np.round(lval[:, 5]).astype(int)                        # which leaf or added part a texel of the light sheets belongs to
ex_src = g['ex_src']                                             # round 11: the added parts (the new discs, ...) take the mean light of the old part they stand for
leaf_shade = np.clip(lval[:, 4:5].astype(np.float64), 0, 1)
dist, nb = tree.query(lval[:, :4].astype(np.float64), k=48)
log['leaf_shade'] = {'deepest': LEAF_SHADE, 'vertices_shaded': int((shade < 0.95).sum())}
wgt = np.exp(-(dist / 0.24) ** 2) + 1e-6                       # a soft, wide reach: the old crown's flat panels held the light in blocks
wgt /= wgt.sum(1, keepdims=True)
opx = np.clip((oc_UV1 * LRES).astype(int), 0, LRES - 1)
others1 = occupancy(prims, 'TEXCOORD_1', LRES, skip={1: np.ones(len(robe['I']), bool)})
rr, rc, rP, _ = raster(robe['TEXCOORD_1'], robe['I'], robe['POSITION'], LRES, expand=1.5, blocked=others1)
rtree = cKDTree(rP.astype(np.float64))
rd, rnb = rtree.query(rP.astype(np.float64), k=60)
rw = np.exp(-0.5 * (rd / 0.055) ** 2)
rw /= rw.sum(1, keepdims=True)
# the torso the robe used to cover: its baked light was the dark under the cloth; it takes the light the cloth had there
bare_w = g['bare_w']
bt_ = (bare_w[gold['I']] > 0).any(1)
others0 = occupancy(prims, 'TEXCOORD_1', LRES, skip={0: bt_})
br, bc, bv, _ = raster(gold['TEXCOORD_1'], gold['I'][bt_], np.concatenate([gold['POSITION'], bare_w[:, None]], 1).astype(np.float32), LRES, expand=1.5, blocked=others0)
_, _, rPo, _ = raster(robe['TEXCOORD_1'], robe['I'], g['robe_P_old'].astype(np.float32), LRES, expand=1.5, blocked=others1)
assert len(rPo) == len(rr)
bd, bnb = cKDTree(rPo.astype(np.float64)).query(bv[:, :3].astype(np.float64), k=16)
bwt = np.exp(-0.5 * ((bd - bd[:, :1]) / 0.05) ** 2)
bwt /= bwt.sum(1, keepdims=True)
bmix = np.clip(bv[:, 3:4], 0, 1)
# the upper body's baked light: it was baked on the old pose (narrow shoulders, the forearms low), and the old arms' shadows
# stood on the new chest and arms as hard blots. Each texel takes the mean of the light near it on skin that faces the same way.
gi_ = gold['I']
gy_ = gold['POSITION'][gi_][:, :, 1]
ub_t = (gy_.max(1) < float(g['band_top']) - 0.38) & (gy_.min(1) > UPPER_BODY_FROM_Y)
# round 17 (no patchy noise on the chest): the upper body's baked light lay on small islands between other parts' islands too (stepped patches on
# the chest and along the arms, in clay as well). Its islands are laid as ONE chart on an empty place of the sheets, round the body's upright line
# by direction and up it by height; the light is drawn toward one value anyway (UPPER_BODY_LIGHT_FLAT), so the chart may be coarse.
_bt17 = float(g['band_top'])
_ty = gold['POSITION'][gi_][:, :, 1]
_nl = _lab.max() + 1
_ymin_l, _ymax_l = np.full(_nl, 9.0), np.full(_nl, -9.0)
np.minimum.at(_ymin_l, _tl, _ty.min(1))
np.maximum.at(_ymax_l, _tl, _ty.max(1))
_cnt_l = np.bincount(_tl, minlength=_nl)
_col_l = (_ymax_l < _bt17 - 0.44) & (_ymin_l > _bt17 - 0.80) & (_cnt_l < 3000)          # the collar's gold bands keep to the collar's own chart
_ub_l = (np.bincount(_tl[ub_t], minlength=_nl) >= 0.6 * np.maximum(_cnt_l, 1)) & (np.bincount(_tl[ub_t], minlength=_nl) > 0) & ~_ok & ~_col_l
ub_chart_t = _ub_l[_tl]
_occ = ndi.binary_dilation(occupancy(prims, 'TEXCOORD_1', LRES, skip={0: ub_chart_t}), iterations=2)
for _x, _y in cells:
    _occ[max(_y - 2, 0):_y + CH + 2, max(_x - 2, 0):_x + CW + 2] = True
_occ[max(HCY - 2, 0):HCY + HCH + 2, max(HCX - 2, 0):HCX + HCW + 2] = True
for _ in range(12):
    UBX, UBY, UBW, UBH = empty_rect(_occ)
    if min(UBW, UBH) >= 20:
        break
    _occ[UBY:UBY + UBH, UBX:UBX + UBW] = True
UB_CHART_ON = bool(UB_CHART_USE and max(UBW, UBH) >= 44 and min(UBW, UBH) >= 20 and ub_chart_t.sum() > 0)
ub_seam_t = np.zeros(len(gi_), bool)
if UB_CHART_ON:
    _tallu = UBH > UBW
    _ul, _us = min(max(UBW, UBH), UB_CHART[0]), min(min(UBW, UBH), UB_CHART[1])
    UBW, UBH = (_us, _ul) if _tallu else (_ul, _us)
    _uv17 = np.unique(gi_[ub_chart_t])
    _Pu = gold['POSITION'].astype(np.float64)
    _uxc = float(_Pu[_uv17, 0].mean())
    _thu = np.arctan2(_Pu[:, 2] - float(g['cz']), _Pu[:, 0] - _uxc)                 # 0 straight ahead; the seam lies at his back
    _ylo17, _yhi17 = max(float(_Pu[_uv17, 1].min()), UPPER_BODY_FROM_Y - 0.05), min(float(_Pu[_uv17, 1].max()), _bt17 - 0.33)     # an island's part beyond the upper body lies on the chart's edge
    _uu = np.stack([(_thu + np.pi) / (2 * np.pi), np.clip((_yhi17 - _Pu[:, 1]) / (_yhi17 - _ylo17), 0, 1)], 1)
    if _tallu:
        _uu = _uu[:, ::-1]
    ub_old_px = np.clip((gold['TEXCOORD_1'][_uv17] * LRES).astype(int), 0, LRES - 1)
    ub_old_P = _Pu[_uv17]
    ub_old_N = gold['NORMAL'][_uv17].astype(np.float64)
    gold['TEXCOORD_1'][_uv17] = np.stack([(UBX + 2.5 + _uu[_uv17, 0] * (UBW - 5)) / LRES, (UBY + 2.5 + _uu[_uv17, 1] * (UBH - 5)) / LRES], 1).astype(gold['TEXCOORD_1'].dtype)
    _rad17 = np.stack([_Pu[_uv17, 0] - _uxc, np.zeros(len(_uv17)), _Pu[_uv17, 2] - float(g['cz'])], 1)
    _rad17 /= np.maximum(np.linalg.norm(_rad17, axis=1, keepdims=True), 1e-9)
    ub_vout = np.clip((ub_old_N * _rad17).sum(1), 0.05, 1)                         # the skin that faces outward counts most: where an arm lies before the chest they share the chart's texels
    ub_vpx = gold['TEXCOORD_1'][_uv17].astype(np.float64) * LRES - np.array([UBX, UBY]) - 0.5
    _tt = _thu[gi_]
    ub_seam_t = ub_chart_t & ((_tt.max(1) - _tt.min(1)) >= np.pi)                   # the triangles across the seam take no texels of their own
log['upper_body_light_chart'] = {'on': UB_CHART_ON, 'rect_texels_x_y_w_h': [int(UBX), int(UBY), int(UBW), int(UBH)], 'triangles': int(ub_chart_t.sum()), 'of_upper_body_triangles': int(ub_t.sum()), 'islands': int(_ub_l.sum())}
print('upper body light chart', log['upper_body_light_chart'])
others_u = occupancy(prims, 'TEXCOORD_1', LRES, skip={0: ub_t})
if UB_CHART_ON:
    others_u[UBY:UBY + UBH, UBX:UBX + UBW] = False
ur, uc, uv_, _ = raster(gold['TEXCOORD_1'], gi_[ub_t & ~ub_seam_t], np.concatenate([gold['POSITION'], gold['NORMAL']], 1).astype(np.float32), LRES, expand=1.5, blocked=others_u)
ub_in = np.zeros(len(ur), bool)
if UB_CHART_ON:
    ub_in = (ur >= UBY) & (ur < UBY + UBH) & (uc >= UBX) & (uc < UBX + UBW)
    _ud17, ub_vnb = cKDTree(ub_old_P).query(uv_[ub_in, :3].astype(np.float64), k=32)     # each texel of the chart takes the old sheets' light at the skin's own points near it that face the same way
    _un17 = uv_[ub_in, 3:6].astype(np.float64)
    _un17 /= np.maximum(np.linalg.norm(_un17, axis=1, keepdims=True), 1e-9)
    ub_vw = np.exp(-0.5 * (_ud17 / 0.05) ** 2) * np.clip((ub_old_N[ub_vnb] * _un17[:, None]).sum(2), 0, 1) ** 2 + 1e-9
    _um = np.zeros((UBH, UBW), bool)
    _um[ur[ub_in] - UBY, uc[ub_in] - UBX] = True
    _ufill = ndi.distance_transform_edt(~_um, return_distances=False, return_indices=True)
uN = uv_[:, 3:6].astype(np.float64)
uN /= np.maximum(np.linalg.norm(uN, axis=1, keepdims=True), 1e-9)
ud, unb = cKDTree(uv_[:, :3].astype(np.float64)).query(uv_[:, :3].astype(np.float64), k=96)
uw = np.exp(-0.5 * (ud / UPPER_BODY_LIGHT_REACH) ** 2) * np.clip((uN[unb] * uN[:, None]).sum(2), 0, 1) ** 2 + 1e-9
uw /= uw.sum(1, keepdims=True)
bare_log = []
# the face's baked light: the mouth's and the eyes' corners were baked near black; no texel of the head falls far under the light around it
hl_t = ((gold['POSITION'][gold['I']][:, :, 1].min(1) > float(g['band_top']) - 0.40) & (gold['POSITION'][gold['I']][:, :, 1].max(1) < float(g['band_top']) - 0.02)
        & (np.abs(gold['POSITION'][gold['I']][:, :, 2] - float(g['cz'])).max(1) < 0.25))
hl_t = head_chart_front_t                                           # round 16: the head's one chart (the head's few triangles left on old islands keep their old light)
others_h = occupancy(prims, 'TEXCOORD_1', LRES, skip={0: head_chart_t})
hr, hc, hP, _ = raster(gold['TEXCOORD_1'], gold['I'][hl_t], gold['POSITION'].astype(np.float32), LRES, expand=1.5, blocked=others_h)
hv_d, hv_nb = cKDTree(head_chart_P).query(hP.astype(np.float64), k=24)        # each texel of the chart takes the old sheets' light at the skin's own points near it
hv_w = np.exp(-0.5 * (hv_d / 0.035) ** 2) + 1e-9
hv_w /= hv_w.sum(1, keepdims=True)
_hm = np.zeros((HCH, HCW), bool)
_hm[np.clip(hr - HCY, 0, HCH - 1), np.clip(hc - HCX, 0, HCW - 1)] = True
_hfill = ndi.distance_transform_edt(~_hm, return_distances=False, return_indices=True)     # slivers thinner than a texel too (the specks at the eye's and the mouth's corner)
# the eyes: each ball held a dark disc in its baked light (the old painted iris stood in a hollow); one even light over each closed lid
eye = prims[5]
others_e = occupancy(prims, 'TEXCOORD_1', LRES, skip={5: np.ones(len(eye['I']), bool)})
eyr, eyc, eyP, _ = raster(eye['TEXCOORD_1'], eye['I'], eye['POSITION'].astype(np.float32), LRES, expand=1.5, blocked=others_e)
eye_side = eyP[:, 2] > float(g['cz'])
for sd in (False, True):
    me = (eye['POSITION'][:, 2] > float(g['cz'])) == sd
    if me.sum() > 3:
        cen = eye['POSITION'][me].mean(0) - np.array([EYE_BALL_BACK, 0, 0])
        en = eye['POSITION'][me] - cen
        en /= np.maximum(np.linalg.norm(en, axis=1, keepdims=True), 1e-9)
        eye['NORMAL'][me] = en
        et = eye['TANGENT'][me, :3] - (eye['TANGENT'][me, :3] * en).sum(1, keepdims=True) * en
        eye['TANGENT'][me, :3] = et / np.maximum(np.linalg.norm(et, axis=1, keepdims=True), 1e-9)
hd, hnb = cKDTree(hP.astype(np.float64)).query(hP.astype(np.float64), k=40)
hd2, hnb2 = cKDTree(hP.astype(np.float64)).query(hP.astype(np.float64), k=260)        # round 14: the face is modelled anew; its baked light is the old face's (the open mouth, the slot eyes, the fold by the nose) and is evened over HEAD_LIGHT_REACH
hw2 = np.exp(-0.5 * (hd2 / HEAD_LIGHT_REACH) ** 2)
hw2 /= hw2.sum(1, keepdims=True)
others_l = occupancy(prims, 'TEXCOORD_1', LRES, skip={0: ball_t})
lidr, lidc, lidP, _ = raster(gold['TEXCOORD_1'], gold['I'][ball_t], gold['POSITION'].astype(np.float32), LRES, expand=1.5, blocked=others_l)
lid_nb = cKDTree(hP.astype(np.float64)).query(lidP.astype(np.float64), k=500)[1]
bt_ = float(g['band_top'])
tymin, tymax = G[gold['I']][:, :, 1].min(1), G[gold['I']][:, :, 1].max(1)
cymin_, cymax_ = np.full(tlab.max() + 1, 9.0), np.full(tlab.max() + 1, -9.0)
np.minimum.at(cymin_, tlab, tymin)
np.maximum.at(cymax_, tlab, tymax)
tcount = np.bincount(tlab)
col_t = (cymax_[tlab] < bt_ - 0.44) & (cymin_[tlab] > bt_ - 0.80) & (tcount[tlab] < 3000)        # the collar's gold bands
col_parts = [(0, col_t)] + [(k_, prims[k_]['POSITION'][prims[k_]['I']][:, :, 1].max(1) < bt_ - 0.25) for k_ in (2, 3, 4)]   # and its stones
# round 11: the collar after T-D: bands of lapis, red and turquoise as plain inlay with a fine speckle (the old map's upright strokes read as tubes), parted
# by gold of the body's own tone (its gold bands stood pale as a plate)
gold_aged = np.median(alb[rows_gold[metal_gold], cols_gold[metal_gold]], 0).astype(float)
n_coll_tex = 0


def coverage(U, I, res, ss=4):
    """How much of each texel the triangles cover, by ss x ss points in every texel: rows, cols, share."""
    q = U * res * ss - 0.5
    lo = np.floor(q[I].reshape(-1, 2).min(0)).astype(int) - 1
    hi = np.ceil(q[I].reshape(-1, 2).max(0)).astype(int) + 1
    lo -= lo % ss
    cv = np.zeros((hi[1] - lo[1] + ss, hi[0] - lo[0] + ss), bool)
    for t3 in I:
        p3 = q[t3] - lo
        x0, y0 = np.floor(p3.min(0)).astype(int)
        x1, y1 = np.ceil(p3.max(0)).astype(int)
        d3 = (p3[1, 0] - p3[0, 0]) * (p3[2, 1] - p3[0, 1]) - (p3[2, 0] - p3[0, 0]) * (p3[1, 1] - p3[0, 1])
        if abs(d3) < 1e-9:
            continue
        xs, ys = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1))
        w1 = ((xs - p3[0, 0]) * (p3[2, 1] - p3[0, 1]) - (p3[2, 0] - p3[0, 0]) * (ys - p3[0, 1])) / d3
        w2 = ((p3[1, 0] - p3[0, 0]) * (ys - p3[0, 1]) - (xs - p3[0, 0]) * (p3[1, 1] - p3[0, 1])) / d3
        cv[y0:y1 + 1, x0:x1 + 1] |= (w1 >= -1e-6) & (w2 >= -1e-6) & (1 - w1 - w2 >= -1e-6)
    hh, ww = cv.shape[0] // ss, cv.shape[1] // ss
    sh = cv[:hh * ss, :ww * ss].reshape(hh, ss, ww, ss).mean((1, 3))
    rr, cc = np.nonzero(sh > 0)
    return rr + lo[1] // ss, cc + lo[0] // ss, sh[rr, cc]


stone_w = np.zeros((RES, RES), np.float32)                        # round 12: how much of each texel the collar's stones cover (a band's edge was cut texel by texel and stood as saw teeth against the gold)
stone_a = np.zeros((RES, RES, 3), np.float32)
frame_img = np.full((RES, RES, 10), np.nan, np.float32)             # round 18: each collar texel's place, normal and tangent (for the relief)
joint_img = np.zeros((RES, RES), np.float32)                     # round 18: how near a joint each of the collar's stone texels lies
coll_jobs = []                                                    # (rows, cols, exact, albedo, orm): a band's texels that only lie near it are written first, then every band's own
for k_, tm_ in col_parts[1:]:                                     # texels (written in one go, a band's margin ate into its neighbour's edge and the bands' edges stood as saw teeth)
    d_ = prims[k_]
    f_, w_ = weld(d_['POSITION'])
    tl_ = components(w_[d_['I']], len(f_))[w_[d_['I'][:, 0]]]
    for c_ in np.unique(tl_[tm_]):
        r_, c2_, v_, ex_ = raster(d_['TEXCOORD_0'], d_['I'][tm_ & (tl_ == c_)], np.concatenate([d_['POSITION'], d_['NORMAL'], d_['TANGENT']], 1).astype(np.float32), RES, expand=1.5)
        if len(r_) == 0:
            continue
        frame_img[r_, c2_] = v_[:, :10]
        md = np.median(alb[r_, c2_, :3], 0).astype(float)
        stone = COLLAR_LAPIS if (md[2] > md[0] and md[2] > 1.2 * md[1]) else (COLLAR_RED if md[0] > md[2] else COLLAR_TURQ)
        own_band = d_['POSITION'][d_['I'][tm_ & (tl_ == c_)]][:, :, 1].min() > bt_ - 0.80
        if own_band:
            stone = COLLAR15_LAPIS if stone == COLLAR_LAPIS else (COLLAR15_RED if stone == COLLAR_RED else COLLAR15_TURQ)
        sp = 1.6 * waves(v_[:, :3].astype(np.float64), 71, n=16, lo=0.004, hi=0.014) + COLLAR_GRAIN / 0.12 * 1.3 * waves(v_[:, :3].astype(np.float64), 73, n=24, lo=0.0060, hi=0.0110)   # round 14 (T-D: a fine grained inlay): grains 3 to 6 mm across, by each texel's place (texel by texel, and finer than the sheet's texels, it drew as streaks where the sheet is stretched)
        if own_band:
            # round 16 (T-D: fine rows of inlay; his: flat bands of paint): each band is set with small stones side by side round the neck, each
            # of its own tone, with a thin dark joint between and a fine grain in the stone
            Pc_ = v_[:, :3].astype(np.float64)
            rho_in = np.linalg.norm(Pc_ - np.array([_C[0] - 0.03, float(g['band_top']) - 0.35, float(g['cz'])])[None], axis=1) / INLAY_ROW      # rows of stones, ring after ring out from the neck
            row_in, fr_in = np.floor(rho_in), rho_in - np.floor(rho_in)
            t_in = np.arctan2(Pc_[:, 2] - float(g['cz']), Pc_[:, 0] - (_C[0] - 0.03)) / (2 * np.pi) * INLAY_ROUND + 0.37 * (len(coll_jobs) + 1) + 0.5 * (row_in % 2)
            cell_in, f_in = np.floor(t_in), t_in - np.floor(t_in)
            h_in = 2 * np.modf(np.abs(np.sin(cell_in * 12.9898 + row_in * 4.1414 + 78.233 * (len(coll_jobs) + 1)) * 43758.5453))[0] - 1
            j_in = np.maximum(np.clip(1 - np.minimum(f_in, 1 - f_in) / INLAY_JOINT, 0, 1), np.clip(1 - np.minimum(fr_in, 1 - fr_in) / INLAY_JOINT, 0, 1))
            _c20 = np.floor(Pc_ / INLAY20_SPECK).astype(np.int64)
            _h20 = 2 * np.modf(np.abs(np.sin(_c20[:, 0] * 12.9898 + _c20[:, 1] * 78.233 + _c20[:, 2] * 37.719 + 4.1414 * (len(coll_jobs) + 1)) * 43758.5453))[0] - 1
            tone_in = 1 + INLAY20_TONE * _h20 + INLAY_GRAIN * sp          # round 20: specks, no joints (the joints ran across the bands as streaks)
        coll_jobs.append((r_, c2_, np.asarray(ex_, bool), np.clip(np.array(stone)[None] * (tone_in if own_band else 1 + 0.12 * sp)[:, None], 0, 255).astype(np.uint8), (235, COLLAR_STONE_ROUGH8, 0)))
        if d_['POSITION'][d_['I'][tm_ & (tl_ == c_)]][:, :, 1].min() > bt_ - 0.80:        # the collar's own bands (not the robe's)
            tmp_ = np.zeros((RES, RES, 3), np.float32)
            tmp_[r_, c2_] = coll_jobs[-1][3]
            cr4, cc4, cs4 = coverage(d_['TEXCOORD_0'], d_['I'][tm_ & (tl_ == c_)], RES)
            ok4 = (cr4 >= 0) & (cr4 < RES) & (cc4 >= 0) & (cc4 < RES)
            cr4, cc4, cs4 = cr4[ok4], cc4[ok4], cs4[ok4]
            np.add.at(stone_w, (cr4, cc4), cs4)
            np.add.at(stone_a, (cr4, cc4), cs4[:, None] * tmp_[cr4, cc4])
        n_coll_tex += len(r_)
r_, c2_, v_, ex_ = raster(gold['TEXCOORD_0'], gold['I'][col_t], np.concatenate([G, gold['NORMAL'], gold['TANGENT']], 1).astype(np.float32), RES, expand=1.0)
_new18 = ~np.isfinite(frame_img[r_, c2_, 0])
frame_img[r_[_new18], c2_[_new18]] = v_[_new18, :10]
coll_gold_orm = tuple(int(x_) for x_ in np.clip(np.median(o[metal], 0) + np.array([0, GOLD_ROUGH_ADD8 + COLLAR_GOLD_ROUGH_ADD8, 0]), 0, 255))
coll_gold_orm = (coll_gold_orm[0], coll_gold_orm[1], COLLAR_RIM_METAL19)   # round 19 (T-D: thin bright gold rims; as full metal they mirrored the dark hall and stood as brown lines between bright stones): the rims take half their light as a matt gold   # round 12: the collar's gold is plain (the old map's beaded line ran down each gold band: it read as a knitted seam)
coll_jobs.append((r_, c2_, np.asarray(ex_, bool), np.clip(gold_aged[None] * 1.06 * (1 + 0.05 * waves(v_[:, :3].astype(np.float64), 72, n=12, lo=0.05, hi=0.20))[:, None], 0, 255).astype(np.uint8), coll_gold_orm))
for own in (False, True):
    for r2_, c3_, ex2_, a2_, o2_ in coll_jobs:
        m2_ = ex2_ == own
        alb[r2_[m2_], c3_[m2_], :3] = a2_[m2_]
        if o2_ is not None:
            orm[r2_[m2_], c3_[m2_], :3] = o2_
            nrm[r2_[m2_], c3_[m2_], :3] = (128, 128, 255)
# the bands' edges: each texel a band's edge crosses takes the stone and the gold by the share each covers
gold_img = np.zeros((RES, RES, 3), np.float32)
gold_in = np.zeros((RES, RES), bool)
gold_img[r_, c2_] = coll_jobs[-1][3]
gold_in[r_, c2_] = True
er_, ec_ = np.nonzero((stone_w > 0) & (stone_w < 0.999) & gold_in)
ws_ = np.clip(stone_w[er_, ec_], 0, 1)[:, None]
alb[er_, ec_, :3] = np.clip(stone_a[er_, ec_] + (1 - ws_) * gold_img[er_, ec_], 0, 255).astype(np.uint8)
orm[er_, ec_, :3] = np.clip(ws_ * np.array((235, COLLAR_STONE_ROUGH8, 0))[None] + (1 - ws_) * np.array(coll_gold_orm)[None], 0, 255).astype(np.uint8)
log['collar_edges'] = {'texels_shared_by_cover': int(len(er_))}
# round 22 (the lead: the band's stones are pale glassy beads; T-D's are matte turquoise cabochons with dark speckles): the band's stones take
# T-D's turquoise (its sheet: median 95/162/153), matt, with small dark specks laid by each texel's place
_n22 = 0
for k_ in (2, 3, 4):
    d_ = prims[k_]
    tm22 = d_['POSITION'][d_['I']][:, :, 1].max(1) >= bt_ - 0.25
    if not tm22.any():
        continue
    r22, c22, v22, _e22 = raster(d_['TEXCOORD_0'], d_['I'][tm22], d_['POSITION'].astype(np.float32), RES, expand=2.0)
    if len(r22) == 0:
        continue
    P22 = v22[:, :3].astype(np.float64)
    _c22 = np.floor(P22 / BAND_SPECK22).astype(np.int64)
    _h22 = np.modf(np.abs(np.sin(_c22[:, 0] * 12.9898 + _c22[:, 1] * 78.233 + _c22[:, 2] * 37.719) * 43758.5453))[0]
    a22 = np.array(BAND_STONE22, float)[None] * (1 + 0.10 * waves(P22, 81, n=12, lo=0.004, hi=0.02))[:, None]
    a22[_h22 > 1 - BAND_SPECK_SHARE22] *= 0.50
    alb[r22, c22, :3] = np.clip(a22, 0, 255).astype(np.uint8)
    orm[r22, c22, :3] = (235, BAND_STONE_ROUGH22, 0)
    nrm[r22, c22, :3] = (128, 128, 255)
    _n22 += len(r22)
log['band_stones_r22'] = {'texels': int(_n22), 'srgb8': list(BAND_STONE22), 'rough8': BAND_STONE_ROUGH22}
log['collar_paint'] = {'stone_texels': int(n_coll_tex), 'gold_texels': int(len(r_)), 'gold_srgb8': gold_aged.tolist()}
# round 18 (the lead: inlaid cells with raised gold rims; his: smooth level bands): relief on the collar, written into its own map: the gold lines
# between the bands stand up, and each stone lies in its cell as a low cushion with its joints sunk
from scipy.ndimage import gaussian_filter, binary_erosion
_inc = gold_in | (stone_w > 0)
_sw = np.clip(stone_w, 0, 1)
_H = np.where(_inc, (1 - _sw) + _sw * COLLAR_STONE_DOME18 * (1 - joint_img), 0).astype(np.float32)
_Hs = gaussian_filter(_H, COLLAR_RELIEF_SOFT18) / np.maximum(gaussian_filter(_inc.astype(np.float32), COLLAR_RELIEF_SOFT18), 1e-6)
_gc, _gr = np.zeros_like(_Hs), np.zeros_like(_Hs)
_gc[:, 1:-1] = (_Hs[:, 2:] - _Hs[:, :-2]) / 2
_gr[1:-1] = (_Hs[2:] - _Hs[:-2]) / 2
_okc18 = binary_erosion(_inc, iterations=2)
_rr, _cc = np.nonzero(_okc18)
# each texel's own frame: the map's rows and columns do not run along the tangents (the gold's tangents are not laid along its sheet), so the
# height's slope along the sheet is turned into a slope along the tangent and the bitangent by the texel's own steps in space
_P0 = frame_img[_rr, _cc, :3].astype(np.float64)
_dC = (frame_img[_rr, np.minimum(_cc + 1, RES - 1), :3] - frame_img[_rr, np.maximum(_cc - 1, 0), :3]).astype(np.float64) / 2
_dR = (frame_img[np.minimum(_rr + 1, RES - 1), _cc, :3] - frame_img[np.maximum(_rr - 1, 0), _cc, :3]).astype(np.float64) / 2
_Nn = frame_img[_rr, _cc, 3:6].astype(np.float64); _Nn /= np.maximum(np.linalg.norm(_Nn, axis=1, keepdims=True), 1e-9)
_Tt = frame_img[_rr, _cc, 6:9].astype(np.float64); _Tt -= (_Tt * _Nn).sum(1, keepdims=True) * _Nn; _Tt /= np.maximum(np.linalg.norm(_Tt, axis=1, keepdims=True), 1e-9)
_Bb = np.cross(_Nn, _Tt) * np.sign(frame_img[_rr, _cc, 9:10].astype(np.float64))
_cc_, _cr_, _rr_ = (_dC * _dC).sum(1), (_dC * _dR).sum(1), (_dR * _dR).sum(1)
_det = _cc_ * _rr_ - _cr_ ** 2
_fine = np.isfinite(_det) & (_det > 1e-16) & (np.sqrt(_cc_) < 0.004) & (np.sqrt(_rr_) < 0.004) & np.isfinite(_Tt[:, 0])
_hc, _hr = _gc[_rr, _cc].astype(np.float64), _gr[_rr, _cc].astype(np.float64)
_ga, _gb = (_hc * _rr_ - _hr * _cr_) / np.where(_fine, _det, 1), (_hr * _cc_ - _hc * _cr_) / np.where(_fine, _det, 1)
_g3 = _ga[:, None] * _dC + _gb[:, None] * _dR                           # the height's slope along the skin, per metre (the height in rims)
_nx = np.where(_fine, -COLLAR_RELIEF18 * (_g3 * _Tt).sum(1), 0.0)
_ny = np.where(_fine, -COLLAR_RELIEF18 * (_g3 * _Bb).sum(1), 0.0)
_lim = np.maximum(np.hypot(_nx, _ny) / 0.9, 1.0); _nx, _ny = _nx / _lim, _ny / _lim   # no steeper than 42 degrees
_nz = 1 / np.sqrt(1 + _nx ** 2 + _ny ** 2)
nrm[_rr, _cc, :3] = np.clip(np.stack([_nx * _nz, _ny * _nz, _nz], -1) * 127.5 + 127.5, 0, 255).astype(np.uint8)
log['collar_relief'] = {'texels': int(len(_rr)), 'texels_with_a_frame': int(_fine.sum()), 'steepest_deg': float(np.degrees(np.arctan(np.hypot(_nx, _ny).max()))), 'slope_p90_deg': float(np.degrees(np.arctan(np.percentile(np.hypot(_nx, _ny), 90)))), 'texel_mm_median': float(1000 * np.median(np.sqrt(_cc_[_fine]))) if _fine.any() else None, 'rim_height_m': COLLAR_RELIEF18, 'stone_dome': COLLAR_STONE_DOME18}
print('collar relief', log['collar_relief'])
# round 17 (the collar's edge stood in dark and light teeth over the shoulders, in clay too): the collar's baked light lay on islands a texel or two
# wide between other parts' islands, so its texels held other places' light. The collar's islands are laid as ONE chart on an empty place of the
# sheets (round the neck by direction, across by distance from the neck's line), and its light is laid there anew from the old sheets, evened.
_occ = ndi.binary_dilation(occupancy(prims, 'TEXCOORD_1', LRES, skip={k_: m_ for k_, m_ in col_parts}), iterations=2)
for _x, _y in cells:
    _occ[max(_y - 2, 0):_y + CH + 2, max(_x - 2, 0):_x + CW + 2] = True
_occ[max(HCY - 2, 0):HCY + HCH + 2, max(HCX - 2, 0):HCX + HCW + 2] = True
if UB_CHART_ON:
    _occ[max(UBY - 2, 0):UBY + UBH + 2, max(UBX - 2, 0):UBX + UBW + 2] = True
for _ in range(12):
    CCX, CCY, CCW, CCH = empty_rect(_occ)
    if min(CCW, CCH) >= 14:
        break
    _occ[CCY:CCY + CCH, CCX:CCX + CCW] = True
assert max(CCW, CCH) >= 48 and min(CCW, CCH) >= 14, 'no room on the light sheets for the collar\'s chart'
_tall = CCH > CCW
_cl, _cs = min(max(CCW, CCH), COLLAR_CHART[0]), min(min(CCW, CCH), COLLAR_CHART[1])
CCW, CCH = (_cs, _cl) if _tall else (_cl, _cs)
_ax = np.concatenate([prims[k_]['POSITION'][np.unique(prims[k_]['I'][m_])] for k_, m_ in col_parts]).astype(np.float64)
_axc = np.array([_ax[:, 0].mean(), float(g['cz'])])
_rr = np.hypot(_ax[:, 0] - _axc[0], _ax[:, 2] - _axc[1])
_rlo, _rhi = float(_rr.min()), float(_rr.max())
col_old_px, col_old_P, col_light_parts = [], [], []
for k_, m_ in col_parts:
    _I2 = prims[k_]['I'][m_]
    _v2 = np.unique(_I2)
    _Pk = prims[k_]['POSITION'].astype(np.float64)
    col_old_px.append(np.clip((prims[k_]['TEXCOORD_1'][_v2] * LRES).astype(int), 0, LRES - 1))
    col_old_P.append(_Pk[_v2])
    _thk = np.arctan2(_Pk[:, 2] - _axc[1], _Pk[:, 0] - _axc[0])               # 0 straight ahead; the chart's seam lies at his back
    _uk = np.stack([(_thk + np.pi) / (2 * np.pi), (np.hypot(_Pk[:, 0] - _axc[0], _Pk[:, 2] - _axc[1]) - _rlo) / (_rhi - _rlo)], 1)
    if _tall:
        _uk = _uk[:, ::-1]
    prims[k_]['TEXCOORD_1'][_v2] = np.stack([(CCX + 2.5 + _uk[_v2, 0] * (CCW - 5)) / LRES, (CCY + 2.5 + _uk[_v2, 1] * (CCH - 5)) / LRES], 1).astype(prims[k_]['TEXCOORD_1'].dtype)
    _tht = _thk[prims[k_]['I']]
    col_light_parts.append((k_, m_ & ((_tht.max(1) - _tht.min(1)) < np.pi)))       # the triangles across the seam (at his back) take no texels of their own
col_old_px, col_old_P = np.concatenate(col_old_px), np.concatenate(col_old_P)
log['collar_light_chart'] = {'rect_texels_x_y_w_h': [int(CCX), int(CCY), int(CCW), int(CCH)], 'vertices': int(len(col_old_P)), 'on_its_side': bool(_tall)}
print('collar light chart', log['collar_light_chart'])
cr_, cc_, cP_ = [], [], []
for k_, m_ in col_light_parts:
    oth = occupancy(prims, 'TEXCOORD_1', LRES, skip={k_: m_})
    oth[CCY:CCY + CCH, CCX:CCX + CCW] = False
    r_, c_, P_, _ = raster(prims[k_]['TEXCOORD_1'], prims[k_]['I'][m_], prims[k_]['POSITION'].astype(np.float32), LRES, expand=1.5, blocked=oth)
    cr_.append(r_), cc_.append(c_), cP_.append(P_[:, :3])
colr, colc, colP = np.concatenate(cr_), np.concatenate(cc_), np.concatenate(cP_).astype(np.float64)
_cin = (colr >= CCY) & (colr < CCY + CCH) & (colc >= CCX) & (colc < CCX + CCW)
colr, colc, colP = colr[_cin], colc[_cin], colP[_cin]
_cvd, col_vnb = cKDTree(col_old_P).query(colP, k=48)                          # each texel of the chart takes the old sheets' light at the collar's own points near it
col_vw = np.exp(-0.5 * (_cvd / 0.06) ** 2) + 1e-9
_cm = np.zeros((CCH, CCW), bool)
_cm[colr - CCY, colc - CCX] = True
_cfill = ndi.distance_transform_edt(~_cm, return_distances=False, return_indices=True)
cd_, col_nb = cKDTree(colP).query(colP, k=min(120, len(colP)))
col_w = np.exp(-0.5 * (cd_ / 0.07) ** 2)
col_w /= col_w.sum(1, keepdims=True)
log['lid_light_texels'], log['collar_light_texels'], log['collar_gold_triangles'] = int(len(lidr)), int(len(colr)), int(col_t.sum())
hw = np.exp(-0.5 * (hd / 0.045) ** 2)
hw /= hw.sum(1, keepdims=True)
sheets = json.load(open(BASE + '/sheets.json'))
for sh in sheets['sheets']:
    meta = json.load(open(BASE + '/' + sh['file'].replace('.png', '.json')))
    img = np.asarray(Image.open(BASE + '/' + sh['file']).convert('RGBA')).copy()
    lin = rgbm_decode(img, meta['range'])
    leaf = (lin[opx[nb, 1], opx[nb, 0]] * wgt[..., None]).sum(1) * leaf_shade
    _pl20 = {int(e): float(lin[np.clip((ex_src[ex_src[:, 0] == e][:, 2] * LRES).astype(int), 0, LRES - 1), np.clip((ex_src[ex_src[:, 0] == e][:, 1] * LRES).astype(int), 0, LRES - 1)].mean()) for e in np.unique(ex_src[:, 0])}
    _pmax20 = max(_pl20.values())
    for eid in np.unique(ex_src[:, 0]):                            # an added part: each texel takes the old part's light where the old part faced the same way
        src = ex_src[ex_src[:, 0] == eid]
        sp = np.clip((src[:, 1:3] * LRES).astype(int), 0, LRES - 1)
        s_lin = lin[sp[:, 1], sp[:, 0]]
        s_lin = s_lin * max(1.0, PART_LIGHT_FLOOR20 * _pmax20 / max(_pl20[int(eid)], 1e-6))
        cx_, cy_ = cells[int(eid)]
        own = rgbm_encode(PARTS_LIGHT_GAIN20 * s_lin.mean(0)[None], meta['range'])[0]
        img[cy_:cy_ + CH, cx_:cx_ + CW] = own                     # the part's whole cell first, so that no texel of it is left bare
        m_ = l_part == int(eid)
        nt_e = lval[m_, 6:9].astype(np.float64)
        nt_e /= np.maximum(np.linalg.norm(nt_e, axis=1, keepdims=True), 1e-9)
        w_e = np.clip(nt_e @ src[:, 3:6].T, 0, 1) ** 3 + 1e-3
        leaf[m_] = PARTS_LIGHT_GAIN20 * (w_e @ s_lin) / w_e.sum(1, keepdims=True)
    rob = (lin[rr, rc][rnb] * rw[..., None]).sum(1)
    hown = (lin[head_chart_old_px[:, 1], head_chart_old_px[:, 0]][hv_nb] * hv_w[..., None]).sum(1)
    href = (hown[hnb] * hw[..., None]).sum(1)
    hl, hrl = hown.sum(1), href.sum(1)
    low = hl < 0.6 * hrl
    hown[low] = 0.6 * href[low]
    hown = np.maximum(hown, HEAD_LIGHT_FLOOR * np.median(hown, 0)[None])      # the mouth's and the eye sockets' inner walls come out at the corners; they were baked black
    for _p18 in range(HEAD_LIGHT_PASSES18):      # round 18: the 260 nearest texels reach under a fifth of HEAD_LIGHT_REACH, so one pass left patches; passes carry the evening on
        hown = (1 - HEAD_LIGHT_EVEN) * hown + HEAD_LIGHT_EVEN * (hown[hnb2] * hw2[..., None]).sum(1)
    img[hr, hc] = rgbm_encode(hown, meta['range'])
    _sub = img[HCY:HCY + HCH, HCX:HCX + HCW]
    img[HCY:HCY + HCH, HCX:HCX + HCW] = _sub[_hfill[0], _hfill[1]]              # the chart's whole place holds light: no bare ground beside the skin's texels
    eown = lin[eyr, eyc]
    for sd in (False, True):
        me = eye_side == sd
        if me.sum() > 3:
            es = eown[me].sum(1)
            eown[me] = eown[me][es >= np.median(es)].mean(0)
    img[eyr, eyc] = rgbm_encode(eown, meta['range'])
    # round 10: the lids are the balls themselves now (the disc lies behind them); each ball was baked in its socket's dark and read as a hole.
    # A lid takes the light of the lit skin round it.
    near_l = hown[lid_nb]
    lid_l = near_l.mean(1) if len(lid_nb) else np.zeros((0, 3))           # the plain mean: the brighter half made each lid a pale oval, an open eye again
    img[lidr, lidc] = rgbm_encode(lid_l, meta['range'])
    # the collar lies on the chest and the shoulders now; it was baked as a cone standing off them, and its triangles held that cone's light in patches
    _cvl = lin[col_old_px[:, 1], col_old_px[:, 0]]
    _lit = (_cvl.sum(1) >= 0.5 * np.median(_cvl.sum(1))).astype(np.float64)       # points whose old texel held bare ground or a dark far place are left out
    _w = col_vw * _lit[col_vnb]
    cown = (_cvl[col_vnb] * _w[..., None]).sum(1) / np.maximum(_w.sum(1, keepdims=True), 1e-9)
    cref = (cown[col_nb] * col_w[..., None]).sum(1)
    img[colr, colc] = rgbm_encode(cref, meta['range'])      # round 15: the mean only (what was kept of each triangle's own light stood as saw teeth)
    own = lin[br, bc]
    cloth = (lin[rr, rc][bnb] * bwt[..., None]).sum(1)
    bare_log.append({'sheet': sh['file'], 'was': own[bmix[:, 0] > 0.9].mean(0).round(4).tolist(), 'cloth': cloth[bmix[:, 0] > 0.9].mean(0).round(4).tolist()})
    img[br, bc] = rgbm_encode(own * (1 - bmix) + cloth * bmix, meta['range'])
    _lin17 = rgbm_decode(img, meta['range'])
    lin_u = _lin17[ur, uc]
    if UB_CHART_ON:
        _uvl = _lin17[ub_old_px[:, 1], ub_old_px[:, 0]]
        _ulit = (_uvl.sum(1) >= 0.35 * np.median(_uvl.sum(1))).astype(np.float64)      # points whose old texel held bare ground or a dark far place are left out
        _wv = _ulit * ub_vout
        _c0, _r0 = np.clip(np.round(ub_vpx[:, 0]).astype(int), 0, UBW - 1), np.clip(np.round(ub_vpx[:, 1]).astype(int), 0, UBH - 1)
        _num, _den = np.zeros((UBH, UBW, 3)), np.zeros((UBH, UBW))
        np.add.at(_num, (_r0, _c0), _uvl * _wv[:, None])
        np.add.at(_den, (_r0, _c0), _wv)
        _numw, _denw = ndi.gaussian_filter(_num, (4 * UB_CHART_SOFT, 4 * UB_CHART_SOFT, 0), mode='nearest'), ndi.gaussian_filter(_den, 4 * UB_CHART_SOFT, mode='nearest')
        _num, _den = ndi.gaussian_filter(_num, (UB_CHART_SOFT, UB_CHART_SOFT, 0), mode='nearest'), ndi.gaussian_filter(_den, UB_CHART_SOFT, mode='nearest')
        ub_grid = (_num + 0.02 * _numw) / np.maximum(_den + 0.02 * _denw, 1e-12)[..., None]      # the chart's light by its own place alone: every part that shares a texel shares one light; far from any point the wide mean takes over, with no edge
        lin_u[ub_in] = ub_grid[ur[ub_in] - UBY, uc[ub_in] - UBX]
    up_ev = (lin_u[unb] * uw[..., None]).sum(1)
    for _p18 in range(UPPER_BODY_LIGHT_PASSES18 - 1):
        up_ev = (up_ev[unb] * uw[..., None]).sum(1)
    up_flat = np.median(up_ev[up_ev.sum(1) >= np.median(up_ev.sum(1))], 0)[None]     # round 17: the chest's patchy noise was texels shared by small islands of far places; the upper body's light is drawn toward one value (its lit half's median), so a shared texel holds near the same light for both
    # (laid before the upper body's own texels are written, as the head's first filling is: the neck's texels inside the chart's place keep their own light)
    # round 18: the head's chart is drawn toward the same value, more toward the neck's foot, so that no step of light stands where the neck meets the trunk
    _hy18 = hP[:, 1].astype(np.float64)
    _hw18 = HEAD_LIGHT_FLAT18 + (UPPER_BODY_LIGHT_FLAT - HEAD_LIGHT_FLAT18) * np.clip((np.percentile(_hy18, 30) - _hy18) / max(np.percentile(_hy18, 30) - _hy18.min(), 1e-6), 0, 1)
    img[hr, hc] = rgbm_encode(HEAD_LIGHT_GAIN20 * ((1 - _hw18[:, None]) * hown + _hw18[:, None] * up_flat), meta['range'])
    _sub = img[HCY:HCY + HCH, HCX:HCX + HCW]
    img[HCY:HCY + HCH, HCX:HCX + HCW] = _sub[_hfill[0], _hfill[1]]
    img[eyr, eyc] = rgbm_encode(eown, meta['range'])
    img[lidr, lidc] = rgbm_encode((1 - HEAD_LIGHT_FLAT18) * lid_l + HEAD_LIGHT_FLAT18 * up_flat, meta['range'])
    img[br, bc] = rgbm_encode(own * (1 - bmix) + cloth * bmix, meta['range'])
    img[ur, uc] = rgbm_encode(UB_LIGHT_GAIN20 * ((1 - UPPER_BODY_LIGHT_FLAT) * up_ev + UPPER_BODY_LIGHT_FLAT * up_flat), meta['range'])
    if UB_CHART_ON:
        img[UBY:UBY + UBH, UBX:UBX + UBW] = rgbm_encode((UB_LIGHT_GAIN20 * ((1 - UPPER_BODY_LIGHT_FLAT) * ub_grid + UPPER_BODY_LIGHT_FLAT * up_flat[None])).reshape(-1, 3), meta['range']).reshape(UBH, UBW, 4)          # the chart's whole place holds light
    img[colr, colc] = rgbm_encode((1 - UPPER_BODY_LIGHT_FLAT) * cref + UPPER_BODY_LIGHT_FLAT * up_flat, meta['range'])
    _sub = img[CCY:CCY + CCH, CCX:CCX + CCW]
    img[CCY:CCY + CCH, CCX:CCX + CCW] = _sub[_cfill[0], _cfill[1]]              # the chart's whole place holds light
    img[lr, lc] = rgbm_encode(leaf, meta['range'])
    img[rr, rc] = rgbm_encode(rob, meta['range'])
    Image.fromarray(img, 'RGBA').save(OUT + '/' + sh['file'], compress_level=9)
log['light_upper_body'] = {'texels': int(len(ur)), 'reach_m': UPPER_BODY_LIGHT_REACH}
log['light'] = {'leaf_texels': int(len(lr)), 'robe_texels': int(len(rr)), 'bared_torso_texels': int((bmix[:, 0] > 0.9).sum()), 'bared_torso': bare_log, 'head_light_texels': int(len(hr)), 'head_light_texels_lifted_last_sheet': int(low.sum())}

# ---- the specks: gold triangles thinner than a texel fell between the texels' middles and showed the sheet's bare ground ----
# (round 10, measured: the dark specks at the eye's and the mouth's corner lay on gold triangles whose islands are one or two texels wide; the
# sheet there was albedo 0,0,0 and ORM 92,0,0: black, not metal, mirror smooth.) Every gold triangle's corners, edges and middle are looked up, and
# bare ground under them and beside them is made gold.
uvp = gold['TEXCOORD_0'][gold['I']].astype(np.float64) * RES                  # (n, 3, 2) in texels
tt = np.linspace(0, 1, 17)[None, :, None]
samp = [uvp.mean(1)[:, None, :]] + [uvp[:, a_, None, :] * (1 - tt) + uvp[:, b_, None, :] * tt for a_, b_ in ((0, 1), (1, 2), (2, 0))]
samp += [uvp.mean(1)[:, None, :] * 0.5 + 0.5 * (uvp[:, a_, None, :] * (1 - tt) + uvp[:, b_, None, :] * tt) for a_, b_ in ((0, 1), (1, 2), (2, 0))]
samp = np.concatenate(samp, 1).reshape(-1, 2)
sc_, sr_ = np.clip(np.floor(samp[:, 0]).astype(int), 0, RES - 1), np.clip(np.floor(samp[:, 1]).astype(int), 0, RES - 1)
flat_ = np.unique(sr_ * RES + sc_)
sr_, sc_ = flat_ // RES, flat_ % RES
bare = (alb[..., :3].max(-1) < 12) & (orm[..., 2] < 30)
hit = bare[sr_, sc_]
mend = np.zeros((RES, RES), bool)
for dr in (-1, 0, 1):
    for dc in (-1, 0, 1):
        mend[np.clip(sr_[hit] + dr, 0, RES - 1), np.clip(sc_[hit] + dc, 0, RES - 1)] = True
mend &= bare
alb[mend, :3] = np.clip(gold_srgb * np.array(GOLD_TINT), 0, 255).astype(np.uint8)
orm[mend, :3] = np.clip(gold_orm_med + np.array([0, GOLD_ROUGH_ADD8, 0]), 0, 255).astype(np.uint8)
nrm[mend, :3] = (128, 128, 255)
log['specks'] = {'gold_texels_looked_up': int(len(sr_)), 'on_bare_ground': int(hit.sum()), 'texels_made_gold': int(mend.sum())}

# ---- write ----
n0 = len(gold['POSITION'])
gold['POSITION'] = np.concatenate([gold['POSITION'], LP])
gold['NORMAL'] = np.concatenate([gold['NORMAL'], g['LN']])
gold['TANGENT'] = np.concatenate([gold['TANGENT'], np.concatenate([g['LT'], np.ones((len(LP), 1))], 1)])
gold['TEXCOORD_0'] = np.concatenate([gold['TEXCOORD_0'], L_uv0])
gold['TEXCOORD_1'] = np.concatenate([gold['TEXCOORD_1'], L_uv1])
gold['I'] = np.concatenate([gold['I'], g['LI'] + n0])
# drop the old crown's vertices, which no triangle uses now
used = np.zeros(len(gold['POSITION']), bool)
used[gold['I'].ravel()] = True
remap = np.cumsum(used) - 1
for k in ('POSITION', 'NORMAL', 'TANGENT', 'TEXCOORD_0', 'TEXCOORD_1'):
    gold[k] = gold[k][used]
gold['I'] = remap[gold['I']]
tris = save_glb(OUT + '/king_left1.glb', j, prims)
Image.fromarray(alb, 'RGB').save(OUT + '/maps/king_left1_albedo.png', compress_level=9)
Image.fromarray(nrm, 'RGB').save(OUT + '/maps/king_left1_normal.png', compress_level=9)
Image.fromarray(orm, 'RGB').save(OUT + '/maps/king_left1_orm.png', compress_level=9)
sha = hashlib.sha256(open(OUT + '/king_left1.glb', 'rb').read()).hexdigest()
sheets['modelSha256'] = sha
json.dump(sheets, open(OUT + '/sheets.json', 'w'), indent=2)
open(OUT + '/sheets.json', 'a').write('\n')
log['triangles'] = tris
log['model_sha256'] = sha
allP = np.concatenate([d['POSITION'] for d in prims])
log['bbox'] = [allP.min(0).tolist(), allP.max(0).tolist()]
json.dump(log, open(WORK + '/paint_log.json', 'w'), indent=1)
print(json.dumps(log, indent=1))
