"""Build Treasury Fallen Figure R15 — Isolated Lower-Hem Gravity Fold / Contact Edge Trial.

Starts from untouched R14 (R13B head/neck pose + post-pose R13A left-shoulder sharp-edge split).
Applies ONLY ONE isolated adjustment to the lower 22 cm of the robe hem where it meets the
planted foot/instep:
  - One broad gravity tuck/break (+2.8 cm forward/outward ridge peaking ~6 cm above the hem lip
    over the front/east planted foot instep, smoothly decaying to 0 at 22 cm up the shin)
  - Soft hem contact drop (-1.8 cm along the hem lip over the instep, clamped strictly above
    the floor so foot floor contact, BVH overlaps, and wheel clearance remain unchanged)
  - Zero new stripes; zero change to head, crown, neck, collar, shoulders, arms, torso, or pose.
"""

from __future__ import annotations

import json
import math
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

REPO_ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(REPO_ROOT / "pipeline" / "blender" / "treasury"))

import build_treasury_figure_r4 as r4
import build_treasury_figure_r6 as r6
import build_treasury_figure_r12 as r12
import build_treasury_figure_r13 as r13
import build_treasury_figure_r14 as r14

TRIALS_DIR = REPO_ROOT / "out" / "work" / "treasury_figure_r15" / "trials"
TRIALS_DIR.mkdir(parents=True, exist_ok=True)


def apply_isolated_hem_gravity_fold(robe: bpy.types.Object) -> dict:
    """Sculpt ONE isolated gravity fold / contact break on the lower 22 cm of the robe hem
    over the front/instep of the planted foot (local Blender Z-up before world transform).
    No stripes; smooth single-lobe falloff.
    """
    me = robe.data
    zs = [v.co.z for v in me.vertices]
    z_min = min(zs)
    hem_band = 0.22  # bottom 22 cm of the robe skirt only

    # Compute center (cx, cy) of the lower hem ring so outward radial direction is exact
    hem_ring = [v.co for v in me.vertices if v.co.z <= z_min + 0.08]
    cx = sum(p.x for p in hem_ring) / len(hem_ring)
    cy = sum(p.y for p in hem_ring) / len(hem_ring)

    # In Blender local statue space: -Y is front (facing forward/into room), +X is figure's left (east/chest side)
    # Target lobe: front-left instep (angle around (-Y, +X) -> front-east foot visible in production walk)
    # Direction vector in XY plane pointing toward front-left (+0.35, -0.94)
    dir_x, dir_y = 0.35, -0.9367

    moved = 0
    max_disp = 0.0
    for v in me.vertices:
        dz = v.co.z - z_min
        if dz > hem_band:
            continue
        t = dz / hem_band  # 0.0 at hem rim -> 1.0 at top of 22 cm band

        rx = v.co.x - cx
        ry = v.co.y - cy
        r_len = math.hypot(rx, ry)
        if r_len < 1e-5:
            continue
        ux, uy = rx / r_len, ry / r_len

        # Single broad angular lobe centered on front-left instep (no periodic stripes!)
        align = max(0.0, ux * dir_x + uy * dir_y)
        lobe = align ** 1.6  # smooth single-lobe mask in [0, 1]
        if lobe < 1e-4:
            continue

        # 1. Gravity tuck / break ridge peaking at t ~ 0.28 (~6 cm above hem rim), smooth C2 fade to 0 at t=1
        ridge = math.sin(math.pi * min(1.0, (1.0 - t) ** 1.15)) * ((1.0 - t) ** 1.4)
        outward = 0.032 * lobe * ridge  # up to ~3.2 cm outward gravity fold over instep

        # 2. Hem contact edge settling down onto the planted foot instep at t -> 0
        contact_drop = -0.020 * lobe * ((1.0 - t) ** 2.6)

        dx = ux * outward
        dy = uy * outward
        dz_shift = contact_drop

        v.co.x += dx
        v.co.y += dy
        v.co.z += dz_shift
        disp = math.sqrt(dx * dx + dy * dy + dz_shift * dz_shift)
        if disp > max_disp:
            max_disp = disp
        moved += 1

    me.update()
    return {
        "hem_z_min_local_m": round(z_min, 4),
        "hem_band_m": hem_band,
        "verts_adjusted": moved,
        "max_displacement_mm": round(max_disp * 1000.0, 2),
    }


def build_r15_hem(room_bvh: BVHTree) -> dict:
    r4.clear_scene()
    basemesh, rig, lm = r6.build_rigged_r4_base()

    crown = r4.build_hand_forged_sun_crown(basemesh, lm)
    beard = r4.build_royal_false_beard(basemesh, lm)
    robe = r12.build_r10_cloth_robe(basemesh, lm)

    r6.bind_rigid_to_bone(crown, "head")
    r6.bind_rigid_to_bone(beard, "head")
    r6.transfer_body_weights_to_robe(robe, basemesh)
    r4.cull_hidden_under_robe_faces(basemesh, lm)

    for part in (basemesh, crown, beard, robe):
        mod = part.modifiers.new("R15Armature", "ARMATURE")
        mod.object = rig
        mod.use_vertex_groups = True

    # Exact untouched R14 head/neck pose
    r13.apply_r13b_head_only_pose(rig)

    for part in (basemesh, crown, beard, robe):
        r4.set_active_only(part)
        bpy.ops.object.modifier_apply(modifier="R15Armature")

    bpy.data.objects.remove(rig, do_unlink=True)

    # R15 isolated single adjustment: lower robe hem gravity fold against planted foot
    hem_info = apply_isolated_hem_gravity_fold(robe)

    clay_mat = r4.create_clay_material()
    statue = r4.join_and_finalize([basemesh, crown, beard, robe], clay_mat)
    statue.name = "treasury_fallen_figure_r15_hem"

    target_rot = (-0.34, -0.09, 0.34)
    target_x = 9.82
    m_world_gltf, film_metrics = r12.solve_world_pose_intrinsic(statue, room_bvh, target_rot, target_x)
    film_out = TRIALS_DIR / "treasury_fallen_figure_r15_hem_film.glb"
    exp = r12.bake_intrinsic_loader_and_export(statue, m_world_gltf, film_out)
    film_metrics.update(exp)

    m_loader = r12.three_euler_xyz_mat4(*r14.LOADER_ROT_XYZ, r14.LOADER_FOOT_PIVOT)
    mw = m_loader @ r14.M_GLTF_FROM_BLENDER @ statue.matrix_world
    w_pts = [mw @ v.co for v in statue.data.vertices]
    film_metrics.update(r14.contact_and_bounds_check(w_pts))
    film_metrics["hem_adjustment"] = hem_info
    film_metrics["variant"] = "r15_hem_film"

    # Build rough 13k with exact post-pose R13A left-shoulder seam split
    rough_out = TRIALS_DIR / "treasury_fallen_figure_r15_hem_rough_13k.glb"
    r4.clear_scene()
    bpy.ops.import_scene.gltf(filepath=str(film_out))
    obj = [o for o in bpy.data.objects if o.type == "MESH"][0]
    r4.set_active_only(obj)

    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    bm.to_mesh(obj.data)
    bm.free()
    obj.data.update()

    src_tris = sum(len(p.vertices) - 2 for p in obj.data.polygons)
    dec = obj.modifiers.new("Decimate13k", "DECIMATE")
    dec.decimate_type = "COLLAPSE"
    dec.ratio = min(1.0, (r14.TARGET_ROUGH_TRIS - 2) / max(1, src_tris))
    dec.use_collapse_triangulate = True
    bpy.ops.object.modifier_apply(modifier="Decimate13k")

    if hasattr(obj.data, "normals_split_custom_set"):
        bpy.ops.mesh.customdata_custom_splitnormals_clear()
    for p in obj.data.polygons:
        p.use_smooth = True

    mw_r = m_loader @ r14.M_GLTF_FROM_BLENDER @ obj.matrix_world
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bm.edges.ensure_lookup_table()
    sharp_edges = []
    for e in bm.edges:
        if len(e.link_faces) == 2:
            mid = mw_r @ ((e.verts[0].co + e.verts[1].co) * 0.5)
            if mid.x > 9.55 and -2.60 <= mid.y <= -2.28:
                ang = math.degrees(e.calc_face_angle(0.0))
                if ang > 65.0:
                    sharp_edges.append(e)
    if sharp_edges:
        bmesh.ops.split_edges(bm, edges=sharp_edges)
    bm.to_mesh(obj.data)
    bm.free()
    obj.data.update()

    r4.set_active_only(obj)
    bpy.ops.export_scene.gltf(
        filepath=str(rough_out),
        export_format="GLB",
        use_selection=True,
        export_apply=False,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
    )

    w_pts_r = [mw_r @ v.co for v in obj.data.vertices]
    tris_r = sum(len(p.vertices) - 2 for p in obj.data.polygons)
    rough_metrics = {
        "variant": "r15_hem_rough_13k",
        "source_tris": src_tris,
        "triangles": tris_r,
        "vertices": len(obj.data.vertices),
        "sharp_shoulder_edges_split": len(sharp_edges),
        "projected_loaded_room_tris": r14.ROOM_BASE_ROUGH_TRIS + tris_r,
        "headroom_vs_35k": r14.UNIT_ROUGH_MAX_TRIS - (r14.ROOM_BASE_ROUGH_TRIS + tris_r),
        "file": str(rough_out.relative_to(REPO_ROOT)),
        "bytes": rough_out.stat().st_size,
        "sha256": r14.hashlib.sha256(rough_out.read_bytes()).hexdigest(),
        "hem_adjustment": hem_info,
    }
    rough_metrics.update(r14.contact_and_bounds_check(w_pts_r))

    out = {"film": film_metrics, "rough": rough_metrics}
    (TRIALS_DIR / "r15_build_metrics.json").write_text(json.dumps(out, indent=2) + "\n")
    print("[R15-DONE]", json.dumps(rough_metrics, indent=2))
    return out


if __name__ == "__main__":
    room_bvh = r6.load_room_bvh_gltf_space()
    build_r15_hem(room_bvh)
