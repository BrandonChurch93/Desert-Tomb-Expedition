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
    Three.js rig space (v6):
      X in [-0.04, 1.07]
        - Organic, heavy, teardrop-armored palm: X in [-0.04, 0.62] (length 0.66)
        - Stout fixed lower finger flowing continuously from palm's lower edge:
          X in [0.62, 1.07] (length 0.45 = 0.68x palm)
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

    # 5 coarse, knob-like chitin biting tubercles along the upper (+Y) inner edge (DS S3)
    teeth = [
        (0.655, 0.026, 0.036),
        (0.730, 0.024, 0.034),
        (0.802, 0.021, 0.031),
        (0.870, 0.017, 0.028),
        (0.932, 0.013, 0.024),
    ]

    rings = []
    uvs = []
    x_min, x_max = xs[0], xs[-1]

    for x in xs:
        u_param = (x - x_min) / (x_max - x_min)
        # Smooth organic transition from manus into stout fixed finger (no step/kink)
        finger_t = smoothstep(0.36, 0.70, x)
        dist_t = max(0.0, min(1.0, (x - 0.60) / (1.07 - 0.60)))

        # Asymmetric dorsal/ventral silhouette envelopes so:
        #   - The palm is an organic, heavy teardrop/almond manus (NOT a boxy pillow)
        #   - The ventral (lower) edge flows as ONE continuous heavy curve from wrist
        #     through the palm belly straight into the fixed finger and hooked tip (DS S3)
        wrist_t = smoothstep(-0.04, 0.24, x)
        palm_u = max(0.0, min(1.0, (x + 0.02) / 0.70))
        # Organic teardrop fullness peaking gently around mid-palm (x ~ 0.30..0.38)
        teardrop = (math.sin(palm_u * math.pi) ** 0.78) * (1.0 - 0.14 * palm_u)
        wrist_cuff = 0.018 * bump(x, 0.095, 0.048) - 0.010 * bump(x, 0.040, 0.032)

        # Dorsal envelope: swells smoothly into an armored brow over the hinge, then drops into fixed jaw
        palm_y_top = 0.125 + 0.135 * teardrop + wrist_cuff
        fin_y_top = 0.070 * ((1.0 - dist_t) ** 0.88) - 0.020 * math.sin(dist_t * math.pi * 0.75) + 0.042 * (dist_t ** 2.4)
        y_top = palm_y_top * (1.0 - finger_t) + fin_y_top * finger_t

        # Ventral envelope: ONE continuous sweeping lower curve from wrist -> belly -> fixed finger -> upturned tip
        palm_y_bot = -0.122 - 0.118 * teardrop - wrist_cuff * 0.7
        fin_y_bot = -0.178 * ((1.0 - dist_t) ** 0.76) - 0.026 * math.sin(dist_t * math.pi * 0.72) + 0.042 * (dist_t ** 2.4)
        # Blend ventral edge smoothly across x = 0.38..0.72 so there is ZERO underside ledge
        ventral_t = smoothstep(0.38, 0.72, x)
        y_bot = palm_y_bot * (1.0 - ventral_t) + fin_y_bot * ventral_t

        y_c = 0.5 * (y_top + y_bot)
        ry = max(0.0020, 0.5 * (y_top - y_bot))

        # Horizontal breadth (Z): broad, heavy, rounded teardrop manus tapering smoothly into stout jaw
        palm_zc = 0.024 * wrist_t * (1.0 - 0.18 * smoothstep(0.46, 0.68, x))
        finger_zc = 0.024 + 0.052 * (dist_t ** 1.65)
        z_c = palm_zc * (1.0 - finger_t) + finger_zc * finger_t

        palm_rz = 0.138 + 0.196 * teardrop + wrist_cuff
        fin_rz = 0.0018 + 0.124 * ((1.0 - dist_t) ** 0.80)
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

            # Organic rounded chitin cross-section (no boxy superellipse squaring!)
            py = sy * ry
            pz = sz * rz

            # --- 1. Deep, Crisp Longitudinal Carinae (Keel Ridges) that Read in Clay (DS S1 & DS S3) ---
            palm_w = (1.0 - finger_t) * smoothstep(0.06, 0.20, x)
            # Dorsal-outer main keel + flanking armor troughs
            d_outer_keel = math.exp(-((theta - 1.24 * math.pi) / 0.085) ** 2)
            d_outer_tr_a = math.exp(-((theta - 1.12 * math.pi) / 0.075) ** 2)
            d_outer_tr_b = math.exp(-((theta - 1.37 * math.pi) / 0.080) ** 2)
            # Dorso-front brow keel + flanking troughs
            d_front_keel = math.exp(-((theta - 0.76 * math.pi) / 0.085) ** 2)
            d_front_tr_a = math.exp(-((theta - 0.88 * math.pi) / 0.075) ** 2)
            d_front_tr_b = math.exp(-((theta - 0.64 * math.pi) / 0.080) ** 2)
            # Crisp mid-front oblique keel sweeping continuously from palm into fixed finger
            mid_theta = (0.48 - 0.10 * smoothstep(0.16, 0.78, x)) * math.pi
            mid_front_ridge = math.exp(-((theta - mid_theta) / 0.078) ** 2)
            mid_flank_up = math.exp(-((theta - (mid_theta + 0.11 * math.pi)) / 0.075) ** 2)
            mid_flank_dn = math.exp(-((theta - (mid_theta - 0.11 * math.pi)) / 0.075) ** 2)
            # Crisp ventral-outer & ventral-front keels (sculpted underside, no flat ledge!)
            v_outer_keel = math.exp(-((theta - 1.78 * math.pi) / 0.095) ** 2)
            v_front_keel = math.exp(-((theta - 0.22 * math.pi) / 0.095) ** 2)
            v_groove = math.exp(-((theta - 0.08 * math.pi) / 0.080) ** 2) + math.exp(-((theta - 1.92 * math.pi) / 0.080) ** 2)

            keel_env = smoothstep(0.05, 0.18, x) * (1.0 - smoothstep(0.72, 0.94, dist_t))
            # Smooth organic keel beading (avoids station-aliasing spikes along silhouette)
            keel_bead = 0.88 + 0.12 * math.sin(x * 46.0)
            radial_keel = (
                0.056 * d_outer_keel * keel_bead
                + 0.050 * d_front_keel * keel_bead
                + 0.048 * mid_front_ridge * keel_bead * (1.0 - 0.30 * finger_t)
                - 0.024 * (d_outer_tr_a + d_outer_tr_b + d_front_tr_a + d_front_tr_b) * palm_w
                - 0.026 * (mid_flank_up + mid_flank_dn) * (0.45 + 0.55 * palm_w)
                + 0.038 * v_outer_keel * keel_bead
                + 0.032 * v_front_keel * keel_bead
                - 0.018 * v_groove * palm_w
            ) * keel_env

            # --- 2. Smoothly Seated Articular Pocket (blends movable finger base cleanly into palm) ---
            dx_h = (x - 0.54) / 0.12
            dth_h = math.atan2(math.sin(theta - 1.00 * math.pi), math.cos(theta - 1.00 * math.pi)) / 0.38
            r_h = math.sqrt(dx_h * dx_h + dth_h * dth_h)
            socket_recess = -0.020 * max(0.0, 1.0 - r_h * r_h) ** 1.5 if r_h < 1.0 else 0.0
            socket_rim = 0.014 * math.exp(-((r_h - 1.08) / 0.26) ** 2) * smoothstep(0.36, 0.46, x)

            # --- 3. Fixed Finger Biting Crest, Flank Grooves & Coarse Knob-Like Teeth (DS S3) ---
            # Wider angular span so knobs read as chunky 3D rounded molars, not thin fins
            bite_crest = math.exp(-((theta - 1.00 * math.pi) / 0.34) ** 2)
            bite_groove = (
                math.exp(-((theta - 0.74 * math.pi) / 0.12) ** 2)
                + math.exp(-((theta - 1.26 * math.pi) / 0.12) ** 2)
            )
            tooth_h = 0.0
            for tx, th, tw in teeth:
                tooth_h += th * bump(x, tx, tw)
            blade_fade = 1.0 - smoothstep(0.76, 0.94, dist_t)
            py += (0.010 * finger_t * blade_fade + tooth_h) * bite_crest
            radial_groove = -0.014 * finger_t * blade_fade * bite_groove

            # --- 4. Bold Macro Chitin Granulation on Dorsal/Front Palm (DS S1 Detail Reference) ---
            front_dorsal_w = 0.50 + 0.50 * max(0.0, sy * 0.55 + sz * 0.45)
            gran_mask = (
                smoothstep(0.08, 0.20, x)
                * (1.0 - smoothstep(0.62, 0.88, x))
                * front_dorsal_w
                * (1.0 - smoothstep(0.0, 1.0, max(0.0, 1.0 - r_h)))
            )
            gran = fbm_granules(x * 0.75, (py + y_c) * 0.75, (pz + z_c) * 0.75)
            radial_gran = 0.018 * gran * gran_mask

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
    Sculpts the Right articulated movable upper/inner pincer finger in Three.js rig space (v6):
      X in [-0.14, 0.64]
        - Deeply seated, flared articular base nested smoothly inside palm (X in [-0.14, 0.16])
          so there is ZERO visible step where the upper jaw emerges from the manus
        - Stout exposed upper jaw blade: X in [0.16, 0.64] (length 0.48 = 0.72x palm)
      Rig applies `movableFingerGroup.rotation.z = +0.60..+0.64 rad`; downward-angled
      stout centerline yields a tight, heavy crushing V-gape matching DS S3 & DS S1.
    """
    xs = (
        linspace(-0.14, 0.08, 8)[:-1]
        + linspace(0.08, 0.56, 29)[:-1]
        + linspace(0.56, 0.64, 7)
    )
    n_seg = 32

    # 5 coarse, knob-like chitin biting tubercles along the LOWER (-Y) opposing edge (DS S3)
    teeth = [
        (0.160, 0.025, 0.035),
        (0.236, 0.023, 0.033),
        (0.310, 0.020, 0.030),
        (0.382, 0.016, 0.027),
        (0.450, 0.012, 0.023),
    ]

    rings = []
    uvs = []
    x_min, x_max = xs[0], xs[-1]

    for x in xs:
        u_param = (x - x_min) / (x_max - x_min)
        t = max(0.0, min(1.0, (x - 0.02) / (0.64 - 0.02)))

        # Centerline: smoothly emerges from the palm's dorsal hinge and curves into
        # a compact crushing V-gape with a strong downward-hooked acuminate tip
        y_c = 0.024 * math.sin(t * math.pi * 0.68) - 0.072 * t - 0.112 * (t ** 2.35)
        # Smoothly flared articular base (x in [-0.14, 0.18]) that tucks seamlessly under
        # the palm's dorsal brow with ZERO protruding step, tapering powerfully into the stout blade
        base_blend = 1.0 - smoothstep(-0.04, 0.20, x)
        z_c = 0.018 + 0.048 * (t ** 1.65) - 0.028 * base_blend
        taper = (1.0 - t) ** 0.78
        ry = 0.0020 + 0.142 * taper + 0.036 * base_blend
        rz = 0.0018 + 0.132 * (taper ** 0.90) + 0.028 * base_blend

        if x < -0.06:
            cap_s = 0.62 + 0.38 * smoothstep(-0.14, -0.06, x)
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

            # Deep, crisp dorsal outer spine keel (+Y, theta = pi) & flanking grooves
            d_ridge = math.exp(-((theta - 1.00 * math.pi) / 0.14) ** 2)
            d_flank = (
                math.exp(-((theta - 0.82 * math.pi) / 0.10) ** 2)
                + math.exp(-((theta - 1.18 * math.pi) / 0.10) ** 2)
            )
            lat_ridge = math.exp(-((theta - 0.58 * math.pi) / 0.12) ** 2)
            dth_bite = math.atan2(math.sin(theta), math.cos(theta))
            # Wider angular span so knobs read as solid 3D chitin molars
            bite_crest = math.exp(-(dth_bite / 0.34) ** 2)
            bite_groove = (
                math.exp(-((theta - 0.24 * math.pi) / 0.12) ** 2)
                + math.exp(-((theta - 1.76 * math.pi) / 0.12) ** 2)
            )

            tooth_h = 0.0
            for tx, th, tw in teeth:
                tooth_h += th * bump(x, tx, tw)

            blade_env = smoothstep(0.02, 0.14, x)
            blade_fade = 1.0 - smoothstep(0.76, 0.94, t)
            py -= (0.010 * blade_env * blade_fade + tooth_h) * bite_crest
            py += 0.044 * d_ridge * blade_env * blade_fade
            pz += 0.026 * lat_ridge * blade_env * blade_fade

            gran_mask = (
                smoothstep(0.00, 0.12, x)
                * (1.0 - smoothstep(0.34, 0.54, x))
                * (0.45 + 0.55 * max(0.0, sy * 0.55 + sz * 0.45))
            )
            gran = fbm_granules((x + 2.3) * 0.75, (py + y_c) * 0.75, (pz + z_c) * 0.75)
            dr = (
                0.014 * gran * gran_mask
                - 0.018 * d_flank * blade_env * blade_fade
                - 0.013 * blade_env * blade_fade * bite_groove
            )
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
