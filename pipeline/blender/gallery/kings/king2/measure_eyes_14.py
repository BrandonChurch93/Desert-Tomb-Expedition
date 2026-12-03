"""Follow-up 14: how open the eyes are, measured in the scene by code (no picture opened), from both places:
(a) the sheet's own view: from the front, level with the eyes (parallel rays along the king's own forward axis);
(b) the walker's place: the camera of the world's face still (engine.ts, gallery.king2.face: 3.85 m before the king
    in the aisle, 0.90 m over his soles).

Run:  blender --background <a build's .blend> --python measure_eyes_14.py
Rays are sent at a net of points over each eyeball's disc (the disc across the line of sight, the eyeball's radius
wide). A ray that meets the eyeball first sees the eye; one that meets skin first sees a lid, the brow or the cheek.
Printed for each eye and place: the part of the disc that shows, and the opening's greatest height and width as parts
of the eyes' distance d. The sheet's opening, from its own view: 0.094 d high (measure_sheet_13.py).
"""
import bpy
import bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree

ob = next(o for o in bpy.data.objects if "k2_eye_l" in o.keys())
me = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.triangulate(bm, faces=bm.faces[:])
bvh = BVHTree.FromBMesh(bm)
bm.faces.ensure_lookup_table()
eye_mats = {i for i, s in enumerate(ob.material_slots) if s.material and s.material.name == "k2_eye"}
inv = ob.matrix_world.inverted()
walker = inv @ (ob.matrix_world.translation + Vector((-3.85, -0.60, 0.90)))   # the face still's camera, in the king's own space
el, er, rad = Vector(ob["k2_eye_l"]), Vector(ob["k2_eye_r"]), float(ob["k2_eye_rad"])
d = abs(el.x - er.x)
N = 161
for place in ("the sheet's own view (front, level)", "the walker's place"):
    for nm, c in (("l", el), ("r", er)):
        cam = c + Vector((0.0, -6.0, 0.0)) if place.startswith("the sheet") else walker
        view = (c - cam).normalized()
        right = view.cross(Vector((0, 0, 1))).normalized(); up = right.cross(view).normalized()
        seen = [[False] * N for _ in range(N)]; inside = 0
        for iy in range(N):
            for ix in range(N):
                a, b = (ix / (N - 1) * 2 - 1) * rad, (iy / (N - 1) * 2 - 1) * rad
                if a * a + b * b > rad * rad:
                    continue
                inside += 1
                tgt = c + right * a + up * b
                org = tgt - view * 6.0 if place.startswith("the sheet") else cam
                hit = bvh.ray_cast(org, (tgt - org).normalized())
                seen[iy][ix] = hit[0] is not None and bm.faces[hit[2]].material_index in eye_mats
        n_seen = sum(sum(r) for r in seen)
        step = 2 * rad / (N - 1)
        h = max(sum(seen[iy][ix] for iy in range(N)) for ix in range(N)) * step
        w = max(sum(r) for r in seen) * step
        print("K2 eye %s from %s: %.3f of the eyeball's disc shows; opening %.3f d high, %.3f d wide (d %.3f m, eyeball's radius %.3f d)"
              % (nm, place, n_seen / inside, h / d, w / d, d, rad / d))
