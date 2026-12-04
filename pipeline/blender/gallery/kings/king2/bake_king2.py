"""King 2: surfaces, maps baked on the figure's own mesh, the model and its manifest.

  blender --background --python pipeline/blender/gallery/kings/king2/bake_king2.py [-- 2048]

Reads  out/work/k2/king2_build.blend (build_king2.py).
Writes public/assets/gallery/kings/king2/king2.glb, king2_albedo.png, king2_normal.png, king2_orm.png, manifest.json
and    out/work/k2/king2_baked.blend (for the stills; never committed).

No outside picture is used: every surface is a procedural shader written here (gold with hammer marks, stone inlay
inside raised gold rims, pale dust on upper faces). The bakes are emission, ambient occlusion and tangent normal
passes of the mesh itself: no second mesh, no cage. ORM: R = ambient occlusion, G = roughness, B = metallic.
"""
import hashlib, json, math, os, sys

import bpy
import numpy as np
from mathutils import Matrix

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.abspath(os.path.join(HERE, "..", "..")))
from common import REPO_ROOT, export_glb, smart_uv_unwrap  # noqa: E402

WORK = os.path.join(REPO_ROOT, "out", "work", "k2")
PUB = os.path.join(REPO_ROOT, "public", "assets", "gallery", "kings", "king2")
argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
SIZE = int(argv[0]) if argv else 2048


def srgb(r, g, b):
    f = lambda c: ((c / 255.0 + 0.055) / 1.055) ** 2.4 if c / 255.0 > 0.04045 else c / 255.0 / 12.92
    return (f(r), f(g), f(b), 1.0)


# Colours named from the sheet T-D (display values sampled by measure_sheet.py in the lit middle of each surface),
# set a little lighter than the sampled pixel because the sheet's pixel is the surface under its light.
# Follow-up 10: the blade shall read grey beside the gold in the hall. As a full metal (metalness 1.00, albedo
# (158, 163, 172), roughness 0.36 to 0.50) it had no colour of its own to show: it mirrored the warm hall and read
# bronze. Now a cool grey, a third metal, a little rougher: the lit grey shows beside the mirrored gold.
FOREHEAD_LINE_W, FOREHEAD_LINE_GAIN = 0.016, 2.2   # follow-up 17: the grooves' half width (parts of the eyes' distance) and their weight over the face's other lines
FACE_LINE_DARK = 0.25   # follow-up 13: 0.70 cut the face by sharp dark creases (the lead: "reads as a mask"); the lines are now faint and soft, the forms are in the mesh
# Tried in the hall on the landed build (face view, the blade's box): metalness 1.00 median sRGB (60, 29, 14),
# saturation 0.79; (150, 162, 182) at 0.55: (73, 43, 29), 0.59; (128, 152, 198) at 0.30: (59, 42, 34), 0.41; the gold
# of the cap beside it 0.92. The albedo is bluer than the sheet's blade (166, 150, 144): the hall's fire takes the blue.
STEEL_SRGB, STEEL_METAL, STEEL_ROUGH = (128, 152, 198), 0.30, (0.46, 0.60)
# King 1's gold, measured in its maps by the lead's audit: sRGB luminance 0.80, metalness 0.88, roughness 0.34.
GOLD_A, GOLD_B = srgb(255, 222, 140), srgb(246, 208, 122)   # baked with grime: luminance about 0.80
GOLD_METAL = 0.91
# The sheet's scales as lit there, medians by code: red (99, 39, 33), green (48, 72, 54), blue (43, 41, 71): deep and matt.
STONE = {"k2_inlay_red": srgb(122, 44, 38), "k2_inlay_green": srgb(54, 90, 66), "k2_inlay_blue": srgb(50, 48, 98)}
BEARD, MOUSTACHE, STEEL = srgb(82, 84, 138), srgb(100, 104, 150), srgb(*STEEL_SRGB)   # the moustache is the beard's blue stone, a tone lighter, as on the sheet
DUST, GRIME = srgb(178, 160, 132), srgb(46, 32, 20)
STEEL_EDGE = srgb(222, 225, 230)
SHEET_BEARD = (76, 77, 115)
# Follow-up 11: the beard's colour is the sheet's lit ridges (measure_sheet_8.py: the upper quarter by lightness of
# the beard's blue-hued pixels, median sRGB (99, 100, 139); the grooves, the lower quarter, (56, 56, 91)), not the
# mean over ridges and grooves. The stone is matt (roughness 0.80; 0.62 until then mirrored the warm hall).
ARM_PATINA = 0.30   # follow-up 17: a patina over the arms and hands as a whole (the arm's p50 on the maps still 0.465, the sheet's 0.273)
ARM_UNDER = (0.05, 0.60, 0.78)   # follow-up 18: the arms' faces that look down: ramp of the normal's downward share, and the patina's weight there
ARM_TURN = (0.03, 0.22, 0.88)   # follow-up 17: (0.05, 0.30, 0.72) until then #  # follow-up 16: the arms' turning sides, ramp of the wide occlusion and its weight
BEARD_HUE, BEARD_SAT, BEARD_VAL = 238.6, 1.09, 1.027   # follow-up 17: back to the sheet's (76, 77, 116), saturation 0.34 (1.28 and 1.30 in follow-up 16 gave (87, 89, 144), above the sheet)
BEARD_RIDGE, BEARD_GROOVE, BEARD_ROUGH = srgb(99, 100, 139), srgb(56, 56, 91), 0.80
# Follow-up 11: surface sheets made with the workspace's picture generator, the sheet T-D and LOOK passed as
# references (generated/RECIPE.md). They stay untouched; this script reads them and bakes what it makes of them.
GEN = os.path.join(HERE, "generated")
GEN_STONES, GEN_GOLD = "king2_scale_stones_gen_take1.png", "king2_gold_wear_gen_take3.png"   # follow-up 13: take 3 of 4 (generated/RECIPE.md); take 1 until then
GEN_BEARD, GEN_STEEL = "king2_beard_lapis_gen_take2.png", "king2_blade_steel_gen_take1.png"   # follow-up 12; follow-up 13: the beard's take 2 of 4 (wavy strands, as the sheet's)
FOLD_W = 0.0032   # the joint folds' half width, metres (a texel of the 2048 maps is about 2 mm on the hands)
STONE_BAND = {"k2_inlay_red": 0, "k2_inlay_green": 1, "k2_inlay_blue": 2}   # the sheet's three bands, from the top
IRIS_R, IRIS_DOWN = 0.50, 0.22   # the iris line's radius and how far its middle lies under the eye's, parts of the eyeball's radius
HEART = (0.80, 1.40)      # the scale's tone at its rim and at its heart (the sheet's scales have a lighter heart)


def gen_stats():
    """Per band of the stones' sheet the mean linear colour; of the gold's sheet the mean and spread of its tone."""
    out = {}
    lin = lambda v: np.where(v > 0.04045, ((v + 0.055) / 1.055) ** 2.4, v / 12.92)
    img = bpy.data.images.load(os.path.join(GEN, GEN_STONES), check_existing=True)
    w, h = img.size
    px = np.empty(w * h * 4, dtype=np.float32); img.pixels.foreach_get(px)
    px = lin(px.reshape(h, w, 4)[..., :3])            # row 0 is the picture's bottom
    for name, band in STONE_BAND.items():
        r0, r1 = int(h * ((2 - band) / 3 + 0.04)), int(h * ((3 - band) / 3 - 0.04))
        out[name] = tuple(float(q) for q in px[r0:r1].reshape(-1, 3).mean(0))
    gimg = bpy.data.images.load(os.path.join(GEN, GEN_GOLD), check_existing=True)
    gimg.colorspace_settings.name = "Non-Color"
    w, h = gimg.size
    px = np.empty(w * h * 4, dtype=np.float32); gimg.pixels.foreach_get(px)
    lum = px.reshape(h, w, 4)[..., :3] @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
    out["gold"] = (float(lum.mean()), float(lum.std()))
    out["img_stones"], out["img_gold"] = img, gimg
    for key, fn in (("beard", GEN_BEARD), ("steel", GEN_STEEL)):      # follow-up 12: their tone only, as the gold's
        im = bpy.data.images.load(os.path.join(GEN, fn), check_existing=True)
        im.colorspace_settings.name = "Non-Color"
        w, h = im.size
        px = np.empty(w * h * 4, dtype=np.float32); im.pixels.foreach_get(px)
        lum = px.reshape(h, w, 4)[..., :3] @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
        out[key] = (float(lum.mean()), float(lum.std())); out["img_" + key] = im
    return out


def gen_tone(g, nt, P, key, scale):
    """A generated sheet's tone over its mean (1.0: the mean), laid by box projection in the king's own space."""
    mp = g.node("ShaderNodeMapping")
    nt.links.new(P, mp.inputs["Vector"]); mp.inputs["Scale"].default_value = (scale, scale, scale)
    t = g.node("ShaderNodeTexImage", image=GEN_STATS["img_" + key], projection="BOX", projection_blend=0.2)
    nt.links.new(mp.outputs["Vector"], t.inputs["Vector"])
    bw = g.node("ShaderNodeRGBToBW"); nt.links.new(t.outputs["Color"], bw.inputs["Color"])
    return g.math("DIVIDE", bw.outputs["Val"], GEN_STATS[key][0])


def scale_col(g, nt, col, k):
    n = g.node("ShaderNodeVectorMath", operation="SCALE")
    g.set(n.inputs[0], col); nt.links.new(k, n.inputs["Scale"])
    return n.outputs[0]


GEN_STATS = None


class G:
    """A small helper over one node tree."""

    def __init__(self, nt):
        self.nt, self.N, self.L = nt, nt.nodes, nt.links

    def node(self, kind, **props):
        n = self.N.new(kind)
        for k, v in props.items():
            setattr(n, k, v)
        return n

    def set(self, sock, v):
        if isinstance(v, (int, float)):
            sock.default_value = v
        elif isinstance(v, tuple):
            sock.default_value = v
        else:
            self.L.new(v, sock)

    def math(self, op, a, b=None, clamp=False):
        n = self.node("ShaderNodeMath", operation=op, use_clamp=clamp)
        self.set(n.inputs[0], a)
        if b is not None:
            self.set(n.inputs[1], b)
        return n.outputs[0]

    def mix(self, fac, a, b):
        n = self.node("ShaderNodeMix", data_type="RGBA")
        self.set(n.inputs["Factor"], fac); self.set(n.inputs[6], a); self.set(n.inputs[7], b)
        return n.outputs[2]

    def lerp(self, fac, a, b):
        n = self.node("ShaderNodeMix", data_type="FLOAT")
        self.set(n.inputs["Factor"], fac); self.set(n.inputs[2], a); self.set(n.inputs[3], b)
        return n.outputs[0]

    def ramp(self, v, lo, hi):
        n = self.node("ShaderNodeMapRange", interpolation_type="SMOOTHSTEP")
        self.set(n.inputs["Value"], v); n.inputs["From Min"].default_value = lo; n.inputs["From Max"].default_value = hi
        return n.outputs["Result"]

    def noise(self, vec, scale, detail=3.0, rough=0.55):
        n = self.node("ShaderNodeTexNoise")
        self.L.new(vec, n.inputs["Vector"]); n.inputs["Scale"].default_value = scale
        n.inputs["Detail"].default_value = detail; n.inputs["Roughness"].default_value = rough
        return n.outputs["Fac"]

    def bump(self, height, strength, dist, normal=None):
        n = self.node("ShaderNodeBump")
        n.inputs["Strength"].default_value = strength; n.inputs["Distance"].default_value = dist
        self.L.new(height, n.inputs["Height"])
        if normal is not None:
            self.L.new(normal, n.inputs["Normal"])
        return n.outputs["Normal"]


def build_material(mat):
    """Returns the sockets (colour, roughness, metallic, gold mask, dust mask) and wires the surface."""
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    g = G(nt)
    tc = g.node("ShaderNodeTexCoord")
    P = tc.outputs["Object"]            # the king's own space, metres
    geo = g.node("ShaderNodeNewGeometry")
    name = mat.name

    # Gold: polished, with hammer marks (small shallow dimples) and a slow change of tone.
    tone = g.noise(P, 5.0)
    gold_col = g.mix(tone, GOLD_A, GOLD_B)
    vor = g.node("ShaderNodeTexVoronoi", feature="F1")
    nt.links.new(P, vor.inputs["Vector"]); vor.inputs["Scale"].default_value = 64.0
    dimple = g.ramp(vor.outputs["Distance"], 0.0, 0.55)
    gold_rough = g.lerp(g.noise(P, 21.0), 0.21, 0.31)       # burnished, with fine wear only
    # Follow-up 6 (f), in the normal and roughness maps only: fine hammer marks (shallow dishes about 2 cm across),
    # a few small dents, fine scratches in two directions.
    vh = g.node("ShaderNodeTexVoronoi", feature="SMOOTH_F1")
    nt.links.new(P, vh.inputs["Vector"]); vh.inputs["Scale"].default_value = 46.0
    ham = g.ramp(vh.outputs["Distance"], 0.0, 0.5)
    vd = g.node("ShaderNodeTexVoronoi", feature="F1")
    nt.links.new(P, vd.inputs["Vector"]); vd.inputs["Scale"].default_value = 6.0
    dent = g.math("MULTIPLY", g.math("SUBTRACT", 1.0, g.ramp(vd.outputs["Distance"], 0.03, 0.14)), g.ramp(g.noise(P, 2.3), 0.58, 0.66))
    def scratches(rot, seed):
        mp = g.node("ShaderNodeMapping")
        nt.links.new(P, mp.inputs["Vector"])
        mp.inputs["Rotation"].default_value = (0.3 * seed, rot, 0.2)
        mp.inputs["Location"].default_value = (seed * 3.1, seed * 1.7, 0.0)
        mp.inputs["Scale"].default_value = (1.6, 30.0, 30.0)   # at 70 the lines were thinner than a texel and baked as specks
        nz = g.node("ShaderNodeTexNoise")
        nt.links.new(mp.outputs["Vector"], nz.inputs["Vector"]); nz.inputs["Scale"].default_value = 1.0
        nz.inputs["Detail"].default_value = 1.0; nz.inputs["Roughness"].default_value = 0.4
        return g.ramp(nz.outputs["Fac"], 0.66, 0.74)
    scr = g.math("MAXIMUM", scratches(0.55, 1.0), scratches(-0.9, 2.0))
    scr = g.math("MAXIMUM", scr, scratches(1.9, 3.0))       # follow-up 9: a third direction, and all three deeper
    # Follow-up 11: the gold's wear from the generated sheet (generated/king2_gold_wear_gen_take1.png), laid by box
    # projection in the king's own space, one tile to 0.6 m; its tone goes into roughness and normal only.
    global GEN_STATS
    if GEN_STATS is None:
        GEN_STATS = gen_stats()
    wmap = g.node("ShaderNodeMapping")
    nt.links.new(P, wmap.inputs["Vector"]); wmap.inputs["Scale"].default_value = (1.65, 1.65, 1.65)
    wtex = g.node("ShaderNodeTexImage", image=GEN_STATS["img_gold"], projection="BOX", projection_blend=0.3)
    nt.links.new(wmap.outputs["Vector"], wtex.inputs["Vector"])
    wbw = g.node("ShaderNodeRGBToBW"); nt.links.new(wtex.outputs["Color"], wbw.inputs["Color"])
    wm, ws = GEN_STATS["gold"]
    wear = wbw.outputs["Val"]                                # the sheet's tone, 0 to 1
    wear_dark = g.ramp(wear, wm + 2.0 * ws, wm - 2.0 * ws)   # 1 where the sheet is tarnished, 0 where it is bright
    # Follow-up 9: the face's fine lines, in the normal and roughness maps only. Read on the sheet: wavy lines on the
    # forehead that rise over each brow, two upright lines between the brows, two or three arcs under each eye,
    # short lines that fan from the eyes' outer corners. Lengths are parts of the eyes' distance d.
    face = 0.0
    kob = next((o for o in bpy.data.objects if "k2_eye_l" in o.keys()), None)
    if kob is not None:
        el, er = kob["k2_eye_l"], kob["k2_eye_r"]
        d = abs(el[0] - er[0]); cx0 = 0.5 * (el[0] + er[0]); ze = 0.5 * (el[2] + er[2]); ey = 0.5 * (el[1] + er[1])
        w_cap = (kob["k2_cap_edge_z"] - ze) / d
        sp = g.node("ShaderNodeSeparateXYZ")
        nt.links.new(P, sp.inputs[0])
        M = g.math
        u = M("DIVIDE", M("SUBTRACT", sp.outputs["X"], cx0), d)
        au = M("ABSOLUTE", u)
        w = M("DIVIDE", M("SUBTRACT", sp.outputs["Z"], ze), d)
        gauss = lambda x, sg: M("EXPONENT", M("MULTIPLY", M("POWER", M("DIVIDE", x, sg), 2.0), -1.0))
        below = lambda x, lo, hi: M("SUBTRACT", 1.0, g.ramp(x, lo, hi))
        band = lambda x, lo, hi, soft: M("MULTIPLY", g.ramp(x, lo - soft, lo + soft), below(x, hi - soft, hi + soft))
        front = below(sp.outputs["Y"], ey + 0.35 * d, ey + 0.75 * d)
        sfh = M("SUBTRACT", w, M("MULTIPLY", gauss(M("SUBTRACT", au, 0.55), 0.35), 0.10))
        forehead = M("MULTIPLY", g.ramp(M("SINE", M("MULTIPLY", sfh, 2 * math.pi / 0.115)), 0.0, 0.95),
                     M("MULTIPLY", band(w, 0.54, w_cap - 0.03, 0.04), below(au, 1.0, 1.3)))
        if "k2_forehead_w" in kob.keys() and len(kob["k2_forehead_w"]) > 1:
            # follow-up 17: the forehead's lines are form in the mesh now (build_king2.py, FOREHEAD_LINES); the maps
            # follow them: the patina, the roughness and the normal map's cut lie in the mesh's own grooves
            fw = list(kob["k2_forehead_w"])
            wl = M("SUBTRACT", w, M("MULTIPLY", gauss(M("SUBTRACT", au, 0.45), 0.30), fw[-1]))   # follow-up 18: the wave as the build has it (0.45, 0.30)
            forehead = None
            fp = list(kob["k2_forehead_part"]) if "k2_forehead_part" in kob.keys() else [1.0] * (len(fw) - 1)   # follow-up 18: a fainter line is fainter in the maps too
            for wi, pi in zip(fw[:-1], fp):
                gi = gauss(M("SUBTRACT", wl, wi), FOREHEAD_LINE_W)
                if pi < 0.999:
                    gi = M("MULTIPLY", gi, pi)
                forehead = gi if forehead is None else M("MAXIMUM", forehead, gi)
            forehead = M("MULTIPLY", M("MULTIPLY", forehead, below(au, 0.38, 0.64)), FOREHEAD_LINE_GAIN)
        frown = M("MULTIPLY", gauss(M("SUBTRACT", au, 0.085), 0.03), band(w, 0.22, 0.62, 0.06))
        rr = M("SQRT", M("ADD", M("POWER", M("SUBTRACT", au, 0.5), 2.0), M("POWER", M("MULTIPLY", w, 1.25), 2.0)))
        under = M("MULTIPLY", g.ramp(M("COSINE", M("MULTIPLY", M("SUBTRACT", rr, 0.40), 2 * math.pi / 0.13)), 0.0, 0.95),
                  M("MULTIPLY", band(rr, 0.34, 0.60, 0.05), below(w, -0.16, -0.08)))
        under = M("MULTIPLY", under, 0.45)   # follow-up 13: the arcs under the eyes read as hard rings; fainter, fewer, soft
        th = M("ARCTAN2", w, M("SUBTRACT", au, 0.78))
        crow = M("MULTIPLY", g.ramp(M("COSINE", M("MULTIPLY", th, 8.0)), 0.15, 0.95),
                 M("MULTIPLY", band(au, 0.98, 1.24, 0.04), band(w, -0.28, 0.25, 0.05)))
        face = M("MULTIPLY", M("MAXIMUM", M("MAXIMUM", forehead, frown), M("MAXIMUM", under, crow)), front)
    # follow-up 13: the sheet's gold is worn and satin with dark hollows (the arm's lightness on the sheet: p05 over
    # p50 0.241; the maps still of follow-up 12: 0.727, a mirror). The wear sheet's dark patches are now a patina in
    # the albedo too (as the folds' patina: albedo and roughness, the gold under it stays metal) and the gold is rougher.
    # follow-up 14: darker and wider (the arm's p05 over p50 on the maps still was 0.738 with 0.60 over wm+0.5ws to wm-1.5ws; the sheet's 0.241)
    hollow = g.ramp(wear, wm + 0.6 * ws, wm - 1.0 * ws)      # the sheet's darker half only: 1 in its sooty patches
    # Follow-up 15: the dark off the rounds, into the hollows and creases. The lead saw the wear sheet's dark as
    # patches across the rounds of the fists, the arms and the brow. The sheet's patches now darken the albedo only
    # where the mesh's own cavity is (its occlusion over 0.15 m: 0 on a free round, 1 in a hollow), with a tenth
    # left on the rounds; in the roughness the wear stays everywhere (worn, satin).
    aoc = g.node("ShaderNodeAmbientOcclusion", samples=8, only_local=True)
    aoc.inputs["Distance"].default_value = 0.15
    cavity = g.ramp(g.math("SUBTRACT", 1.0, aoc.outputs["AO"]), 0.12, 0.50)
    hollow_c = g.math("MULTIPLY", hollow, g.math("ADD", 0.10, g.math("MULTIPLY", cavity, 0.90)))
    gold_col = g.mix(g.math("MULTIPLY", hollow_c, 0.80), gold_col, GRIME)   # until follow-up 15: hollow * 0.80 everywhere
    gold_rough = g.math("ADD", gold_rough, g.math("ADD", g.math("MULTIPLY", wear_dark, 0.16), g.math("MULTIPLY", hollow, 0.16)))   # (wear_dark - 0.5) * 0.14 until then
    gold_rough = g.math("ADD", gold_rough, g.math("ADD", g.math("MULTIPLY", scr, 0.12), g.math("ADD", g.math("MULTIPLY", dent, 0.06), g.math("MULTIPLY", ham, 0.03))))
    if not isinstance(face, float):
        gold_rough = g.math("ADD", gold_rough, g.math("MULTIPLY", face, 0.20))   # 0.30, then 0.40 until follow-up 13
        # follow-up 10: so that the lines read in the hall they carry the folds' dark patina in the albedo too (the
        # gold in them stays metal); in the normal map they are cut three times as deep (the landed loader takes the normal map at 0.35)
        gold_col = g.mix(g.math("MULTIPLY", face, FACE_LINE_DARK), gold_col, GRIME)   # 0.16 in the first take: too faint in the mirror gold
    # Follow-up 12: the folds across the fingers' joints, in the normal and roughness maps only: at each joint of
    # MPFB's own fingers (places and planes from build_king2.py) one fold across the finger, and a fainter one to each side.
    fold = 0.0
    if kob is not None and "k2_folds" in kob.keys():
        fl = list(kob["k2_folds"])
        M = g.math
        for j in range(0, len(fl), 7):
            J, ax, reach = tuple(fl[j:j + 3]), tuple(fl[j + 3:j + 6]), fl[j + 6]
            sub = g.node("ShaderNodeVectorMath", operation="SUBTRACT"); nt.links.new(P, sub.inputs[0]); sub.inputs[1].default_value = J
            dot = g.node("ShaderNodeVectorMath", operation="DOT_PRODUCT"); nt.links.new(sub.outputs[0], dot.inputs[0]); dot.inputs[1].default_value = ax
            ln = g.node("ShaderNodeVectorMath", operation="LENGTH"); nt.links.new(sub.outputs[0], ln.inputs[0])
            sabs = M("ABSOLUTE", dot.outputs["Value"])
            line = lambda off, amp: M("MULTIPLY", M("EXPONENT", M("MULTIPLY", M("POWER", M("DIVIDE", M("SUBTRACT", sabs, off), FOLD_W), 2.0), -1.0)), amp)
            f = M("MULTIPLY", M("MAXIMUM", line(0.0, 1.0), line(3.0 * FOLD_W, 0.55)), M("LESS_THAN", ln.outputs["Value"], reach))
            fold = f if isinstance(fold, float) else M("MAXIMUM", fold, f)
    if not isinstance(fold, float):
        gold_rough = g.math("ADD", gold_rough, g.math("MULTIPLY", fold, 0.30))
    # Follow-up 13: the nails. The plate itself is form in the mesh (build_king2.py); here the groove round it (its
    # root and its two sides, a rounded outline in the nail's own plane) in the normal and roughness maps, and the
    # plate a little smoother than the skin.
    nail = plate = 0.0
    if kob is not None and "k2_nails" in kob.keys():
        nl = list(kob["k2_nails"])
        M = g.math
        for j in range(0, len(nl), 14):
            C, au_, as_, ad_, hl, hw = tuple(nl[j:j + 3]), tuple(nl[j + 3:j + 6]), tuple(nl[j + 6:j + 9]), tuple(nl[j + 9:j + 12]), nl[j + 12], nl[j + 13]
            sub = g.node("ShaderNodeVectorMath", operation="SUBTRACT"); nt.links.new(P, sub.inputs[0]); sub.inputs[1].default_value = C
            def along(ax):
                dn = g.node("ShaderNodeVectorMath", operation="DOT_PRODUCT"); nt.links.new(sub.outputs[0], dn.inputs[0]); dn.inputs[1].default_value = ax
                return dn.outputs["Value"]
            qa = M("DIVIDE", along(au_), hl); qb = M("DIVIDE", along(as_), hw)
            r4 = M("POWER", M("ADD", M("POWER", M("ABSOLUTE", qa), 4.0), M("POWER", M("ABSOLUTE", qb), 4.0)), 0.25)
            near = M("MULTIPLY", M("GREATER_THAN", along(ad_), -0.6 * hw), M("LESS_THAN", qa, 0.75))   # the back's side only; the tip stays open
            ring = M("MULTIPLY", M("EXPONENT", M("MULTIPLY", M("POWER", M("DIVIDE", M("SUBTRACT", r4, 1.0), 0.16), 2.0), -1.0)), near)
            inner = M("MULTIPLY", M("SUBTRACT", 1.0, g.ramp(r4, 0.75, 0.95)), M("GREATER_THAN", along(ad_), -0.6 * hw))
            nail = ring if isinstance(nail, float) else M("MAXIMUM", nail, ring)
            plate = inner if isinstance(plate, float) else M("MAXIMUM", plate, inner)
    if not isinstance(nail, float):
        gold_rough = g.math("ADD", gold_rough, g.math("SUBTRACT", g.math("MULTIPLY", nail, 0.30), g.math("MULTIPLY", plate, 0.10)))
    def gold_normal():
        n1 = g.bump(g.noise(P, 90.0, 2.0), 0.05, 0.0006)
        n2 = g.bump(ham, 0.30, 0.0008, normal=n1)
        n3 = g.bump(g.math("MULTIPLY", dent, -1.0), 0.40, 0.0018, normal=n2)
        n4 = g.bump(g.math("MULTIPLY", scr, -1.0), 0.50, 0.0012, normal=n3)   # 0.35, 0.0006 until follow-up 9
        n4 = g.bump(wear, 0.30, 0.0015, normal=n4)   # 0.45, 0.0020 until follow-up 13; 0.60, 0.0030 with take 3 crinkled the gold like foil                            # follow-up 11: the generated sheet's wear
        if not isinstance(fold, float):
            n4 = g.bump(g.math("MULTIPLY", fold, -1.0), 1.0, 0.012, normal=n4)   # the landed loader takes the normal map at 0.35
        if not isinstance(nail, float):
            n4 = g.bump(g.math("MULTIPLY", nail, -1.0), 1.0, 0.012, normal=n4)
        if isinstance(face, float):
            return n4
        return g.bump(g.math("MULTIPLY", face, -1.0), 1.0, 0.010, normal=n4)   # follow-up 13: 0.030 until then, sharp creases;   # 0.70, 0.004 in the first take; the landed loader takes the normal map at 0.35
    gold_h = g.math("ADD", g.math("MULTIPLY", dimple, 0.75), g.math("MULTIPLY", g.noise(P, 9.0), 0.25))

    gold_mask = 1.0
    if name == "k2_gold":
        col, rough, metal = gold_col, gold_rough, GOLD_METAL
        nrm = gold_normal()   # no lumps: fine hammer marks, a few small dents, scratches
    elif name == "k2_eye":
        # the eyeballs: gold of a deeper tone and less polish, so the eyes read as open between the lids
        col = g.mix(0.45, gold_col, GRIME)   # follow-up 16: 0.72 to 0.45 (the eyes out of the dark; the lids' edges carry the reading)
        rough, metal = 0.55, 0.6
        nrm = g.bump(g.noise(P, 90.0, 2.0), 0.05, 0.0006)
        if kob is not None and "k2_eye_rad" in kob.keys():
            # follow-up 11: the line of the iris and the pupil, cut into the eyeball and dark, the gaze a little
            # down toward the walker in the aisle
            er_ = kob["k2_eye_rad"]
            ix = M("MULTIPLY", M("SUBTRACT", au, 0.5), d / er_)
            iz = M("ADD", M("MULTIPLY", w, d / er_), IRIS_DOWN)
            ir = M("SQRT", M("ADD", M("POWER", ix, 2.0), M("POWER", iz, 2.0)))
            iris = M("MAXIMUM", band(ir, IRIS_R - 0.07, IRIS_R + 0.07, 0.03), below(ir, 0.16, 0.22))
            col = g.mix(M("MULTIPLY", iris, 0.75), col, GRIME)   # follow-up 16: 0.9 to 0.75
            rough = M("ADD", rough, M("MULTIPLY", iris, 0.25))
            nrm = g.bump(M("MULTIPLY", iris, -1.0), 1.0, 0.006, normal=nrm)
    elif name in STONE:
        att = g.node("ShaderNodeAttribute", attribute_name="k2_edge")
        rim = g.ramp(att.outputs["Fac"], 0.79, 0.86)
        vein = g.noise(P, 34.0, 4.0, 0.7)
        base = STONE[name]
        dark = tuple(c * 0.72 for c in base[:3]) + (1.0,)
        lite = tuple(min(1.0, c * 1.22) for c in base[:3]) + (1.0,)
        # follow-up 11: the stone's cloud and veins from the generated sheet's band of this colour (its tone over the
        # band's mean, so the colour named from T-D stays), and a lighter heart inside the gold rim
        spz = g.node("ShaderNodeSeparateXYZ"); nt.links.new(P, spz.inputs[0])
        band_i = STONE_BAND[name]
        uu = g.math("PINGPONG", g.math("MULTIPLY", g.math("ADD", spz.outputs["X"], g.math("MULTIPLY", spz.outputs["Y"], 0.6)), 0.9), 1.0)
        vv = g.math("ADD", g.math("MULTIPLY", g.math("PINGPONG", g.math("MULTIPLY", spz.outputs["Z"], 2.6), 1.0), 1.0 / 3 - 0.08), (2 - band_i) / 3 + 0.04)
        cuv = g.node("ShaderNodeCombineXYZ"); g.set(cuv.inputs[0], uu); g.set(cuv.inputs[1], vv)
        stex = g.node("ShaderNodeTexImage", image=GEN_STATS["img_stones"])
        nt.links.new(cuv.outputs[0], stex.inputs["Vector"])
        dv = g.node("ShaderNodeVectorMath", operation="DIVIDE")
        nt.links.new(stex.outputs["Color"], dv.inputs[0]); dv.inputs[1].default_value = GEN_STATS[name]
        ratio = g.mix(0.8, (1.0, 1.0, 1.0, 1.0), dv.outputs[0])
        mulc = g.node("ShaderNodeMix", data_type="RGBA", blend_type="MULTIPLY")
        mulc.inputs["Factor"].default_value = 1.0; g.set(mulc.inputs[6], base); nt.links.new(ratio, mulc.inputs[7])
        heart = g.lerp(g.ramp(att.outputs["Fac"], 0.0, 0.7), HEART[1], HEART[0])
        hs = g.node("ShaderNodeVectorMath", operation="SCALE")
        nt.links.new(mulc.outputs[2], hs.inputs[0]); nt.links.new(heart, hs.inputs["Scale"])
        stone = hs.outputs[0]
        col = g.mix(rim, stone, gold_col)
        rough = g.lerp(rim, g.lerp(vein, 0.62, 0.78), gold_rough)   # matt like stone
        metal = g.math("MULTIPLY", rim, GOLD_METAL)
        gold_mask = rim
        h = g.math("ADD", g.math("MULTIPLY", rim, 1.0), g.math("MULTIPLY", vein, 0.08))
        nrm = g.bump(h, 0.9, 0.006)
    elif name in ("k2_beard_blue", "k2_moustache"):
        wave = g.node("ShaderNodeTexWave", wave_type="BANDS", bands_direction="X")
        nt.links.new(P, wave.inputs["Vector"]); wave.inputs["Scale"].default_value = 14.0
        wave.inputs["Distortion"].default_value = 1.6; wave.inputs["Detail"].default_value = 2.0; wave.inputs["Detail Scale"].default_value = 1.2
        base = BEARD if name == "k2_beard_blue" else MOUSTACHE
        lift = 1.0 if name == "k2_beard_blue" else 1.12      # the moustache a tone lighter
        col = g.mix(wave.outputs["Fac"], tuple(c * lift for c in BEARD_GROOVE[:3]) + (1.0,), tuple(c * lift for c in BEARD_RIDGE[:3]) + (1.0,))
        # follow-up 12: the strands' fine ridges, the stone's veins and flecks from the generated sheet
        # (generated/king2_beard_lapis_gen_take1.png, since follow-up 13 take 2): its tone over its mean, strands upright
        btone = gen_tone(g, nt, P, "beard", 1.25)   # follow-up 13: one tile to 0.8 m, a strand of take 2 about 15 mm (2.0 until then)
        col = scale_col(g, nt, col, g.lerp(0.75, 1.0, btone))
        rough, metal, gold_mask = BEARD_ROUGH, 0.0, 0.0
        nrm = g.bump(btone, 0.5, 0.003, normal=g.bump(wave.outputs["Fac"], 0.8, 0.008))
    else:  # steel of the sickle
        # Follow-up 7: pale worn steel with a brighter edge: a metal with steel's colour and roughness.
        scr = g.noise(P, 60.0, 2.0)
        att = g.node("ShaderNodeAttribute", attribute_name="k2_edge")
        edge = g.ramp(att.outputs["Fac"], 0.45, 0.95)     # the cutting edge, marked on the mesh by build_king2.py
        col = g.mix(scr, tuple(c * 0.82 for c in STEEL[:3]) + (1.0,), STEEL)
        col = g.mix(edge, col, STEEL_EDGE)
        # follow-up 12: the steel's scratches, pits and stains from the generated sheet
        # (generated/king2_blade_steel_gen_take1.png): its tone over its mean, one tile to 0.5 m
        stone_ = gen_tone(g, nt, P, "steel", 2.0)
        col = scale_col(g, nt, col, g.lerp(0.8, 1.0, stone_))
        srough = g.math("ADD", g.lerp(scr, STEEL_ROUGH[0], STEEL_ROUGH[1]), g.math("MULTIPLY", g.math("SUBTRACT", 1.0, stone_), 0.5))
        rough, metal, gold_mask = g.lerp(edge, srough, 0.34), STEEL_METAL, 0.0   # worn, no mirror; the edge is honed
        nrm = g.bump(stone_, 0.5, 0.0015, normal=g.bump(scr, 0.35, 0.002))

    # Grime in the creases, then pale dust settled on faces that look up.
    ao = g.node("ShaderNodeAmbientOcclusion", samples=6, only_local=True)
    ao.inputs["Distance"].default_value = 0.10
    crease = g.ramp(g.math("SUBTRACT", 1.0, ao.outputs["AO"]), 0.32, 0.90)   # follow-up 13: the hollows darker and wider (0.45 to 0.92 at 0.40 until then)
    # Follow-up 14, item 4: on the beard the creases' grime is nearly taken out. The beard is all grooves: grime at
    # 0.62 between its strands (raised from 0.40 in follow-up 13) laid a dark brown into every groove of the blue.
    is_beard = name in ("k2_beard_blue", "k2_moustache")
    col = g.mix(g.math("MULTIPLY", crease, 0.10 if is_beard else (0.88 if name == "k2_gold" else 0.62)), col, GRIME)   # follow-up 15: 0.72 to 0.88 on gold
    if name == "k2_gold":
        # Follow-up 14, item 3: the gold's large hollows (under the crossed forearms, between arm and chest, under
        # the jaw, in the horns' coil): a wide dark patina by the mesh's own occlusion over 0.30 m, in albedo and
        # roughness; the gold under it stays metal.
        ao3 = g.node("ShaderNodeAmbientOcclusion", samples=8, only_local=True)
        ao3.inputs["Distance"].default_value = 0.45   # follow-up 16: 0.30 to 0.45 m
        deep = g.ramp(g.math("SUBTRACT", 1.0, ao3.outputs["AO"]), 0.14, 0.50)   # follow-up 16: 0.22 to 0.62 until then; follow-up 15: 0.30 to 0.80 at 0.60 until then
        # follow-up 16: deeper on the body (the arms' hollows: under the crossed forearms, between arm and chest, under
        # the cape's hem), lighter on the head (above the chin, z 0.0 in the world), where the eyes lay in the dark
        wpos = g.node("ShaderNodeSeparateXYZ"); nt.links.new(geo.outputs["Position"], wpos.inputs[0])
        on_head = g.ramp(wpos.outputs["Z"], -0.10, 0.05)
        col = g.mix(g.math("MULTIPLY", deep, g.lerp(on_head, 0.97, 0.50)), col, GRIME)
        # follow-up 16, second take: the first (the wide hollows alone) moved the arm's p05 over p50 from 0.626 to
        # 0.598 only: seen from the front, an arm's faces look at open air, and only its turning sides look at the
        # chest, the other arm and the cape. So between the waist and the shoulders (z -1.0 to -0.05) the patina
        # begins lower, where a tenth of the half-sphere is closed: it lies on the arms' turning sides and under them.
        on_arms = g.math("MULTIPLY", g.math("SUBTRACT", 1.0, on_head), g.ramp(wpos.outputs["Z"], -1.05, -0.95))
        # follow-up 17: the body alone (part 1): not the roll and the sickle's grip in the fists
        pa = g.node("ShaderNodeAttribute", attribute_name="k2_part")
        on_arms = g.math("MULTIPLY", on_arms, g.math("SUBTRACT", 1.0, g.ramp(pa.outputs["Fac"], 1.5, 2.5)))
        col = g.mix(g.math("MULTIPLY", on_arms, ARM_PATINA), col, GRIME)
        turn = g.ramp(g.math("SUBTRACT", 1.0, ao3.outputs["AO"]), ARM_TURN[0], ARM_TURN[1])
        col = g.mix(g.math("MULTIPLY", g.math("MULTIPLY", turn, on_arms), ARM_TURN[2]), col, GRIME)
        # follow-up 18: the arms' under sides (the faces that look down), where the sheet's arms are darkest: the
        # patina heavier there, in albedo and roughness; the metalness stays
        n_xyz = g.node("ShaderNodeSeparateXYZ"); nt.links.new(geo.outputs["Normal"], n_xyz.inputs[0])
        under_arm = g.math("MULTIPLY", g.ramp(g.math("MULTIPLY", n_xyz.outputs["Z"], -1.0), ARM_UNDER[0], ARM_UNDER[1]), on_arms)
        col = g.mix(g.math("MULTIPLY", under_arm, ARM_UNDER[2]), col, GRIME)
        rough = g.lerp(g.math("MULTIPLY", under_arm, 0.25), rough, 0.72)
        rough = g.lerp(g.math("MULTIPLY", deep, 0.4), rough, 0.72)
    rough = g.lerp(g.math("MULTIPLY", crease, 0.3), rough, 0.70)
    # The small folds (round the eyes, under the brow, beside the nose, between the fingers): a dark patina that is
    # no mirror, so the face keeps its drawing where the gold shines.
    # Only on the body's gold: over the scales' rims too (first try) it took the gold's metalness from 0.88 to 0.74.
    if name in ("k2_gold", "k2_eye"):
        ao2 = g.node("ShaderNodeAmbientOcclusion", samples=8, only_local=True)
        ao2.inputs["Distance"].default_value = 0.03
        fold = g.ramp(g.math("SUBTRACT", 1.0, ao2.outputs["AO"]), 0.58, 0.95)
        col = g.mix(g.math("MULTIPLY", fold, 0.80), col, GRIME)
        rough = g.lerp(g.math("MULTIPLY", fold, 0.6), rough, 0.75)
        # follow-up 6: the patina is in albedo and roughness; the gold stays metal in the folds
    sep = g.node("ShaderNodeSeparateXYZ")
    nt.links.new(geo.outputs["Normal"], sep.inputs[0])
    up = g.ramp(sep.outputs["Z"], 0.45, 0.95)
    dust = g.math("MULTIPLY", up, g.lerp(g.noise(P, 7.0), 0.20, 0.75), clamp=True)
    # Follow-up 7: nothing of dust in the albedo; the dust on faces that look up is in the roughness only.
    rough = g.lerp(dust, rough, 0.92)
    metal = g.lerp(dust, metal, 0.0) if name not in ("k2_gold", "k2_eye") and name not in STONE else metal   # dust lies on the gold in albedo and roughness; the gold under it stays metal

    bsdf = g.node("ShaderNodeBsdfPrincipled")
    g.set(bsdf.inputs["Base Color"], col); g.set(bsdf.inputs["Roughness"], rough); g.set(bsdf.inputs["Metallic"], metal)
    nt.links.new(nrm, bsdf.inputs["Normal"])
    out = g.node("ShaderNodeOutputMaterial")
    emit = g.node("ShaderNodeEmission")
    comb = g.node("ShaderNodeCombineColor")
    comb.inputs[0].default_value = 1.0
    g.set(comb.inputs[1], rough); g.set(comb.inputs[2], metal)
    ident = g.node("ShaderNodeCombineColor")
    g.set(ident.inputs[0], gold_mask); g.set(ident.inputs[1], dust)
    # the third channel names the blue stones, so their albedo is measured by part (follow-up 8)
    ident.inputs[2].default_value = {"k2_beard_blue": 1.0, "k2_moustache": 0.66, "k2_inlay_blue": 0.33}.get(name, 0.0)
    tex = g.node("ShaderNodeTexImage")
    nt.nodes.active = tex
    return {"nt": nt, "bsdf": bsdf, "out": out, "emit": emit, "tex": tex,
            "albedo": col, "rm": comb.outputs[0], "ident": ident.outputs[0]}


def shrink_hidden_shells(ob, factor=0.42, uv_name="UVMap", margin=0.002, head_factor=None):
    """The robe's and the cape's closed shells lie under the scales and show only in the gaps between them: their
    islands of the UV set are made smaller and the whole sheet is packed again, so the scales, the face and the hands
    get more of the map. With `head_factor` the head's islands (body and eyes above the beard's foot) are made
    larger first: the close view looks at the face, and check_cheek.py measured 60 texels a metre there on the
    first fire layers against 267 on UVMap."""
    me = ob.data
    part = me.attributes.get("k2_part")
    if part is None:
        print("K2 no k2_part layer: islands left as they are")
        return
    me.uv_layers.active = me.uv_layers[uv_name]
    uv = me.uv_layers[uv_name].data
    zs = [v.co.z for v in me.vertices]
    z_head = min(zs) + 0.80 * 3.5
    n = m = 0
    for poly in me.polygons:
        k = part.data[poly.index].value
        if k in (5, 6) and poly.material_index == 0:
            for li in poly.loop_indices:
                uv[li].uv = uv[li].uv * factor
            n += 1
        elif head_factor and k in (1, 2) and sum(me.vertices[v].co.z for v in poly.vertices) / len(poly.vertices) > z_head:
            for li in poly.loop_indices:
                uv[li].uv = uv[li].uv * head_factor
            m += 1
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.pack_islands(rotate=True, scale=True, margin=margin)
    bpy.ops.object.mode_set(mode="OBJECT")
    print("K2 %s: shell faces made smaller: %d, head faces made larger: %d" % (uv_name, n, m))


def new_image(name, colorspace):
    img = bpy.data.images.new(name, SIZE, SIZE, alpha=False)
    img.colorspace_settings.name = colorspace
    return img


def pixels(img):
    a = np.empty(SIZE * SIZE * 4, dtype=np.float32)
    img.pixels.foreach_get(a)
    return a.reshape(SIZE, SIZE, 4)


def save_png(img, path):
    img.filepath_raw = path
    img.file_format = "PNG"
    img.save()


def sha(path):
    return hashlib.sha256(open(path, "rb").read()).hexdigest()


def main():
    bpy.ops.wm.open_mainfile(filepath=os.path.join(WORK, "king2_build.blend"))
    sc = bpy.context.scene
    ob = bpy.data.objects["king_right2"]
    me = ob.data
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.render.threads_mode = "FIXED"; sc.render.threads = int(os.environ.get("K2_THREADS", "4"))

    smart_uv_unwrap(ob, uv_name="UVMap", angle_limit=66.0, island_margin=0.003)
    smart_uv_unwrap(ob, uv_name="UVLightmap", angle_limit=72.0, island_margin=0.004)
    shrink_hidden_shells(ob, uv_name="UVLightmap", margin=0.004, head_factor=2.2)   # 8 texels between islands at 2048
    me.uv_layers.active = me.uv_layers["UVMap"]
    me.uv_layers["UVMap"].active_render = True
    shrink_hidden_shells(ob)

    mats = [build_material(m) for m in me.materials]
    bpy.ops.object.select_all(action="DESELECT")
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob

    def bake(img, kind, samples, socket=None):
        for m in mats:
            m["tex"].image = img
            m["nt"].nodes.active = m["tex"]
            for l in list(m["out"].inputs["Surface"].links):
                m["nt"].links.remove(l)
            if socket is None:
                m["nt"].links.new(m["bsdf"].outputs[0], m["out"].inputs["Surface"])
            else:
                m["nt"].links.new(m[socket], m["emit"].inputs["Color"])
                m["nt"].links.new(m["emit"].outputs[0], m["out"].inputs["Surface"])
        sc.cycles.samples = samples
        sc.cycles.use_denoising = False
        if kind == "NORMAL":
            bpy.ops.object.bake(type="NORMAL", normal_space="TANGENT", margin=8, use_clear=True)
        else:
            bpy.ops.object.bake(type=kind, margin=8, use_clear=True)
        print("K2 baked", img.name, kind, samples)

    img_alb = new_image("king2_albedo", "sRGB")
    img_rm = new_image("king2_rm", "Non-Color")
    img_id = new_image("king2_ident", "Non-Color")
    img_ao = new_image("king2_ao", "Non-Color")
    img_nor = new_image("king2_normal", "Non-Color")
    bake(img_alb, "EMIT", 12, "albedo")
    bake(img_rm, "EMIT", 12, "rm")
    bake(img_id, "EMIT", 1, "ident")
    bake(img_nor, "NORMAL", 4)
    bake(img_ao, "AO", 24)

    rm, ao, ident = pixels(img_rm), pixels(img_ao), pixels(img_id)
    # Follow-up 8: the beard's blue brought to the sheet's. The sheet's beard has the median sRGB (76, 77, 115)
    # (measure_sheet_4.py, sheet_table_4.json); the beard's texels of the albedo are scaled, channel by channel, so
    # their median is that colour, and the moustache's by the same factors (it stays a tone lighter).
    alb = pixels(img_alb)
    # a byte image's pixels are its stored display values (sRGB); a float image's are linear
    enc = (lambda v: np.where(v > 0.0031308, 1.055 * np.clip(v, 0, None) ** (1 / 2.4) - 0.055, 12.92 * v)) if img_alb.is_float else (lambda v: v)
    lin = lambda v: np.where(v > 0.04045, ((np.clip(v, 0, None) + 0.055) / 1.055) ** 2.4, v / 12.92)
    to_lin = (lambda v: v) if img_alb.is_float else lin
    from_lin = (lambda v: v) if img_alb.is_float else (lambda v: np.where(v > 0.0031308, 1.055 * np.clip(v, 0, None) ** (1 / 2.4) - 0.055, 12.92 * v))
    med = lambda mask: [int(round(float(q) * 255)) for q in np.median(enc(alb[..., :3][mask]), axis=0)] if mask.any() else None
    part = {"beard": np.abs(ident[..., 2] - 1.0) < 0.1, "moustache": np.abs(ident[..., 2] - 0.66) < 0.1,
            "blue_scales": (np.abs(ident[..., 2] - 0.33) < 0.1) & (ident[..., 0] < 0.1)}
    # Follow-up 10: the blues alone. measure_sheet_7.py gives, for the sheet's beard and blue scales, the median sRGB
    # and the median saturation (1 - min / max) of the pixels whose hue lies between 200 and 260 degrees. The same
    # is read here in the albedo, part by part, and each part's texels are scaled, channel by channel, so that the
    # median of its blue-hued texels is the sheet's. The moustache has no blue-hued pixels of its own to speak of on
    # the sheet (it is pale stone flecked with gold): it goes with the beard's factors, a tone lighter.
    sheet7 = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "sheet_table_7.json")))
    def blue_only(mask):
        v = enc(alb[..., :3][mask]).astype(np.float64)
        mx, mn = v.max(1), v.min(1)
        dl_ = np.maximum(mx - mn, 1e-9)
        hue = np.where(mx == v[:, 0], ((v[:, 1] - v[:, 2]) / dl_) % 6, np.where(mx == v[:, 1], (v[:, 2] - v[:, 0]) / dl_ + 2, (v[:, 0] - v[:, 1]) / dl_ + 4)) * 60.0
        sel = (hue >= 200) & (hue <= 260) & (mx - mn > 8 / 255)
        if not sel.any():
            return None, sel
        return {"texels_blue_hue": int(sel.sum()), "median_srgb": [int(round(q * 255)) for q in np.median(v[sel], axis=0)],
                "median_saturation": round(float(np.median((mx[sel] - mn[sel]) / np.maximum(mx[sel], 1e-9))), 3)}, sel
    sheet8 = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "sheet_table_8.json")))
    blue = {"sheet": {k: sheet7[k] for k in ("beard", "blue_scales", "moustache_box")}, "sheet_beard_ridges": sheet8, "albedo_before": {}, "albedo_now": {}}
    rgb3 = alb[..., :3]
    factors = {}
    for name, key in (("beard", "beard"), ("blue_scales", "blue_scales")):
        rec, sel = blue_only(part[name])
        blue["albedo_before"][name] = rec
        if rec is None:
            continue
        target = np.array(srgb(*sheet7[key]["median_srgb"])[:3], dtype=np.float32)
        pick = sel
        if name == "beard":
            # follow-up 11: the beard by its lit ridges: the upper quarter by lightness, on the sheet and here
            target = np.array(srgb(*sheet8["beard_ridges_upper_quarter_by_lightness"]["median_srgb"])[:3], dtype=np.float32)
            lum_ = enc(rgb3[part[name]]).astype(np.float64) @ np.array([0.2126, 0.7152, 0.0722])
            pick = sel & (lum_ >= np.percentile(lum_[sel], 75))
            blue["albedo_before"]["beard_ridges"] = [int(round(float(q) * 255)) for q in np.median(enc(rgb3[part[name]][pick]), axis=0)]
        factors[name] = target / np.maximum(1e-6, np.median(to_lin(rgb3[part[name]][pick]), axis=0))
        rgb3[part[name]] = from_lin(np.clip(to_lin(rgb3[part[name]]) * factors[name], 0, 1))
    blue["albedo_before"]["moustache"] = blue_only(part["moustache"])[0]
    if "beard" in factors:
        rgb3[part["moustache"]] = from_lin(np.clip(to_lin(rgb3[part["moustache"]]) * factors["beard"], 0, 1))
    # Follow-up 16: the beard's blue beside the sheet's in the same kind of picture. In the maps still (front, white
    # light) the stones of the scales stand at the sheet's values (red 0.40 against 0.376, green 0.31 against 0.275,
    # blue 0.29 against 0.29), and the beard stood under the sheet's: value 0.349 against 0.478, saturation 0.265
    # against 0.29 (the whole beard on the sheet 0.34), hue 240.0 against 238.6 to 241.5 degrees. The beard's and
    # the moustache's texels: the hue to the sheet's 238.6 degrees, saturation and value raised by BEARD_SAT, BEARD_VAL.
    import colorsys as _cs
    for name in ("beard", "moustache"):
        v_ = enc(rgb3[part[name]]).astype(np.float64)
        mx_, mn_ = v_.max(1), v_.min(1)
        sat_ = np.clip((mx_ - mn_) / np.maximum(mx_, 1e-9) * BEARD_SAT, 0.0, 0.75)
        val_ = np.clip(mx_ * BEARD_VAL, 0.0, 1.0)
        hue_ = np.array([_cs.rgb_to_hsv(*q)[0] for q in np.clip(v_[::997], 0, 1)])
        blue.setdefault("follow_up_16_hue_before_deg", {})[name] = round(float(np.median(hue_) * 360.0), 1)
        r_, g_, b_ = _cs.hsv_to_rgb(BEARD_HUE / 360.0, 1.0, 1.0)
        unit = np.array([r_, g_, b_])
        out_ = val_[:, None] * (1.0 - sat_[:, None] * (1.0 - unit[None, :]))
        rgb3[part[name]] = from_lin(lin(out_)).astype(np.float32) if not img_alb.is_float else lin(out_).astype(np.float32)
    for name in ("beard", "blue_scales", "moustache"):
        blue["albedo_now"][name] = blue_only(part[name])[0]
    def quarters(mask):
        v = enc(rgb3[mask]).astype(np.float64)
        _, sel = blue_only(mask)
        if not sel.any():
            return None
        lum_ = v @ np.array([0.2126, 0.7152, 0.0722])
        hi, lo = sel & (lum_ >= np.percentile(lum_[sel], 75)), sel & (lum_ <= np.percentile(lum_[sel], 25))
        sat_ = lambda m: round(float(np.median((v[m].max(1) - v[m].min(1)) / np.maximum(v[m].max(1), 1e-9))), 3)
        return {"ridges_upper_quarter": [int(round(q * 255)) for q in np.median(v[hi], axis=0)], "ridges_saturation": sat_(hi),
                "grooves_lower_quarter": [int(round(q * 255)) for q in np.median(v[lo], axis=0)], "grooves_saturation": sat_(lo)}
    blue["albedo_now"]["beard_quarters"] = quarters(part["beard"])
    blue["albedo_now"]["moustache_quarters"] = quarters(part["moustache"])
    blue["float_image"] = bool(img_alb.is_float)
    img_alb.pixels.foreach_set(alb.ravel())
    blue["albedo_now_all_texels"] = {k: med(m) for k, m in part.items()}
    blue["texels"] = {k: int(m.sum()) for k, m in part.items()}
    json.dump(blue, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "albedo_blue.json"), "w"), indent=2)
    print("K2 blue by part:", json.dumps(blue))
    orm = np.ones((SIZE, SIZE, 4), dtype=np.float32)
    # Among the overlapping scales the raw pass is very dark (mean 0.45 on the gold, King 1's 0.94): lifted, so the
    # baked and bounced light it scales is not halved all over.
    orm[..., 0] = np.clip(ao[..., 0], 0, 1) ** 0.5
    orm[..., 1] = np.clip(rm[..., 1], 0, 1)
    orm[..., 2] = np.clip(rm[..., 2], 0, 1)
    # Follow-up 9: what a loader reads for the beard's stone, written beside the blue (AO, roughness, metalness medians).
    blue["orm_median"] = {k: [round(float(q), 3) for q in np.median(orm[..., :3][m], axis=0)] for k, m in part.items() if m.any()}
    json.dump(blue, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "albedo_blue.json"), "w"), indent=2)
    img_orm = new_image("king2_orm", "Non-Color")
    img_orm.pixels.foreach_set(orm.ravel())

    # Is the gold metal in the baked maps? Over texels the shaders call clean gold (gold mask > 0.9, dust < 0.1).
    gold = (ident[..., 0] > 0.9) & (ident[..., 1] < 0.1)
    stone = (ident[..., 0] < 0.1) & (ident[..., 1] < 0.1) & (rm[..., 0] > 0.5)
    check = {
        "gold_texels": int(gold.sum()),
        "gold_metal_mean": float(orm[..., 2][gold].mean()) if gold.any() else None,
        "gold_metal_p05": float(np.percentile(orm[..., 2][gold], 5)) if gold.any() else None,
        "gold_roughness_mean": float(orm[..., 1][gold].mean()) if gold.any() else None,
        "not_gold_texels": int(stone.sum()),
        "not_gold_metal_mean": float(orm[..., 2][stone].mean()) if stone.any() else None,
    }
    print("K2 check gold is metal:", json.dumps(check))

    os.makedirs(PUB, exist_ok=True)
    paths = {"albedo": os.path.join(PUB, "king2_albedo.png"), "normal": os.path.join(PUB, "king2_normal.png"), "orm": os.path.join(PUB, "king2_orm.png")}
    save_png(img_alb, paths["albedo"]); save_png(img_nor, paths["normal"]); save_png(img_orm, paths["orm"])

    # One material that reads the baked maps (what the stills and the world show).
    m = bpy.data.materials.new("king2_mat"); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes["Principled BSDF"]
    def tex(path, cs):
        t = nt.nodes.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(path); t.image.colorspace_settings.name = cs
        return t
    ta, tn, to = tex(paths["albedo"], "sRGB"), tex(paths["normal"], "Non-Color"), tex(paths["orm"], "Non-Color")
    nt.links.new(ta.outputs["Color"], b.inputs["Base Color"])
    nm = nt.nodes.new("ShaderNodeNormalMap"); nm.uv_map = "UVMap"
    nt.links.new(tn.outputs["Color"], nm.inputs["Color"]); nt.links.new(nm.outputs["Normal"], b.inputs["Normal"])
    sp = nt.nodes.new("ShaderNodeSeparateColor")
    nt.links.new(to.outputs["Color"], sp.inputs["Color"])
    nt.links.new(sp.outputs["Green"], b.inputs["Roughness"]); nt.links.new(sp.outputs["Blue"], b.inputs["Metallic"])
    me.polygons.foreach_set("material_index", [0] * len(me.polygons))
    while len(me.materials) > 1:
        me.materials.pop(index=len(me.materials) - 1)
    me.materials[0] = m
    me.update()
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(WORK, "king2_baked.blend"))

    # The model, in the world's own coordinates (as the first bay's parts are), with UVMap and UVLightmap.
    me.transform(ob.matrix_world)
    ob.matrix_world = Matrix.Identity(4)
    me.update()
    glb = os.path.join(PUB, "king2.glb")
    tris = export_glb(ob, glb)
    zs = [v.co.z for v in me.vertices]
    files = [{"path": os.path.relpath(glb, REPO_ROOT), "partId": "gallery.gold-kings-eight-designs", "kind": "model", "triangles": tris,
              "uvSets": [l.name for l in me.uv_layers], "bytes": os.path.getsize(glb), "sha256": sha(glb)}]
    for kind in ("albedo", "normal", "orm"):
        p = paths[kind]
        files.append({"path": os.path.relpath(p, REPO_ROOT), "partId": "gallery.gold-kings-eight-designs", "kind": "map_" + kind,
                      "size": SIZE, "bytes": os.path.getsize(p), "sha256": sha(p)})
    manifest = {
        "unit": "gallery", "areaId": "7", "kingDesign": "King 2 (T-D, second figure from the left)", "state": "in work",
        "solid": "Gold king, right 2: King 2", "soleYThree": min(zs), "crownTopYThree": max(zs),
        "textureFormatNote": "PNG; albedo sRGB, normal (tangent, +Y) and orm (R ao, G roughness, B metallic) linear.",
        "goldIsMetalCheck": check,
        "files": files,
    }
    json.dump(manifest, open(os.path.join(PUB, "manifest.json"), "w"), indent=2)
    open(os.path.join(PUB, "manifest.json"), "a").write("\n")
    print("K2 exported", glb, "triangles", tris, "z range", min(zs), max(zs))


main()
