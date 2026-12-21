"""
Build Area 8 (Burial Chamber) remaining props in Blender 4.5.17:
- Keyhole lock escutcheon at foot of sarcophagus (burial_sarcophagus_lock)
- 4 ceremonial alabaster canopic jars with sculpted falcon/jackal/baboon/royal stoppers & gold collars
- 7 dark-wood treasure chests with beveled planks, arched lids, bronze straps, rivets & clasps
- 12 lathe-turned amphorae/vases with flared rims & twin handles + 6 footed offering bowls
- 3 dark oil basin pools inside the back fire channel and two short front troughs

Exports:
  public/assets/burial/props/burial_props.glb
  public/assets/burial/props/manifest.json

Coordinate convention:
  Three.js world (tx, ty, tz) -> Blender (tx, -tz, ty) with export_yup=True.
"""
import hashlib
import json
import math
import os
import bpy
import bmesh
from mathutils import Euler, Matrix, Vector

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
OUT_DIR = os.path.join(REPO_ROOT, "public", "assets", "burial", "props")
os.makedirs(OUT_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def to_bl(tx, ty, tz):
    return Vector((tx, -tz, ty))


def make_mat(name, base_color, metallic=0.0, roughness=0.5):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*base_color, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    return mat


def add_mesh_obj(name, bm, mat, collection):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    for poly in mesh.polygons:
        poly.use_smooth = True
    obj = bpy.data.objects.new(name, mesh)
    obj.data.materials.append(mat)
    collection.objects.link(obj)
    return obj


def add_box(bm, center_bl, size_bl, rot_z=0.0, bevel=0.0):
    mat = Matrix.Translation(center_bl) @ Matrix.Rotation(rot_z, 4, "Z") @ Matrix.Diagonal((*size_bl, 1.0))
    ret = bmesh.ops.create_cube(bm, size=1.0, matrix=mat)
    if bevel > 0.0:
        verts = ret["verts"]
        edges = list({e for v in verts for e in v.link_edges})
        bmesh.ops.bevel(bm, geom=edges, offset=bevel, segments=2, affect="EDGES")


def add_lathe(bm, profile_rz, base_bl, segments=16, rot_z=0.0):
    """Revolve (radius, z_height_up) profile around local +Z at base_bl."""
    rings = []
    rot = Matrix.Rotation(rot_z, 4, "Z")
    for r, h in profile_rz:
        ring = []
        for s in range(segments):
            ang = (s / segments) * 2.0 * math.pi
            local = Vector((math.cos(ang) * r, math.sin(ang) * r, h))
            world = base_bl + (rot @ local)
            ring.append(bm.verts.new(world))
        rings.append(ring)
    for i in range(len(rings) - 1):
        r0, r1 = rings[i], rings[i + 1]
        for s in range(segments):
            s2 = (s + 1) % segments
            bm.faces.new((r0[s], r0[s2], r1[s2], r1[s]))
    # Bottom & top caps
    if profile_rz[0][0] > 1e-4:
        bm.faces.new(list(reversed(rings[0])))
    if profile_rz[-1][0] > 1e-4:
        bm.faces.new(rings[-1])


def build_lock(col, mat_gold, mat_dark):
    # BURIAL_SARCOPHAGUS.lockCentre = [0.0, -2.562, -108.85]
    cx, cy, cz = 0.0, -2.562, -108.85
    bm_gold = bmesh.new()
    # Beveled escutcheon plate
    add_box(bm_gold, to_bl(cx, cy, cz), (0.16, 0.032, 0.17), bevel=0.008)
    # Raised inner frame ring
    add_box(bm_gold, to_bl(cx, cy, cz + 0.014), (0.11, 0.016, 0.12), bevel=0.004)
    # Corner rivets
    for sx in (-0.058, 0.058):
        for sy in (-0.062, 0.062):
            bmesh.ops.create_icosphere(
                bm_gold,
                subdivisions=1,
                radius=0.009,
                matrix=Matrix.Translation(to_bl(cx + sx, cy + sy, cz + 0.018)),
            )
    add_mesh_obj("burial_prop_lock_gold", bm_gold, mat_gold, col)

    # Dark keyhole slot recess
    bm_slot = bmesh.new()
    add_box(bm_slot, to_bl(cx, cy - 0.012, cz + 0.022), (0.016, 0.010, 0.044))
    bmesh.ops.create_icosphere(
        bm_slot,
        subdivisions=1,
        radius=0.016,
        matrix=Matrix.Translation(to_bl(cx, cy + 0.016, cz + 0.022)),
    )
    add_mesh_obj("burial_prop_lock_slot", bm_slot, mat_dark, col)


def build_canopic_jars(col, mat_alabaster, mat_gold):
    jars = [
        ((-2.08, -3.5, -108.55), 25.0, "falcon"),
        ((2.08, -3.5, -108.55), -25.0, "jackal"),
        ((-2.08, -3.5, -111.35), 15.0, "baboon"),
        ((2.08, -3.5, -111.35), -15.0, "royal"),
    ]
    bm_ala = bmesh.new()
    bm_gold = bmesh.new()
    body_profile = [
        (0.070, 0.00),
        (0.076, 0.02),
        (0.088, 0.14),
        (0.114, 0.30),
        (0.118, 0.35),
        (0.098, 0.39),
        (0.074, 0.415),
    ]
    collar_profile = [
        (0.075, 0.408),
        (0.088, 0.418),
        (0.088, 0.432),
        (0.074, 0.440),
    ]
    for (jx, jy, jz), yaw_deg, kind in jars:
        base = to_bl(jx, jy, jz)
        yaw = math.radians(yaw_deg)
        rot = Matrix.Rotation(yaw, 4, "Z")
        add_lathe(bm_ala, body_profile, base, segments=16, rot_z=yaw)
        add_lathe(bm_gold, collar_profile, base, segments=16, rot_z=yaw)

        # Sculpted stopper head
        head_c = base + Vector((0, 0, 0.49))
        bmesh.ops.create_uvsphere(
            bm_ala,
            u_segments=12,
            v_segments=8,
            radius=0.070,
            matrix=Matrix.Translation(head_c) @ rot @ Matrix.Diagonal((0.92, 1.0, 1.05, 1.0)),
        )
        # Forward in Three.js (+Z) is -Y in Blender
        if kind == "jackal":
            for sx in (-0.032, 0.032):
                ear_pos = base + (rot @ Vector((sx, 0.01, 0.58)))
                bmesh.ops.create_cone(
                    bm_ala,
                    cap_ends=True,
                    segments=8,
                    radius1=0.018,
                    radius2=0.003,
                    depth=0.095,
                    matrix=Matrix.Translation(ear_pos) @ rot @ Matrix.Rotation(-sx * 4.5, 4, "Y"),
                )
            snout_pos = base + (rot @ Vector((0, -0.072, 0.48)))
            bmesh.ops.create_cone(
                bm_ala,
                cap_ends=True,
                segments=8,
                radius1=0.028,
                radius2=0.010,
                depth=0.085,
                matrix=Matrix.Translation(snout_pos) @ rot @ Matrix.Rotation(math.pi / 2, 4, "X"),
            )
        elif kind == "falcon":
            beak_pos = base + (rot @ Vector((0, -0.068, 0.478)))
            bmesh.ops.create_cone(
                bm_gold,
                cap_ends=True,
                segments=8,
                radius1=0.022,
                radius2=0.003,
                depth=0.055,
                matrix=Matrix.Translation(beak_pos) @ rot @ Matrix.Rotation(math.pi * 0.62, 4, "X"),
            )
            disc_pos = base + Vector((0, 0, 0.585))
            bmesh.ops.create_uvsphere(
                bm_gold,
                u_segments=10,
                v_segments=6,
                radius=0.032,
                matrix=Matrix.Translation(disc_pos),
            )
        elif kind == "baboon":
            add_lathe(
                bm_gold,
                [(0.078, 0.435), (0.092, 0.460), (0.086, 0.495), (0.072, 0.505)],
                base,
                segments=14,
                rot_z=yaw,
            )
        else:
            add_lathe(
                bm_gold,
                [(0.068, 0.520), (0.058, 0.565), (0.050, 0.605), (0.032, 0.615)],
                base,
                segments=14,
                rot_z=yaw,
            )

    add_mesh_obj("burial_prop_canopic_alabaster", bm_ala, mat_alabaster, col)
    add_mesh_obj("burial_prop_canopic_gold", bm_gold, mat_gold, col)


def build_chests_and_vessels(col, mat_wood, mat_bronze):
    chests = [
        ((-2.68, -3.24, -106.75), (0.64, 0.52, 0.96), 4.0),
        ((-2.66, -2.77, -106.78), (0.56, 0.42, 0.84), -3.0),
        ((-2.65, -2.42, -106.76), (0.42, 0.28, 0.56), 6.0),
        ((-2.52, -3.30, -108.00), (0.54, 0.40, 0.72), 18.0),
        ((2.68, -3.24, -107.45), (0.64, 0.52, 0.94), -5.0),
        ((2.66, -2.77, -107.42), (0.54, 0.42, 0.80), 4.0),
        ((2.56, -3.29, -108.65), (0.56, 0.42, 0.78), -14.0),
    ]
    bm_wood = bmesh.new()
    bm_bronze = bmesh.new()

    for (cx, cy, cz), (sx, sy, sz), yaw_deg in chests:
        c_bl = to_bl(cx, cy, cz)
        yaw = math.radians(yaw_deg)
        rot = Matrix.Rotation(yaw, 4, "Z")
        # Chest body (Three.js size x,y,z -> Blender size x,z,y)
        add_box(bm_wood, c_bl, (sx, sz, sy), rot_z=yaw, bevel=0.014)
        # Beveled lid crown
        lid_c = c_bl + Vector((0, 0, sy * 0.5 + sy * 0.10))
        add_box(bm_wood, lid_c, (sx * 0.96, sz * 0.98, sy * 0.22), rot_z=yaw, bevel=0.032)
        # Twin bronze straps
        for y_off in (-sz * 0.32, sz * 0.32):
            strap_c = c_bl + (rot @ Vector((0, y_off, sy * 0.04)))
            add_box(bm_bronze, strap_c, (sx + 0.028, 0.052, sy + sy * 0.24), rot_z=yaw, bevel=0.005)
        # Front bronze lock clasp facing aisle
        side_x = sx * 0.515 if cx < 0 else -sx * 0.515
        clasp_c = c_bl + (rot @ Vector((side_x, 0, 0.05)))
        add_box(bm_bronze, clasp_c, (0.032, 0.11, 0.12), rot_z=yaw, bevel=0.004)

    vessels = [
        # Left side amphorae & bowls
        ((-2.82, -3.5, -105.75), 0.72, 0.18, False),
        ((-2.42, -3.5, -106.05), 0.44, 0.14, False),
        ((-2.22, -3.5, -107.45), 0.56, 0.16, False),
        ((-2.84, -3.5, -108.75), 0.64, 0.17, False),
        ((-2.35, -3.5, -109.55), 0.48, 0.14, False),
        ((-2.78, -3.5, -111.15), 0.58, 0.16, False),
        ((-2.12, -3.5, -106.85), 0.14, 0.20, True),
        ((-2.15, -3.5, -107.85), 0.12, 0.17, True),
        ((-2.28, -3.5, -110.95), 0.13, 0.18, True),
        # Right side amphorae & bowls
        ((2.82, -3.5, -105.85), 0.74, 0.18, False),
        ((2.38, -3.5, -106.45), 0.46, 0.14, False),
        ((2.25, -3.5, -108.15), 0.58, 0.16, False),
        ((2.84, -3.5, -109.45), 0.66, 0.17, False),
        ((2.36, -3.5, -110.90), 0.50, 0.14, False),
        ((2.80, -3.5, -111.45), 0.60, 0.16, False),
        ((2.15, -3.5, -106.95), 0.15, 0.21, True),
        ((2.18, -3.5, -107.75), 0.12, 0.18, True),
        ((2.12, -3.5, -109.05), 0.14, 0.19, True),
    ]
    for (vx, vy, vz), h, r, is_bowl in vessels:
        base = to_bl(vx, vy, vz)
        if is_bowl:
            profile = [
                (r * 0.46, 0.0),
                (r * 0.54, h * 0.18),
                (r * 0.88, h * 0.65),
                (r * 1.02, h * 0.94),
                (r * 0.95, h),
                (r * 0.86, h * 0.86),
                (r * 0.42, h * 0.24),
            ]
            add_lathe(bm_bronze, profile, base, segments=14)
        else:
            profile = [
                (r * 0.36, 0.0),
                (r * 0.44, h * 0.06),
                (r * 0.92, h * 0.34),
                (r * 1.00, h * 0.52),
                (r * 0.72, h * 0.72),
                (r * 0.36, h * 0.82),
                (r * 0.38, h * 0.92),
                (r * 0.58, h * 0.98),
                (r * 0.48, h),
                (r * 0.32, h * 0.90),
            ]
            add_lathe(bm_bronze, profile, base, segments=14)

    add_mesh_obj("burial_prop_chests_wood", bm_wood, mat_wood, col)
    add_mesh_obj("burial_prop_treasure_bronze", bm_bronze, mat_bronze, col)


def build_oil_basins(col, mat_oil):
    # Back channel + left short + right short oil surfaces
    basins = [
        ((0.0, -3.232, -112.25), (6.15, 0.32, 0.05)),
        ((-0.812, -3.232, -106.5), (0.32, 1.82, 0.05)),
        ((0.812, -3.232, -106.5), (0.32, 1.82, 0.05)),
    ]
    bm_oil = bmesh.new()
    for (ox, oy, oz), (sx, sy_bl, sz_bl) in basins:
        add_box(bm_oil, to_bl(ox, oy, oz), (sx, sy_bl, sz_bl), bevel=0.008)
    add_mesh_obj("burial_prop_oil_basins", bm_oil, mat_oil, col)


def main():
    clear_scene()
    col = bpy.context.scene.collection

    mat_alabaster = make_mat("burial_prop_alabaster", (0.83, 0.76, 0.62), metallic=0.0, roughness=0.40)
    mat_gold = make_mat("burial_prop_gold", (0.94, 0.76, 0.28), metallic=0.95, roughness=0.22)
    mat_wood = make_mat("burial_prop_chest_wood", (0.19, 0.14, 0.10), metallic=0.04, roughness=0.84)
    mat_bronze = make_mat("burial_prop_bronze", (0.45, 0.34, 0.19), metallic=0.82, roughness=0.38)
    mat_oil = make_mat("burial_prop_oil_basin", (0.04, 0.03, 0.025), metallic=0.10, roughness=0.14)
    mat_dark = make_mat("burial_prop_lock_recess", (0.05, 0.04, 0.035), metallic=0.50, roughness=0.60)

    build_lock(col, mat_gold, mat_dark)
    build_canopic_jars(col, mat_alabaster, mat_gold)
    build_chests_and_vessels(col, mat_wood, mat_bronze)
    build_oil_basins(col, mat_oil)

    total_tris = 0
    for obj in col.objects:
        if obj.type == "MESH":
            obj.data.calc_loop_triangles()
            total_tris += len(obj.data.loop_triangles)

    glb_path = os.path.join(OUT_DIR, "burial_props.glb")
    bpy.ops.export_scene.gltf(
        filepath=glb_path,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_materials="EXPORT",
    )

    with open(glb_path, "rb") as f:
        data = f.read()
    manifest = {
        "unit": "burial",
        "areaId": "8",
        "model": "burial_props.glb",
        "triangles": total_tris,
        "bytes": len(data),
        "sha256": hashlib.sha256(data).hexdigest(),
        "replacesStandIns": [
            "burial_sarcophagus_lock",
            "burial_canopic_jars_alabaster",
            "burial_canopic_gold_accents",
            "burial_chests_wood",
            "burial_treasure_bronze",
            "burial_oil_basins",
        ],
    }
    manifest_path = os.path.join(OUT_DIR, "manifest.json")
    with open(manifest_path, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)
    print("BURIAL_PROPS_EXPORT", json.dumps(manifest))


if __name__ == "__main__":
    main()
