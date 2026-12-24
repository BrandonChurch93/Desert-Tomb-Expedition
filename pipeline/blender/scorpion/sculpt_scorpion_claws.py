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
    Three.js rig space:
      X in [-0.04, 1.19]  (seated wrist collar -> hooked fixed-finger tip)
      Y = dorsal (+Y) / ventral (-Y)
      Z = front/camera (+Z) / back/outer (-Z)

    Rig reference (`src/creatures/scorpion.ts`):
      palmMesh.scale = (1.16, 1.24, 1.28)
      movableFingerGroup.position = (0.48, -0.06, -0.05) -> palm local pivot:
      (0.414, -0.048, -0.039)
    """
    # Dense longitudinal stations so palm carinae, hinge lip, and serrated teeth are crisp
    xs = (
        linspace(-0.04, 0.14, 8)[:-1]
        + linspace(0.14, 0.52, 18)[:-1]
        + linspace(0.52, 1.03, 32)[:-1]
        + linspace(1.03, 1.13, 7)
    )
    n_seg = 44

    # 6 organic chitin biting tubercles along the upper (+Y) inner crest of the fixed finger (DS S3)
    teeth = [
        (0.585, 0.028, 0.030),
        (0.665, 0.027, 0.028),
        (0.742, 0.024, 0.026),
        (0.818, 0.021, 0.024),
        (0.888, 0.017, 0.022),
        (0.952, 0.014, 0.019),
    ]

    rings = []
    uvs = []
    x_min, x_max = xs[0], xs[-1]

    for x in xs:
        u_param = (x - x_min) / (x_max - x_min)
        finger_t = smoothstep(0.44, 0.61, x)
        dist_t = max(0.0, min(1.0, (x - 0.53) / (1.13 - 0.53)))

        # Centerline:
        # Palm sits taut and armored; lower fixed finger sweeps gently down (DS S3)
        # then hooks cleanly UPWARD & slightly forward (+Z) at the predatory tip,
        # staying inside the verified fall-pose paving clearance envelope.
        palm_yc = -0.012 * smoothstep(0.12, 0.38, x)
        finger_yc = -0.046 - 0.112 * math.sin(dist_t * math.pi * 0.72) + 0.092 * (dist_t ** 2.7)
        y_c = palm_yc * (1.0 - finger_t) + finger_yc * finger_t

        palm_zc = 0.022 * smoothstep(0.08, 0.40, x) * (1.0 - 0.25 * smoothstep(0.40, 0.56, x))
        finger_zc = 0.028 + 0.062 * (dist_t ** 1.7)
        z_c = palm_zc * (1.0 - finger_t) + finger_zc * finger_t

        # Cross-section half-axes:
        # Tauter vertical height (less spherical balloon!) + strong armored breadth (DS S3 + DS S1)
        wrist_cuff = 0.022 * bump(x, 0.115, 0.045) - 0.014 * bump(x, 0.055, 0.032)
        palm_u = max(0.0, min(1.0, (x - 0.04) / 0.56))
        # Flat-topped armored plateau across mid-palm rather than a peaked sine sphere
        palm_plateau = math.sin(palm_u * math.pi) ** 0.65
        palm_ry = 0.128 + 0.098 * palm_plateau + wrist_cuff
        palm_rz = 0.135 + 0.145 * palm_plateau + wrist_cuff * 1.15

        # Sleeker, muscular lower fixed finger tapering smoothly to razor-sharp acuminate tip
        taper = (1.0 - dist_t) ** 0.86
        fin_ry = 0.0015 + 0.100 * taper
        fin_rz = 0.0014 + 0.094 * (taper ** 0.94)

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

            # Armored faceted shield cross-section (squared shoulders, flatter dorsal & front plates)
            palm_w = (1.0 - finger_t) * smoothstep(0.06, 0.20, x)
            sq_y = math.copysign(abs(sy) ** (1.0 - 0.24 * palm_w), sy)
            sq_z = math.copysign(abs(sz) ** (1.0 - 0.20 * palm_w), sz)

            py = sq_y * ry
            pz = sq_z * rz

            # --- 1. Bold Longitudinal Armored Carinae (Keel Ridges, DS S1 & DS S3) ---
            # Main dorsal-outer carina (theta ~ 1.26*pi)
            d_outer_keel = math.exp(-((theta - 1.26 * math.pi) / 0.18) ** 2)
            # Secondary dorso-front brow ridge (theta ~ 0.76*pi)
            d_front_keel = math.exp(-((theta - 0.76 * math.pi) / 0.18) ** 2)
            # Crisp mid-front armored carina sweeping obliquely toward the lower finger (theta ~ 0.48*pi -> 0.40*pi)
            mid_theta = (0.50 - 0.10 * smoothstep(0.15, 0.75, x)) * math.pi
            mid_front_ridge = math.exp(-((theta - mid_theta) / 0.14) ** 2)
            # Flanking armor bevel channels above & below the mid-front carina (breaks up front face!)
            mid_flank_up = math.exp(-((theta - (mid_theta + 0.14 * math.pi)) / 0.10) ** 2)
            mid_flank_dn = math.exp(-((theta - (mid_theta - 0.14 * math.pi)) / 0.10) ** 2)
            # Flattened dorsal shield bevel between the two dorsal carinae
            d_shield_flat = math.exp(-((theta - 1.00 * math.pi) / 0.20) ** 2)
            # Crisp ventral-front bevel & lower keel (theta ~ 0.16*pi & 1.82*pi)
            v_outer_keel = math.exp(-((theta - 1.82 * math.pi) / 0.21) ** 2)
            v_front_keel = math.exp(-((theta - 0.16 * math.pi) / 0.19) ** 2)

            keel_env = smoothstep(0.07, 0.20, x) * (1.0 - smoothstep(0.72, 0.94, dist_t))
            radial_keel = (
                0.045 * d_outer_keel
                + 0.038 * d_front_keel
                + 0.028 * mid_front_ridge * (1.0 - 0.45 * finger_t)
                - 0.014 * (mid_flank_up + mid_flank_dn) * palm_w
                - 0.022 * d_shield_flat * palm_w
                + 0.030 * v_outer_keel
                + 0.020 * v_front_keel
            ) * keel_env

            # --- 2. Tight Articular Hinge Collar & Seated Socket at Movable Finger Exit ---
            # Hugs the movableFingerGroup exit (`x ~ 0.50`, dorsal-inner flank) with zero dorsal crater
            dx_h = (x - 0.505) / 0.085
            dth_h = math.atan2(math.sin(theta - 1.02 * math.pi), math.cos(theta - 1.02 * math.pi)) / 0.34
            r_h = math.sqrt(dx_h * dx_h + dth_h * dth_h)
            socket_recess = -0.024 * max(0.0, 1.0 - r_h * r_h) ** 1.5 if r_h < 1.0 else 0.0
            socket_rim = 0.014 * math.exp(-((r_h - 1.05) / 0.24) ** 2) * smoothstep(0.36, 0.44, x)

            # --- 3. Fixed Finger Biting Crest, Flank Grooves & Rounded Serrated Tubercles (DS S3) ---
            bite_crest = math.exp(-((theta - 1.00 * math.pi) / 0.24) ** 2)
            bite_groove = (
                math.exp(-((theta - 0.80 * math.pi) / 0.14) ** 2)
                + math.exp(-((theta - 1.20 * math.pi) / 0.14) ** 2)
            )
            tooth_h = 0.0
            for tx, th, tw in teeth:
                tooth_h += th * bump(x, tx, tw)
            blade_fade = 1.0 - smoothstep(0.75, 0.93, dist_t)
            py += (0.015 * finger_t * blade_fade + tooth_h) * bite_crest
            radial_groove = -0.012 * finger_t * blade_fade * bite_groove

            # --- 4. Form-Following Chitin Granulation & Carina Micro-Beading (DS S1 Detail Reference) ---
            # Strong across dorsal brow AND front/outer armored shield plates, fading cleanly on fingers
            front_dorsal_w = 0.55 + 0.45 * max(0.0, sy * 0.55 + sz * 0.45)
            gran_mask = (
                smoothstep(0.08, 0.19, x)
                * (1.0 - smoothstep(0.58, 0.90, x))
                * front_dorsal_w
                * (1.0 - smoothstep(0.0, 1.0, max(0.0, 1.0 - r_h)))
            )
            gran = fbm_granules(x, py + y_c, pz + z_c)
            # Crisp longitudinal tubercle beading along the dorsal & mid-front carinae (DS S1!)
            carina_beads = (
                (d_outer_keel + 0.95 * d_front_keel + 0.95 * mid_front_ridge)
                * (0.5 + 0.5 * math.sin(x * 92.0))
                * 0.0090
            )
            radial_gran = (0.0175 * gran + carina_beads) * gran_mask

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
    Sculpts the Right articulated movable upper/inner pincer finger in Three.js rig space:
      X in [-0.06, 0.79] (seated hinge condyle -> strong downward-hooked upper jaw tip)
      In hiss pose (`src/creatures/scorpion.ts` line 1770):
        movableFingerGroup.rotation.z = +0.62 rad (tilts +X UPWARD by ~35 deg)
      Matching DS S3 Shape Reference:
        - Muscular armored upper jaw continuous with the palm's dorsal brow
        - Pronounced dorsal outer spine ridge & lateral armor bevel
        - Smoothly sculpted serrated biting tubercles along the lower (-Y) opposing edge
        - Strong downward-hooked acuminate tip opposing the lower fixed finger
    """
    xs = (
        linspace(-0.06, 0.08, 7)[:-1]
        + linspace(0.08, 0.63, 30)[:-1]
        + linspace(0.63, 0.73, 7)
    )
    n_seg = 32

    # 6 organic biting tubercles along the LOWER (-Y) opposing edge (DS S3)
    teeth = [
        (0.145, 0.026, 0.028),
        (0.222, 0.025, 0.027),
        (0.298, 0.023, 0.025),
        (0.372, 0.020, 0.023),
        (0.445, 0.017, 0.021),
        (0.515, 0.013, 0.018),
    ]

    rings = []
    uvs = []
    x_min, x_max = xs[0], xs[-1]

    for x in xs:
        u_param = (x - x_min) / (x_max - x_min)
        t = max(0.0, min(1.0, (x - 0.01) / (0.73 - 0.01)))

        # Centerline: arches slightly upward through mid-blade, then hooks decisively
        # DOWNWARD (-Y) and forward (+Z) at the predatory tip (DS S3)
        y_c = 0.042 * math.sin(t * math.pi * 0.74) - 0.178 * (t ** 2.35)
        z_c = 0.016 + 0.056 * (t ** 1.65)

        # Seated articular condyle at base, muscular armored blade tapering smoothly to razor-sharp tip
        knuckle = bump(x, 0.010, 0.075)
        taper = (1.0 - t) ** 0.84
        ry = 0.0015 + 0.115 * taper + 0.026 * knuckle
        rz = 0.0014 + 0.105 * (taper ** 0.92) + 0.022 * knuckle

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
            d_ridge = math.exp(-((theta - 1.00 * math.pi) / 0.24) ** 2)
            lat_ridge = math.exp(-((theta - 0.65 * math.pi) / 0.20) ** 2)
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
            py -= (0.014 * blade_env * blade_fade + tooth_h) * bite_crest
            py += 0.026 * d_ridge * blade_env * blade_fade
            pz += 0.014 * lat_ridge * blade_env * blade_fade

            # Form-following chitin granulation on proximal dorsal/front half (DS S1)
            gran_mask = (
                smoothstep(0.02, 0.12, x)
                * (1.0 - smoothstep(0.38, 0.66, x))
                * (0.45 + 0.55 * max(0.0, sy * 0.55 + sz * 0.45))
            )
            gran = fbm_granules(x + 2.3, py + y_c, pz + z_c)
            dr = (0.0125 * gran) * gran_mask - 0.010 * blade_env * blade_fade * bite_groove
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
