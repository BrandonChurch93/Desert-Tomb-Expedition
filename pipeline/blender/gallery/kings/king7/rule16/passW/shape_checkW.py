"""pass W (read only; saves nothing, no picture): is the opened shaped scene exactly a saved clay take's mesh? Compares the world
vertices and loop triangles of object king7 with out/work/king7_J/<tag>_verts.npz for each tag given, and lists what the scene
carries (UV layers, material slots, images). usage: rgate.sh blender -b <shape blend or .blend1> --python shape_checkW.py -- <tag> ..."""
import bpy, sys, numpy as np
tags = sys.argv[sys.argv.index("--") + 1:]
o = bpy.data.objects["king7"]; me = o.data; me.calc_loop_triangles()
v = np.array([(o.matrix_world @ x.co)[:] for x in me.vertices], dtype=np.float32); f = np.array([t.vertices[:] for t in me.loop_triangles], dtype=np.int32)
print("SHAPE", bpy.data.filepath, "| vertices", len(v), "triangles", len(f), "polygons", len(me.polygons), "| uv layers", [u.name for u in me.uv_layers], "| material slots", [s.material.name if s.material else None for s in o.material_slots], "| images", [(i.name, tuple(i.size)) for i in bpy.data.images], "| objects", len(bpy.data.objects))
for t in tags:
    d = np.load(f"/home/user/workspace/dte/out/work/king7_J/{t}_verts.npz")
    if d["v"].shape != v.shape: print("SHAPE-VS", t, "other vertex count", d["v"].shape); continue
    dv = np.abs(d["v"] - v).max(); same_f = d["f"].shape == f.shape and bool((d["f"] == f).all())
    print("SHAPE-VS", t, ": largest vertex difference", float(dv), "m | vertices bit-equal", bool((d["v"] == v).all()), "| triangle list equal", same_f)
