"""Build the Hero Giant Desert Scorpion (Pandinus imperator anatomy) in Blender 4.5 LTS.

Matches `T-G` (DS S1), `T-H` (DS S3), `S09` (SR3 09 Scorpion A), and `LOOK` (R2 1B):
- Broad flattened prosoma + 7 overlapping arched mesosoma tergites (~2.8 m body)
- Tiny clustered glossy eyes + dual armored chelicerae mouthparts
- 2 massive emperor-scorpion pedipalps (upper arm, keeled forearm, huge granulated palm + serrated fixed finger, articulated serrated movable finger)
- 5 keeled, ribbed metasoma tail segments + plump mahogany/black telson & needle-sharp curved stinger
- 8 articulated arthropod legs (shared sculpted femur + tibia with knee condyles, setae, and forked tarsal claws)

Every canonical part object is built at its exact local joint origin so glTF Y-up export
(`three_to_bl(tx, ty, tz) = (tx, -tz, ty)`) drops straight into `ScorpionRig` with zero
IK error, zero foot slide, and <= 25,000 total instanced triangles.

Run:
  .tools/blender-4.5.17-linux-x64/blender -b --python pipeline/blender/scorpion/build_scorpion.py
"""
import math
import os
import bpy
import bmesh
from mathutils import Vector, Matrix, Euler

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
WORK_DIR = os.path.join(REPO, "out", "work", "scorpion")

# Material slots shared across all scorpion parts (baked to a single PBR atlas in bake_scorpion.py)
# 0: sc_chitin    - glossy obsidian-black/charcoal chitin with dust in crevices & warm bronze ridge wear
# 1: sc_membrane  - pale grey-tan flexible intersegmental joint membrane (visible at elbows & tergite seams)
# 2: sc_telson    - deep mahogany/oxblood-amber venom vesicle tapering to glossy jet-black stinger
# 3: sc_claw_tip  - worn dark mahogany-obsidian serrated teeth & pincer tips
# 4: sc_eye       - ultra-glossy jet-black ocelli beads (zero emissive)
MAT_NAMES = ["sc_chitin", "sc_membrane", "sc_telson", "sc_claw_tip", "sc_eye"]


def t2b(tx, ty, tz):
    """Convert Three.js local (X right, Y up, Z forward) -> Blender local (X right, -Z forward, Y up).
    When exported via glTF with Y-up enabled, Blender (tx, -tz, ty) becomes Three.js (tx, ty, tz) exactly!
    """
    return Vector((tx, -tz, ty))


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def ensure_collection(name, parent=None):
    col = bpy.data.collections.get(name)
    if col is None:
        col = bpy.data.collections.new(name)
        if parent is None:
            bpy.context.scene.collection.children.link(col)
        else:
            parent.children.link(col)
    return col


def _append_loft(bm, rings, mat_idx=0, cap_start=True, cap_end=True):
    """Loft a list of vertex-ring Vector lists into bmesh with clean outward normals."""
    if len(rings) < 2:
        return
    n_seg = len(rings[0])
    bm_rings = [[bm.verts.new(p) for p in ring] for ring in rings]
    for r in range(len(bm_rings) - 1):
        r0, r1 = bm_rings[r], bm_rings[r + 1]
        for i in range(n_seg):
            j = (i + 1) % n_seg
            try:
                f = bm.faces.new((r0[i], r0[j], r1[j], r1[i]))
                f.material_index = mat_idx
                f.smooth = True
            except ValueError:
                pass
    if cap_start:
        c0 = sum(rings[0], Vector((0, 0, 0))) / n_seg
        vc = bm.verts.new(c0)
        for i in range(n_seg):
            j = (i + 1) % n_seg
            try:
                f = bm.faces.new((vc, bm_rings[0][j], bm_rings[0][i]))
                f.material_index = mat_idx
                f.smooth = True
            except ValueError:
                pass
    if cap_end:
        c1 = sum(rings[-1], Vector((0, 0, 0))) / n_seg
        vc = bm.verts.new(c1)
        for i in range(n_seg):
            j = (i + 1) % n_seg
            try:
                f = bm.faces.new((vc, bm_rings[-1][i], bm_rings[-1][j]))
                f.material_index = mat_idx
                f.smooth = True
            except ValueError:
                pass


def _append_tube_t(bm, pts_t, rads, segs=12, mat_idx=0, keels=0, keel_amp=0.0,
                   cap_start=True, cap_end=True, up_hint=Vector((0, 1, 0))):
    """Loft a sculpted tube along Three.js points `pts_t` with optional arthropod carinae (keels)."""
    n = len(pts_t)
    rings = []
    for k in range(n):
        p = pts_t[k]
        if k == 0:
            tang = (pts_t[1] - pts_t[0]).normalized()
        elif k == n - 1:
            tang = (pts_t[-1] - pts_t[-2]).normalized()
        else:
            tang = (pts_t[k + 1] - pts_t[k - 1]).normalized()
        if tang.length < 1e-6:
            tang = Vector((1, 0, 0))
        uh = up_hint if abs(tang.dot(up_hint)) < 0.92 else Vector((0, 0, 1))
        right = tang.cross(uh).normalized()
        up = right.cross(tang).normalized()
        rad = rads[k]
        rx, ry = rad if isinstance(rad, tuple) else (rad, rad)
        ring = []
        for i in range(segs):
            a = 2.0 * math.pi * i / segs
            ca, sa = math.cos(a), math.sin(a)
            k_mod = 1.0 + (keel_amp * (abs(math.cos(0.5 * keels * a)) ** 3) if keels > 0 else 0.0)
            pt_t = p + right * (ca * rx * k_mod) + up * (sa * ry * k_mod)
            ring.append(t2b(pt_t.x, pt_t.y, pt_t.z))
        rings.append(ring)
    _append_loft(bm, rings, mat_idx=mat_idx, cap_start=cap_start, cap_end=cap_end)


def _append_ellipsoid_t(bm, center_t, rads_t, u_segs=10, v_segs=7, mat_idx=0, rot_euler_t=None):
    """Append a sculpted ellipsoid in Three.js coordinates."""
    rx, ry, rz = rads_t
    rot = Euler(rot_euler_t, "XYZ").to_matrix() if rot_euler_t else Matrix.Identity(3)
    rings = []
    for iv in range(1, v_segs):
        phi = -0.5 * math.pi + math.pi * iv / v_segs
        cp, sp = math.cos(phi), math.sin(phi)
        ring = []
        for iu in range(u_segs):
            th = 2.0 * math.pi * iu / u_segs
            local_t = Vector((rx * cp * math.cos(th), ry * sp, rz * cp * math.sin(th)))
            p_t = center_t + rot @ local_t
            ring.append(t2b(p_t.x, p_t.y, p_t.z))
        rings.append(ring)
    _append_loft(bm, rings, mat_idx=mat_idx, cap_start=True, cap_end=True)


def _append_cone_t(bm, base_t, tip_t, r_base, r_tip=0.002, segs=6, mat_idx=0):
    """Append a sharp spine / tooth / claw cone from base_t to tip_t in Three.js coordinates."""
    _append_tube_t(bm, [base_t, base_t.lerp(tip_t, 0.55), tip_t],
                   [r_base, r_base * 0.45, r_tip], segs=segs, mat_idx=mat_idx)


def _finalize_part(bm, name, col):
    """Convert bmesh to a clean Blender object with all 5 material slots."""
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    for mname in MAT_NAMES:
        mat = bpy.data.materials.get(mname) or bpy.data.materials.new(mname)
        mat.use_nodes = True
        mesh.materials.append(mat)
    obj = bpy.data.objects.new(name, mesh)
    col.objects.link(obj)
    for p in mesh.polygons:
        p.use_smooth = True
    return obj


# ---------------------------------------------------------------------------
# 1. CARAPACE: Prosoma shield + 7 overlapping arched mesosoma tergites + sternum
# ---------------------------------------------------------------------------
def build_carapace(col):
    bm = bmesh.new()

    # A. Inner dark flexible body core / pleural side membrane (visible between overlapping tergites)
    core_profile = [
        (-1.26, 0.24, 0.14, 0.04),
        (-1.00, 0.38, 0.19, 0.03),
        (-0.55, 0.52, 0.22, 0.02),
        (0.05,  0.56, 0.23, 0.02),
        (0.65,  0.53, 0.21, 0.01),
        (1.06,  0.40, 0.16, 0.00),
        (1.22,  0.22, 0.11, -0.02),
    ]
    segs_core = 18
    core_rings = []
    for z, rx, ry, yc in core_profile:
        ring = []
        for i in range(segs_core):
            a = 2.0 * math.pi * i / segs_core
            ca, sa = math.cos(a), math.sin(a)
            # Flattened belly, arched back
            y_val = yc + (sa * ry if sa >= 0 else sa * ry * 0.65)
            ring.append(t2b(ca * rx, y_val, z))
        core_rings.append(ring)
    _append_loft(bm, core_rings, mat_idx=1, cap_start=True, cap_end=True)

    # B. Sculpted Prosoma (cephalothorax dorsal shield: z = +0.44 .. +1.28, with median notch & ocular ridge)
    prosoma_z = [
        (0.42, 0.58, 0.25, 0.04, 0.00),
        (0.62, 0.57, 0.25, 0.04, 0.00),
        (0.84, 0.53, 0.24, 0.03, 0.02),  # ocular tubercle latitude
        (1.04, 0.45, 0.20, 0.02, 0.01),
        (1.18, 0.34, 0.15, 0.00, 0.04),  # frontal lobes
        (1.27, 0.18, 0.08, -0.02, 0.07), # notched anterior margin
    ]
    segs_p = 22
    p_rings = []
    for z, rx, ry, yc, notch in prosoma_z:
        ring = []
        for i in range(segs_p):
            a = 2.0 * math.pi * i / segs_p
            ca, sa = math.cos(a), math.sin(a)
            x = ca * rx
            # Arch dorsal surface with subtle median furrow & raised superciliary ridges around eyes
            if sa > 0:
                ridge = 0.022 * math.exp(-((abs(ca) - 0.18) / 0.12) ** 2) * (1.0 if 0.72 < z < 1.05 else 0.35)
                furrow = -0.018 * math.exp(-(ca / 0.10) ** 2)
                y = yc + (sa ** 0.78) * ry + ridge + furrow
                z_adj = z - notch * math.exp(-(ca / 0.22) ** 2)
            else:
                y = yc + sa * ry * 0.35
                z_adj = z
            ring.append(t2b(x, y, z_adj))
        p_rings.append(ring)
    _append_loft(bm, p_rings, mat_idx=0, cap_start=True, cap_end=True)

    # C. Seven clearly overlapping arched mesosoma tergite armor plates (z = +0.48 back to -1.24)
    # Deep stepped armor overlap + beaded posterior carinae matching T-G, T-H, and S09!
    tergites = [
        (0.46, 0.20, 0.595, 0.270, 0.04),
        (0.24, -0.04, 0.610, 0.278, 0.04),
        (0.00, -0.28, 0.600, 0.276, 0.04),
        (-0.24, -0.52, 0.568, 0.268, 0.04),
        (-0.48, -0.76, 0.515, 0.252, 0.04),
        (-0.72, -1.00, 0.445, 0.228, 0.05),
        (-0.96, -1.26, 0.352, 0.198, 0.06),
    ]
    segs_t = 22
    for idx, (z_front, z_back, rx, ry, yc) in enumerate(tergites):
        t_rings = []
        # 5 cross-sections per plate: tucked front underlap -> rising dome -> proud beveled posterior lip -> sharp drop
        sub = [
            (z_front,                         rx * 0.91, ry * 0.84, -0.018),
            (z_front * 0.72 + z_back * 0.28,  rx * 0.99, ry * 0.98, 0.000),
            (z_front * 0.25 + z_back * 0.75,  rx * 1.03, ry * 1.04, 0.014),
            (z_front * 0.06 + z_back * 0.94,  rx * 1.04, ry * 1.06, 0.022),  # crisp proud armor rim!
            (z_back,                          rx * 0.94, ry * 0.88, -0.014),
        ]
        for z_s, rx_s, ry_s, lift in sub:
            ring = []
            for i in range(segs_t):
                a = 2.0 * math.pi * i / segs_t
                ca, sa = math.cos(a), math.sin(a)
                if sa >= -0.15:
                    # Sharp median dorsal keel + paired lateral carinae
                    keel = 0.038 * math.exp(-(ca / 0.10) ** 2) + 0.022 * math.exp(-((abs(ca) - 0.54) / 0.11) ** 2)
                    y = yc + (max(0.0, sa + 0.15) ** 0.76) * ry_s + lift + keel
                else:
                    y = yc - 0.06
                ring.append(t2b(ca * rx_s, y, z_s))
            t_rings.append(ring)
        _append_loft(bm, t_rings, mat_idx=0, cap_start=True, cap_end=True)

    # D. Sculpted coxal armor sockets along left/right flanks for all 4 legs + pedipalp shoulders
    for s in (-1.0, 1.0):
        for lz in (0.96, 0.76, 0.32, -0.14, -0.60):
            r_sock = 0.14 if lz > 0.85 else 0.105
            _append_ellipsoid_t(bm, Vector((s * 0.45, -0.03, lz)), (r_sock, r_sock * 0.85, r_sock * 0.95),
                                u_segs=8, v_segs=6, mat_idx=0)

    # E. Ventral sternum & armored belly plates (ensures solid undersides from low camera angles)
    _append_ellipsoid_t(bm, Vector((0.0, -0.10, 0.10)), (0.44, 0.12, 1.08), u_segs=14, v_segs=8, mat_idx=0)

    return _finalize_part(bm, "scorpion_carapace", col)


# ---------------------------------------------------------------------------
# 2. EYES: 2 glossy median ocelli + 6 lateral ocelli (zero emissive)
# ---------------------------------------------------------------------------
def build_eyes(col):
    bm = bmesh.new()
    # Twin median ocelli on ocular tubercle
    for s in (-1.0, 1.0):
        _append_ellipsoid_t(bm, Vector((s * 0.072, 0.255, 0.86)), (0.030, 0.026, 0.032),
                            u_segs=10, v_segs=8, mat_idx=4)
    # 3 lateral ocelli per front corner
    for s in (-1.0, 1.0):
        for k, (ox, oy, oz) in enumerate(((0.35, 0.135, 1.08), (0.31, 0.132, 1.13), (0.26, 0.125, 1.17))):
            _append_ellipsoid_t(bm, Vector((s * ox, oy, oz)), (0.018, 0.016, 0.018),
                                u_segs=8, v_segs=6, mat_idx=4)
    return _finalize_part(bm, "scorpion_eyes", col)


# ---------------------------------------------------------------------------
# 3. CHELICERAE: Dual armored mouthparts (L & R)
# ---------------------------------------------------------------------------
def build_chelicera(col, side_sign, label):
    bm = bmesh.new()
    s = side_sign
    # Stout basal article + curved inward-hooked fang jaw
    pts = [
        Vector((0.0, 0.0, 0.0)),
        Vector((s * 0.02, -0.02, 0.12)),
        Vector((s * 0.00, -0.06, 0.24)),
        Vector((-s * 0.04, -0.11, 0.31)),
    ]
    _append_tube_t(bm, pts, [(0.085, 0.075), (0.078, 0.070), (0.052, 0.048), (0.014, 0.014)],
                   segs=10, mat_idx=0, keels=4, keel_amp=0.06)
    # Secondary inner cheliceral pincer tooth
    _append_cone_t(bm, Vector((-s * 0.02, -0.04, 0.18)), Vector((-s * 0.07, -0.08, 0.28)), 0.028, 0.005, segs=6, mat_idx=3)
    return _finalize_part(bm, f"scorpion_chelicera_jaw_{label}", col)


# ---------------------------------------------------------------------------
# 4. METASOMA TAIL SEGMENTS (0..4): Sculpted keeled armored segments along +Y
# ---------------------------------------------------------------------------
def build_tail_segment(col, idx, length, radius):
    bm = bmesh.new()
    # Basal flexible membrane cuff (mat 1)
    _append_tube_t(
        bm,
        [Vector((0, -0.02, 0)), Vector((0, length * 0.10, 0))],
        [(radius * 0.72, radius * 0.72), (radius * 0.80, radius * 0.80)],
        segs=12, mat_idx=1, up_hint=Vector((0, 0, 1))
    )
    # Main sculpted keeled chitin barrel (6 sharp longitudinal granulated carinae)
    taper = 0.88 - idx * 0.025
    pts = [
        Vector((0, length * 0.06, 0.0)),
        Vector((0, length * 0.22, -radius * 0.05)),
        Vector((0, length * 0.54, -radius * 0.09)),
        Vector((0, length * 0.84, -radius * 0.05)),
        Vector((0, length * 0.98, 0.0)),
    ]
    rads = [
        (radius * 0.78, radius * 0.82),
        (radius * 0.94, radius * 1.04),
        (radius * 0.96, radius * 1.10),
        (radius * taper * 0.94, radius * taper * 1.04),
        (radius * taper * 0.74, radius * taper * 0.78),
    ]
    _append_tube_t(bm, pts, rads, segs=16, mat_idx=0, keels=6, keel_amp=0.17, up_hint=Vector((0, 0, 1)))

    # Sculpted dorsal ridge nodules / posterior spines along the upper carinae
    for s in (-1.0, 1.0):
        for f_y in (0.35, 0.62, 0.86):
            r_b = radius * (0.14 if f_y < 0.8 else 0.18)
            h_s = radius * (0.28 if f_y < 0.8 else 0.44)
            base = Vector((s * radius * 0.52, length * f_y, -radius * 0.72))
            tip = base + Vector((s * 0.02, h_s * 0.55, -h_s))
            _append_cone_t(bm, base, tip, r_b, 0.006, segs=5, mat_idx=0)

    return _finalize_part(bm, f"scorpion_tail_mesh_{idx}", col)


# ---------------------------------------------------------------------------
# 5. TELSON & CURVED STINGER: Plump mahogany venom bulb + needle aculeus
# ---------------------------------------------------------------------------
def build_telson(col, length=0.36, radius=0.13):
    bm = bmesh.new()
    # Plump, teardrop-shaped mahogany/oxblood venom vesicle (matches T-G, T-H, S09!)
    ves_pts = [
        Vector((0, 0.00, 0.00)),
        Vector((0, length * 0.18, -0.01)),
        Vector((0, length * 0.48, -0.035)),
        Vector((0, length * 0.76, -0.01)),
        Vector((0, length * 0.96, 0.02)),
    ]
    ves_rads = [
        (radius * 0.65, radius * 0.65),
        (radius * 1.15, radius * 1.18),
        (radius * 1.40, radius * 1.48),
        (radius * 1.12, radius * 1.18),
        (radius * 0.46, radius * 0.48),
    ]
    _append_tube_t(bm, ves_pts, ves_rads, segs=18, mat_idx=2, keels=4, keel_amp=0.04, up_hint=Vector((0, 0, 1)))

    # Razor-sharp curved jet-black aculeus (stinger) curving cleanly to exact stingerTip (0, 0.615, 0.185)
    ac_pts = [
        Vector((0, length * 0.94, 0.020)),
        Vector((0, length + 0.075, 0.048)),
        Vector((0, length + 0.155, 0.095)),
        Vector((0, length + 0.215, 0.145)),
        Vector((0, length + 0.255, 0.185)),
    ]
    ac_rads = [
        (0.058, 0.060),
        (0.044, 0.046),
        (0.029, 0.029),
        (0.014, 0.014),
        (0.0025, 0.0025),
    ]
    _append_tube_t(bm, ac_pts, ac_rads, segs=12, mat_idx=3, up_hint=Vector((0, 0, 1)))
    return _finalize_part(bm, "scorpion_telson_mesh", col)


# ---------------------------------------------------------------------------
# 6. PEDIPALPS (CLAWS): Upper arm, forearm, massive granulated palm, movable finger
# ---------------------------------------------------------------------------
def build_claw_upper(col, side_sign, label):
    bm = bmesh.new()
    s = side_sign
    # Basal trochanter armor socket extending -0.14*s into carapace so zero shoulder gap ever shows
    pts = [
        Vector((-s * 0.14, -0.01, -0.02)),
        Vector((0.0, 0.0, 0.0)),
        Vector((s * 0.18, 0.02, 0.03)),
        Vector((s * 0.52, 0.035, 0.045)),
        Vector((s * 0.84, 0.015, 0.015)),
        Vector((s * 0.95, 0.004, 0.004)),
    ]
    rads = [(0.145, 0.135), (0.158, 0.146), (0.168, 0.155), (0.175, 0.158), (0.152, 0.142), (0.128, 0.122)]
    _append_tube_t(bm, pts, rads, segs=14, mat_idx=0, keels=4, keel_amp=0.15)
    # Flexible pale elbow joint membrane collar (matches T-H & kit/sheets/scorpion.md)
    _append_tube_t(bm, [Vector((s * 0.87, 0.0, 0.0)), Vector((s * 0.97, 0.0, 0.0))],
                   [(0.124, 0.118), (0.116, 0.112)], segs=12, mat_idx=1)
    # Granular anterior armor tubercles
    for i in range(4):
        bx = s * (0.22 + i * 0.19)
        _append_cone_t(bm, Vector((bx, 0.03, 0.13)), Vector((bx + s * 0.02, 0.06, 0.21)), 0.036, 0.008, segs=5, mat_idx=0)
    return _finalize_part(bm, f"scorpion_claw_upper_mesh_{label}", col)


def build_claw_forearm(col, side_sign, label):
    bm = bmesh.new()
    s = side_sign
    # Flexible pale basal elbow joint membrane (matches T-H)
    _append_tube_t(bm, [Vector((-s * 0.04, 0.0, 0.0)), Vector((s * 0.10, 0.01, 0.01))],
                   [(0.120, 0.115), (0.136, 0.130)], segs=12, mat_idx=1)
    # Broad keeled patella armor
    pts = [
        Vector((s * 0.08, 0.01, 0.01)),
        Vector((s * 0.26, 0.025, 0.025)),
        Vector((s * 0.54, 0.035, 0.035)),
        Vector((s * 0.82, 0.015, 0.015)),
        Vector((s * 0.92, 0.00, 0.00)),
    ]
    rads = [(0.148, 0.140), (0.185, 0.172), (0.205, 0.182), (0.175, 0.162), (0.145, 0.142)]
    _append_tube_t(bm, pts, rads, segs=14, mat_idx=0, keels=4, keel_amp=0.15)
    # Prominent inner medial patellar spur + ridge bumps
    _append_cone_t(bm, Vector((s * 0.34, 0.01, 0.16)), Vector((s * 0.42, 0.02, 0.30)), 0.052, 0.010, segs=6, mat_idx=0)
    _append_cone_t(bm, Vector((s * 0.58, 0.02, 0.16)), Vector((s * 0.62, 0.03, 0.25)), 0.038, 0.008, segs=5, mat_idx=0)
    return _finalize_part(bm, f"scorpion_claw_forearm_mesh_{label}", col)


def build_claw_palm(col, side_sign, label):
    """Massive bulbous granulated emperor-scorpion manus (palm) + curved serrated fixed pincer finger."""
    bm = bmesh.new()
    s = side_sign
    # Broad, wide flattened emperor-scorpion palm tapering cleanly into the curved fixed upper finger (tip at s*1.03, 0.055, 0.095)
    pts = [
        Vector((0.00, 0.00, 0.00)),
        Vector((s * 0.14, 0.015, 0.025)),
        Vector((s * 0.30, 0.028, 0.042)),
        Vector((s * 0.46, 0.042, 0.048)),
        Vector((s * 0.60, 0.068, 0.058)),
        Vector((s * 0.76, 0.095, 0.072)),
        Vector((s * 0.91, 0.094, 0.086)),
        Vector((s * 1.03, 0.055, 0.095)),
    ]
    # Heavy broad emperor-scorpion palm: wider in depth (rx along local Z) than height (ry along local Y)
    rads = [
        (0.178, 0.155),
        (0.320, 0.242),
        (0.382, 0.275),
        (0.308, 0.220),
        (0.162, 0.128),
        (0.104, 0.085),
        (0.062, 0.052),
        (0.016, 0.014),
    ]
    _append_tube_t(bm, pts, rads, segs=18, mat_idx=0, keels=4, keel_amp=0.07)

    # 6 sharp interlocking serrated crushing teeth along the underside of the fixed finger
    for i in range(6):
        tx = s * (0.52 + i * 0.082)
        ty = 0.045 + 0.012 * math.sin(i * 0.55)
        tz = 0.048 + i * 0.008
        r_t = 0.028 - i * 0.003
        _append_cone_t(bm, Vector((tx, ty, tz)), Vector((tx + s * 0.01, ty - 0.065, tz + 0.006)),
                       r_t, 0.005, segs=5, mat_idx=3)

    # Sculpted beaded granulation nodules along the outer & dorsal palm carinae
    for i in range(6):
        bx = s * (0.14 + i * 0.072)
        _append_ellipsoid_t(bm, Vector((bx, 0.205 - abs(i - 2.5) * 0.022, 0.09)),
                            (0.038, 0.022, 0.032), u_segs=6, v_segs=5, mat_idx=0)
        _append_ellipsoid_t(bm, Vector((bx, 0.06, -0.22 + abs(i - 2.5) * 0.028)),
                            (0.040, 0.026, 0.030), u_segs=6, v_segs=5, mat_idx=0)

    return _finalize_part(bm, f"scorpion_claw_palm_mesh_{label}", col)


def build_claw_movable_finger(col, side_sign, label):
    """Articulated curved serrated movable pincer finger (extends 0 .. sideSign * 0.54)."""
    bm = bmesh.new()
    s = side_sign
    pts = [
        Vector((0.00, 0.00, 0.00)),
        Vector((s * 0.16, -0.028, 0.028)),
        Vector((s * 0.34, -0.016, 0.056)),
        Vector((s * 0.46, 0.014, 0.074)),
        Vector((s * 0.54, 0.035, 0.085)),
    ]
    rads = [(0.108, 0.095), (0.094, 0.082), (0.068, 0.058), (0.040, 0.035), (0.015, 0.014)]
    _append_tube_t(bm, pts, rads, segs=12, mat_idx=3, keels=3, keel_amp=0.06)

    # 5 interlocking serrated crushing teeth along the upper edge of the movable finger
    for i in range(5):
        tx = s * (0.08 + i * 0.090)
        ty = 0.038 + i * 0.004
        tz = 0.016 + i * 0.014
        r_t = 0.026 - i * 0.0028
        _append_cone_t(bm, Vector((tx, ty, tz)), Vector((tx + s * 0.01, ty + 0.058, tz + 0.005)),
                       r_t, 0.005, segs=5, mat_idx=3)

    return _finalize_part(bm, f"scorpion_claw_movable_mesh_{label}", col)


# ---------------------------------------------------------------------------
# 7. WALKING LEGS (shared femur & tibia across all 8 legs, exact 1.20m & 1.30m)
# ---------------------------------------------------------------------------
def build_leg_femur(col, femur_len=1.20):
    bm = bmesh.new()
    # Distinct coxa/trochanter armored bulb (0 .. 0.18) -> stepped bowed keeled femur -> rounded knee condyle
    pts = [
        Vector((0.00, 0.00, 0.00)),
        Vector((femur_len * 0.10, 0.012, 0.00)),
        Vector((femur_len * 0.18, 0.024, 0.00)),
        Vector((femur_len * 0.45, 0.062, 0.00)),
        Vector((femur_len * 0.78, 0.044, 0.00)),
        Vector((femur_len * 0.92, 0.014, 0.00)),
        Vector((femur_len * 0.98, 0.002, 0.00)),
    ]
    # Laterally compressed heavy armored arthropod femur with crisp stepped trochanter collar
    rads = [
        (0.088, 0.095),
        (0.098, 0.125),
        (0.078, 0.098),
        (0.082, 0.114),
        (0.076, 0.104),
        (0.080, 0.098),
        (0.074, 0.084),
    ]
    _append_tube_t(bm, pts, rads, segs=12, mat_idx=0, keels=4, keel_amp=0.14)
    # Recessed pale flexible knee joint membrane condyle (matches T-H & kit/sheets/scorpion.md)
    _append_ellipsoid_t(bm, Vector((femur_len, 0.0, 0.0)), (0.074, 0.078, 0.066), u_segs=8, v_segs=6, mat_idx=1)
    # Armored trochanter ridge spur & sensory setae along dorsal femur crest
    _append_cone_t(bm, Vector((femur_len * 0.12, 0.085, 0.0)), Vector((femur_len * 0.18, 0.145, 0.0)), 0.024, 0.005, segs=5, mat_idx=0)
    for f in (0.34, 0.56, 0.76):
        base = Vector((femur_len * f, 0.088, 0.0))
        _append_cone_t(bm, base, base + Vector((0.045, 0.078, 0.0)), 0.010, 0.002, segs=4, mat_idx=3)
    return _finalize_part(bm, "scorpion_leg_femur_mesh", col)


def build_leg_tibia(col, tibia_len=1.30):
    bm = bmesh.new()
    # Distinct patella knee cap -> bowed armored tibia -> stepped basitarsus -> tarsus -> exact foot tip at x = tibia_len
    pts = [
        Vector((0.00, 0.00, 0.00)),
        Vector((tibia_len * 0.14, 0.036, 0.00)),
        Vector((tibia_len * 0.36, 0.048, 0.00)),
        Vector((tibia_len * 0.62, 0.028, 0.00)),
        Vector((tibia_len * 0.76, 0.014, 0.00)),
        Vector((tibia_len * 0.88, 0.006, 0.00)),
        Vector((tibia_len * 0.96, 0.000, 0.00)),
        Vector((tibia_len, 0.000, 0.00)),
    ]
    rads = [
        (0.078, 0.088),
        (0.080, 0.098),
        (0.064, 0.082),
        (0.050, 0.062),
        (0.046, 0.054),  # crisp stepped basitarsus ankle cuff
        (0.032, 0.038),
        (0.018, 0.020),
        (0.006, 0.006),
    ]
    _append_tube_t(bm, pts, rads, segs=12, mat_idx=0, keels=4, keel_amp=0.13)
    # Recessed pale ankle joint collar
    _append_ellipsoid_t(bm, Vector((tibia_len * 0.75, 0.012, 0.0)), (0.042, 0.046, 0.044), u_segs=8, v_segs=5, mat_idx=1)
    # Unmistakable twin curved forked tarsal claws (ungues) + tibial spur at foot tip (never extend past x = tibia_len)
    for s in (-1.0, 1.0):
        _append_cone_t(bm, Vector((tibia_len - 0.105, 0.012, s * 0.012)),
                       Vector((tibia_len - 0.005, -0.024, s * 0.052)), 0.018, 0.003, segs=5, mat_idx=3)
    # Tibial ankle spur + fine sensory setae
    _append_cone_t(bm, Vector((tibia_len * 0.74, -0.025, 0.0)), Vector((tibia_len * 0.82, -0.072, 0.0)), 0.014, 0.003, segs=4, mat_idx=3)
    for f in (0.30, 0.54):
        base = Vector((tibia_len * f, 0.062, 0.0))
        _append_cone_t(bm, base, base + Vector((0.038, 0.065, 0.0)), 0.009, 0.002, segs=4, mat_idx=3)
    return _finalize_part(bm, "scorpion_leg_tibia_mesh", col)


# ---------------------------------------------------------------------------
# POSED PREVIEW ASSEMBLY (for 2720x1530 Clay & Beauty 3/4 renders matching T-G / T-H)
# ---------------------------------------------------------------------------
def build_posed_preview(parts_by_name, col_preview):
    """Instantiate all 20 canonical parts into a dramatic threat/stalking pose (matching T-G / T-H)
    for unmarked 2720x1530 clay & beauty inspection renders.
    """
    def add_inst(part_name, inst_name, parent, loc_t=(0, 0, 0), rot_euler_t=(0, 0, 0)):
        src = parts_by_name[part_name]
        o = bpy.data.objects.new(inst_name, src.data)
        col_preview.objects.link(o)
        o.parent = parent
        o.location = t2b(*loc_t)
        # Convert Three.js XYZ Euler -> Blender matrix via basis change B = [[1,0,0],[0,0,-1],[0,1,0]]
        rx, ry, rz = rot_euler_t
        m_t = Euler((rx, ry, rz), "YXZ").to_matrix().to_4x4()
        B = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
        m_b = B @ m_t @ B.inverted()
        o.rotation_euler = m_b.to_euler("XYZ")
        return o

    def add_empty(name, parent, loc_t=(0, 0, 0), rot_euler_t=(0, 0, 0)):
        e = bpy.data.objects.new(name, None)
        col_preview.objects.link(e)
        e.parent = parent
        e.location = t2b(*loc_t)
        rx, ry, rz = rot_euler_t
        m_t = Euler((rx, ry, rz), "YXZ").to_matrix().to_4x4()
        B = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
        e.rotation_euler = (B @ m_t @ B.inverted()).to_euler("XYZ")
        return e

    root = add_empty("PreviewRoot", None, (0.0, 0.64, 0.0), (0.04, 0.0, 0.0))
    add_inst("scorpion_carapace", "prev_carapace", root)
    add_inst("scorpion_eyes", "prev_eyes", root)
    add_inst("scorpion_chelicera_jaw_L", "prev_chel_L", root, (-0.16, -0.02, 1.14), (0.05, 0.08, 0.0))
    add_inst("scorpion_chelicera_jaw_R", "prev_chel_R", root, (0.16, -0.02, 1.14), (0.05, -0.08, 0.0))

    # Dramatic arched 6-segment tail rising high and curving forward over the back!
    seg_lens = [0.46, 0.48, 0.48, 0.46, 0.42, 0.36]
    # Positive X rotation in Three.js pitches +Y toward +Z (forward over the back!)
    seg_pitches = [-0.28, 0.22, 0.48, 0.62, 0.72, 0.78]
    parent_t = root
    for i, (slen, spitch) in enumerate(zip(seg_lens, seg_pitches)):
        loc = (0.0, 0.06, -1.20) if i == 0 else (0.0, seg_lens[i - 1], 0.0)
        g = add_empty(f"prev_tail_g_{i}", parent_t, loc, (spitch, 0.0, 0.0))
        pname = f"scorpion_tail_mesh_{i}" if i < 5 else "scorpion_telson_mesh"
        add_inst(pname, f"prev_tail_m_{i}", g)
        parent_t = g

    # Massive emperor-scorpion pincers raised & curving FORWARD + INWARD in threat display (matching T-G / T-H!)
    # In Three.js: positive Y yaw rotates +X toward -Z; negative Y yaw rotates +X toward +Z (forward!).
    for side, s in (("L", -1.0), ("R", 1.0)):
        sh = add_empty(f"prev_claw_sh_{side}", root, (s * 0.44, 0.04, 0.96), (0.0, -s * 0.42, s * 0.16))
        add_inst(f"scorpion_claw_upper_mesh_{side}", f"prev_claw_up_{side}", sh)
        fa = add_empty(f"prev_claw_fa_{side}", sh, (s * 0.95, 0.0, 0.0), (0.0, -s * 0.92, s * 0.08))
        add_inst(f"scorpion_claw_forearm_mesh_{side}", f"prev_claw_fam_{side}", fa)
        pm = add_empty(f"prev_claw_pm_{side}", fa, (s * 0.90, 0.0, 0.0), (0.0, -s * 0.48, -s * 0.10))
        add_inst(f"scorpion_claw_palm_mesh_{side}", f"prev_claw_pmm_{side}", pm)
        mv = add_empty(f"prev_claw_mv_{side}", pm, (s * 0.48, -0.06, -0.05), (0.0, 0.0, -s * 0.36))
        add_inst(f"scorpion_claw_movable_mesh_{side}", f"prev_claw_mvm_{side}", mv)

    # 8 articulated walking legs planted firmly on the floor y = 0 (analytic 2-bone IK!)
    hip_z = [0.76, 0.32, -0.14, -0.60]
    foot_z = [1.22, 0.50, -0.22, -0.96]
    foot_x = [1.26, 1.38, 1.38, 1.24]
    L1, L2 = 1.20, 1.30
    for side, s in (("L", -1.0), ("R", 1.0)):
        for i in range(4):
            hx, hy, hz = s * 0.46, -0.04, hip_z[i]
            fx, fy, fz = s * foot_x[i], -0.64, foot_z[i]
            dx, dy, dz = fx - hx, fy - hy, fz - hz
            coxa_yaw = math.atan2(-dz, dx)
            horiz = math.hypot(dx, dz)
            d = min(L1 + L2 - 0.02, max(0.25, math.hypot(horiz, dy)))
            cos_k = max(-1.0, min(1.0, (d * d - L1 * L1 - L2 * L2) / (2.0 * L1 * L2)))
            knee_pitch = -math.acos(cos_k)
            alpha = math.atan2(dy, horiz)
            beta = math.atan2(-L2 * math.sin(knee_pitch), L1 + L2 * math.cos(knee_pitch))
            femur_pitch = alpha + beta

            coxa = add_empty(f"prev_leg_{side}{i}_coxa", root, (hx, hy, hz), (0.0, coxa_yaw, 0.0))
            fem = add_empty(f"prev_leg_{side}{i}_fem", coxa, (0.0, 0.0, 0.0), (0.0, 0.0, femur_pitch))
            add_inst("scorpion_leg_femur_mesh", f"prev_leg_{side}{i}_femm", fem)
            tib = add_empty(f"prev_leg_{side}{i}_tib", fem, (L1, 0.0, 0.0), (0.0, 0.0, knee_pitch))
            add_inst("scorpion_leg_tibia_mesh", f"prev_leg_{side}{i}_tibm", tib)

    return root


def render_clay_3q(col_parts, col_preview):
    """Render an unmarked 2720x1530 Cycles studio clay 3/4 view of the posed Hero Giant Scorpion."""
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 32
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 2720
    scene.render.resolution_y = 1530
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"

    # Hide canonical unposed parts at origin; show posed preview
    col_parts.hide_render = True
    col_preview.hide_render = False

    clay = bpy.data.materials.new("ScorpionClay")
    clay.use_nodes = True
    bsdf = clay.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (0.70, 0.70, 0.70, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.62
    scene.view_layers[0].material_override = clay

    if not scene.world:
        scene.world = bpy.data.worlds.new("ClayWorld")
    scene.world.use_nodes = True
    bg = scene.world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.045, 0.048, 0.055, 1.0)
        bg.inputs["Strength"].default_value = 1.0

    # Studio floor plane at z = 0 (Blender Z up = Three.js Y up!)
    col_studio = ensure_collection("ClayStudio")
    bpy.ops.mesh.primitive_plane_add(size=18.0, location=(0.0, 0.0, 0.0))
    floor = bpy.context.active_object
    for c in list(floor.users_collection):
        c.objects.unlink(floor)
    col_studio.objects.link(floor)

    def add_area(name, loc, target, energy, size):
        ld = bpy.data.lights.new(name, type="AREA")
        ld.energy = energy
        ld.size = size
        lo = bpy.data.objects.new(name, ld)
        col_studio.objects.link(lo)
        lo.location = Vector(loc)
        lo.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()

    target = Vector((0.0, -0.35, 1.05))
    add_area("clay_key", (4.8, -5.8, 4.6), target, 1600.0, 2.5)
    add_area("clay_fill", (-5.2, -3.8, 3.0), target, 480.0, 3.0)
    add_area("clay_rim", (-2.2, 5.2, 4.8), target, 850.0, 2.4)

    cam_d = bpy.data.cameras.new("ClayCam3Q")
    cam_d.lens = 38.0
    cam_o = bpy.data.objects.new("ClayCam3Q", cam_d)
    col_studio.objects.link(cam_o)
    # 3/4 front-right heroic low angle framing full arched tail + giant pincers + all 8 legs
    cam_o.location = Vector((4.25, -7.15, 2.45))
    cam_o.rotation_euler = (target - cam_o.location).to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam_o

    os.makedirs(WORK_DIR, exist_ok=True)
    out_p = os.path.join(WORK_DIR, "scorpion_clay_3q_2720x1530.png")
    scene.render.filepath = out_p
    bpy.ops.render.render(write_still=True)
    print(f"[scorpion-build] Rendered {out_p}")

    # Clean up studio lights/floor/override before saving canonical .blend
    scene.view_layers[0].material_override = None
    for o in list(col_studio.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    bpy.data.collections.remove(col_studio)
    col_parts.hide_render = False


def build_scorpion():
    clear_scene()
    col_parts = ensure_collection("ScorpionParts")
    col_preview = ensure_collection("ScorpionPreview")

    parts = {}
    parts["scorpion_carapace"] = build_carapace(col_parts)
    parts["scorpion_eyes"] = build_eyes(col_parts)
    parts["scorpion_chelicera_jaw_L"] = build_chelicera(col_parts, -1.0, "L")
    parts["scorpion_chelicera_jaw_R"] = build_chelicera(col_parts, 1.0, "R")

    seg_lengths = [0.46, 0.48, 0.48, 0.46, 0.42]
    seg_radii = [0.18, 0.16, 0.145, 0.13, 0.11]
    for i, (slen, srad) in enumerate(zip(seg_lengths, seg_radii)):
        parts[f"scorpion_tail_mesh_{i}"] = build_tail_segment(col_parts, i, slen, srad)
    parts["scorpion_telson_mesh"] = build_telson(col_parts, 0.36, 0.13)

    for label, s in (("L", -1.0), ("R", 1.0)):
        parts[f"scorpion_claw_upper_mesh_{label}"] = build_claw_upper(col_parts, s, label)
        parts[f"scorpion_claw_forearm_mesh_{label}"] = build_claw_forearm(col_parts, s, label)
        parts[f"scorpion_claw_palm_mesh_{label}"] = build_claw_palm(col_parts, s, label)
        parts[f"scorpion_claw_movable_mesh_{label}"] = build_claw_movable_finger(col_parts, s, label)

    parts["scorpion_leg_femur_mesh"] = build_leg_femur(col_parts, 1.20)
    parts["scorpion_leg_tibia_mesh"] = build_leg_tibia(col_parts, 1.30)

    # Compute exact unique & instanced triangle budgets (legs instanced 8x!)
    unique_tris = 0
    instanced_tris = 0
    for name, obj in parts.items():
        t = sum(max(0, len(p.vertices) - 2) for p in obj.data.polygons)
        unique_tris += t
        mult = 8 if "leg_" in name else 1
        instanced_tris += t * mult
        print(f"  [part] {name:30s} : {t:5d} tris (x{mult})")
    print(f"[scorpion-build] Total unique={unique_tris} tris, total instanced={instanced_tris} tris (budget <= 25,000)")

    # Build posed preview & optionally render clay 3/4 check (set SCORPION_RENDER_CLAY=1 to render)
    build_posed_preview(parts, col_preview)
    if os.environ.get("SCORPION_RENDER_CLAY") == "1":
        render_clay_3q(col_parts, col_preview)

    os.makedirs(WORK_DIR, exist_ok=True)
    blend_path = os.path.join(WORK_DIR, "scorpion_build.blend")
    bpy.ops.wm.save_as_mainfile(filepath=blend_path)
    print(f"[scorpion-build] Saved {blend_path}")


if __name__ == "__main__":
    build_scorpion()
