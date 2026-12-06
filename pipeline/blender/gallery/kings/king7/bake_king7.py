"""King 7: the robe's pattern, the surfaces, the maps and the export (steps 3 and 4), in work.

  blender -b out/work/king7/king7.blend --python pipeline/blender/gallery/kings/king7/bake_king7.py

Reads the figure that build_king7.py wrote, and writes:
  public/assets/gallery/kings/king7/king7.glb            (UVMap + UVLightmap, one placeholder material)
  public/assets/gallery/kings/king7/king7_albedo.png     (sRGB)
  public/assets/gallery/kings/king7/king7_normal.png     (tangent space, +Y)
  public/assets/gallery/kings/king7/king7_orm.png        (R occlusion, G roughness, B metal)
  public/assets/gallery/kings/king7/manifest.json        (bytes, sha256)
  out/work/king7/king7_baked.blend                       (for the maps still; never committed)

Every surface is made by this script: no outside picture, no generated picture.
The maps are baked on the figure's own mesh (no second mesh, no cage).
The pattern is the sheet's: U-shaped scales in rows set off by half a scale, each with a double gold
rim, a black field and one dark red round drop in a gold ring; a plain gold band down the front.
"""
import hashlib
import json
import math
import os
import sys

import bpy
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
GALLERY_DIR = os.path.abspath(os.path.join(HERE, "..", ".."))
if GALLERY_DIR not in sys.path:
    sys.path.insert(0, GALLERY_DIR)
REPO_ROOT = "/home/user/workspace/dte"
OUT = os.environ.get("K7_OUT") or os.path.join(REPO_ROOT, "out", "work", "king7")
ASSET_REL = "public/assets/gallery/kings/king7"
ASSET = os.path.join(REPO_ROOT, ASSET_REL)
SHEET = json.load(open(os.path.join(HERE, "sheet_measure.json")))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import sheet_tile  # noqa: E402  (round 11: the robe's tile from the generated sheet)
import sheets_r12  # noqa: E402  (round 12: the gold, dust, collar, ring and dagger sheets)
RES = int(os.environ.get("K7_RES", "2048"))
AO_SAMPLES = int(os.environ.get("K7_AO_SAMPLES", "16"))
H = 3.5

# --- the pattern's measures, from the sheet (SHEET_TABLE.md), in metres at H = 3.5 m ---
# pass N, point f (the lead: "scales about one and a half times T-E's size; T-E has more and smaller scales in a row"): by env
CELL_W = float(os.environ.get("K7_CELL_W", "0.0265")) * H      # one scale's width
ROW_P = float(os.environ.get("K7_ROW_P", "0.0237")) * H       # one row's pitch
BAND_HALF = 0.5 * float(os.environ.get("K7_BAND_B", "0.0368")) * H   # the plain gold band down the front (pass K: by env; T-E 0.0405 H at the chest, measured by gold runs)
K7_BAND_RAISE, K7_BAND_CROWN, K7_BAND_HAM = (float(os.environ.get(n_, d_)) for n_, d_ in (("K7_BAND_RAISE", "0.008"), ("K7_BAND_CROWN", "0"), ("K7_BAND_HAM", "1.0")))  # pass K: how far the band stands over the cells (m), its crown at the middle (m), its hammer marks (times the gold's own)
HEM_Z = SHEET["heights_frac_H"]["hem"] * H
BLADE_ROUGH = float(os.environ.get("K7_BLADE_ROUGH", "0.34"))  # round 16: the body's own (0.46 read pale beside the body in the close view) #      # the daggers' roughness (round 10; the body's gold is about 0.34)
BRUSH_PITCH = 0.009      # the neck band's brushing: one ring every 9 mm (finer falls under the map's texels)
BRUSH_DEPTH = 0.00025    # and this deep, metres
BAND_DUST = 0.12         # how much of the dust the neck band keeps (round 10)
GASH_LIN = (0.020, 0.013, 0.008)  # the gash in the foot block: near black, warm
# Round 11: the gash is a groove carved into the normal map from its own line (the build gives each vertex of the foot block its
# metres along the line and across it, k7_ga and k7_gp). Its section is a raised cosine, so both rims are soft; it runs out to
# nothing at both ends; colour, metalness, roughness and occlusion change only toward its depth. The sheet gives no depth
# (a flat picture): half its breadth, STATED.
GASH = {"len": 0.2461, "breadth": 0.0042 * 3.5}  # metres; main() reads the build's own numbers off the object
# Second take of round 11 (measure_gash_render.py on the first take's front still): of a groove 0.0042 H from rim to rim only its
# depth reads dark, 0.0026 H broad by the sheet's own measure (the dark run), 0.62 of the groove. The sheet's 0.0042 H is that
# dark run. So the groove is carved 1.6 times as broad from rim to rim, and its depth stays half the sheet's breadth (STATED).
GASH_RIM_SHARE = float(os.environ.get("K7_GASH_RIM_SHARE", "2.1"))  # round 12: 2.1 (1.6 gave a dark run of 0.0032 H against the sheet's 0.0042)
# round 11: 1.6.     # rim to rim = this times the sheet's dark breadth
GASH_DEPTH_SHARE = 0.5 / GASH_RIM_SHARE   # depth = this share of the rim-to-rim breadth = half the sheet's dark breadth
# round 12: the sheet's cut is ragged and has a bright rim (measure_gash_render.py: its middle wanders 4.2 px about its line)
GASH_WANDER, GASH_WANDER_FREQ = float(os.environ.get("K7_GASH_WANDER", "0.075")), 14.0   # metres the line may stray (noise, zero at both ends); undulations per metre
GASH_RAG, GASH_RAG_FREQ = float(os.environ.get("K7_GASH_RAG", "0.005")), 90.0            # the fine raggedness of the edges
GASH_LIP_AT, GASH_LIP_W, GASH_LIP_H = 1.12, 0.15, 0.0005   # the raised rim: where (in half breadths), how broad, how high (metres)
GASH_LIP_LIN = (1.0, 0.80, 0.42)                           # bare rubbed metal on the rim
# round 18: the gold sheet is drawn out sideways on the figure (the sheet's marks are 8.1 mm across and 6.0 mm up; laid square they
# came to 6.6 and 6.3): the repeat's breadth over its height.
# round 19: 1 to 1 again (1.23 carried the dents' rows into the facets' band: share 0.318 against the sheet's 0.233); the marks are
# made longer across in the sheet's own height instead (sheets_r12.py, FINE_ACROSS).
HAMMER_ACROSS = float(os.environ.get("K7_HAMMER_ACROSS", "1.0"))
# round 19: depth 1.27 mm and roughness swing 0.44 (1.2 mm and 0.42 gave a swing of 0.0551 with the sheet softened across; now 0.0618, the sheet 0.0593)
# round 18: depth 0.72 mm and roughness swing 0.25 (round 17: 1.2 mm and 0.42 gave a swing of 0.0958 once the sheet was drawn out; now 0.0542)
HAMMER_DEPTH, HAMMER_ROUGH = float(os.environ.get("K7_HAMMER_DEPTH", "0.00127")), float(os.environ.get("K7_HAMMER_ROUGH", "0.44"))  # round 16, take 4: 1.1 mm and 0.38 (swing 0.035 -> 0.058, the sheet's 0.059; round 15, take 3: 0.5 mm and 0.22).  the gold sheet's marks: their depth (metres, full swing) and the roughness's swing (round 12, take 1: 0.0004 and 0.10, which read smooth in the hall)
# round 13: the lid line (the sheet's is 0.82 of the lid's light, the mesh's groove gave 0.91): the build gives each lid vertex
# its height over the line (k7_ld, in the lid's half heights) and the line's weight (k7_lw); the line is carved into the normal
# map and darkened here. LID_W: its half breadth (half heights); LID_DEPTH: metres; LID_DARK: the share of GASH_LIN at its middle.
LID_W, LID_DEPTH, LID_DARK, LID_AO = 0.20, float(os.environ.get("K7_LID_DEPTH", "0.0012")), float(os.environ.get("K7_LID_DARK", "0.24")), 0.55
DUST_SMOOTH = os.environ.get("K7_DUST_SMOOTH", "1") == "1"  # round 13: the dust reads the smooth normal, not each triangle's own
DUST_FROM = float(os.environ.get("K7_DUST_FROM", "0.60"))   # round 13: how far a face must look up before dust lies on it (it was 0.45; the instep's flat face looks up 0.527)
BLADE_DEPTH, BLADE_RV = 0.0012, 0.12        # the dagger sheet's
COLLAR_DEPTH, RING_DEPTH = 0.0020, 0.0016   # the band profiles' full swing, metres
PARTS = {"blade": [0.5, 0.05], "collar": [0.1, 0.3]}  # main() reads the blade's length and half breadth and the band's radii off the mesh
GASH_ON = float(os.environ.get("K7_GASH_ON", "1.0"))  # work goes on: the sheet has the gash in the foot mound (take 4 had switched it off)
GASH_DARK = 0.90         # how much of GASH_LIN the deepest line takes
GASH_AO = 0.75           # how much occlusion the deepest line takes
HEM_BAND = 0.018         # a plain gold edge above the hem (round 8: 0.035 before; the sheet's scales end at about 0.105 H, right over the seam)
VEST_Z = 0.585 * H       # above the arms the pattern lies on the chest only
VEST_HALF = 0.30         # and ends this far from the front mid line
TOP_Z = 0.752 * H        # under the collar: plain gold
# colours named from the sheet (sampled there by code, sRGB 0..255): gold, dark red stone, black glass
GOLD_LIN = (0.93, 0.595, 0.177)      # polished gold: a metal's own colour, rich yellow (kit/04-LOOK)
RED_SRGB = (166, 40, 26)
GOLD_METAL = 0.92  # the hall's one gold: King 1's maps measure metal about 0.88, roughness about 0.34, luminance about 0.80
BLACK_SRGB = (24, 17, 14)
DUST_LIN = (0.56, 0.48, 0.37)


def srgb_to_lin(c):
    c = np.asarray(c, dtype=np.float64) / 255.0
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


RED_LIN = tuple(float(x) for x in srgb_to_lin(RED_SRGB))
BLACK_LIN = tuple(float(x) for x in srgb_to_lin(BLACK_SRGB))


K7_Q_STUD_DY = float(os.environ.get("K7_Q_STUD_DY", "-0.004"))   # pass Q: the stud's centre over the scale's own middle line, metres (T-E: about 50 mm over the tip)
K7_Q_STUD_GEO = float(os.environ.get("K7_Q_STUD_GEO", "0"))      # pass Q: the stud as a dome in the mesh itself, metres high (0: only in the normal map)


def scale_tile(px_per_m=4000.0):
    """One tile of the scale pattern: CELL_W wide, two rows high. Returns colour (linear RGB) and data (metal, rough, height)."""
    w = int(round(CELL_W * px_per_m))
    h = int(round(2 * ROW_P * px_per_m))
    x = (np.arange(w) + 0.5) / w * CELL_W
    y = (np.arange(h) + 0.5) / h * 2 * ROW_P
    X, Y = np.meshgrid(x, y)
    R = CELL_W * 0.5
    d_in = np.full(X.shape, -1.0)      # distance inside the scale that shows here
    d_drop = np.full(X.shape, 9.0)     # distance from that scale's drop centre
    done = np.zeros(X.shape, dtype=bool)
    for r in range(5, -3, -1):         # upper rows lie over lower rows
        cy = r * ROW_P
        off = 0.5 * CELL_W if r % 2 else 0.0
        for k in range(-1, 3):
            cx = k * CELL_W + off
            dx, dy = X - cx, Y - cy
            rad = np.hypot(dx, dy)
            inside = np.where(dy >= 0, (np.abs(dx) <= R) & (dy <= ROW_P * 1.2), rad <= R)
            d = np.where(dy >= 0, R - np.abs(dx), R - rad)
            take = inside & ~done
            d_in[take] = d[take]
            d_drop[take] = np.hypot(dx, dy - K7_Q_STUD_DY)[take]  # pass Q: the stud's place along the scale by env (-0.004 before)
            done |= take
    # pass G: the robe reads black first (T-E): one thin rim a scale, a smaller drop; by env, the old values the default
    _r1 = float(os.environ.get("K7_RIM1", "0.0055")); _r2 = float(os.environ.get("K7_RIM2", "1")); _dr = float(os.environ.get("K7_DROP_R", "0.0125")); _rw = float(os.environ.get("K7_RING_W", "0.0040"))
    rim1 = d_in < _r1                                 # outer gold rim
    rim2 = (d_in >= 0.0115) & (d_in < 0.0155) & (_r2 > 0.5)   # second, thinner gold line
    drop = d_drop < _dr                               # the red drop
    ring = (d_drop >= _dr) & (d_drop < _dr + _rw)     # its gold ring
    # pass Q, point B (T-E's third figure at native size): a scale is a tongue with straight sides and a round tip; its rim is a
    # double fine gold wire along the edge; its field is matt black; it holds one round dark red stud, domed, with no gold ring.
    # K7_Q_WIRE 1: the rim as two wires (K7_Q_WIRE_A broad at the edge, a gap of K7_Q_WIRE_GAP, the second K7_Q_WIRE_B broad).
    _qw = os.environ.get("K7_Q_WIRE", "0") == "1"
    if _qw:
        _wa, _wg, _wb = float(os.environ.get("K7_Q_WIRE_A", "0.0024")), float(os.environ.get("K7_Q_WIRE_GAP", "0.0022")), float(os.environ.get("K7_Q_WIRE_B", "0.0024"))
        rim1 = d_in < _wa
        rim2 = (d_in >= _wa + _wg) & (d_in < _wa + _wg + _wb)
    gold = rim1 | rim2 | ring
    col = np.empty(X.shape + (3,))
    col[:] = BLACK_LIN
    col[drop] = RED_LIN
    col[gold] = GOLD_LIN
    metal = gold.astype(np.float64)
    rough = np.where(gold, float(os.environ.get("K7_O_RIM_ROUGH", "0.34")), np.where(drop, 0.22, 0.16))  # pass O: the rims' roughness by env
    height = np.where(gold, 1.0, 0.0) + np.where(drop, 0.75 * np.sqrt(np.clip(1 - (d_drop / _dr) ** 2, 0, 1)), 0.0)
    if _qw:
        # each wire round in section (a half circle over its breadth), the stud a full dome
        ha = np.sqrt(np.clip(1 - ((d_in - 0.5 * _wa) / (0.5 * _wa)) ** 2, 0, 1))
        hb = np.sqrt(np.clip(1 - ((d_in - (_wa + _wg + 0.5 * _wb)) / (0.5 * _wb)) ** 2, 0, 1))
        height = np.where(rim1, 0.35 + 0.65 * ha, 0.0) + np.where(rim2, 0.35 + 0.65 * hb, 0.0) + np.where(ring, 1.0, 0.0) + np.where(drop, float(os.environ.get("K7_Q_STUD_H", "1.0")) * np.sqrt(np.clip(1 - (d_drop / _dr) ** 2, 0, 1)), 0.0)
    data = np.stack([metal, rough, np.clip(height, 0, 1)], axis=-1)
    return col, data


def image_from_array(name, arr, srgb):
    """A working picture held in memory only (never written to disk, never packed)."""
    hh, ww = arr.shape[:2]
    img = bpy.data.images.new(name, ww, hh, alpha=False, float_buffer=False)
    img.colorspace_settings.name = "sRGB" if srgb else "Non-Color"
    rgba = np.ones((hh, ww, 4), dtype=np.float32)
    a = np.clip(arr, 0.0, 1.0)
    if srgb:  # the byte buffer holds sRGB values
        a = np.where(a <= 0.0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - 0.055)
    rgba[..., :3] = a
    img.pixels.foreach_set(rgba.ravel())
    img.update()
    return img


class Mat:
    """One slot's node tree: sockets for colour, metal, roughness and height, a dust layer, and a switch for the bake passes."""

    def __init__(self, mat, kind, tiles):
        self.mat = mat
        mat.use_nodes = True
        nt = self.nt = mat.node_tree
        nt.nodes.clear()
        N, L = nt.nodes, nt.links
        self.out = N.new("ShaderNodeOutputMaterial")
        self.bsdf = N.new("ShaderNodeBsdfPrincipled")
        self.emit = N.new("ShaderNodeEmission")
        self.target = N.new("ShaderNodeTexImage")
        self.target.name = "bake_target"

        def val(v):
            n = N.new("ShaderNodeValue")
            n.outputs[0].default_value = v
            return n.outputs[0]

        def rgb(c):
            n = N.new("ShaderNodeRGB")
            n.outputs[0].default_value = (*c, 1.0)
            return n.outputs[0]

        def math_(op, a, b=None, clamp=False):
            n = N.new("ShaderNodeMath")
            n.operation = op
            n.use_clamp = clamp
            for i, s in enumerate((a, b)):
                if s is None:
                    continue
                if isinstance(s, (int, float)):
                    n.inputs[i].default_value = s
                else:
                    L.new(s, n.inputs[i])
            return n.outputs[0]

        def mixf(f, a, b):  # a + (b - a) * f for values
            return math_("ADD", a, math_("MULTIPLY", math_("SUBTRACT", b, a), f))

        def mixc(f, a, b):
            n = N.new("ShaderNodeMix")
            n.data_type = "RGBA"
            for s, key in ((f, 0), (a, 6), (b, 7)):
                if isinstance(s, (int, float)):
                    n.inputs[key].default_value = s
                else:
                    L.new(s, n.inputs[key])
            return n.outputs[2]

        self.one = val(1.0)
        self.gash = val(0.0)
        tc = N.new("ShaderNodeTexCoord")
        geo = N.new("ShaderNodeNewGeometry")

        # burnished gold: very small, very shallow marks and fine wear in the polish
        vor = N.new("ShaderNodeTexVoronoi")
        vor.feature = "SMOOTH_F1"
        vor.inputs["Scale"].default_value = 120.0
        vor.inputs["Smoothness"].default_value = 0.6
        L.new(tc.outputs["Object"], vor.inputs["Vector"])
        noi = N.new("ShaderNodeTexNoise")
        noi.inputs["Scale"].default_value = 7.0
        noi.inputs["Detail"].default_value = 4.0
        L.new(tc.outputs["Object"], noi.inputs["Vector"])
        gold_col = mixc(math_("MULTIPLY", noi.outputs["Fac"], 0.22), rgb(GOLD_LIN), rgb((0.88, 0.52, 0.14)))
        gold_rough = math_("ADD", 0.29, math_("MULTIPLY", noi.outputs["Fac"], 0.10))  # about 0.34, as King 1's gold
        hammer_h = math_("MULTIPLY", vor.outputs["Distance"], 0.0)  # no dimples: calm, burnished
        sheets = len(tiles) > 2

        def box_tex(img, size, across=1.0):
            """A sheet laid from three sides (box projection), `size` metres to one repeat; `across`: the repeat's breadth over
            its height (the figure's x and y against its z: on upright faces the sheet is drawn out sideways by it)."""
            n = N.new("ShaderNodeTexImage")
            n.image = img
            n.projection = "BOX"
            n.projection_blend = 0.3
            n.extension = "REPEAT"
            mp_ = N.new("ShaderNodeMapping")
            mp_.inputs["Scale"].default_value = (1.0 / (size * across), 1.0 / (size * across), 1.0 / size)
            L.new(tc.outputs["Object"], mp_.inputs["Vector"])
            L.new(mp_.outputs["Vector"], n.inputs["Vector"])
            sp_ = N.new("ShaderNodeSeparateColor")
            L.new(n.outputs["Color"], sp_.inputs[0])
            return sp_.outputs

        def uv_tex(img, u, v):
            n = N.new("ShaderNodeTexImage")
            n.image = img
            n.extension = "EXTEND"
            cb = N.new("ShaderNodeCombineXYZ")
            for s_, key in ((u, 0), (v, 1)):
                if isinstance(s_, (int, float)):
                    cb.inputs[key].default_value = s_
                else:
                    L.new(s_, cb.inputs[key])
            L.new(cb.outputs[0], n.inputs["Vector"])
            sp_ = N.new("ShaderNodeSeparateColor")
            L.new(n.outputs["Color"], sp_.inputs[0])
            return sp_.outputs

        if sheets:
            # round 12: the gold's hammer marks and brushing from the generated gold sheet (sheets_r12.py): relief and the
            # roughness's small swing only; the colour and the metalness stay the hall's one gold
            ham = box_tex(tiles[2], 2.0 * sheets_r12.HAMMER_SIZE, HAMMER_ACROSS)
            hammer_h = math_("MULTIPLY", math_("SUBTRACT", ham[0], 0.5), HAMMER_DEPTH)
            gold_rough = math_("ADD", gold_rough, math_("MULTIPLY", math_("SUBTRACT", ham[1], 0.5), HAMMER_ROUGH))

        # round 10: the build numbers some faces (k7_part: 1 a dagger's blade, 2 the neck band, 3 the gash in the foot block)
        part = N.new("ShaderNodeAttribute")
        part.attribute_name = "k7_part"
        pf = part.outputs["Fac"]
        is_blade = math_("MULTIPLY", math_("GREATER_THAN", pf, 0.5), math_("LESS_THAN", pf, 1.5))
        is_band = math_("MULTIPLY", math_("GREATER_THAN", pf, 1.5), math_("LESS_THAN", pf, 2.5))
        is_gash = math_("MULTIPLY", math_("GREATER_THAN", pf, 2.5), math_("LESS_THAN", pf, 3.5))
        is_ring = math_("GREATER_THAN", pf, 3.5)  # round 12: the cap's ring band
        if kind == "gold":
            # the daggers: the body's own gold (same colour, same metalness); satin, not a mirror (BLADE_ROUGH), as the sheet's read.
            # the gash: a dark cut, no polish in it.
            ga_n = N.new("ShaderNodeAttribute")
            ga_n.attribute_name = "k7_ga"
            gp_n = N.new("ShaderNodeAttribute")
            gp_n.attribute_name = "k7_gp"
            ga_o, gp_o = ga_n.outputs["Fac"], gp_n.outputs["Fac"]

            def noise1(scale, off):
                n = N.new("ShaderNodeTexNoise")
                n.noise_dimensions = "1D"
                n.inputs["Scale"].default_value = 1.0
                n.inputs["Detail"].default_value = 2.0
                L.new(math_("ADD", math_("MULTIPLY", ga_o, scale), off), n.inputs["W"])
                return n.outputs["Fac"]

            g_s = math_("MINIMUM", math_("MAXIMUM", ga_o, 0.0), GASH["len"])
            g_e = math_("SUBTRACT", ga_o, g_s)
            g_sin = math_("SINE", math_("MULTIPLY", g_s, math.pi / GASH["len"]), clamp=True)
            # round 12: the line strays from its straight course and its edges are ragged (two noises along it; none at the ends)
            wander = math_("ADD", math_("MULTIPLY", math_("SUBTRACT", noise1(GASH_WANDER_FREQ, 3.1), 0.5), 2.0 * GASH_WANDER),
                           math_("MULTIPLY", math_("SUBTRACT", noise1(GASH_RAG_FREQ, 11.7), 0.5), 2.0 * GASH_RAG))
            gp_w = math_("SUBTRACT", gp_o, math_("MULTIPLY", wander, g_sin))
            g_d = math_("SQRT", math_("ADD", math_("MULTIPLY", gp_w, gp_w), math_("MULTIPLY", g_e, g_e)))
            w_fac = math_("ADD", 0.75, math_("MULTIPLY", noise1(0.6 * GASH_RAG_FREQ, 23.0), 0.6))  # the cut's breadth wavers about 1
            g_hw = math_("MULTIPLY", math_("MULTIPLY", math_("ADD", 0.35, math_("MULTIPLY", math_("POWER", g_sin, 0.6), 0.65)), 0.5 * GASH["breadth"]), w_fac)
            g_tr = math_("DIVIDE", g_d, g_hw)
            g_t = math_("MINIMUM", g_tr, 1.0)
            g_p = math_("ADD", 0.5, math_("MULTIPLY", math_("COSINE", math_("MULTIPLY", g_t, math.pi)), 0.5))
            g_env = math_("MULTIPLY", math_("POWER", g_sin, 0.5), is_gash)
            gash = math_("MULTIPLY", math_("MULTIPLY", g_p, g_env, clamp=True), GASH_ON)  # 0 at the rims, 1 at the deepest line
            lip_x = math_("DIVIDE", math_("SUBTRACT", math_("MINIMUM", g_tr, 4.0), GASH_LIP_AT), GASH_LIP_W)
            lip = math_("MULTIPLY", math_("MULTIPLY", math_("EXPONENT", math_("MULTIPLY", math_("MULTIPLY", lip_x, lip_x), -1.0)), g_env, clamp=True), GASH_ON)  # the raised bright rim beside the cut
            deep = math_("POWER", gash, 1.6)  # round 11: squared
            self.gash = gash
            col = mixc(math_("MULTIPLY", lip, 0.50), mixc(math_("MULTIPLY", deep, GASH_DARK), gold_col, rgb(GASH_LIN)), rgb(GASH_LIP_LIN))
            metal = mixf(deep, GOLD_METAL, 0.35)
            blade_rough = BLADE_ROUGH
            if sheets:
                # round 12: the dagger sheet on each blade, laid along it (the build's metres along and across the blade)
                bl = uv_tex(tiles[4], math_("ADD", math_("DIVIDE", gp_o, 2.0 * PARTS["blade"][1]), 0.5), math_("DIVIDE", ga_o, PARTS["blade"][0]))
                blade_rough = math_("ADD", BLADE_ROUGH, math_("MULTIPLY", math_("SUBTRACT", bl[1], 0.5), BLADE_RV * float(os.environ.get("K7_BLADE_SHEET", "1.0"))))
                # pass G: K7_BLADE_SHEET scales the sheet's beat marks on the blades (T-E's blades are smooth, bevelled metal)
                hammer_h = mixf(is_blade, hammer_h, math_("MULTIPLY", math_("SUBTRACT", bl[0], 0.5), BLADE_DEPTH * float(os.environ.get("K7_BLADE_SHEET", "1.0"))))
            rough = mixf(lip, mixf(gash, mixf(is_blade, gold_rough, blade_rough), 0.80), 0.20)
            # the neck band's fine round brushing: shallow rings about the neck's axis, BRUSH_PITCH apart (the build gives each of
            # its vertices its distance from that axis); colour, metalness and roughness stay the gold's
            radn = N.new("ShaderNodeAttribute")
            radn.attribute_name = "k7_rad"
            rings_ = math_("SINE", math_("MULTIPLY", radn.outputs["Fac"], 2.0 * math.pi / BRUSH_PITCH))
            height = math_("ADD", hammer_h, math_("MULTIPLY", math_("MULTIPLY", rings_, is_band), BRUSH_DEPTH))
            if sheets:
                # round 12: the neck band's and the ring's relief across their breadth, from the generated strips
                c_t = math_("DIVIDE", math_("SUBTRACT", radn.outputs["Fac"], PARTS["collar"][0]), PARTS["collar"][1] - PARTS["collar"][0], clamp=True)
                height = math_("ADD", height, math_("MULTIPLY", math_("MULTIPLY", math_("SUBTRACT", uv_tex(tiles[5], c_t, 0.5)[0], 0.5), is_band), COLLAR_DEPTH))
                height = math_("ADD", height, math_("MULTIPLY", math_("MULTIPLY", math_("SUBTRACT", uv_tex(tiles[6], gp_o, 0.5)[0], 0.5), is_ring), RING_DEPTH))
            height = math_("SUBTRACT", height, math_("MULTIPLY", gash, GASH_DEPTH_SHARE * GASH["breadth"]))
            height = math_("ADD", height, math_("MULTIPLY", lip, GASH_LIP_H))
            # round 13: the lid line
            ld_n = N.new("ShaderNodeAttribute")
            ld_n.attribute_name = "k7_ld"
            lw_n = N.new("ShaderNodeAttribute")
            lw_n.attribute_name = "k7_lw"
            ld_r = math_("DIVIDE", ld_n.outputs["Fac"], LID_W)
            lidline = math_("MULTIPLY", math_("EXPONENT", math_("MULTIPLY", math_("MULTIPLY", ld_r, ld_r), -1.0)), lw_n.outputs["Fac"], clamp=True)
            col = mixc(math_("MULTIPLY", lidline, LID_DARK), col, rgb(GASH_LIN))
            height = math_("SUBTRACT", height, math_("MULTIPLY", lidline, LID_DEPTH))
            self.gash = math_("MAXIMUM", gash, math_("MULTIPLY", lidline, LID_AO))
            self.goldmask = val(1.0)
        elif kind in ("red", "black"):
            col = rgb(RED_LIN if kind == "red" else BLACK_LIN)
            metal, rough, height = val(0.0), val(0.22 if kind == "red" else 0.16), val(0.0)
            self.goldmask = val(0.0)
        else:  # the robe
            uvn = N.new("ShaderNodeUVMap")
            uvn.uv_map = "UVPattern"
            sep = N.new("ShaderNodeSeparateXYZ")
            L.new(uvn.outputs["UV"], sep.inputs[0])
            u, v = sep.outputs["X"], sep.outputs["Y"]
            au = math_("ABSOLUTE", u)
            mp = N.new("ShaderNodeMapping")
            mp.inputs["Scale"].default_value = (1.0 / CELL_W, 1.0 / (2 * ROW_P), 1.0)
            if K7_ROW_SAG != 0.0:  # pass J: the rows follow the body: each row falls away from the front band toward the sides
                cmb = N.new("ShaderNodeCombineXYZ")
                L.new(u, cmb.inputs[0])
                L.new(math_("ADD", v, math_("MULTIPLY", math_("MULTIPLY", au, au), K7_ROW_SAG)), cmb.inputs[1])
                L.new(cmb.outputs[0], mp.inputs["Vector"])
            else:
                L.new(uvn.outputs["UV"], mp.inputs["Vector"])
            tcol = N.new("ShaderNodeTexImage")
            tcol.image = tiles[0]
            tdat = N.new("ShaderNodeTexImage")
            tdat.image = tiles[1]
            for t in (tcol, tdat):
                t.extension = "REPEAT"
                t.interpolation = "Cubic"
                L.new(mp.outputs["Vector"], t.inputs["Vector"])
            sd = N.new("ShaderNodeSeparateColor")
            L.new(tdat.outputs["Color"], sd.inputs[0])
            # where the robe is plain gold: the front band, the hem's edge, under the collar, beside the chest above the arms
            band = math_("LESS_THAN", au, BAND_HALF)
            hem = math_("LESS_THAN", v, HEM_Z + HEM_BAND)
            top = math_("GREATER_THAN", v, TOP_Z)
            vest = math_("MULTIPLY", math_("GREATER_THAN", v, VEST_Z), math_("GREATER_THAN", au, VEST_HALF))
            g = math_("MAXIMUM", math_("MAXIMUM", band, hem), math_("MAXIMUM", top, vest))
            # a raised edge line beside the band
            edge = math_("MULTIPLY", math_("GREATER_THAN", au, BAND_HALF - 0.012), band)
            if K7_BAND_WORK > 0.0:  # pass J: the centre band is worked gold: a second line inside each edge and a row of punched dots down the middle
                line2 = math_("MULTIPLY", math_("GREATER_THAN", au, BAND_HALF - 0.030), math_("LESS_THAN", au, BAND_HALF - 0.022))
                vf = math_("FRACT", math_("DIVIDE", v, 0.045))
                dv = math_("MULTIPLY", math_("SUBTRACT", vf, 0.5), 0.045)
                dot_ = math_("MULTIPLY", math_("LESS_THAN", math_("ADD", math_("MULTIPLY", dv, dv), math_("MULTIPLY", u, u)), 0.009 * 0.009), band)
                edge = math_("SUBTRACT", math_("ADD", edge, math_("MULTIPLY", math_("MULTIPLY", line2, band), K7_BAND_WORK)), math_("MULTIPLY", dot_, 0.8 * K7_BAND_WORK * float(os.environ.get("K7_Q_BAND_DOTS", "1"))))  # pass Q: the punched dots by env (T-E has none: a fine line inside each edge and a beaten grain)
            col = mixc(g, tcol.outputs["Color"], gold_col)
            metal = mixf(g, math_("MULTIPLY", sd.outputs[0], GOLD_METAL), GOLD_METAL)
            rough = mixf(g, sd.outputs[1], gold_rough)
            pat_h = math_("MULTIPLY", sd.outputs[2], K7_PAT_H)
            height = math_("ADD", mixf(g, pat_h, math_("ADD", math_("MULTIPLY", hammer_h, K7_BAND_HAM), 0.0035)), math_("MULTIPLY", edge, 0.002))
            self.goldmask = math_("MAXIMUM", g, sd.outputs[0])

        # pale dust on faces that look up.
        # round 13, MEASURED (measure_foot_front_views.py): the dust was read from each triangle's own flat normal ("True Normal"),
        # so every triangle of a rounded edge took its own share of dust (metalness stepped 0.127 at the 95th percentile between
        # neighbouring triangles of the foot's front, 0.003 inside one), and the instep's flat face (normal z 0.527, just over the
        # old start of 0.45) took a level share with hard edges (metalness 0.869 on it, 0.921 on the upright band under it).
        # Now the smooth normal, carried across each triangle, and a start of DUST_FROM: the steep instep takes none.
        sn = N.new("ShaderNodeSeparateXYZ")
        L.new(geo.outputs["Normal" if DUST_SMOOTH else "True Normal"], sn.inputs[0])
        up = N.new("ShaderNodeMapRange")
        up.interpolation_type = "SMOOTHSTEP"
        up.inputs["From Min"].default_value = DUST_FROM
        up.inputs["From Max"].default_value = 0.95
        L.new(sn.outputs["Z"], up.inputs["Value"])
        dn = N.new("ShaderNodeTexNoise")
        dn.inputs["Scale"].default_value = 16.0
        dn.inputs["Detail"].default_value = 5.0
        L.new(tc.outputs["Object"], dn.inputs["Vector"])
        if sheets:  # round 12: where the dust lies comes from the generated dust sheet (its drifts and wiped streaks)
            dust = math_("MULTIPLY", up.outputs["Result"], math_("ADD", 0.10, math_("MULTIPLY", box_tex(tiles[3], 2.0 * sheets_r12.DUST_SIZE)[0], 0.95)), clamp=True)
        else:
            dust = math_("MULTIPLY", up.outputs["Result"], math_("ADD", 0.30, math_("MULTIPLY", dn.outputs["Fac"], 0.55)), clamp=True)
        # round 10: the neck band looks up, so the dust took its metal (measure_parts_maps.py: 58 % of its faces under 0.5) and it
        # could mirror nothing; the sheet's band is clean gold. It keeps a trace of dust only.
        dust = math_("MULTIPLY", dust, math_("SUBTRACT", 1.0, math_("MULTIPLY", is_band, 1.0 - BAND_DUST)))
        self.col = mixc(dust, col, rgb(DUST_LIN))
        self.metal = mixf(dust, metal, 0.0)
        self.rough = mixf(dust, rough, 0.92)
        bump = N.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = 1.0
        bump.inputs["Distance"].default_value = 1.0
        L.new(height, bump.inputs["Height"])
        L.new(self.col, self.bsdf.inputs["Base Color"])
        L.new(self.metal, self.bsdf.inputs["Metallic"])
        L.new(self.rough, self.bsdf.inputs["Roughness"])
        L.new(bump.outputs["Normal"], self.bsdf.inputs["Normal"])
        L.new(self.bsdf.outputs[0], self.out.inputs["Surface"])

    def show(self, socket=None):
        L = self.nt.links
        for l in list(self.out.inputs["Surface"].links):
            L.remove(l)
        if socket is None:
            L.new(self.bsdf.outputs[0], self.out.inputs["Surface"])
        else:
            for l in list(self.emit.inputs["Color"].links):
                L.remove(l)
            L.new(socket, self.emit.inputs["Color"])
            L.new(self.emit.outputs[0], self.out.inputs["Surface"])

    def set_target(self, img):
        self.target.image = img
        for n in self.nt.nodes:
            n.select = False
        self.target.select = True
        self.nt.nodes.active = self.target


def bake(obj, mats, name, kind, srgb, sockets=None, samples=4):
    img = bpy.data.images.new(name, RES, RES, alpha=False)
    img.colorspace_settings.name = "sRGB" if srgb else "Non-Color"
    for m in mats:
        m.set_target(img)
        m.show(None if sockets is None else getattr(m, sockets))
    scene = bpy.context.scene
    scene.cycles.samples = samples
    bpy.ops.object.bake(type=kind, margin=12, use_clear=True, use_selected_to_active=False,
                        **({"normal_space": "TANGENT"} if kind == "NORMAL" else {}))
    px = np.empty(RES * RES * 4, dtype=np.float32)
    img.pixels.foreach_get(px)
    print(f"[king7] baked {name} ({kind})")
    return img, px.reshape(RES, RES, 4)


def save_png(img, path):
    img.filepath_raw = path
    img.file_format = "PNG"
    img.save()


def sha(path):
    return hashlib.sha256(open(path, "rb").read()).hexdigest()


def shared_texels(me, res=RES):
    """Per texel of UVMap, which triangle covers its centre first; returns (texels under two or more triangles, the faces that came second).
    MEASURED in 4e046ad: smart_project laid the crossed forearms and hands over each other (gold on gold, 34,284 texels), and the AO
    bake wrote one face's occlusion onto the other's surface. The colour bakes take no ray from another surface; the AO bake does."""
    me.calc_loop_triangles()
    uvd = me.uv_layers["UVMap"].data
    n = len(me.loop_triangles)
    loops = np.empty(n * 3, dtype=np.int32)
    me.loop_triangles.foreach_get("loops", loops)
    poly = np.empty(n, dtype=np.int32)
    me.loop_triangles.foreach_get("polygon_index", poly)
    uvs = np.empty(len(uvd) * 2, dtype=np.float64)
    uvd.foreach_get("uv", uvs)
    tri = uvs.reshape(-1, 2)[loops].reshape(n, 3, 2) * res
    own = np.zeros((res, res), dtype=bool)
    shared = np.zeros((res, res), dtype=bool)
    second = set()
    for ti in range(n):
        a, b, c = tri[ti]
        x0, x1 = max(0, int(math.floor(min(a[0], b[0], c[0])))), min(res, int(math.ceil(max(a[0], b[0], c[0]))))
        y0, y1 = max(0, int(math.floor(min(a[1], b[1], c[1])))), min(res, int(math.ceil(max(a[1], b[1], c[1]))))
        d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
        if x1 <= x0 or y1 <= y0 or abs(d) < 1e-12:
            continue
        xs, ys = np.meshgrid(np.arange(x0, x1) + 0.5, np.arange(y0, y1) + 0.5)
        w1 = ((xs - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (ys - a[1])) / d
        w2 = ((b[0] - a[0]) * (ys - a[1]) - (xs - a[0]) * (b[1] - a[1])) / d
        inside = (w1 > 1e-4) & (w2 > 1e-4) & (w1 + w2 < 1 - 1e-4)
        hit = inside & own[y0:y1, x0:x1]
        if hit.any():
            second.add(int(poly[ti]))
            shared[y0:y1, x0:x1] |= hit
        else:
            own[y0:y1, x0:x1] |= inside
    return int(shared.sum()), second


def unshare_uv(obj, me, rounds=6):
    """No texel of UVMap under two faces: the faces that lie over others are projected again as islands of their own, then all is packed."""
    bpy.context.scene.tool_settings.use_uv_select_sync = True
    log = []
    for r in range(rounds):
        count, second = shared_texels(me)
        log.append(count)
        print(f"[king7] UVMap: texels under two or more faces: {count} ({len(second)} faces to project again)", flush=True)
        if count <= 16:  # a handful of texels at island borders move with each packing
            break
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_mode(type="FACE")
        bpy.ops.mesh.select_all(action="DESELECT")
        bpy.ops.object.mode_set(mode="OBJECT")
        for i in second:
            me.polygons[i].select = True
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.uv.smart_project(angle_limit=math.radians(66.0), island_margin=0.004, area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.uv.average_islands_scale()
        bpy.ops.uv.pack_islands(rotate=True, margin_method="FRACTION", margin=0.004, shape_method="CONCAVE")
        bpy.ops.object.mode_set(mode="OBJECT")
    else:
        log.append(shared_texels(me)[0])
    return log


K7_ROW_SAG = float(os.environ.get("K7_ROW_SAG", "0"))      # pass J: metres of fall per square metre from the mid line (0: level rows)
K7_BAND_WORK = float(os.environ.get("K7_BAND_WORK", "0"))  # pass J: the centre band's worked lines and dots (0: plain)
K7_PAT_H = float(os.environ.get("K7_PAT_H", "0.0035"))     # pass J: the rims' and drops' height in the normal map, metres
K7_SCALE_LEAN, K7_SCALE_DISH = float(os.environ.get("K7_SCALE_LEAN", "0.013")), float(os.environ.get("K7_SCALE_DISH", "0.0028"))


def k7_scale_h(u, v):
    """Take 2: the height (m) of the overlapping scales at pattern place (u, v): each scale leans out toward its tip, over the row below."""
    R = CELL_W * 0.5
    r0 = int(math.floor(v / ROW_P))
    for r in range(r0 + 2, r0 - 3, -1):
        cy = r * ROW_P
        off = 0.5 * CELL_W if r % 2 else 0.0
        cx = round((u - off) / CELL_W) * CELL_W + off
        dx, dy = u - cx, v - cy
        if dy >= 0:
            inside = dy <= ROW_P * 1.2 and abs(dx) <= R
            d = R - abs(dx)
        else:
            rad = math.hypot(dx, dy)
            inside = rad <= R
            d = R - rad
        if inside:
            s = (ROW_P * 1.2 - dy) / (ROW_P * 1.2 + R)
            dish = min(1.0, max(0.0, (d - 0.004) / 0.014))
            stud = 0.0
            if K7_Q_STUD_GEO > 0.0:
                dr_ = float(os.environ.get("K7_DROP_R", "0.0125")) * float(os.environ.get("K7_Q_STUD_GEO_R", "1.3"))
                dd = math.hypot(dx, dy - K7_Q_STUD_DY)
                if dd < dr_:
                    stud = K7_Q_STUD_GEO * math.sqrt(1.0 - (dd / dr_) ** 2)
            return K7_SCALE_LEAN * s - K7_SCALE_DISH * dish + stud  # pass H: both by env, to measure what the step at each scale's edge does to the rims
    return 0.0


def k7_displace_robe(obj, me):
    import bmesh
    from mathutils import Vector
    ri = [i for i, m in enumerate(me.materials) if m and m.name.startswith("king7_robe")][0]
    bm = bmesh.new()
    bm.from_mesh(me)
    faces = [f for f in bm.faces if f.material_index == ri]
    edges = list({e for f in faces for e in f.edges})
    # take 5: the neck's own skin is divided too, so its tendons can be raised
    K7_NECK = os.environ.get("K7_NECK", "1") == "1"
    lowv = [v for v in bm.verts if v.co.z < -1.8]
    bcx = 0.5 * (max(v.co.x for v in lowv) + min(v.co.x for v in lowv))
    bcy = 0.5 * (max(v.co.y for v in lowv) + min(v.co.y for v in lowv))
    def nk_ok(v, z0=2.714, z1=2.91):
        return z0 < v.co.z + 2.8 < z1 and math.hypot(v.co.x - bcx, v.co.y - bcy) < 0.19
    if K7_NECK:
        nfaces = [f for f in bm.faces if f.material_index != ri and all(nk_ok(v) for v in f.verts)]
        edges = list(set(edges) | {e for f in nfaces for e in f.edges})
        print("[king7] take 5: neck faces divided", len(nfaces))
    bmesh.ops.subdivide_edges(bm, edges=edges, cuts=int(os.environ.get("K7_SCALE_CUTS", "2")), use_grid_fill=True)
    if K7_NECK:
        ng = [f for f in bm.faces if len(f.verts) > 4]
        if ng:
            bmesh.ops.triangulate(bm, faces=ng)
        print("[king7] take 5: faces of more than four corners made triangles", len(ng))
    bm.normal_update()
    uvp = bm.loops.layers.uv["UVPattern"]
    vuv = {}
    for f in bm.faces:
        if f.material_index == ri:
            for l in f.loops:
                if l.vert not in vuv:
                    vuv[l.vert] = l[uvp].uv.copy()
    def sm(a, b, x):
        t = min(1.0, max(0.0, (x - a) / (b - a)))
        return t * t * (3 - 2 * t)
    moves = []
    for vt, uv in vuv.items():
        n = Vector((vt.normal.x, vt.normal.y, 0.0))
        if n.length < 0.3:
            continue
        n.normalize()
        u, v = uv.x, uv.y
        au = abs(u)
        k = sm(BAND_HALF, BAND_HALF + 0.012, au) * sm(HEM_Z + HEM_BAND, HEM_Z + HEM_BAND + 0.03, v) * (1.0 - sm(TOP_Z - 0.03, TOP_Z, v))
        if v > VEST_Z:
            k *= 1.0 - sm(VEST_HALF - 0.03, VEST_HALF, au)
        b_hem = 1.0 if K7_BAND_RAISE <= 0.008 else 0.008 / K7_BAND_RAISE + (1.0 - 0.008 / K7_BAND_RAISE) * sm(HEM_Z + HEM_BAND, HEM_Z + HEM_BAND + 0.05, v)  # pass K: the higher band runs down into the hem's border, no tab over it
        # pass N (front film N2 beside T-E): the raised band ran up over the collar's lower rim and stood there as a tab (the "T"
        # of the lead's point 4). Under the collar the band's raise and its rims die away (K7_N_BAND_TOP0..TOP1, shares of H in
        # the build's frame); the plain gold strip itself runs on flat, so the collar plate lies over the band as in T-E.
        b_top = 1.0 - sm(float(os.environ.get("K7_N_BAND_TOP0", "9")) * H, float(os.environ.get("K7_N_BAND_TOP1", "9.1")) * H, v)
        b_hem = b_hem * b_top
        h = k7_scale_h(u, v + K7_ROW_SAG * au * au) * k + (1.0 - sm(BAND_HALF, BAND_HALF + 0.012, au)) * K7_BAND_RAISE * b_hem
        if K7_BAND_CROWN > 0.0 and au < BAND_HALF:
            h += K7_BAND_CROWN * (1.0 - (au / BAND_HALF) ** 2) * sm(HEM_Z + HEM_BAND, HEM_Z + HEM_BAND + 0.05, v)
        # pass N, point 5 (the lead: "a wide flat strip ... T-E: a narrower band with raised edges"): a low rim along each edge of the
        # band (K7_N_BAND_RIM metres high, K7_N_BAND_RIM_W metres broad, its crest that far inside the edge), the field between flat.
        N_RIM = float(os.environ.get("K7_N_BAND_RIM", "0"))
        if N_RIM > 0.0 and au < BAND_HALF + 0.03:
            rw_ = float(os.environ.get("K7_N_BAND_RIM_W", "0.010"))
            h += N_RIM * math.exp(-((au - (BAND_HALF - rw_)) / (0.6 * rw_)) ** 2) * sm(HEM_Z + HEM_BAND, HEM_Z + HEM_BAND + 0.05, v) * b_top
        h += float(os.environ.get("K7_HEM_PROUD", "0.007")) * (1.0 - sm(HEM_Z + HEM_BAND - 0.004, HEM_Z + HEM_BAND + 0.006, v))  # take 4: the hem border stands proud
        moves.append((vt, n * h))
    for vt, d in moves:
        vt.co += d
    if K7_NECK:
        robe_v = {v for f in bm.faces if f.material_index == ri for v in f.verts}
        cand = [v for v in bm.verts if nk_ok(v) and v not in robe_v]
        core = [v for v in cand if 2.72 < v.co.z + 2.8 < 2.80]
        ax = 0.5 * (max(v.co.x for v in core) + min(v.co.x for v in core))
        ay = 0.5 * (max(v.co.y for v in core) + min(v.co.y for v in core))
        hv = [v for v in bm.verts if 2.95 < v.co.z + 2.8 < 3.10 and math.hypot(v.co.x - bcx, v.co.y - bcy) < 0.3]
        Fd = -1.0 if sum(v.co.x for v in hv) / len(hv) < ax else 1.0
        def nearest(p):
            return min(cand, key=lambda v: (v.co - p).length).co.copy()
        def seg_d(p, a_, b_):
            ab = b_ - a_
            t = max(0.0, min(1.0, (p - a_).dot(ab) / max(1e-9, ab.dot(ab))))
            return (p - (a_ + ab * t)).length
        segs = []
        for sgn in (-1.0, 1.0):
            T = nearest(Vector((ax - Fd * 0.015, ay + sgn * 0.090, -2.8 + 2.875)))
            B = nearest(Vector((ax + Fd * 0.080, ay + sgn * 0.024, -2.8 + 2.715)))
            segs.append((T, B))
        Hp = nearest(Vector((ax + Fd * 0.095, ay, -2.8 + 2.728)))
        A_SCM, S_SCM = float(os.environ.get("K7_SCM", "0.011")), 0.017
        NAPE = float(os.environ.get("K7_NAPE", "0.030"))
        nmv = 0
        mv = []
        for v in cand:
            zl = v.co.z + 2.8
            fade = 1.0 - sm(2.845, 2.875, zl)
            h = 0.0
            for T, B in segs:
                d = seg_d(v.co, T, B)
                h += A_SCM * math.exp(-(d / S_SCM) ** 2) * fade
            h -= 0.0045 * math.exp(-((v.co - Hp).length / 0.030) ** 2)
            rel = Vector((v.co.x - ax, v.co.y - ay, 0.0))
            r = rel.length
            fl = Vector((0.0, 0.0, 0.0))
            if r > 1e-6 and zl < 2.82:
                front = Fd * rel.x / r
                wb = max(0.0, min(1.0, (0.45 - front) / 0.6))
                fl = rel * (float(os.environ.get("K7_TRAP", "0.16")) * wb * sm(0.0, 1.0, (2.82 - zl) / 0.12))
            if r > 1e-6 and NAPE > 0.0:
                # work goes on: the neck stood thin in the hall's side views; the sheet's front view gives its width only, so its
                # depth is drawn out at the nape (STATED), fading into the skull's base above and the shoulders below
                wn_ = sm(0.1, 0.7, -Fd * rel.x / r) * sm(2.714, 2.765, zl) * (1.0 - sm(2.845, 2.91, zl))
                fl = fl + Vector((-Fd * NAPE * wn_, 0.0, 0.0))
            if abs(h) > 1e-5 or fl.length > 1e-5:
                mv.append((v, v.normal * h + fl))
                nmv += 1
        for v, d in mv:
            v.co += d
        print("[king7] take 5: neck sculpt verts", nmv, "of", len(cand), "axis", ax, ay, "front", Fd, "segs", [(tuple(round(c, 3) for c in T), tuple(round(c, 3) for c in B)) for T, B in segs])
    # take 3: the sheath narrows more from the hips to the hem, the foot block with it; and the crown's top stands at 3.500 m
    low = [v for v in bm.verts if v.co.z < -2.8 + 0.30 * H]
    cx = 0.5 * (max(v.co.x for v in low) + min(v.co.x for v in low))
    cy = 0.5 * (max(v.co.y for v in low) + min(v.co.y for v in low))
    z_hi, z_lo = -2.8 + 0.50 * H, -2.8 + 0.105 * H
    # work goes on (Dec 4, afternoon): the width is the sheet's again (no added taper across); the depth, which the sheet's front
    # view does not give, is drawn in: the back flatter from the hem to the shoulder blades, the front a little under the arms,
    # so the figure reads slender from the hall's cameras, which see him 55 degrees off his front.
    TAPER = float(os.environ.get("K7_TAPER", "0.0"))
    K_BACK, K_FRONT = float(os.environ.get("K7_DEPTH_BACK", "0.70")), float(os.environ.get("K7_DEPTH_FRONT", "0.86"))
    ARM_D0, ARM_K = float(os.environ.get("K7_ARM_D0", "0.082")) * H, float(os.environ.get("K7_ARM_K", "0.72"))
    # work goes on (pass E): in the hall's side views the head stood before the trunk and the upper back swelled behind it (by code:
    # head's middle 0.023 H before the trunk's, upper back 0.035 H behind the skull). The sheet's front view gives no depth, so
    # (STATED) the upper back is drawn in and the head with the neck is set back over the trunk: he stands upright.
    CHEST, FOOT_FRONT = float(os.environ.get("K7_CHEST", "0.0")), float(os.environ.get("K7_FOOT_FRONT", str(K_FRONT)))
    BACK_UP, HEAD_BACK = float(os.environ.get("K7_BACK_UP", "0.86")), float(os.environ.get("K7_HEAD_BACK", "0.0")) * H
    hi_v = [v for v in bm.verts if -2.8 + 0.20 * H < v.co.z < -2.8 + 0.45 * H]
    axx = 0.5 * (max(v.co.x for v in hi_v) + min(v.co.x for v in hi_v))
    FDIR = -1.0 if cx < axx else 1.0  # the toes stand before the axis: that side is the front
    for v in bm.verts:
        zl = (v.co.z + 2.8) / H
        if v.co.z < z_hi and TAPER > 0.0:
            k = 1.0 - TAPER * sm(0.0, 1.0, (z_hi - v.co.z) / (z_hi - z_lo))
            v.co.y = cy + (v.co.y - cy) * k
        d = (v.co.x - axx) * FDIR
        if d < 0.0:  # behind the axis
            k = K_BACK + (BACK_UP - K_BACK) * sm(0.55, 0.74, zl) + (1.0 - BACK_UP) * sm(0.76, 0.84, zl)
        else:
            k = K_FRONT + (1.0 - K_FRONT) * sm(0.47, 0.55, zl)
            k += CHEST * sm(0.57, 0.65, zl) * (1.0 - sm(0.74, 0.80, zl))  # pass G: a deep chest (the arms and fists before it go with it)
            k += (FOOT_FRONT - K_FRONT) * (1.0 - sm(0.085, 0.112, zl))  # pass G: the foot block keeps its own depth forward
        v.co.x = axx + (v.co.x - axx) * k
        # the crossed forearms, the fists and the blades lie nearer the chest (they stood 0.085 H before it in the hall's side views)
        d = (v.co.x - axx) * FDIR
        if d > ARM_D0 and 0.53 < zl < 0.83:
            wz_ = sm(0.53, 0.58, zl) * (1.0 - sm(0.79, 0.83, zl))
            v.co.x = axx + FDIR * (ARM_D0 + (d - ARM_D0) * (1.0 - (1.0 - ARM_K) * wz_))
    # pass G: round shoulders (the outer corner of each shoulder comes down; the widest row keeps its width), and the foot
    # block's lower edge rounded under on every side (it read as a drum with a flared foot)
    SH_ROUND, FOOT_ROUND, FOOT_R = float(os.environ.get("K7_SH_ROUND", "0.0")) * H, float(os.environ.get("K7_FOOT_ROUND", "0.0")), 0.026
    NECK_W = float(os.environ.get("K7_NECK_W", "1.0"))  # the neck's width against the sheet's (0.067 H at 0.797 H; it stood 0.078)
    if SH_ROUND > 0.0 or FOOT_ROUND > 0.0 or NECK_W < 1.0:
        for v in bm.verts:
            zl = (v.co.z + 2.8) / H
            lat = abs(v.co.y - cy) / H
            if SH_ROUND > 0.0 and 0.66 < zl < 0.76 and lat > 0.095:
                v.co.z -= SH_ROUND * sm(0.100, 0.143, lat) * sm(0.685, 0.725, zl)
            if NECK_W < 1.0 and 0.765 < zl < 0.822 and lat < 0.075:
                v.co.y = cy + (v.co.y - cy) * (1.0 - (1.0 - NECK_W) * sm(0.765, 0.785, zl) * (1.0 - sm(0.800, 0.814, zl)) * (1.0 - sm(0.050, 0.075, lat)))
            if FOOT_ROUND > 0.0 and zl < FOOT_R:
                k = 1.0 - FOOT_ROUND * (1.0 - math.sqrt(max(0.0, 1.0 - (1.0 - zl / FOOT_R) ** 2)))
                v.co.x = cx + (v.co.x - cx) * k
                v.co.y = cy + (v.co.y - cy) * k
    if HEAD_BACK > 0.0:
        for v in bm.verts:
            zl = (v.co.z + 2.8) / H
            if zl > 0.785:
                lat = abs(v.co.y - cy) / H
                w_ = sm(0.785, 0.835, zl) * (1.0 if zl > 0.822 else 1.0 - sm(0.050, 0.075, lat))
                v.co.x -= FDIR * HEAD_BACK * w_
    print("[king7] depth drawn in: back", K_BACK, "front", K_FRONT, "axis x", axx, "front dir", FDIR)
    # pass I: for the hall's low eye (1.05 m over the soles, 4.9 m off), which shows the head 0.120 of the height where T-E's level
    # frame shows 0.140, the neck 0.049 for 0.042 and the shoulders 0.220 for 0.233 (apparent.py). Off unless the env asks:
    # the head with its cap grows about the neck's top, the arms and shoulders stand out sideways, the chin comes down.
    # pass I: T-E's shoulders are round (by eye and by its outline: the deltoid's top at 0.75 H near the strap, the full breadth
    # reached by 0.71 H); ours stood as a box with a sharp corner at 0.757 H and a ledge under it (K7_SH_ROUND folded 0.685-0.725 H).
    # K7_DELT_R (share of H): the cap's top comes down along a quarter round from the strap to the outer edge, eased out over
    # the upper arm so that no ledge forms. K7_HIP_K: the robe's swell at the hips (across and in depth), about 0.40 H.
    DELT_R, HIP_K = float(os.environ.get("K7_DELT_R", "0.0")) * H, float(os.environ.get("K7_HIP_K", "1.0"))
    if DELT_R > 0.0:
        L0 = float(os.environ.get("K7_DELT_L0", "0.098"))  # pass J, point 5: where the round begins (nearer the neck = a slope, no shelf)
        capv = [v for v in bm.verts if 0.70 < (v.co.z + 2.8) / H < 0.765 and (v.co.x - axx) * FDIR < ARM_D0]
        lmax = max(abs(v.co.y - cy) for v in capv) / H
        DELT_RD = float(os.environ.get("K7_DELT_RD", "0.0"))
        capo = [v.co.x for v in capv if abs(v.co.y - cy) / H > L0]
        xs_, hd_ = 0.5 * (max(capo) + min(capo)), 0.5 * (max(capo) - min(capo))
        for v in bm.verts:
            zl = (v.co.z + 2.8) / H
            lat = abs(v.co.y - cy) / H
            if 0.60 < zl < 0.80 and lat > L0 and (v.co.x - axx) * FDIR < ARM_D0:
                u = min(1.0, (lat - L0) / (lmax - L0))
                if DELT_RD > 0.0:  # round in depth as well (the look view sees him from the side: the cap stood as a slab)
                    ud = DELT_RD * sm(L0, L0 + 0.025, lat) * abs(v.co.x - xs_) / hd_
                    u = min(1.0, math.sqrt(u * u + ud * ud))
                v.co.z -= DELT_R * (1.0 - math.sqrt(max(0.0, 1.0 - u * u))) * sm(0.62, 0.745, zl)
        print("[king7] pass I: round shoulders", DELT_R, "outer edge at", lmax)
    # pass M, point 2 (the lead: "T-E's are bare, round and broad, with full upper arms; yours are narrow sloping caps with thin
    # arms ... take the square caps off the shoulders"). The shoulders' and the upper arms' outer edge is laid on T-E's own, row by
    # row (T-E's outer breadth by code, silh2.runs; the rows over 0.755 H are T-E's blade tips, so the shoulder's top is carried on
    # to the strap by eye): under 0.70 H the arm is moved sideways as it is (its fullness stays, it lies against the trunk), over
    # 0.74 H the shoulder is drawn in about the strap, so its corner follows T-E's round. Off unless K7_M_SHOULDER is set.
    # pass N, the lead's note of 3:59, point a ("yours end in hard, boxy caps, like square pads; T-E's are bare, rounded shoulders
    # that run smoothly into the upper arms"). The cap's level section stood as a box (a flat front, a flat side, corners between).
    # K7_N_SH_ROUND (0..1): in each level section over 0.675 H the part outside the strap is drawn onto a half ellipse (its corners
    # before and behind come in), then the cap and the upper arm are eased together (K7_N_SH_EASE rounds), so no pad's edge stays.
    # The outer edge is laid on T-E's rows after this, as before.
    N_SHR = float(os.environ.get("K7_N_SH_ROUND", "0"))
    if N_SHR > 0.0:
        L0R = 0.092 * H
        selr = [v for v in bm.verts if 0.60 < (v.co.z + 2.8) / H < 0.795 and abs(v.co.y - cy) > L0R and (v.co.x - axx) * FDIR < ARM_D0]
        nr_ = 0
        for sg_ in (-1.0, 1.0):
            bins = {}
            for v in selr:
                if (v.co.y - cy) * sg_ > 0.0:
                    bins.setdefault(int(((v.co.z + 2.8) / H - 0.60) / 0.006), []).append(v)
            st_ = {}
            for b_, vs in bins.items():
                dx = [v.co.x for v in vs]
                st_[b_] = (max(abs(v.co.y - cy) for v in vs) - L0R, 0.5 * (max(dx) + min(dx)), 0.5 * (max(dx) - min(dx)))
            for b_, vs in bins.items():
                nbh = [st_[k_] for k_ in (b_ - 1, b_, b_ + 1) if k_ in st_]
                a_, dc_, hb_ = (sum(t_[i_] for t_ in nbh) / len(nbh) for i_ in range(3))
                if a_ < 0.004 * H or hb_ < 0.004 * H:
                    continue
                for v in vs:
                    zl = (v.co.z + 2.8) / H
                    w_ = N_SHR * sm(0.675, 0.70, zl) * (1.0 - sm(0.775, 0.79, zl))
                    pp, qq = (abs(v.co.y - cy) - L0R) / a_, (v.co.x - dc_) / hb_
                    r_ = math.hypot(pp, qq)
                    if w_ > 0.0 and r_ > 1.0:
                        k_ = 1.0 + (1.0 / r_ - 1.0) * w_
                        v.co.y = cy + sg_ * (L0R + pp * a_ * k_)
                        v.co.x = dc_ + qq * hb_ * k_
                        nr_ += 1
        NE_ = int(float(os.environ.get("K7_N_SH_EASE", "0")))
        we_ = {v.index: sm(0.088, 0.100, abs(v.co.y - cy) / H) * sm(0.63, 0.67, (v.co.z + 2.8) / H) * (1.0 - sm(0.775, 0.79, (v.co.z + 2.8) / H)) for v in selr}
        act_ = [v for v in selr if we_[v.index] > 0.01]
        for _ in range(NE_):
            new = {}
            for v in act_:
                nb = [e.other_vert(v).co for e in v.link_edges]
                if nb:
                    new[v.index] = v.co.lerp(sum(nb, Vector()) / len(nb), 0.5 * we_[v.index])
            for v in act_:
                if v.index in new:
                    v.co = new[v.index]
        print("[king7] pass N: shoulders' sections rounded, vertices", nr_, "eased rounds", NE_, "on", len(act_))
    def _lay_shoulders():  # pass U: as a function, so it can run once more after the arms are eased (K7_U_ARM_REFIT)
        TE_Z = [0.54, 0.55, 0.56, 0.58, 0.60, 0.62, 0.64, 0.66, 0.68, 0.70, 0.71, 0.72, 0.73, 0.74, 0.75, 0.76, 0.77, 0.78]
        TE_O = [0.281, 0.285, 0.287, 0.289, 0.288, 0.284, 0.280, 0.278, 0.279, 0.278, 0.273, 0.267, 0.256, 0.242, 0.231, float(os.environ.get("K7_M_SH76", "0.212")), float(os.environ.get("K7_M_SH77", "0.190")), 0.176]
        # pass N, point 1 (the lead: "narrow shoulders ... T-E: broad square shoulders"): the rows 0.70-0.75 H are raised by K7_N_SH
        # (share of H, whole breadth; in te_k7's frame T-E stands 0.003-0.007 over ours there), so the shoulder's corner is squarer.
        N_SH = float(os.environ.get("K7_N_SH", "0"))
        TE_O = [o_ + N_SH * sm(0.685, 0.71, z_) * (1.0 - sm(0.725, 0.742, z_)) for z_, o_ in zip(TE_Z, TE_O)]
        L0S, ZA, ZB = float(os.environ.get("K7_M_SH_L0", "0.088")), float(os.environ.get("K7_M_SH_Z0", "0.530")), 0.785
        sel = [v for v in bm.verts if ZA < (v.co.z + 2.8) / H < ZB and abs(v.co.y - cy) / H > L0S and (v.co.x - axx) * FDIR < ARM_D0]
        nb = int(round((ZB - ZA) / 0.005)) + 1
        om = [0.0] * nb
        for v in sel:
            i_ = min(nb - 1, int(((v.co.z + 2.8) / H - ZA) / 0.005))
            om[i_] = max(om[i_], abs(v.co.y - cy) / H)
        om = [max(om[max(0, i_ - 1):i_ + 2]) for i_ in range(nb)]

        def te_half(z_):
            for j_ in range(len(TE_Z) - 1):
                if TE_Z[j_] <= z_ <= TE_Z[j_ + 1]:
                    t_ = (z_ - TE_Z[j_]) / (TE_Z[j_ + 1] - TE_Z[j_])
                    return 0.5 * (TE_O[j_] + (TE_O[j_ + 1] - TE_O[j_]) * t_)
            return 0.5 * (TE_O[0] if z_ < TE_Z[0] else TE_O[-1])
        n_ = 0
        for v in sel:
            zl = (v.co.z + 2.8) / H
            d_ = v.co.y - cy
            lat = abs(d_) / H
            f_ = (zl - ZA) / 0.005
            i_ = min(nb - 2, int(f_))
            o_ = om[i_] + (om[i_ + 1] - om[i_]) * min(1.0, f_ - i_)
            if o_ <= L0S + 0.004:
                continue
            t_ = te_half(zl)
            fade = sm(ZA, ZA + 0.02, zl)
            lat_move = lat - (o_ - t_) * sm(L0S, L0S + 0.040, lat)
            lat_scale = L0S + (lat - L0S) * max(0.15, min(float(os.environ.get("K7_N_SH_CLAMP", "1.25")), (t_ - L0S) / (o_ - L0S)))
            b_ = sm(0.70, 0.74, zl)
            lat2 = lat + ((1.0 - b_) * lat_move + b_ * lat_scale - lat) * fade
            v.co.y = cy + math.copysign(lat2 * H, d_)
            n_ += 1
        print("[king7] pass M: shoulders and upper arms laid on T-E's outer edge, vertices", n_, "outer before", [round(x, 3) for x in om[::4]])
    if float(os.environ.get("K7_M_SHOULDER", "0")) > 0.0:
        _lay_shoulders()
    if HIP_K != 1.0:
        for v in bm.verts:
            zl = (v.co.z + 2.8) / H
            if 0.105 < zl < 0.53:
                k = 1.0 + (HIP_K - 1.0) * math.exp(-((zl - 0.40) / 0.10) ** 2) * (1.0 - sm(0.49, 0.53, zl)) * sm(0.105, 0.16, zl)
                v.co.x, v.co.y = axx + (v.co.x - axx) * k, cy + (v.co.y - cy) * k
    # pass N, point 1 (the lead: "narrow like a bottle"). MEASURED in pictures (grey clay in T-E's frame against T-E's crop, both by
    # the picture's own height): ours stood 2 % narrower from the shoulders to the block (0.72 H 0.257 against 0.267, 0.60 H 0.282
    # against 0.288, 0.20 H 0.196 against 0.200, 0.10 H 0.172 against 0.176) while the head's rows held. The mesh's own rows had
    # hidden it: a picture's height takes in the block's near edge and the crown, 1.9 % over the mesh's. K7_N_BROAD: everything
    # under the neck is made broader across by this share (the blades with it), the head stays.
    N_BROAD = float(os.environ.get("K7_N_BROAD", "1.0"))
    if N_BROAD != 1.0:
        for v in bm.verts:
            zl = (v.co.z + 2.8) / H
            lat = abs(v.co.y - cy) / H
            w_ = 1.0 if (lat > 0.078 and zl < 0.845) else 1.0 - sm(0.790, 0.806, zl)
            v.co.y = cy + (v.co.y - cy) * (1.0 + (N_BROAD - 1.0) * w_)
        print("[king7] pass N: broader under the neck", N_BROAD)
    # pass N, the lead's note of 3:59, point a. READ in T-E's crop beside the clay (unmarked pair, by the pictures' own heights): the
    # bare shoulder's upper outline is a ball: 0.762 H at 0.072 H off the mid line (the collar plate's edge), 0.749 at 0.100,
    # 0.7435 at 0.115, 0.733 at 0.128, 0.720 at 0.134, 0.707 at 0.1385. Ours ran level at 0.765 out to 0.100 and fell from there in
    # one straight chamfer (0.720 at 0.128): the square pad. The rows used so far above 0.745 H had taken T-E's blade tips for his
    # shoulders. K7_N_SH_TOP (0..1): each upright column outside the strap is scaled from 0.66 H so that its top lies on T-E's line.
    N_SHT = float(os.environ.get("K7_N_SH_TOP", "0"))
    if N_SHT > 0.0:
        TL = [(0.072, 0.762), (0.100, 0.749), (0.115, 0.7435), (0.128, 0.733), (0.134, 0.720), (0.1385, 0.707), (0.143, 0.672)]
        TDZ = float(os.environ.get("K7_N_SH_TOP_DZ", "0"))

        def t_top(l_):
            if l_ <= TL[0][0]:
                return TL[0][1] + TDZ
            for (l0_, z0_), (l1_, z1_) in zip(TL, TL[1:]):
                if l_ <= l1_:
                    return z0_ + (z1_ - z0_) * (l_ - l0_) / (l1_ - l0_) + TDZ
            return TL[-1][1] + TDZ
        ZB_ = 0.66
        selt = [v for v in bm.verts if ZB_ < (v.co.z + 2.8) / H < 0.80 and abs(v.co.y - cy) / H > 0.070 and (v.co.x - axx) * FDIR < ARM_D0]
        BW_ = 0.006
        nbt = 14
        for sg_ in (-1.0, 1.0):
            side_ = [v for v in selt if (v.co.y - cy) * sg_ > 0.0]
            for _ in range(int(float(os.environ.get("K7_N_SH_TOP_IT", "3")))):  # measured again and laid again: the columns' tops are read in 0.006 H bins
                tops = [0.0] * nbt
                for v in side_:
                    i_ = min(nbt - 1, int((abs(v.co.y - cy) / H - 0.070) / BW_))
                    tops[i_] = max(tops[i_], (v.co.z + 2.8) / H)
                for i_ in range(nbt):  # an empty column takes its neighbour's top
                    if tops[i_] == 0.0:
                        tops[i_] = tops[i_ - 1] if i_ > 0 else 0.0
                for v in side_:
                    lat = abs(v.co.y - cy) / H
                    zl = (v.co.z + 2.8) / H
                    f_ = min(nbt - 1.0, max(0.0, (lat - 0.070) / BW_ - 0.5))
                    i_ = min(nbt - 2, int(f_))
                    tp = tops[i_] + (tops[i_ + 1] - tops[i_]) * min(1.0, f_ - i_)
                    if tp <= ZB_ + 0.01 or zl <= ZB_:
                        continue
                    k_ = (max(ZB_ + 0.004, t_top(lat)) - ZB_) / (tp - ZB_)
                    k_ = 1.0 + (min(1.12, max(0.3, k_)) - 1.0) * N_SHT * sm(0.074, 0.090, lat)
                    v.co.z = (ZB_ + (zl - ZB_) * k_) * H - 2.8
        print("[king7] pass N: shoulders' tops laid on T-E's line", len(selt))
    # pass T, point 4 (the lead: "the upper arms are lumpy, with a notch at the shoulder"). In the clay at the look view's side a pit
    # stood on the shoulder's cap and a spike at its top (the passes that laid the shoulder on T-E's lines each left a seam). The
    # cap and the upper arm, outside the strap and behind the crossing, are eased together once more: K7_T_ARM_EASE rounds.
    T_AE = int(float(os.environ.get("K7_T_ARM_EASE", "0")))
    if T_AE > 0:
        _sel = [v for v in bm.verts if 0.575 < (v.co.z + 2.8) / H < 0.800 and abs(v.co.y - cy) / H > 0.090 and (v.co.x - axx) * FDIR < ARM_D0]
        _w = {v.index: sm(0.090, 0.102, abs(v.co.y - cy) / H) * sm(0.575, 0.61, (v.co.z + 2.8) / H) * (1.0 - sm(0.785, 0.80, (v.co.z + 2.8) / H)) for v in _sel}
        _act = [v for v in _sel if _w[v.index] > 0.01]
        for _ in range(T_AE):
            _new = {}
            for v in _act:
                nb = [e.other_vert(v).co for e in v.link_edges]
                if nb:
                    _new[v.index] = v.co.lerp(sum(nb, Vector()) / len(nb), 0.5 * _w[v.index])
            for v in _act:
                if v.index in _new:
                    v.co = _new[v.index]
        print("[king7] pass T: shoulder's cap and upper arm eased,", T_AE, "rounds on", len(_act), "vertices")
    # pass U, point 4 (the lead: "the upper arms back to T-E's breadth: figure across 0.267 at 0.72 H against your 0.237"): the easing
    # drew the arms in; K7_U_ARM_REFIT 1 lays the shoulders' and upper arms' outer edge on T-E's rows once more after it.
    if os.environ.get("K7_U_ARM_REFIT", "0") == "1":
        _lay_shoulders()
    HEAD_K, SH_K, CHIN_DN = float(os.environ.get("K7_HEAD_K", "1.0")), float(os.environ.get("K7_SH_K", "1.0")), float(os.environ.get("K7_CHIN_DN", "0.0")) * H
    # pass I (lead's note, 8:17 PM): T-E's foot block is rounded with the feet suggested in it; ours stood as a plain drum. On the
    # block's front two low swells (the feet, K7_FEET share of H forward, each 0.042 H off the mid line) with a shallow cleft
    # between them, fading out at the sole and toward the hem; the block's top front edge is eased back (the insteps).
    FEET = float(os.environ.get("K7_FEET", "0.0")) * H
    if FEET > 0.0:
        fb = [v for v in bm.verts if (v.co.z + 2.8) / H < 0.09]
        xf = max((v.co.x - axx) * FDIR for v in fb)
        for v in fb:
            zl = (v.co.z + 2.8) / H
            lat = abs(v.co.y - cy) / H
            d = (v.co.x - axx) * FDIR
            fr = sm(0.25 * xf, 0.85 * xf, d)  # the front only
            pz = sm(0.0, 0.018, zl) * (1.0 - sm(0.045, 0.088, zl))
            swell = math.exp(-((lat - 0.042) / 0.026) ** 2) - float(os.environ.get("K7_FEET_CLEFT", "0.55")) * math.exp(-(lat / 0.011) ** 2) - 0.25
            v.co.x += FDIR * FEET * swell * pz * fr
            v.co.x -= FDIR * 0.6 * FEET * sm(0.045, 0.064, zl) * (1.0 - sm(0.072, 0.089, zl)) * fr  # the insteps: a shallow hollow under the hem (it ends before the block's top, so no step is left there; the first take left one, a dark band in the film close I3)
        print("[king7] pass I: feet suggested in the block", FEET)
    # pass K: the foot block's lowest 0.06 m rounded in (0.072 m at the front, measured in the glb), an undercut over the plinth
    # that read as a block hanging above it. Under K7_BLOCK_SEAT (metres over the sole) each vertex is drawn out from the
    # block's middle to the outline the block has at that height, so its side stands square on the plinth's top.
    SEAT = float(os.environ.get("K7_BLOCK_SEAT", "0"))
    if SEAT > 0.0:
        ring = [v for v in bm.verts if SEAT <= v.co.z + 2.8 < SEAT + 0.012]
        low = [v for v in bm.verts if v.co.z + 2.8 < SEAT]
        if ring and low:
            mx = 0.5 * (min(v.co.x for v in ring) + max(v.co.x for v in ring))
            my = 0.5 * (min(v.co.y for v in ring) + max(v.co.y for v in ring))
            NB = 72
            def bin_(v):
                return int((math.atan2(v.co.y - my, v.co.x - mx) + math.pi) / (2.0 * math.pi) * NB) % NB
            def rad_(v):
                return math.hypot(v.co.x - mx, v.co.y - my)
            R = [0.0] * NB
            for v in ring:
                R[bin_(v)] = max(R[bin_(v)], rad_(v))
            for k_ in range(NB):
                if R[k_] == 0.0:
                    R[k_] = max(R[k_ - 1], R[(k_ + 1) % NB])
            R = [(R[k_ - 1] + R[k_] + R[(k_ + 1) % NB]) / 3.0 for k_ in range(NB)]
            lev = {}
            for v in low:
                key = (int(round((v.co.z + 2.8) / 0.004)), bin_(v))
                lev[key] = max(lev.get(key, 0.0), rad_(v))
            far = 0.0
            for v in low:
                zk, bk = int(round((v.co.z + 2.8) / 0.004)), bin_(v)
                rl = max(lev.get((zk, bk + d_ if bk + d_ < NB else bk + d_ - NB), 0.0) for d_ in (-1, 0, 1))
                if rl <= 1e-6:
                    continue
                k_ = min(1.6, max(1.0, R[bk] / rl)) if rl > 0.6 * R[bk] else 1.0
                if os.environ.get("K7_BLOCK_SEAT_EXACT", "0") == "1" and rl > 0.6 * R[bk]:
                    # pass K: the outline between the bins by its angle (no steps from bin to bin): a vertex on the block's
                    # side goes onto that outline exactly, one inside the sole keeps its share of it
                    fa = (math.atan2(v.co.y - my, v.co.x - mx) + math.pi) / (2.0 * math.pi) * NB - 0.5
                    i0 = int(math.floor(fa)); ta = fa - i0
                    Ri = R[i0 % NB] * (1.0 - ta) + R[(i0 + 1) % NB] * ta
                    rv = rad_(v)
                    k_ = Ri / rv if rv >= 0.93 * rl else min(1.6, max(1.0, Ri / rl))
                    k_ = min(1.6, max(0.85, k_))
                dx, dy = (v.co.x - mx) * (k_ - 1.0), (v.co.y - my) * (k_ - 1.0)
                v.co.x += dx; v.co.y += dy
                far = max(far, math.hypot(dx, dy))
            print("[king7] pass K: foot block seated: its lowest", SEAT, "m drawn out to its own outline;", len(low), "vertices, farthest", round(far, 4), "m")
    # pass M, point 6 (the lead: "a narrow stump with a lumpy lower edge"; T-E's is "a smooth block ... wider at the toes"). The
    # block's outline (its greatest radius about its own middle, by direction and by height) is smoothed along the height and round
    # the block, so the seat's crease at 0.017 H and the lumps go; its lowest 0.006 H rolls under a little. K7_M_BLOCK 1: on.
    if float(os.environ.get("K7_M_BLOCK", "0")) > 0.0:
        ZT = float(os.environ.get("K7_M_BLOCK_TOP", "0.094"))
        blk = [v for v in bm.verts if (v.co.z + 2.8) / H < ZT]
        shank = [v for v in blk if 0.045 < (v.co.z + 2.8) / H < 0.085]
        if blk and shank:
            bx = 0.5 * (min(v.co.x for v in shank) + max(v.co.x for v in shank))
            by = 0.5 * (min(v.co.y for v in shank) + max(v.co.y for v in shank))
            NBB, DZ = 72, 0.004
            NK = int(ZT / DZ) + 2

            def bb_(v):
                return int((math.atan2(v.co.y - by, v.co.x - bx) + math.pi) / (2.0 * math.pi) * NBB) % NBB

            def kk_(v):
                return min(NK - 1, max(0, int(round((v.co.z + 2.8) / H / DZ))))
            ro = [[0.0] * NK for _ in range(NBB)]
            for v in blk:
                b_, k_ = bb_(v), kk_(v)
                ro[b_][k_] = max(ro[b_][k_], math.hypot(v.co.x - bx, v.co.y - by))
            for b_ in range(NBB):  # empty cells take their neighbours'
                for k_ in range(NK):
                    if ro[b_][k_] == 0.0:
                        c_ = [ro[(b_ + d_) % NBB][k2] for d_ in (-1, 0, 1) for k2 in (k_ - 1, k_, k_ + 1) if 0 <= k2 < NK and ro[(b_ + d_) % NBB][k2] > 0.0]
                        ro[b_][k_] = max(c_) if c_ else 0.0
            SG = float(os.environ.get("K7_M_BLOCK_SIG", "3.0"))
            wz = [math.exp(-0.5 * (d_ / SG) ** 2) for d_ in range(-8, 9)]
            wa = [0.25, 0.5, 0.25]
            rs = [[0.0] * NK for _ in range(NBB)]
            for b_ in range(NBB):
                for k_ in range(NK):
                    acc = wsum = 0.0
                    for i_, d_ in enumerate(range(-8, 9)):
                        k2 = min(NK - 1, max(0, k_ + d_))
                        for j_, e_ in enumerate((-1, 0, 1)):
                            r_ = ro[(b_ + e_) % NBB][k2]
                            if r_ > 0.0:
                                acc += wz[i_] * wa[j_] * r_
                                wsum += wz[i_] * wa[j_]
                    rs[b_][k_] = acc / wsum if wsum > 0.0 else ro[b_][k_]
            far = 0.0
            for v in blk:
                zl = (v.co.z + 2.8) / H
                b_, k_ = bb_(v), kk_(v)
                if ro[b_][k_] <= 1e-6:
                    continue
                rv = math.hypot(v.co.x - bx, v.co.y - by)
                tgt = rs[b_][k_] * (1.0 - float(os.environ.get("K7_M_BLOCK_ROLL", "0.035")) * (1.0 - min(1.0, zl / 0.006)) ** 2)
                sc = 1.0 + (tgt / ro[b_][k_] - 1.0) * sm(0.5, 0.9, rv / ro[b_][k_]) * (1.0 - sm(ZT - 0.012, ZT, zl))
                dx, dy = (v.co.x - bx) * (sc - 1.0), (v.co.y - by) * (sc - 1.0)
                v.co.x += dx; v.co.y += dy
                far = max(far, math.hypot(dx, dy))
            print("[king7] pass M: foot block's outline smoothed:", len(blk), "vertices, farthest", round(far, 4), "m")
    # pass J, point 1 (the lead: "a smooth young mannequin"; T-E is gaunt and old). Large planes first, then the lines, as form:
    # the lower face is eased first (the lumps beside the mouth and on his left cheek, the crooked slit of the mouth), then on it
    # a brow ridge, cheekbones, the hollow under them, a square chin; then the lines from the nose's wings past the mouth's
    # corners to the jaw, the lines down the cheeks, a level mouth line with its corners down between a thin upper and a firm
    # lower lip. All as fields over (distance from the mid line, height), in shares of H, moving the skin along the depth.
    FACE_J = float(os.environ.get("K7_FACE_J", "0"))
    if FACE_J > 0.0:
        def ev(n_, d_):
            return float(os.environ.get(n_, d_))
        # the teeth and the tongue (loose pieces behind the lips; they showed through the slit as a crooked line) are taken out
        if ev("K7_FJ_TEETH_OUT", "1") > 0.0:
            def inbox(v):
                return 0.808 < (v.co.z + 2.8) / H < 0.850 and abs(v.co.y - cy) / H < 0.034
            seen, kill = set(), []
            for v0 in bm.verts:
                if v0 in seen or not inbox(v0):
                    continue
                comp, stack, inside = [], [v0], True
                seen.add(v0)
                while stack:
                    a_ = stack.pop()
                    comp.append(a_)
                    if not inbox(a_):
                        inside = False
                    for e in a_.link_edges:
                        b_ = e.other_vert(a_)
                        if b_ not in seen:
                            seen.add(b_)
                            stack.append(b_)
                if inside:
                    kill.extend(comp)
            nf0 = len(bm.faces)
            if kill:
                bmesh.ops.delete(bm, geom=kill, context="VERTS")
                bm.verts.ensure_lookup_table(); bm.verts.index_update(); bm.faces.ensure_lookup_table()
            print("[king7] pass J: loose pieces in the mouth taken out:", len(kill), "verts,", nf0 - len(bm.faces), "faces")
        hv = [v for v in bm.verts if 0.790 < (v.co.z + 2.8) / H < 0.915 and abs(v.co.y - cy) / H < 0.080]
        dd = [(v.co.x - axx) * FDIR for v in hv]
        dmin, dmax = min(dd), max(dd)
        F0, F1 = ev("K7_FJ_F0", "0.38"), ev("K7_FJ_F1", "0.52")
        front = {v.index: sm(F0, F1, ((v.co.x - axx) * FDIR - dmin) / (dmax - dmin)) for v in hv}
        for (la_, z_) in ((0.043, 0.862), (0.040, 0.838), (0.026, 0.815), (0.0, 0.894)):
            near = [((v.co.x - axx) * FDIR - dmin) / (dmax - dmin) for v in hv if abs(abs(v.co.y - cy) / H - la_) < 0.004 and abs((v.co.z + 2.8) / H - z_) < 0.004]
            print("[king7] pass J: face's depth share at", la_, z_, round(max(near), 3) if near else None)

        def eye_out(lat, zl):  # 0 inside the eye's opening, 1 away from it: the eyes stay as they were
            r_ = math.hypot((lat - ev("K7_FJ_EYE_L", "0.0215")) / 0.0150, (zl - ev("K7_FJ_EYE_Z", "0.8755")) / 0.0066)
            return sm(0.90, 1.20, r_)

        # his left half of the lower face (it was lumpy and streaked, the mouth's corner crooked) takes the right half's shape
        MIR = ev("K7_FJ_MIRROR", "0")  # tried and taken back: the mesh is already alike on both sides to 1 mm (measured); it tore the mouth
        if MIR != 0.0:
            from mathutils import kdtree
            sgn = -1.0 if MIR > 0 else 1.0  # the side that is made over
            bm.normal_update()
            good = [v for v in hv if (v.co.y - cy) * sgn < 0.0 and front[v.index] > 0.0 and v.normal.x * FDIR > 0.3]
            kd = kdtree.KDTree(len(good))
            for i_, v in enumerate(good):
                kd.insert(Vector((0.0, 2.0 * cy - v.co.y, v.co.z)), i_)
            kd.balance()
            nm, far = 0, 0.0
            newp = {}
            for v in hv:
                if (v.co.y - cy) * sgn <= 0.0 or front[v.index] <= 0.0 or v.normal.x * FDIR <= 0.3:
                    continue
                zl, lat = (v.co.z + 2.8) / H, abs(v.co.y - cy) / H
                w_ = sm(0.797, 0.806, zl) * (1.0 - sm(0.860, 0.868, zl)) * (1.0 - sm(0.058, 0.066, lat)) * front[v.index] * abs(MIR)
                if w_ <= 0.0:
                    continue
                hits = kd.find_n(Vector((0.0, v.co.y, v.co.z)), 4)  # depth only, from the four nearest of the other side
                ws_ = [1.0 / (d_ + 1e-4) ** 2 for (_c, _i, d_) in hits]
                xg = sum(w2_ * good[i2_].co.x for w2_, (_c, i2_, _d) in zip(ws_, hits)) / sum(ws_)
                far = max(far, abs(xg - v.co.x))
                newp[v.index] = v.co.x + (xg - v.co.x) * w_
                nm += 1
            for v in hv:
                if v.index in newp:
                    v.co.x = newp[v.index]
            print("[king7] pass J: face: his left half made over from the right:", nm, "verts, farthest", round(far, 4), "m")

        def ease(its, wfn):
            ws = {v.index: wfn(v) * front[v.index] for v in hv}
            act = [v for v in hv if ws[v.index] > 0.01]
            for _ in range(its):
                new = {}
                for v in act:
                    nb = [e.other_vert(v).co for e in v.link_edges]
                    if nb:
                        avg = sum(nb, Vector()) / len(nb)
                        new[v.index] = v.co.lerp(avg, 0.5 * ws[v.index])
                for v in act:
                    if v.index in new:
                        v.co = new[v.index]
            return len(act)

        def w_low(v):
            zl, lat = (v.co.z + 2.8) / H, abs(v.co.y - cy) / H
            nose = (1.0 - sm(0.015, 0.020, lat)) * sm(0.836, 0.842, zl)
            lips = (1.0 - sm(0.024, 0.030, lat)) * sm(0.819, 0.823, zl) * (1.0 - sm(0.838, 0.842, zl))
            return sm(0.797, 0.805, zl) * (1.0 - sm(0.846, 0.856, zl)) * (1.0 - sm(0.056, 0.066, lat)) * (1.0 - nose) * (1.0 - lips)

        def w_mouth(v):
            zl, lat = (v.co.z + 2.8) / H, abs(v.co.y - cy) / H
            return sm(0.820, 0.824, zl) * (1.0 - sm(0.836, 0.840, zl)) * (1.0 - sm(0.024, 0.029, lat))

        n1 = ease(int(ev("K7_FJ_EASE", "10")), w_low)
        n2 = ease(int(ev("K7_FJ_EASE_M", "0")), w_mouth)
        # finer skin where the lines go (the face's front only): each edge there is cut once
        if ev("K7_FJ_CUT", "1") > 0.0:
            bm.normal_update()
            hs = set(v for v in hv if front[v.index] > 0.0 and 0.797 < (v.co.z + 2.8) / H < 0.909 and abs(v.co.y - cy) / H < 0.066
                     and v.normal.x * FDIR > 0.05 and eye_out(abs(v.co.y - cy) / H, (v.co.z + 2.8) / H) > 0.5)
            ed = [e for e in bm.edges if e.verts[0] in hs and e.verts[1] in hs]
            ed = [e for e in ed if e.calc_length() > ev("K7_FJ_CUT_MIN", "0.0045")]
            nv0, nf0 = len(bm.verts), len(bm.faces)
            bmesh.ops.subdivide_edges(bm, edges=ed, cuts=1, use_grid_fill=True, smooth=0.0)
            bm.verts.ensure_lookup_table(); bm.verts.index_update(); bm.faces.ensure_lookup_table()
            hv = [v for v in bm.verts if 0.790 < (v.co.z + 2.8) / H < 0.915 and abs(v.co.y - cy) / H < 0.080]
            front = {v.index: sm(F0, F1, ((v.co.x - axx) * FDIR - dmin) / (dmax - dmin)) for v in hv}
            print("[king7] pass J: face cut finer: verts", nv0, "->", len(bm.verts), "faces", nf0, "->", len(bm.faces))
        # the mouth is closed to one line (it stood open as a crooked slit): the lips' edges are drawn in height to the line
        MZ = ev("K7_FJ_MOUTH_Z", "0.8306")
        if MZ <= 0.0:  # the lips' own seam: the mid line's deepest point between the lips
            mid = [(((v.co.x - axx) * FDIR), (v.co.z + 2.8) / H) for v in hv if abs(v.co.y - cy) / H < 0.003 and front[v.index] > 0.5 and 0.8285 < (v.co.z + 2.8) / H < 0.838]
            MZ = min(mid)[1] if mid else 0.8333
        print("[king7] pass J: the mouth's line at", round(MZ, 4))
        MDN = ev("K7_FJ_MOUTH_DN", "0.0042")
        MCL = ev("K7_FJ_MOUTH_CLOSE", "0.85")
        MW_ = ev("K7_FJ_MOUTH_W", "0.0235")  # the mouth's half breadth (share of H)
        zz = [((v.co.z + 2.8) / H) for v in hv if abs(v.co.y - cy) / H < 0.004 and front[v.index] > 0.5 and 0.822 < (v.co.z + 2.8) / H < 0.840]
        print("[king7] pass J: mid-line heights near the mouth", [round(z, 4) for z in sorted(zz)][:40])
        if MCL > 0.0:
            for v in hv:
                zl, lat = (v.co.z + 2.8) / H, abs(v.co.y - cy) / H
                if lat > MW_ + 0.0065:
                    continue
                zm = MZ - MDN * (lat / MW_) ** 2
                k = MCL * (1.0 - sm(0.0015, 0.0075, abs(zl - zm))) * (1.0 - sm(MW_ + 0.0005, MW_ + 0.0065, lat))
                if k > 0.0:
                    v.co.z = (zm + (zl - zm) * (1.0 - k)) * H - 2.8
        # pass K, point 1: the mouth's corners stood as tabs (the lips' own corners, half closed): they are eased flat into the
        # cheek, and the mouth's line then runs wider over them (K7_FJ_MOUTH_W, its half breadth)
        if ev("K7_FJ_EASE_C", "0") > 0.0:
            def w_corner(v):
                zl, lat = (v.co.z + 2.8) / H, abs(v.co.y - cy) / H
                return sm(0.015, 0.020, lat) * (1.0 - sm(0.034, 0.040, lat)) * sm(0.816, 0.821, zl) * (1.0 - sm(0.840, 0.845, zl))
            print("[king7] pass K: face: mouth's corners eased", ease(int(ev("K7_FJ_EASE_C", "0")), w_corner))
        # pass K, point 1: a longer nose (T-E): its tip and base come down, the bridge stretches
        NDN = ev("K7_FJ_NOSE_DN", "0")
        if NDN > 0.0:
            for v in hv:
                zl, lat = (v.co.z + 2.8) / H, abs(v.co.y - cy) / H
                w_ = (1.0 - sm(0.014, 0.023, lat)) * sm(0.8325, 0.8385, zl) * (1.0 - sm(0.850, 0.868, zl)) * front[v.index]
                if w_ > 0.0:
                    v.co.z -= NDN * H * w_

        # pass P, point 2 (the lead: "thin the nose's bridge and wings"): the nose's own vertices are drawn toward the mid line
        # (K7_P_NOSE_THIN = the share taken off its half breadth at the mid; nothing moves at 0.026 H aside or outside the heights
        # K7_P_NOSE_Z0..Z1, so the eyes' inner corners and the cheeks keep their place)
        NTH = ev("K7_P_NOSE_THIN", "0")
        if NTH > 0.0:
            nnt = 0
            for v in hv:
                zl, lat = (v.co.z + 2.8) / H, abs(v.co.y - cy) / H
                w_ = (1.0 - sm(0.010, 0.026, lat)) * sm(ev("K7_P_NOSE_Z0", "0.834"), ev("K7_P_NOSE_Z0", "0.834") + 0.006, zl) * (1.0 - sm(ev("K7_P_NOSE_Z1", "0.866"), ev("K7_P_NOSE_Z1", "0.866") + 0.010, zl)) * front[v.index]
                if w_ > 0.0:
                    v.co.y = cy + (v.co.y - cy) * (1.0 - NTH * w_)
                    nnt += 1
            print("[king7] pass P: nose thinned on", nnt, "vertices")

        def seg_d(lat, zl, pts):
            best = 1e9
            for (a0, z0_), (a1, z1_) in zip(pts, pts[1:]):
                ux, uz = a1 - a0, z1_ - z0_
                t = max(0.0, min(1.0, ((lat - a0) * ux + (zl - z0_) * uz) / (ux * ux + uz * uz)))
                best = min(best, math.hypot(lat - a0 - t * ux, zl - z0_ - t * uz))
            return best

        def g(x, c, s_):
            return math.exp(-((x - c) / s_) ** 2)

        BROW, CHB, HOL, CHIN = ev("K7_FJ_BROW", "0.0075"), ev("K7_FJ_CHEEKBONE", "0.0050"), ev("K7_FJ_HOLLOW", "0.0070"), ev("K7_FJ_CHIN", "0.0040")
        NL, CL, ML = ev("K7_FJ_NL", "0.0062"), ev("K7_FJ_CL", "0.0035"), ev("K7_FJ_MOUTH", "0.0022")
        LID, FROWN, BAGJ = ev("K7_FJ_LID", "0.0020"), ev("K7_FJ_FROWN", "0.0018"), ev("K7_FJ_BAG", "0.0016")
        NL_P = ((0.0135, 0.8520), (0.0215, 0.840), (0.0285, 0.826), (0.0305, 0.812), (0.0290, 0.802))
        CL_P = ((0.0380, 0.864), (0.0445, 0.848), (0.0460, 0.830), (0.0420, 0.812))
        BG_P = ((0.0120, 0.8715), (0.0260, 0.8690), (0.0400, 0.8725))
        n3 = 0
        for v in hv:
            f_ = front[v.index]
            if f_ <= 0.0:
                continue
            zl, lat = (v.co.z + 2.8) / H, abs(v.co.y - cy) / H
            mv = 0.0
            # planes
            bz = ev("K7_FJ_BROW_Z", "0.8885") - 0.0030 * sm(0.026, 0.050, lat)  # the brow falls to its outer end
            mv += BROW * g(zl, bz, ev("K7_O_BROW_S", "0.0036")) * (1.0 - sm(0.046, 0.060, lat)) * (0.70 + 0.30 * sm(0.006, 0.020, lat))
            mv -= FROWN * g(lat, 0.0050, 0.0016) * sm(0.884, 0.888, zl) * (1.0 - sm(0.896, 0.902, zl))  # two lines between the brows
            # pass S: the upper lid's fold was one level bar over each eye (the lead: "one straight heavy brow"); T-E's follows the
            # eye as an arch. K7_S_LID_ARCH (share of H): how far the fold's two ends lie under its middle (0: the level bar).
            _la = ev("K7_S_LID_ARCH", "0") * min(1.6, ((lat - ev("K7_FJ_EYE_L", "0.0215")) / 0.0135) ** 2)
            mv += LID * g(zl, ev("K7_FJ_LID_Z", "0.8825") - _la, 0.0016) * sm(0.010 - 0.004 * (ev("K7_S_LID_ARCH", "0") > 0.0), 0.016 - 0.004 * (ev("K7_S_LID_ARCH", "0") > 0.0), lat) * (1.0 - sm(0.038, 0.044, lat))  # heavy upper lids
            # pass S, K7_S_LIPDENT (share of H): the hollow under the lower lip (T-E's lower lip is full over a deep dent)
            mv -= ev("K7_S_LIPDENT", "0") * g(zl, MZ - 0.0105, 0.0032) * (1.0 - sm(0.010, 0.020, lat))
            mv -= BAGJ * math.exp(-(seg_d(lat, zl, BG_P) / 0.0020) ** 2)  # the line under each eye
            mv += CHB * g(zl, 0.862, 0.0070) * g(lat, 0.045, 0.012)
            mv -= HOL * g(zl, 0.836, 0.0120) * g(lat, 0.038, 0.0100)
            mv += CHIN * g(zl, 0.8065, 0.0060) * g(lat, 0.019, 0.0085)  # the chin's two front corners: a square chin
            mv -= 0.5 * CHIN * g(zl, 0.8195, 0.0040) * (1.0 - sm(0.016, 0.026, lat))  # the dent between the lower lip and the chin
            # lines
            mv -= NL * math.exp(-(seg_d(lat, zl, NL_P) / ev("K7_FJ_NL_W", "0.0027")) ** 2)
            mv -= CL * math.exp(-(seg_d(lat, zl, CL_P) / 0.0032) ** 2)
            zm = MZ - MDN * (lat / MW_) ** 2  # the mouth's line, its corners down
            mw = 1.0 - sm(MW_ - ev("K7_V_MOUTH_FADE", "0.0025"), MW_ + 0.0025, lat)  # pass V: K7_V_MOUTH_FADE (share of H): from how far inside its end the mouth's line runs out (soft corners)
            mv -= ML * g(zl, zm, 0.0017) * mw
            mv += ev("K7_FJ_ULIP", "0.8") * ML * g(zl, zm + 0.0036, 0.0026) * mw * (1.0 - sm(0.013 * MW_ / 0.0235, 0.023 * MW_ / 0.0235, lat))  # the upper lip stands over the lower
            mv += ev("K7_FJ_LLIP", "0.5") * ML * g(zl, zm - 0.0048, 0.0030) * mw * (1.0 - sm(0.010 * MW_ / 0.0235, 0.021 * MW_ / 0.0235, lat))  # a firm lower lip
            if mv != 0.0:
                v.co.x += FDIR * FACE_J * mv * H * f_ * eye_out(lat, zl)
                n3 += 1
        # pass L, point 1 (the lead: "nose and chin jut, the mouth lies back"): the face's large planes along the mid line, as broad
        # soft fields of depth (measured by profile.py on the mesh): the lips' plane comes forward, the chin goes back under them, the
        # nose's tip goes back; each a wide bell over height and over the distance from the mid line, so no line or lump is made
        P_LIP, P_CHIN, P_NOSE, P_BROW = ev("K7_FJ_PROF_LIP", "0"), ev("K7_FJ_PROF_CHIN", "0"), ev("K7_FJ_PROF_NOSE", "0"), ev("K7_FJ_PROF_BROW", "0")
        if P_LIP != 0.0 or P_CHIN != 0.0 or P_NOSE != 0.0 or P_BROW != 0.0:
            npf = 0
            for v in hv:
                f_ = front[v.index]
                if f_ <= 0.0:
                    continue
                zl, lat = (v.co.z + 2.8) / H, abs(v.co.y - cy) / H
                mv = P_LIP * g(zl, ev("K7_FJ_PROF_LIP_Z", "0.829"), 0.0095) * g(lat, 0.0, 0.030)
                mv -= P_CHIN * g(zl, 0.805, 0.0075) * g(lat, 0.0, 0.026)
                mv -= P_NOSE * g(zl, 0.845, 0.0075) * g(lat, 0.0, 0.0125)
                mv -= P_BROW * g(zl, 0.889, 0.0060) * g(lat, 0.0, 0.050)
                if mv != 0.0:
                    v.co.x += FDIR * mv * H * f_
                    npf += 1
            print("[king7] pass L: face's large planes along the mid line moved on", npf, "vertices")
        C_DN = ev("K7_FJ_CHIN_DN", "0")  # pass L: T-E's chin is longer under the mouth (mouth to the chin's lower edge 0.030 H read, ours 0.026): the chin's front is drawn down
        if C_DN > 0.0:
            ncd = 0
            for v in hv:
                f_ = front[v.index]
                zl, lat = (v.co.z + 2.8) / H, abs(v.co.y - cy) / H
                if f_ <= 0.0:
                    continue
                w_ = (1.0 - sm(ev("K7_FJ_CHIN_DN_T0", "0.816"), ev("K7_FJ_CHIN_DN_T1", "0.832"), zl)) * sm(ev("K7_FJ_CHIN_DN_Z0", "0.790"), ev("K7_FJ_CHIN_DN_Z1", "0.806"), zl) * (1.0 - sm(ev("K7_FJ_CHIN_DN_L0", "0.024"), ev("K7_FJ_CHIN_DN_L1", "0.046"), lat)) * f_  # under the chin the neck's front gives way step by step (it streaked)
                if w_ > 0.0:
                    v.co.z -= C_DN * H * w_
                    ncd += 1
            print("[king7] pass L: chin drawn down", C_DN, "on", ncd, "vertices")
        # pass O, step 1 (the lead: "open eyes: carved lids over hollow sockets under a strong brow"; ours were shut, proud lumps).
        # Each eye's opening is carved as a hollow: inside a lens-shaped outline (half breadth K7_O_EYE_A, half height K7_O_EYE_B of H
        # about K7_FJ_EYE_L, K7_FJ_EYE_Z) every vertex is first laid back onto the plane of the skin round the eye, then sunk by up
        # to K7_O_EYE_HOLE of H; over the opening a lid's edge stands proud by K7_O_EYE_LID.
        E_HOLE = ev("K7_O_EYE_HOLE", "0")
        if E_HOLE > 0.0:
            EA, EB, EL_, EZ_ = ev("K7_O_EYE_A", "0.0135"), ev("K7_O_EYE_B", "0.0046"), ev("K7_FJ_EYE_L", "0.0215"), ev("K7_FJ_EYE_Z", "0.8755")
            E_LID = ev("K7_O_EYE_LID", "0.0015")
            Q_BALL, Q_BALL_R, Q_FWD = ev("K7_Q_EYE_BALL", "0"), ev("K7_Q_EYE_BALL_R", "0.85"), ev("K7_Q_EYE_FWD", "0")
            V_EYE = ev("K7_V_EYE", "0")
            V_FLAT = ev("K7_V_EYE_FLAT", "0")
            _vplane = {}
            def v_pl(c_, lat, zl):  # pass V: the eye's plane; with K7_V_EYE_CURVE 1 it bends across with the skin (one more term)
                return float(c_[0] + c_[1] * (lat - EL_) + c_[2] * (zl - EZ_) + (c_[3] * (lat - EL_) ** 2 if len(c_) > 3 else 0.0))
            def v_eye_tgt(c_, lat, zl):  # pass V: the eye's own surface at a place inside the opening (metres before the axis)
                r_ = e_r(lat, zl)
                _u = (lat - EL_) / EA
                _t = max(-1.0, min(1.0, (zl - EZ_) / max(1e-6, EB * (1.0 - min(0.999, _u * _u)))))
                _edge = 1.0 - sm(ev("K7_V_EYE_EDGE", "0.70"), 1.0, r_)
                _low = ev("K7_V_EYE_LOW", "0.45")
                return v_pl(c_, lat, zl) - V_EYE * H * _edge * (_low + (1.0 - _low) * 0.5 * (_t + 1.0)) + ev("K7_V_EYE_BALL", "0") * H * _edge * (1.0 - min(1.0, _u * _u)) * (1.0 - 0.5 * _t * _t)
            def e_r(lat, zl):
                return abs(zl - EZ_) / EB + ((lat - EL_) / EA) ** 2
            neye = 0
            for sgn in (-1.0, 1.0):
                side = [v for v in hv if (v.co.y - cy) * sgn > 0.0 and front[v.index] > 0.0]
                ring = sorted((v.co.x - axx) * FDIR for v in side if 1.25 < e_r(abs(v.co.y - cy) / H, (v.co.z + 2.8) / H) < 1.9)
                if not ring:
                    continue
                fsk = ring[len(ring) // 2]
                # pass V: the eye's plane follows the skin's turn round the eye (a level plane stood proud of the temple at the eye's
                # outer corner and fell off in a cliff there: a dark sliver in clay). Least squares through the skin round the opening.
                if V_EYE > 0.0:
                    _rp = np.array([[abs(v.co.y - cy) / H, (v.co.z + 2.8) / H, (v.co.x - axx) * FDIR] for v in side if 1.15 < e_r(abs(v.co.y - cy) / H, (v.co.z + 2.8) / H) < 2.0])
                    _rp = _rp[_rp[:, 2] > fsk - 0.012 * H]
                    for _ in range(3):
                        _M = np.c_[np.ones(len(_rp)), _rp[:, 0] - EL_, _rp[:, 1] - EZ_]
                        if ev("K7_V_EYE_CURVE", "0") > 0.0:  # take 13 on: the skin falls away toward the temple; a flat plane stood proud at the outer corner
                            _M = np.c_[_M, (_rp[:, 0] - EL_) ** 2]
                        _c = np.linalg.lstsq(_M, _rp[:, 2], rcond=None)[0]
                        _rp = _rp[(_rp[:, 2] - _M @ _c) > -0.003 * H]
                    _vplane[sgn] = _c
                    print("[king7] pass V: eye's plane (m; per H beside; per H up)", sgn, [round(float(x), 4) for x in _c], "from", len(_rp), "vertices; level plane was", round(fsk, 4))
                for v in side:
                    zl, lat = (v.co.z + 2.8) / H, abs(v.co.y - cy) / H
                    r_ = e_r(lat, zl)
                    if r_ >= 1.6:
                        continue
                    fw = (v.co.x - axx) * FDIR
                    if fw < fsk - 0.02 * H:
                        continue
                    if r_ < 1.0:
                        fw2 = min(fw, fsk) * (1.0 - sm(0.80, 1.0, r_)) + fw * sm(0.80, 1.0, r_) - E_HOLE * H * (1.0 - sm(0.35, 1.0, r_))
                        # pass Q, point C (the lead: "the eyes as form, lids and a ball that catches light, so that they do not read
                        # as holes"): a ball stands in the opening, its crest K7_Q_EYE_BALL of H before the hollow's floor, falling
                        # to nothing at K7_Q_EYE_BALL_R of the opening's outline, so a groove is left between ball and lids.
                        if Q_BALL > 0.0:
                            fw2 += Q_BALL * H * max(0.0, 1.0 - (r_ / Q_BALL_R) ** 2) ** 0.5
                        # pass S (the lead, 11:40: "T-E's are closed lids, smooth and full, with one lid line"): one groove across the
                        # full lid, K7_S_LIDLINE of H deep, hanging K7_S_LIDLINE_Z of the opening's half height under its corners
                        if ev("K7_S_LIDLINE", "0") > 0.0:
                            _u2 = min(1.0, ((lat - EL_) / EA) ** 2)
                            _dl = (zl - (EZ_ - ev("K7_S_LIDLINE_Z", "0.5") * EB * (1.0 - _u2))) / ev("K7_S_LIDLINE_S", "0.0008")
                            fw2 -= ev("K7_S_LIDLINE", "0") * H * math.exp(-_dl * _dl) * (1.0 - sm(0.75, 1.0, r_))
                        # pass V (the lead, Dec 5 2026, 21:11: "shape one open eye plane instead of stacked rings"): K7_V_EYE (share of
                        # H) replaces the hollow, the ball and the lid line inside the opening by ONE plane: the eye's own surface, set
                        # back from the skin's plane by K7_V_EYE under the upper lid and by K7_V_EYE_LOW times that over the lower lid,
                        # gently full across (K7_V_EYE_BALL), meeting the lids in one step (from K7_V_EYE_EDGE of the outline outward).
                        if V_EYE > 0.0:
                            _u = (lat - EL_) / EA
                            _t = max(-1.0, min(1.0, (zl - EZ_) / max(1e-6, EB * (1.0 - _u * _u))))
                            _edge = 1.0 - sm(ev("K7_V_EYE_EDGE", "0.70"), 1.0, r_)
                            _low = ev("K7_V_EYE_LOW", "0.45")
                            _pl = v_pl(_c, lat, zl)
                            if fw < _pl - 0.006 * H:
                                fw2 = fw - V_EYE * H  # the lid's inner pocket (the base's second layer) stays behind the plane
                            elif V_FLAT > 0.0:
                                fw2 = v_eye_tgt(_c, lat, zl)  # pass V, take 9 on: the lids' own unevenness left out (see K7_V_EYE_FLAT)
                            else:
                                fw2 = _pl * _edge + fw * (1.0 - _edge) - V_EYE * H * _edge * (_low + (1.0 - _low) * 0.5 * (_t + 1.0)) + ev("K7_V_EYE_BALL", "0") * H * _edge * (1.0 - _u * _u) * (1.0 - 0.5 * _t * _t)
                    else:
                        fw2 = fw + E_LID * H * (1.0 - sm(1.0, 1.6, r_)) * (1.0 if zl > EZ_ else 0.35)
                        # pass V, take 9 on: K7_V_EYE_FLAT (share of the outline, 0 off): the lids from the outline out to 1 + that
                        # are laid onto the eye's plane, fading into the skin as it stands, so the step at the outline is drawn by
                        # the outline alone and not by the base's lid loops (they stood as ragged wrinkles at the upper edge).
                        if V_EYE > 0.0 and V_FLAT > 0.0 and r_ < 1.0 + V_FLAT:
                            _pl = v_pl(_c, lat, zl)
                            if fw > _pl - 0.006 * H:
                                _s = sm(1.0, 1.0 + V_FLAT, r_)
                                fw2 = (_pl + E_LID * H * (1.0 if zl > EZ_ else 0.35)) * (1.0 - _s) + fw2 * _s
                        # pass S: T-E's lid has a crease above it: one shallow groove round the upper outline, K7_S_LIDCREASE of H deep
                        if ev("K7_S_LIDCREASE", "0") > 0.0 and zl > EZ_:
                            fw2 -= ev("K7_S_LIDCREASE", "0") * H * math.exp(-((r_ - 1.28) / 0.11) ** 2)
                    # pass Q: the whole eye, lids and ball, set forward by K7_Q_EYE_FWD of H (the brow's overhang past it lower)
                    fw2 += Q_FWD * H * (1.0 - sm(1.10, 1.6, r_))
                    v.co.x = axx + FDIR * fw2
                    neye += 1
            print("[king7] pass O: eyes carved hollow", E_HOLE, "on", neye, "vertices")
            # pass V: the base's lids are the mouth of a pocket (a second layer 0.010 to 0.017 H behind the skin: eyecheck.py). Where
            # the lids' edges do not meet, most at the outer corner, the pocket's dark inside showed as a sliver in clay. With
            # K7_V_EYE_BAG 1 every vertex of the eye that lies more than 0.004 H behind the front-most surface near it (within
            # K7_V_EYE_BAG_R of H in breadth and height) is brought up to just behind that surface (the pocket pressed flat, its
            # layers kept in their order), so the opening is closed by the pocket's own back wall.
            if ev("K7_V_EYE_BAG", "0") > 0.0:
                _br, nbag = ev("K7_V_EYE_BAG_R", "0.002"), 0
                _pk = set()
                for sgn in (-1.0, 1.0):
                    bv = [v for v in hv if (v.co.y - cy) * sgn > 0.0 and front[v.index] > 0.0 and e_r(abs(v.co.y - cy) / H, (v.co.z + 2.8) / H) < 2.4]
                    if len(bv) < 8:
                        continue
                    B_ = np.array([[abs(v.co.y - cy) / H, (v.co.z + 2.8) / H, (v.co.x - axx) * FDIR] for v in bv])
                    d2_ = (B_[:, None, 0] - B_[None, :, 0]) ** 2 + (B_[:, None, 1] - B_[None, :, 1]) ** 2
                    lmax = np.where(d2_ < _br * _br, B_[None, :, 2], -1e9).max(1)
                    for v, b_, m_ in zip(bv, B_, lmax):
                        rr_ = e_r(b_[0], b_[1])
                        if rr_ >= 1.9:
                            continue
                        # inside the opening the eye's own plane lies behind the lids: there the pocket goes behind whichever is deeper
                        ref_ = min(float(m_), v_eye_tgt(_vplane[sgn], b_[0], b_[1])) if (rr_ < 1.0 and sgn in _vplane) else float(m_)
                        if b_[2] < ref_ - 0.003 * H:
                            v.co.x = axx + FDIR * (ref_ - ev("K7_V_EYE_BAG_OFF", "0.0006") * H - 0.05 * (ref_ - float(b_[2])))
                            nbag += 1
                            _pk.add(v.index)
                print("[king7] pass V: eyes' pockets pressed flat behind the skin on", nbag, "vertices")
            # pass V, take 9 on: K7_V_EYE_DEASE times the eye's depth alone is eased (each vertex's depth toward the mean of its
            # neighbours'; breadth and height stay, so the outline does not shrink), whole inside 1.2 of the outline, none past 1.5
            V_DE = int(ev("K7_V_EYE_DEASE", "0"))
            if V_DE > 0:
                _dr = ev("K7_V_EYE_DEASE_R", "1.2")  # take 15 on: the base's lid fold lies out to 1.9 of the outline below; the ease must reach it
                dv_ = [v for v in hv if front[v.index] > 0.0 and e_r(abs(v.co.y - cy) / H, (v.co.z + 2.8) / H) < _dr + 0.3]
                wd_ = {v.index: 1.0 - sm(_dr, _dr + 0.3, e_r(abs(v.co.y - cy) / H, (v.co.z + 2.8) / H)) for v in dv_}
                for _ in range(V_DE):
                    nx_ = {}
                    for v in dv_:
                        nb = [e.other_vert(v).co.x for e in v.link_edges]
                        if nb:
                            nx_[v.index] = v.co.x + 0.5 * wd_[v.index] * (sum(nb) / len(nb) - v.co.x)
                    for v in dv_:
                        if v.index in nx_:
                            v.co.x = nx_[v.index]
                print("[king7] pass V: eyes' depth eased", len(dv_), V_DE)
                # take 15 on: after the ease no pressed pocket vertex may stand before the skin over it (it would show its back)
                if ev("K7_V_EYE_BAG", "0") > 0.0 and _pk:
                    _br2, _off, nclamp = ev("K7_V_EYE_BAG_R", "0.002"), ev("K7_V_EYE_BAG_OFF", "0.0006") * H, 0
                    for sgn in (-1.0, 1.0):
                        bv = [v for v in hv if (v.co.y - cy) * sgn > 0.0 and front[v.index] > 0.0 and e_r(abs(v.co.y - cy) / H, (v.co.z + 2.8) / H) < 2.6]
                        if len(bv) < 8:
                            continue
                        B_ = np.array([[abs(v.co.y - cy) / H, (v.co.z + 2.8) / H, (v.co.x - axx) * FDIR] for v in bv])
                        isp = np.array([v.index in _pk for v in bv])
                        d2_ = (B_[:, None, 0] - B_[None, :, 0]) ** 2 + (B_[:, None, 1] - B_[None, :, 1]) ** 2
                        lmax = np.where((d2_ < _br2 * _br2) & (~isp)[None, :], B_[None, :, 2], -1e9).max(1)
                        for v, b_, m_, p_ in zip(bv, B_, lmax, isp):
                            if p_ and m_ > -1e8 and b_[2] > m_ - _off:
                                v.co.x = axx + FDIR * (float(m_) - _off); nclamp += 1
                    print("[king7] pass V: pocket vertices set back behind the skin after the ease", nclamp)
            # take 17 on: the pressed pocket lies folded under the lids. At the fold's edge a smooth vertex normal is the mean of a
            # face turned to the front and one turned away, so the visible face beside the fold was shaded dark (thin dark arcs in
            # clay at the upper inner and lower outer edge, though by eyevis.py no back shows and no cliff stands there). With
            # K7_V_EYE_SHARP 1 every edge of the eye between a face turned to the front and one turned away is a sharp edge.
            if ev("K7_V_EYE_SHARP", "0") > 0.0:
                bm.normal_update()
                es_, nsh = set(), 0
                for v in hv:
                    if front[v.index] > 0.0 and e_r(abs(v.co.y - cy) / H, (v.co.z + 2.8) / H) < 2.8:
                        es_.update(v.link_edges)
                for e in es_:
                    lf_ = e.link_faces
                    if len(lf_) == 2 and (((lf_[0].normal.x * FDIR > 0.0) != (lf_[1].normal.x * FDIR > 0.0)) or lf_[0].normal.dot(lf_[1].normal) < -0.2):
                        e.smooth = False
                        nsh += 1
                print("[king7] pass V: eyes' fold edges made sharp", nsh, "of", len(es_))
            EYE_EASE = int(ev("K7_O_EYE_EASE", "0"))  # the carved opening's edge eased (it stood ragged on the base's lid loops)
            if EYE_EASE > 0:
                ev_ = [v for v in hv if front[v.index] > 0.0 and e_r(abs(v.co.y - cy) / H, (v.co.z + 2.8) / H) < 2.2]
                we_ = {v.index: 1.0 - sm(1.5, 2.2, e_r(abs(v.co.y - cy) / H, (v.co.z + 2.8) / H)) for v in ev_}
                for _ in range(EYE_EASE):
                    new_ = {}
                    for v in ev_:
                        nb = [e.other_vert(v).co for e in v.link_edges]
                        if nb:
                            new_[v.index] = v.co.lerp(sum(nb, Vector()) / len(nb), 0.5 * we_[v.index])
                    for v in ev_:
                        if v.index in new_:
                            v.co = new_[v.index]
                print("[king7] pass O: eyes eased", len(ev_), EYE_EASE)
        if ev("K7_FJ_EASE_POST", "0") > 0.0:  # pass J: in gold the cheeks' fine creases read as streaks: the cheeks are eased once more after the lines
            PT_ = ev("K7_FJ_EASE_POST_TOP", "0.860")  # pass K: the eased field's upper edge, by env (the fold from the nose's root down the cheek)
            def w_post(v):
                zl, lat = (v.co.z + 2.8) / H, abs(v.co.y - cy) / H
                nose = (1.0 - sm(0.015, 0.020, lat)) * sm(0.836, 0.842, zl)
                lips = (1.0 - sm(0.024, 0.030, lat)) * sm(0.819, 0.823, zl) * (1.0 - sm(0.838, 0.842, zl))
                return sm(0.797, 0.805, zl) * (1.0 - sm(PT_, PT_ + 0.008, zl)) * (1.0 - sm(0.056, 0.066, lat)) * (1.0 - nose) * (1.0 - lips)
            print("[king7] pass J: face: cheeks eased after the lines", ease(int(ev("K7_FJ_EASE_POST", "0")), w_post))
        if ev("K7_FJ_BEAUTY", "0") > 0.0:  # the triangles' diagonals are laid anew on the face's front (they streaked one cheek)
            fs = [f_ for f_ in bm.faces if all(v.index in front and front[v.index] > 0.0 for v in f_.verts)]
            es = list(set(e for f_ in fs for e in f_.edges if len(e.link_faces) == 2 and all(lf in set(fs) for lf in e.link_faces))) if len(fs) < 1 else None
            fset = set(fs)
            es = [e for e in set(e for f_ in fs for e in f_.edges) if len(e.link_faces) == 2 and e.link_faces[0] in fset and e.link_faces[1] in fset]
            bmesh.ops.beautify_fill(bm, faces=fs, edges=es, method="ANGLE")
            bm.verts.ensure_lookup_table(); bm.faces.ensure_lookup_table()
            print("[king7] pass J: face: diagonals laid anew on", len(fs), "faces")
        # pass K, point 1: T-E's face is gaunt and narrow under a wider cap (across at the eyes 0.100 H, at the mouth 0.077 H;
        # ours 0.119 and 0.101, measured from the two pictures). The head under the band is drawn in sideways by NA_E at the
        # eyes and NA_J at the jaw; the nose and the mouth keep their breadth; the ears keep standing out (EAR_OUT times
        # their own reach past the head's side) and are shortened toward their top (EAR_K).
        NA_E, NA_J = ev("K7_FJ_NARROW_E", "0"), ev("K7_FJ_NARROW_J", "0")
        if NA_E > 0.0 or NA_J > 0.0:
            EAR_L0, EAR_OUT, EAR_K, EAR_TOP = ev("K7_FJ_EAR_L0", "0.056"), ev("K7_FJ_EAR_OUT", "1.3"), ev("K7_FJ_EAR_K", "0.85"), ev("K7_FJ_EAR_TOP", "0.884")
            NA_C = ev("K7_FJ_NARROW_C", str(NA_J))
            NA_FR, NA_F0, NA_F1 = ev("K7_FJ_NARROW_FRONT", "0"), ev("K7_FJ_NARROW_F0", "0.55"), ev("K7_FJ_NARROW_F1", "0.75")
            EAR_TUCK = ev("K7_FJ_EAR_TUCK", "0")
            nn = 0
            for v in bm.verts:
                zl = (v.co.z + 2.8) / H
                if not (0.798 < zl < 0.906):
                    continue
                d_ = v.co.y - cy
                lat = abs(d_) / H
                if lat > 0.082:
                    continue
                na_j = NA_J + (NA_C - NA_J) * (1.0 - sm(0.808, 0.835, zl))  # the jaw tapers on to a narrow chin
                NJ0, NJ1 = ev("K7_O_NJ_Z0", "0.845"), ev("K7_O_NJ_Z1", "0.875")  # pass O: where the jaw's value hands over to the eyes', by env
                a_ = NA_E * (1.0 - sm(0.884, 0.906, zl)) * sm(NJ0, NJ1, zl) + na_j * (1.0 - sm(NJ0, NJ1, zl)) * max(sm(ev("K7_FJ_NARROW_Z0", "0.797"), ev("K7_FJ_NARROW_Z1", "0.806"), zl), NA_FR * sm(0.799, 0.806, zl) * sm(NA_F0, NA_F1, ((v.co.x - axx) * FDIR - dmin) / (dmax - dmin)))  # pass K: the neck keeps its breadth (Z0, Z1 by env); pass N: the chin's front is drawn in with the jaw all the same (K7_FJ_NARROW_FRONT, by depth), the neck behind it is not
                keep = (1.0 - sm(0.862, 0.870, zl)) * (1.0 - sm(0.010, 0.024, lat))  # the nose and the mouth keep their breadth
                if NA_FR > 0.0:
                    keep *= sm(0.812, 0.822, zl)  # pass N: the chin is drawn in whole (kept broad at its middle it stood as a box)
                a_ *= 1.0 - keep
                ear = sm(0.818, 0.826, zl) * (1.0 - sm(0.888, 0.894, zl))
                if lat > 0.044:  # the ear and its lobe, shortened toward the ear's middle (the lobe's inner part with it)
                    v.co.z += (EAR_TOP - zl) * (1.0 - EAR_K) * ear * sm(0.044, 0.054, lat) * H
                l0 = EAR_L0 if ear > 0.0 else 1.0
                if lat <= l0:
                    lat2 = lat * (1.0 - a_)
                else:
                    lat2 = l0 * (1.0 - a_) + (lat - l0) * (1.0 + (EAR_OUT - 1.0) * ear) * (1.0 - EAR_TUCK * (1.0 - sm(0.832, ev("K7_FJ_EAR_TUCK_Z1", "0.854"), zl)))  # pass M: the taper may run higher up the ear (T-E's ears are widest at 0.87 H)  # the lobe runs into the jaw
                v.co.y = cy + math.copysign(lat2 * H, d_)
                nn += 1
            print("[king7] pass K: face: drawn in sideways", nn, NA_E, NA_J)
            EE = int(ev("K7_FJ_EAR_EASE", "0"))  # the ears' outline rounded (their tops stood as points)
            if EE > 0:
                ears = [v for v in bm.verts if 0.826 < (v.co.z + 2.8) / H < 0.900 and 0.046 < abs(v.co.y - cy) / H < 0.090]
                we = {v.index: sm(0.046, 0.054, abs(v.co.y - cy) / H) for v in ears}
                for _ in range(EE):
                    new = {}
                    for v in ears:
                        nb = [e.other_vert(v).co for e in v.link_edges]
                        if nb:
                            new[v.index] = v.co.lerp(sum(nb, Vector()) / len(nb), 0.5 * we[v.index])
                    for v in ears:
                        if v.index in new:
                            v.co = new[v.index]
                print("[king7] pass K: face: ears eased", len(ears), EE)
        # Pass O: the head's outline with its ears is laid on T-E's rows by code. T-E's widths (terows.py, T-E's level frame) at
        # 0.830 to 0.895 H are the target; at each height the part of the head that stands further out than K7_O_ROWFIT_L0 (the
        # ear and the skull's side behind it) is scaled about that line so the outline's half width is T-E's.
        if ev("K7_O_ROWFIT", "0") > 0.0:
            TR = [(0.830, 0.092), (0.835, 0.106), (0.840, 0.115), (0.845, 0.119), (0.850, 0.125), (0.855, 0.130), (0.860, 0.133), (0.870, 0.136), (0.880, 0.131), (0.890, 0.112), (0.900, 0.112)]
            RL0 = ev("K7_O_ROWFIT_L0", "0.046")
            def tgt_(z):
                for (z0, w0), (z1, w1) in zip(TR, TR[1:]):
                    if z0 <= z <= z1:
                        return 0.5 * (w0 + (w1 - w0) * (z - z0) / (z1 - z0))
                return 0.5 * (TR[0][1] if z < TR[0][0] else TR[-1][1])
            rv = [(v, (v.co.z + 2.8) / H, abs(v.co.y - cy) / H) for v in bm.verts if 0.822 < (v.co.z + 2.8) / H < 0.904 and abs(v.co.y - cy) / H < 0.082 and (v.co.z + 2.8) / H < ev("K7_O_ROWFIT_TOP", "0.900")]
            NB_ = 34
            zb = [0.822 + 0.0025 * i for i in range(NB_)]
            cur = [max([l for _, z, l in rv if abs(z - zz) < 0.0030] or [0.0]) for zz in zb]
            def cur_(z):
                t = min(max((z - zb[0]) / 0.0025, 0.0), NB_ - 1.001)
                i = int(t)
                return cur[i] + (cur[i + 1] - cur[i]) * (t - i)
            nf = 0
            for v, z, l in rv:
                if l <= RL0:
                    continue
                c_ = cur_(z)
                if c_ <= RL0 + 0.002:
                    continue
                s_ = min(1.5, max(0.12, (tgt_(z) - RL0) / (c_ - RL0)))
                w_ = sm(ev("K7_O_ROWFIT_B0", "0.830"), ev("K7_O_ROWFIT_B1", "0.837"), z) * (1.0 - sm(0.892, 0.899, z))
                l2 = RL0 + (l - RL0) * (1.0 + (s_ - 1.0) * w_)
                v.co.y = cy + math.copysign(l2 * H, v.co.y - cy)
                nf += 1
            print("[king7] pass O: head's outline laid on T-E's rows,", nf, "vertices; half widths before:", " ".join("%.4f" % c for c in cur[4:32:2]))
        # pass S (the lead, 11:40: "the ears are thick lumps fused to the cheeks ... T-E's stand out from the head"): the ear's inner
        # part, where it faces the front, is set back by K7_S_CONCHA of H (most at K7_S_CONCHA_L of H off the mid line), so the cheek's
        # edge stands before it and the ear's own rim stands round a hollow.
        if ev("K7_S_CONCHA", "0") > 0.0:
            bm.normal_update()
            _nc = 0
            for v in bm.verts:
                zl, lat = (v.co.z + 2.8) / H, abs(v.co.y - cy) / H
                # pass V: with K7_V_CONCHA_SOFT 1 the set-back fades with the surface's turn (it stopped at one turn and tore a dark crack
                # along the ear's front edge) and toward the cheek
                _vs = ev("K7_V_CONCHA_SOFT", "0") > 0.0
                if 0.838 < zl < 0.890 and 0.046 < lat < 0.072 and v.normal.x * FDIR > (-0.05 if _vs else 0.15):
                    _wz = sm(0.840, 0.848, zl) * (1.0 - sm(0.878, 0.888, zl)) * ((sm(-0.05, 0.45, v.normal.x * FDIR) * sm(0.046, 0.052, lat)) if _vs else 1.0)
                    v.co.x -= FDIR * ev("K7_S_CONCHA", "0") * H * _wz * math.exp(-((lat - ev("K7_S_CONCHA_L", "0.056")) / ev("K7_S_CONCHA_S", "0.0045")) ** 2)
                    _nc += 1
            print("[king7] pass S: ears' inner part set back on", _nc, "vertices")
        # pass T (the lead: "a wide flat mask ... the outline by row may equal T-E's; the planes inside it do not. Measure depth as well
        # as width"). headdepth.py on pass S: at the cheekbone's row the face fell back only 0.010 H between 0.016 and 0.046 H beside
        # the mid line (a box's front), and the eye lay 0.003 H behind the brow.
        # (a) K7_T_ROUND of H: the face's front is turned back toward its sides: nothing at K7_T_ROUND_L0 beside the mid line, the
        #     whole at K7_T_ROUND_L1, between K7_T_ROUND_Z0 and K7_T_ROUND_Z1 of the height; the skull's back does not move.
        # (b) K7_T_SOCKET of H: the eye with its lids is set back under the brow and beside the nose's bridge.
        # (c) K7_T_TEMPLE of H: the temple, beside the eye's outer corner, is set back and in (the cheekbone then stands out below it).
        T_ROUND, T_SOCK, T_TEMP = ev("K7_T_ROUND", "0"), ev("K7_T_SOCKET", "0"), ev("K7_T_TEMPLE", "0")
        if T_ROUND > 0.0 or T_SOCK > 0.0 or T_TEMP > 0.0 or max(ev("K7_T_ORBIT", "0"), ev("K7_T_LIDMOUND", "0"), ev("K7_T_BAG", "0"), ev("K7_T_BROWARCH", "0"), ev("K7_T_BRIDGE", "0"), ev("K7_T_CHEEKLINE", "0"), ev("K7_T_CHIN_TAPER", "0"), ev("K7_T_SLIT", "0"), ev("K7_T_NOSE_NARROW", "0"), ev("K7_T_JAW_RISE", "0")) > 0.0:
            tipf = max((v.co.x - axx) * FDIR for v in bm.verts if abs(v.co.y - cy) / H < 0.004 and 0.840 < (v.co.z + 2.8) / H < 0.866)
            RL0_, RL1_, RP_ = ev("K7_T_ROUND_L0", "0.014"), ev("K7_T_ROUND_L1", "0.050"), ev("K7_T_ROUND_P", "1.6")
            RZ0_, RZ1_ = ev("K7_T_ROUND_Z0", "0.812"), ev("K7_T_ROUND_Z1", "0.900")
            TEL_, TEZ_ = ev("K7_FJ_EYE_L", "0.0215"), ev("K7_FJ_EYE_Z", "0.8755")
            T_ORB, T_LID, T_BAG, T_ARCH = ev("K7_T_ORBIT", "0"), ev("K7_T_LIDMOUND", "0"), ev("K7_T_BAG", "0"), ev("K7_T_BROWARCH", "0")
            T_OA, T_OB, T_ODZ = ev("K7_T_ORBIT_A", "0.0150"), ev("K7_T_ORBIT_B", "0.0085"), ev("K7_T_ORBIT_DZ", "0")
            T_LA, T_LB = ev("K7_T_LID_A", "0.0125"), ev("K7_T_LID_B", "0.0062")
            T_BRIDGE, T_BRW = ev("K7_T_BRIDGE", "0"), ev("K7_T_BRIDGE_W", "0.0045")
            T_CLINE, T_CL0, T_CL1, T_CLW = ev("K7_T_CHEEKLINE", "0"), ev("K7_T_CHEEKLINE_L0", "0.040"), ev("K7_T_CHEEKLINE_L1", "0.021"), ev("K7_T_CHEEKLINE_W", "0.0045")
            T_CHT, T_CHL0, T_CHL1 = ev("K7_T_CHIN_TAPER", "0"), ev("K7_T_CHIN_L0", "0.011"), ev("K7_T_CHIN_L1", "0.032")
            T_SLIT, T_LOWLID, T_SLS = ev("K7_T_SLIT", "0"), ev("K7_T_LOWLID", "0"), ev("K7_T_SLIT_S", "0.0011")
            T_JR, T_JL0, T_JL1, T_JZ0 = ev("K7_T_JAW_RISE", "0"), ev("K7_T_JAW_L0", "0.014"), ev("K7_T_JAW_L1", "0.046"), ev("K7_T_JAW_Z0", "0.808")
            T_SLZ, T_SLHANG, T_NN = ev("K7_T_SLIT_Z", "-0.0004"), ev("K7_T_SLIT_HANG", "0.0014"), ev("K7_T_NOSE_NARROW", "0")
            nt_ = 0
            for v in bm.verts:
                zl = (v.co.z + 2.8) / H
                if not (0.795 < zl < 0.915):
                    continue
                lat = abs(v.co.y - cy) / H
                if lat > 0.082:
                    continue
                dep = (tipf - (v.co.x - axx) * FDIR) / H
                if dep > 0.075:
                    continue
                wd_ = 1.0 - sm(0.045, 0.075, dep)
                back = 0.0
                if T_ROUND > 0.0:
                    t_ = min(1.0, max(0.0, (lat - RL0_) / (RL1_ - RL0_)))
                    back += T_ROUND * (t_ ** RP_) * sm(RZ0_, RZ0_ + 0.018, zl) * (1.0 - sm(RZ1_ - 0.012, RZ1_, zl))
                if T_SOCK > 0.0:
                    back += T_SOCK * math.exp(-((lat - TEL_ - ev("K7_T_SOCKET_DL", "0")) / ev("K7_T_SOCKET_SL", "0.013")) ** 2 - ((zl - TEZ_ - ev("K7_T_SOCKET_DZ", "0.001")) / ev("K7_T_SOCKET_SZ", "0.008")) ** 2)
                if T_TEMP > 0.0:
                    back += T_TEMP * math.exp(-((lat - ev("K7_T_TEMPLE_L", "0.040")) / 0.010) ** 2 - ((zl - ev("K7_T_TEMPLE_Z", "0.884")) / 0.009) ** 2)
                # pass T, after clay T1 to T3 (the eyes stayed flat bars under a soft shelf): T-E's eye lies in an orbit: a hollow arch
                # between the brow and the lid and beside the nose's bridge, in it the lid as a rounded almond mound, under it a
                # crescent fold (the bag); the nose's bridge is a narrow ridge; a fold runs from under the cheekbone down toward
                # the chin's side. All as smooth fields of (distance beside the mid line, height), off at default.
                if T_ORB > 0.0 or T_LID > 0.0 or T_BAG > 0.0 or T_ARCH > 0.0:
                    eu_, ez_ = (lat - TEL_) / T_OA, (zl - TEZ_ - T_ODZ) / T_OB
                    er_ = math.sqrt(eu_ * eu_ + ez_ * ez_)
                    if er_ < 2.6:
                        up_ = sm(-0.5, 0.3, ez_)  # the upper half of the ring (and round the inner corner)
                        inn_ = sm(0.2, -0.9, eu_)
                        back += T_ORB * math.exp(-((er_ - 1.0) / 0.30) ** 2) * max(up_, inn_ * 0.8)
                        back -= T_ARCH * math.exp(-((er_ - 1.75) / 0.30) ** 2) * up_ * (1.0 - 0.6 * inn_)
                        lu_, lz_ = (lat - TEL_) / T_LA, (zl - TEZ_ - T_ODZ) / T_LB
                        lr_ = lu_ * lu_ + lz_ * lz_
                        if lr_ < 1.0:
                            back -= T_LID * (1.0 - lr_) ** 0.75
                        back += T_BAG * math.exp(-((er_ - 1.30) / 0.16) ** 2) * sm(0.1, -0.5, ez_) * (1.0 - sm(0.9, 1.5, abs(eu_)))
                if T_BRIDGE > 0.0:
                    back -= T_BRIDGE * math.exp(-(lat / T_BRW) ** 2) * sm(0.858, 0.866, zl) * (1.0 - sm(0.888, 0.898, zl))
                    back += 0.6 * T_BRIDGE * math.exp(-((lat - 2.2 * T_BRW) / T_BRW) ** 2) * sm(0.858, 0.866, zl) * (1.0 - sm(0.884, 0.892, zl))
                if T_CLINE > 0.0:
                    ct_ = (0.866 - zl) / (0.866 - 0.820)  # 0 at the cheekbone's underside, 1 beside the chin
                    if 0.0 < ct_ < 1.15:
                        cl_ = T_CL0 + (T_CL1 - T_CL0) * ct_
                        back += T_CLINE * math.exp(-((lat - cl_) / T_CLW) ** 2) * sm(0.0, 0.2, ct_) * (1.0 - sm(0.9, 1.15, ct_))
                # pass T, the lead's note of 13:36 on clay T10 ("broad and square with a heavy wide jaw; T-E's tapers to a small firm
                # chin"; "swollen closed lumps; T-E's have a clear upper lid, a slit and a lower lid"): all off at default.
                # K7_T_CHIN_TAPER of H: under the mouth's corners the face beside the chin is turned back, so the chin stands as a
                # small ball (K7_T_CHIN_L0 to K7_T_CHIN_L1 beside the mid line) and the jaw's planes fall away from it.
                if T_CHT > 0.0:
                    back += T_CHT * sm(T_CHL0, T_CHL1, lat) * (1.0 - sm(0.832, 0.848, zl)) * sm(0.795, 0.803, zl)
                # K7_T_SLIT of H: the line where the lids meet, a narrow groove hanging a little in its middle, and under it the
                # lower lid's rim as a low ridge (K7_T_LOWLID)
                if T_SLIT > 0.0 or T_LOWLID > 0.0:
                    su_ = (lat - TEL_) / T_LA
                    if abs(su_) < 1.0:
                        sw_ = (1.0 - su_ * su_) ** 0.5
                        sz_ = TEZ_ + T_ODZ + T_SLZ - T_SLHANG * (1.0 - su_ * su_)
                        back += T_SLIT * math.exp(-((zl - sz_) / T_SLS) ** 2) * sw_
                        back -= T_LOWLID * math.exp(-((zl - (sz_ - 2.0 * T_SLS)) / T_SLS) ** 2) * sw_
                if back != 0.0:
                    v.co.x -= FDIR * back * wd_ * H
                    nt_ += 1
                # K7_T_JAW_RISE of H (after clay T22: the jaw's lower edge ran level from side to side, a box over the neck; T-E's
                # jaw line rises from the chin toward the ear's lobe): the lower face is drawn upward beside the chin, nothing at
                # K7_T_JAW_L0 beside the mid line, the whole at K7_T_JAW_L1; the rows from the jaw's edge up to 0.850 H close up.
                if T_JR > 0.0 and T_JZ0 - 0.004 < zl < 0.850 and dep < 0.070:
                    rz_ = T_JR * sm(T_JL0, T_JL1, lat) * (1.0 - sm(0.050, 0.070, dep))
                    k_ = 1.0 - sm(T_JZ0, 0.850, zl)  # the whole lift at the jaw's edge, none at 0.850 H
                    if zl < T_JZ0:
                        k_ = sm(T_JZ0 - 0.004, T_JZ0, zl)
                    v.co.z += rz_ * k_ * H
                # K7_T_NOSE_NARROW (share): the nose's foot drawn toward the mid line (T-E's is narrow at the nostrils)
                if T_NN > 0.0 and lat < 0.017 and dep < 0.024:
                    wn_ = (1.0 - sm(0.0105, 0.0165, lat)) * sm(0.842, 0.849, zl) * (1.0 - sm(0.862, 0.872, zl)) * (1.0 - sm(0.014, 0.024, dep))
                    v.co.y = cy + (v.co.y - cy) * (1.0 - T_NN * wn_)
            print("[king7] pass T (13:36 note): chin's taper", T_CHT, "lid slit", T_SLIT, "lower lid", T_LOWLID, "nose's foot narrowed", T_NN)
            print("[king7] pass T: face's planes: turned back toward the sides", T_ROUND, "eye sockets", T_SOCK, "temples", T_TEMP, "on", nt_, "vertices")
        # pass U (the lead, Dec 5 2026 evening: "the jaw's lower edge rising to the ear ... the lower face less square; from the side
        # a full skull behind the ear, no plate before a column"). All off at default; shares of H.
        # K7_U_UNDERJAW: the neck's front and the planes under the jaw are set back under a jaw line that rises from the chin
        #   (K7_U_JAW_Z0 at K7_U_JAW_L0 beside the mid line) by K7_U_JAW_RISE to K7_U_JAW_L1 beside it: the chin and the jaw then
        #   stand before the neck, and the jaw's lower edge rises toward the ear.
        # K7_U_OCCIPUT: the skull's back, behind the ears, swells backward about K7_U_OCC_Z; K7_U_NAPE: under it the nape comes
        #   forward about K7_U_NAPE_Z (the head then overhangs the neck behind as the chin does in front). The cap's back goes with
        #   the skull.
        U_UJ, U_OCC, U_NAPE = ev("K7_U_UNDERJAW", "0"), ev("K7_U_OCCIPUT", "0"), ev("K7_U_NAPE", "0")
        if U_UJ > 0.0 or U_OCC > 0.0 or U_NAPE > 0.0:
            tipu = max((v.co.x - axx) * FDIR for v in bm.verts if abs(v.co.y - cy) / H < 0.004 and 0.836 < (v.co.z + 2.8) / H < 0.866)
            UZ0, URISE, UL0, UL1, UW_ = ev("K7_U_JAW_Z0", "0.811"), ev("K7_U_JAW_RISE", "0.024"), ev("K7_U_JAW_L0", "0.008"), ev("K7_U_JAW_L1", "0.046"), ev("K7_U_JAW_W", "0.007")
            UOZ, UOS, UNZ, UNS = ev("K7_U_OCC_Z", "0.880"), ev("K7_U_OCC_S", "0.030"), ev("K7_U_NAPE_Z", "0.815"), ev("K7_U_NAPE_S", "0.018")
            UR0, UR1 = ev("K7_U_REAR0", "0.060"), ev("K7_U_REAR1", "0.095")
            nu1 = nu2 = 0
            for v in bm.verts:
                zl = (v.co.z + 2.8) / H
                if not (0.770 < zl < 0.970):
                    continue
                lat = abs(v.co.y - cy) / H
                if lat > 0.085:
                    continue
                dep = (tipu - (v.co.x - axx) * FDIR) / H
                if U_UJ > 0.0 and zl < 0.852 and lat < 0.054 and dep < 0.090:
                    zj = UZ0 + URISE * (min(1.0, max(0.0, (lat - UL0) / (UL1 - UL0))) ** ev("K7_U_JAW_P", "0.75") if ev("K7_U_JAW_P", "0.75") > 0.0 else sm(UL0, UL1, lat))
                    w_ = (1.0 - sm(zj - UW_, zj, zl)) * sm(0.776, 0.794, zl) * (1.0 - sm(0.046, 0.054, lat)) * (1.0 - sm(0.035, 0.090, dep))
                    if w_ > 0.0:
                        v.co.x -= FDIR * U_UJ * w_ * H
                        nu1 += 1
                if (U_OCC > 0.0 or U_NAPE > 0.0) and dep > UR0 and dep < 0.20:
                    wr_ = sm(UR0, UR1, dep) * math.exp(-(lat / ev("K7_U_REAR_SL", "0.055")) ** 2)
                    mvb = U_OCC * math.exp(-((zl - UOZ) / UOS) ** 2) - U_NAPE * math.exp(-((zl - UNZ) / UNS) ** 2)
                    if mvb != 0.0 and wr_ > 0.0:
                        v.co.x -= FDIR * mvb * wr_ * H
                        nu2 += 1
            print("[king7] pass U: under the jaw set back", U_UJ, "on", nu1, "vertices; skull's back", U_OCC, "nape", U_NAPE, "on", nu2)
        # pass U, point 1 (the face's light): by code the face leaned (forehead and brow before, the mouth and the chin behind:
        # two thirds of the cheeks' surface faced down, away from the hall's light). K7_U_UPRIGHT (share of H): the face's front
        # under the eyes is brought forward, most at the mouth and the chin, nothing at the brow, fading out toward the ears and
        # into the neck, so the face stands upright as T-E's does and the chin overhangs the neck.
        U_UP = ev("K7_U_UPRIGHT", "0")
        if U_UP != 0.0:
            tipu = max((v.co.x - axx) * FDIR for v in bm.verts if abs(v.co.y - cy) / H < 0.004 and 0.836 < (v.co.z + 2.8) / H < 0.866)
            nup = 0
            for v in bm.verts:
                zl = (v.co.z + 2.8) / H
                if not (0.786 < zl < 0.892):
                    continue
                lat = abs(v.co.y - cy) / H
                dep = (tipu - (v.co.x - axx) * FDIR) / H
                if lat > 0.066 or dep > 0.085:
                    continue
                w_ = (1.0 - sm(ev("K7_U_UP_Z0", "0.836"), ev("K7_U_UP_Z1", "0.890"), zl)) * sm(0.788, ev("K7_U_UP_ZN", "0.804"), zl) * (1.0 - sm(ev("K7_U_UP_L0", "0.036"), 0.066, lat)) * (1.0 - sm(0.040, 0.085, dep))
                if w_ > 0.0:
                    v.co.x += FDIR * U_UP * w_ * H
                    nup += 1
            print("[king7] pass U: face stood upright", U_UP, "on", nup, "vertices")
        # pass V (the lead, 21:11: "soften the mouth corners"): the mouth's two ends are eased K7_V_MOUTH_EASE times after all the
        # face's fields (they stood as the cut ends of a bar with a pit beside each)
        if ev("K7_V_MOUTH_EASE", "0") > 0.0:
            _mw = ev("K7_FJ_MOUTH_W", "0.0235")
            def w_mc(v):
                zl, lat = (v.co.z + 2.8) / H, abs(v.co.y - cy) / H
                return sm(_mw - ev("K7_V_MOUTH_EASE_IN", "0.007"), _mw - 0.002, lat) * (1.0 - sm(_mw + 0.007, _mw + 0.013, lat)) * sm(0.814, 0.820, zl) * (1.0 - sm(0.838, 0.844, zl))
            print("[king7] pass V: mouth's corners eased", ease(int(ev("K7_V_MOUTH_EASE", "0")), w_mc))
        # pass V (the lead, 21:11: "thin the outer ear rim"): the ear's plate is made thinner front to back toward its outer edge:
        # each ear vertex beyond K7_V_EAR_THIN_L0 beside the mid line is drawn toward the plate's own middle (the mean depth of the
        # ear's vertices near it in height and breadth) by K7_V_EAR_THIN (share; whole at K7_V_EAR_THIN_L1). Outline and height stay.
        V_ET = ev("K7_V_EAR_THIN", "0")
        if V_ET > 0.0:
            _el0, _el1, _es = ev("K7_V_EAR_THIN_L0", "0.052"), ev("K7_V_EAR_THIN_L1", "0.060"), ev("K7_V_EAR_THIN_S", "0.0035")
            _tipv = max((v.co.x - axx) * FDIR for v in bm.verts if abs(v.co.y - cy) / H < 0.004 and 0.836 < (v.co.z + 2.8) / H < 0.866)
            net = 0
            for sgn in (-1.0, 1.0):
                ear_ = [v for v in bm.verts if (v.co.y - cy) * sgn > 0.048 * H and abs(v.co.y - cy) < 0.095 * H and 0.824 < (v.co.z + 2.8) / H < 0.902 and 0.050 < (_tipv - (v.co.x - axx) * FDIR) / H < 0.100]
                if len(ear_) < 8:
                    continue
                # the plate's own frame: its normal is the direction in which the ear's outer part is thinnest (so the ear keeps its
                # breadth seen from the side and its reach seen from the front; thinning front to back made it a narrow leaf)
                P_ = np.array([[v.co.x, v.co.y, v.co.z] for v in ear_])
                lat_ = np.abs(P_[:, 1] - cy) / H
                zl_ = (P_[:, 2] + 2.8) / H
                out_ = lat_ > _el0 + 0.002
                if out_.sum() < 8:
                    continue
                c0_ = P_[out_].mean(0)
                _, _, vt_ = np.linalg.svd(P_[out_] - c0_, full_matrices=False)
                e1_, e2_, n_ = vt_[0], vt_[1], vt_[2]
                Q_ = P_ - c0_
                a_, b_, t_ = Q_ @ e1_, Q_ @ e2_, Q_ @ n_
                d2_ = (a_[:, None] - a_[None, :]) ** 2 + (b_[:, None] - b_[None, :]) ** 2
                Wt_ = np.exp(-d2_ / (2.0 * (_es * H) ** 2))
                tm_ = (Wt_ @ t_) / Wt_.sum(1)
                for i_, v in enumerate(ear_):
                    w_ = V_ET * sm(_el0, _el1, lat_[i_]) * sm(0.826, 0.836, zl_[i_]) * (1.0 - sm(0.892, 0.900, zl_[i_]))
                    if w_ > 0.0:
                        dn_ = float((tm_[i_] - t_[i_]) * w_)
                        v.co.x += dn_ * float(n_[0]); v.co.y += dn_ * float(n_[1]); v.co.z += dn_ * float(n_[2])
                        net += 1
                print("[king7] pass V: ear's plate normal", sgn, [round(float(x), 2) for x in n_], "thickness before (m, 5th to 95th)", round(float(np.percentile(t_[out_], 95) - np.percentile(t_[out_], 5)), 4))
            print("[king7] pass V: ears' outer rim thinned", V_ET, "on", net, "vertices")
        if ev("K7_FJ_EASE_N", "0") > 0.0:  # the nose's base (its nostrils stood ragged)
            def w_nose(v):
                zl, lat = (v.co.z + 2.8) / H, abs(v.co.y - cy) / H
                return (1.0 - sm(0.014, 0.020, lat)) * sm(0.826, 0.831, zl) * (1.0 - sm(0.842, 0.848, zl)) * front.get(v.index, 0.0)
            print("[king7] pass K: face: nose's base eased", ease(int(ev("K7_FJ_EASE_N", "0")), w_nose))
        print("[king7] pass J: face: eased", n1, "mouth", n2, "moved", n3, "depth", dmin, dmax)
    if HEAD_K != 1.0 or SH_K != 1.0 or CHIN_DN != 0.0:
        hd = [v for v in bm.verts if 0.80 < (v.co.z + 2.8) / H < 0.83 and abs(v.co.y - cy) < 0.05 * H]
        hx, zp = 0.5 * (max(v.co.x for v in hd) + min(v.co.x for v in hd)), -2.8 + 0.800 * H
        for v in bm.verts:
            zl = (v.co.z + 2.8) / H
            lat = abs(v.co.y - cy) / H
            if zl > 0.775 and not (lat > 0.078 and zl < 0.845):  # not the blades' tips
                w_ = sm(0.790, 0.812, zl) * (1.0 if zl > 0.845 else 1.0 - sm(0.070, 0.078, lat))
                k = 1.0 + (HEAD_K - 1.0) * w_
                v.co.x, v.co.y = hx + (v.co.x - hx) * k, cy + (v.co.y - cy) * k
                v.co.z = zp + (v.co.z - zp) * k - CHIN_DN * sm(0.785, 0.805, zl) * (1.0 if zl > 0.845 else 1.0 - sm(0.070, 0.078, lat))
            if SH_K != 1.0 and 0.50 < zl < 0.80:
                w_ = sm(0.50, 0.56, zl) * (1.0 - sm(0.775, 0.80, zl)) * sm(0.045, 0.110, lat)
                v.co.y = cy + (v.co.y - cy) * (1.0 + (SH_K - 1.0) * w_)
        print("[king7] pass I: head", HEAD_K, "shoulders", SH_K, "chin down", CHIN_DN)
    # take 4: the hem lies lower and the foot block is shorter (the robe's lower part drawn down, the block pressed)
    HEM_OLD, HEM_NEW, Z1 = HEM_Z + 0.014, float(os.environ.get("K7_HEM_NEW", str(HEM_Z + 0.014))), 0.42 * H  # work goes on: the hem at the sheet's height again
    for v in bm.verts:
        zl = v.co.z + 2.8
        if zl < HEM_OLD:
            v.co.z = -2.8 + zl * HEM_NEW / HEM_OLD
        elif zl < Z1:
            v.co.z = -2.8 + HEM_NEW + (zl - HEM_OLD) * (Z1 - HEM_NEW) / (Z1 - HEM_OLD)
    print("[king7] take 4: hem", HEM_OLD, "->", HEM_NEW, "HEM_BAND", HEM_BAND)
    # pass L, point 3 (the lead: "T-E narrows smoothly to the ankles and flares into the block. Ours runs straight, and the block is
    # narrower than the robe and seems hung under it"). By code in T-E's level frame the robe stood 0.182 H broad at its hem over a
    # block 0.175 H broad (T-E 0.177 over 0.174): a ledge all round. K7_L_ANKLE: the robe's lowest stretch (hem to 0.14 H) is drawn
    # in by this share at the hem, across and in depth, so it meets the block's top; K7_L_FLARE: the block widens by this share
    # from its top to the sole (T-E 0.174 at the ankles, 0.184 near the sole).
    L_ANKLE, L_FLARE = float(os.environ.get("K7_L_ANKLE", "0")), float(os.environ.get("K7_L_FLARE", "0"))
    if L_ANKLE > 0.0 or L_FLARE > 0.0:
        robe_ = [v for v in bm.verts if HEM_NEW + 0.005 < v.co.z + 2.8 < HEM_NEW + 0.06]
        ax_ = 0.5 * (min(v.co.x for v in robe_) + max(v.co.x for v in robe_)); ay_ = 0.5 * (min(v.co.y for v in robe_) + max(v.co.y for v in robe_))
        TOPA = float(os.environ.get("K7_L_ANKLE_TOP", "0.14")) * H
        for v in bm.verts:
            zl = v.co.z + 2.8
            if zl >= TOPA:
                continue
            if zl >= HEM_NEW - 0.004:
                k = 1.0 - L_ANKLE * (1.0 - sm(HEM_NEW - 0.004, TOPA, zl))
            else:
                k = 1.0 + L_FLARE * (1.0 - sm(0.0, HEM_NEW - 0.004, zl)) ** float(os.environ.get("K7_L_FLARE_P", "1.0")) + float(os.environ.get("K7_L_BLOCK_OUT", "0"))
            v.co.x = ax_ + (v.co.x - ax_) * k; v.co.y = ay_ + (v.co.y - ay_) * k
        print("[king7] pass L: ankles drawn in", L_ANKLE, "block flared", L_FLARE)
    # pass N, point 6 (the lead: "a separate narrower box under a dark hem. T-E: the robe runs into a gold block shaped over the
    # feet"). MEASURED on the mesh: across, the robe already met the block (0.177 H at the seam), but the block's front stood
    # 0.012 H before the robe's at once under the seam (0.058 against 0.046 H) and 0.027 H at 0.08 H: a shelf that the light
    # caught. K7_N_INSTEP 1: the block's front begins flush with the robe's at the seam and runs out to the toes as an instep
    # (its depth before the axis is drawn in by the seam's ratio at the top, not at all under K7_N_INSTEP_Z0 of H).
    if float(os.environ.get("K7_N_INSTEP", "0")) > 0.0:
        zs_ = HEM_NEW - 0.004
        rb_ = [v for v in bm.verts if zs_ + 0.006 < v.co.z + 2.8 < zs_ + 0.10 and abs(v.co.y - cy) < 0.05 * H]
        bl_ = [v for v in bm.verts if zs_ - 0.045 < v.co.z + 2.8 < zs_ - 0.004 and abs(v.co.y - cy) < 0.05 * H]
        axn = 0.5 * (min(v.co.x for v in rb_) + max(v.co.x for v in rb_))
        f_r = max((v.co.x - axn) * FDIR for v in rb_ if v.co.z + 2.8 < zs_ + 0.03)
        f_b = max((v.co.x - axn) * FDIR for v in bl_)
        r_ = min(1.0, (f_r + 0.002) / f_b)
        z0_ = float(os.environ.get("K7_N_INSTEP_Z0", "0.030")) * H
        for v in bm.verts:
            zl = v.co.z + 2.8
            fw = (v.co.x - axn) * FDIR
            if zl < zs_ and fw > 0.0:
                k = 1.0 - (1.0 - r_) * sm(z0_, zs_ - 0.008, zl)
                v.co.x = axn + FDIR * fw * k
        print("[king7] pass N: instep, robe's front at the seam %.4f H, block's front under it %.4f H, ratio %.3f" % (f_r / H, f_b / H, r_))
    # take 4: the scorpion's claws stand less tall over the dome; the whole figure above the robe's lower part rises to keep 3.500 m
    ZS, SQ = 0.966 * H, float(os.environ.get("K7_SC_SQ", "1.0"))
    for v in bm.verts:
        zl = v.co.z + 2.8
        if zl > ZS:
            v.co.z = -2.8 + ZS + (zl - ZS) * SQ
    delta = H - (max(v.co.z for v in bm.verts) + 2.8)
    for v in bm.verts:
        zl = v.co.z + 2.8
        if zl >= Z1:
            v.co.z += delta
        elif zl > HEM_NEW:
            v.co.z = -2.8 + HEM_NEW + (zl - HEM_NEW) * (Z1 + delta - HEM_NEW) / (Z1 - HEM_NEW)
    print("[king7] take 4: claws squashed", SQ, "lift", delta)
    z0 = -2.8 + 0.93 * H
    ztop = max(v.co.z for v in bm.verts)
    kz = (-2.8 + H - z0) / (ztop - z0)
    for v in bm.verts:
        if v.co.z > z0:
            v.co.z = z0 + (v.co.z - z0) * kz
    print("[king7] take 3: taper", TAPER, "axis", cx, cy, "crown stretch", kz)
    for f in bm.faces:
        f.smooth = True
    # pass T, point 3 (the lead: "a dark gap shows under the foot block ... where it floats, set it down"). Measured in the pass S
    # glb against the plinth's top (world/layout.json: centre y -3.15, 0.7 high, top -2.800): the block's lowest ring stood on it
    # (0.0 mm), its front edge 0.7 mm and its side edges 2.4 to 2.8 mm over it, and the lowest 12 mm of its wall carried normals
    # turned down by 14 to 38 degrees (smooth shading round the corner to the underside), so that strip mirrored the dark under it.
    # K7_T_BLOCK_FLAT 1: every vertex within K7_T_BLOCK_FLAT_H metres of the lowest is set on the plinth's top exactly, the
    # underside is shaded flat and its rim is a sharp edge, so the wall's normals stay level down to the plinth.
    if os.environ.get("K7_T_BLOCK_FLAT", "0") == "1":
        _lowz = min(v.co.z for v in bm.verts)
        _fh = float(os.environ.get("K7_T_BLOCK_FLAT_H", "0.004"))
        _und = set()
        for v in bm.verts:
            if v.co.z < _lowz + _fh:
                v.co.z = _lowz
                _und.add(v.index)
        _nf = _ne = 0
        for f in bm.faces:
            if all(v.index in _und for v in f.verts):
                f.smooth = False
                _nf += 1
        for e in bm.edges:
            if e.verts[0].index in _und and e.verts[1].index in _und and any(not all(v.index in _und for v in f.verts) for f in e.link_faces):
                e.smooth = False
                _ne += 1
        print("[king7] pass T: foot block set flat on the plinth: lowest z", _lowz, "vertices", len(_und), "underside faces", _nf, "sharp rim edges", _ne)
    bm.to_mesh(me)
    bm.free()
    me.update()
    print("[king7] take 2: robe scales displaced on", len(moves), "vertices; triangles now", sum(len(p.vertices) - 2 for p in me.polygons))


def main():
    global RED_LIN, BLACK_LIN
    os.makedirs(ASSET, exist_ok=True)
    obj = bpy.data.objects["king7"]
    me = obj.data
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.use_denoising = False
    scene.render.threads_mode = "FIXED"
    scene.render.threads = 4
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)

    # --- UVMap: the maps' own unwrap, on the figure's own mesh ---
    for l in [l for l in me.uv_layers if l.name not in ("UVMap", "UVPattern")]:
        me.uv_layers.remove(l)
    uv = me.uv_layers.get("UVMap") or me.uv_layers.new(name="UVMap")  # the base's own unwrap, if it came along, is written over
    me.uv_layers.active = uv
    uv.active_render = True
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66.0), island_margin=0.004, area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    me.uv_layers.active = me.uv_layers["UVMap"]
    uv_shared_log = unshare_uv(obj, me)
    k7_displace_robe(obj, me)
    # pass P, point 5 ("the point at the shoulder at the look view"): MEASURED by lookpick.py on pass O's mesh: one vertex at the
    # shoulder's back (0.7655 H at 0.106 H off the mid line) stood 0.012 to 0.031 H over its neighbours, a spike in a coarse part of
    # the mesh. K7_P_PEAKS 1: between 0.70 and 0.79 H and 0.085 to 0.145 H off the mid line, a vertex that stands more than
    # K7_P_PEAK_MIN (share of H) over the mean height of its neighbours is set to that mean (three rounds).
    # It runs AFTER the figure's shaping (k7_displace_robe): run before it, as first written, the shaping's shoulder steps raised the
    # point again (vertex 6292: 0.7656 -> 0.7589 at the mend, 0.7676 H in the shaped mesh) and left a fold beside it.
    if os.environ.get("K7_P_PEAKS", "0") == "1":
        import numpy as _np
        _H = 3.5
        _co = _np.array([tuple(v.co) for v in me.vertices])
        _cy = float(_np.median(_co[(_co[:, 2] + 2.8) / _H > 0.90, 1]))
        _nb = [[] for _ in me.vertices]
        for e_ in me.edges:
            a_, b_ = e_.vertices
            _nb[a_].append(b_)
            _nb[b_].append(a_)
        _pm, _n = float(os.environ.get("K7_P_PEAK_MIN", "0.006")), 0
        for _ in range(3):
            for v in me.vertices:
                h_, l_ = (v.co.z + 2.8) / _H, abs(v.co.y - _cy) / _H
                if 0.70 < h_ < 0.79 and 0.085 < l_ < 0.145 and _nb[v.index]:
                    mz_ = sum(me.vertices[j].co.z for j in _nb[v.index]) / len(_nb[v.index])
                    if v.co.z - mz_ > _pm * _H:
                        print("[king7] pass P: peak at the shoulder taken down: vertex %d from %.4f H to %.4f H at %.4f H off the mid line" % (v.index, h_, (mz_ + 2.8) / _H, l_))
                        v.co.z = mz_
                        _n += 1
        print("[king7] pass P: peaks at the shoulders taken down:", _n)
        me.update()

    me.uv_layers.active = me.uv_layers["UVMap"]
    if os.environ.get("K7_UV_ONLY"):
        print("[king7] UV only:", uv_shared_log)
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "king7_shape.blend"))
        return

    if obj.get("king7_gash"):
        GASH["len"], GASH["breadth"] = float(obj["king7_gash"][0]), float(obj["king7_gash"][1]) * GASH_RIM_SHARE
    tile_col, tile_dat = scale_tile()
    if os.environ.get("K7_SHEET_TILE", "1") != "0" and os.path.exists(sheet_tile.GENERATED):
        # round 11: the pattern's drawing comes from the generated sheet (generated/RECIPE.md); the gold stays the hall's one gold
        gen = bpy.data.images.load(sheet_tile.GENERATED)
        gw, gh = gen.size
        buf = np.empty(gw * gh * 4, dtype=np.float32)
        gen.pixels.foreach_get(buf)
        arr = buf.reshape(gh, gw, 4)[..., :3].astype(np.float64)   # bottom-up, sRGB values as stored
        bpy.data.images.remove(gen)                                 # read only: never saved, never packed
        th, tw = tile_col.shape[:2]
        tile_col, tile_dat, tinfo = sheet_tile.tile_maps(arr, tw, th, GOLD_LIN, RED_LIN, BLACK_LIN)
        print("SHEET_TILE from generated/king7_scale_inlay_gen.png", json.dumps(tinfo))
    else:
        print("SHEET_TILE off: the pattern drawn by code")
    tiles = [image_from_array("k7_tile_colour", tile_col, True), image_from_array("k7_tile_data", tile_dat, False)]
    if os.environ.get("K7_SHEETS_R12", "1") != "0" and all(os.path.exists(p_) for p_ in sheets_r12.GEN.values()):
        # round 12: five more generated sheets (generated/RECIPE.md, 2 to 6), read only
        def gen_arr(key):
            g_ = bpy.data.images.load(sheets_r12.GEN[key])
            w_, h_ = g_.size
            b_ = np.empty(w_ * h_ * 4, dtype=np.float32)
            g_.pixels.foreach_get(b_)
            bpy.data.images.remove(g_)
            return b_.reshape(h_, w_, 4)[..., :3].astype(np.float64)
        ring_arr = gen_arr("ring")
        dust_t, dust_info = sheets_r12.dust_tile(gen_arr("dust"))
        col_p, col_info = sheets_r12.band_profile(gen_arr("collar"), True)
        ring_p, ring_info = sheets_r12.band_profile(ring_arr, False)
        stones = sheets_r12.stone_colours(ring_arr)
        tiles += [image_from_array("k7_hammer", sheets_r12.hammer_tile(gen_arr("gold_hammer")), False), image_from_array("k7_dust", dust_t, False),
                  image_from_array("k7_blade", sheets_r12.blade_tile(gen_arr("dagger")), False), image_from_array("k7_collar", col_p, False),
                  image_from_array("k7_ring", ring_p, False)]
        if stones["red_srgb"] and stones["black_srgb"]:
            RED_LIN = tuple(float(x) for x in srgb_to_lin(stones["red_srgb"]))
            BLACK_LIN = tuple(float(x) for x in srgb_to_lin(stones["black_srgb"]))
        if obj.get("king7_blade"):
            PARTS["blade"] = [float(obj["king7_blade"][0]), float(obj["king7_blade"][1])]
        part_a = np.empty(len(me.polygons), dtype=np.float32)
        me.attributes["k7_part"].data.foreach_get("value", part_a)
        rad_a = np.empty(len(me.vertices), dtype=np.float32)
        me.attributes["k7_rad"].data.foreach_get("value", rad_a)
        band_v = sorted({v_ for p_ in me.polygons if abs(part_a[p_.index] - 2.0) < 0.5 for v_ in p_.vertices})
        rad_b = rad_a[band_v]
        rad_b = rad_b[rad_b > 0.25 * rad_b.max()]  # the band's own ring (a few vertices carry no radius)
        PARTS["collar"] = [float(rad_b.min()), float(rad_b.max())]
        print("COLLAR_RAD", json.dumps({"n": int(len(band_v)), "kept": int(len(rad_b)), "pct": [float(x) for x in np.percentile(rad_a[band_v], [0, 1, 5, 25, 50, 75, 95, 100])]}))
        print("SHEETS_R12", json.dumps({"dust": dust_info, "collar": col_info, "ring": ring_info, "stones": stones, "parts": PARTS,
                                        "ring_faces": int((np.abs(part_a - 4.0) < 0.5).sum()), "blade_faces": int((np.abs(part_a - 1.0) < 0.5).sum())}))
        json.dump({"dust": dust_info, "collar": col_info, "ring": ring_info, "stones": stones, "parts": PARTS}, open(os.path.join(OUT, "sheets_r12.json"), "w"), indent=1)
    else:
        print("SHEETS_R12 off")
    kinds = {"king7_gold": "gold", "king7_robe": "robe", "king7_red": "red", "king7_black": "black"}
    mats = [Mat(slot.material, kinds[slot.material.name], tiles) for slot in obj.material_slots]

    alb_img, alb = bake(obj, mats, "king7_albedo", "EMIT", True, "col", samples=6)
    _, met = bake(obj, mats, "k7_metal", "EMIT", False, "metal", samples=6)
    _, rgh = bake(obj, mats, "k7_rough", "EMIT", False, "rough", samples=6)
    _, gmask = bake(obj, mats, "k7_goldmask", "EMIT", False, "goldmask", samples=1)
    _, cover = bake(obj, mats, "k7_cover", "EMIT", False, "one", samples=1)
    _, gsh = bake(obj, mats, "k7_gash", "EMIT", False, "gash", samples=6)
    nor_img, _ = bake(obj, mats, "king7_normal", "NORMAL", False, None, samples=6)
    _, ao = bake(obj, mats, "k7_ao", "AO", False, None, samples=AO_SAMPLES)
    for m in mats:
        m.show(None)

    orm = np.ones((RES, RES, 4), dtype=np.float32)
    orm[..., 0], orm[..., 1], orm[..., 2] = ao[..., 0] * (1.0 - GASH_AO * np.clip(gsh[..., 0], 0.0, 1.0) ** 2), rgh[..., 0], met[..., 0]
    orm_img = bpy.data.images.new("king7_orm", RES, RES, alpha=False)
    orm_img.colorspace_settings.name = "Non-Color"
    orm_img.pixels.foreach_set(orm.ravel())
    paths = {k: os.path.join(ASSET, f"king7_{k}.png") for k in ("albedo", "normal", "orm")}
    save_png(alb_img, paths["albedo"])
    save_png(nor_img, paths["normal"])
    save_png(orm_img, paths["orm"])

    # --- the check King 1 taught: where the surface is gold, the baked map says metal ---
    on = cover[..., 0] > 0.5
    g = on & (gmask[..., 0] > 0.9)
    s = on & (gmask[..., 0] < 0.1)
    check = {
        "gold_texels": int(g.sum()), "gold_metal_mean": float(met[..., 0][g].mean()), "gold_metal_p10": float(np.percentile(met[..., 0][g], 10)),
        "gold_share_metal_over_0.5": float((met[..., 0][g] > 0.5).mean()),
        "stone_texels": int(s.sum()), "stone_metal_mean": float(met[..., 0][s].mean()) if s.any() else None,
        "gold_rough_mean": float(rgh[..., 0][g].mean()), "ao_mean": float(ao[..., 0][on].mean()),
        "texels_on_the_figure_share": float(on.mean()),
        "uv_texels_under_two_faces_by_round": uv_shared_log,
    }
    print("[king7] metal check", json.dumps(check))
    json.dump(check, open(os.path.join(OUT, "bake_check.json"), "w"), indent=1)

    # --- one material that reads the maps; the pattern's working UV goes; the second UV set for baked light ---
    baked = bpy.data.materials.new("king7_maps")
    baked.use_nodes = True
    nt = baked.node_tree
    b = nt.nodes["Principled BSDF"]

    def tex(path, cs):
        n = nt.nodes.new("ShaderNodeTexImage")
        n.image = bpy.data.images.load(path)
        n.image.colorspace_settings.name = cs
        return n
    ta, tn, to = tex(paths["albedo"], "sRGB"), tex(paths["normal"], "Non-Color"), tex(paths["orm"], "Non-Color")
    nm = nt.nodes.new("ShaderNodeNormalMap")
    so = nt.nodes.new("ShaderNodeSeparateColor")
    mx = nt.nodes.new("ShaderNodeMix")
    mx.data_type = "RGBA"
    mx.blend_type = "MULTIPLY"
    mx.inputs[0].default_value = 0.7
    nt.links.new(to.outputs["Color"], so.inputs[0])
    nt.links.new(ta.outputs["Color"], mx.inputs[6])
    nt.links.new(so.outputs[0], mx.inputs[7])
    nt.links.new(mx.outputs[2], b.inputs["Base Color"])
    nt.links.new(so.outputs[1], b.inputs["Roughness"])
    nt.links.new(so.outputs[2], b.inputs["Metallic"])
    nt.links.new(tn.outputs["Color"], nm.inputs["Color"])
    nt.links.new(nm.outputs["Normal"], b.inputs["Normal"])
    me.materials.clear()
    me.materials.append(baked)
    for p in me.polygons:
        p.material_index = 0
    me.uv_layers.remove(me.uv_layers["UVPattern"])
    lm = me.uv_layers.new(name="UVLightmap")  # a copy of the first: no island lies over another
    src = me.uv_layers["UVMap"]
    buf = np.empty(len(me.loops) * 2, dtype=np.float32)
    src.data.foreach_get("uv", buf)
    lm.data.foreach_set("uv", buf)
    me.uv_layers.active = me.uv_layers["UVMap"]
    me.uv_layers["UVMap"].active_render = True
    assert [l.name for l in me.uv_layers] == ["UVMap", "UVLightmap"], [l.name for l in me.uv_layers]

    glb = os.path.join(ASSET, "king7.glb")
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.export_scene.gltf(filepath=glb, export_format="GLB", use_selection=True, export_yup=True, export_apply=True,
                              export_texcoords=True, export_normals=True, export_tangents=True, export_materials="PLACEHOLDER",
                              export_cameras=False, export_lights=False, export_animations=False)
    me.calc_loop_triangles()
    tris = len(me.loop_triangles)  # pass S: the manifest's field counted the mesh's polygons (205,019), the glb holds their triangles (210,084); now the triangles
    zs = [v.co.z for v in me.vertices]
    base = list(obj["king7_base_blender"])
    files = [{"path": f"{ASSET_REL}/king7.glb", "partId": "gallery.gold-kings-eight-designs", "kind": "model", "triangles": tris,
              "uvSets": ["UVMap", "UVLightmap"], "bytes": os.path.getsize(glb), "sha256": sha(glb)}]
    for k, cs in (("albedo", "sRGB"), ("normal", "linear, tangent space, +Y"), ("orm", "linear: R occlusion, G roughness, B metal")):
        files.append({"path": f"{ASSET_REL}/king7_{k}.png", "partId": "gallery.gold-kings-eight-designs", "kind": f"map.{k}",
                      "size": [RES, RES], "colourSpace": cs, "bytes": os.path.getsize(paths[k]), "sha256": sha(paths[k])})
    manifest = {
        "unit": "gallery", "areaId": "7", "kingDesign": "King 7 (T-E, third figure from the left)", "state": "in work",
        "solid": "Gold king, right 1: King 7", "plinth": "Plinth, right 1",
        "place": {"solesY": round(min(zs), 4), "crownTopY": round(max(zs), 4), "heightM": round(max(zs) - min(zs), 4),
                  "baseThree": [round(base[0], 4), round(base[2], 4), round(-base[1], 4)], "faces": "-X (the aisle)"},
        "textureFormatNote": "PNG; albedo sRGB, normal and orm linear. Baked on the figure's own mesh in Blender 4.5.17 (Cycles).",
        "files": files,
    }
    json.dump(manifest, open(os.path.join(ASSET, "manifest.json"), "w"), indent=2)
    open(os.path.join(ASSET, "manifest.json"), "a").write("\n")
    print(f"[king7] exported {glb} triangles={tris} soles z={min(zs):.4f} crown z={max(zs):.4f}")
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "king7_baked.blend"))


if __name__ == "__main__":
    main()
