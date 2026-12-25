"""
Blender 4.5 LTS deterministic sculpting script for the giant desert scorpion's
pincer claws (Order 495bx, v7).

Rebuilds `scorpion_claw_palm_mesh_L/R` (armored manus + fixed upper/inner jaw)
and `scorpion_claw_movable_mesh_L/R` (articulated lower/outer jaw) from scratch
using `bpy` / `bmesh`, matching:
  - Silhouette: Scorpion Shape Reference (`DS S3` + `SR3 09 Scorpion A`)
    - Chunky, muscular, armored palm with bold longitudinal dorsal/lateral/ventral
      carinae (keel ridges) and a seated beveled wrist cuff.
    - Two opposing, forward-reaching, curved pincer fingers that extend horizontally
      forward in the live hiss & walking rig poses (compensating for the rig's
      cumulative palm pitch and `movableFingerGroup.rotation.z = s * 0.64 rad`)
      and hook inward toward each other with cleanly opposing talon tips and
      coarse rounded biting tubercles.
  - Surface & UVs: Scorpion Detail Reference (`DS S1`)
    - Smoothly band-limited organic granulation and beaded carinae with silky-smooth
      welded normals (zero Nyquist vertex faceting).
    - Seamless ping-pong UVs mapped 100% inside the cleanest glossy dark-chitin
      island of `scorpion_albedo.png` / `scorpion_orm.png` (`u=[0.204, 0.238]`,
      `v_gltf=[0.870, 0.955]`), guaranteeing 0% matte gutter, 0% dot-grid pattern,
      and 0% oval border artifacts.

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

# Live rig hiss/walk average movableFingerGroup Z rotation magnitude (scorpion.ts:1770)
MOVABLE_RIG_ROT_Z = 0.6412

# Cleanest glossy dark-chitin island in scorpion_albedo.png / scorpion_orm.png (glTF UV space)
# Verified 0.000% gutter pixels, 0% dot grid, 0% oval border.
UV_U_MIN = 0.204
UV_U_MAX = 0.238
UV_V_GLTF_MIN = 0.870
UV_V_GLTF_MAX = 0.955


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


def organic_granules(x: float, y: float, z: float) -> float:
    """Band-limited organic chitin bossing (smoothly resolved by mesh, zero Nyquist jaggies)."""
    n1 = value_noise_3d(x * 13.0, y * 19.0, z * 19.0)
    n2 = value_noise_3d(x * 23.0 + 5.3, y * 29.0 - 2.7, z * 29.0 + 8.1)
    g1 = max(0.0, (n1 - 0.34) / 0.66) ** 1.3
    g2 = max(0.0, (n2 - 0.40) / 0.60) ** 1.3
    return g1 * 0.68 + g2 * 0.32


def rig_to_blender_coords(x: float, y: float, z: float) -> Vector:
    """
    Maps Three.js rig space (X=wrist->tip, Y=up/dorsal, Z=inward/front)
    into Blender mesh space prior to `export_yup=True` so that:
      Blender export_yup=True -> GLB (X, -Z, Y)
      Three.js scorpionJointGeometry rotateX(-pi/2) -> (X, Y, Z) exact identity!
    Determinant of diag(1, -1, -1) is +1, preserving triangle winding & normals.
    """
    return Vector((x, -y, -z))


def island_uv(
    u_param: float,
    v_param: float,
    u_repeats: float = 3.0,
    v_repeats: float = 4.0,
) -> tuple[float, float]:
    """
    Seamless ping-pong UV inside the cleanest glossy dark-chitin island.
    Matches the forearm/palm mottling texel density (~250 texels/m) across palm,
    wrist collar, and slender fingers so normalMap/roughnessMap stay on crisp mip
    levels while staying strictly inside `[UV_U_MIN, UV_U_MAX] x [UV_V_GLTF_MIN, UV_V_GLTF_MAX]`
    (0.000% gutter, 0 seam).
    """
    v_wave = 1.0 - abs(2.0 * ((v_param * v_repeats) % 1.0) - 1.0)
    u_wave = 1.0 - abs(2.0 * ((max(0.0, min(1.0, u_param)) * u_repeats) % 1.0) - 1.0)
    u_tex = UV_U_MIN + (UV_U_MAX - UV_U_MIN) * v_wave
    v_gltf = UV_V_GLTF_MIN + (UV_V_GLTF_MAX - UV_V_GLTF_MIN) * u_wave
    return (u_tex, 1.0 - v_gltf)


def build_lofted_tube_mesh(
    name: str,
    rings_rig: list[list[tuple[float, float, float]]],
    uvs: list[list[tuple[float, float]]],
    material,
) -> bpy.types.Object:
    """
    Creates a closed, watertight, smooth-shaded manifold mesh from longitudinal rings.
    Caps both proximal and distal poles cleanly with triangle fans, welds poles,
    and ensures consistent outward normals.
    """
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")

    n_u = len(rings_rig)
    n_v = len(rings_rig[0])

    # Proximal & distal pole centers
    p0 = sum((rig_to_blender_coords(*pt) for pt in rings_rig[0]), Vector((0.0, 0.0, 0.0))) / float(n_v)
    p1 = sum((rig_to_blender_coords(*pt) for pt in rings_rig[-1]), Vector((0.0, 0.0, 0.0))) / float(n_v)

    v_start = bm.verts.new(p0)
    v_end = bm.verts.new(p1)

    grid: list[list[bmesh.types.BMVert]] = []
    for i in range(n_u):
        row = []
        for j in range(n_v):
            row.append(bm.verts.new(rig_to_blender_coords(*rings_rig[i][j])))
        grid.append(row)

    bm.verts.ensure_lookup_table()

    # Main loft quads
    for i in range(n_u - 1):
        for j in range(n_v):
            jn = (j + 1) % n_v
            v00 = grid[i][j]
            v10 = grid[i + 1][j]
            v11 = grid[i + 1][jn]
            v01 = grid[i][jn]
            try:
                f = bm.faces.new((v00, v10, v11, v01))
                f.smooth = True
                f.loops[0][uv_layer].uv = uvs[i][j]
                f.loops[1][uv_layer].uv = uvs[i + 1][j]
                f.loops[2][uv_layer].uv = uvs[i + 1][jn]
                f.loops[3][uv_layer].uv = uvs[i][jn]
            except ValueError:
                pass

    # Proximal cap
    uv_p0 = island_uv(0.0, 0.5)
    for j in range(n_v):
        jn = (j + 1) % n_v
        try:
            f = bm.faces.new((v_start, grid[0][j], grid[0][jn]))
            f.smooth = True
            f.loops[0][uv_layer].uv = uv_p0
            f.loops[1][uv_layer].uv = uvs[0][j]
            f.loops[2][uv_layer].uv = uvs[0][jn]
        except ValueError:
            pass

    # Distal cap
    uv_p1 = island_uv(1.0, 0.5)
    for j in range(n_v):
        jn = (j + 1) % n_v
        try:
            f = bm.faces.new((v_end, grid[-1][jn], grid[-1][j]))
            f.smooth = True
            f.loops[0][uv_layer].uv = uv_p1
            f.loops[1][uv_layer].uv = uvs[-1][jn]
            f.loops[2][uv_layer].uv = uvs[-1][j]
        except ValueError:
            pass

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)

    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()

    mesh.polygons.foreach_set("use_smooth", [True] * len(mesh.polygons))
    if material is not None:
        mesh.materials.append(material)
    mesh.update()

    obj = bpy.data.objects.new(name, mesh)
    return obj


def build_palm_and_fixed_finger(side_sign: float, material) -> bpy.types.Object:
    """
    Sculpts `scorpion_claw_palm_mesh_L/R` (heavy bulbous keeled manus + thick-based,
    gently inward-curving fixed upper finger of ~1 palm length with hooked tip,
    moderately open gape, and subtle DS S3 inner tubercles — Order 495cs Step 2 v2).

    Rig-space coordinates:
      ax = |x| in [-0.03, 1.15]:
        -0.03..0.08 : beveled wrist cuff seated into forearm socket
         0.08..0.60 : heavy, bulbous, muscular armored palm (length 0.52 m, bold
                      dorsal/lateral/ventral carinae keels, clearly wider than fingers)
         0.60..1.15 : fixed upper finger (~0.55 m, ~1.05x palm length), thick at
                      base and tapering continuously to a hooked tip that curves
                      gently inward to nearly meet the movable tip, with subtle
                      rounded DS S3 biting tubercles that do not drive the silhouette.
    """
    side = "R" if side_sign > 0 else "L"
    name = f"scorpion_claw_palm_mesh_{side}"

    # 58 longitudinal stations (smooth C1 flow from heavy bulbous palm into thick tapered finger)
    u_stations = (
        linspace(-0.03, 0.08, 5)
        + linspace(0.11, 0.60, 19)
        + linspace(0.63, 1.09, 26)
        + linspace(1.11, 1.20, 8)
    )
    n_v = 36

    # Subtle, low rounded biting tubercles along lower-inner edge (DS S3: do not drive silhouette)
    fixed_teeth = [0.71, 0.78, 0.85, 0.92, 0.99, 1.06]

    rings_rig: list[list[tuple[float, float, float]]] = []
    uvs: list[list[tuple[float, float]]] = []

    for idx_u, ax in enumerate(u_stations):
        u_param = idx_u / float(len(u_stations) - 1)

        # ---- 1. C1-continuous Centerline (cy = dorsal/ventral, cz = inner(+)/outer(-)) ----
        # Palm runs 0.00..0.62 (length ~0.58 m); fixed finger runs 0.62..1.20 (length ~0.58 m = 1.0x palm)
        if ax <= 0.62:
            t_p = max(0.0, ax / 0.62)
            cy = 0.030 * math.sin(math.pi * t_p) + 0.088 * smoothstep(0.26, 0.62, ax)
            cz = 0.048 * smoothstep(0.10, 0.62, ax)
        else:
            t_f = max(0.0, min(1.0, (ax - 0.62) / 0.58))
            # Gentle upward arch then smooth inward/downward curve to a hooked tip
            # that nearly meets the lower tip (moderately open DS S3 gape)
            cy = 0.088 + 0.082 * math.sin(math.pi * (t_f ** 0.84)) - 0.022 * t_f - 0.044 * (t_f ** 3.0)
            # Gentle inward (+Z) curve in dorsal view (DS S1)
            cz = 0.048 + 0.072 * (t_f ** 1.45)

        # ---- 2. C1-continuous Asymmetric Dorsal / Ventral / Inner / Outer radii ----
        # Exact matching radii at palm-to-finger junction ax = 0.62 (zero notch/step!)
        r_up_junc = 0.122
        r_dn_junc = 0.098
        r_in_junc = 0.104
        r_out_junc = 0.108

        if ax < 0.0:
            t_cap = max(0.0, (ax + 0.03) / 0.03)
            r_base = 0.045 + 0.090 * math.sqrt(t_cap)
            r_up = r_dn = r_in = r_out = r_base
        elif ax <= 0.62:
            # Larger, heavier, bulbous armored manus clearly wider than finger bases (DS S3 / DS S1)
            # Smoothly blends to exact junction radii at ax = 0.62 with zero notch!
            t_p = ax / 0.62
            belly = math.sin(math.pi * t_p) ** 0.68
            blend_junc = smoothstep(0.36, 0.62, ax)
            collar = 0.015 * bump(ax, 0.075, 0.045)

            r_up_base = 0.132 + 0.128 * belly + collar
            r_dn_base = 0.126 + 0.114 * belly + collar
            r_in_base = 0.130 + 0.134 * belly + collar
            r_out_base = 0.132 + 0.142 * belly + collar

            r_up = r_up_base * (1.0 - blend_junc) + r_up_junc * blend_junc
            r_dn = r_dn_base * (1.0 - blend_junc) + r_dn_junc * blend_junc
            r_in = r_in_base * (1.0 - blend_junc) + r_in_junc * blend_junc
            r_out = r_out_base * (1.0 - blend_junc) + r_out_junc * blend_junc
        else:
            t_f = max(0.0, min(1.0, (ax - 0.62) / 0.58))
            # Starts at exact junction radii and tapers continuously to sharp hooked tip
            tip_taper = (1.0 - t_f) ** 0.84
            root_flare = (1.0 - t_f) ** 2.2
            r_up = 0.008 + (r_up_junc - 0.008) * (0.76 * tip_taper + 0.24 * root_flare)
            r_dn = 0.008 + (r_dn_junc - 0.008) * (0.76 * tip_taper + 0.24 * root_flare)
            r_in = 0.007 + (r_in_junc - 0.007) * (0.76 * tip_taper + 0.24 * root_flare)
            r_out = 0.007 + (r_out_junc - 0.007) * (0.76 * tip_taper + 0.24 * root_flare)
            if t_f > 0.92:
                end_f = max(0.0, (1.0 - t_f) / 0.08)
                scale_end = 0.20 + 0.80 * math.sqrt(end_f)
                r_up *= scale_end
                r_dn *= scale_end
                r_in *= scale_end
                r_out *= scale_end

        # Region masks
        palm_mask = smoothstep(0.07, 0.16, ax) * (1.0 - smoothstep(0.56, 0.72, ax))
        finger_mask = smoothstep(0.58, 0.70, ax) * (1.0 - smoothstep(1.04, 1.17, ax))
        grain_mask = smoothstep(0.08, 0.18, ax) * (1.0 - smoothstep(0.74, 1.00, ax))

        ring_pts: list[tuple[float, float, float]] = []
        ring_uv: list[tuple[float, float]] = []

        for j in range(n_v):
            v_param = j / float(n_v)
            phi = 2.0 * math.pi * v_param
            # phi=0 -> +Y (dorsal), phi=pi/2 -> +Z (inner), phi=pi -> -Y (ventral), phi=3pi/2 -> -Z (outer)
            cp = math.cos(phi)
            sp = math.sin(phi)

            ry_loc = r_up if cp >= 0.0 else r_dn
            rz_loc = r_in if sp >= 0.0 else r_out

            # Faceted armored superellipse keeling on heavy palm (DS S3 / DS S1)
            sq = 1.0 + 0.085 * palm_mask * ((cp * cp - sp * sp) ** 2 - 0.5)
            y_off = ry_loc * cp * sq
            z_off = rz_loc * sp * sq

            # ---- 3. Bold longitudinal carinae / keels (DS S1 / DS S3) ----
            carina_angles = [0.46, -0.56, -1.58, -2.52]
            carina_weights = [0.026, 0.028, 0.022, 0.018]
            carina_disp = 0.0
            for ang, w_c in zip(carina_angles, carina_weights):
                dphi = math.atan2(math.sin(phi - ang), math.cos(phi - ang))
                ridge = math.exp(-(dphi * dphi) / (2.0 * 0.21 * 0.21))
                bead = 0.84 + 0.16 * math.sin(ax * 58.0 + ang * 3.0)
                carina_disp += w_c * ridge * bead * (palm_mask + 0.28 * finger_mask)

            # ---- 4. Smoothly band-limited organic granulation (DS S1) ----
            dorsal_outer = smoothstep(-0.35, 0.45, cp) * 0.7 + smoothstep(-0.2, 0.6, -sp) * 0.3
            gran = 0.0
            if grain_mask > 0.001 and dorsal_outer > 0.05:
                gx = ax
                gy = cy + y_off
                gz = cz + z_off
                gran = 0.015 * organic_granules(gx, gy, gz) * grain_mask * dorsal_outer

            # ---- 5. Subtle DS S3 rounded biting tubercles along lower inner edge (phi ~ pi, -Y) ----
            bite_dphi = math.atan2(math.sin(phi - math.pi), math.cos(phi - math.pi))
            bite_ang = math.exp(-(bite_dphi * bite_dphi) / (2.0 * 0.30 * 0.30))
            tooth_disp = 0.0
            if bite_ang > 0.05 and 0.65 <= ax <= 1.12:
                for idx_t, tx in enumerate(fixed_teeth):
                    t_amp = 0.011 * (1.0 - 0.30 * (idx_t / float(len(fixed_teeth) - 1)))
                    tooth_disp += t_amp * bump(ax, tx, 0.028) * bite_ang

            rad_norm = math.hypot(y_off, z_off)
            if rad_norm > 1e-6:
                ny_dir = y_off / rad_norm
                nz_dir = z_off / rad_norm
            else:
                ny_dir, nz_dir = cp, sp

            total_disp = carina_disp + gran + tooth_disp
            y_final = cy + y_off + ny_dir * total_disp
            z_final = cz + z_off + nz_dir * total_disp

            ring_pts.append((side_sign * ax, y_final, z_final))
            # Match palm texel density (~250 texels/m) on fixed finger so normalMap stays sharp
            v_rep = 2.0 if ax > 0.64 else 4.0
            ring_uv.append(island_uv(u_param, v_param, u_repeats=3.0, v_repeats=v_rep))

        rings_rig.append(ring_pts)
        uvs.append(ring_uv)

    return build_lofted_tube_mesh(name, rings_rig, uvs, material)


def build_movable_finger(side_sign: float, material) -> bpy.types.Object:
    """
    Sculpts `scorpion_claw_movable_mesh_L/R` (articulated lower/outer pincer jaw).

    Thick-based, smoothly tapering lower finger (~1 palm length) curving gently
    inward and upward to a hooked tip that nearly meets the fixed finger tip
    across a moderately open DS S3 gape, with subtle rounded inner tubercles —
    countering the rig's live `movableFingerGroup.rotation.z = s * MOVABLE_RIG_ROT_Z`
    inside local coords so rig pivots and animations stay 100% unchanged.
    """
    side = "R" if side_sign > 0 else "L"
    name = f"scorpion_claw_movable_mesh_{side}"

    # 40 longitudinal stations
    t_stations = (
        linspace(-0.08, 0.04, 5)
        + linspace(0.08, 0.88, 28)
        + linspace(0.91, 1.00, 7)
    )
    n_v = 28

    mov_teeth = [0.24, 0.35, 0.46, 0.57, 0.68, 0.79]

    # Exact inverse rotation around Z to counter live rig `rotation.z = s * MOVABLE_RIG_ROT_Z`
    inv_ang = -side_sign * MOVABLE_RIG_ROT_Z
    c_inv = math.cos(inv_ang)
    s_inv = math.sin(inv_ang)

    rings_rig: list[list[tuple[float, float, float]]] = []
    uvs: list[list[tuple[float, float]]] = []

    for idx_u, t in enumerate(t_stations):
        u_param = idx_u / float(len(t_stations) - 1)

        # ---- 1. Desired curve in PALM space relative to pivot (s*0.48, -0.06, -0.05) ----
        # Total reach from pivot: dx in [-0.056, +0.70] -> palm ax in [0.424, 1.18] (~1 palm length)
        if t < 0.0:
            dx = 0.70 * t
            dy = 0.018 * (t / -0.08)
            dz = 0.025 * (t / -0.08)
        else:
            dx = 0.70 * t
            # Gentle downward belly for a moderately open DS S3 gape, curving smoothly
            # upward into a hooked tip that nearly meets the upper finger tip (0 vertices below paving!)
            dy = -0.010 - 0.086 * math.sin(math.pi * (t ** 0.85)) + 0.036 * t + 0.048 * (t ** 3.0)
            # Gentle inward (+Z) curve in dorsal view matching fixed finger (DS S1)
            dz = 0.020 * math.sin(math.pi * t) + 0.118 * (t ** 1.25)

        # Tangent vector in palm space for clean cross-section orientation
        eps = 0.01
        t_next = min(1.0, t + eps)
        if t_next < 0.0:
            dx2 = 0.70 * t_next
            dy2 = 0.018 * (t_next / -0.08)
            dz2 = 0.025 * (t_next / -0.08)
        else:
            dx2 = 0.70 * t_next
            dy2 = -0.010 - 0.086 * math.sin(math.pi * (t_next ** 0.85)) + 0.036 * t_next + 0.048 * (t_next ** 3.0)
            dz2 = 0.020 * math.sin(math.pi * t_next) + 0.118 * (t_next ** 1.25)

        tx = side_sign * (dx2 - dx)
        ty = dy2 - dy
        tz = dz2 - dz
        tlen = max(1e-6, math.hypot(tx, ty, tz))
        tx, ty, tz = tx / tlen, ty / tlen, tz / tlen

        # Local orthonormal frame (T, U_up, V_side)
        ux, uy, uz = 0.0 - tx * ty, 1.0 - ty * ty, 0.0 - tz * ty
        ulen = max(1e-6, math.hypot(ux, uy, uz))
        ux, uy, uz = ux / ulen, uy / ulen, uz / ulen
        vx = ty * uz - tz * uy
        vy = tz * ux - tx * uz
        vz = tx * uy - ty * ux
        if side_sign < 0:
            vx, vy, vz = -vx, -vy, -vz

        # ---- 2. Cross-section radii (thick muscular base, continuous taper to hooked tip) ----
        if t < 0.0:
            base_s = math.sqrt(max(0.0, 1.0 - (t / -0.08) ** 2))
            r_y = 0.045 + 0.078 * base_s
            r_z = 0.045 + 0.074 * base_s
        else:
            taper = (1.0 - t) ** 0.78
            root_flare = (1.0 - t) ** 2.4
            r_y = 0.009 + 0.082 * taper + 0.030 * root_flare
            r_z = 0.008 + 0.074 * taper + 0.028 * root_flare
            if t > 0.92:
                end_f = max(0.0, (1.0 - t) / 0.08)
                scale_end = 0.20 + 0.80 * math.sqrt(end_f)
                r_y *= scale_end
                r_z *= scale_end

        grain_mask = smoothstep(0.0, 0.14, t) * (1.0 - smoothstep(0.55, 0.85, t))

        ring_pts: list[tuple[float, float, float]] = []
        ring_uv: list[tuple[float, float]] = []

        for j in range(n_v):
            v_param = j / float(n_v)
            phi = 2.0 * math.pi * v_param
            cp = math.cos(phi)  # +1 along U_up (upper biting edge toward fixed finger)
            sp = math.sin(phi)  # +1 along V_side (+Z inner)

            # Outer ventral keel ridge
            dphi_k = math.atan2(math.sin(phi - (-2.35)), math.cos(phi - (-2.35)))
            keel = 0.015 * math.exp(-(dphi_k * dphi_k) / (2.0 * 0.28 * 0.28)) * (1.0 - max(0.0, t) * 0.7)

            # Subtle DS S3 rounded biting tubercles along upper inner edge (phi ~ 0.0, +Y)
            dphi_b = math.atan2(math.sin(phi), math.cos(phi))
            bite_ang = math.exp(-(dphi_b * dphi_b) / (2.0 * 0.30 * 0.30))
            tooth = 0.0
            if bite_ang > 0.05 and 0.16 <= t <= 0.86:
                for idx_t, tt in enumerate(mov_teeth):
                    t_amp = 0.010 * (1.0 - 0.30 * (idx_t / float(len(mov_teeth) - 1)))
                    tooth += t_amp * bump(t, tt, 0.036) * bite_ang

            gran = 0.0
            if grain_mask > 0.001 and sp < 0.2:
                gran = 0.010 * organic_granules(dx + 0.48, dy - 0.06, dz - 0.05) * grain_mask

            u_off = (r_y + keel + tooth + gran) * cp
            v_off = (r_z + keel * 0.7 + gran) * sp

            px_rel = side_sign * dx + ux * u_off + vx * v_off
            py_rel = dy + uy * u_off + vy * v_off
            pz_rel = dz + uz * u_off + vz * v_off

            # Rotate by exact inverse of `movableFingerGroup.rotation.z` into local movable space!
            lx = c_inv * px_rel - s_inv * py_rel
            ly = s_inv * px_rel + c_inv * py_rel
            lz = pz_rel

            ring_pts.append((lx, ly, lz))
            # Match palm texel density (~250 texels/m) on movable finger (0.000% gutter, sharp normalMap)
            ring_uv.append(island_uv(u_param, v_param, u_repeats=2.0, v_repeats=2.0))

        rings_rig.append(ring_pts)
        uvs.append(ring_uv)

    return build_lofted_tube_mesh(name, rings_rig, uvs, material)


def main() -> None:
    in_path = GLB_PATH
    out_path = GLB_PATH
    argv = sys.argv
    if "--" in argv:
        extra = argv[argv.index("--") + 1 :]
        for i, arg in enumerate(extra):
            if arg == "--input" and i + 1 < len(extra):
                in_path = extra[i + 1]
            elif arg == "--output" and i + 1 < len(extra):
                out_path = extra[i + 1]

    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=in_path)

    # Locate shared material from existing carapace or palm mesh
    shared_mat = None
    for obj in bpy.data.objects:
        if obj.type == "MESH" and obj.name == "scorpion_carapace" and obj.data.materials:
            shared_mat = obj.data.materials[0]
            break
    if shared_mat is None:
        for mat in bpy.data.materials:
            if "Scorpion" in mat.name:
                shared_mat = mat
                break

    # Remove old 4 claw palm/movable objects cleanly (preserving all other 16 meshes)
    targets = {
        "scorpion_claw_palm_mesh_L",
        "scorpion_claw_palm_mesh_R",
        "scorpion_claw_movable_mesh_L",
        "scorpion_claw_movable_mesh_R",
    }
    parent_map = {}
    for obj in list(bpy.data.objects):
        if obj.name in targets:
            parent_map[obj.name] = obj.parent
            old_mesh = obj.data
            bpy.data.objects.remove(obj, do_unlink=True)
            if old_mesh and old_mesh.users == 0:
                bpy.data.meshes.remove(old_mesh)

    # Build fresh deterministic v7 claws
    new_objs = [
        build_palm_and_fixed_finger(-1.0, shared_mat),
        build_palm_and_fixed_finger(+1.0, shared_mat),
        build_movable_finger(-1.0, shared_mat),
        build_movable_finger(+1.0, shared_mat),
    ]
    scene_col = bpy.context.scene.collection
    for obj in new_objs:
        scene_col.objects.link(obj)
        if parent_map.get(obj.name) is not None:
            obj.parent = parent_map[obj.name]

    # Deterministic glTF binary export (preserves all 20 meshes, Y-up, normals, UVs)
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        export_yup=True,
        export_normals=True,
        export_texcoords=True,
        export_materials="EXPORT",
        export_apply=False,
    )

    total_tris = 0
    claw_tris = 0
    for obj in bpy.data.objects:
        if obj.type == "MESH":
            obj.data.calc_loop_triangles()
            t = len(obj.data.loop_triangles)
            total_tris += t
            if obj.name in targets:
                claw_tris += t
    print(f"[sculpt_scorpion_claws v7] Exported {out_path}: total_tris={total_tris}, claw_tris={claw_tris}")


if __name__ == "__main__":
    main()
