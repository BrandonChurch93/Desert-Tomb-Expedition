import bpy
import os
import sys

in_dir = sys.argv[-2]
out_dir = sys.argv[-1]
os.makedirs(out_dir, exist_ok=True)

TARGETS = {
    'clay_jars.glb':        2200,
    'spoked_wheel.glb':     1200,
    'bangles_beads.glb':    1150,
    'coins.glb':             720,
    'hero_chest.glb':       1550,
    'bronze_artifacts.glb':  850,
    'scorpion_jewel.glb':    700,
    'small_scorpion.glb':    460,
    'scarab.glb':            240,
}

def mesh_tris(obj):
    deps = bpy.context.evaluated_depsgraph_get()
    ev = obj.evaluated_get(deps)
    me = ev.to_mesh()
    me.calc_loop_triangles()
    n = len(me.loop_triangles)
    ev.to_mesh_clear()
    return n

for fname, target_tris in TARGETS.items():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    src = os.path.join(in_dir, fname)
    dst = os.path.join(out_dir, fname)
    bpy.ops.import_scene.gltf(filepath=src)

    # Remove armatures & unparent skinned meshes (keeping world transform) for static/instanced meshes
    if fname in ('small_scorpion.glb', 'scarab.glb'):
        for obj in list(bpy.data.objects):
            if obj.type == 'MESH':
                for mod in list(obj.modifiers):
                    if mod.type == 'ARMATURE':
                        obj.modifiers.remove(mod)
                if obj.parent:
                    mw = obj.matrix_world.copy()
                    obj.parent = None
                    obj.matrix_world = mw
        for obj in list(bpy.data.objects):
            if obj.type == 'ARMATURE':
                bpy.data.objects.remove(obj, do_unlink=True)

    meshes = [o for o in bpy.data.objects if o.type == 'MESH']
    before_tris = sum(mesh_tris(o) for o in meshes)
    ratio = min(1.0, target_tris / max(1, before_tris))

    for obj in meshes:
        bpy.context.view_layer.objects.active = obj
        obj.select_set(True)
        # Preserve UV boundaries & sharp silhouette edges during collapse decimation
        mod = obj.modifiers.new(name='Decimate', type='DECIMATE')
        mod.decimate_type = 'COLLAPSE'
        mod.ratio = ratio
        mod.use_collapse_triangulate = True
        mod.delimit = {'UV'}
        bpy.ops.object.modifier_apply(modifier=mod.name)
        obj.select_set(False)

    after_tris = sum(mesh_tris(o) for o in meshes)
    bpy.ops.export_scene.gltf(
        filepath=dst,
        export_format='GLB',
        export_texcoords=True,
        export_normals=True,
        export_tangents=False,
        export_materials='NONE',
        export_skins=False,
        export_animations=False,
        export_yup=True,
    )
    b_before = os.path.getsize(src)
    b_after = os.path.getsize(dst)
    print(f"OPT {fname:22s} tris: {before_tris:5d} -> {after_tris:5d}  bytes: {b_before:7d} -> {b_after:7d} ({b_after-b_before:+d} B)")
