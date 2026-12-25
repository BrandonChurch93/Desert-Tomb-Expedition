"""
Blender 4.5 LTS deterministic sculpting script for the giant desert scorpion's
pincer claws (Order 495bx).

Rebuilds `scorpion_claw_palm_mesh_L/R` (armored manus + fixed lower/outer jaw)
and `scorpion_claw_movable_mesh_L/R` (articulated upper/inner jaw) from scratch
using `bpy` / `bmesh`, matching:
  - Silhouette: Scorpion Shape Reference (`DS S3` + `SR3 09 Scorpion A`)
    - Wide, armored, shield-faceted palm with a taut dorsal brow line, bold
      longitudinal dorsal/lateral/ventral carinae (keel ridges), and a seated
      beveled wrist cuff.
    - Recessed articular hinge socket with raised armored lip aligned to the
      exact rig pivot of `movableFingerGroup` in `src/creatures/scorpion.ts`.
    - Long, muscular, curved opposing pincer fingers tapering to inward-hooked
      acuminate tips with smoothly sculpted serrated biting tubercles along
      both opposing inner edges.
  - Surface: Scorpion Detail Reference (`DS S1`)
    - Form-following longitudinal chitin granulation and carina micro-beading
      along the dorsal palm shoulders and ridges, fading cleanly into sleek
      armored chitin toward the hooked tips.

Preserves all 16 other meshes in `public/assets/creatures/scorpion/scorpion.glb`,
all node names, material slot (`ScorpionHeroPBR`), rig pivots, animations, and
program variants (0 new shader programs).

Run:
  .tools/blender-4.5.17-linux-x64/blender --background --python \
    pipeline/blender/scorpion/sculpt_scorpion_claws.py
"""

import math
import os
import sys
import bpy
import bmesh
from mathutils import Vector

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
GLB_PATH = os.path.join(REPO_ROOT, "public", "assets", "creatures", "scorpion", "scorpion.glb")


def smoothstep(edge0: float, edge1: float, x: float) -> float:
    if edge1 == edge0:
        return 0.0
    t = max(0.0, min(1.0, (x - edge0) / (edge1 - edge0)))
    return t * t * (3.0 - 2.0 * t)


def bump(x: float, center: float, half_width: float) -> float:
    d = abs(x - center) / max(1e-6, half_width)
    if d >= 1.0:
        return 0.0
    u = 1.0 - d * d
    return u * u


def linspace(a: float, b: float, n: int) -> list[float]:
    if n <= 1:
        return [a]
    return [a + (b - a) * (i / float(n - 1)) for i in range(n)]


def hash3(ix: int, iy: int, iz: int) -> float:
    n = (ix * 374761393 + iy * 668265263 + iz * 2147483647) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    n = n ^ (n >> 16)
    return (n & 0xFFFFFF) / float(0x1000000)


def value_noise_3d(x: float, y: float, z: float) -> float:
    ix = math.floor(x)
    iy = math.floor(y)
    iz = math.floor(z)
    fx = x - ix
    fy = y - iy
    fz = z - iz
    ux = fx * fx * (3.0 - 2.0 * fx)
    uy = fy * fy * (3.0 - 2.0 * fy)
    uz = fz * fz * (3.0 - 2.0 * fz)

    def lerp(a: float, b: float, t: float) -> float:
        return a + (b - a) * t

    c000 = hash3(ix, iy, iz)
    c100 = hash3(ix + 1, iy, iz)
    c010 = hash3(ix, iy + 1, iz)
    c110 = hash3(ix + 1, iy + 1, iz)
    c001 = hash3(ix, iy, iz + 1)
    c101 = hash3(ix + 1, iy, iz + 1)
    c011 = hash3(ix, iy + 1, iz + 1)
    c111 = hash3(ix + 1, iy + 1, iz + 1)

    c00 = lerp(c000, c100, ux)
    c10 = lerp(c010, c110, ux)
    c01 = lerp(c001, c101, ux)
    c11 = lerp(c011, c111, ux)
    c0 = lerp(c00, c10, uy)
    c1 = lerp(c01, c11, uy)
    return lerp(c0, c1, uz)


def fbm_granules(x: float, y: float, z: float) -> float:
    """Form-following raised chitinous granules (DS S1 Detail Reference)."""
    # Elongated along longitudinal X so grain flows naturally along the armored palm
    n1 = value_noise_3d(x * 20.0, y * 34.0, z * 34.0)
    n2 = value_noise_3d(x * 40.0 + 7.1, y * 58.0 - 3.4, z * 58.0 + 11.7)
    g1 = max(0.0, (n1 - 0.36) / 0.64) ** 1.35
    g2 = max(0.0, (n2 - 0.42) / 0.58) ** 1.35
    return g1 * 0.65 + g2 * 0.35


def rig_to_blender_coords(x: float, y: float, z: float) -> Vector:
    """
    Maps Three.js rig space (X=wrist->tip, Y=up/dorsal, Z=front/camera)
    into Blender mesh space prior to `export_yup=True` so that:
      Blender export_yup=True -> GLB (X, -Z, Y)
      Three.js scorpionJointGeometry rotateX(-pi/2) -> (X, Y, Z) exact identity!
    Determinant of diag(1, -1, -1) is +1, preserving triangle winding & normals.
    """
    return Vector((x, -y, -z))


def build_lofted_mesh(
    mesh_name: str,
    rings_rig: list[list[tuple[float, float, float]]],
    uvs: list[list[tuple[float, float]]],
    side_sign: int,
    material,
):
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")

    n_rings = len(rings_rig)
    n_seg = len(rings_rig[0])

    bm_rings = []
    for r_idx in range(n_rings):
        ring_verts = []
        for s_idx in range(n_seg):
            rx, ry, rz = rings_rig[r_idx][s_idx]
            vx = rx * side_sign
            v = bm.verts.new(rig_to_blender_coords(vx, ry, rz))
            ring_verts.append(v)
        bm_rings.append(ring_verts)

    def ring_center(ring):
        cx = sum(p[0] for p in ring) / len(ring)
        cy = sum(p[1] for p in ring) / len(ring)
        cz = sum(p[2] for p in ring) / len(ring)
        return (cx, cy, cz)

    p0 = ring_center(rings_rig[0])
    p1 = ring_center(rings_rig[-1])
    v_cap0 = bm.verts.new(rig_to_blender_coords(p0[0] * side_sign, p0[1], p0[2]))
    v_cap1 = bm.verts.new(rig_to_blender_coords(p1[0] * side_sign, p1[1], p1[2]))

    for r in range(n_rings - 1):
        for s in range(n_seg):
            sn = (s + 1) % n_seg
            v00 = bm_rings[r][s]
            v01 = bm_rings[r][sn]
            v11 = bm_rings[r + 1][sn]
            v10 = bm_rings[r + 1][s]

            u00 = uvs[r][s]
            u01 = uvs[r][s + 1]
            u11 = uvs[r + 1][s + 1]
            u10 = uvs[r + 1][s]

            if side_sign > 0:
                verts = (v00, v10, v11, v01)
                fuvs = (u00, u10, u11, u01)
            else:
                verts = (v00, v01, v11, v10)
                fuvs = (u00, u01, u11, u10)
            try:
                f = bm.faces.new(verts)
                f.smooth = True
                for loop, uv in zip(f.loops, fuvs):
                    loop[uv_layer].uv = uv
            except ValueError:
                pass

    for s in range(n_seg):
        sn = (s + 1) % n_seg
        v0 = bm_rings[0][s]
        v1 = bm_rings[0][sn]
        if side_sign > 0:
            verts = (v_cap0, v0, v1)
            fuvs = ((0.03, 0.5), uvs[0][s], uvs[0][s + 1])
        else:
            verts = (v_cap0, v1, v0)
            fuvs = ((0.03, 0.5), uvs[0][s + 1], uvs[0][s])
        try:
            f = bm.faces.new(verts)
            f.smooth = True
            for loop, uv in zip(f.loops, fuvs):
                loop[uv_layer].uv = uv
        except ValueError:
            pass

    for s in range(n_seg):
        sn = (s + 1) % n_seg
        v0 = bm_rings[-1][s]
        v1 = bm_rings[-1][sn]
        if side_sign > 0:
            verts = (v_cap1, v1, v0)
            fuvs = ((0.97, 0.5), uvs[-1][s + 1], uvs[-1][s])
        else:
            verts = (v_cap1, v0, v1)
            fuvs = ((0.97, 0.5), uvs[-1][s], uvs[-1][s + 1])
        try:
            f = bm.faces.new(verts)
            f.smooth = True
            for loop, uv in zip(f.loops, fuvs):
                loop[uv_layer].uv = uv
        except ValueError:
            pass

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bmesh.ops.triangulate(bm, faces=bm.faces)

    me = bpy.data.meshes.new(mesh_name)
    bm.to_mesh(me)
    bm.free()

    if material is not None:
        me.materials.append(material)
    for p in me.polygons:
        p.use_smooth = True
    return me


def generate_claw_palm_rings():
    """
    Sculpts the Right claw palm (manus) + fixed lower/outer pincer finger in
    Three.js rig space (v5):
      X in [-0.04, 1.07]
        - Broad, heavy, inflated armored palm: X in [-0.04, 0.62] (length 0.66)
        - Stout, muscular fixed lower finger:  X in [ 0.62, 1.07] (length 0.45 = 0.68x palm)
      Y = dorsal (+Y) / ventral (-Y)
      Z = front/camera (+Z) / back/outer (-Z)

    Rig reference (`src/creatures/scorpion.ts`, unchanged):
      palmMesh.scale = (1.16, 1.24, 1.28)
      movableFingerGroup.position = (0.48, -0.06, -0.05)
    """
    xs = (
        linspace(-0.04, 0.14, 8)[:-1]
        + linspace(0.14, 0.62, 22)[:-1]
        + linspace(0.62, 0.99, 28)[:-1]
        + linspace(0.99, 1.07, 7)
    )
    n_seg = 44

    # 5 tighter chitin biting tubercles along the upper (+Y) inner crest of the fixed finger
    teeth = [
        (0.665, 0.017, 0.024),
        (0.735, 0.016, 0.023),
        (0.802, 0.014, 0.021),
        (0.865, 0.012, 0.019),
        (0.922, 0.009, 0.017),
    ]

    rings = []
    uvs = []
    x_min, x_max = xs[0], xs[-1]

    for x in xs:
        u_param = (x - x_min) / (x_max - x_min)
        finger_t = smoothstep(0.50, 0.68, x)
        dist_t = max(0.0, min(1.0, (x - 0.60) / (1.07 - 0.60)))

        # Centerline:
        # Heavy palm sits broad and taut; stout lower fixed finger sweeps gently down
        # and hooks decisively UPWARD & slightly forward (+Z) at tip.
        palm_yc = 0.008 * smoothstep(0.10, 0.44, x)
        finger_yc = -0.044 - 0.066 * math.sin(dist_t * math.pi * 0.72) + 0.080 * (dist_t ** 2.3)
        y_c = palm_yc * (1.0 - finger_t) + finger_yc * finger_t

        palm_zc = 0.024 * smoothstep(0.08, 0.46, x) * (1.0 - 0.20 * smoothstep(0.46, 0.64, x))
        finger_zc = 0.026 + 0.052 * (dist_t ** 1.65)
        z_c = palm_zc * (1.0 - finger_t) + finger_zc * finger_t

        # Cross-section half-axes:
        # Broad, heavy, inflated armored manus (DS S1 & DS S3) staying inside fall-pose paving clearance
        wrist_cuff = 0.022 * bump(x, 0.105, 0.046) - 0.014 * bump(x, 0.048, 0.032)
        palm_u = max(0.0, min(1.0, (x - 0.01) / 0.65))
        palm_dome = math.sin(palm_u * math.pi) ** 0.56
        palm_ry = 0.128 + 0.112 * palm_dome + wrist_cuff
        palm_rz = 0.144 + 0.194 * palm_dome + wrist_cuff * 1.15

        # Stout, thick-based fixed finger tapering powerfully to hooked acuminate tip
        taper = (1.0 - dist_t) ** 0.78
        fin_ry = 0.0020 + 0.126 * taper
        fin_rz = 0.0018 + 0.122 * (taper ** 0.92)

        ry = palm_ry * (1.0 - finger_t) + fin_ry * finger_t
        rz = palm_rz * (1.0 - finger_t) + fin_rz * finger_t

        if x < -0.005:
            cap_s = 0.78 + 0.22 * smoothstep(-0.04, -0.005, x)
            ry *= cap_s
            rz *= cap_s

        ring = []
        ring_uv = []
        for s in range(n_seg):
            v_param = s / float(n_seg)
            theta = v_param * 2.0 * math.pi
            sy = -math.cos(theta)  # -1 ventral, +1 dorsal
            sz = math.sin(theta)   # +1 front/camera, -1 back/outer

            # Heavy armored faceted manus cross-section (inflated shoulders, crisp flat facets)
            palm_w = (1.0 - finger_t) * smoothstep(0.06, 0.20, x)
            sq_y = math.copysign(abs(sy) ** (1.0 - 0.18 * palm_w), sy)
            sq_z = math.copysign(abs(sz) ** (1.0 - 0.18 * palm_w), sz)

            py = sq_y * ry
            pz = sq_z * rz

            # --- 1. Clear Dorsal, Front & Ventral Carinae (Keel Ridges, DS S1 & DS S3) ---
            d_outer_keel = math.exp(-((theta - 1.24 * math.pi) / 0.12) ** 2)
            d_front_keel = math.exp(-((theta - 0.76 * math.pi) / 0.12) ** 2)
            mid_theta = (0.50 - 0.10 * smoothstep(0.16, 0.78, x)) * math.pi
            mid_front_ridge = math.exp(-((theta - mid_theta) / 0.10) ** 2)
            mid_flank_up = math.exp(-((theta - (mid_theta + 0.13 * math.pi)) / 0.09) ** 2)
            mid_flank_dn = math.exp(-((theta - (mid_theta - 0.13 * math.pi)) / 0.09) ** 2)
            d_shield_flat = math.exp(-((theta - 1.00 * math.pi) / 0.18) ** 2)
            v_outer_keel = math.exp(-((theta - 1.80 * math.pi) / 0.14) ** 2)
            v_front_keel = math.exp(-((theta - 0.20 * math.pi) / 0.13) ** 2)
            v_belly_flat = math.exp(-((theta - 0.00 * math.pi) / 0.18) ** 2)

            keel_env = smoothstep(0.06, 0.19, x) * (1.0 - smoothstep(0.70, 0.93, dist_t))
            radial_keel = (
                0.052 * d_outer_keel
                + 0.046 * d_front_keel
                + 0.042 * mid_front_ridge * (1.0 - 0.40 * finger_t)
                - 0.020 * (mid_flank_up + mid_flank_dn) * palm_w
                - 0.026 * d_shield_flat * palm_w
                + 0.036 * v_outer_keel
                + 0.030 * v_front_keel
                - 0.022 * v_belly_flat * palm_w
            ) * keel_env

            # --- 2. Seated Articular Hinge Collar at Movable Finger Exit ---
            dx_h = (x - 0.56) / 0.095
            dth_h = math.atan2(math.sin(theta - 1.02 * math.pi), math.cos(theta - 1.02 * math.pi)) / 0.34
            r_h = math.sqrt(dx_h * dx_h + dth_h * dth_h)
            socket_recess = -0.026 * max(0.0, 1.0 - r_h * r_h) ** 1.5 if r_h < 1.0 else 0.0
            socket_rim = 0.018 * math.exp(-((r_h - 1.05) / 0.24) ** 2) * smoothstep(0.40, 0.49, x)

            # --- 3. Fixed Finger Biting Crest, Flank Grooves & Smaller Serrated Tubercles ---
            bite_crest = math.exp(-((theta - 1.00 * math.pi) / 0.24) ** 2)
            bite_groove = (
                math.exp(-((theta - 0.80 * math.pi) / 0.14) ** 2)
                + math.exp(-((theta - 1.20 * math.pi) / 0.14) ** 2)
            )
            tooth_h = 0.0
            for tx, th, tw in teeth:
                tooth_h += th * bump(x, tx, tw)
            blade_fade = 1.0 - smoothstep(0.75, 0.93, dist_t)
            py += (0.012 * finger_t * blade_fade + tooth_h) * bite_crest
            radial_groove = -0.012 * finger_t * blade_fade * bite_groove

            # --- 4. Form-Following Chitin Granulation & Carina Micro-Beading (DS S1) ---
            front_dorsal_w = 0.55 + 0.45 * max(0.0, sy * 0.55 + sz * 0.45)
            gran_mask = (
                smoothstep(0.07, 0.19, x)
                * (1.0 - smoothstep(0.64, 0.90, x))
                * front_dorsal_w
                * (1.0 - smoothstep(0.0, 1.0, max(0.0, 1.0 - r_h)))
            )
            gran = fbm_granules(x, py + y_c, pz + z_c)
            carina_beads = (
                (d_outer_keel + 0.95 * d_front_keel + 0.95 * mid_front_ridge + 0.75 * v_outer_keel)
                * (0.5 + 0.5 * math.sin(x * 92.0))
                * 0.0110
            )
            radial_gran = (0.0190 * gran + carina_beads) * gran_mask

            dr = radial_keel + socket_recess + socket_rim + radial_groove + radial_gran
            py += sy * dr
            pz += sz * dr

            ring.append((x, y_c + py, z_c + pz))
            ring_uv.append((0.04 + 0.92 * u_param, 0.04 + 0.92 * v_param))

        ring_uv.append((0.04 + 0.92 * u_param, 0.96))
        rings.append(ring)
        uvs.append(ring_uv)

    return rings, uvs


def generate_claw_movable_rings():
    """
    Sculpts the Right articulated movable upper/inner pincer finger in Three.js rig space (v5):
      X in [-0.06, 0.59]
        - Seated hinge condyle: X in [-0.06, 0.14]
        - Stout exposed upper blade: X in [0.14, 0.59] (length 0.45 = 0.68x palm)
      Rig applies `movableFingerGroup.rotation.z = +0.60..+0.64 rad` (+34..+37 deg);
      sculpting a downward-angled stout blade yields a tight, heavy predatory gape
      at rest/hiss matching DS S3 & DS S1 (zero wide-open 'tongs' look).
    """
    xs = (
        linspace(-0.06, 0.08, 7)[:-1]
        + linspace(0.08, 0.56, 30)[:-1]
        + linspace(0.56, 0.64, 7)
    )
    n_seg = 32

    # 5 tighter chitin biting tubercles along the LOWER (-Y) opposing edge
    teeth = [
        (0.165, 0.016, 0.023),
        (0.238, 0.015, 0.022),
        (0.310, 0.013, 0.020),
        (0.380, 0.011, 0.019),
        (0.448, 0.008, 0.016),
    ]

    rings = []
    uvs = []
    x_min, x_max = xs[0], xs[-1]

    for x in xs:
        u_param = (x - x_min) / (x_max - x_min)
        t = max(0.0, min(1.0, (x - 0.01) / (0.64 - 0.01)))

        # Centerline: angles gently downward in local space so under the rig's +0.62 rad
        # hiss rotation the upper jaw closes to a compact, stout crushing V-gape
        # (serrations clearly visible, opposing hooked tips aligned).
        y_c = 0.026 * math.sin(t * math.pi * 0.68) - 0.072 * t - 0.110 * (t ** 2.35)
        z_c = 0.018 + 0.048 * (t ** 1.65)

        # Heavy seated articular condyle + thick, muscular blade tapering to hooked tip
        knuckle = bump(x, 0.015, 0.085)
        taper = (1.0 - t) ** 0.78
        ry = 0.0020 + 0.138 * taper + 0.028 * knuckle
        rz = 0.0018 + 0.128 * (taper ** 0.90) + 0.024 * knuckle

        if x < -0.02:
            cap_s = 0.58 + 0.42 * smoothstep(-0.06, -0.02, x)
            ry *= cap_s
            rz *= cap_s

        ring = []
        ring_uv = []
        for s in range(n_seg):
            v_param = s / float(n_seg)
            theta = v_param * 2.0 * math.pi
            sy = -math.cos(theta)  # -1 lower biting edge, +1 dorsal spine
            sz = math.sin(theta)   # +1 front, -1 back

            py = sy * ry
            pz = sz * rz

            # Crisp dorsal outer spine ridge (+Y, theta = pi) & lateral bevel
            d_ridge = math.exp(-((theta - 1.00 * math.pi) / 0.22) ** 2)
            lat_ridge = math.exp(-((theta - 0.65 * math.pi) / 0.18) ** 2)
            dth_bite = math.atan2(math.sin(theta), math.cos(theta))
            bite_crest = math.exp(-(dth_bite / 0.25) ** 2)
            bite_groove = (
                math.exp(-((theta - 0.20 * math.pi) / 0.14) ** 2)
                + math.exp(-((theta - 1.80 * math.pi) / 0.14) ** 2)
            )

            tooth_h = 0.0
            for tx, th, tw in teeth:
                tooth_h += th * bump(x, tx, tw)

            blade_env = smoothstep(0.04, 0.14, x)
            blade_fade = 1.0 - smoothstep(0.75, 0.93, t)
            py -= (0.011 * blade_env * blade_fade + tooth_h) * bite_crest
            py += 0.036 * d_ridge * blade_env * blade_fade
            pz += 0.020 * lat_ridge * blade_env * blade_fade

            # Form-following chitin granulation on proximal dorsal/front half (DS S1)
            gran_mask = (
                smoothstep(0.02, 0.12, x)
                * (1.0 - smoothstep(0.32, 0.54, x))
                * (0.45 + 0.55 * max(0.0, sy * 0.55 + sz * 0.45))
            )
            gran = fbm_granules(x + 2.3, py + y_c, pz + z_c)
            dr = (0.0140 * gran) * gran_mask - 0.011 * blade_env * blade_fade * bite_groove
            py += sy * dr
            pz += sz * dr

            ring.append((x, y_c + py, z_c + pz))
            ring_uv.append((0.04 + 0.92 * u_param, 0.04 + 0.92 * v_param))

        ring_uv.append((0.04 + 0.92 * u_param, 0.96))
        rings.append(ring)
        uvs.append(ring_uv)

    return rings, uvs


def main():
    in_glb = GLB_PATH
    out_glb = GLB_PATH
    if "--" in sys.argv:
        extra = sys.argv[sys.argv.index("--") + 1:]
        i = 0
        pos = []
        while i < len(extra):
            if extra[i] == "--input" and i + 1 < len(extra):
                in_glb = os.path.abspath(extra[i + 1])
                i += 2
            elif extra[i] == "--output" and i + 1 < len(extra):
                out_glb = os.path.abspath(extra[i + 1])
                i += 2
            else:
                pos.append(extra[i])
                i += 1
        if len(pos) == 1:
            out_glb = os.path.abspath(pos[0])
        elif len(pos) >= 2:
            in_glb = os.path.abspath(pos[0])
            out_glb = os.path.abspath(pos[1])

    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=in_glb)

    shared_mat = bpy.data.materials.get("ScorpionHeroPBR")
    if shared_mat is None and len(bpy.data.materials) > 0:
        shared_mat = bpy.data.materials[0]

    palm_rings, palm_uvs = generate_claw_palm_rings()
    mov_rings, mov_uvs = generate_claw_movable_rings()

    replacements = [
        ("scorpion_claw_palm_mesh_R", palm_rings, palm_uvs, +1),
        ("scorpion_claw_palm_mesh_L", palm_rings, palm_uvs, -1),
        ("scorpion_claw_movable_mesh_R", mov_rings, mov_uvs, +1),
        ("scorpion_claw_movable_mesh_L", mov_rings, mov_uvs, -1),
    ]

    for obj_name, rings, uvs, side_sign in replacements:
        obj = bpy.data.objects.get(obj_name)
        if obj is None:
            raise RuntimeError(f"Expected object {obj_name} not found in {GLB_PATH}")
        old_mesh = obj.data
        new_mesh = build_lofted_mesh(obj_name + "_sculpt", rings, uvs, side_sign, shared_mat)
        obj.data = new_mesh
        obj.location = (0.0, 0.0, 0.0)
        obj.rotation_euler = (0.0, 0.0, 0.0)
        obj.scale = (1.0, 1.0, 1.0)
        if old_mesh.users == 0:
            bpy.data.meshes.remove(old_mesh)
        new_mesh.name = obj_name
        print(f"Rebuilt {obj_name}: verts={len(new_mesh.vertices)} tris={len(new_mesh.polygons)}")

    bpy.ops.export_scene.gltf(
        filepath=out_glb,
        export_format="GLB",
        export_yup=True,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
        export_apply=False,
    )
    print(f"Exported sculpted scorpion GLB -> {out_glb} ({os.path.getsize(out_glb)} bytes)")


if __name__ == "__main__":
    main()
