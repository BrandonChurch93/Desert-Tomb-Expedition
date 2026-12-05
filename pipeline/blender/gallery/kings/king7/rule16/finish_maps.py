# Take 3: the gold's finish, on the baked maps (raw copies kept in out/work/king7_r16_t3/raw): metal 1.0 on the gold, roughness 0.18 to 0.28 on
# the raised gold, rougher and darker (bronze patina) where the baked occlusion is deep; the enamel cells rough 0.55 to 0.72.
import sys, os, json, hashlib
import numpy as np
from PIL import Image
RAW, PUB = sys.argv[1], sys.argv[2]
GOLD = np.array([float(x) for x in os.environ.get("K7_GOLD", "216,146,52").split(",")])
PAT = np.array([30.0, 19.0, 10.0])
A = np.asarray(Image.open(RAW + "/king7_albedo.png").convert("RGB")).astype(np.float64)
O = np.asarray(Image.open(RAW + "/king7_orm.png").convert("RGB")).astype(np.float64) / 255.0
ao, r, m = O[..., 0], O[..., 1], O[..., 2]
# pass J, point 5: the dark blot on the foot block's top was the bake itself: under the hem's proud edge some texels of the block
# came out half enamel (metal 0.3 to 0.6 where the gold has 1.0), and the finish painted them black. The block's top has no
# enamel at all: inside its mask (headmask.py, "btop") such texels are made the block's own plain gold before anything else.
_HMP = "/home/user/workspace/dte/out/work/king7_r16_t5/head_mask.npz"
if float(os.environ.get("K7_BLOCKTOP", "0")) > 0 and os.path.exists(_HMP) and "btop" in np.load(_HMP):
    _btm = np.load(_HMP)["btop"].astype(np.float64) / 255.0 > 0.5
    _good = _btm & (m > 0.9)
    _bad = _btm & (m <= 0.9) & (A.sum(-1) > 0)
    if _good.any() and _bad.any():
        A[_bad] = np.median(A[_good], axis=0)
        r[_bad] = np.median(r[_good]); m[_bad] = 1.0; ao[_bad] = np.maximum(ao[_bad], np.median(ao[_good]))
    print("block top: half-enamel texels made plain gold", int(_bad.sum()), "of", int(_btm.sum()))
from PIL import ImageFilter
# pass N: the blot on the foot block's front (headmask.py, "bfront"): texels there that the bake left half enamel (metal under 0.9)
# or darker than K7_N_BLOCKMEND_L of the block's own gold are made its plain gold; round them the occlusion is lifted to the
# block's median, so the patina does not paint the blot back.
if float(os.environ.get("K7_N_BLOCKMEND", "0")) > 0 and os.path.exists(_HMP) and "bfront" in np.load(_HMP):
    _bf = np.load(_HMP)["bfront"] > 127
    _cov = A.sum(-1) > 0
    _L = A.sum(-1)
    _good = _bf & _cov & (m > 0.9)
    _medL = np.median(_L[_good])
    _bad = _bf & _cov & ((m <= 0.9) | (_L < float(os.environ.get("K7_N_BLOCKMEND_L", "0.85")) * _medL))
    _sg = float(os.environ.get("K7_N_BLOCKMEND_FADE", "0"))
    if _sg > 0 and "bfall" in np.load(_HMP):  # try N5: the mend fades out over some _sg texels towards the gash's box (a thinning speckle, no edge)
        _all = np.load(_HMP)["bfall"] > 127
        _soft = np.asarray(Image.fromarray(np.load(_HMP)["bfront"]).filter(ImageFilter.GaussianBlur(_sg))).astype(np.float64) / 255.0
        _soft = np.clip((_soft - 0.08) / 0.84, 0.0, 1.0)
        _bad = _all & _cov & ((m <= 0.9) | (_L < float(os.environ.get("K7_N_BLOCKMEND_L", "0.85")) * _medL)) & (np.random.default_rng(7).random(_soft.shape) < _soft)
        _good = _all & _cov & (m > 0.9)
        _bf = _all
    _good = _good & ~_bad
    _reg = (np.asarray(Image.fromarray((_bad * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(2 * int(os.environ.get("K7_N_BLOCKMEND_R", "10")) + 1))) > 0) & _bf & _cov
    A[_bad] = np.median(A[_good], axis=0)
    r[_bad] = np.median(r[_good]); m[_bad] = 1.0
    ao[_reg] = np.maximum(ao[_reg], np.median(ao[_good]))
    print("pass N: block front mended: bad texels", int(_bad.sum()), "region", int(_reg.sum()), "of", int((_bf & _cov).sum()), "median L", _medL, "median ao", float(np.median(ao[_good])))
# work goes on (Dec 4, afternoon): the gold rims round the enamel cells wider (the gold grown by GROW px into the enamel), the
# red dots larger; so the rims carry in the hall's views, where a cell is a few pixels wide
GROW = int(os.environ.get("K7_RIM_GROW", "0"))
DOT = int(os.environ.get("K7_DOT_GROW", "1"))
def _mx(a, k):
    return np.asarray(Image.fromarray(np.clip(a * 255, 0, 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(2 * k + 1))).astype(np.float64) / 255.0
filled = A.sum(-1) > 0
m0 = m.copy()
lum = A.mean(-1)
redw0 = np.clip((A[..., 0] - np.maximum(A[..., 1], A[..., 2]) - 28.0) / 40.0, 0, 1)
redw0 = redw0 * (m0 < 0.3)  # the dots only: the gold itself is red-heavy
if GROW > 0:
    mg = _mx(m0, GROW)
    lg = _mx(np.where(m0 > 0.6, lum, 0.0) / 255.0, GROW) * 255.0
    new = filled & (mg > 0.6) & (m0 <= 0.6) & (_mx(redw0, DOT + 1) < 0.05)
    m = np.where(new, mg, m0)
    lum = np.where(new, lg, lum)
    print("rims grown: texels", int(new.sum()))
g = np.clip((m - 0.3) / 0.4, 0, 1)
gm = m > 0.6
ao_img = Image.fromarray(np.clip(ao * 255, 0, 255).astype(np.uint8))
ao_bl = np.asarray(ao_img.filter(ImageFilter.GaussianBlur(14))).astype(np.float64) / 255.0
ao_med = float(np.median(ao[gm & (ao > 0.02)]))
c = np.clip((ao_bl - ao) / 0.22, 0, 1) ** 1.2
c = np.maximum(c, 0.45 * np.clip((0.45 - ao_bl) / 0.45, 0, 1))  # broad shade: a lighter veil only
CREV = float(os.environ.get("K7_CREV", "0.92"))
lmed = float(np.median(lum[gm]))
rel = np.clip(lum / lmed, 0.3, float(os.environ.get("K7_REL_MAX", "1.02"))) ** float(os.environ.get("K7_GOLD_GAMMA", "1.8"))
gold = GOLD[None, None, :] * rel[..., None]
# take 4: beside the enamel cells (the robe's raised rims) the gold keeps its shine: little patina there
en_img = Image.fromarray(((m0 < 0.3) & (A.sum(-1) > 0)).astype(np.uint8) * 255)
near = np.clip(np.asarray(en_img.filter(ImageFilter.GaussianBlur(9))).astype(np.float64) / 255.0 / 0.10, 0, 1)
cg = c * (1 - 0.70 * near)
HM = "/home/user/workspace/dte/out/work/king7_r16_t5/head_mask.npz"
if os.path.exists(HM):  # take 5: the face keeps soft planes: its creases take less of the patina
    hm = np.asarray(Image.fromarray(np.load(HM)["head"]).filter(ImageFilter.GaussianBlur(3))).astype(np.float64) / 255.0
    cg = cg * (1 - float(os.environ.get("K7_FACE_SOFT", "0.35")) * hm)
    # pass R, point 4: the closed lids take none of the crevice patina (K7_R_EYE_LIFT of it taken off inside headmask.py's "eye")
    _em = np.asarray(Image.fromarray(np.load(HM)["eye"]).filter(ImageFilter.GaussianBlur(2))).astype(np.float64) / 255.0 if "eye" in np.load(HM) else np.zeros_like(hm)
    cg = cg * (1 - float(os.environ.get("K7_R_EYE_LIFT", "0")) * _em)
    print("head mask applied", int((hm > 0.5).sum()))
gold = gold * (1 + 0.06 * near[..., None])
# pass G, after the third take: T-E's rims are thin and dim beside the black (gold 11.9 % of the robe's field); the rims' gold is
# drawn down where enamel lies on both sides of it (near_t: the plain gold's borders keep theirs)
_rd = float(os.environ.get("K7_RIM_DIM", "0"))
near_t = np.clip((np.asarray(en_img.filter(ImageFilter.GaussianBlur(3))).astype(np.float64) / 255.0 - 0.5) / 0.3, 0, 1)
if _rd > 0:
    gold = gold * (1 - _rd * near_t[..., None])
# pass R, point 3: T-E's wires read pale beside the black (chroma about 20 where ours stood at 46 under the hall's orange fire): the
# rims' gold between the enamel is drawn toward its own grey by K7_R_RIM_PALE (0: as before); the plain gold's borders keep theirs
_rp = float(os.environ.get("K7_R_RIM_PALE", "0"))
if _rp > 0:
    _gl = (0.2126 * gold[..., 0] + 0.7152 * gold[..., 1] + 0.0722 * gold[..., 2])[..., None]
    gold = gold * (1 - _rp * near_t[..., None]) + _gl * _rp * near_t[..., None]
# work goes on: aged gold, not one even tone: (a) a warm amber veil where the figure is in broad shade (under the arms, the
# folds, the neck, round the mound), (b) a soft mottle over the plain gold, (c) the exposed ridges worn brighter and smoother
AMBER = np.array([float(x) for x in os.environ.get("K7_AMBER", "172,108,40").split(",")])  # pass K: by env
veil = np.clip((0.82 - ao_bl) / 0.45, 0, 1) * float(os.environ.get("K7_VEIL", "0.50")) * (1 - 0.6 * near)
if os.path.exists(HM):  # pass G: the face keeps its planes clean: less of the amber veil in its hollows
    veil = veil * (1 - float(os.environ.get("K7_FACE_VEIL", "0.0")) * hm)
_rng = np.random.default_rng(11)
def _noise(n):
    return np.asarray(Image.fromarray((_rng.random((n, n)) * 255).astype(np.uint8)).resize(ao.shape[::-1], Image.BICUBIC)).astype(np.float64) / 255.0 - 0.5
mott = (0.6 * _noise(24) + 0.3 * _noise(80) + 0.1 * _noise(320)) * 2.0
MOT = float(os.environ.get("K7_MOTTLE", "0.10"))
wear = np.clip((ao - ao_bl) / 0.10, 0, 1) * (1 - near)
gold = gold * (1 + MOT * mott[..., None] * (1 - near[..., None]))
bt = np.zeros_like(ao)
_bt = float(os.environ.get("K7_BLOCKTOP", "0"))
if _bt > 0.0 and os.path.exists(HM) and "btop" in np.load(HM):  # pass J, point 5: no dark blot on the block's top under the hem
    bt = _bt * np.asarray(Image.fromarray(np.load(HM)["btop"]).filter(ImageFilter.GaussianBlur(3))).astype(np.float64) / 255.0
    cg = cg * (1 - bt)
    veil = veil * (1 - bt)
# pass O, steps 4 and 6: the collar's rim and the centre band are polished gold in T-E; here they lay in the shade's veil and its
# crevice tone and read as a dark plate and a pale strip. K7_O_LIFT (0 = as before) frees both of veil and crevice by that share.
_ol = float(os.environ.get("K7_O_LIFT", "0"))
lift = np.zeros_like(ao)
if _ol > 0.0 and os.path.exists(HM) and "collar" in np.load(HM):
    _z = np.load(HM)
    lift = _ol * np.clip(np.asarray(Image.fromarray(np.maximum(_z["collar"], _z["band"])).filter(ImageFilter.GaussianBlur(2))).astype(np.float64) / 255.0, 0, 1)
    veil = veil * (1 - lift)
    cg = cg * (1 - float(os.environ.get("K7_O_LIFT_CREV", "0.7")) * lift)
gold = gold * (1 - veil[..., None]) + AMBER[None, None, :] * rel[..., None] * veil[..., None]
gold = gold * (1 + 0.05 * wear[..., None])
gold = gold * (1 - CREV * cg[..., None]) + PAT[None, None, :] * (CREV * cg[..., None])
bs = np.zeros_like(ao)
if os.path.exists(HM) and "base" in np.load(HM):  # pass E: the mound's foot darkens toward the plinth (dust and old patina where it stands)
    bs = np.asarray(Image.fromarray(np.load(HM)["base"]).filter(ImageFilter.GaussianBlur(2))).astype(np.float64) / 255.0
    bs = float(os.environ.get("K7_BASE_DARK", "0.70")) * bs ** 1.3
    gold = gold * (1 - bs[..., None]) + PAT[None, None, :] * 1.6 * bs[..., None]
_bd = float(os.environ.get("K7_BAND_DIM", "0"))
if _bd > 0.0 and os.path.exists(HM) and "band" in np.load(HM):  # pass K, point 4: the centre band a deeper gold, as T-E has it
    _bm = np.asarray(Image.fromarray(np.load(HM)["band"]).filter(ImageFilter.GaussianBlur(2))).astype(np.float64) / 255.0
    # pass R, point 5: T-E's band is evenly dark along its length (L* 37, 39, 32, 46 from the hem up); ours ran from L* 9 at the hem to 54
    # under the arms (the hall's mirror is dark low down). So the band's dim and its occlusion may be set by height: knots "H:value,..."
    _bhm = np.load(HM)["bandh"].astype(np.float64) if "bandh" in np.load(HM) else np.zeros_like(_bm)
    _bw = np.asarray(Image.fromarray(((_bhm > 0) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3))).astype(np.float64) / 255.0
    _bhh = 0.112 + 0.448 * np.asarray(Image.fromarray(_bhm.astype(np.uint8)).filter(ImageFilter.GaussianBlur(3))).astype(np.float64) / 255.0 / np.maximum(_bw, 1e-3)
    def _knots(name):
        kk = [tuple(float(v) for v in q.split(":")) for q in os.environ[name].split(",")]
        return np.interp(_bhh, [q[0] for q in kk], [q[1] for q in kk])
    _bdh = _knots("K7_R_BAND_DIM_KNOTS") if os.environ.get("K7_R_BAND_DIM_KNOTS") else _bd
    gold = gold * (1 - _bdh[..., None] * _bm[..., None]) if os.environ.get("K7_R_BAND_DIM_KNOTS") else gold * (1 - _bd * _bm[..., None])
    # pass R, point 5: the band's colour drawn toward T-E's (hue 71.6, chroma 31.8; ours stood at 62.1 and 44.7, too orange and too strong):
    # K7_R_BAND_TINT multiplies the band's red, green and blue
    _btn = np.array([float(v) for v in os.environ.get("K7_R_BAND_TINT", "1,1,1").split(",")])
    gold = gold * (1 + (_btn[None, None, :] - 1) * _bm[..., None])
# the enamel: jet black, the inlay dots carnelian red
redw = _mx(redw0, DOT) if DOT > 0 else redw0
enamel = np.array([float(x) for x in os.environ.get("K7_Q_FIELD", "6,7.5,13").split(",")])[None, None, :] * (1 - redw[..., None]) + np.array([float(x) for x in os.environ.get("K7_RED", "168,20,15").split(",")])[None, None, :] * redw[..., None]  # pass Q: the field's colour by env (T-E: matt black-brown, L* 7 to 9)
A2 = gold * g[..., None] + enamel * (1 - g[..., None])
rmed = float(np.median(r[gm]))
_ro = float(os.environ.get("K7_ROUGH_OFF", "0.0"))  # pass F: sharper highlights on the beaten gold
rg = np.clip(0.26 - _ro + (r - rmed) * 0.6, 0.22 - _ro, 0.30 - _ro)  # work goes on: satin, not mirror: soft broad highlights under the fire
rg = np.minimum(rg, 0.24) * near + rg * (1 - near)
rg = rg + cg * (0.64 - rg)
_rmin = float(os.environ.get("K7_O_ROUGH_MIN", "0.12"))  # pass O, step 7: the polished gold's lowest roughness, by env (0.12 before)
rg = np.clip(rg + float(os.environ.get("K7_O_VEIL_ROUGH", "0.16")) * veil + 0.05 * MOT / 0.10 * mott * (1 - near) - 0.04 * wear, _rmin, 0.70)
rg = np.clip(rg + 0.35 * bs, _rmin, 0.75)
if os.path.exists(HM):  # pass K, point 1: the face's gold a little more satin, so a crease does not mirror the fire as a streak
    rg = np.clip(rg + float(os.environ.get("K7_FACE_ROUGH", "0.0")) * hm, _rmin, 0.75)
rs = np.random.default_rng(7).random(r.shape)
_er = float(os.environ.get("K7_ENAMEL_ROUGH", "0.58"))  # pass F: the enamel glossy, as the sheet has it
re = np.clip(_er + (rs - 0.5) * 0.04, _er - 0.03, _er + 0.04) * (1 - redw) + 0.30 * redw
R2 = rg * g + re * (1 - g)
M2 = np.where(m > 0.5, 1.0, m * 0.5)
if os.environ.get("K7_RIM_SOLID", "0") == "1":  # a rim's half covered texels stay metal (a dimmer gold), so the line does not break into beads
    M2 = np.where(m > 0.5, 1.0, np.clip((m - 0.2) / 0.3, 0, 1))
# pass G: the hall's look multiplies the room's mirror on non-metal inlay (config/look.json, stoneEnvScale); on black glass that
# reads brown. The occlusion value of the black cells is lowered (the red drops keep theirs), which scales that mirror down.
_eao = float(os.environ.get("K7_ENAMEL_AO", "1.0"))
ao_gold = ao
_rao = float(os.environ.get("K7_RED_AO", "1.0"))
ao = ao * (1 - (1 - g) * ((1 - redw) * (1 - _eao) + redw * (1 - _rao)))
# pass M, point 4 (the lead: the bare gold reads pale, flat and greyish beside the neighbour's). MEASURED (goldmaps.py): the
# neighbour's occlusion value on its bare gold has the median 0.00, ours 0.75; the hall multiplies the room's mirror by that value,
# so ours mirrors the pale room in its hollows and the neighbour does not. The gold's own values stay; the shade in the hollows is
# deepened (the occlusion to the power K7_GOLD_AO_POW) and the whole scaled by K7_GOLD_AO. Both 1: as before.
_gao, _gpow = float(os.environ.get("K7_GOLD_AO", "1.0")), float(os.environ.get("K7_GOLD_AO_POW", "1.0"))
if _gao != 1.0 or _gpow != 1.0:
    ao = ao * (1 - g) + g * np.clip(ao, 0, 1) ** _gpow * _gao
ao = ao + (1 - ao) * bt * g
ao = ao + np.clip(float(os.environ.get("K7_O_LIFT_AO", "0.85")) - ao, 0, 1) * lift * g  # pass O: the collar's and the band's mirror lifted toward the open gold's
_qba = float(os.environ.get("K7_Q_BAND_AO", "-1"))  # pass Q: the centre band's own occlusion value (T-E's band: dark polished gold, L* 44 beside the face's 61; ours stood at 81 to 86)
if _qba >= 0.0 and os.path.exists(HM) and "band" in np.load(HM):
    _bm2 = np.clip(np.asarray(Image.fromarray(np.load(HM)["band"]).filter(ImageFilter.GaussianBlur(2))).astype(np.float64) / 255.0, 0, 1) * g
    ao = ao * (1 - _bm2) + (_knots("K7_R_BAND_AO_KNOTS") if os.environ.get("K7_R_BAND_AO_KNOTS") and _bd > 0.0 else _qba) * _bm2
if os.path.exists(HM):  # pass G: the face's creases mirror the room nearly as its planes do (no black blots in the folds)
    ao = ao + (_gao - ao) * float(os.environ.get("K7_FACE_AO", "0.0")) * hm * g  # pass M: the face is lifted to the gold's own scale (K7_GOLD_AO), not past it
    ao = np.clip(ao, 0.0, 1.0)  # pass R: K7_FACE_AO below 0 deepens the face's own shade (brow, nose, lips) instead of lifting it
    # pass R, point 4: and their occlusion is lifted toward K7_R_EYE_AO (the open cheek's level), by K7_R_EYE_LIFT
    ao = ao + np.clip(float(os.environ.get("K7_R_EYE_AO", "0.80")) - ao, 0, 1) * float(os.environ.get("K7_R_EYE_LIFT", "0")) * _em * g
if os.path.exists(HM) and "block" in np.load(HM):  # pass R: the foot block's occlusion lowered by K7_R_BLOCK_DIM (it read pale beside T-E's)
    _blk = np.asarray(Image.fromarray(np.load(HM)["block"]).filter(ImageFilter.GaussianBlur(1))).astype(np.float64) / 255.0
    ao = ao * (1 - float(os.environ.get("K7_R_BLOCK_DIM", "0")) * _blk * g)
O2 = np.stack([ao, R2, M2], -1)
IM = "/home/user/workspace/dte/out/work/king7_r16_t3/iris_mask.npz"
if os.path.exists(IM) and os.environ.get("K7_IRIS", "1") == "1":
    mk = np.load(IM)
    wi, wp = mk["iris"] * 0.70, mk["pupil"] * 0.92
    A2 = A2 * (1 - wi[..., None]) + np.array([58.0, 34.0, 14.0])[None, None, :] * wi[..., None]
    A2 = A2 * (1 - wp[..., None]) + np.array([10.0, 7.0, 5.0])[None, None, :] * wp[..., None]
    R2 = R2 * (1 - wi) + 0.42 * wi
    O2 = np.stack([ao, R2, M2], -1)
    print("iris applied", int((wi > 0.3).sum()))
# pass T, point 6: the gold's chroma in the hall stood 14 to 16 over S09's king on the upper arm and the foot block (in shade), by 5
# or less on the lit face. The albedo's saturation is lowered on the block (K7_T_BLOCK_DESAT) and the upper arms (K7_T_UARM_DESAT)
# only, at equal luminance; the face, the chest's band and the forearms keep theirs. Both 0 at default.
if os.path.exists(HM) and (float(os.environ.get("K7_T_BLOCK_DESAT", "0")) > 0 or float(os.environ.get("K7_T_UARM_DESAT", "0")) > 0):
    _z = np.load(HM)
    _wd = np.zeros(A2.shape[:2])
    if "block" in _z:
        _wd += float(os.environ.get("K7_T_BLOCK_DESAT", "0")) * np.asarray(Image.fromarray(_z["block"]).filter(ImageFilter.GaussianBlur(4))).astype(np.float64) / 255.0
    if "uarm" in _z:
        _wd += float(os.environ.get("K7_T_UARM_DESAT", "0")) * np.asarray(Image.fromarray(_z["uarm"]).filter(ImageFilter.GaussianBlur(6))).astype(np.float64) / 255.0
    _wd = np.clip(_wd, 0, 1) * (M2 > 0.5)
    _lum = A2 @ np.array([0.2126, 0.7152, 0.0722])
    A2 = A2 + (_lum[..., None] - A2) * _wd[..., None]
    print("pass T: albedo's saturation lowered on block and upper arms: texels", int((_wd > 0.02).sum()), "largest", float(_wd.max()))
Image.fromarray(np.clip(A2 + 0.5, 0, 255).astype(np.uint8)).save(PUB + "/king7_albedo.png", optimize=False)
# work goes on: the robe's relief stronger: the baked tangent normal's slope scaled up on and beside the enamel cells
NB = float(os.environ.get("K7_RELIEF", "2.2"))
Nm = np.asarray(Image.open(RAW + "/king7_normal.png").convert("RGB")).astype(np.float64) / 255.0 * 2.0 - 1.0
kk = 1.0 + (NB - 1.0) * near
if os.path.exists(HM):  # pass K, point 1: the face's fine baked relief eased (its form is in the mesh), so the gold lies smooth there
    kk = kk * (1.0 - float(os.environ.get("K7_FACE_NFLAT", "0.0")) * hm)
Nm[..., 0] *= kk
Nm[..., 1] *= kk
Nm /= np.linalg.norm(Nm, axis=-1, keepdims=True) + 1e-9
Image.fromarray(np.clip((Nm * 0.5 + 0.5) * 255 + 0.5, 0, 255).astype(np.uint8)).save(PUB + "/king7_normal.png", optimize=False)
Image.fromarray(np.clip(O2 * 255 + 0.5, 0, 255).astype(np.uint8)).save(PUB + "/king7_orm.png", optimize=False)
mp = PUB + "/manifest.json"
man = json.load(open(mp))
for f in man["files"]:
    fp = os.path.join("/home/user/workspace/dte", f["path"])
    if os.path.exists(fp):
        d = open(fp, "rb").read()
        f["bytes"] = len(d)
        f["sha256"] = hashlib.sha256(d).hexdigest()
open(mp, "w").write(json.dumps(man, indent=2, ensure_ascii=False) + "\n")
print("finish: ao median on gold", round(ao_med, 3), "crevice share >0.5:", round(float((c[gm] > 0.5).mean()), 3), "gold albedo mean", A2[gm].mean(0).round(1), "rough gold p10/50/90", np.percentile(R2[gm], [10, 50, 90]).round(3), "enamel rough p50", round(float(np.median(R2[m < 0.3])), 3))
