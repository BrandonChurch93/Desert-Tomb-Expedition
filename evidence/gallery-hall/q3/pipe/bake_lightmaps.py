"""Bakes the light of each wall torch on the whole hall, one sheet a torch (Cycles, CPU).

  B=.tools/blender-4.5.17-linux-x64/blender
  $B -b --python pipeline/blender/gallery/architecture/bake_lightmaps.py -- --torches look      (the six LOOK has lit)
  $B -b --python pipeline/blender/gallery/architecture/bake_lightmaps.py -- --torches all       (all sixteen)
  options: --res 1024  --samples 96

Every placing of build_hall.py is copied into one mesh whose LightmapUV lies in the placing's own
rectangle of the sheet (placement.json, lightmapRect). The emitter stands at one torch's fire
point (world/layout.json, fires): four spheres up the height of the flame as the fire's builder
draws it, and small short-reach lights up the shaft's aisle side (the glow LOOK reads over each
flame). The world is black, and the diffuse light that reaches every surface (direct and bounced,
without the surface's own colour) is baked into the sheet. Each surface takes part in the bounce
with 3.0 times (follow-up 9; 1.6 before) the colour of its painted albedo map, never over 0.93 (the fill). The sheet is stored as
Phase 0 stores baked light (pipeline/blender/test/encode.py): 8-bit RGBA PNG, linear =
(rgb/255) * (a/255)^4 * range, alpha not premultiplied, row 0 at the top (v = 1). A torch's sheet
is a layer of its own: the world adds the layers of the torches that burn.

The kings are other builders'. King 1 stands in the bake as his own model (the first bay's king_left1.glb) and the
other fifteen as the layout's solids: each casts his shadow into every torch's sheet. King 1 also takes sheets of his own.
"""
import bpy, sys, os, json, math, time
sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import numpy as np
import OpenImageIO as oiio
import dims as D
import build_hall as BH

RGBM_POWER = 4
OUT = os.environ.get('ARCH_LIGHT_OUT') or os.path.join(BH.OUT_ASSETS, 'lightmaps')   # a trial bake may go elsewhere
MAPS = os.path.join(BH.OUT_ASSETS, 'maps')
LIGHT_COLOR = (1.0, 0.60, 0.27)      # warmer than white, less red than the first bay's (1, 0.5, 0.15): LOOK keeps blue walls blue
LIGHT_W = float(os.environ.get('ARCH_LIGHT_W', 500.0))
# metres. Measured by patches against LOOK (measure_patches.py): with a reach of 14.5 m (the staging's PointLight
# distance) the beam 6 m past the last lit torch stood at 8.7 times LOOK's share and the hall read evenly lit. LOOK
# holds a shaft 3.5 m from a flame lit and a beam 6 m from it black. A window of 6.5 m (400 W) overshot: the floor
# mid-hall fell to 0.38 of LOOK's share, the plinth faces to 0.05. At 10 m and 500 W the floor stands at 0.86, the beam
# undersides at 1.17, the walls between 0.52 and 1.18 (patch_table.md).
LIGHT_REACH = float(os.environ.get('ARCH_LIGHT_REACH', 10.0))
KING_BOX = float(os.environ.get('ARCH_KING_BOX', 0.45))      # follow-up 13: 0.45 (0.7 before): see EMITTER.md, the right wall behind the first king
_KING_BOX_12 = 0.7                        # the layout's king solids, 0.8 x 3.5 x 1.0 m, taken at this share of width and depth
PACK_ENCODING = 'packed4_pow4'
PACK_RANGE = 12.0                     # a texel brighter than this burns out to white in the world anyway
INDIRECT_CLAMP = float(os.environ.get('ARCH_CLAMP', 12.0))        # follow-up 5: 2.5 cut the bounce off the bright shaft beside a flame
KING_RES = 1024
KING_OUT = os.environ.get('ARCH_KING_OUT') or os.path.join(BH.OUT_ASSETS, 'king1')
RAW = os.environ.get('ARCH_RAW') or os.path.join(D.REPO, 'out', 'work', 'arch', 'bake_raw')
# follow-up 5. Trials: ARCH_PASS=direct|indirect|both, ARCH_BOUNCES, ARCH_CLAMP (0: no clamp), ARCH_EMITTER=point|flame,
# ARCH_KING_SHEETS=0 (hall only), ARCH_PROBE=1 (writes the sheet's place of every measured point, see probe()).
BAKE_PASS = os.environ.get('ARCH_PASS', 'both')
# follow-up 9, by trials of the six lit torches (512 px, 32 samples; sheet values at points, see ROWS.md): the columns' sides away
# from the flame are bounces alone (1.00 of the value), the far floor 0.46, the plinths' aisle faces 0.64, the beams' undersides
# among the fires 0.27. Gain 3.0 with 8 bounces against 1.6 with 4: columns' far sides 1.49 times, far floor 1.69, plinth faces
# 1.30, undersides past the fires 1.32 (taken back in the beam's albedo, 0.62), frieze 1.19. The clamp carries nothing there.
BOUNCES = int(os.environ.get('ARCH_BOUNCES', 8))
EMITTER = os.environ.get('ARCH_EMITTER', 'flame')
KING_SHEETS = os.environ.get('ARCH_KING_SHEETS', '1') != '0'
BOUNCE_GAIN = float(os.environ.get('ARCH_BOUNCE_GAIN', 3.0))
# the flame as the fire's builder draws it (agent/gallery-fire at f8b6d95, torchFire.ts): root in the bowl at y -1.11,
# the luminous flame about 130 px high and 65 px wide at left 2 in the look view, which the layout's camera sets at
# 0.66 m by 0.33 m. The emitter: spheres up that height, (height over the fire point's y, radius, share of the watts),
# and a lobe upward from the tip (watts as a point light's, cone in degrees).
FLAME = json.loads(os.environ['ARCH_FLAME']) if os.environ.get('ARCH_FLAME') else [(-0.03, 0.13, 0.22), (0.14, 0.15, 0.30), (0.31, 0.13, 0.28), (0.47, 0.09, 0.20)]
# follow-up 13: a glow may name the torches it belongs to (7th entry, a list of torch numbers; none = every torch).
# By measure_lstar.py's regions cut along the hall (take 36fff1a against LOOK, median luminance): the beams' undersides
# stood at 0.29 of LOOK's before the first flame (z -76 to -77.35), 0.60 between torches 2 and 3, 0.90 between 3 and 4
# and 3.9 times past torch 4; the aisle's floor 0.93 at z -86 to -89, 0.47 at -89 to -93, 0.43 at -93 to -97.
# follow-up 14: the list may also hold a side with the number ('right_2'): that one torch only. Under the ninth
# landing's look.json (glow 0.05 to 0.15, the live torches' specular 0.08 to 0.22) the take f69e8aa stood, median
# luminance ours / LOOK along the hall: soffits 0.95 at z -76 to -77.35, 1.40 to -79.1, 1.12 to -80.85, 1.48 to -82.6,
# 2.47 to -84.35, 6.5 to -86.1, 3.9 past it; the aisle's floor 0.79 at z -86 to -89, 0.65 to -93, 0.72 to -97; the
# walls behind the first kings 1.70 left and 0.83 right. LOOK is dark overhead from torch 4 on: torch 4 has no soffit glow.
NOT4 = [2, 3, 5, 6, 7, 8, 9]
# follow-up 17: the pool on the soffit over each flame. 50 W and 30 W stood here; the 30 W light, 0.4 m under the soffit,
# drew a hot spot right over the flame, where LOOK's soffit is no lighter than between the flames (L* 21.56 and 21.19).
MAIN_W = float(os.environ.get('ARCH_MAIN_W', 12.0)); INNER_W = float(os.environ.get('ARCH_INNER_W', 0.0))
GLOW = json.loads(os.environ['ARCH_GLOW']) if os.environ.get('ARCH_GLOW') else [(0.68, 0.12, 260.0), (1.00, 0.12, 150.0), (1.40, 0.12, 60.0),
        (2.00, 0.20, MAIN_W, 2.2, 0.90, 0.0, NOT4), (2.60, 0.12, INNER_W, 1.1, 0.95, 0.0, NOT4),
        (2.00, 0.20, 32.0, 2.2, 0.90, 1.75, NOT4), (2.00, 0.20, 32.0, 2.2, 0.90, -1.75, NOT4),
        (-0.50, 0.12, 70.0, 1.8, 0.30, 0.80), (0.50, 0.12, 70.0, 1.8, 0.30, 0.80), (-0.50, 0.12, 70.0, 1.8, 0.30, -0.80), (0.50, 0.12, 70.0, 1.8, 0.30, -0.80),
        (2.00, 0.20, 115.0, 2.2, 0.90, 0.70, [2]), (2.00, 0.20, 70.0, 2.2, 0.90, 1.75, [2]),
        (-0.50, 0.25, 60.0, 5.0, 3.40, -3.00, [4]), (-0.50, 0.25, 92.0, 5.0, 3.40, -6.15, [4]), (-0.50, 0.25, 100.0, 5.0, 3.40, -9.65, [4]),      # follow-up 17: 60 / 92 / 100 W (32 / 82 / 100 left it at 0.84 / 0.93 / 0.92); follow-up 16: 20 / 45 / 32 W left the aisle's floor at 0.76 / 0.54 / 0.33 of LOOK's luminance (z -86.1 to -89, to -93, to -97)
        (0.60, 0.15, 8.0, 1.5, -0.50, 1.09, ['right_2']), (0.60, 0.15, 8.0, 1.5, -0.50, 2.61, ['right_2'])]      # (height over the fire point's y, radius, watts[, reach, toward the aisle, along the hall, torches])
OVER_A = float(os.environ.get('ARCH_OVER_A', 0.92)); OVER_B_BEAM = float(os.environ.get('ARCH_OVER_B_BEAM', 0.72)); OVER_B_CEILING = float(os.environ.get('ARCH_OVER_B_CEILING', 0.80)); ZONE_A = float(os.environ.get('ARCH_ZONE_A', 0.50)); ZONE_R = float(os.environ.get('ARCH_ZONE_R', 0.16)); SHADE_SIGN = float(os.environ.get('ARCH_SHADE_SIGN', 1.0)); FILL_NO_BOUNCE = os.environ.get('ARCH_FILL_BOUNCE', '0') == '0'
GLOW_REACH = float(os.environ.get('ARCH_GLOW_REACH', 1.5)); GLOW_OUT = float(os.environ.get('ARCH_GLOW_OUT', 0.40))
PROBE_OUT = os.path.join(D.REPO, 'out', 'work', 'arch', 'probe_uv.json')
# follow-up 6: King 1's sheets are baked on his mesh at 9dd1e3a of agent/blender-gallery-bay1 (the audit's helper found
# the sheets of 2bdba4c baked on the older mesh of c677056, whose light UV differs). The first bay's folder is not this
# builder's to change, so the model is taken out of git into a folder that git ignores:
#   mkdir -p out/work/arch/k1 && git show 9dd1e3a:public/assets/gallery/bay1/king_left1.glb > out/work/arch/k1/king_left1_9dd1e3a.glb
KING1_AT = os.environ.get('ARCH_KING_AT', '9dd1e3a')
KING1_GLB = os.environ.get('ARCH_KING_GLB') or os.path.join(D.REPO, 'out', 'work', 'arch', 'k1', 'king_left1_%s.glb' % KING1_AT)
if not os.path.exists(KING1_GLB):
    raise SystemExit('King 1 at %s is missing: %s (see the comment over KING1_GLB)' % (KING1_AT, KING1_GLB))


from king_uv import king_model_facts      # noqa: E402  (numpy only)
# follow-up 9: every king, not King 1 only. ARCH_KINGS names a JSON file with a list of kings:
#   [{"name": "king3", "target": "king3", "glb": "out/work/arch/k3/king3.glb", "at": "125aa08",
#     "placing": {"base": [x, y, z], "turnYDeg": 90, "tiltZDeg": 18, "offset": [x, y, z]}}, ...]
# glb: the king's model with its second UV set (path from the repo's root or absolute); placing: as his loader places
# him, in the world's axes (base and offset in metres, the turn about y, then the tilt about z); left out when the
# file holds world coordinates, as King 1's does. Each king named replaces the layout's solid at his place as a
# shadow caster in every sheet and takes a sheet of his own from every torch whose reach covers him:
#   <ARCH_KINGS_OUT or out/work/arch/kings>/<name>/fires_<side><n>_<name>.{png,json}, in King 1's form.
# The kings' folders under public/ are their builders': nothing is written there by default.
OTHER_KINGS = json.load(open(os.environ['ARCH_KINGS'])) if os.environ.get('ARCH_KINGS') else []
KINGS_OUT = os.environ.get('ARCH_KINGS_OUT') or os.path.join(D.REPO, 'out', 'work', 'arch', 'kings')
# four torches to a sheet; the six that LOOK has lit lie on the first two
PACK_OF = {}
for _s, _grp in enumerate((('left_2', 'left_3', 'left_4', 'right_2'), ('right_3', 'right_4', 'left_5', 'right_5'),
                           ('left_6', 'left_7', 'right_6', 'right_7'), ('left_8', 'left_9', 'right_8', 'right_9'))):
    for _c, _k in enumerate(_grp):
        PACK_OF[_k] = (_s, _c)
CLAMP = 40.0                          # the inside of a bowl sits in its own flame: clamp so the range serves the hall


def write_rgbm(rgb, path):
    rgb = np.clip(np.ascontiguousarray(rgb, dtype=np.float32), 0.0, CLAMP)
    peak = float(rgb.max())
    m = np.clip(rgb.max(axis=2).astype(np.float64) / peak, 0.0, 1.0)
    a8 = np.clip(np.ceil(m ** (1.0 / RGBM_POWER) * 255.0 - 1e-9), 1, 255)
    scale = (a8 / 255.0) ** RGBM_POWER * peak
    c8 = np.clip(np.rint(rgb / scale[..., None] * 255.0), 0, 255)
    rgba = np.concatenate([c8, a8[..., None]], axis=2).astype(np.uint8)
    h, w, c = rgba.shape
    spec = oiio.ImageSpec(w, h, c, 'uint8')
    spec.attribute('oiio:UnassociatedAlpha', 1); spec.attribute('png:compressionLevel', 9); spec.attribute('oiio:ColorSpace', 'linear')
    out = oiio.ImageOutput.create(path)
    if out is None or not out.open(path, spec):
        raise RuntimeError(oiio.geterror())
    out.write_image(rgba); out.close()
    dec = c8 / 255.0 * scale[..., None]
    return {'range': peak, 'mean': float(rgb.mean()), 'litShare': float((rgb.max(axis=2) > 1e-4).mean()),
            'worstErrOverRange': float(np.abs(dec - rgb).max() / peak), 'bytes': os.path.getsize(path)}


def soften(rgb, cover):
    """The bake is not denoised: one pass of a 3x3 mean over the texels that hold light, never across an empty texel."""
    acc = np.zeros_like(rgb); wsum = np.zeros(cover.shape, np.float32)
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            wgt = 2.0 if (dx == 0 and dy == 0) else 1.0
            acc += np.roll(np.roll(rgb * cover[..., None], dy, 0), dx, 1) * wgt
            wsum += np.roll(np.roll(cover, dy, 0), dx, 1) * wgt
    out = acc / np.maximum(wsum, 1e-6)[..., None]
    return np.where(cover[..., None] > 0, out, rgb)


def region_map(hall, step=4, width=2720, height=1530):
    """What the camera of gallery.look sees at every `step`-th pixel: the hall's surface there (world point, normal,
    part), by a ray from the layout's camera to the hall's mesh. No picture is touched. measure_regions.py reads it."""
    import mathutils
    CAM_P = np.array([0.047, -1.911, -70.048]); CAM_AT = np.array([-0.011, -1.001, -80.006]); VFOV = 56.35
    f = CAM_AT - CAM_P; f = f / np.linalg.norm(f)
    r = np.cross(f, np.array([0.0, 1.0, 0.0])); r /= np.linalg.norm(r); u = np.cross(r, f)
    t = math.tan(math.radians(VFOV) / 2); asp = width / height
    bl = lambda v: mathutils.Vector((float(v[0]), float(-v[2]), float(v[1])))
    inv = hall.matrix_world.inverted(); m3 = inv.to_3x3(); o = inv @ bl(CAM_P)
    names = [m.name for m in hall.data.materials]; polys = hall.data.polygons
    xs = np.arange(step // 2, width, step); ys = np.arange(step // 2, height, step)
    P = np.full((len(ys), len(xs), 3), np.nan, np.float32); N = np.zeros((len(ys), len(xs), 3), np.float32); M = np.full((len(ys), len(xs)), -1, np.int16)
    mw = hall.matrix_world; mw3 = mw.to_3x3()
    for j, py in enumerate(ys):
        for i, px in enumerate(xs):
            d = f + (2 * (px + 0.5) / width - 1) * t * asp * r + (1 - 2 * (py + 0.5) / height) * t * u
            hit, loc, nor, fi = hall.ray_cast(o, (m3 @ bl(d)).normalized())
            if hit:
                w = mw @ loc; n = mw3 @ nor
                P[j, i] = (w.x, w.z, -w.y); N[j, i] = (n.x, n.z, -n.y); M[j, i] = polys[fi].material_index
    out = os.path.join(D.REPO, 'out', 'work', 'arch', 'region_map.npz')
    np.savez_compressed(out, P=P, N=N, M=M, xs=xs, ys=ys, names=np.array(names), cam=CAM_P, width=width, height=height)
    print('region map:', P.shape, 'hit share', round(float((M >= 0).mean()), 4), names, '->', out, flush=True)


def probe(hall):
    """The place on the sheet of every point the tables measure, found by a ray from the layout's camera (no picture
    is touched): name -> [u, v] of LightmapUV. measure_sheets.py reads the raw sheets there."""
    import mathutils
    from mathutils.interpolate import poly_3d_calc
    class M:                               # the camera of gallery.look, as in measure_patches_lib.py (which needs PIL)
        CAM_P = np.array([0.047, -1.911, -70.048]); CAM_AT = np.array([-0.011, -1.001, -80.006]); VFOV = 56.35
    S = math.sqrt(0.5) * 0.45
    pts = {}
    for pn, x, z in (('left 2', -3.95 + S, -77.35 + S), ('right 2', 3.95 - S, -77.35 + S), ('left 3', -3.95 + S, -80.85 + S), ('right 3', 3.95 - S, -80.85 + S)):
        for hn, y in (('low shaft', -2.15), ('beside the flame', -1.0), ('mid upper shaft', -0.45), ('under the capital', -0.05), ('top band', 0.5), ('bell', 1.25)):
            pts[f'{pn}, {hn}'] = ('w', (x, y, z))
    for n, pt in (('sand at the left wall, bay 1', (-3.9, -3.4, -76.4)), ('sand beside plinth left 1', (-2.35, -3.45, -75.4)), ('sand at the right wall, bay 1', (3.9, -3.4, -76.4))):
        pts[n] = ('w', pt)
    for n, uv in (('floor near the camera', (0.497, 0.933)), ('floor mid-hall', (0.501, 0.724)), ('floor past the lit', (0.502, 0.661)),
                  ('beam underside left, 2 to 3', (0.360, 0.195)), ('beam underside left, past the lit', (0.436, 0.401)),
                  ('left wall beside torch 2', (0.140, 0.132)), ('left wall between 2 and 3', (0.253, 0.273)), ('right wall beside torch 2', (0.861, 0.129)),
                  ('shaft past the lit, left 5', (0.399, 0.501)), ('star ceiling', (0.500, 0.094)), ('plinth left 1, face to the aisle', (0.232, 0.807))):
        pts[n] = ('p', uv)
    # follow-up 9: the regions the lead names, each by a ray of its own (origin, direction), not from the camera
    for n, og, dr in (('beam underside left, between torches 2 and 3 (ray up)', (-3.0, 1.5, -79.1), (0, 1, 0)),
                      ('beam underside left, over torch 3 (ray up)', (-3.0, 1.5, -80.85), (0, 1, 0)),
                      ('beam underside left, over torch 3, at the wall side (ray up)', (-4.1, 1.5, -80.1), (0, 1, 0)),
                      ('beam underside left, past the fires, z -90 (ray up)', (-3.0, 1.5, -90.0), (0, 1, 0)),
                      ('frieze, left wall between pillars 2 and 3', (-4.0, 1.4, -79.1), (-1, 0, 0)),
                      ('upper wall (blue field), left, between pillars 2 and 3', (-4.0, 0.3, -79.1), (-1, 0, 0)),
                      ('column left 3, side to the camera, away from the flame', (-4.2, -1.0, -79.9), (0, 0, -1)),
                      ('column left 3, side to the far end', (-3.95, -1.0, -82.0), (0, 0, 1)),
                      ('column left 3, side to the aisle, at the flame', (-3.0, -0.45, -80.85), (-1, 0, 0)),
                      ('floor, aisle middle, z -79.1', (0.0, -3.0, -79.1), (0, -1, 0)),
                      ('floor, aisle side x -2.2, z -79.1', (-2.2, -3.0, -79.1), (0, -1, 0)),
                      ('far floor, aisle middle, z -91', (0.0, -3.0, -91.0), (0, -1, 0)),
                      ('plinth left 2, face to the aisle', (-2.0, -3.1, -78.9), (-1, 0, 0))):
        pts[n] = ('r', (og, dr))
    f = M.CAM_AT - M.CAM_P; f = f / np.linalg.norm(f)
    r = np.cross(f, np.array([0.0, 1.0, 0.0])); r /= np.linalg.norm(r); u = np.cross(r, f)
    t = math.tan(math.radians(M.VFOV) / 2); asp = 16 / 9
    bl = lambda v: mathutils.Vector((float(v[0]), float(-v[2]), float(v[1])))
    inv = hall.matrix_world.inverted(); lm = hall.data.uv_layers['LightmapUV'].data
    out = {}
    for n, (kind, v) in pts.items():
        if kind == 'r':
            o = inv @ bl(v[0]); dl = (inv.to_3x3() @ bl(v[1])).normalized()
        else:
            d = (np.array(v) - M.CAM_P) if kind == 'w' else (f + (2 * v[0] - 1) * t * asp * r + (1 - 2 * v[1]) * t * u)
            d = d / np.linalg.norm(d)
            o = inv @ bl(M.CAM_P); dl = (inv.to_3x3() @ bl(d)).normalized()
        hit, loc, nor, fi = hall.ray_cast(o, dl)
        if not hit:
            out[n] = None; continue
        poly = hall.data.polygons[fi]
        w = poly_3d_calc([hall.data.vertices[i].co for i in poly.vertices], loc)
        uv = sum((mathutils.Vector(lm[li].uv) * wi for li, wi in zip(poly.loop_indices, w)), mathutils.Vector((0.0, 0.0)))
        wl = hall.matrix_world @ loc
        out[n] = {'uv': [uv.x, uv.y], 'world': [round(wl.x, 3), round(wl.z, 3), round(-wl.y, 3)]}
    json.dump(out, open(PROBE_OUT, 'w'), indent=1)
    print('probe:', len(out), 'points,', sum(v is None for v in out.values()), 'missed ->', PROBE_OUT, flush=True)


def overhead_factor(res, w_start):
    """follow-up 15: the shade in the flame's lights (see main) takes the flame's own light from the beams and the
    ceiling past the fires; what the sand and the walls throw back up stays (about half of what stood there, by a
    trial with the shade on and off). This takes a share of that too, in the sheet: the texels of the two beams and of
    the ceiling are scaled by 1 - B * smoothstep along the hall, over the same 3 m from w_start (metres toward the far
    end). The beams' and the ceiling's charts run the hall's length (34.3 m from z -70.2), the right beam's turned.
    The picture's dark put into the sheet, not physics; the walls, the floor and the pillars are not touched."""
    f = np.ones((res, res), np.float32)
    for pm in json.load(open(os.path.join(BH.OUT_ASSETS, 'placement.json')))['placements']:
        if pm.get('part') not in ('beam', 'ceiling'): continue
        u0, v0, w, h = pm['lightmapRect']; b_ = OVER_B_CEILING if pm['part'] == 'ceiling' else OVER_B_BEAM
        c0 = max(0, int(np.floor(u0 * res)) - 2); c1 = min(res, int(np.ceil((u0 + w) * res)) + 2)
        r0 = max(0, res - int(np.ceil((v0 + h) * res)) - 2); r1 = min(res, res - int(np.floor(v0 * res)) + 2)
        frac = np.clip(((np.arange(c0, c1) + 0.5) / res - u0) / w, 0.0, 1.0)
        if pm.get('turnYDeg', 0) == 180: frac = 1.0 - frac
        t = np.clip((70.2 + frac * 34.3 - w_start) / 3.0, 0.0, 1.0)
        f[r0:r1, c0:c1] *= (1.0 - b_ * t * t * (3.0 - 2.0 * t))[None, :].astype(np.float32)
    return f


def main():
    res = int(BH.arg('--res', 1024)); samples = int(BH.arg('--samples', 96)); which = BH.arg('--torches', 'look')
    BH.clear_scene()
    parts, rows, objs, k = BH.build()
    for r, ob in list(zip(rows, objs)):               # sheets with alpha (cobwebs) take no part in the bake
        if parts[r['part']].lm_size is None:
            bpy.data.objects.remove(ob)
    keep = [i for i, r in enumerate(rows) if parts[r['part']].lm_size is not None]
    rows = [rows[i] for i in keep]; objs = [objs[i] for i in keep]
    sc = bpy.context.scene
    target = bpy.data.images.new('light', res, res, alpha=False, float_buffer=True)
    mats = {}
    for r, ob in zip(rows, objs):
        me = ob.data.copy(); ob.data = me
        lm = me.uv_layers['LightmapUV']; n = len(lm.data)
        uv = np.empty(n * 2, np.float32); lm.data.foreach_get('uv', uv); uv = uv.reshape(-1, 2)
        x, y, w, h = r['lightmapRect']
        uv[:, 0] = x + uv[:, 0] * w; uv[:, 1] = y + uv[:, 1] * h
        lm.data.foreach_set('uv', uv.ravel())
        part = r['part']
        if part not in mats:
            mat = bpy.data.materials.new('bake_' + part); mat.use_nodes = True
            nt = mat.node_tree; bsdf = nt.nodes['Principled BSDF']
            bsdf.inputs['Roughness'].default_value = 1.0; bsdf.inputs['Metallic'].default_value = 0.0
            ap = os.path.join(MAPS, (getattr(parts[part], 'maps_of', None) or part) + '_albedo.png')
            if os.path.exists(ap):
                tex = nt.nodes.new('ShaderNodeTexImage'); tex.image = bpy.data.images.load(ap)
                uvn = nt.nodes.new('ShaderNodeUVMap'); uvn.uv_map = 'UVMap'
                nt.links.new(uvn.outputs['UV'], tex.inputs['Vector'])
                if BOUNCE_GAIN != 1.0:
                    # the fill: the hall's gold and glazed paint throw light on as mirrors do, which a bake of diffuse
                    # light does not carry; each surface bounces BOUNCE_GAIN times its painted colour, never over 0.93
                    v1 = nt.nodes.new('ShaderNodeVectorMath'); v1.operation = 'SCALE'; v1.inputs['Scale'].default_value = BOUNCE_GAIN
                    v2 = nt.nodes.new('ShaderNodeVectorMath'); v2.operation = 'MINIMUM'; v2.inputs[1].default_value = (0.93, 0.93, 0.93)
                    nt.links.new(tex.outputs['Color'], v1.inputs[0]); nt.links.new(v1.outputs['Vector'], v2.inputs[0])
                    nt.links.new(v2.outputs['Vector'], bsdf.inputs['Base Color'])
                else:
                    nt.links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
            else:
                bsdf.inputs['Base Color'].default_value = (0.4, 0.35, 0.28, 1)
            tn = nt.nodes.new('ShaderNodeTexImage'); tn.image = target; tn.name = 'target'
            nt.nodes.active = tn
            mats[part] = mat
        me.materials.clear(); me.materials.append(mats[part])
    bpy.ops.object.select_all(action='DESELECT')
    for ob in objs:
        ob.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    hall = bpy.context.view_layer.objects.active
    hall.data.uv_layers.active = hall.data.uv_layers['LightmapUV']
    for m in hall.data.materials:
        m.node_tree.nodes.active = m.node_tree.nodes['target']
    if os.environ.get('ARCH_PROBE') == '1':
        bpy.context.view_layer.update(); probe(hall)
    if os.environ.get('ARCH_REGIONS') == '1':            # follow-up 6: what each pixel of gallery.look shows, for measure_regions.py; no bake
        bpy.context.view_layer.update(); region_map(hall); return
    # the kings are other builders': here each stands in as the layout's own solid, so that he casts his shadow into
    # the sheets (wall behind him, floor and plinth beside him). He is not baked and not exported.
    import json as _json
    lay = _json.load(open(os.path.join(D.REPO, 'world', 'layout.json')))
    kmat = bpy.data.materials.new('king_stand_in'); kmat.use_nodes = True
    kb = kmat.node_tree.nodes['Principled BSDF']; kb.inputs['Base Color'].default_value = (0.20, 0.14, 0.05, 1); kb.inputs['Roughness'].default_value = 1.0
    # King 1 as the first bay's builder made him (world coordinates in the file): a shadow caster in every sheet,
    # and baked himself, on his second UV set, for each torch whose reach covers him
    king = None; ktarget = None; kmin = kmax = None; king_here = os.path.exists(KING1_GLB)
    if king_here:
        before = set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=KING1_GLB)
        got = [o for o in bpy.data.objects if o not in before and o.type == 'MESH']
        bpy.ops.object.select_all(action='DESELECT')
        for o in got:
            o.select_set(True)
        bpy.context.view_layer.objects.active = got[0]
        if len(got) > 1:
            bpy.ops.object.join()
        king = bpy.context.view_layer.objects.active
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        ktarget = bpy.data.images.new('king_light', KING_RES, KING_RES, alpha=False, float_buffer=True)
        km = bpy.data.materials.new('bake_king1'); km.use_nodes = True
        kbs = km.node_tree.nodes['Principled BSDF']; kbs.inputs['Base Color'].default_value = (0.70, 0.50, 0.22, 1)
        kbs.inputs['Roughness'].default_value = 0.8; kbs.inputs['Metallic'].default_value = 0.0
        ktn = km.node_tree.nodes.new('ShaderNodeTexImage'); ktn.image = ktarget; ktn.name = 'target'; km.node_tree.nodes.active = ktn
        king.data.materials.clear(); king.data.materials.append(km)
        for poly in king.data.polygons:
            poly.material_index = 0
        print('king 1 uv layers:', [u.name for u in king.data.uv_layers])
        king.data.uv_layers.active = king.data.uv_layers[1]
        vs = np.array([v.co[:] for v in king.data.vertices])
        # blender (x, y, z) is world (x, z, -y)
        kmin = [float(vs[:, 0].min()), float(vs[:, 2].min()), float(-vs[:, 1].max())]
        kmax = [float(vs[:, 0].max()), float(vs[:, 2].max()), float(-vs[:, 1].min())]
        print('king 1 bounds in the world:', [round(v, 2) for v in kmin], [round(v, 2) for v in kmax], 'triangles', len(king.data.polygons))
        king.select_set(False)
    # follow-up 9: the other kings that ARCH_KINGS names, each as his own model
    others = []
    for e in OTHER_KINGS:
        from mathutils import Matrix
        import math as _m
        path = e['glb'] if os.path.isabs(e['glb']) else os.path.join(D.REPO, e['glb'])
        before = set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=path)
        got = [o for o in bpy.data.objects if o not in before and o.type == 'MESH']
        bpy.ops.object.select_all(action='DESELECT')
        for o in got:
            o.select_set(True)
        bpy.context.view_layer.objects.active = got[0]
        if len(got) > 1:
            bpy.ops.object.join()
        ob = bpy.context.view_layer.objects.active
        bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        pl = e.get('placing')
        if pl:
            b = [pl['base'][k] + pl.get('offset', [0, 0, 0])[k] for k in range(3)]
            mg = Matrix.Translation(b) @ Matrix.Rotation(_m.radians(pl.get('turnYDeg', 0.0)), 4, 'Y') @ Matrix.Rotation(_m.radians(pl.get('tiltZDeg', 0.0)), 4, 'Z')
            C = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))        # the world's (x, y, z) is blender's (x, -z, y)
            ob.data.transform(C @ mg @ C.inverted())
        if len(ob.data.uv_layers) < 2:
            print('king', e['name'], 'has no second UV set: he casts his shadow and takes no sheet'); tgt = None
        else:
            tgt = bpy.data.images.new('king_light_' + e['name'], KING_RES, KING_RES, alpha=False, float_buffer=True)
            km2 = bpy.data.materials.new('bake_' + e['name']); km2.use_nodes = True
            k2 = km2.node_tree.nodes['Principled BSDF']; k2.inputs['Base Color'].default_value = (0.70, 0.50, 0.22, 1)
            k2.inputs['Roughness'].default_value = 0.8; k2.inputs['Metallic'].default_value = 0.0
            tn2 = km2.node_tree.nodes.new('ShaderNodeTexImage'); tn2.image = tgt; tn2.name = 'target'; km2.node_tree.nodes.active = tn2
            ob.data.materials.clear(); ob.data.materials.append(km2)
            for poly in ob.data.polygons:
                poly.material_index = 0
            ob.data.uv_layers.active = ob.data.uv_layers[1]
        vs = np.array([v.co[:] for v in ob.data.vertices])
        lo = [float(vs[:, 0].min()), float(vs[:, 2].min()), float(-vs[:, 1].max())]; hi = [float(vs[:, 0].max()), float(vs[:, 2].max()), float(-vs[:, 1].min())]
        try:
            facts = king_model_facts(path, e.get('at', ''))[0]
        except Exception as ex:
            facts = {'error': str(ex)}
        others.append({'e': e, 'ob': ob, 'target': tgt, 'min': lo, 'max': hi, 'facts': facts, 'sheets': [], 'cover': None})
        print('king', e['name'], 'bounds in the world:', [round(v, 2) for v in lo], [round(v, 2) for v in hi], 'triangles', len(ob.data.polygons), flush=True)
        ob.select_set(False)
    nk = 0
    for s_ in lay['areas'][7]['solids']:
        if s_.get('kind') == 'statue' and str(s_.get('name', '')).startswith('Gold king'):
            cx, cy, cz = s_['centre']; sx, sy, sz = s_['size']
            if king_here and abs(cx - (-3.45)) < 0.6 and abs(cz - (-75.4)) < 0.6:
                continue                                    # left 1: King 1 stands there as his own model
            if any(abs(cx - (k['min'][0] + k['max'][0]) / 2) < 0.9 and abs(cz - (k['min'][2] + k['max'][2]) / 2) < 0.9 for k in others):
                continue                                    # a king that ARCH_KINGS names stands there as his own model
            bpy.ops.mesh.primitive_cube_add(size=1.0, location=(cx, -cz, cy))
            kob = bpy.context.view_layer.objects.active; kob.scale = (sx * KING_BOX, sz * KING_BOX, sy)
            kob.data.materials.append(kmat); kob.select_set(False); nk += 1
    print('king stand-ins in the bake:', nk)
    bpy.ops.object.select_all(action='DESELECT'); hall.select_set(True); bpy.context.view_layer.objects.active = hall
    world = bpy.data.worlds.new('black'); world.use_nodes = True
    world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.0; sc.world = world
    ld = bpy.data.lights.new('fire', 'POINT'); ld.color = LIGHT_COLOR; ld.energy = LIGHT_W; ld.shadow_soft_size = 0.11
    # the world's own torch lights end at LIGHT_REACH (three.js: distance 14.5): the baked light takes the same
    # window, (1 - (d / reach)^4)^2, so that the far end of the hall stays black as the kit asks
    ld.use_nodes = True; nt = ld.node_tree
    em = next(n for n in nt.nodes if n.type == 'EMISSION')
    lp = nt.nodes.new('ShaderNodeLightPath')
    def math(op, a, b=None):
        n = nt.nodes.new('ShaderNodeMath'); n.operation = op
        for k, v in enumerate((a, b)):
            if v is None: continue
            if isinstance(v, (int, float)): n.inputs[k].default_value = v
            else: nt.links.new(v, n.inputs[k])
        return n.outputs[0]
    q = math('POWER', math('DIVIDE', lp.outputs['Ray Length'], LIGHT_REACH), 4.0)
    wdw = math('POWER', math('MAXIMUM', math('SUBTRACT', 1.0, q), 0.0), 2.0)
    # follow-up 15: two shades in the flame's own lights, by the place the light falls on (the light's point, its
    # direction and the ray's length give it). They are the picture's dark put into the sheet, not a flame's physics:
    # 1. overhead (world y over 0.8, full from 1.8: the beams' undersides, the ceiling, the bells' tops) a torch's light
    #    fades out toward the hall's far end, over 3 m from 2.0 m before the torch and never before z -81.85, to
    #    1 - OVER_A of itself. LOOK's soffits and ceiling are lit to about z -82 and nearly black from -86 on.
    # 2. the wall behind the first left king (x under -4.0, z -73 to -77.35) takes 1 - ZONE_A of the light of the two
    #    torches 2: LOOK's wall is darker there than behind the first right king (luminance 0.0043 against 0.0089).
    geo = nt.nodes.new('ShaderNodeNewGeometry')
    vsc = nt.nodes.new('ShaderNodeVectorMath'); vsc.operation = 'SCALE'; nt.links.new(geo.outputs['Incoming'], vsc.inputs[0])
    nt.links.new(math('MULTIPLY', lp.outputs['Ray Length'], SHADE_SIGN), vsc.inputs['Scale'])
    vad = nt.nodes.new('ShaderNodeVectorMath'); vad.operation = 'ADD'; nt.links.new(geo.outputs['Position'], vad.inputs[0]); nt.links.new(vsc.outputs['Vector'], vad.inputs[1])
    sep = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(vad.outputs['Vector'], sep.inputs[0])      # blender (x, y, z) = world (x, -z, y)
    def smooth(v, a, b):
        n = nt.nodes.new('ShaderNodeMapRange'); n.interpolation_type = 'SMOOTHSTEP'
        for k, q_ in ((0, v), (1, a), (2, b)):
            if isinstance(q_, (int, float)): n.inputs[k].default_value = q_
            else: nt.links.new(q_, n.inputs[k])
        n.inputs[3].default_value = 0.0; n.inputs[4].default_value = 1.0
        return n.outputs[0]
    wst = nt.nodes.new('ShaderNodeValue'); wst.name = 'w_start'; wst.outputs[0].default_value = 1000.0
    azn = nt.nodes.new('ShaderNodeValue'); azn.name = 'a_zone'; azn.outputs[0].default_value = 0.0
    s_over = math('MULTIPLY', smooth(sep.outputs['Y'], wst.outputs[0], math('ADD', wst.outputs[0], 3.0)), smooth(sep.outputs['Z'], 0.8, 1.8))
    f_over = math('SUBTRACT', 1.0, math('MULTIPLY', s_over, OVER_A))
    s_zone = math('MULTIPLY', smooth(math('MULTIPLY', sep.outputs['X'], -1.0), 4.0, 4.3),
                  math('MULTIPLY', smooth(sep.outputs['Y'], 72.8, 73.3), math('SUBTRACT', 1.0, smooth(sep.outputs['Y'], 76.9, 77.4))))
    f_zone = math('SUBTRACT', 1.0, math('MULTIPLY', s_zone, azn.outputs[0]))
    # follow-up 16: the same place on the right wall (x over 4.0), behind the first right king, takes 1 + ZONE_R of the
    # two torches 2: LOOK's wall is lighter there (L* 8.06) than this hall's was (6.54)
    azr = nt.nodes.new('ShaderNodeValue'); azr.name = 'a_zone_r'; azr.outputs[0].default_value = 0.0
    s_zone_r = math('MULTIPLY', smooth(sep.outputs['X'], 4.0, 4.3),
                    math('MULTIPLY', smooth(sep.outputs['Y'], 72.8, 73.3), math('SUBTRACT', 1.0, smooth(sep.outputs['Y'], 76.9, 77.4))))
    f_zone_r = math('ADD', 1.0, math('MULTIPLY', s_zone_r, azr.outputs[0]))
    nt.links.new(math('MULTIPLY', wdw, math('MULTIPLY', f_over, math('MULTIPLY', f_zone, f_zone_r))), em.inputs['Strength'])
    lo = bpy.data.objects.new('fire', ld); sc.collection.objects.link(lo)
    extra = []                                              # (object, height over the fire point, metres toward the aisle)
    if EMITTER == 'flame':
        ld.energy = LIGHT_W * FLAME[0][2]; ld.shadow_soft_size = FLAME[0][1]
        for dy, rad, share in FLAME[1:]:
            l2 = ld.copy(); l2.energy = LIGHT_W * share; l2.shadow_soft_size = rad
            o2 = bpy.data.objects.new('fire', l2); sc.collection.objects.link(o2); extra.append((o2, dy, 0.0, 0.0, l2.energy, None))
        # the glow up the shaft: LOOK reads the shaft brightest over the flame and still bright under the capital
        # (2.5, 1.9, about 1 and 0.3 times its value beside the flame, at -0.45, -0.05, +0.5 and +1.25 m). Small
        # lights up the shaft's aisle side with a reach of their own (GLOW_REACH), so that they light the shaft and
        # the bell over it and little else. This is the picture's glare put into the sheet, not a flame's physics.
        # follow-up 10: a glow may carry its own reach and its own step toward the aisle (4th and 5th number). The last one
        # stands 1.0 m under the beam's underside, 0.9 m out from the flame: LOOK's soffits glow warm over each flame and
        # fall dark between; the flame's own lights, 3 m under them, light them nearly evenly (0.65 between two flames).
        for g in GLOW:
            dy, rad, watts = g[:3]; g_reach = g[3] if len(g) > 3 else GLOW_REACH; g_out = g[4] if len(g) > 4 else GLOW_OUT; g_dz = g[5] if len(g) > 5 else 0.0      # follow-up 12: a sixth number, metres along the hall (+ toward the hall's near end)
            gl = bpy.data.lights.new('fire_glow', 'POINT'); gl.color = LIGHT_COLOR; gl.energy = watts; gl.shadow_soft_size = rad
            if g_out >= 3.0 and FILL_NO_BOUNCE: gl.cycles.max_bounces = 0      # follow-up 15: the floor's fills past torch 4 light the sand and nothing by bounce
            gl.use_nodes = True; gnt = gl.node_tree; gem = next(n for n in gnt.nodes if n.type == 'EMISSION'); glp = gnt.nodes.new('ShaderNodeLightPath')
            def gmath(op, a, b=None):
                n = gnt.nodes.new('ShaderNodeMath'); n.operation = op
                for k, v in enumerate((a, b)):
                    if v is None: continue
                    if isinstance(v, (int, float)): n.inputs[k].default_value = v
                    else: gnt.links.new(v, n.inputs[k])
                return n.outputs[0]
            gq = gmath('POWER', gmath('DIVIDE', glp.outputs['Ray Length'], g_reach), 4.0)
            gnt.links.new(gmath('POWER', gmath('MAXIMUM', gmath('SUBTRACT', 1.0, gq), 0.0), 2.0), gem.inputs['Strength'])
            go = bpy.data.objects.new('fire_glow', gl); sc.collection.objects.link(go); extra.append((go, dy, g_out, g_dz, watts, (g[6] if len(g) > 6 else None)))
    sc.render.engine = 'CYCLES'; c = sc.cycles
    c.device = 'CPU'; c.samples = samples; c.use_adaptive_sampling = False; c.sample_clamp_indirect = INDIRECT_CLAMP
    c.max_bounces = BOUNCES; c.diffuse_bounces = BOUNCES; c.glossy_bounces = 0; c.transmission_bounces = 0; c.volume_bounces = 0
    sc.render.threads_mode = 'FIXED'; sc.render.threads = int(BH.arg('--threads', 4))
    b = sc.render.bake
    b.use_selected_to_active = False; b.use_pass_direct = BAKE_PASS in ('both', 'direct'); b.use_pass_indirect = BAKE_PASS in ('both', 'indirect'); b.use_pass_color = False
    b.margin = 2; b.margin_type = 'EXTEND'; b.use_clear = True; b.target = 'IMAGE_TEXTURES'
    os.makedirs(OUT, exist_ok=True); os.makedirs(RAW, exist_ok=True); os.makedirs(KING_OUT, exist_ok=True)
    idx_path = os.path.join(OUT, 'lightmaps.json')
    index = json.load(open(idx_path)) if os.path.exists(idx_path) else {}
    layers = {l['id']: l for l in index.get('layers', [])} if index.get('width') == res and index.get('encoding') == PACK_ENCODING else {}
    want = [(i, n, p) for i, (n, p) in enumerate(D.FIRES) if which == 'all' or (which == 'look' and n in D.LOOK_LIT) or n.split(', ')[-1] in which.split(',')]
    col = np.array(LIGHT_COLOR, np.float32)
    kings_sheets = []; king_cover = None
    KING_FACTS = king_model_facts(KING1_GLB, KING1_AT)[0] if os.path.exists(KING1_GLB) else {}
    print('king 1 model:', json.dumps(KING_FACTS), flush=True)
    for i, name, p in want:
        t0 = time.time()
        side, num = name.split(', ')[-1].split(' ')
        lid = f'torch_{side}_{num}'
        y0 = p[1] + (FLAME[0][0] if EMITTER == 'flame' else 0.08)
        lo.location = (p[0], -p[2], y0)
        for fl in [ld] + [o2.data for o2, *_ in extra if o2.name.startswith('fire') and not o2.name.startswith('fire_glow')]:
            fl.node_tree.nodes['w_start'].outputs[0].default_value = max(81.85, -p[2] - 2.0)      # follow-up 15: the overhead shade's start, metres toward the far end
            fl.node_tree.nodes['a_zone'].outputs[0].default_value = ZONE_A if num == '2' else 0.0
            fl.node_tree.nodes['a_zone_r'].outputs[0].default_value = ZONE_R if num == '2' else 0.0
        for o2, dy, out_, dz_, w_, nums_ in extra:
            o2.data.energy = w_ if (nums_ is None or int(num) in nums_ or f'{side}_{num}' in nums_) else 0.0      # follow-up 13: a glow of some torches only
            o2.location = (p[0] - out_ * (1.0 if p[0] > 0 else -1.0), -(p[2] + dz_), p[1] + dy)      # out_: metres toward the aisle
        bpy.ops.object.select_all(action='DESELECT'); hall.select_set(True); bpy.context.view_layer.objects.active = hall
        bpy.ops.object.bake(type='DIFFUSE')
        raw = np.empty(res * res * 4, np.float32); target.pixels.foreach_get(raw)
        rgb = np.flipud(raw.reshape(res, res, 4)[..., :3])
        cover = (rgb.max(axis=2) > 0).astype(np.float32)
        rgb = soften(rgb, cover)
        rgb = rgb * overhead_factor(res, max(81.85, -p[2] - 2.0))[..., None]      # follow-up 15: see overhead_factor
        # one number a texel: the sheet as a multiple of the flame's colour (least squares); the colour that bounced
        # light took from a wall is given up for a quarter of the memory
        sc_ = np.clip((rgb * col[None, None, :]).sum(-1) / float((col * col).sum()), 0.0, PACK_RANGE).astype(np.float32)
        np.save(os.path.join(RAW, lid + '.npy'), sc_)
        sheet, chan = PACK_OF[f'{side}_{num}']
        layers[lid] = {'id': lid, 'name': name, 'torchIndex': i, 'firePosition': p, 'file': f'pack_{sheet}.png', 'channel': chan, 'range': PACK_RANGE,
                       'mean': round(float(sc_.mean()), 6), 'litShare': round(float((sc_ > 0).mean()), 4), 'peakBeforeClip': round(float(rgb.max()), 3),
                       'bakeSeconds': round(time.time() - t0, 1)}
        print('baked', lid, layers[lid], flush=True)
        # King 1's own light from this torch, where the torch's reach covers him: in the first bay's form
        if king is not None and KING_SHEETS:
            near = [min(max(p[k], kmin[k]), kmax[k]) for k in range(3)]
            dist = sum((p[k] - near[k]) ** 2 for k in range(3)) ** 0.5
            if dist < LIGHT_REACH:
                t1 = time.time()
                bpy.ops.object.select_all(action='DESELECT'); king.select_set(True); bpy.context.view_layer.objects.active = king
                bpy.ops.object.bake(type='DIFFUSE')
                rk = np.empty(KING_RES * KING_RES * 4, np.float32); ktarget.pixels.foreach_get(rk)
                krgb = np.flipud(rk.reshape(KING_RES, KING_RES, 4)[..., :3])
                kcov = (krgb.max(axis=2) > 0).astype(np.float32)
                king_cover = kcov if king_cover is None else np.maximum(king_cover, kcov)       # before the softening: what the bake itself wrote
                krgb = soften(krgb, kcov)
                stem = f'fires_{side}{num}_king1'
                st = write_rgbm(krgb, os.path.join(KING_OUT, stem + '.png'))
                json.dump({'group': 'fires', 'fireId': f'{side}_{num}', 'fireIndex': i, 'target': 'king_left1', 'firePosition': p,
                           'encoding': 'rgbm_pow4', 'power': RGBM_POWER, 'range': st['range'], 'premultiplyAlpha': False,
                           'width': KING_RES, 'height': KING_RES, 'cyclesSamples': samples, 'diffuseBounces': BOUNCES,
                           'lightWatts': LIGHT_W, 'lightColor': LIGHT_COLOR, 'lightReachM': LIGHT_REACH, 'distanceToKingM': round(dist, 2),
                           'model': 'public/assets/gallery/bay1/king_left1.glb at %s' % KING1_AT, 'modelVertices': KING_FACTS['vertices'], 'modelSha256': KING_FACTS['sha256'], 'uv2Sha256': KING_FACTS['uv2Sha256'],
                           'bakeSeconds': round(time.time() - t1, 1),
                           'stats': {'peak': st['range'], 'mean': st['mean'], 'nonzero_fraction': st['litShare'], 'max_abs_err_over_peak': st['worstErrOverRange']}},
                          open(os.path.join(KING_OUT, stem + '.json'), 'w'), indent=2)
                kings_sheets.append(stem)
                print('baked king 1 from', lid, 'dist', round(dist, 2), 'range', st['range'], 'mean', st['mean'], flush=True)
        # follow-up 9: the same for every king that ARCH_KINGS names
        for k in others:
            if k['target'] is None or not KING_SHEETS:
                continue
            near = [min(max(p[c], k['min'][c]), k['max'][c]) for c in range(3)]
            dist = sum((p[c] - near[c]) ** 2 for c in range(3)) ** 0.5
            if dist >= LIGHT_REACH:
                continue
            t1 = time.time(); kn = k['e']['name']
            bpy.ops.object.select_all(action='DESELECT'); k['ob'].select_set(True); bpy.context.view_layer.objects.active = k['ob']
            bpy.ops.object.bake(type='DIFFUSE')
            rk = np.empty(KING_RES * KING_RES * 4, np.float32); k['target'].pixels.foreach_get(rk)
            krgb = np.flipud(rk.reshape(KING_RES, KING_RES, 4)[..., :3])
            kcov = (krgb.max(axis=2) > 0).astype(np.float32)
            k['cover'] = kcov if k['cover'] is None else np.maximum(k['cover'], kcov)
            krgb = soften(krgb, kcov)
            kdir = os.path.join(KINGS_OUT, kn); os.makedirs(kdir, exist_ok=True)
            stem = f'fires_{side}{num}_{kn}'
            st = write_rgbm(krgb, os.path.join(kdir, stem + '.png'))
            json.dump({'group': 'fires', 'fireId': f'{side}_{num}', 'fireIndex': i, 'target': k['e'].get('target', kn), 'firePosition': p,
                       'encoding': 'rgbm_pow4', 'power': RGBM_POWER, 'range': st['range'], 'premultiplyAlpha': False,
                       'width': KING_RES, 'height': KING_RES, 'cyclesSamples': samples, 'diffuseBounces': BOUNCES,
                       'lightWatts': LIGHT_W, 'lightColor': LIGHT_COLOR, 'lightReachM': LIGHT_REACH, 'distanceToKingM': round(dist, 2),
                       'model': '%s at %s' % (k['e']['glb'], k['e'].get('at', '')), 'modelFacts': k['facts'], 'placing': k['e'].get('placing', 'world coordinates in the file'),
                       'bakeSeconds': round(time.time() - t1, 1),
                       'stats': {'peak': st['range'], 'mean': st['mean'], 'nonzero_fraction': st['litShare'], 'max_abs_err_over_peak': st['worstErrOverRange']}},
                      open(os.path.join(kdir, stem + '.json'), 'w'), indent=2)
            k['sheets'].append(stem)
            print('baked king', kn, 'from', lid, 'dist', round(dist, 2), 'range', st['range'], 'mean', st['mean'], flush=True)
        # write the packed sheet this torch lies on, from the raw sheets that are there
        members = [k for k, v in PACK_OF.items() if v[0] == sheet]
        px = np.zeros((res, res, 4), np.float32)
        for k in members:
            f = os.path.join(RAW, f'torch_{k}.npy')
            if os.path.exists(f):
                px[..., PACK_OF[k][1]] = np.load(f)
        rng = np.random.default_rng(1922 + sheet)
        enc = (px / PACK_RANGE) ** (1.0 / RGBM_POWER) * 255.0 + rng.uniform(-0.5, 0.5, px.shape)      # dithered: no bands in the dark
        c8 = np.clip(np.rint(enc), 0, 255); c8[..., 3] = np.maximum(c8[..., 3], 1)                    # alpha never 0: a decoder may drop colour there
        spec = oiio.ImageSpec(res, res, 4, 'uint8')
        spec.attribute('oiio:UnassociatedAlpha', 1); spec.attribute('png:compressionLevel', 9); spec.attribute('oiio:ColorSpace', 'linear')
        pth = os.path.join(OUT, f'pack_{sheet}.png'); out = oiio.ImageOutput.create(pth)
        if out is None or not out.open(pth, spec):
            raise RuntimeError(oiio.geterror())
        out.write_image(c8.astype(np.uint8)); out.close()
        json.dump({'what': 'Baked light of the wall torches of Area 7. Four torches to a sheet, one channel a torch: light = flame colour x range x (channel / 255)^4. The world adds the channels of the torches that burn.',
                   'encoding': PACK_ENCODING, 'power': RGBM_POWER, 'premultiplyAlpha': False, 'width': res, 'height': res,
                   'sheets': sorted({l['file'] for l in layers.values()}),
                   'cyclesSamples': samples, 'diffuseBounces': BOUNCES, 'emitter': EMITTER, 'indirectClamp': INDIRECT_CLAMP, 'lightWatts': LIGHT_W, 'lightColor': LIGHT_COLOR,
                   'lightReachM': LIGHT_REACH,
                   'kingsInBake': ('King 1 as his model (bay1/king_left1.glb at %s); ' % KING1_AT) + ''.join('%s as his model (%s at %s); ' % (k['e']['name'], k['e']['glb'], k['e'].get('at', '')) for k in others) + 'the others as the layout solids at %.1f of width and depth' % KING_BOX,
                   'layers': sorted(layers.values(), key=lambda l: l['torchIndex'])}, open(idx_path, 'w'), indent=1)
    print('king 1 sheets:', kings_sheets)
    for k in others:
        print('king', k['e']['name'], 'sheets:', k['sheets'])
        if k['cover'] is not None:
            np.save(os.path.join(RAW, k['e']['name'] + '_cover.npy'), k['cover'])
    if king_cover is not None:
        np.save(os.path.join(RAW, 'king1_cover.npy'), king_cover)      # king_uv.py checks it against the file's second UV set


if __name__ == '__main__':
    main()
