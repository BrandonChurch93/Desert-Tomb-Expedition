"""King 2: the head-dress's depth (front to back), which the sheet's front view does not show, read from an exported
model by code. No picture is written or opened.

  blender --background --python pipeline/blender/gallery/kings/king2/measure_depth_glb.py -- <model.glb> [<other.glb> ...]
In the model's own space (three.js): y up, the figure faces -x, soles at y = -2.80, H = 3.5 m, middle at z = -78.9.
Horn: every vertex above 0.905 H and further than 0.080 H to the side. Cap: above 0.940 H within 0.050 H of the middle.
"""
import json, sys
import bpy

H, Y0, Z0 = 3.5, -2.80, -78.9
out = {}
for path in sys.argv[sys.argv.index("--") + 1:]:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=path)
    horn, cap, head = [], [], []
    for ob in bpy.data.objects:
        if ob.type != "MESH":
            continue
        for v in ob.data.vertices:
            p = ob.matrix_world @ v.co            # Blender: x = three x, y = -three z, z = three y
            h, side, depth = (p.z - Y0) / H, abs(-p.y - Z0) / H, p.x
            if h > 0.905 and side > 0.080:
                horn.append((depth, side))
            if h > 0.940 and side < 0.050:
                cap.append(depth)
            if 0.80 < h < 0.925 and side < 0.03:
                head.append(depth)
    out[path.split("/")[-1]] = {
        "horn_depth_m": round(max(d for d, _ in horn) - min(d for d, _ in horn), 3),
        "horn_reach_side_H": round(max(s for _, s in horn), 4),
        "cap_depth_m": round(max(cap) - min(cap), 3),
        "cap_front_before_face_m": round(min(head) - min(cap), 3),
    }
print("K2 depth:", json.dumps(out))
