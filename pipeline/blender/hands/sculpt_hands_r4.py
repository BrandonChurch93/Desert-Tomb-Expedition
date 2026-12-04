"""
Anatomical sculpting pass (Round 4, v2) on the MPFB base hands (`hand_left.glb`, `hand_right.glb`).
Uses the exact 17-bone armature joint coordinates to sculpt unmistakable, crisp clay anatomy:
  - Prominent MCP knuckle row domes + deep inter-knuckle valleys
  - Articulated PIP & DIP finger knuckles, lateral condyle flares, and transverse skin-crease grooves
  - Crisp recessed U-shaped nail beds & raised flat-curved nail plates on all 5 digits (incl. thumbnails)
  - Taut extensor tendons on the back of the hand + inter-tendon hollows
  - Sculpted ball of the thumb (thenar eminence) + first dorsal interosseous web mound
  - Prominent ulnar styloid & radial styloid wrist bones + dorsal wrist tendon flutes
Preserves the exact 17-bone rig, skin weights, and UV0 layout.
"""
import math
import os
import shutil
import bpy
from mathutils import Vector

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
HANDS_DIR = os.path.join(REPO_ROOT, "public", "assets", "hands")
BACKUP_DIR = os.path.join(REPO_ROOT, "out", "work", "hands_r4", "mpfb_base_backup")


def _gauss(d: float, sigma: float) -> float:
    return math.exp(-0.5 * (d / sigma) ** 2)


def _dist_point_to_seg(p: Vector, a: Vector, b: Vector):
    ab = b - a
    l2 = ab.length_squared
    if l2 < 1e-10:
        return (p - a).length, 0.0, a
    t = max(0.0, min(1.0, (p - a).dot(ab) / l2))
    proj = a + ab * t
    return (p - proj).length, t, proj


def sculpt_hand_glb(filename: str, side: str) -> None:
    os.makedirs(BACKUP_DIR, exist_ok=True)
    src_path = os.path.join(HANDS_DIR, filename)
    bak_path = os.path.join(BACKUP_DIR, filename)
    if not os.path.exists(bak_path):
        shutil.copy2(src_path, bak_path)

    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=bak_path)

    arm = [o for o in bpy.context.scene.objects if o.type == "ARMATURE"][0]
    mesh_objs = [o for o in bpy.context.scene.objects if o.type == "MESH" and len(o.data.vertices) > 500]
    assert len(mesh_objs) == 1
    obj = mesh_objs[0]
    mesh = obj.data

    bones = {b.name: (b.head_local.copy(), b.tail_local.copy()) for b in arm.data.bones}
    suf = "l" if side == "left" else "r"
    # Left hand: thumb is +X, pinky is -X. Right hand: thumb is -X, pinky is +X.
    thumb_sgn = 1.0 if side == "left" else -1.0

    wrist_pos = bones[f"hand_{suf}"][0]
    fingers = ["index", "middle", "ring", "pinky"]

    mcp_heads = [bones[f"{f}_01_{suf}"][0] for f in fingers]
    pip_heads = [bones[f"{f}_02_{suf}"][0] for f in fingers]
    dip_heads = [bones[f"{f}_03_{suf}"][0] for f in fingers]
    finger_tips = [(bones[f"{f}_03_{suf}"][0], bones[f"{f}_03_{suf}"][1]) for f in fingers]
    thumb_01 = bones[f"thumb_01_{suf}"]
    thumb_02 = bones[f"thumb_02_{suf}"]
    thumb_03 = bones[f"thumb_03_{suf}"]

    mesh.update()
    verts = mesh.vertices

    for v in verts:
        p = v.co.copy()
        n = v.normal.copy()
        dorsal_w = max(0.0, n.z)
        palmar_w = max(0.0, -n.z)
        disp = Vector((0.0, 0.0, 0.0))

        # 1. Prominent MCP knuckle row domes + deep inter-knuckle valleys (back of hand)
        for fi, h in enumerate(mcp_heads):
            knuckle_c = h + Vector((0.0, 0.002, 0.010))
            d = (p - knuckle_c).length
            w = _gauss(d, 0.0068) * (0.25 + 0.75 * dorsal_w)
            disp += Vector((0.0, 0.0014, 0.0056)) * w

        for fi in range(len(mcp_heads) - 1):
            mid = 0.5 * (mcp_heads[fi] + mcp_heads[fi + 1]) + Vector((0.0, 0.002, 0.009))
            d = (p - mid).length
            w = _gauss(d, 0.0050) * dorsal_w
            disp += Vector((0.0, 0.0, -0.0028)) * w

        # 2. Taut extensor tendons on the back of the hand + inter-tendon hollows
        tendon_starts = [
            wrist_pos + Vector((thumb_sgn * (0.011 - fi * 0.0082), 0.006, 0.011))
            for fi in range(4)
        ]
        tendon_ends = [h + Vector((0.0, -0.003, 0.010)) for h in mcp_heads]
        for fi in range(4):
            dist, t, _ = _dist_point_to_seg(p, tendon_starts[fi], tendon_ends[fi])
            if 0.04 < t < 0.97:
                env = math.sin(t * math.pi) ** 0.72
                w = _gauss(dist, 0.0029) * dorsal_w * env
                disp += Vector((0.0, 0.0, 0.0042)) * w
        for fi in range(3):
            a_mid = 0.5 * (tendon_starts[fi] + tendon_starts[fi + 1])
            b_mid = 0.5 * (tendon_ends[fi] + tendon_ends[fi + 1])
            dist, t, _ = _dist_point_to_seg(p, a_mid, b_mid)
            if 0.06 < t < 0.94:
                env = math.sin(t * math.pi) ** 0.72
                w = _gauss(dist, 0.0034) * dorsal_w * env
                disp += Vector((0.0, 0.0, -0.0022)) * w

        # 3. Articulated PIP & DIP finger joint knuckles, lateral condyles, and crisp transverse creases
        for fi, f in enumerate(fingers):
            # Subtle mid-phalanx slimming between joints so knuckles read crisply against tapered shafts
            for seg_i in (1, 2):
                ba, bb = bones[f"{f}_0{seg_i}_{suf}"]
                bdir = (bb - ba).normalized()
                blen = (bb - ba).length
                rel = p - ba
                t_seg = rel.dot(bdir) / max(blen, 1e-5)
                if 0.15 < t_seg < 0.85:
                    perp = rel - bdir * (t_seg * blen)
                    if perp.length < 0.013:
                        slim = math.sin((t_seg - 0.15) / 0.70 * math.pi)
                        disp -= perp.normalized() * (0.00095 * slim) if perp.length > 1e-5 else Vector((0, 0, 0))

            for ji, (j_pos, amp) in enumerate([(pip_heads[fi], 0.0036), (dip_heads[fi], 0.0028)]):
                bone_a, bone_b = bones[f"{f}_0{ji + 2}_{suf}"]
                bdir = (bone_b - bone_a).normalized()
                lat = Vector((1.0, 0.0, 0.0))
                dors = bdir.cross(lat).normalized()
                if dors.z < 0:
                    dors = -dors
                rel = p - j_pos
                along = rel.dot(bdir)
                perp_v = rel - bdir * along
                d_rad = perp_v.length
                if abs(along) < 0.015 and d_rad < 0.016:
                    w_joint = _gauss(along, 0.0038) * _gauss(d_rad, 0.012)
                    dors_align = max(0.0, n.dot(dors))
                    lat_align = abs(n.x)
                    disp += dors * (amp * w_joint * dors_align)
                    disp += Vector((math.copysign(1.0, rel.x), 0.0, 0.0)) * (amp * 0.65 * w_joint * lat_align)
                    # Crisp double transverse dorsal skin-crease grooves over each PIP/DIP joint
                    crease = math.cos(along / 0.0019 * math.pi) * _gauss(along, 0.0034) * dors_align
                    disp -= dors * (0.0018 * crease)
                    # Palmar flexion crease groove
                    palm_align = max(0.0, -n.dot(dors))
                    disp += dors * (0.0018 * _gauss(along, 0.0018) * palm_align)

        # Thumb MCP & IP knuckles + creases (highly visible on BOTH hands in first-person grip!)
        for th_joint, th_bone, th_amp in [
            (thumb_02[0], thumb_02, 0.0028),
            (thumb_03[0], thumb_03, 0.0024),
        ]:
            th_dir = (th_bone[1] - th_bone[0]).normalized()
            rel_th = p - th_joint
            along_th = rel_th.dot(th_dir)
            perp_th = rel_th - th_dir * along_th
            if abs(along_th) < 0.015 and perp_th.length < 0.019:
                # Thumb dorsal axis points roughly (+thumb_sgn*0.5, +0.3, +0.8)
                th_dors = Vector((thumb_sgn * 0.55, 0.25, 0.80)).normalized()
                d_al = max(0.0, n.dot(th_dors))
                w_th = _gauss(along_th, 0.0045) * _gauss(perp_th.length, 0.015)
                disp += th_dors * (th_amp * w_th * d_al)
                # Transverse thumb joint crease
                crease_th = math.cos(along_th / 0.0020 * math.pi) * _gauss(along_th, 0.0034) * d_al
                disp -= th_dors * (0.0013 * crease_th)

        # 4. Crisp recessed nail beds & raised nail plates on ALL 5 digits (including thumbnails!)
        all_distal = list(finger_tips) + [(thumb_03[0], thumb_03[1])]
        for di, (a, b) in enumerate(all_distal):
            bdir = (b - a).normalized()
            blen = (b - a).length
            rel = p - a
            t = rel.dot(bdir) / max(blen, 1e-5)
            if 0.22 <= t <= 1.04:
                perp = rel - bdir * (t * blen)
                if di < 4:
                    nail_n = Vector((0.0, 0.35, 0.94)).normalized()
                else:
                    nail_n = Vector((thumb_sgn * 0.62, 0.28, 0.73)).normalized()
                align = n.dot(nail_n)
                if align > 0.25 and perp.length < 0.017:
                    lat_axis = nail_n.cross(bdir).normalized()
                    u_lat = abs(perp.dot(lat_axis))
                    half_w = 0.0064 if di == 4 else (0.0042 if di == 3 else 0.0050)
                    t_c = (t - 0.65) / 0.28
                    u_c = u_lat / half_w
                    r_nail = math.hypot(u_c, max(0.0, -t_c) * 1.15)
                    if 0.76 <= r_nail <= 1.34 and t < 0.94:
                        groove_w = _gauss(r_nail - 1.0, 0.16) * align
                        disp -= nail_n * (0.0020 * groove_w)
                    elif r_nail < 0.84 and t >= 0.36:
                        plate_w = (1.0 - (r_nail / 0.84) ** 4) * align
                        disp += nail_n * (0.0017 * plate_w)

        # 5. Ball of the thumb (thenar eminence) + first dorsal interosseous web muscle + hypothenar heel
        thenar_c = Vector((thumb_sgn * 0.024, 0.008, -0.016))
        w_thenar = _gauss((p - thenar_c).length, 0.020) * (0.25 + 0.75 * palmar_w)
        disp += Vector((thumb_sgn * 0.0020, 0.0, -0.0046)) * w_thenar

        # First dorsal interosseous muscle mound (thumb-index web, clearly visible on both hands!)
        web_c = Vector((thumb_sgn * 0.028, 0.044, 0.002))
        w_web = _gauss((p - web_c).length, 0.014) * (0.35 + 0.65 * dorsal_w)
        disp += Vector((thumb_sgn * 0.0024, 0.0005, 0.0032)) * w_web

        # Anatomical snuffbox hollow just proximal to thumb base (dorsal radial wrist)
        snuff_c = wrist_pos + Vector((thumb_sgn * 0.024, 0.010, 0.012))
        w_snuff = _gauss((p - snuff_c).length, 0.009) * dorsal_w
        disp += Vector((0.0, 0.0, -0.0022)) * w_snuff

        # Hypothenar heel of palm (pinky side)
        hypo_c = Vector((-thumb_sgn * 0.026, 0.008, -0.014))
        w_hypo = _gauss((p - hypo_c).length, 0.018) * (0.25 + 0.75 * palmar_w)
        disp += Vector((-thumb_sgn * 0.0012, 0.0, -0.0028)) * w_hypo

        # 6. Prominent wrist bones: ulnar styloid head (pinky side) & radial styloid (thumb side) + forearm tendon flutes
        ulnar_c = wrist_pos + Vector((-thumb_sgn * 0.025, -0.006, 0.013))
        w_ulnar = _gauss((p - ulnar_c).length, 0.0105) * (0.35 + 0.65 * dorsal_w)
        disp += Vector((-thumb_sgn * 0.0026, 0.0, 0.0045)) * w_ulnar

        radial_c = wrist_pos + Vector((thumb_sgn * 0.026, -0.004, 0.006))
        w_radial = _gauss((p - radial_c).length, 0.0105)
        disp += Vector((thumb_sgn * 0.0032, 0.0, 0.0020)) * w_radial

        # Subtle dorsal wrist hollow medial to ulnar head so the ulnar wrist bone pops cleanly
        ulnar_hollow = wrist_pos + Vector((-thumb_sgn * 0.010, -0.010, 0.013))
        w_uh = _gauss((p - ulnar_hollow).length, 0.0095) * dorsal_w
        disp += Vector((0.0, 0.0, -0.0020)) * w_uh

        v.co = p + disp

    mesh.update()

    # CRITICAL: clear imported glTF custom split normals so Blender recomputes true sculpted normals!
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    if mesh.has_custom_normals:
        bpy.ops.mesh.customdata_custom_splitnormals_clear()
    for poly in mesh.polygons:
        poly.use_smooth = True
    mesh.update()

    for o in list(bpy.context.scene.objects):
        if o.type == "MESH" and o != obj:
            bpy.data.objects.remove(o, do_unlink=True)

    bpy.ops.export_scene.gltf(
        filepath=src_path,
        export_format="GLB",
        export_skins=True,
        export_animations=False,
        export_materials="NONE",
        export_normals=True,
        export_texcoords=True,
        export_yup=True,
    )
    print(f"[sculpt_hands_r4] sculpted {filename}: verts={len(mesh.vertices)}, tris={sum(len(poly.vertices)-2 for poly in mesh.polygons)}")


if __name__ == "__main__":
    sculpt_hand_glb("hand_left.glb", "left")
    sculpt_hand_glb("hand_right.glb", "right")
