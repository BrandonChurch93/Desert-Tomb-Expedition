"""Build & bake 360° Desert Valley Horizon & Distant Stratified Mesas (`desert_horizon.glb`).

Exports:
  - public/assets/exterior/desert_horizon.glb (<= 14,000 tris, 1 draw call, emissive: false)
  - public/assets/exterior/maps/desert_horizon_{albedo,normal,orm}.png (2048x2048 Cycles baked)
  - public/assets/exterior/manifest.json
  - out/work/exterior/desert_horizon.blend

Coordinate convention:
  - World-space centered at Three.js [0, 0, 0] (the mesh itself is positioned around
    exterior center C_three = (14.0, 0.0, 46.0) with inner radius 68 m and outer radius 154 m,
    cleanly outside Area 1 Camp & Area 2 Tomb Front bounds without clipping any props or cliffs,
    and lifted cleanly above y = +8.0 m over the underground tomb corridor Areas 3..8).
  - Blender -> glTF Y-up export maps Blender (x, y, z) -> Three.js (x, z, -y), so
    Three.js (x, y, z) == Blender (x, -z, y).
"""

import json
import math
import os
import random
from pathlib import Path

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

REPO_ROOT = Path(__file__).resolve().parents[3]
OUT_DIR = REPO_ROOT / "public" / "assets" / "exterior"
MAPS_DIR = OUT_DIR / "maps"
WORK_DIR = REPO_ROOT / "out" / "work" / "exterior"

OUT_DIR.mkdir(parents=True, exist_ok=True)
MAPS_DIR.mkdir(parents=True, exist_ok=True)
WORK_DIR.mkdir(parents=True, exist_ok=True)

# Exterior ring center in Three.js world coordinates (centered around Area 1 Camp + Area 2 Canyon)
CENTER_THREE_X = 14.0
CENTER_THREE_Z = 46.0
BAKE_RES = 2048


def three_to_blender(x: float, y: float, z: float) -> Vector:
    return Vector((x, -z, y))


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def smoothstep(edge0: float, edge1: float, x: float) -> float:
    if edge1 == edge0:
        return 0.0
    t = max(0.0, min(1.0, (x - edge0) / (edge1 - edge0)))
    return t * t * (3.0 - 2.0 * t)


def underground_tomb_lift(wx: float, wz: float) -> float:
    """Ensure zero terrain skirt dips into underground tomb rooms Areas 3..8 (x in [-6, 12], z in [-114, 0], y <= 5.5)."""
    if wz >= 2.0:
        return 0.0
    # Smooth envelope over x in [-18, +22] and z in [-126, +2]
    fx = smoothstep(-18.0, -9.0, wx) * (1.0 - smoothstep(14.0, 22.0, wx))
    fz = smoothstep(-126.0, -114.0, wz) * (1.0 - smoothstep(-3.0, 2.0, wz))
    return fx * fz


def mesa_profile(theta: float) -> tuple[float, float]:
    """Deterministic 360-degree Egyptian desert mesa silhouette (height, plateau_width).

    Composed so:
      - NW/W/N of Dig Camp (P01 looking toward -X, -Z, theta ~ 2.0..3.6 rad) has dramatic
        sweeping dunes & stepped flat-topped mesas flanking the red-rock canyon cliffs.
      - Behind Tomb Front (-Z, theta ~ 4.4..5.1 rad) has distant terraced sandstone plateaus
        peeking above the canyon sky gap without obstructing the facade.
      - E/S/SE around the camp has sweeping open desert valley dunes & lower distant buttes
        for an expansive golden-hour desert horizon in every direction.
    """
    # Base undulating distant ridge
    h = 11.5
    h += 5.5 * math.sin(theta * 3.0 + 0.4)
    h += 4.0 * math.cos(theta * 5.0 - 1.1)
    h += 2.6 * math.sin(theta * 9.0 + 2.2)

    # Named hero flat-topped Egyptian mesas around the 360-degree horizon
    mesas = [
        # (center_angle_rad, half_width_rad, peak_height_m)
        (2.35, 0.34, 27.0),   # Dramatic flat-topped mesa NW of Dig Camp (P01 hero right/center vista)
        (3.05, 0.28, 23.5),   # Stepped sandstone plateau W of Camp (P01 left vista)
        (3.85, 0.32, 29.0),   # Tall canyon-rim mesa SW behind cliffs
        (4.65, 0.36, 31.0),   # Distant high mesa ridge behind Tomb Front (-Z, P02 sky vista)
        (5.45, 0.30, 22.0),   # Eroded SE desert massif
        (0.55, 0.35, 19.5),   # Open sunlit E/NE valley mesa
        (1.45, 0.26, 21.0),   # Distant N butte ridge
    ]
    mesa_boost = 0.0
    for ang, hw, peak in mesas:
        d = abs(math.atan2(math.sin(theta - ang), math.cos(theta - ang)))
        if d < hw * 1.45:
            # Flat-topped mesa envelope: steep flanks, flat top!
            u = smoothstep(hw * 1.45, hw * 0.55, d)
            mesa_boost = max(mesa_boost, peak * u)

    total_h = max(6.5, h * 0.55 + mesa_boost)
    # Terraced bench factor
    bench = 0.5 + 0.5 * math.sin(theta * 7.0 - 0.8)
    return total_h, bench


def eval_terrain_height(theta: float, v: float, r: float, wx: float, wz: float) -> float:
    """Evaluate terrain height Y (Three.js up) at polar (theta, v in [0, 1], radius r)."""
    # v in [0, 1] maps across the radial cross-section:
    #   0.00 .. 0.06 : Inner drop skirt (y = -4.5m -> -1.45m) so zero sky gap under dunes
    #   0.06 .. 0.42 : Sweeping wind-rippled golden desert valley dunes (y = -1.45m .. +6.5m)
    #   0.42 .. 0.86 : Terraced flat-topped Egyptian sandstone mesas & eroded ridges
    #   0.86 .. 1.00 : Outer back-slope & atmospheric skirt dropping to y = -6.0m

    # Sweeping sand dune waves (asymmetric windward/leeward profile)
    dune_phase_1 = wx * 0.062 + wz * 0.044
    dune_phase_2 = wx * -0.038 + wz * 0.071
    dune_wave = (
        math.sin(dune_phase_1 + 0.45 * math.sin(dune_phase_1)) * 2.1
        + math.cos(dune_phase_2 + 0.35 * math.sin(dune_phase_2)) * 1.35
        + math.sin(theta * 14.0 + r * 0.09) * 0.65
    )

    mesa_h, bench = mesa_profile(theta)

    if v <= 0.06:
        t = v / 0.06
        y = -4.5 + 3.05 * smoothstep(0.0, 1.0, t)
    elif v <= 0.42:
        t = (v - 0.06) / 0.36
        # Gentle rise from -1.45 m apron into rolling golden dunes
        base_dune = -1.45 + 5.8 * (t ** 1.25)
        y = base_dune + dune_wave * smoothstep(0.0, 0.35, t)
    elif v <= 0.86:
        t = (v - 0.42) / 0.44
        # Stepped Egyptian sandstone mesa climb -> flat plateau -> subtle eroded rim
        if t < 0.28:
            # Talus & lower bench
            u = smoothstep(0.0, 0.28, t)
            climb = 0.38 * u
        elif t < 0.42:
            # First horizontal sedimentary terrace bench
            u = (t - 0.28) / 0.14
            climb = 0.38 + 0.07 * u + 0.02 * bench
        elif t < 0.68:
            # Upper steep sandstone cliff face
            u = smoothstep(0.42, 0.68, t)
            climb = 0.45 + 0.55 * u
        else:
            # Flat-topped mesa crown with subtle wind-carved undulation
            u = (t - 0.68) / 0.32
            climb = 1.0 - 0.06 * (u ** 2)

        y = 4.35 + (mesa_h - 4.35) * climb
        # Fine rocky strata modulation on cliff slopes
        y += math.sin(theta * 23.0 + t * 11.0) * 0.45 * (1.0 - smoothstep(0.66, 0.80, t))
        y += dune_wave * 0.35 * (1.0 - smoothstep(0.0, 0.30, t))
    else:
        t = (v - 0.86) / 0.14
        # Back-slope drops smoothly behind the mesa crown to -6.0 m
        y = mesa_h * (1.0 - smoothstep(0.0, 1.0, t)) - 6.0 * smoothstep(0.35, 1.0, t)

    # Guarantee zero intersection with underground tomb corridor Areas 3..8
    lift = underground_tomb_lift(wx, wz)
    if lift > 0.0:
        min_safe_y = 8.2
        y = max(y, y * (1.0 - lift) + max(y, min_safe_y) * lift)

    return y


def add_stepped_spire(
    bm: bmesh.types.BMesh,
    uv_layer,
    wx: float,
    wy: float,
    wz: float,
    radius_base: float,
    height: float,
    yaw: float,
    rng: random.Random,
    u_center: float,
):
    """Add an eroded flat-topped Egyptian sandstone spire/butte with stepped strata tiers."""
    segs = 12
    tiers = [
        # (z_frac, r_scale)
        (-0.60, 1.52),  # deeply rooted flared talus skirt (zero floating edges on steep slopes)
        (-0.22, 1.28),
        (0.00, 1.08),
        (0.26, 0.86),
        (0.34, 0.84),   # terrace bench 1
        (0.62, 0.64),
        (0.70, 0.62),   # terrace bench 2
        (0.96, 0.46),
        (1.00, 0.38),   # flat mesa cap
    ]

    rings = []
    for ti, (zf, rf) in enumerate(tiers):
        ring_verts = []
        for si in range(segs):
            a = (si / segs) * math.tau + yaw
            # Faceted sandstone blockiness
            r_mod = 1.0 + 0.14 * math.sin(a * 3.0 + ti * 0.7) + rng.uniform(-0.07, 0.07)
            rx = radius_base * rf * r_mod
            rz = radius_base * rf * r_mod * rng.uniform(0.86, 1.14)
            px = wx + math.cos(a) * rx
            pz = wz + math.sin(a) * rz
            py = wy + zf * height + rng.uniform(-0.12, 0.12) * (1.0 if ti > 0 and ti < len(tiers) - 1 else 0.0)
            v = bm.verts.new(three_to_blender(px, py, pz))
            ring_verts.append(v)
        rings.append(ring_verts)

    # Connect rings & assign clean non-overlapping UV band in V in [0.84, 0.99]
    for ti in range(len(tiers) - 1):
        r0 = rings[ti]
        r1 = rings[ti + 1]
        v0 = 0.84 + 0.13 * (ti / (len(tiers) - 1))
        v1 = 0.84 + 0.13 * ((ti + 1) / (len(tiers) - 1))
        for si in range(segs):
            sn = (si + 1) % segs
            f = bm.faces.new((r0[si], r0[sn], r1[sn], r1[si]))
            f.smooth = False
            u0 = (u_center + (si / segs) * 0.036) % 0.995
            u1 = (u_center + ((si + 1) / segs) * 0.036) % 0.995
            if u1 < u0:
                u1 = min(0.998, u0 + 0.004)
            uvs = [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]
            for loop, uv in zip(f.loops, uvs):
                loop[uv_layer].uv = uv

    # Flat mesa cap face
    cap = bm.faces.new(rings[-1])
    cap.smooth = False
    for si, loop in enumerate(cap.loops):
        a = (si / segs) * math.tau
        loop[uv_layer].uv = (
            min(0.995, max(0.005, u_center + 0.018 + math.cos(a) * 0.012)),
            0.975 + math.sin(a) * 0.012,
        )


def build_horizon_mesh(mat) -> bpy.types.Object:
    """Build the 360° desert valley dune & stratified mesa ring + eroded hero spires."""
    rng = random.Random(2026)
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")

    n_theta = 144
    n_radial = 18

    # Non-uniform radial distribution: denser in dunes & stepped mesa cliffs
    v_samples = [
        0.00, 0.04, 0.06,
        0.12, 0.19, 0.27, 0.35, 0.42,
        0.48, 0.54, 0.60, 0.66, 0.72, 0.78, 0.84,
        0.88, 0.94, 1.00,
    ]
    assert len(v_samples) == n_radial

    r_min = 68.0
    r_max = 154.0

    # Create polar grid vertices
    grid = []
    for i in range(n_theta):
        theta = (i / n_theta) * math.tau
        ct, st = math.cos(theta), math.sin(theta)
        row = []
        for j, v in enumerate(v_samples):
            # Subtle organic radius wobble on inner/outer edges
            r_wobble = 2.5 * math.sin(theta * 5.0 + v * 4.0) * (1.0 - abs(2.0 * v - 1.0))
            r = r_min + (r_max - r_min) * v + r_wobble
            wx = CENTER_THREE_X + ct * r
            wz = CENTER_THREE_Z + st * r
            wy = eval_terrain_height(theta, v, r, wx, wz)
            vert = bm.verts.new(three_to_blender(wx, wy, wz))
            row.append(vert)
        grid.append(row)

    # Connect faces with clean continuous polar UVs in V in [0.01, 0.82]
    for i in range(n_theta):
        inext = (i + 1) % n_theta
        u0 = 0.005 + 0.990 * (i / n_theta)
        u1 = 0.005 + 0.990 * ((i + 1) / n_theta)
        for j in range(n_radial - 1):
            v0 = 0.01 + 0.81 * (j / (n_radial - 1))
            v1 = 0.01 + 0.81 * ((j + 1) / (n_radial - 1))
            # Wind faces inward/upward so normals face +Y (up) and toward the camp center
            f = bm.faces.new((
                grid[i][j],
                grid[i][j + 1],
                grid[inext][j + 1],
                grid[inext][j],
            ))
            f.smooth = True
            uvs = [(u0, v0), (u0, v1), (u1, v1), (u1, v0)]
            for loop, uv in zip(f.loops, uvs):
                loop[uv_layer].uv = uv

    # Add 24 eroded sandstone canyon spires & stepped buttes around the valley saddles
    spire_angles = [
        # NW/W Dig Camp hero sightline spires
        1.95, 2.18, 2.58, 2.82, 3.25, 3.55,
        # SW/S behind Tomb Front canyon spires
        4.10, 4.38, 4.88, 5.15,
        # SE/E/NE sweeping valley outcrops
        5.68, 5.98, 0.22, 0.85, 1.18, 1.65,
        # Secondary distant twin spires
        2.44, 2.94, 3.70, 4.55, 5.32, 0.45, 1.38, 2.08,
    ]
    for idx, ang in enumerate(spire_angles):
        r_spire = rng.uniform(98.0, 128.0)
        wx = CENTER_THREE_X + math.cos(ang) * r_spire
        wz = CENTER_THREE_Z + math.sin(ang) * r_spire
        v_approx = (r_spire - r_min) / (r_max - r_min)
        wy = eval_terrain_height(ang, v_approx, r_spire, wx, wz) - 1.2
        rad_base = rng.uniform(5.5, 10.5)
        h_spire = rng.uniform(11.0, 21.0)
        u_band = 0.01 + (idx / len(spire_angles)) * 0.94
        add_stepped_spire(bm, uv_layer, wx, wy, wz, rad_base, h_spire, rng.uniform(0, math.tau), rng, u_band)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bmesh.ops.triangulate(bm, faces=bm.faces)

    mesh = bpy.data.meshes.new("desert_horizon_mesh")
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new("desert_horizon", mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.data.materials.append(mat)
    return obj


def make_desert_horizon_material() -> bpy.types.Material:
    """Procedural Cycles shader blending wind-rippled golden desert dunes & stratified Egyptian sandstone mesas.

    Strictly matte (Metallic=0.0, Roughness=0.84..0.95, Emission Strength=0.0).
    """
    mat = bpy.data.materials.new("mat_desert_horizon")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Metallic"].default_value = 0.0
    bsdf.inputs["Specular IOR Level"].default_value = 0.16
    bsdf.inputs["Emission Strength"].default_value = 0.0
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    geom = nt.nodes.new("ShaderNodeNewGeometry")
    sep_pos = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(geom.outputs["Position"], sep_pos.inputs["Vector"])

    sep_norm = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(geom.outputs["Normal"], sep_norm.inputs["Vector"])

    # Slope factor: 0 = flat sand / plateau top, 1 = steep sandstone cliff face
    cliff_ramp = nt.nodes.new("ShaderNodeValToRGB")
    cliff_ramp.color_ramp.elements[0].position = 0.58
    cliff_ramp.color_ramp.elements[0].color = (1.0, 1.0, 1.0, 1.0)
    cliff_ramp.color_ramp.elements[1].position = 0.88
    cliff_ramp.color_ramp.elements[1].color = (0.0, 0.0, 0.0, 1.0)
    nt.links.new(sep_norm.outputs["Z"], cliff_ramp.inputs["Fac"])

    # Elevation factor (Blender Z == Three.js Y): low = golden dunes, high = stratified sandstone mesas
    elev_range = nt.nodes.new("ShaderNodeMapRange")
    elev_range.inputs["From Min"].default_value = 1.5
    elev_range.inputs["From Max"].default_value = 18.0
    elev_range.inputs["To Min"].default_value = 0.0
    elev_range.inputs["To Max"].default_value = 1.0
    elev_range.clamp = True
    nt.links.new(sep_pos.outputs["Z"], elev_range.inputs["Value"])

    # Combine slope & elevation for rock mask
    rock_mask = nt.nodes.new("ShaderNodeMath")
    rock_mask.operation = "MAXIMUM"
    rock_mask.use_clamp = True
    nt.links.new(cliff_ramp.outputs["Color"], rock_mask.inputs[0])

    elev_weight = nt.nodes.new("ShaderNodeMath")
    elev_weight.operation = "MULTIPLY"
    elev_weight.inputs[1].default_value = 0.65
    nt.links.new(elev_range.outputs["Result"], elev_weight.inputs[0])
    nt.links.new(elev_weight.outputs["Value"], rock_mask.inputs[1])

    # 1) Wind-rippled golden desert sand
    ripple_wave = nt.nodes.new("ShaderNodeTexWave")
    ripple_wave.wave_type = "BANDS"
    ripple_wave.bands_direction = "DIAGONAL"
    ripple_wave.inputs["Scale"].default_value = 0.55
    ripple_wave.inputs["Distortion"].default_value = 3.2
    ripple_wave.inputs["Detail"].default_value = 4.0
    nt.links.new(geom.outputs["Position"], ripple_wave.inputs["Vector"])

    sand_noise = nt.nodes.new("ShaderNodeTexNoise")
    sand_noise.inputs["Scale"].default_value = 0.06
    sand_noise.inputs["Detail"].default_value = 6.0
    sand_noise.inputs["Roughness"].default_value = 0.58
    nt.links.new(geom.outputs["Position"], sand_noise.inputs["Vector"])

    sand_mix_fac = nt.nodes.new("ShaderNodeMath")
    sand_mix_fac.operation = "ADD"
    sand_mix_fac.use_clamp = True
    nt.links.new(sand_noise.outputs["Fac"], sand_mix_fac.inputs[0])
    ripple_atten = nt.nodes.new("ShaderNodeMath")
    ripple_atten.operation = "MULTIPLY"
    ripple_atten.inputs[1].default_value = 0.22
    nt.links.new(ripple_wave.outputs["Fac"], ripple_atten.inputs[0])
    nt.links.new(ripple_atten.outputs["Value"], sand_mix_fac.inputs[1])

    sand_ramp = nt.nodes.new("ShaderNodeValToRGB")
    sand_ramp.color_ramp.elements[0].position = 0.18
    sand_ramp.color_ramp.elements[0].color = (0.42, 0.22, 0.09, 1.0)  # deep warm desert shadow sand
    e_mid = sand_ramp.color_ramp.elements.new(0.55)
    e_mid.color = (0.64, 0.38, 0.16, 1.0)  # sunlit golden-ochre dune sand
    sand_ramp.color_ramp.elements[2].position = 0.90
    sand_ramp.color_ramp.elements[2].color = (0.78, 0.53, 0.27, 1.0)  # bright crest sand
    nt.links.new(sand_mix_fac.outputs["Value"], sand_ramp.inputs["Fac"])

    # 2) Stratified Egyptian red-ochre sandstone mesas (horizontal Z strata + erosion grain)
    strata_wave = nt.nodes.new("ShaderNodeTexWave")
    strata_wave.wave_type = "BANDS"
    strata_wave.bands_direction = "Z"
    strata_wave.wave_profile = "SAW"
    strata_wave.inputs["Scale"].default_value = 0.26
    strata_wave.inputs["Distortion"].default_value = 2.4
    strata_wave.inputs["Detail"].default_value = 6.0
    nt.links.new(geom.outputs["Position"], strata_wave.inputs["Vector"])

    rock_noise = nt.nodes.new("ShaderNodeTexNoise")
    rock_noise.inputs["Scale"].default_value = 0.14
    rock_noise.inputs["Detail"].default_value = 8.0
    rock_noise.inputs["Roughness"].default_value = 0.65
    nt.links.new(geom.outputs["Position"], rock_noise.inputs["Vector"])

    strata_mix = nt.nodes.new("ShaderNodeMix")
    strata_mix.data_type = "FLOAT"
    strata_mix.inputs["Factor"].default_value = 0.35
    nt.links.new(strata_wave.outputs["Fac"], strata_mix.inputs["A"])
    nt.links.new(rock_noise.outputs["Fac"], strata_mix.inputs["B"])

    rock_ramp = nt.nodes.new("ShaderNodeValToRGB")
    rock_ramp.color_ramp.elements[0].position = 0.15
    rock_ramp.color_ramp.elements[0].color = (0.24, 0.10, 0.045, 1.0)  # deep desert iron-oxide band
    r_mid = rock_ramp.color_ramp.elements.new(0.52)
    r_mid.color = (0.48, 0.22, 0.095, 1.0)  # warm red-ochre sandstone
    rock_ramp.color_ramp.elements[2].position = 0.88
    rock_ramp.color_ramp.elements[2].color = (0.68, 0.42, 0.21, 1.0)  # sunlit ochre caprock
    nt.links.new(strata_mix.outputs["Result"], rock_ramp.inputs["Fac"])

    # Blend sand & sandstone rock by slope + elevation
    albedo_mix = nt.nodes.new("ShaderNodeMix")
    albedo_mix.data_type = "RGBA"
    nt.links.new(rock_mask.outputs["Value"], albedo_mix.inputs["Factor"])
    nt.links.new(sand_ramp.outputs["Color"], albedo_mix.inputs["A"])
    nt.links.new(rock_ramp.outputs["Color"], albedo_mix.inputs["B"])

    # Subtle warm sunlit desert dust patina at high elevation / distant outer horizon
    dust_mix = nt.nodes.new("ShaderNodeMix")
    dust_mix.data_type = "RGBA"
    dust_fac = nt.nodes.new("ShaderNodeMath")
    dust_fac.operation = "MULTIPLY"
    dust_fac.inputs[1].default_value = 0.24
    nt.links.new(elev_range.outputs["Result"], dust_fac.inputs[0])
    nt.links.new(dust_fac.outputs["Value"], dust_mix.inputs["Factor"])
    nt.links.new(albedo_mix.outputs["Result"], dust_mix.inputs["A"])
    dust_mix.inputs["B"].default_value = (0.72, 0.47, 0.25, 1.0)
    nt.links.new(dust_mix.outputs["Result"], bsdf.inputs["Base Color"])

    # Roughness: 0.86 (dunes) .. 0.95 (matte sandstone)
    rgh_range = nt.nodes.new("ShaderNodeMapRange")
    rgh_range.inputs["From Min"].default_value = 0.0
    rgh_range.inputs["From Max"].default_value = 1.0
    rgh_range.inputs["To Min"].default_value = 0.85
    rgh_range.inputs["To Max"].default_value = 0.95
    nt.links.new(rock_mask.outputs["Value"], rgh_range.inputs["Value"])
    nt.links.new(rgh_range.outputs["Result"], bsdf.inputs["Roughness"])

    # Bump: blend dune wind-ripples & sandstone horizontal strata
    bump_mix = nt.nodes.new("ShaderNodeMix")
    bump_mix.data_type = "FLOAT"
    nt.links.new(rock_mask.outputs["Value"], bump_mix.inputs["Factor"])
    nt.links.new(ripple_wave.outputs["Fac"], bump_mix.inputs["A"])
    nt.links.new(strata_mix.outputs["Result"], bump_mix.inputs["B"])

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.45
    bump.inputs["Distance"].default_value = 0.18
    nt.links.new(bump_mix.outputs["Result"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    return mat


def bake_and_export(obj: bpy.types.Object) -> dict:
    """Bake 2048x2048 albedo, normal, and ORM maps in Cycles and export clean GLB."""
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 16
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.use_denoising = False

    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj

    mat = obj.data.materials[0]
    nt = mat.node_tree

    def make_img(name: str, is_data: bool = False):
        img = bpy.data.images.new(name, width=BAKE_RES, height=BAKE_RES, alpha=False)
        img.colorspace_settings.name = "Non-Color" if is_data else "sRGB"
        return img

    def set_bake_target(img):
        node = nt.nodes.get("__BAKE_TARGET__")
        if node is None:
            node = nt.nodes.new("ShaderNodeTexImage")
            node.name = "__BAKE_TARGET__"
        node.image = img
        for n in nt.nodes:
            n.select = False
        node.select = True
        nt.nodes.active = node

    img_albedo = make_img("desert_horizon_albedo", is_data=False)
    img_normal = make_img("desert_horizon_normal", is_data=True)
    img_ao = make_img("desert_horizon_ao_tmp", is_data=True)
    img_rgh = make_img("desert_horizon_rgh_tmp", is_data=True)

    # 1. Albedo (DIFFUSE color only)
    set_bake_target(img_albedo)
    scene.render.bake.use_pass_direct = False
    scene.render.bake.use_pass_indirect = False
    scene.render.bake.use_pass_color = True
    scene.render.bake.margin = 16
    bpy.ops.object.bake(type="DIFFUSE")
    albedo_path = MAPS_DIR / "desert_horizon_albedo.png"
    img_albedo.filepath_raw = str(albedo_path)
    img_albedo.file_format = "PNG"
    img_albedo.save()

    # 2. Normal (tangent space)
    set_bake_target(img_normal)
    scene.render.bake.normal_space = "TANGENT"
    bpy.ops.object.bake(type="NORMAL")
    normal_path = MAPS_DIR / "desert_horizon_normal.png"
    img_normal.filepath_raw = str(normal_path)
    img_normal.file_format = "PNG"
    img_normal.save()

    # 3. AO
    set_bake_target(img_ao)
    bpy.ops.object.bake(type="AO")

    # 4. Roughness
    set_bake_target(img_rgh)
    bpy.ops.object.bake(type="ROUGHNESS")

    # Pack ORM (R=AO, G=Roughness, B=Metallic=0.0)
    n_px = BAKE_RES * BAKE_RES
    ao_px = list(img_ao.pixels)
    rgh_px = list(img_rgh.pixels)
    orm_px = [0.0] * (n_px * 4)
    for idx in range(n_px):
        o = idx * 4
        orm_px[o] = ao_px[o]
        orm_px[o + 1] = rgh_px[o]
        orm_px[o + 2] = 0.0
        orm_px[o + 3] = 1.0

    img_orm = make_img("desert_horizon_orm", is_data=True)
    img_orm.pixels = orm_px
    orm_path = MAPS_DIR / "desert_horizon_orm.png"
    img_orm.filepath_raw = str(orm_path)
    img_orm.file_format = "PNG"
    img_orm.save()

    # Replace procedural material with clean baked PBR material (emissive = 0.0)
    baked_mat = bpy.data.materials.new("mat_desert_horizon_baked")
    baked_mat.use_nodes = True
    bnt = baked_mat.node_tree
    bnt.nodes.clear()

    bout = bnt.nodes.new("ShaderNodeOutputMaterial")
    bbsdf = bnt.nodes.new("ShaderNodeBsdfPrincipled")
    bbsdf.inputs["Metallic"].default_value = 0.0
    bbsdf.inputs["Specular IOR Level"].default_value = 0.16
    bbsdf.inputs["Emission Strength"].default_value = 0.0
    bnt.links.new(bbsdf.outputs["BSDF"], bout.inputs["Surface"])

    tex_a = bnt.nodes.new("ShaderNodeTexImage")
    tex_a.image = bpy.data.images.load(str(albedo_path))
    tex_a.image.colorspace_settings.name = "sRGB"
    bnt.links.new(tex_a.outputs["Color"], bbsdf.inputs["Base Color"])

    tex_o = bnt.nodes.new("ShaderNodeTexImage")
    tex_o.image = bpy.data.images.load(str(orm_path))
    tex_o.image.colorspace_settings.name = "Non-Color"
    sep_orm = bnt.nodes.new("ShaderNodeSeparateColor")
    bnt.links.new(tex_o.outputs["Color"], sep_orm.inputs["Color"])
    bnt.links.new(sep_orm.outputs["Green"], bbsdf.inputs["Roughness"])
    bnt.links.new(sep_orm.outputs["Blue"], bbsdf.inputs["Metallic"])

    tex_n = bnt.nodes.new("ShaderNodeTexImage")
    tex_n.image = bpy.data.images.load(str(normal_path))
    tex_n.image.colorspace_settings.name = "Non-Color"
    nmap = bnt.nodes.new("ShaderNodeNormalMap")
    nmap.inputs["Strength"].default_value = 1.0
    bnt.links.new(tex_n.outputs["Color"], nmap.inputs["Color"])
    bnt.links.new(nmap.outputs["Normal"], bbsdf.inputs["Normal"])

    obj.data.materials.clear()
    obj.data.materials.append(baked_mat)

    # Export clean geometry-only GLB (runtime loader attaches 2048px PNG PBR maps cleanly)
    glb_path = OUT_DIR / "desert_horizon.glb"
    bpy.ops.export_scene.gltf(
        filepath=str(glb_path),
        export_format="GLB",
        use_selection=True,
        export_materials="NONE",
        export_normals=True,
        export_tangents=True,
        export_texcoords=True,
        export_yup=True,
    )

    tris = sum(len(p.vertices) - 2 for p in obj.data.polygons)
    verts = len(obj.data.vertices)
    glb_bytes = glb_path.stat().st_size
    maps_bytes = sum(p.stat().st_size for p in (albedo_path, normal_path, orm_path))

    manifest = {
        "unit": "exterior",
        "builtBy": "blender",
        "asset": {
            "id": "desert_horizon",
            "glb": "desert_horizon.glb",
            "albedo": "maps/desert_horizon_albedo.png",
            "normal": "maps/desert_horizon_normal.png",
            "orm": "maps/desert_horizon_orm.png",
            "centerThree": [CENTER_THREE_X, 0.0, CENTER_THREE_Z],
            "innerRadiusM": 68.0,
            "outerRadiusM": 154.0,
            "metrics": {
                "triangles": tris,
                "vertices": verts,
                "drawCalls": 1,
                "emissive": False,
                "glbBytes": glb_bytes,
                "mapsBytes": maps_bytes,
                "resolution": BAKE_RES,
            },
        },
        "totals": {
            "assets": 1,
            "triangles": tris,
            "drawCalls": 1,
            "emissive": False,
            "glbMb": round(glb_bytes / (1024 * 1024), 3),
            "textureMb": round(maps_bytes / (1024 * 1024), 3),
        },
    }
    manifest_path = OUT_DIR / "manifest.json"
    manifest_path.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")

    blend_path = WORK_DIR / "desert_horizon.blend"
    bpy.ops.wm.save_as_mainfile(filepath=str(blend_path))

    print(
        f"[exterior] exported desert_horizon: {tris} tris, {verts} verts, 1 draw call, "
        f"glb={glb_bytes/1024:.1f} KB, maps={maps_bytes/1024:.1f} KB, emissive=False"
    )
    return manifest


def main():
    clear_scene()
    mat = make_desert_horizon_material()
    obj = build_horizon_mesh(mat)
    bake_and_export(obj)


if __name__ == "__main__":
    main()
