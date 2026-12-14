"""Bakes the wall torches' light for the hall AS IT STANDS IN public/ plus the near end wall, one sheet a torch.

  B=.tools/blender-4.5.17-linux-x64/blender
  $B -b --python pipeline/blender/gallery_hall/bake_end_wall_south.py -- \
     --placement public/assets/gallery/architecture/placement.json --out RAW_DIR \
     --res 1024 --samples 512 --threads 4 --torches all --only end_wall_south
  (--glbs '{"end_wall_south": "/abs/path/OUT.glb"}' bakes a glb that is not yet under public/.)

Recipe: reports/gallery/q3-end-wall-south-RECIPE.md.

The hall is not rebuilt: every placing of the placement file is its own glb from public/assets/gallery/architecture
at its own place, its second UV set moved into its own rectangle of the sheet. The emitter, the window of its reach,
the bounce's gain, the kings' stand-ins, the samples and the softening are those of
pipeline/blender/gallery/architecture/bake_lightmaps.py at f69e8aa (follow-up 13, the bake the sheets on main come from).
Only the scalar sheets are written (numpy, row 0 at the top): the caller copies the near wall's rectangle into the packs.
King 1 stands here as the layout's solid too (f69e8aa had his model): a shadow caster only.
"""
import bpy, sys, os, json, math, time
import numpy as np
from mathutils import Matrix

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..'))
ASSETS = os.path.join(REPO, 'public', 'assets', 'gallery', 'architecture')
MAPS = os.path.join(ASSETS, 'maps')
ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(name, default=None):
    return ARGS[ARGS.index(name) + 1] if name in ARGS else default

LIGHT_COLOR = (1.0, 0.60, 0.27); LIGHT_W = 500.0; LIGHT_REACH = 10.0; KING_BOX = 0.45
PACK_RANGE = 12.0; INDIRECT_CLAMP = 12.0; BOUNCES = 8; BOUNCE_GAIN = 3.0
FLAME = [(-0.03, 0.13, 0.22), (0.14, 0.15, 0.30), (0.31, 0.13, 0.28), (0.47, 0.09, 0.20)]
GLOW = [(0.68, 0.12, 260.0), (1.00, 0.12, 150.0), (1.40, 0.12, 60.0), (2.00, 0.20, 90.0, 2.2, 0.90), (2.60, 0.12, 35.0, 1.1, 0.95),
        (2.00, 0.20, 45.0, 2.2, 0.90, 1.75), (2.00, 0.20, 45.0, 2.2, 0.90, -1.75, [2, 3, 5, 6, 7, 8, 9]),
        (-0.50, 0.12, 70.0, 1.8, 0.30, 0.80), (0.50, 0.12, 70.0, 1.8, 0.30, 0.80), (-0.50, 0.12, 70.0, 1.8, 0.30, -0.80), (0.50, 0.12, 70.0, 1.8, 0.30, -0.80),
        (2.00, 0.20, 130.0, 2.2, 0.90, 0.70, [2]), (2.00, 0.20, 90.0, 2.2, 0.90, 1.75, [2]), (2.00, 0.20, 50.0, 2.2, 0.90, -1.75, [2]),
        (-0.50, 0.25, 30.0, 5.0, 3.40, -6.15, [4]), (-0.50, 0.25, 30.0, 5.0, 3.40, -9.65, [4])]
GLOW_REACH = 1.5; GLOW_OUT = 0.40
C = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))        # the world's (x, y, z) is blender's (x, -z, y)


def soften(rgb, cover):
    acc = np.zeros_like(rgb); wsum = np.zeros(cover.shape, np.float32)
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            wgt = 2.0 if (dx == 0 and dy == 0) else 1.0
            acc += np.roll(np.roll(rgb * cover[..., None], dy, 0), dx, 1) * wgt
            wsum += np.roll(np.roll(cover, dy, 0), dx, 1) * wgt
    out = acc / np.maximum(wsum, 1e-6)[..., None]
    return np.where(cover[..., None] > 0, out, rgb)


def main():
    res = int(arg('--res', 1024)); samples = int(arg('--samples', 72)); which = arg('--torches', 'all')
    out_dir = arg('--out'); os.makedirs(out_dir, exist_ok=True)
    placement = json.load(open(arg('--placement')))
    extra_glb = json.loads(arg('--glbs', '{}'))                      # part -> path of a glb not yet under public/
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    target = bpy.data.images.new('light', res, res, alpha=False, float_buffer=True)
    src = {}; mats = {}; objs = []; obj_parts = []
    for pm in placement['placements']:
        part = pm['part']; d = placement['parts'][part]
        if d.get('alpha') or pm.get('lightFrom'):
            continue                                                  # sheets with alpha (cobwebs) take no part in the bake
        if part not in src:
            before = set(bpy.data.objects)
            bpy.ops.import_scene.gltf(filepath=extra_glb.get(part) or os.path.join(ASSETS, d['glb']))
            got = [o for o in bpy.data.objects if o not in before and o.type == 'MESH']
            assert len(got) == 1, (part, got)
            o = got[0]
            bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
            bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
            assert len(o.data.uv_layers) >= 2, part
            o.data.uv_layers[0].name = 'UVMap'; o.data.uv_layers[1].name = 'LightmapUV'
            src[part] = o
            mat = bpy.data.materials.new('bake_' + part); mat.use_nodes = True
            nt = mat.node_tree; bsdf = nt.nodes['Principled BSDF']
            bsdf.inputs['Roughness'].default_value = 1.0; bsdf.inputs['Metallic'].default_value = 0.0
            ap = os.path.join(MAPS, (d.get('mapsOf') or part) + '_albedo.png')
            tex = nt.nodes.new('ShaderNodeTexImage'); tex.image = bpy.data.images.load(ap)
            uvn = nt.nodes.new('ShaderNodeUVMap'); uvn.uv_map = 'UVMap'
            nt.links.new(uvn.outputs['UV'], tex.inputs['Vector'])
            v1 = nt.nodes.new('ShaderNodeVectorMath'); v1.operation = 'SCALE'; v1.inputs['Scale'].default_value = BOUNCE_GAIN
            v2 = nt.nodes.new('ShaderNodeVectorMath'); v2.operation = 'MINIMUM'; v2.inputs[1].default_value = (0.93, 0.93, 0.93)
            nt.links.new(tex.outputs['Color'], v1.inputs[0]); nt.links.new(v1.outputs['Vector'], v2.inputs[0])
            nt.links.new(v2.outputs['Vector'], bsdf.inputs['Base Color'])
            tn = nt.nodes.new('ShaderNodeTexImage'); tn.image = target; tn.name = 'target'; nt.nodes.active = tn
            mats[part] = mat
        o = src[part]
        ob = o.copy(); ob.data = o.data.copy(); sc.collection.objects.link(ob)
        me = ob.data
        lm = me.uv_layers['LightmapUV']; n = len(lm.data)
        uv = np.empty(n * 2, np.float32); lm.data.foreach_get('uv', uv); uv = uv.reshape(-1, 2)
        x, y, w, h = pm['lightmapRect']
        uv[:, 0] = x + uv[:, 0] * w; uv[:, 1] = y + uv[:, 1] * h
        lm.data.foreach_set('uv', uv.ravel())
        if pm.get('uvOffset'):
            u0 = me.uv_layers['UVMap']; a = np.empty(n * 2, np.float32); u0.data.foreach_get('uv', a); a = a.reshape(-1, 2)
            a[:, 0] += pm['uvOffset'][0]; a[:, 1] -= pm['uvOffset'][1]; u0.data.foreach_set('uv', a.ravel())
        me.materials.clear(); me.materials.append(mats[part])
        for poly in me.polygons:
            poly.material_index = 0
        m3 = Matrix.Translation(pm['position']) @ Matrix.Rotation(math.radians(pm['turnYDeg']), 4, 'Y')
        ob.matrix_world = C @ m3 @ C.inverted()
        objs.append(ob); obj_parts.append(part)
    for o in src.values():
        bpy.data.objects.remove(o)
    bpy.context.view_layer.update()
    only = arg('--only')                                              # bake this part alone (the rest stands by as the room): many samples on few texels
    alone = [ob for ob, part in zip(objs, obj_parts) if part == only]
    objs = [ob for ob, part in zip(objs, obj_parts) if part != only]
    bpy.ops.object.select_all(action='DESELECT')
    for ob in objs:
        ob.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    hall = bpy.context.view_layer.objects.active
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    hall.data.uv_layers.active = hall.data.uv_layers['LightmapUV']
    for m in hall.data.materials:
        m.node_tree.nodes.active = m.node_tree.nodes['target']
    bake_obj = hall
    if only:
        assert len(alone) == 1, (only, len(alone))
        bake_obj = alone[0]
        bpy.ops.object.select_all(action='DESELECT'); bake_obj.select_set(True); bpy.context.view_layer.objects.active = bake_obj
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        bake_obj.data.uv_layers.active = bake_obj.data.uv_layers['LightmapUV']
        for m in bake_obj.data.materials:
            m.node_tree.nodes.active = m.node_tree.nodes['target']
        print('baking alone:', only, 'polygons', len(bake_obj.data.polygons), flush=True)
    vs = np.empty(len(hall.data.vertices) * 3, np.float32); hall.data.vertices.foreach_get('co', vs); vs = vs.reshape(-1, 3)
    print('hall: polygons', len(hall.data.polygons), 'bounds (blender)', vs.min(0).round(2), vs.max(0).round(2), 'materials', len(hall.data.materials), flush=True)
    if arg('--debug'):
        me = hall.data; lm = me.uv_layers['LightmapUV']
        uv = np.empty(len(lm.data) * 2, np.float32); lm.data.foreach_get('uv', uv); uv = uv.reshape(-1, 2)
        mi = np.array([p.material_index for p in me.polygons]); ls = np.array([p.loop_start for p in me.polygons])
        for k, m in enumerate(me.materials):
            sel = ls[mi == k]
            print('slot', k, m.name, 'polys', int((mi == k).sum()), 'lightmap uv', uv[sel].min(0).round(3) if len(sel) else None, uv[sel].max(0).round(3) if len(sel) else None,
                  'active node', m.node_tree.nodes.active.name, 'image', m.node_tree.nodes.active.image.name, flush=True)
        print('uv layers', [u.name for u in me.uv_layers], 'active', me.uv_layers.active.name, 'render', [u.active_render for u in me.uv_layers], flush=True)
    lay = json.load(open(os.path.join(REPO, 'world', 'layout.json')))
    a7 = [a for a in lay['areas'] if str(a.get('id')) == '7'][0]
    kmat = bpy.data.materials.new('king_stand_in'); kmat.use_nodes = True
    kb = kmat.node_tree.nodes['Principled BSDF']; kb.inputs['Base Color'].default_value = (0.20, 0.14, 0.05, 1); kb.inputs['Roughness'].default_value = 1.0
    nk = 0
    for s_ in a7['solids']:
        if s_.get('kind') == 'statue' and str(s_.get('name', '')).startswith('Gold king'):
            cx, cy, cz = s_['centre']; sx, sy, sz = s_['size']
            bpy.ops.mesh.primitive_cube_add(size=1.0, location=(cx, -cz, cy))
            kob = bpy.context.view_layer.objects.active; kob.scale = (sx * KING_BOX, sz * KING_BOX, sy)
            kob.data.materials.append(kmat); kob.select_set(False); nk += 1
    print('king stand-ins in the bake:', nk, flush=True)
    world = bpy.data.worlds.new('black'); world.use_nodes = True
    world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.0; sc.world = world
    ld = bpy.data.lights.new('fire', 'POINT'); ld.color = LIGHT_COLOR; ld.energy = LIGHT_W; ld.shadow_soft_size = 0.11
    ld.use_nodes = True; nt = ld.node_tree
    em = next(n for n in nt.nodes if n.type == 'EMISSION')
    lp = nt.nodes.new('ShaderNodeLightPath')
    def math_(tree, op, a, b=None):
        n = tree.nodes.new('ShaderNodeMath'); n.operation = op
        for k, v in enumerate((a, b)):
            if v is None: continue
            if isinstance(v, (int, float)): n.inputs[k].default_value = v
            else: tree.links.new(v, n.inputs[k])
        return n.outputs[0]
    q = math_(nt, 'POWER', math_(nt, 'DIVIDE', lp.outputs['Ray Length'], LIGHT_REACH), 4.0)
    wdw = math_(nt, 'POWER', math_(nt, 'MAXIMUM', math_(nt, 'SUBTRACT', 1.0, q), 0.0), 2.0)
    nt.links.new(wdw, em.inputs['Strength'])
    lo = bpy.data.objects.new('fire', ld); sc.collection.objects.link(lo)
    extra = []
    ld.energy = LIGHT_W * FLAME[0][2]; ld.shadow_soft_size = FLAME[0][1]
    for dy, rad, share in FLAME[1:]:
        l2 = ld.copy(); l2.energy = LIGHT_W * share; l2.shadow_soft_size = rad
        o2 = bpy.data.objects.new('fire', l2); sc.collection.objects.link(o2); extra.append((o2, dy, 0.0, 0.0, l2.energy, None))
    for g in GLOW:
        dy, rad, watts = g[:3]; g_reach = g[3] if len(g) > 3 else GLOW_REACH; g_out = g[4] if len(g) > 4 else GLOW_OUT; g_dz = g[5] if len(g) > 5 else 0.0
        gl = bpy.data.lights.new('fire_glow', 'POINT'); gl.color = LIGHT_COLOR; gl.energy = watts; gl.shadow_soft_size = rad
        gl.use_nodes = True; gnt = gl.node_tree; gem = next(n for n in gnt.nodes if n.type == 'EMISSION'); glp = gnt.nodes.new('ShaderNodeLightPath')
        gq = math_(gnt, 'POWER', math_(gnt, 'DIVIDE', glp.outputs['Ray Length'], g_reach), 4.0)
        gnt.links.new(math_(gnt, 'POWER', math_(gnt, 'MAXIMUM', math_(gnt, 'SUBTRACT', 1.0, gq), 0.0), 2.0), gem.inputs['Strength'])
        go = bpy.data.objects.new('fire_glow', gl); sc.collection.objects.link(go); extra.append((go, dy, g_out, g_dz, watts, (g[6] if len(g) > 6 else None)))
    sc.render.engine = 'CYCLES'; c = sc.cycles
    c.device = 'CPU'; c.samples = samples; c.use_adaptive_sampling = False; c.sample_clamp_indirect = INDIRECT_CLAMP
    c.max_bounces = BOUNCES; c.diffuse_bounces = BOUNCES; c.glossy_bounces = 0; c.transmission_bounces = 0; c.volume_bounces = 0
    sc.render.threads_mode = 'FIXED'; sc.render.threads = int(arg('--threads', 3))
    b = sc.render.bake
    b.use_selected_to_active = False; b.use_pass_direct = True; b.use_pass_indirect = True; b.use_pass_color = False
    b.margin = 2; b.margin_type = 'EXTEND'; b.use_clear = True; b.target = 'IMAGE_TEXTURES'
    fires = [(f['name'], f['p']) for f in a7['fires']]
    want = [(i, n, p) for i, (n, p) in enumerate(fires) if which == 'all' or n.split(', ')[-1] in which.split(',')]
    col = np.array(LIGHT_COLOR, np.float32)
    for i, name, p in want:
        t0 = time.time()
        side, num = name.split(', ')[-1].split(' ')
        lid = f'torch_{side}_{num}'
        lo.location = (p[0], -p[2], p[1] + FLAME[0][0])
        for o2, dy, out_, dz_, w_, nums_ in extra:
            o2.data.energy = w_ if (nums_ is None or int(num) in nums_) else 0.0
            o2.location = (p[0] - out_ * (1.0 if p[0] > 0 else -1.0), -(p[2] + dz_), p[1] + dy)
        bpy.ops.object.select_all(action='DESELECT'); bake_obj.select_set(True); bpy.context.view_layer.objects.active = bake_obj
        bpy.ops.object.bake(type='DIFFUSE')
        raw = np.empty(res * res * 4, np.float32); target.pixels.foreach_get(raw)
        rgb = np.flipud(raw.reshape(res, res, 4)[..., :3])
        cover = (rgb.max(axis=2) > 0).astype(np.float32)
        if not only:
            rgb = soften(rgb, cover)                                  # a part baked alone is saved as baked: the caller filters it
        sc_ = np.clip((rgb * col[None, None, :]).sum(-1) / float((col * col).sum()), 0.0, PACK_RANGE).astype(np.float32)
        np.save(os.path.join(out_dir, lid + '.npy'), sc_)
        print('baked', lid, 'torchIndex', i, 'fire', p, 'mean', round(float(sc_.mean()), 6), 'seconds', round(time.time() - t0, 1), flush=True)
    print('SOUTH_BAKE_DONE', flush=True)


if __name__ == '__main__':
    main()
