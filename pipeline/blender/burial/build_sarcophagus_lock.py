"""
Build the standalone cast-bronze sarcophagus keyhole lock escutcheon for Area 8 (Burial Chamber).
Option A: standalone GLB (~30 KB) reusing the existing burial_bronze_{albedo,normal,orm}.png maps
and burial_light_fires.png lightmap; burial_sarcophagus_base.glb remains byte-identical (91,340 B).

Run with Blender 4.5.17 LTS:
  .tools/blender-4.5.17-linux-x64/blender -b --factory-startup -P pipeline/blender/burial/build_sarcophagus_lock.py -- <out.glb>
"""

import math
import os
import sys
import bpy
import bmesh
from mathutils import Matrix, Vector

# World placement in Three.js coordinates (Y-up):
# Sarcophagus front face sits at Z = -108.875; BURIAL_SARCOPHAGUS.lockCentre = (0.0, -2.562, -108.85)
LOCK_X = 0.0
LOCK_Y = -2.562
LOCK_BACK_Z = -108.874  # Seated 1 mm proud of granite front plane (-108.875) to avoid z-fighting

# Lightmap UV1 region sampled from burial_sarcophagus_base.glb front face near lockCentre
LIGHTMAP_UV1_CENTER = (0.8510, 0.5950)
LIGHTMAP_UV1_SPAN = 0.0040


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def add_beveled_plate(bm, cx, cy, z0, z1, sx, sy, bevel_w=0.0045, bevel_segs=1):
    """Create a rectangular plate in Three.js coords (x, y, z), chamfered on front/sides."""
    depth = z1 - z0
    mat_local = Matrix.Translation(Vector((cx, cy, z0 + depth * 0.5))) @ Matrix.Diagonal((sx, sy, depth, 1.0))
    res = bmesh.ops.create_cube(bm, size=1.0, matrix=mat_local)
    verts = res["verts"]
    edges = list({e for v in verts for e in v.link_edges})
    front_edges = [e for e in edges if not (abs(e.verts[0].co.z - z0) < 1e-5 and abs(e.verts[1].co.z - z0) < 1e-5)]
    if bevel_w > 0 and front_edges:
        bmesh.ops.bevel(
            bm,
            geom=front_edges,
            offset=bevel_w,
            offset_type='OFFSET',
            segments=bevel_segs,
            profile=0.5,
            affect='EDGES',
            clamp_overlap=True,
        )


def add_frame_bars(bm, cx, cy, z0, z1, outer_x, outer_y, bar_w, bevel_w=0.0025):
    """Four chamfered perimeter molding bars forming a recessed inner frame."""
    for sign in (-1.0, 1.0):
        add_beveled_plate(
            bm,
            cx,
            cy + sign * (outer_y * 0.5 - bar_w * 0.5),
            z0,
            z1,
            outer_x,
            bar_w,
            bevel_w=bevel_w,
            bevel_segs=1,
        )
    inner_h = outer_y - 2.0 * bar_w
    for sign in (-1.0, 1.0):
        add_beveled_plate(
            bm,
            cx + sign * (outer_x * 0.5 - bar_w * 0.5),
            cy,
            z0,
            z1,
            bar_w,
            inner_h,
            bevel_w=bevel_w,
            bevel_segs=1,
        )


def add_rivet_stud(bm, cx, cy, z0, r=0.0085, h=0.0070, segs=8):
    """Octagonal domed bronze mounting stud."""
    ring_base = []
    for i in range(segs):
        a = (2.0 * math.pi * i) / segs
        ca, sa = math.cos(a), math.sin(a)
        ring_base.append(bm.verts.new((cx + r * ca, cy + r * sa, z0)))
    v_top = bm.verts.new((cx, cy, z0 + h))
    for i in range(segs):
        j = (i + 1) % segs
        bm.faces.new((ring_base[i], ring_base[j], v_top))


def add_keyhole_boss(bm, cx, cy, z0, r_outer=0.037, r_inner=0.024, h=0.024, segs=16):
    """
    Sculpted circular bronze keyhole boss with chamfered collar ring and a
    recessed keyhole aperture (circular upper ward + tapered lower key-bit slot).
    """
    r_mid = (r_outer + r_inner) * 0.5 + 0.001
    ring_b, ring_t, ring_i, ring_d = [], [], [], []
    z_recess = z0 + 0.005
    for i in range(segs):
        a = (2.0 * math.pi * i) / segs
        ca, sa = math.cos(a), math.sin(a)
        ring_b.append(bm.verts.new((cx + r_outer * ca, cy + r_outer * sa, z0)))
        ring_t.append(bm.verts.new((cx + r_mid * ca, cy + r_mid * sa, z0 + h)))
        ring_i.append(bm.verts.new((cx + r_inner * ca, cy + r_inner * sa, z0 + h * 0.88)))
        ring_d.append(bm.verts.new((cx + (r_inner * 0.90) * ca, cy + (r_inner * 0.90) * sa, z_recess)))

    for i in range(segs):
        j = (i + 1) % segs
        bm.faces.new((ring_b[i], ring_b[j], ring_t[j], ring_t[i]))
        bm.faces.new((ring_t[i], ring_t[j], ring_i[j], ring_i[i]))
        bm.faces.new((ring_i[i], ring_i[j], ring_d[j], ring_d[i]))

    v_ctr = bm.verts.new((cx, cy, z_recess))
    for i in range(segs):
        j = (i + 1) % segs
        bm.faces.new((ring_d[i], ring_d[j], v_ctr))

    # Left and right beveled cheek guards flanking the vertical keyhole slot
    slot_half_w = 0.0042
    cheek_w = 0.0095
    cheek_h = 0.026
    for sign in (-1.0, 1.0):
        add_beveled_plate(
            bm,
            cx + sign * (slot_half_w + cheek_w * 0.5),
            cy - 0.003,
            z_recess,
            z0 + h * 0.76,
            cheek_w,
            cheek_h,
            bevel_w=0.0015,
            bevel_segs=1,
        )
    add_rivet_stud(bm, cx, cy + 0.0085, z0 + h * 0.52, r=0.0090, h=0.0035, segs=8)


def build_lock_mesh():
    bm = bmesh.new()

    # 1. Outer stepped bronze backplate seated flush against the sarcophagus granite face
    add_beveled_plate(bm, LOCK_X, LOCK_Y, LOCK_BACK_Z, LOCK_BACK_Z + 0.016, 0.168, 0.168, bevel_w=0.0055, bevel_segs=1)

    # 2. Stepped mid plinth plate
    add_beveled_plate(bm, LOCK_X, LOCK_Y, LOCK_BACK_Z + 0.014, LOCK_BACK_Z + 0.026, 0.144, 0.144, bevel_w=0.0040, bevel_segs=1)

    # 3. Raised perimeter frame molding bars catching flanking firelight
    add_frame_bars(bm, LOCK_X, LOCK_Y, LOCK_BACK_Z + 0.024, LOCK_BACK_Z + 0.034, 0.136, 0.136, bar_w=0.014, bevel_w=0.0025)

    # 4. Top & bottom Egyptian cornice crest moldings
    for sign in (-1.0, 1.0):
        add_beveled_plate(
            bm,
            LOCK_X,
            LOCK_Y + sign * 0.078,
            LOCK_BACK_Z + 0.006,
            LOCK_BACK_Z + 0.024,
            0.156,
            0.014,
            bevel_w=0.0030,
            bevel_segs=1,
        )

    # 5. Four corner domed cast-bronze mounting rivets
    for sx in (-1.0, 1.0):
        for sy in (-1.0, 1.0):
            add_rivet_stud(bm, LOCK_X + sx * 0.062, LOCK_Y + sy * 0.062, LOCK_BACK_Z + 0.025, r=0.0085, h=0.0075, segs=8)

    # 6. Central circular keyhole boss with chamfered collar & recessed keyhole cheeks
    add_keyhole_boss(bm, LOCK_X, LOCK_Y + 0.004, LOCK_BACK_Z + 0.025, r_outer=0.037, r_inner=0.024, h=0.024, segs=16)

    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])

    # Transform from Three.js Y-up (X, Y, Z) to Blender Z-up (X, -Z, Y)
    for v in bm.verts:
        tx, ty, tz = v.co.x, v.co.y, v.co.z
        v.co.x = tx
        v.co.y = -tz
        v.co.z = ty

    uv0_layer = bm.loops.layers.uv.new("UVMap")
    uv1_layer = bm.loops.layers.uv.new("LightmapUV")

    scale_uv0 = 4.0
    for face in bm.faces:
        n = face.normal
        ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
        for loop in face.loops:
            co = loop.vert.co
            lx = co.x - LOCK_X
            ly = co.z - LOCK_Y
            lz = (-co.y) - LOCK_BACK_Z

            if ay >= ax and ay >= az:
                u0 = lx * scale_uv0 + 0.5
                v0 = ly * scale_uv0 + 0.5
            elif ax >= ay and ax >= az:
                u0 = lz * scale_uv0 + 0.5
                v0 = ly * scale_uv0 + 0.5
            else:
                u0 = lx * scale_uv0 + 0.5
                v0 = lz * scale_uv0 + 0.5
            loop[uv0_layer].uv = (u0, v0)

            u1 = LIGHTMAP_UV1_CENTER[0] + (lx / 0.18) * LIGHTMAP_UV1_SPAN
            v1 = LIGHTMAP_UV1_CENTER[1] + (ly / 0.18) * LIGHTMAP_UV1_SPAN
            loop[uv1_layer].uv = (u1, v1)

    mesh = bpy.data.meshes.new("burial_sarcophagus_lock")
    bm.to_mesh(mesh)
    bm.free()

    for poly in mesh.polygons:
        poly.use_smooth = True

    mat = bpy.data.materials.new(name="burial_bronze")
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = (0.45, 0.34, 0.20, 1.0)
        bsdf.inputs["Metallic"].default_value = 0.85
        bsdf.inputs["Roughness"].default_value = 0.45
        bsdf.inputs["Emission Color"].default_value = (0.0, 0.0, 0.0, 1.0)
        bsdf.inputs["Emission Strength"].default_value = 0.0
    mesh.materials.append(mat)

    obj = bpy.data.objects.new("burial_sarcophagus_lock", mesh)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def main():
    argv = sys.argv
    if "--" in argv:
        out_path = argv[argv.index("--") + 1]
    else:
        out_path = "public/assets/burial/chamber/burial_sarcophagus_lock.glb"

    clear_scene()
    obj = build_lock_mesh()
    os.makedirs(os.path.dirname(os.path.abspath(out_path)), exist_ok=True)

    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format='GLB',
        export_yup=True,
        export_texcoords=True,
        export_normals=True,
        export_materials='EXPORT',
        export_image_format='NONE',
    )
    tris = len(obj.data.polygons)
    size_b = os.path.getsize(out_path)
    print(f"Exported {out_path}: {tris} triangles, {size_b} bytes")


if __name__ == "__main__":
    main()
