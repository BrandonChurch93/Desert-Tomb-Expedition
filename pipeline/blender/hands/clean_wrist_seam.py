"""
Remove clipping wrist-strap, buckle, and spiky cuff loose islands from hand_left.glb / hand_right.glb
while preserving the exact 17-bone armature, skin weights, UV0, and smooth anatomical wrist/forearm skin.
"""
import os
import bpy
import bmesh

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
HANDS_DIR = os.path.join(REPO_ROOT, "public", "assets", "hands")


def clean_hand_glb(filename: str) -> None:
    path = os.path.join(HANDS_DIR, filename)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=path)

    mesh_objs = [o for o in bpy.context.scene.objects if o.type == "MESH" and len(o.data.vertices) > 500]
    assert len(mesh_objs) == 1, f"Expected 1 main hand mesh in {filename}, got {[o.name for o in mesh_objs]}"
    obj = mesh_objs[0]
    mesh = obj.data

    bm = bmesh.new()
    bm.from_mesh(mesh)
    uv_lay = bm.loops.layers.uv.active
    assert uv_lay is not None, f"No UV layer on {filename}"

    # Skin lives in U <= 0.56; strap, buckle, and cuff apparel islands live in U > 0.56.
    del_faces = []
    for f in bm.faces:
        u_avg = sum(lp[uv_lay].uv.x for lp in f.loops) / len(f.loops)
        if u_avg > 0.56:
            del_faces.append(f)

    bmesh.ops.delete(bm, geom=del_faces, context="FACES")
    # Remove any isolated vertices left behind
    orphan_verts = [v for v in bm.verts if len(v.link_faces) == 0]
    if orphan_verts:
        bmesh.ops.delete(bm, geom=orphan_verts, context="VERTS")

    for f in bm.faces:
        f.smooth = True

    bm.to_mesh(mesh)
    bm.free()
    mesh.update()

    # Drop any glTF importer bone-display helper mesh before re-export
    for o in list(bpy.context.scene.objects):
        if o.type == "MESH" and o != obj:
            bpy.data.objects.remove(o, do_unlink=True)

    # Export back with identical rigging & skinning
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        export_skins=True,
        export_animations=False,
        export_materials="NONE",
        export_normals=True,
        export_texcoords=True,
        export_yup=True,
    )
    print(f"[clean_wrist_seam] {filename}: removed {len(del_faces)} apparel faces, remaining tris={sum(len(p.vertices)-2 for p in mesh.polygons)}, verts={len(mesh.vertices)}")


if __name__ == "__main__":
    for fn in ("hand_left.glb", "hand_right.glb"):
        clean_hand_glb(fn)
