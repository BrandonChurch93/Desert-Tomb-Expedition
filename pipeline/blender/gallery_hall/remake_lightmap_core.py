"""Deterministic Blender 4.5.17 Cycles remake of the Area 7 hall lightmap packs (Dec 14, 2026 remake).

IMPORTANT: This is a newly authored remake script (Dec 14, 2026), NOT the original Dec 3-4 source script.
Its output replaces public/assets/gallery/architecture/lightmaps/pack_0.png .. pack_3.png directly from
the hall architecture GLBs, placement.json, albedo maps, bay1/king_left1.glb, and world/layout.json.

Invoked by the per-map kept scripts:
  pipeline/blender/gallery_hall/remake_lightmap_pack_0.py
  pipeline/blender/gallery_hall/remake_lightmap_pack_1.py
  pipeline/blender/gallery_hall/remake_lightmap_pack_2.py
  pipeline/blender/gallery_hall/remake_lightmap_pack_3.py

Usage:
  blender -b --python pipeline/blender/gallery_hall/remake_lightmap_pack_0.py [-- --out /path/to/pack_0.png]
"""
import os
import sys
import json
import math
import time
import zlib
import struct
import hashlib
import numpy as np
import bpy
from mathutils import Euler

sys.dont_write_bytecode = True

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..'))
ARCH_DIR = os.path.join(REPO, 'public', 'assets', 'gallery', 'architecture')
MAPS_DIR = os.path.join(ARCH_DIR, 'maps')
OUT_DIR = os.path.join(ARCH_DIR, 'lightmaps')
KING1_GLB = os.path.join(REPO, 'public', 'assets', 'gallery', 'bay1', 'king_left1.glb')
LAYOUT_JSON = os.path.join(REPO, 'world', 'layout.json')

RES = 1024
SAMPLES = 72
BOUNCES = 8
INDIRECT_CLAMP = 12.0
BOUNCE_GAIN = 3.0
LIGHT_COLOR = (1.0, 0.60, 0.27)
LIGHT_W = 500.0
LIGHT_REACH = 10.0
KING_BOX = 0.45
PACK_RANGE = 12.0
RGBM_POWER = 4
THREADS = 4

FLAME = [
    (-0.03, 0.13, 0.22),
    (0.14, 0.15, 0.30),
    (0.31, 0.13, 0.28),
    (0.47, 0.09, 0.20),
]

NOT4 = [2, 3, 5, 6, 7, 8, 9]
MAIN_W = 12.0
INNER_W = 0.0
GLOW_REACH = 1.5
GLOW_OUT = 0.40
GLOW = [
    (0.68, 0.12, 260.0),
    (1.00, 0.12, 150.0),
    (1.40, 0.12, 60.0),
    (2.00, 0.20, MAIN_W, 2.2, 0.90, 0.0, NOT4),
    (2.60, 0.12, INNER_W, 1.1, 0.95, 0.0, NOT4),
    (2.00, 0.20, 32.0, 2.2, 0.90, 1.75, NOT4),
    (2.00, 0.20, 32.0, 2.2, 0.90, -1.75, NOT4),
    (-0.50, 0.12, 70.0, 1.8, 0.30, 0.80),
    (0.50, 0.12, 70.0, 1.8, 0.30, 0.80),
    (-0.50, 0.12, 70.0, 1.8, 0.30, -0.80),
    (0.50, 0.12, 70.0, 1.8, 0.30, -0.80),
    (2.00, 0.20, 115.0, 2.2, 0.90, 0.70, [2]),
    (2.00, 0.20, 70.0, 2.2, 0.90, 1.75, [2]),
    (-0.50, 0.25, 60.0, 5.0, 3.40, -3.00, [4]),
    (-0.50, 0.25, 92.0, 5.0, 3.40, -6.15, [4]),
    (-0.50, 0.25, 100.0, 5.0, 3.40, -9.65, [4]),
    (0.60, 0.15, 8.0, 1.5, -0.50, 1.09, ['right_2']),
    (0.60, 0.15, 8.0, 1.5, -0.50, 2.61, ['right_2']),
]

OVER_A = 0.92
OVER_B_BEAM = 0.72
OVER_B_CEILING = 0.80
ZONE_A = 0.50
ZONE_R = 0.16
SHADE_SIGN = 1.0
FILL_NO_BOUNCE = True

PACK_MEMBERS = (
    ('left_2', 'left_3', 'left_4', 'right_2'),
    ('right_3', 'right_4', 'left_5', 'right_5'),
    ('left_6', 'left_7', 'right_6', 'right_7'),
    ('left_8', 'left_9', 'right_8', 'right_9'),
)


def parse_cli():
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    out_path = None
    i = 0
    while i < len(argv):
        if argv[i] == '--out' and i + 1 < len(argv):
            out_path = argv[i + 1]
            i += 2
        else:
            i += 1
    return out_path


def write_deterministic_rgba_png(arr_u8, path):
    """Write a metadata-free 8-bit RGBA PNG (IHDR + IDAT + IEND only) for byte-for-byte determinism."""
    h, w, c = arr_u8.shape
    assert c == 4 and arr_u8.dtype == np.uint8
    raw = b''.join(b'\x00' + arr_u8[y].tobytes() for y in range(h))
    compressed = zlib.compress(raw, 9)

    def chunk(tag, data):
        return struct.pack('>I', len(data)) + tag + data + struct.pack('>I', zlib.crc32(tag + data) & 0xFFFFFFFF)

    ihdr = struct.pack('>IIBBBBB', w, h, 8, 6, 0, 0, 0)
    png = b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', ihdr) + chunk(b'IDAT', compressed) + chunk(b'IEND', b'')
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    tmp = path + '.tmp'
    with open(tmp, 'wb') as f:
        f.write(png)
    os.replace(tmp, path)
    return len(png), hashlib.sha256(png).hexdigest()


def soften(rgb, cover):
    """One pass of a 3x3 weighted mean over covered texels, never bleeding across empty texels."""
    acc = np.zeros_like(rgb)
    wsum = np.zeros(cover.shape, np.float32)
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            wgt = 2.0 if (dx == 0 and dy == 0) else 1.0
            acc += np.roll(np.roll(rgb * cover[..., None], dy, 0), dx, 1) * wgt
            wsum += np.roll(np.roll(cover, dy, 0), dx, 1) * wgt
    out = acc / np.maximum(wsum, 1e-6)[..., None]
    return np.where(cover[..., None] > 0, out, rgb)


def overhead_factor(placements, res, w_start):
    """Fade bounced overhead light on beams and star ceiling past the lit bay zone."""
    f = np.ones((res, res), np.float32)
    for pm in placements:
        if pm.get('part') not in ('beam', 'ceiling'):
            continue
        u0, v0, w, h = pm['lightmapRect']
        b_ = OVER_B_CEILING if pm['part'] == 'ceiling' else OVER_B_BEAM
        c0 = max(0, int(np.floor(u0 * res)) - 2)
        c1 = min(res, int(np.ceil((u0 + w) * res)) + 2)
        r0 = max(0, res - int(np.ceil((v0 + h) * res)) - 2)
        r1 = min(res, res - int(np.floor(v0 * res)) + 2)
        frac = np.clip(((np.arange(c0, c1) + 0.5) / res - u0) / w, 0.0, 1.0)
        if pm.get('turnYDeg', 0) == 180:
            frac = 1.0 - frac
        t = np.clip((70.2 + frac * 34.3 - w_start) / 3.0, 0.0, 1.0)
        f[r0:r1, c0:c1] *= (1.0 - b_ * t * t * (3.0 - 2.0 * t))[None, :].astype(np.float32)
    return f


def import_part_mesh(glb_path, name):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=glb_path)
    got = [o for o in bpy.data.objects if o not in before and o.type == 'MESH']
    if not got:
        raise RuntimeError('No mesh imported from ' + glb_path)
    bpy.ops.object.select_all(action='DESELECT')
    for o in got:
        o.select_set(True)
    bpy.context.view_layer.objects.active = got[0]
    if len(got) > 1:
        bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active
    bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    if name == 'beam':
        # beam.glb's hidden back (-x, inside the wall) and top (+z) cap faces overlap the
        # entire UV2 rectangle and would overwrite the visible aisle (+x) and underside (-z)
        # faces with black during baking. Keep only visible faces in the baked mesh and give
        # them the exact girth UV2 layout read by wrap_beam_second_uv.py:
        #   aisle face (+x, z in [0, 1]):   v in [0.6793, 0.9980] (Blender v-up)
        #   underside (-z, x in [-1.2, 1.2]): v in [0.0020, 0.6793] (wall -> aisle)
        import bmesh
        bm = bmesh.new()
        bm.from_mesh(ob.data)
        to_del = [f for f in bm.faces if f.normal.x < -0.5 or f.normal.z > 0.5]
        if to_del:
            bmesh.ops.delete(bm, geom=to_del, context='FACES')
        uv_lm = bm.loops.layers.uv[1]
        for f in bm.faces:
            if f.normal.z < -0.5:
                for loop in f.loops:
                    co = loop.vert.co
                    t = min(max((co.x + 1.2) / 2.4, 0.0), 1.0)
                    loop[uv_lm].uv.y = 0.0020 + t * (0.6793 - 0.0020)
            else:
                for loop in f.loops:
                    co = loop.vert.co
                    t = min(max(co.z / 1.0, 0.0), 1.0)
                    loop[uv_lm].uv.y = 0.6793 + t * (0.9980 - 0.6793)
        bm.to_mesh(ob.data)
        bm.free()
        ob.data.update()
    me = ob.data.copy()
    me.name = 'proto_' + name
    # Remove temporary imported objects (empties + mesh)
    for o in list(bpy.data.objects):
        if o not in before:
            bpy.data.objects.remove(o, do_unlink=True)
    return me


def build_hall_and_shadow_casters(placement, layout):
    sc = bpy.context.scene
    parts_meta = placement['parts']
    placements = placement['placements']

    # Import each non-alpha architecture part mesh once
    proto = {}
    for pname, meta in parts_meta.items():
        if meta.get('lightmapChartM') is None or meta.get('alpha', False):
            continue
        proto[pname] = import_part_mesh(os.path.join(ARCH_DIR, meta['glb']), pname)

    target = bpy.data.images.new('light', RES, RES, alpha=False, float_buffer=True)

    # Create bounce materials per part
    mats = {}
    for pname, meta in parts_meta.items():
        if pname not in proto:
            continue
        mat = bpy.data.materials.new('bake_' + pname)
        mat.use_nodes = True
        nt = mat.node_tree
        bsdf = nt.nodes['Principled BSDF']
        bsdf.inputs['Roughness'].default_value = 1.0
        bsdf.inputs['Metallic'].default_value = 0.0
        maps_of = meta.get('mapsOf') or pname
        ap = os.path.join(MAPS_DIR, maps_of + '_albedo.png')
        if os.path.exists(ap):
            tex = nt.nodes.new('ShaderNodeTexImage')
            tex.image = bpy.data.images.load(ap)
            uvn = nt.nodes.new('ShaderNodeUVMap')
            uvn.uv_map = 'UVMap'
            nt.links.new(uvn.outputs['UV'], tex.inputs['Vector'])
            v1 = nt.nodes.new('ShaderNodeVectorMath')
            v1.operation = 'SCALE'
            v1.inputs['Scale'].default_value = BOUNCE_GAIN
            v2 = nt.nodes.new('ShaderNodeVectorMath')
            v2.operation = 'MINIMUM'
            v2.inputs[1].default_value = (0.93, 0.93, 0.93)
            nt.links.new(tex.outputs['Color'], v1.inputs[0])
            nt.links.new(v1.outputs['Vector'], v2.inputs[0])
            nt.links.new(v2.outputs['Vector'], bsdf.inputs['Base Color'])
        else:
            bsdf.inputs['Base Color'].default_value = (0.4, 0.35, 0.28, 1.0)
        tn = nt.nodes.new('ShaderNodeTexImage')
        tn.image = target
        tn.name = 'target'
        nt.nodes.active = tn
        mats[pname] = mat

    # Instantiate every non-cobweb placement into world space with packed LightmapUV
    objs = []
    for idx, r in enumerate(placements):
        pname = r['part']
        if pname not in proto:
            continue
        me = proto[pname].copy()
        me.uv_layers[0].name = 'UVMap'
        me.uv_layers[1].name = 'LightmapUV'
        if r.get('uvOffset'):
            ox, oy = r['uvOffset']
            u0 = me.uv_layers['UVMap']
            n0 = len(u0.data)
            arr0 = np.empty(n0 * 2, np.float32)
            u0.data.foreach_get('uv', arr0)
            arr0 = arr0.reshape(-1, 2)
            arr0[:, 0] += ox
            arr0[:, 1] += oy
            u0.data.foreach_set('uv', arr0.ravel())
        lm = me.uv_layers['LightmapUV']
        n = len(lm.data)
        uv = np.empty(n * 2, np.float32)
        lm.data.foreach_get('uv', uv)
        uv = uv.reshape(-1, 2)
        rx, ry, rw, rh = r['lightmapRect']
        uv[:, 0] = rx + uv[:, 0] * rw
        uv[:, 1] = ry + uv[:, 1] * rh
        lm.data.foreach_set('uv', uv.ravel())
        me.materials.clear()
        me.materials.append(mats[pname])
        for poly in me.polygons:
            poly.material_index = 0
        ob = bpy.data.objects.new(f'hall_{idx:02d}_{pname}', me)
        px, py, pz = r['position']
        ob.location = (px, -pz, py)
        ob.rotation_euler = Euler((0.0, 0.0, math.radians(r.get('turnYDeg', 0.0))), 'XYZ')
        sc.collection.objects.link(ob)
        objs.append(ob)

    bpy.ops.object.select_all(action='DESELECT')
    for ob in objs:
        ob.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    hall = bpy.context.view_layer.objects.active
    hall.name = 'Hall_Baked'
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    hall.data.uv_layers.active = hall.data.uv_layers['LightmapUV']
    for m in hall.data.materials:
        m.node_tree.nodes.active = m.node_tree.nodes['target']

    # Shadow casters: King 1 (real GLB) + 15 other kings (layout solids at KING_BOX)
    kmat = bpy.data.materials.new('king_stand_in')
    kmat.use_nodes = True
    kb = kmat.node_tree.nodes['Principled BSDF']
    kb.inputs['Base Color'].default_value = (0.20, 0.14, 0.05, 1.0)
    kb.inputs['Roughness'].default_value = 1.0

    king_here = os.path.exists(KING1_GLB)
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
        king1 = bpy.context.view_layer.objects.active
        bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        km = bpy.data.materials.new('king1_caster')
        km.use_nodes = True
        kbs = km.node_tree.nodes['Principled BSDF']
        kbs.inputs['Base Color'].default_value = (0.70, 0.50, 0.22, 1.0)
        kbs.inputs['Roughness'].default_value = 0.8
        kbs.inputs['Metallic'].default_value = 0.0
        king1.data.materials.clear()
        king1.data.materials.append(km)
        king1.select_set(False)

    for s_ in layout['areas'][7]['solids']:
        if s_.get('kind') == 'statue' and str(s_.get('name', '')).startswith('Gold king'):
            cx, cy, cz = s_['centre']
            sx, sy, sz = s_['size']
            if king_here and abs(cx - (-3.45)) < 0.6 and abs(cz - (-75.4)) < 0.6:
                continue
            bpy.ops.mesh.primitive_cube_add(size=1.0, location=(cx, -cz, cy))
            kob = bpy.context.view_layer.objects.active
            kob.scale = (sx * KING_BOX, sz * KING_BOX, sy)
            kob.data.materials.append(kmat)
            kob.select_set(False)

    return hall, target


def build_torch_rig(sc):
    world = bpy.data.worlds.new('black')
    world.use_nodes = True
    world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.0
    sc.world = world

    ld = bpy.data.lights.new('fire', 'POINT')
    ld.color = LIGHT_COLOR
    ld.energy = LIGHT_W * FLAME[0][2]
    ld.shadow_soft_size = FLAME[0][1]
    ld.use_nodes = True
    nt = ld.node_tree
    em = next(n for n in nt.nodes if n.type == 'EMISSION')
    lp = nt.nodes.new('ShaderNodeLightPath')

    def mnode(op, a, b=None):
        n = nt.nodes.new('ShaderNodeMath')
        n.operation = op
        for k, v in enumerate((a, b)):
            if v is None:
                continue
            if isinstance(v, (int, float)):
                n.inputs[k].default_value = v
            else:
                nt.links.new(v, n.inputs[k])
        return n.outputs[0]

    q = mnode('POWER', mnode('DIVIDE', lp.outputs['Ray Length'], LIGHT_REACH), 4.0)
    wdw = mnode('POWER', mnode('MAXIMUM', mnode('SUBTRACT', 1.0, q), 0.0), 2.0)

    geo = nt.nodes.new('ShaderNodeNewGeometry')
    vsc = nt.nodes.new('ShaderNodeVectorMath')
    vsc.operation = 'SCALE'
    nt.links.new(geo.outputs['Incoming'], vsc.inputs[0])
    nt.links.new(mnode('MULTIPLY', lp.outputs['Ray Length'], SHADE_SIGN), vsc.inputs['Scale'])
    vad = nt.nodes.new('ShaderNodeVectorMath')
    vad.operation = 'ADD'
    nt.links.new(geo.outputs['Position'], vad.inputs[0])
    nt.links.new(vsc.outputs['Vector'], vad.inputs[1])
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(vad.outputs['Vector'], sep.inputs[0])

    def smooth(v, a, b):
        n = nt.nodes.new('ShaderNodeMapRange')
        n.interpolation_type = 'SMOOTHSTEP'
        for k, q_ in ((0, v), (1, a), (2, b)):
            if isinstance(q_, (int, float)):
                n.inputs[k].default_value = q_
            else:
                nt.links.new(q_, n.inputs[k])
        n.inputs[3].default_value = 0.0
        n.inputs[4].default_value = 1.0
        return n.outputs[0]

    wst = nt.nodes.new('ShaderNodeValue')
    wst.name = 'w_start'
    wst.outputs[0].default_value = 1000.0
    azn = nt.nodes.new('ShaderNodeValue')
    azn.name = 'a_zone'
    azn.outputs[0].default_value = 0.0
    azr = nt.nodes.new('ShaderNodeValue')
    azr.name = 'a_zone_r'
    azr.outputs[0].default_value = 0.0

    s_over = mnode('MULTIPLY', smooth(sep.outputs['Y'], wst.outputs[0], mnode('ADD', wst.outputs[0], 3.0)), smooth(sep.outputs['Z'], 0.8, 1.8))
    f_over = mnode('SUBTRACT', 1.0, mnode('MULTIPLY', s_over, OVER_A))
    s_zone = mnode('MULTIPLY', smooth(mnode('MULTIPLY', sep.outputs['X'], -1.0), 4.0, 4.3),
                   mnode('MULTIPLY', smooth(sep.outputs['Y'], 72.8, 73.3), mnode('SUBTRACT', 1.0, smooth(sep.outputs['Y'], 76.9, 77.4))))
    f_zone = mnode('SUBTRACT', 1.0, mnode('MULTIPLY', s_zone, azn.outputs[0]))
    s_zone_r = mnode('MULTIPLY', smooth(sep.outputs['X'], 4.0, 4.3),
                     mnode('MULTIPLY', smooth(sep.outputs['Y'], 72.8, 73.3), mnode('SUBTRACT', 1.0, smooth(sep.outputs['Y'], 76.9, 77.4))))
    f_zone_r = mnode('ADD', 1.0, mnode('MULTIPLY', s_zone_r, azr.outputs[0]))

    nt.links.new(mnode('MULTIPLY', wdw, mnode('MULTIPLY', f_over, mnode('MULTIPLY', f_zone, f_zone_r))), em.inputs['Strength'])
    lo = bpy.data.objects.new('fire', ld)
    sc.collection.objects.link(lo)

    extra = []
    for dy, rad, share in FLAME[1:]:
        l2 = ld.copy()
        l2.energy = LIGHT_W * share
        l2.shadow_soft_size = rad
        o2 = bpy.data.objects.new('fire', l2)
        sc.collection.objects.link(o2)
        extra.append((o2, dy, 0.0, 0.0, l2.energy, None))

    for g in GLOW:
        dy, rad, watts = g[:3]
        g_reach = g[3] if len(g) > 3 else GLOW_REACH
        g_out = g[4] if len(g) > 4 else GLOW_OUT
        g_dz = g[5] if len(g) > 5 else 0.0
        gl = bpy.data.lights.new('fire_glow', 'POINT')
        gl.color = LIGHT_COLOR
        gl.energy = watts
        gl.shadow_soft_size = rad
        if g_out >= 3.0 and FILL_NO_BOUNCE:
            gl.cycles.max_bounces = 0
        gl.use_nodes = True
        gnt = gl.node_tree
        gem = next(n for n in gnt.nodes if n.type == 'EMISSION')
        glp = gnt.nodes.new('ShaderNodeLightPath')

        def gm(op, a, b=None):
            n = gnt.nodes.new('ShaderNodeMath')
            n.operation = op
            for k, v in enumerate((a, b)):
                if v is None:
                    continue
                if isinstance(v, (int, float)):
                    n.inputs[k].default_value = v
                else:
                    gnt.links.new(v, n.inputs[k])
            return n.outputs[0]

        gq = gm('POWER', gm('DIVIDE', glp.outputs['Ray Length'], g_reach), 4.0)
        gnt.links.new(gm('POWER', gm('MAXIMUM', gm('SUBTRACT', 1.0, gq), 0.0), 2.0), gem.inputs['Strength'])
        go = bpy.data.objects.new('fire_glow', gl)
        sc.collection.objects.link(go)
        extra.append((go, dy, g_out, g_dz, watts, (g[6] if len(g) > 6 else None)))

    return lo, ld, extra


def bake_pack(pack_index, out_path=None):
    assert pack_index in (0, 1, 2, 3)
    if out_path is None:
        out_path = os.path.join(OUT_DIR, f'pack_{pack_index}.png')

    t_start = time.time()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    placement = json.load(open(os.path.join(ARCH_DIR, 'placement.json')))
    layout = json.load(open(LAYOUT_JSON))

    sc = bpy.context.scene
    hall, target = build_hall_and_shadow_casters(placement, layout)
    lo, ld, extra = build_torch_rig(sc)

    # Configure deterministic Cycles CPU bake
    sc.render.engine = 'CYCLES'
    c = sc.cycles
    c.device = 'CPU'
    c.samples = SAMPLES
    c.use_adaptive_sampling = False
    c.use_animated_seed = False
    c.sample_clamp_indirect = INDIRECT_CLAMP
    c.max_bounces = BOUNCES
    c.diffuse_bounces = BOUNCES
    c.glossy_bounces = 0
    c.transmission_bounces = 0
    c.volume_bounces = 0
    sc.render.threads_mode = 'FIXED'
    sc.render.threads = THREADS

    b = sc.render.bake
    b.use_selected_to_active = False
    b.use_pass_direct = True
    b.use_pass_indirect = True
    b.use_pass_color = False
    b.margin = 2
    b.margin_type = 'EXTEND'
    b.use_clear = True
    b.target = 'IMAGE_TEXTURES'

    # Map fire key (e.g. 'left_2') -> (torch_index, fire_position)
    fire_map = {}
    for idx, f in enumerate(layout['areas'][7]['fires']):
        side, num = f['name'].split(', ')[-1].split(' ')
        fire_map[f'{side}_{num}'] = (idx, f['p'])

    col = np.array(LIGHT_COLOR, np.float32)
    col_norm = float((col * col).sum())
    px = np.zeros((RES, RES, 4), np.float32)

    members = PACK_MEMBERS[pack_index]
    for chan, key in enumerate(members):
        t0 = time.time()
        torch_idx, p = fire_map[key]
        side, num = key.split('_')
        c.seed = 1922 + torch_idx

        y0 = p[1] + FLAME[0][0]
        lo.location = (p[0], -p[2], y0)
        for fl in [ld] + [o2.data for o2, *_ in extra if o2.name.startswith('fire') and not o2.name.startswith('fire_glow')]:
            fl.node_tree.nodes['w_start'].outputs[0].default_value = max(81.85, -p[2] - 2.0)
            fl.node_tree.nodes['a_zone'].outputs[0].default_value = ZONE_A if num == '2' else 0.0
            fl.node_tree.nodes['a_zone_r'].outputs[0].default_value = ZONE_R if num == '2' else 0.0
        for o2, dy, out_, dz_, w_, nums_ in extra:
            o2.data.energy = w_ if (nums_ is None or int(num) in nums_ or f'{side}_{num}' in nums_) else 0.0
            o2.location = (p[0] - out_ * (1.0 if p[0] > 0 else -1.0), -(p[2] + dz_), p[1] + dy)

        bpy.ops.object.select_all(action='DESELECT')
        hall.select_set(True)
        bpy.context.view_layer.objects.active = hall
        bpy.ops.object.bake(type='DIFFUSE')

        raw = np.empty(RES * RES * 4, np.float32)
        target.pixels.foreach_get(raw)
        rgb = np.flipud(raw.reshape(RES, RES, 4)[..., :3])
        cover = (rgb.max(axis=2) > 0).astype(np.float32)
        rgb = soften(rgb, cover)
        rgb = rgb * overhead_factor(placement['placements'], RES, max(81.85, -p[2] - 2.0))[..., None]
        sc_ = np.clip((rgb * col[None, None, :]).sum(-1) / col_norm, 0.0, PACK_RANGE).astype(np.float32)
        px[..., chan] = sc_
        print(f'[pack_{pack_index} ch{chan} torch_{key}] mean={sc_.mean():.6f} litShare={(sc_ > 0).mean():.4f} sec={time.time() - t0:.1f}', flush=True)

    rng = np.random.default_rng(1922 + pack_index)
    enc = (px / PACK_RANGE) ** (1.0 / RGBM_POWER) * 255.0 + rng.uniform(-0.5, 0.5, px.shape)
    c8 = np.clip(np.rint(enc), 0, 255).astype(np.uint8)
    c8[..., 3] = np.maximum(c8[..., 3], 1)

    nbytes, sha = write_deterministic_rgba_png(c8, out_path)
    print(f'[pack_{pack_index}] DONE -> {out_path} bytes={nbytes} sha256={sha} total_sec={time.time() - t_start:.1f}', flush=True)
    return out_path, nbytes, sha
