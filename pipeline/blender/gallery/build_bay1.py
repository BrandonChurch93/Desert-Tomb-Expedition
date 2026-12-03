"""Build sculpted high-poly and game-ready low-poly geometry for Gallery Bay Left 1.

Reads exact coordinates from world/layout.json (Area 7) and King 1 proportions measured
from references/approved/Desert Tomb Expedition - DS K1 - 2720x1530.png (T-D).

Outputs:
  - out/work/bay1_scene.blend (intermediate high-poly + low-poly scene for Cycles baking)
  - public/assets/gallery/bay1/*.glb (6 game-ready meshes with UVMap + shared UVLightmap)

Run via:
  .tools/blender-4.5.17-linux-x64/blender --background --python pipeline/blender/gallery/build_bay1.py
"""
import math
import os
import random
import sys

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import (
    BAY1_X_CENTER,
    BAY1_X_WALL,
    BAY1_Y_CEIL,
    BAY1_Y_FLOOR,
    BAY1_Z_FAR,
    BAY1_Z_NEAR,
    OUT_WORK_DIR,
    PUBLIC_BAY1_DIR,
    clear_scene,
    displace_bmesh_fbm,
    ensure_collection,
    export_glb,
    find_solid,
    load_gallery_layout,
    make_object_from_bmesh,
    pack_shared_lightmap_uvs,
    smart_uv_unwrap,
    three_to_blender,
)


def _add_mat_slot(obj, name):
    """Ensure material placeholder exists on obj and return its slot index."""
    mat = bpy.data.materials.get(name)
    if mat is None:
        mat = bpy.data.materials.new(name=name)
    if mat.name not in [m.name for m in obj.data.materials if m]:
        obj.data.materials.append(mat)
    for i, m in enumerate(obj.data.materials):
        if m and m.name == name:
            return i
    return 0


def _append_loft(bm, rings, mat_idx=0, cap_bottom=True, cap_top=True):
    """Loft a list of closed vertex-position rings into bm, returning created faces."""
    created_rings = []
    for ring in rings:
        v_ring = [bm.verts.new(Vector(p)) for p in ring]
        created_rings.append(v_ring)
    faces = []
    n_seg = len(created_rings[0])
    for r in range(len(created_rings) - 1):
        r0 = created_rings[r]
        r1 = created_rings[r + 1]
        for i in range(n_seg):
            j = (i + 1) % n_seg
            try:
                f = bm.faces.new((r0[i], r0[j], r1[j], r1[i]))
                f.material_index = mat_idx
                faces.append(f)
            except ValueError:
                pass
    if cap_bottom and len(created_rings[0]) >= 3:
        c = sum((v.co for v in created_rings[0]), Vector()) / len(created_rings[0])
        vc = bm.verts.new(c)
        r0 = created_rings[0]
        for i in range(n_seg):
            j = (i + 1) % n_seg
            try:
                f = bm.faces.new((vc, r0[j], r0[i]))
                f.material_index = mat_idx
                faces.append(f)
            except ValueError:
                pass
    if cap_top and len(created_rings[-1]) >= 3:
        c = sum((v.co for v in created_rings[-1]), Vector()) / len(created_rings[-1])
        vc = bm.verts.new(c)
        r1 = created_rings[-1]
        for i in range(n_seg):
            j = (i + 1) % n_seg
            try:
                f = bm.faces.new((vc, r1[i], r1[j]))
                f.material_index = mat_idx
                faces.append(f)
            except ValueError:
                pass
    return faces


def _append_cylinder(bm, p0, p1, r0, r1, segs=12, mat_idx=0):
    """Append a tapered cylinder between 3D points p0 and p1."""
    v0 = Vector(p0)
    v1 = Vector(p1)
    axis = v1 - v0
    length = axis.length
    if length < 1e-6:
        return
    z_dir = axis.normalized()
    up = Vector((0, 0, 1)) if abs(z_dir.z) < 0.95 else Vector((1, 0, 0))
    x_dir = up.cross(z_dir).normalized()
    y_dir = z_dir.cross(x_dir).normalized()

    ring0, ring1 = [], []
    for i in range(segs):
        a = 2.0 * math.pi * i / segs
        ca, sa = math.cos(a), math.sin(a)
        radial = x_dir * ca + y_dir * sa
        ring0.append(v0 + radial * r0)
        ring1.append(v1 + radial * r1)
    _append_loft(bm, [ring0, ring1], mat_idx=mat_idx, cap_bottom=True, cap_top=True)


def _append_ellipsoid(bm, center, radii, u_segs=14, v_segs=10, rot_mat=None, mat_idx=0):
    """Append an oriented ellipsoid to bm."""
    c = Vector(center)
    rx, ry, rz = radii
    R = rot_mat if rot_mat is not None else Matrix.Identity(3)
    rings = []
    for iv in range(1, v_segs):
        phi = math.pi * iv / v_segs - 0.5 * math.pi
        cp, sp = math.cos(phi), math.sin(phi)
        ring = []
        for iu in range(u_segs):
            th = 2.0 * math.pi * iu / u_segs
            local = Vector((rx * cp * math.cos(th), ry * cp * math.sin(th), rz * sp))
            ring.append(c + (R @ local))
        rings.append(ring)
    _append_loft(bm, rings, mat_idx=mat_idx, cap_bottom=True, cap_top=True)


def _append_box(bm, center, size, mat_idx=0, bevel=0.0, subdiv=0):
    """Append a subdivided, optionally bevelled box."""
    tmp = bmesh.new()
    bmesh.ops.create_cube(tmp, size=1.0)
    for v in tmp.verts:
        v.co.x *= size[0]
        v.co.y *= size[1]
        v.co.z *= size[2]
    if bevel > 0.0:
        bmesh.ops.bevel(
            tmp,
            geom=list(tmp.edges),
            offset=bevel,
            segments=2,
            affect="EDGES",
            clamp_overlap=True,
        )
    if subdiv > 0:
        bmesh.ops.subdivide_edges(tmp, edges=list(tmp.edges), cuts=subdiv, use_grid_fill=True)
    c = Vector(center)
    vmap = {}
    for v in tmp.verts:
        vmap[v] = bm.verts.new(v.co + c)
    for f in tmp.faces:
        try:
            nf = bm.faces.new([vmap[v] for v in f.verts])
            nf.material_index = mat_idx
        except ValueError:
            pass
    tmp.free()


def build_king_left1(area, col_low, col_high):
    """Build King 1 (left 1) from T-D proportions & world/layout.json placement.

    Material slots:
      0 = king_gold (hammered ancient gold)
      1 = king_lapis (deep lapis-blue chevron enamel inlay)
      2 = king_turquoise (turquoise cabochon beads & collar inlay)
      3 = king_terracotta (terracotta red collar inlay)
    """
    solid = find_solid(area, "Gold king, left 1: King 1")
    cx, cy, cz = solid["centre"]  # Three.js [-3.85, -1.05, -75.4]
    _, H, _ = solid["size"]       # 3.5 m
    # Base of feet in Three.js is cy - H/2 = -2.80 (sits cleanly on plinth top y=-2.80)
    base_bl = three_to_blender(cx, cy - H * 0.5, cz)  # (-3.85, 75.4, -2.80)

    def make_king_mesh(name, col, high_detail=False):
        bm = bmesh.new()
        seg_body = 48 if high_detail else 32
        z_steps = 96 if high_detail else 52

        # Local coords: X = forward (+X into aisle), Y = left/right along gallery, Z = height [0..H]
        # 1. Sheath torso/legs (h = 0.055..0.675 of H) with sculpted V-chevron bands
        # Width profile measured from T-D (along Y) and depth (along X)
        profile = [
            (0.055, 0.21, 0.16),
            (0.090, 0.23, 0.17),
            (0.160, 0.28, 0.20),
            (0.240, 0.32, 0.22),
            (0.350, 0.37, 0.24),
            (0.460, 0.39, 0.25),
            (0.550, 0.40, 0.25),
            (0.625, 0.41, 0.24),
            (0.675, 0.36, 0.20),
        ]

        def interp_prof(h_norm):
            if h_norm <= profile[0][0]:
                return profile[0][1], profile[0][2]
            for i in range(len(profile) - 1):
                h0, wy0, wx0 = profile[i]
                h1, wy1, wx1 = profile[i + 1]
                if h_norm <= h1:
                    t = (h_norm - h0) / (h1 - h0)
                    t = t * t * (3 - 2 * t)
                    return wy0 + (wy1 - wy0) * t, wx0 + (wx1 - wx0) * t
            return profile[-1][1], profile[-1][2]

        rings = []
        ring_h = []
        for iz in range(z_steps + 1):
            t = iz / z_steps
            hn = 0.055 + t * (0.675 - 0.055)
            z = hn * H
            ry, rx = interp_prof(hn)
            ring = []
            for iseg in range(seg_body):
                a = 2.0 * math.pi * iseg / seg_body
                ca, sa = math.cos(a), math.sin(a)
                # V-chevron wave: dips downward at front (a=0) and back (a=pi), peaks on sides (a=+-pi/2)
                chevron_phase = (hn - 0.055) * 20.0 + 0.65 * abs(sa)
                frac = chevron_phase - math.floor(chevron_phase)
                # Raised gold border ridges between lapis bands in sheath zone (h = 0.065..0.60)
                relief = 0.0
                if 0.065 <= hn <= 0.605:
                    if frac < 0.46:
                        # Raised gold chevron band with slight rounded crown
                        relief = 0.0085 * math.sin(math.pi * frac / 0.46)
                    else:
                        # Recessed lapis-blue enamel chevron channel
                        relief = -0.0045
                # Subtle anatomical chest/back shaping above sheath
                x = (rx + relief) * ca
                y = (ry + relief) * sa
                # Flatten back slightly so king stands close to wall
                if ca < 0:
                    x *= 0.85
                ring.append(Vector((x, y, z)))
            rings.append(ring)
            ring_h.append(hn)

        # Build sheath faces with exact gold vs lapis material assignment per chevron band
        v_rings = [[bm.verts.new(p) for p in r] for r in rings]
        for iz in range(z_steps):
            hn_mid = 0.5 * (ring_h[iz] + ring_h[iz + 1])
            r0, r1 = v_rings[iz], v_rings[iz + 1]
            for iseg in range(seg_body):
                jseg = (iseg + 1) % seg_body
                a_mid = 2.0 * math.pi * (iseg + 0.5) / seg_body
                chevron_phase = (hn_mid - 0.055) * 20.0 + 0.65 * abs(math.sin(a_mid))
                frac = chevron_phase - math.floor(chevron_phase)
                if 0.065 <= hn_mid <= 0.605 and frac >= 0.46:
                    midx = 1  # king_lapis
                else:
                    midx = 0  # king_gold
                f = bm.faces.new((r0[iseg], r0[jseg], r1[jseg], r1[iseg]))
                f.material_index = midx
        # Cap bottom & top of sheath
        for cap_r, rev in [(v_rings[0], True), (v_rings[-1], False)]:
            c = sum((v.co for v in cap_r), Vector()) / len(cap_r)
            vc = bm.verts.new(c)
            for i in range(seg_body):
                j = (i + 1) % seg_body
                f = bm.faces.new((vc, cap_r[j], cap_r[i]) if rev else (vc, cap_r[i], cap_r[j]))
                f.material_index = 0

        # 2. Bare sculpted gold feet with 5 toes each (h = 0.00..0.062)
        for side in (-1, 1):
            fy = side * 0.145
            # Main foot arch/sole
            _append_ellipsoid(
                bm,
                (0.08, fy, 0.085),
                (0.22, 0.095, 0.085),
                u_segs=16 if high_detail else 12,
                v_segs=10 if high_detail else 8,
                mat_idx=0,
            )
            # Ankle column joining sheath
            _append_cylinder(bm, (-0.02, fy, 0.06), (-0.01, fy, 0.22), 0.082, 0.088, segs=12, mat_idx=0)
            # 5 sculpted toes per foot (big toe inside, tapering outward)
            for toe in range(5):
                ty = fy + side * (-0.058 + toe * 0.029)
                t_len = 0.052 - toe * 0.006
                t_rad = 0.021 - toe * 0.0022
                tx = 0.265 - toe * 0.009
                _append_ellipsoid(
                    bm,
                    (tx, ty, 0.032),
                    (t_len, t_rad, t_rad * 0.9),
                    u_segs=10 if high_detail else 8,
                    v_segs=8 if high_detail else 6,
                    mat_idx=0,
                )

        # 3. Wide curved multi-band inlaid collar (h = 0.645..0.725)
        collar_bands = [
            (0.650, 0.39, 0.255, 0.018, 0),  # gold outer rim
            (0.664, 0.37, 0.245, 0.018, 1),  # lapis band
            (0.678, 0.34, 0.230, 0.016, 2),  # turquoise band
            (0.692, 0.31, 0.212, 0.016, 3),  # terracotta red band
            (0.706, 0.27, 0.192, 0.016, 1),  # lapis inner band
            (0.718, 0.23, 0.172, 0.014, 0),  # gold neck rim
        ]
        for h_b, ry_b, rx_b, thick, midx in collar_bands:
            z_b = h_b * H
            r_in, r_out = [], []
            n_c = 36 if high_detail else 24
            for i in range(n_c):
                a = 2.0 * math.pi * i / n_c
                ca, sa = math.cos(a), math.sin(a)
                dip = -0.055 * max(0.0, ca)  # dips down gracefully over front sternum
                r_in.append(Vector(((rx_b - 0.01) * ca, (ry_b - 0.01) * sa, z_b + dip + thick * 0.5)))
                r_out.append(Vector(((rx_b + 0.018) * ca, (ry_b + 0.018) * sa, z_b + dip - thick * 0.5)))
            _append_loft(bm, [r_in, r_out], mat_idx=midx, cap_bottom=False, cap_top=False)

        # 4. Bare shoulders, upper arms, crossed forearms, sculpted hands & sun-disc scepters
        for side in (-1, 1):
            # Deltoid / shoulder
            sh = Vector((0.02, side * 0.40, 0.675 * H))
            el = Vector((0.06, side * 0.45, 0.555 * H))
            # Wrist crosses across front of chest toward opposite shoulder
            wr = Vector((0.255 + (0.022 if side == 1 else 0.0), -side * 0.10, 0.605 * H))
            _append_ellipsoid(bm, sh, (0.115, 0.115, 0.12), u_segs=14, v_segs=10, mat_idx=0)
            _append_cylinder(bm, sh, el, 0.095, 0.080, segs=14 if high_detail else 10, mat_idx=0)
            _append_ellipsoid(bm, el, (0.082, 0.082, 0.085), u_segs=12, v_segs=8, mat_idx=0)
            _append_cylinder(bm, el, wr, 0.076, 0.056, segs=14 if high_detail else 10, mat_idx=0)
            # Sculpted clenched hand with 4 curved fingers + thumb
            hand_c = wr + Vector((0.025, -side * 0.045, 0.02))
            _append_ellipsoid(bm, hand_c, (0.052, 0.058, 0.048), u_segs=12, v_segs=8, mat_idx=0)
            for f_i in range(4):
                fz = hand_c.z - 0.028 + f_i * 0.018
                _append_ellipsoid(
                    bm,
                    (hand_c.x + 0.036, hand_c.y - side * 0.012, fz),
                    (0.024, 0.018, 0.011),
                    u_segs=8,
                    v_segs=6,
                    mat_idx=0,
                )
            # Thumb resting atop fist
            _append_ellipsoid(
                bm,
                (hand_c.x + 0.026, hand_c.y + side * 0.022, hand_c.z + 0.032),
                (0.026, 0.014, 0.014),
                u_segs=8,
                v_segs=6,
                mat_idx=0,
            )

            # Crossed round sun-disc scepter held in each hand, rising to disc above shoulder
            s_bot = hand_c + Vector((0.015, side * 0.04, -0.09))
            s_top = Vector((0.23, -side * 0.34, 0.745 * H))
            _append_cylinder(bm, s_bot, s_top, 0.014, 0.013, segs=10, mat_idx=0)
            # Flat bevelled circular sun disc facing +X (into the aisle)
            disc_rings = []
            n_d = 24 if high_detail else 16
            for dx, rad in [(-0.016, 0.095), (-0.008, 0.118), (0.008, 0.118), (0.016, 0.095)]:
                d_r = []
                for i in range(n_d):
                    a = 2.0 * math.pi * i / n_d
                    d_r.append(s_top + Vector((dx, rad * math.cos(a), rad * math.sin(a))))
                disc_rings.append(d_r)
            _append_loft(bm, disc_rings, mat_idx=0, cap_bottom=True, cap_top=True)

        # 5. Neck & Sculpted Youthful Face / Head (h = 0.72..0.85)
        _append_cylinder(
            bm, (0.01, 0.0, 0.705 * H), (0.02, 0.0, 0.768 * H), 0.125, 0.105, segs=16, mat_idx=0
        )
        head_c = Vector((0.035, 0.0, 0.806 * H))
        # Sculpted head shell (detailed ovoid with jaw taper, brow, cheekbones, chin)
        hu = 36 if high_detail else 24
        hv = 24 if high_detail else 16
        head_rings = []
        for iv in range(1, hv):
            phi = math.pi * iv / hv - 0.5 * math.pi  # -pi/2 chin to +pi/2 crown
            cp, sp = math.cos(phi), math.sin(phi)
            ring = []
            for iu in range(hu):
                th = 2.0 * math.pi * iu / hu  # 0 = front (+X)
                ct, st = math.cos(th), math.sin(th)
                rx = 0.165
                ry = 0.145
                rz = 0.195
                # Jawline taper below mid-face
                if sp < 0.0:
                    ry *= (1.0 + 0.22 * sp)
                    rx *= (1.0 + 0.12 * sp)
                # Subtle front facial landmarks (brow ridge, eye sockets, cheekbones, lips, chin)
                feat = 0.0
                if ct > 0.25:
                    # Brow ridge
                    brow_g = math.exp(-((sp - 0.26) / 0.11) ** 2) * math.exp(-((abs(st) - 0.22) / 0.30) ** 2)
                    feat += 0.014 * brow_g
                    # Eye sockets (recessed)
                    eye_g = math.exp(-((sp - 0.10) / 0.10) ** 2) * math.exp(-((abs(st) - 0.30) / 0.15) ** 2)
                    feat -= 0.014 * eye_g
                    # Cheekbones
                    cheek_g = math.exp(-((sp + 0.08) / 0.16) ** 2) * math.exp(-((abs(st) - 0.42) / 0.22) ** 2)
                    feat += 0.012 * cheek_g
                    # Mouth / lips (upper + lower lip fullness)
                    ulip = math.exp(-((sp + 0.32) / 0.055) ** 2) * math.exp(-(st / 0.22) ** 2)
                    llip = math.exp(-((sp + 0.41) / 0.055) ** 2) * math.exp(-(st / 0.20) ** 2)
                    feat += 0.013 * (ulip + llip)
                    # Chin prominence
                    chin_g = math.exp(-((sp + 0.65) / 0.16) ** 2) * math.exp(-(st / 0.26) ** 2)
                    feat += 0.015 * chin_g
                px = (rx + feat) * cp * ct
                py = (ry + feat * 0.3) * cp * st
                pz = rz * sp
                ring.append(head_c + Vector((px, py, pz)))
            head_rings.append(ring)
        _append_loft(bm, head_rings, mat_idx=0, cap_bottom=True, cap_top=True)

        # Sculpted nose bridge + tip + nostrils
        _append_cylinder(
            bm,
            head_c + Vector((0.155, 0.0, 0.032)),
            head_c + Vector((0.188, 0.0, -0.025)),
            0.018,
            0.022,
            segs=10,
            mat_idx=0,
        )
        for s in (-1, 1):
            _append_ellipsoid(bm, head_c + Vector((0.172, s * 0.019, -0.030)), (0.015, 0.013, 0.012), 8, 6, mat_idx=0)
            # Almond eyes (lids + eyeball)
            _append_ellipsoid(bm, head_c + Vector((0.145, s * 0.048, 0.022)), (0.016, 0.024, 0.012), 10, 8, mat_idx=0)
            # Sculpted ears
            _append_ellipsoid(bm, head_c + Vector((0.005, s * 0.148, 0.005)), (0.022, 0.018, 0.046), 10, 8, mat_idx=0)

        # 6. Gold headband with turquoise cabochon beads (h = 0.845..0.868)
        z_hb = 0.855 * H
        hb_rings = []
        n_hb = 32 if high_detail else 24
        for dz, rx_h, ry_h in [(-0.032, 0.165, 0.152), (0.0, 0.176, 0.162), (0.032, 0.170, 0.156)]:
            r = []
            for i in range(n_hb):
                a = 2.0 * math.pi * i / n_hb
                r.append(Vector((0.030 + rx_h * math.cos(a), ry_h * math.sin(a), z_hb + dz)))
            hb_rings.append(r)
        _append_loft(bm, hb_rings, mat_idx=0, cap_bottom=True, cap_top=True)

        # 18 inlaid turquoise cabochon beads encircling the headband
        for i in range(18):
            a = 2.0 * math.pi * i / 18.0
            bx = 0.030 + 0.177 * math.cos(a)
            by = 0.163 * math.sin(a)
            _append_ellipsoid(bm, (bx, by, z_hb), (0.016, 0.018, 0.019), u_segs=8, v_segs=6, mat_idx=2)

        # 7. Tall 5-petal flared gold lotus crown (h = 0.865..1.000) matching T-D King 1
        crown_base_z = 0.862 * H
        crown_h = 0.138 * H  # ~0.483 m tall
        # Inner core cylinder of crown
        _append_cylinder(
            bm, (0.025, 0.0, crown_base_z), (0.025, 0.0, crown_base_z + crown_h * 0.82), 0.152, 0.175, segs=20, mat_idx=0
        )
        # 5 flared pointed lotus petals around crown circumference
        n_petals = 5
        for ip in range(n_petals):
            ang = 2.0 * math.pi * ip / n_petals
            ca, sa = math.cos(ang), math.sin(ang)
            tang = Vector((-sa, ca, 0.0))
            rad_dir = Vector((ca, sa, 0.0))
            p_rings = []
            p_steps = 10 if high_detail else 7
            for st in range(p_steps + 1):
                u = st / p_steps  # 0 base -> 1 pointed tip
                # Petal widens slightly then tapers cleanly to a pointed lotus tip
                half_w = 0.115 * math.sin(math.pi * (0.18 + 0.80 * u)) * (1.0 - 0.15 * u)
                half_w = max(0.008, half_w)
                flare_r = 0.158 + 0.068 * (u ** 1.35)
                pz = crown_base_z + u * crown_h
                thick = 0.024 * (1.0 - 0.55 * u)
                center = Vector((0.025, 0.0, pz)) + rad_dir * flare_r
                # 6-point cross-section with central raised petal spine ridge
                ring = [
                    center - tang * half_w,
                    center - tang * (half_w * 0.45) + rad_dir * (thick * 0.7),
                    center + rad_dir * (thick * 1.15),
                    center + tang * (half_w * 0.45) + rad_dir * (thick * 0.7),
                    center + tang * half_w,
                    center - rad_dir * (thick * 0.45),
                ]
                p_rings.append(ring)
            _append_loft(bm, p_rings, mat_idx=0, cap_bottom=True, cap_top=True)

        # Subtle hammered-gold sculptural relief on high-poly mesh
        if high_detail:
            displace_bmesh_fbm(bm, amp=0.0022, scale=14.0, seed=101, normal_only=True)

        # Translate into exact world space
        for v in bm.verts:
            v.co += base_bl

        obj = make_object_from_bmesh(name, bm, col, smooth=True)
        for mname in ("king_gold", "king_lapis", "king_turquoise", "king_terracotta"):
            _add_mat_slot(obj, mname)
        return obj

    low = make_king_mesh("king_left1", col_low, high_detail=False)
    high = make_king_mesh("king_left1_high", col_high, high_detail=True)
    return low, high


def build_plinth_left1(area, col_low, col_high):
    """Build Plinth left 1 ([1.6, 0.7, 1.2] at [-3.45, -3.15, -75.4]) with chipped stone courses & sand collar."""
    solid = find_solid(area, "Plinth, left 1")
    cx, cy, cz = solid["centre"]
    sx, sy, sz = solid["size"]  # Three.js X=1.6, Y=0.7, Z=1.2
    center_bl = three_to_blender(cx, cy, cz)

    def make_plinth(name, col, high_detail=False):
        bm = bmesh.new()
        sub = 5 if high_detail else 2
        # Main weathered sandstone block (Blender size: sx along X, sz along Y, sy along Z)
        _append_box(bm, (0, 0, 0), (sx, sz, sy), mat_idx=0, bevel=0.032, subdiv=sub)
        # Subtle recessed horizontal course seam mid-height and top cap lip
        _append_box(bm, (0, 0, sy * 0.46), (sx + 0.02, sz + 0.02, 0.055), mat_idx=0, bevel=0.015, subdiv=1)

        if high_detail:
            # Sculpted stone roughness + stronger chipping on edges/corners
            def edge_mask(co, _n):
                ex = abs(abs(co.x) - sx * 0.5) < 0.14
                ey = abs(abs(co.y) - sz * 0.5) < 0.14
                ez = abs(abs(co.z) - sy * 0.5) < 0.12
                return 1.6 if (ex and ey) or (ez and (ex or ey)) else 0.7
            displace_bmesh_fbm(bm, amp=0.009, scale=5.5, seed=202, normal_only=True, mask_fn=edge_mask)
        else:
            displace_bmesh_fbm(bm, amp=0.004, scale=4.0, seed=202, normal_only=True)

        for v in bm.verts:
            v.co += center_bl

        obj = make_object_from_bmesh(name, bm, col, smooth=True)
        _add_mat_slot(obj, "plinth_stone")
        return obj

    return make_plinth("plinth_left1", col_low, False), make_plinth("plinth_left1_high", col_high, True)


def build_pillar_left2(area, col_low, col_high):
    """Build Painted gilded pillar, left 2 (centre [-3.95, -0.75, -77.35], d=0.9, h=5.5).

    Material slots:
      0 = pillar_gold (hammered gilded shaft & base & rings)
      1 = pillar_lower_chevron (lower painted chevron drum)
      2 = pillar_upper_stripes (upper painted vertical-stripe necking)
      3 = pillar_capital (flared painted chevron/lotus bell capital)
      4 = pillar_scar (cracked/flaked plaster & stone scar near torch height)
    """
    solid = find_solid(area, "Painted gilded pillar, left 2")
    cx, cy, cz = solid["centre"]
    sx, sy, _ = solid["size"]  # diameter 0.9, height 5.5
    rad = sx * 0.5
    H = sy
    base_bl = three_to_blender(cx, cy - H * 0.5, cz)  # (-3.95, 77.35, -3.50)

    def make_pillar(name, col, high_detail=False):
        bm = bmesh.new()
        segs = 48 if high_detail else 32
        # Vertical profile: (z, radius, mat_idx)
        # Matches LOOK: gilded torus base -> lower chevron drum -> tall gold shaft -> upper striped neck -> flared bell capital
        prof = [
            (0.00, rad * 1.16, 0),
            (0.14, rad * 1.15, 0),
            (0.24, rad * 1.07, 0),
            (0.32, rad * 1.01, 0),
            (0.37, rad * 1.04, 0),  # lower trim ring
            (0.42, rad * 0.99, 1),  # lower painted chevron drum start
            (0.70, rad * 0.985, 1),
            (1.00, rad * 0.98, 1),
            (1.22, rad * 0.975, 1),  # lower drum end
            (1.26, rad * 1.02, 0),  # mid torus ring
            (1.31, rad * 0.96, 0),  # tall hammered gold shaft start
            (1.75, rad * 0.955, 0),
            (2.20, rad * 0.95, 0),
            (2.65, rad * 0.945, 0),
            (3.15, rad * 0.94, 0),
            (3.65, rad * 0.935, 0),
            (4.08, rad * 0.93, 0),  # shaft end
            (4.13, rad * 0.99, 0),  # upper torus ring
            (4.18, rad * 0.94, 2),  # upper striped neck start
            (4.48, rad * 0.94, 2),
            (4.72, rad * 0.95, 2),  # neck end
            (4.77, rad * 1.01, 0),  # capital collar ring
            (4.86, rad * 0.98, 3),  # flared bell capital start
            (5.04, rad * 1.08, 3),
            (5.22, rad * 1.24, 3),
            (5.36, rad * 1.36, 3),
            (5.43, rad * 1.34, 0),  # capital rim
            (5.50, rad * 1.22, 0),
        ]

        rings = []
        mats = []
        for z, r_base, midx in prof:
            ring = []
            for i in range(segs):
                a = 2.0 * math.pi * i / segs
                r = r_base
                # Carved petal flutes on bell capital
                if midx == 3:
                    r += 0.016 * math.cos(16.0 * a)
                # Subtle carved chevron relief on lower drum
                elif midx == 1 and high_detail:
                    r += 0.005 * math.sin(10.0 * a + z * 18.0)
                # Weathered crack/chip scar on front-inner shaft face around z=1.6..2.2 (as in LOOK)
                if 1.55 <= z <= 2.30 and -0.45 <= a <= 0.65:
                    scar_d = math.hypot((z - 1.90) * 1.3, (a - 0.10) * 0.55)
                    if scar_d < 0.24:
                        r -= 0.016 * (1.0 - scar_d / 0.24)
                ring.append(Vector((r * math.cos(a), r * math.sin(a), z)))
            rings.append(ring)
            mats.append(midx)

        v_rings = [[bm.verts.new(p) for p in r] for r in rings]
        for iz in range(len(v_rings) - 1):
            r0, r1 = v_rings[iz], v_rings[iz + 1]
            z_mid = 0.5 * (prof[iz][0] + prof[iz + 1][0])
            for i in range(segs):
                j = (i + 1) % segs
                a_mid = 2.0 * math.pi * (i + 0.5) / segs
                midx = mats[iz]
                if 1.62 <= z_mid <= 2.18 and -0.35 <= a_mid <= 0.55:
                    if math.hypot((z_mid - 1.90) * 1.3, (a_mid - 0.10) * 0.55) < 0.20:
                        midx = 4  # pillar_scar
                f = bm.faces.new((r0[i], r0[j], r1[j], r1[i]))
                f.material_index = midx

        # Square abacus cap at top meeting gallery beam
        _append_box(bm, (0, 0, H - 0.045), (rad * 2.25, rad * 2.25, 0.09), mat_idx=0, bevel=0.015, subdiv=1)

        if high_detail:
            displace_bmesh_fbm(bm, amp=0.0035, scale=9.0, seed=303, normal_only=True)

        for v in bm.verts:
            v.co += base_bl

        obj = make_object_from_bmesh(name, bm, col, smooth=True)
        for mname in ("pillar_gold", "pillar_lower_chevron", "pillar_upper_stripes", "pillar_capital", "pillar_scar"):
            _add_mat_slot(obj, mname)
        return obj

    return make_pillar("pillar_left2", col_low, False), make_pillar("pillar_left2_high", col_high, True)


def build_torch_left2(area, col_low, col_high):
    """Build Wall torch on pillar, left 2 (solid centre [-3.4, -1.5, -77.35], fire at [-3.4, -1.0, -77.35]).

    Material slots:
      0 = torch_iron (forged dark wrought iron bracket & collar)
      1 = torch_bronze (aged patinated bronze flared cup)
      2 = torch_embers (glowing char & ember bed inside cup)
    """
    fire = area["fires"][0]["p"]  # [-3.4, -1.0, -77.35]
    pillar = find_solid(area, "Painted gilded pillar, left 2")
    px, _, pz = pillar["centre"]  # -3.95, -0.75, -77.35
    fire_bl = three_to_blender(fire[0], fire[1], fire[2])  # (-3.4, 77.35, -1.0)
    pillar_axis_x = px
    pillar_r = pillar["size"][0] * 0.5  # 0.45

    def make_torch(name, col, high_detail=False):
        bm = bmesh.new()
        segs = 24 if high_detail else 16

        # 1. Forged iron mounting band hugging the front half of pillar left 2 (tapered shaft r ~ 0.428)
        band_z = fire_bl.z - 0.48
        shaft_r = pillar_r * 0.952
        for dz in (-0.08, 0.08):
            ring_in, ring_out = [], []
            for i in range(13):
                a = -0.48 * math.pi + (0.96 * math.pi) * i / 12.0
                ca, sa = math.cos(a), math.sin(a)
                ring_in.append(Vector((pillar_axis_x + (shaft_r - 0.004) * ca, fire_bl.y + (shaft_r - 0.004) * sa, band_z + dz - 0.018)))
                ring_out.append(Vector((pillar_axis_x + (shaft_r + 0.016) * ca, fire_bl.y + (shaft_r + 0.016) * sa, band_z + dz + 0.018)))
            _append_loft(bm, [ring_in, ring_out], mat_idx=0, cap_bottom=False, cap_top=False)

        # Backplate on inner face of pillar (+X)
        plate_x = pillar_axis_x + shaft_r + 0.008
        _append_box(bm, (plate_x, fire_bl.y, band_z), (0.032, 0.14, 0.34), mat_idx=0, bevel=0.006, subdiv=1)

        # Horizontal bracket arm & lower curved scroll strut projecting to torch cup
        cup_bot = Vector((fire_bl.x, fire_bl.y, fire_bl.z - 0.54))
        cup_mid = Vector((fire_bl.x, fire_bl.y, fire_bl.z - 0.34))
        _append_cylinder(bm, (plate_x, fire_bl.y, band_z + 0.06), (fire_bl.x, fire_bl.y, band_z + 0.06), 0.022, 0.020, segs=10, mat_idx=0)
        _append_cylinder(bm, (plate_x, fire_bl.y, band_z - 0.14), (fire_bl.x - 0.02, fire_bl.y, band_z + 0.04), 0.018, 0.016, segs=10, mat_idx=0)

        # 2. Tapered ribbed bronze sconce cup (bottom at y=-1.54 -> rim at y=-1.02)
        cup_prof = [
            (fire_bl.z - 0.58, 0.026, 0),
            (fire_bl.z - 0.46, 0.036, 0),
            (fire_bl.z - 0.34, 0.056, 1),
            (fire_bl.z - 0.22, 0.088, 1),
            (fire_bl.z - 0.12, 0.122, 1),
            (fire_bl.z - 0.04, 0.148, 1),
            (fire_bl.z - 0.01, 0.156, 1),  # flared rim
            (fire_bl.z - 0.03, 0.132, 1),  # inner wall
            (fire_bl.z - 0.11, 0.098, 1),
        ]
        c_rings = []
        c_mats = []
        for cz_p, r_p, midx in cup_prof:
            r = []
            for i in range(segs):
                a = 2.0 * math.pi * i / segs
                rib = 0.0045 * math.cos(12.0 * a) if midx == 1 else 0.0
                r.append(Vector((fire_bl.x + (r_p + rib) * math.cos(a), fire_bl.y + (r_p + rib) * math.sin(a), cz_p)))
            c_rings.append(r)
            c_mats.append(midx)
        vr = [[bm.verts.new(p) for p in r] for r in c_rings]
        for iz in range(len(vr) - 1):
            for i in range(segs):
                j = (i + 1) % segs
                f = bm.faces.new((vr[iz][i], vr[iz][j], vr[iz + 1][j], vr[iz + 1][i]))
                f.material_index = c_mats[iz]

        # 3. Glowing sculpted ember/charcoal bed inside cup right at fire_bl.z - 0.04
        _append_ellipsoid(
            bm,
            (fire_bl.x, fire_bl.y, fire_bl.z - 0.065),
            (0.115, 0.115, 0.055),
            u_segs=14 if high_detail else 10,
            v_segs=8 if high_detail else 6,
            mat_idx=2,
        )

        if high_detail:
            displace_bmesh_fbm(bm, amp=0.0028, scale=22.0, seed=404, normal_only=True)

        obj = make_object_from_bmesh(name, bm, col, smooth=True)
        for mname in ("torch_iron", "torch_bronze", "torch_embers"):
            _add_mat_slot(obj, mname)
        return obj

    return make_torch("torch_left2", col_low, False), make_torch("torch_left2_high", col_high, True)


def build_wall_left_bay1(col_low, col_high):
    """Build Bay Left 1 painted plaster wall (x=-4.4, z=-73.85..-77.35, y=-3.5..3.0).

    Material slots:
      0 = wall_blue_plaster (weathered deep lapis-blue plaster field)
      1 = wall_dado_red (terracotta red lower dado)
      2 = wall_trim_gold (moulded gold/turquoise/red border bands)
      3 = wall_exposed_stone (flaked-plaster patches exposing rough sandstone)
    """
    y0_bl = -BAY1_Z_NEAR  # 73.85
    y1_bl = -BAY1_Z_FAR   # 77.35
    z0_bl = BAY1_Y_FLOOR  # -3.50
    z1_bl = BAY1_Y_CEIL   # +3.00

    def make_wall(name, col, high_detail=False):
        bm = bmesh.new()
        ny = 40 if high_detail else 22
        nz = 52 if high_detail else 28

        # Build subdivided front face at x = BAY1_X_WALL facing +X (into gallery)
        grid = []
        for iz in range(nz + 1):
            vz = z0_bl + (z1_bl - z0_bl) * (iz / nz)
            row = []
            for iy in range(ny + 1):
                vy = y0_bl + (y1_bl - y0_bl) * (iy / ny)
                vx = BAY1_X_WALL
                # Moulded horizontal trim bands at dado top (y=-2.25) and upper frieze (y=+2.15)
                if abs(vz - (-2.25)) < 0.08 or abs(vz - 2.15) < 0.09:
                    vx += 0.028
                # Sculpted flaked-plaster patches (recessed slightly to reveal stone underneath)
                d_patch1 = math.hypot((vy - 74.65) * 1.2, (vz - (-1.45)) * 1.1)
                d_patch2 = math.hypot((vy - 76.55) * 1.0, (vz - 0.65) * 1.3)
                d_patch3 = math.hypot((vy - 75.85) * 1.4, (vz - (-2.85)) * 1.5)
                if min(d_patch1, d_patch2, d_patch3) < 0.34:
                    vx -= 0.018
                row.append(bm.verts.new(Vector((vx, vy, vz))))
            grid.append(row)

        for iz in range(nz):
            vz_mid = z0_bl + (z1_bl - z0_bl) * ((iz + 0.5) / nz)
            for iy in range(ny):
                vy_mid = y0_bl + (y1_bl - y0_bl) * ((iy + 0.5) / ny)
                f = bm.faces.new((grid[iz][iy], grid[iz][iy + 1], grid[iz + 1][iy + 1], grid[iz + 1][iy]))
                d_patch1 = math.hypot((vy_mid - 74.65) * 1.2, (vz_mid - (-1.45)) * 1.1)
                d_patch2 = math.hypot((vy_mid - 76.55) * 1.0, (vz_mid - 0.65) * 1.3)
                d_patch3 = math.hypot((vy_mid - 75.85) * 1.4, (vz_mid - (-2.85)) * 1.5)
                if min(d_patch1, d_patch2, d_patch3) < 0.34:
                    f.material_index = 3  # exposed stone
                elif abs(vz_mid - (-2.25)) < 0.14 or abs(vz_mid - 2.15) < 0.16 or vz_mid > 2.45:
                    f.material_index = 2  # gold/painted trim band
                elif vz_mid < -2.25:
                    f.material_index = 1  # terracotta red dado
                else:
                    f.material_index = 0  # deep blue plaster field

        if high_detail:
            displace_bmesh_fbm(bm, amp=0.008, scale=4.2, seed=505, normal_only=True)
        else:
            displace_bmesh_fbm(bm, amp=0.003, scale=3.5, seed=505, normal_only=True)

        obj = make_object_from_bmesh(name, bm, col, smooth=True)
        for mname in ("wall_blue_plaster", "wall_dado_red", "wall_trim_gold", "wall_exposed_stone"):
            _add_mat_slot(obj, mname)
        return obj

    return make_wall("wall_left_bay1", col_low, False), make_wall("wall_left_bay1_high", col_high, True)


def build_floor_bay1(col_low, col_high):
    """Build Bay Left 1 stone floor slabs + drifted sand edge (x=-4.4..0.0, z=-73.85..-77.35, y=-3.5).

    Material slots:
      0 = floor_sandstone (large weathered sandstone slabs with deep joints)
      1 = floor_sand (drifted golden-tan desert sand banking against wall, plinth & column)
    """
    x0 = BAY1_X_WALL    # -4.40
    x1 = BAY1_X_CENTER  #  0.00
    y0 = -BAY1_Z_NEAR   # 73.85
    y1 = -BAY1_Z_FAR    # 77.35
    z_floor = BAY1_Y_FLOOR  # -3.50

    def make_floor(name, col, high_detail=False):
        bm = bmesh.new()
        rng = random.Random(606)

        # 1. Staggered stone slabs (5 courses along Y, 4 slabs per course along X)
        n_courses = 5
        dy = (y1 - y0) / n_courses
        sub_slab = 3 if high_detail else 1
        for ic in range(n_courses):
            cy = y0 + (ic + 0.5) * dy
            n_x = 4 if ic % 2 == 0 else 5
            dx = (x1 - x0) / n_x
            for ix in range(n_x):
                cx = x0 + (ix + 0.5) * dx
                gap = 0.022
                tilt_z = rng.uniform(-0.006, 0.006)
                _append_box(
                    bm,
                    (cx, cy, z_floor - 0.045 + tilt_z),
                    (dx - gap, dy - gap, 0.09),
                    mat_idx=0,
                    bevel=0.014,
                    subdiv=sub_slab,
                )

        # 2. Sculpted drifted sand sheet banking along left wall, curling around plinth & pillar
        nx_s = 36 if high_detail else 22
        ny_s = 32 if high_detail else 20
        s_grid = []
        for iy in range(ny_s + 1):
            vy = y0 + (y1 - y0) * (iy / ny_s)
            row = []
            for ix in range(nx_s + 1):
                vx = x0 + (x1 - x0) * (ix / nx_s)
                # Sand height: banked up to 0.24 m against left wall (x=-4.4), tapering into aisle
                wall_dist = max(0.0, vx - x0)
                bank = 0.22 * math.exp(-((wall_dist / 1.45) ** 1.6))
                # Extra sand drift pillow curling around plinth (x=-3.45, y=75.4) and pillar (x=-3.95, y=77.35)
                d_plinth = math.hypot((vx - (-2.65)) * 1.1, (vy - 75.4) * 0.9)
                d_pillar = math.hypot((vx - (-3.35)) * 1.2, (vy - 77.15) * 1.0)
                drift = 0.09 * math.exp(-(d_plinth / 0.85) ** 2) + 0.12 * math.exp(-(d_pillar / 0.95) ** 2)
                # Gentle wind ripples
                ripple = 0.008 * math.sin(vx * 7.5 + vy * 3.2) * math.exp(-wall_dist * 0.6)
                # Drop slightly below slab top in center aisle so clean stone slabs show through!
                h_sand = bank + drift + ripple - 0.038
                row.append(bm.verts.new(Vector((vx, vy, z_floor + h_sand))))
            s_grid.append(row)

        for iy in range(ny_s):
            for ix in range(nx_s):
                v00 = s_grid[iy][ix]
                v10 = s_grid[iy][ix + 1]
                v11 = s_grid[iy + 1][ix + 1]
                v01 = s_grid[iy + 1][ix]
                # Continuous smooth sand sheet (feathers gently beneath floor slabs with no jagged quad cutouts)
                f = bm.faces.new((v00, v10, v11, v01))
                f.material_index = 1

        if high_detail:
            displace_bmesh_fbm(bm, amp=0.0055, scale=5.0, seed=607, normal_only=True)

        obj = make_object_from_bmesh(name, bm, col, smooth=True)
        for mname in ("floor_sandstone", "floor_sand"):
            _add_mat_slot(obj, mname)
        return obj

    return make_floor("floor_bay1", col_low, False), make_floor("floor_bay1_high", col_high, True)


def main():
    clear_scene()
    area = load_gallery_layout()
    col_low = ensure_collection("Bay1_Low")
    col_high = ensure_collection("Bay1_High")

    low_objs = []
    for builder in (
        lambda: build_king_left1(area, col_low, col_high),
        lambda: build_plinth_left1(area, col_low, col_high),
        lambda: build_pillar_left2(area, col_low, col_high),
        lambda: build_torch_left2(area, col_low, col_high),
        lambda: build_wall_left_bay1(col_low, col_high),
        lambda: build_floor_bay1(col_low, col_high),
    ):
        low, _high = builder()
        low_objs.append(low)

    # Unwrap primary PBR UVMap for every low-poly object
    for obj in low_objs:
        smart_uv_unwrap(obj, uv_name="UVMap", angle_limit=62.0, island_margin=0.015)

    # Pack shared non-overlapping UVLightmap across all 6 bay objects
    pack_shared_lightmap_uvs(low_objs, uv_name="UVLightmap", margin=0.012)

    # Save intermediate .blend for Cycles material baking & lightmap baking
    os.makedirs(OUT_WORK_DIR, exist_ok=True)
    blend_path = os.path.join(OUT_WORK_DIR, "bay1_scene.blend")
    bpy.ops.wm.save_as_mainfile(filepath=blend_path)
    print(f"Saved {blend_path}")

    # Export all 6 game-ready .glb files to public/assets/gallery/bay1/
    os.makedirs(PUBLIC_BAY1_DIR, exist_ok=True)
    for obj in low_objs:
        glb_path = os.path.join(PUBLIC_BAY1_DIR, f"{obj.name}.glb")
        tris = export_glb(obj, glb_path)
        sz_kb = os.path.getsize(glb_path) / 1024.0
        print(f"Exported {obj.name}.glb: {tris} tris, {sz_kb:.1f} KB, uvs={[u.name for u in obj.data.uv_layers]}")


if __name__ == "__main__":
    main()
