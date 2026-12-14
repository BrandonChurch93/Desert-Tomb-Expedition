import bpy, numpy as np
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath='/home/user/workspace/dte/public/assets/gallery/architecture/beam.glb')
for o in bpy.data.objects:
    print('OBJ', o.name, o.type, 'parent', o.parent, 'loc', tuple(o.location), 'rot', tuple(o.rotation_euler), 'scale', tuple(o.scale))
    if o.type == 'MESH':
        me = o.data; print('  polys', len(me.polygons), 'verts', len(me.vertices), 'uv', [u.name for u in me.uv_layers], 'mats', [m.name if m else None for m in me.materials])
        for u in me.uv_layers:
            a = np.empty(len(u.data) * 2, np.float32); u.data.foreach_get('uv', a); a = a.reshape(-1, 2); print('  ', u.name, a.min(0), a.max(0), 'nan', int(np.isnan(a).sum()))
        co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); print('  co', co.min(0), co.max(0))
        ar = np.array([p.area for p in me.polygons]); print('  area sum', ar.sum(), 'zero-area', int((ar < 1e-10).sum()))
o = [o for o in bpy.data.objects if o.type == 'MESH'][0]; me = o.data
pn = np.array([p.normal[:] for p in me.polygons]); pc = np.array([p.center[:] for p in me.polygons]); ar = np.array([p.area for p in me.polygons])
cn = np.array([me.corner_normals[p.loop_start].vector[:] for p in me.polygons])
print('  winding normal . stored normal: share > 0 by area', float(ar[(pn * cn).sum(1) > 0].sum() / ar.sum()))
low = pc[:, 2] < 0.02
print('  underside polys', int(low.sum()), 'winding normal z mean', float(pn[low, 2].mean()), 'stored normal z mean', float(cn[low, 2].mean()))
out = np.abs(pc[:, 0]) > 1.15
print('  outer side polys', int(out.sum()), 'winding n.x * sign(x) mean', float((pn[out, 0] * np.sign(pc[out, 0])).mean()))
