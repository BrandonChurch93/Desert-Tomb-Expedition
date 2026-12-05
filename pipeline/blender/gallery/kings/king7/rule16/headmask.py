# Take 5: which texels belong to the face and upper neck (from the glb's own positions and UVs), kept as a mask for finish_maps.py.
import sys
import numpy as np
sys.path.insert(0, "/home/user/workspace/dte/out/work/king7_r16")
import glbio
from PIL import Image
PUB = "/home/user/workspace/dte/public/assets/gallery/kings/king7"
j, a = glbio.load(PUB + "/king7.glb")
pr = j["meshes"][0]["primitives"][0]
P = a[pr["attributes"]["POSITION"]].astype(np.float64)
UV = a[pr["attributes"]["TEXCOORD_0"]].astype(np.float64)
I = a[pr["indices"]].reshape(-1, 3)
S = Image.open(PUB + "/king7_albedo.png").size[0]
cy = P[I][:, :, 1].mean(1)
import os
# pass I: K7_HM_LOW lowers the mask's lower edge (world y; 0.05 = 0.814 H) so the collar and the neck's root take the face's soft treatment
sel = np.nonzero((cy > float(os.environ.get("K7_HM_LOW", "0.05"))) & (cy < 0.47))[0]
mask = np.zeros((S, S), np.uint8)
from PIL import ImageDraw
im = Image.new("L", (S, S), 0)
dr = ImageDraw.Draw(im)
n = 0
for t in sel:
    uv = UV[I[t]] * S
    if np.ptp(uv[:, 0]) > 300 or np.ptp(uv[:, 1]) > 300:
        continue
    dr.polygon([(float(uv[k, 0]), float(uv[k, 1])) for k in range(3)], fill=255, outline=255)
    n += 1
# work goes on (pass E): how near each texel lies to the sole (1 at the floor, falling off over some 9 cm), for the dark of the
# mound's foot where it meets the plinth
ib = Image.new("L", (S, S), 0)
db = ImageDraw.Draw(ib)
hb = cy + 2.8
for t in np.argsort(-hb):
    if hb[t] > 0.20:
        continue
    uv = UV[I[t]] * S
    if np.ptp(uv[:, 0]) > 300 or np.ptp(uv[:, 1]) > 300:
        continue
    val = int(255 * np.exp(-max(0.0, hb[t]) / 0.070))
    db.polygon([(float(uv[k, 0]), float(uv[k, 1])) for k in range(3)], fill=val, outline=val)
# pass J, point 5: the foot block's top just under the hem (the hem's proud edge cast a dark blot there in the occlusion and the
# crevice patina): a mask of that strip, so the finish can ease both there
it = Image.new("L", (S, S), 0)
dt_ = ImageDraw.Draw(it)
for t in np.argsort(hb):
    if hb[t] < 0.20 or hb[t] > float(os.environ.get("K7_BLOCKTOP_HI", "0.362")):
        continue
    uv = UV[I[t]] * S
    if np.ptp(uv[:, 0]) > 300 or np.ptp(uv[:, 1]) > 300:
        continue
    val = int(255 * min(1.0, (hb[t] - 0.20) / 0.06))
    dt_.polygon([(float(uv[k, 0]), float(uv[k, 1])) for k in range(3)], fill=val, outline=val)
# pass K, point 4: the centre band's strip on the robe's front between the hem and the crossed arms (T-E's band is a deeper gold
# than the arms: median 113,76,34 against ours 188,127,66 in the close): a mask, so the finish can deepen the band's own gold
iband = Image.new("L", (S, S), 0)
dband = ImageDraw.Draw(iband)
ibandh = Image.new("L", (S, S), 0)
dbandh = ImageDraw.Draw(ibandh)
_c = P[I].mean(1)
_hh = (_c[:, 1] + 2.8) / 3.5
_bh = float(os.environ.get("K7_BAND_MASK_HALF", "0.0203")) * 3.5
for t in np.nonzero((np.abs(_c[:, 2] + 75.4) < _bh) & (_c[:, 0] < 3.75) & (_c[:, 0] > float(os.environ.get("K7_BAND_MASK_X0", "3.505"))) & (_hh > 0.112) & (_hh < float(os.environ.get("K7_BAND_MASK_TOP", "0.71"))))[0]:  # the robe's own front only: the arms and fists lie before x 3.50
    uv = UV[I[t]] * S
    if np.ptp(uv[:, 0]) > 300 or np.ptp(uv[:, 1]) > 300:
        continue
    dband.polygon([(float(uv[k, 0]), float(uv[k, 1])) for k in range(3)], fill=255, outline=255)
    _v = 1 + int(254 * min(1.0, max(0.0, (_hh[t] - 0.112) / 0.448))); dbandh.polygon([(float(uv[k, 0]), float(uv[k, 1])) for k in range(3)], fill=_v, outline=_v)  # pass R: the band's height, 0.112 to 0.56 H, as grey
print("band mask: texels", int((np.asarray(iband) > 0).sum()))
# pass N (after try N3's front film): a dark, speckled blot with a saw-tooth edge stood on the foot block's front, left of the mid
# line: the bake's rays caught the robe's enamel lying just behind the block's drawn-in front. A mask of the block's front on that
# side (the gash lies on the other side and is not touched), so the finish can make those texels the block's plain gold.
ibf = Image.new("L", (S, S), 0)
dbf = ImageDraw.Draw(ibf)
iba = Image.new("L", (S, S), 0)
dba = ImageDraw.Draw(iba)
for t in np.nonzero((hb < float(os.environ.get("K7_BFRONT_HI", "0.29"))) & (hb > 0.03) & (_c[:, 2] < -75.4 + float(os.environ.get("K7_BFRONT_Z", "0.0"))) & (_c[:, 0] < 3.72))[0]:
    uv = UV[I[t]] * S
    if np.ptp(uv[:, 0]) > 300 or np.ptp(uv[:, 1]) > 300:
        continue
    # try N5: the gash's own dark line is paint of the same kind, so a box round the gash (right of the mid line, low) is left out
    # of the mask "bfront"; "bfall" is the block's whole front, so the finish can fade the mend out towards the gash without an edge
    dba.polygon([(float(uv[k, 0]), float(uv[k, 1])) for k in range(3)], fill=255, outline=255)
    if _c[t, 2] > -75.4 + float(os.environ.get("K7_BFRONT_GZ", "9")) and hb[t] < float(os.environ.get("K7_BFRONT_GH", "0.26")):
        continue
    dbf.polygon([(float(uv[k, 0]), float(uv[k, 1])) for k in range(3)], fill=255, outline=255)
print("block front mask: texels", int((np.asarray(ibf) > 0).sum()), "whole front", int((np.asarray(iba) > 0).sum()))
# pass O, step 6: the collar's rim round the neck (0.715 to 0.785 H, 0.09 to 0.30 m from the head's axis): a mask, so the finish
# can free it of the shade's veil and lift its mirror (it read as a dark plate under the chin)
icol = Image.new("L", (S, S), 0)
dcol = ImageDraw.Draw(icol)
_hv = (P[:, 1] + 2.8) / 3.5
_ax, _az = float(np.median(P[_hv > 0.90, 0])), float(np.median(P[_hv > 0.90, 2]))
_rr = np.hypot(_c[:, 0] - _ax, _c[:, 2] - _az)
for t in np.nonzero((_hh > float(os.environ.get("K7_O_COL_H0", "0.715"))) & (_hh < float(os.environ.get("K7_O_COL_H1", "0.785"))) & (_rr > 0.09) & (_rr < float(os.environ.get("K7_O_COL_R", "0.30"))))[0]:
    uv = UV[I[t]] * S
    if np.ptp(uv[:, 0]) > 300 or np.ptp(uv[:, 1]) > 300:
        continue
    dcol.polygon([(float(uv[k, 0]), float(uv[k, 1])) for k in range(3)], fill=255, outline=255)
print("collar mask: texels", int((np.asarray(icol) > 0).sum()), "axis x %.3f z %.3f" % (_ax, _az))
# pass R, point 4: the two closed lids (each a smooth dome): the triangles on the face's front inside an ellipse about each eye
# (middle 0.8735 H up and 0.0215 H to either side of the mid line; half axes K7_R_EYE_MA across and K7_R_EYE_MB up, of H), so the
# finish can lift the bake's occlusion there: the bake reads the dome as lying in the socket's hollow and paints it dark
ieye = Image.new("L", (S, S), 0)
deye = ImageDraw.Draw(ieye)
_ce = P[I].mean(1)
_ezl, _elat = (_ce[:, 1] + 2.8) / 3.5, np.abs(_ce[:, 2] + 75.4) / 3.5
_eer = ((_elat - 0.0215) / float(os.environ.get("K7_R_EYE_MA", "0.0150"))) ** 2 + ((_ezl - float(os.environ.get("K7_R_EYE_MZ", "0.8735"))) / float(os.environ.get("K7_R_EYE_MB", "0.0100"))) ** 2
for t in np.nonzero((_eer < 1.0) & (_ce[:, 0] < 3.75))[0]:
    uv = UV[I[t]] * S
    if np.ptp(uv[:, 0]) > 300 or np.ptp(uv[:, 1]) > 300:
        continue
    deye.polygon([(float(uv[k, 0]), float(uv[k, 1])) for k in range(3)], fill=255, outline=255)
print("eye mask: texels", int((np.asarray(ieye) > 0).sum()))
# pass R (the lead's eye: "the cube under the feet reads pale"): the whole foot block (all triangles under K7_R_BLOCK_H of the height),
# so the finish can lower its occlusion (it stood at 0.85 where the cheek has 0.63)
iblk = Image.new("L", (S, S), 0)
dblk = ImageDraw.Draw(iblk)
for t in np.nonzero(_ezl < float(os.environ.get("K7_R_BLOCK_H", "0.076")))[0]:
    uv = UV[I[t]] * S
    if np.ptp(uv[:, 0]) > 300 or np.ptp(uv[:, 1]) > 300:
        continue
    dblk.polygon([(float(uv[k, 0]), float(uv[k, 1])) for k in range(3)], fill=255, outline=255)
print("block mask: texels", int((np.asarray(iblk) > 0).sum()))
# pass T, point 6 (the lead: "bring the gold's chroma nearer S09's in the shaded parts (upper arm, block), not in the lit face"): the
# upper arms with the shoulders' caps (triangles between K7_T_UARM_Z0 and K7_T_UARM_Z1 of the height, further than K7_T_UARM_L of H
# from the mid line, and not before the chest: the blades and the fists stay out), so the finish can lower the albedo's saturation there
iua = Image.new("L", (S, S), 0)
dua = ImageDraw.Draw(iua)
for t in np.nonzero((_ezl > float(os.environ.get("K7_T_UARM_Z0", "0.56"))) & (_ezl < float(os.environ.get("K7_T_UARM_Z1", "0.775"))) & (_elat > float(os.environ.get("K7_T_UARM_L", "0.098"))) & (_ce[:, 0] > float(os.environ.get("K7_T_UARM_X", "3.50"))))[0]:
    uv = UV[I[t]] * S
    if np.ptp(uv[:, 0]) > 300 or np.ptp(uv[:, 1]) > 300:
        continue
    dua.polygon([(float(uv[k, 0]), float(uv[k, 1])) for k in range(3)], fill=255, outline=255)
print("upper arm mask: texels", int((np.asarray(iua) > 0).sum()))
np.savez_compressed("/home/user/workspace/dte/out/work/king7_r16_t5/head_mask.npz", head=np.asarray(im), uarm=np.asarray(iua), eye=np.asarray(ieye), bandh=np.asarray(ibandh), block=np.asarray(iblk), base=np.asarray(ib), btop=np.asarray(it), band=np.asarray(iband), bfront=np.asarray(ibf), bfall=np.asarray(iba), collar=np.asarray(icol))
print("head mask: triangles", n, "texels", int((np.asarray(im) > 0).sum()))
