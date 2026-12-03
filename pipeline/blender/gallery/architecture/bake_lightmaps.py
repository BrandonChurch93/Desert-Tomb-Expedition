"""Bakes the light of each wall torch on the whole hall, one sheet a torch (Cycles, CPU).

  B=.tools/blender-4.5.17-linux-x64/blender
  $B -b --python pipeline/blender/gallery/architecture/bake_lightmaps.py -- --torches look      (the six LOOK has lit)
  $B -b --python pipeline/blender/gallery/architecture/bake_lightmaps.py -- --torches all       (all sixteen)
  options: --res 1024  --samples 96

Every placing of build_hall.py is copied into one mesh whose LightmapUV lies in the placing's own
rectangle of the sheet (placement.json, lightmapRect). One point light stands at one torch's fire
point (world/layout.json, fires), the world is black, and the diffuse light that reaches every
surface (direct and bounced, without the surface's own colour) is baked into the sheet. Each
surface takes part in the bounce with the colour of its painted albedo map. The sheet is stored as
Phase 0 stores baked light (pipeline/blender/test/encode.py): 8-bit RGBA PNG, linear =
(rgb/255) * (a/255)^4 * range, alpha not premultiplied, row 0 at the top (v = 1). A torch's sheet
is a layer of its own: the world adds the layers of the torches that burn.

The kings are other builders' and are not in this bake: no king casts a shadow in these sheets.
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
KING_BOX = 0.7                        # the layout's king solids, 0.8 x 3.5 x 1.0 m, taken at this share of width and depth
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
                nt.links.new(uvn.outputs['UV'], tex.inputs['Vector']); nt.links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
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
    # the kings are other builders': here each stands in as the layout's own solid, so that he casts his shadow into
    # the sheets (wall behind him, floor and plinth beside him). He is not baked and not exported.
    import json as _json
    lay = _json.load(open(os.path.join(D.REPO, 'world', 'layout.json')))
    kmat = bpy.data.materials.new('king_stand_in'); kmat.use_nodes = True
    kb = kmat.node_tree.nodes['Principled BSDF']; kb.inputs['Base Color'].default_value = (0.20, 0.14, 0.05, 1); kb.inputs['Roughness'].default_value = 1.0
    nk = 0
    for s_ in lay['areas'][7]['solids']:
        if s_.get('kind') == 'statue' and str(s_.get('name', '')).startswith('Gold king'):
            cx, cy, cz = s_['centre']; sx, sy, sz = s_['size']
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
    nt.links.new(wdw, em.inputs['Strength'])
    lo = bpy.data.objects.new('fire', ld); sc.collection.objects.link(lo)
    sc.render.engine = 'CYCLES'; c = sc.cycles
    c.device = 'CPU'; c.samples = samples; c.use_adaptive_sampling = False; c.sample_clamp_indirect = 1.0
    c.max_bounces = 4; c.diffuse_bounces = 4; c.glossy_bounces = 0; c.transmission_bounces = 0; c.volume_bounces = 0
    sc.render.threads_mode = 'FIXED'; sc.render.threads = int(BH.arg('--threads', 4))
    b = sc.render.bake
    b.use_selected_to_active = False; b.use_pass_direct = True; b.use_pass_indirect = True; b.use_pass_color = False
    b.margin = 2; b.margin_type = 'EXTEND'; b.use_clear = True; b.target = 'IMAGE_TEXTURES'
    os.makedirs(OUT, exist_ok=True)
    idx_path = os.path.join(OUT, 'lightmaps.json')
    index = json.load(open(idx_path)) if os.path.exists(idx_path) else {}
    layers = {l['id']: l for l in index.get('layers', [])} if index.get('width') == res else {}
    want = [(i, n, p) for i, (n, p) in enumerate(D.FIRES) if which == 'all' or (which == 'look' and n in D.LOOK_LIT) or n.split(', ')[-1] in which.split(',')]
    for i, name, p in want:
        t0 = time.time()
        side, num = name.split(', ')[-1].split(' ')
        lid = f'torch_{side}_{num}'
        lo.location = (p[0], -p[2], p[1] + 0.08)
        bpy.ops.object.bake(type='DIFFUSE')
        raw = np.empty(res * res * 4, np.float32); target.pixels.foreach_get(raw)
        rgb = np.flipud(raw.reshape(res, res, 4)[..., :3])
        cover = (rgb.max(axis=2) > 0).astype(np.float32)
        rgb = soften(rgb, cover)
        st = write_rgbm(rgb, os.path.join(OUT, lid + '.png'))
        layers[lid] = {'id': lid, 'name': name, 'torchIndex': i, 'firePosition': p, 'file': lid + '.png', 'range': st['range'],
                       'mean': round(st['mean'], 6), 'litShare': round(st['litShare'], 4), 'worstErrOverRange': st['worstErrOverRange'],
                       'bytes': st['bytes'], 'bakeSeconds': round(time.time() - t0, 1)}
        print('baked', lid, layers[lid], flush=True)
        json.dump({'what': 'Baked light of the wall torches of Area 7, one sheet a torch; the world adds the sheets of the torches that burn.',
                   'encoding': 'rgbm_pow4', 'power': RGBM_POWER, 'premultiplyAlpha': False, 'width': res, 'height': res,
                   'cyclesSamples': samples, 'diffuseBounces': 4, 'lightWatts': LIGHT_W, 'lightColor': LIGHT_COLOR,
                   'lightReachM': LIGHT_REACH, 'kingsInBake': 'the layout solids, at %.1f of width and depth' % KING_BOX, 'layers': sorted(layers.values(), key=lambda l: l['torchIndex'])}, open(idx_path, 'w'), indent=1)


if __name__ == '__main__':
    main()
