import bpy, bmesh, math
from collections import defaultdict
from mathutils import Vector, Matrix

IN_GLB = '/dev/shm/q3-kings/public/assets/gallery/bay1/king_left1.glb'
OUT_GLB = '/dev/shm/q3-kings/out/work/diag-king1/king_left1_fixed.glb'

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=IN_GLB)

orig_obj = [o for o in bpy.data.objects if o.type == 'MESH'][0]
bpy.context.view_layer.objects.active = orig_obj
orig_obj.select_set(True)
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

# Reference copy for UV/lightmap DATA_TRANSFER (clean gold skin only)
ref_obj = orig_obj.copy()
ref_obj.data = orig_obj.data.copy()
ref_obj.name = 'king1_uv_ref'
bpy.context.scene.collection.objects.link(ref_obj)

bm_ref = bmesh.new()
bm_ref.from_mesh(ref_obj.data)
del_faces = []
for f in bm_ref.faces:
    c = f.calc_center_median()
    if not (-0.98 <= c.z <= -0.48 and c.x > -3.75 and (abs(c.y - 75.40) > 0.36 or c.x > -3.50)):
        del_faces.append(f)
bmesh.ops.delete(bm_ref, geom=del_faces, context='FACES')
bm_ref.to_mesh(ref_obj.data)
bm_ref.free()

# Identify welded components via 2mm spatial hash (preserving UV seams on actual mesh)
bm = bmesh.new()
bm.from_mesh(orig_obj.data)
bm.verts.ensure_lookup_table()
bm.faces.ensure_lookup_table()

cell = defaultdict(list)
for v in bm.verts:
    key = (round(v.co.x * 500), round(v.co.y * 500), round(v.co.z * 500))
    cell[key].append(v.index)

adj = defaultdict(set)
for e in bm.edges:
    a, b = e.verts[0].index, e.verts[1].index
    adj[a].add(b); adj[b].add(a)
for idxs in cell.values():
    if len(idxs) > 1:
        first = idxs[0]
        for other in idxs[1:]:
            adj[first].add(other); adj[other].add(first)

visited = set()
comp_id = {}
comps = []
for v in bm.verts:
    if v.index in visited: continue
    stack = [v.index]; comp = []; visited.add(v.index)
    while stack:
        cur = stack.pop(); comp.append(cur)
        for nxt in adj[cur]:
            if nxt not in visited:
                visited.add(nxt); stack.append(nxt)
    comps.append(comp)
comps.sort(key=len, reverse=True)
for ci, comp in enumerate(comps):
    for vi in comp:
        comp_id[vi] = ci

robe_ci = None
rod_cis = []
for ci, comp in enumerate(comps):
    xs = [bm.verts[i].co.x for i in comp]
    zs = [bm.verts[i].co.z for i in comp]
    if ci > 0 and len(comp) > 1000 and min(zs) < -2.0 and max(zs) < -0.55 and min(xs) < -4.02:
        robe_ci = ci
    elif 15 <= len(comp) <= 100 and min(zs) < -0.65 and max(zs) > -0.35 and max(xs) > -3.60:
        rod_cis.append(ci)

# A. Smoothly tuck the upper robe hem behind the crossed forearms
if robe_ci is not None:
    for vi in comps[robe_ci]:
        v = bm.verts[vi]
        if v.co.z > -1.10:
            t = min(1.0, max(0.0, (v.co.z - (-1.10)) / (-0.66 - (-1.10))))
            if v.co.x > -3.66:
                target_x = -3.635 - 0.02 * (t * t)
                v.co.x = v.co.x * (1.0 - t) + min(v.co.x, target_x) * t
            v.co.z -= 0.14 * (t * t)

# B. Remove ONLY the protruding forearm/hand geometry (leaving the original sculpted chest intact) + old rods
bad_faces = []
for f in bm.faces:
    v0_ci = comp_id[f.verts[0].index]
    if v0_ci in rod_cis:
        bad_faces.append(f)
        continue
    if v0_ci == 0:
        c = f.calc_center_median()
        # Slightly curved cut: more conservative in center chest (-3.572) so chest stays 100% solid,
        # slightly deeper near old forearm attachment (-3.588) at outer elbows
        dist_center = abs(c.y - 75.40)
        x_cut = -3.570 - 0.018 * min(1.0, max(0.0, (dist_center - 0.14) / 0.20))
        if c.x > x_cut and 75.04 < c.y < 75.76 and -0.99 < c.z < -0.58:
            bad_faces.append(f)

bmesh.ops.delete(bm, geom=bad_faces, context='FACES')
loose = [v for v in bm.verts if not v.link_faces]
if loose:
    bmesh.ops.delete(bm, geom=loose, context='VERTS')

# Remove any tiny orphaned remnant islands left inside the forearm/chest region
bm.verts.ensure_lookup_table()
bm.faces.ensure_lookup_table()
f_vis = set()
orphan_faces = []
for f in bm.faces:
    if f.index in f_vis: continue
    stack = [f]; island = []; f_vis.add(f.index)
    while stack:
        cur = stack.pop(); island.append(cur)
        for e in cur.edges:
            for nf in e.link_faces:
                if nf.index not in f_vis:
                    f_vis.add(nf.index); stack.append(nf)
    if len(island) < 20:
        avg = sum((ff.calc_center_median() for ff in island), Vector()) / len(island)
        if avg.x > -3.605 and 75.22 < avg.y < 75.58 and -0.92 < avg.z < -0.62:
            orphan_faces.extend(island)
if orphan_faces:
    print(f"Removing {len(orphan_faces)} orphan remnant faces")
    bmesh.ops.delete(bm, geom=orphan_faces, context='FACES')
    loose = [v for v in bm.verts if not v.link_faces]
    if loose:
        bmesh.ops.delete(bm, geom=loose, context='VERTS')

bm.to_mesh(orig_obj.data)
bm.free()

# C. Build clean sculpted crossed forearms + tight royal fists + aligned rods
def make_tube(bm_out, pts, radii, segs=24, cap_start=True, cap_end=True):
    rings = []
    n = len(pts)
    for i, p in enumerate(pts):
        if i == 0:
            tang = (pts[1] - pts[0]).normalized()
        elif i == n - 1:
            tang = (pts[-1] - pts[-2]).normalized()
        else:
            tang = (pts[i+1] - pts[i-1]).normalized()
        up = Vector((0, 0, 1))
        if abs(tang.dot(up)) > 0.92:
            up = Vector((1, 0, 0))
        side = tang.cross(up).normalized()
        up2 = side.cross(tang).normalized()
        r = radii[i]
        rx, rz = (r, r) if isinstance(r, (int, float)) else r
        ring = []
        for s in range(segs):
            ang = 2.0 * math.pi * s / segs
            v_pos = p + side * (math.cos(ang) * rx) + up2 * (math.sin(ang) * rz)
            ring.append(bm_out.verts.new(v_pos))
        rings.append(ring)
    for i in range(n - 1):
        r0, r1 = rings[i], rings[i + 1]
        for s in range(segs):
            sn = (s + 1) % segs
            bm_out.faces.new((r0[s], r0[sn], r1[sn], r1[s]))
    if cap_start:
        r0 = radii[0][0] if isinstance(radii[0], tuple) else radii[0]
        c0 = bm_out.verts.new(pts[0] - (pts[1] - pts[0]).normalized() * r0 * 0.4)
        for s in range(segs):
            sn = (s + 1) % segs
            bm_out.faces.new((rings[0][sn], rings[0][s], c0))
    if cap_end:
        r1 = radii[-1][0] if isinstance(radii[-1], tuple) else radii[-1]
        c1 = bm_out.verts.new(pts[-1] + (pts[-1] - pts[-2]).normalized() * r1 * 0.4)
        for s in range(segs):
            sn = (s + 1) % segs
            bm_out.faces.new((rings[-1][s], rings[-1][sn], c1))

def add_fist(bm_out, center, rod_dir, side_sign):
    rd = rod_dir.normalized()
    front = Vector((1.0, 0.0, 0.0))
    lat = rd.cross(front).normalized()
    fwd = lat.cross(rd).normalized()
    if fwd.x < 0:
        fwd = -fwd
        lat = -lat

    m_palm = Matrix.Translation(center - fwd * 0.005) @ Matrix((
        (fwd.x * 0.044, lat.x * 0.044, rd.x * 0.047, 0),
        (fwd.y * 0.044, lat.y * 0.044, rd.y * 0.047, 0),
        (fwd.z * 0.044, lat.z * 0.044, rd.z * 0.047, 0),
        (0, 0, 0, 1),
    ))
    bmesh.ops.create_uvsphere(bm_out, u_segments=20, v_segments=12, radius=1.0, matrix=m_palm)

    for fi, dz in enumerate([-0.0255, -0.0085, 0.0085, 0.0255]):
        f_r = 0.0112 if fi in (1, 2) else 0.0102
        f_pts = []
        for k in range(7):
            t = k / 6.0
            ang = -0.52 * math.pi + t * 1.10 * math.pi
            p = center + rd * dz + fwd * (0.014 + math.cos(ang) * 0.030) + lat * (math.sin(ang) * 0.033 * side_sign)
            f_pts.append(p)
        make_tube(bm_out, f_pts, [f_r * (0.98 - 0.10 * abs(k/6.0 - 0.5)) for k in range(7)], segs=12)

    th_pts = []
    for k in range(6):
        t = k / 5.0
        p = center + rd * (0.036 - 0.010 * t) + fwd * (0.023 + 0.019 * math.sin(t * math.pi)) + lat * (side_sign * (-0.022 + 0.046 * t))
        th_pts.append(p)
    make_tube(bm_out, th_pts, [0.0125, 0.0125, 0.0115, 0.0105, 0.0095, 0.0085], segs=12)

bm_arms = bmesh.new()

# Left forearm (back layer of X): raised slightly at outer bend to completely cover old forearm root
left_forearm_pts = [
    Vector((-3.735, 75.815, -0.905)),
    Vector((-3.675, 75.795, -0.930)),
    Vector((-3.595, 75.715, -0.920)),
    Vector((-3.545, 75.610, -0.882)),
    Vector((-3.522, 75.500, -0.838)),
    Vector((-3.505, 75.390, -0.786)),
    Vector((-3.490, 75.305, -0.742)),
]
left_forearm_r = [
    (0.058, 0.058),
    (0.059, 0.058),
    (0.056, 0.054),
    (0.051, 0.049),
    (0.046, 0.044),
    (0.041, 0.039),
    (0.037, 0.035),
]
make_tube(bm_arms, left_forearm_pts, left_forearm_r, segs=28)

# Right forearm (front layer of X)
right_forearm_pts = [
    Vector((-3.735, 74.985, -0.905)),
    Vector((-3.675, 75.005, -0.930)),
    Vector((-3.588, 75.085, -0.918)),
    Vector((-3.515, 75.190, -0.880)),
    Vector((-3.458, 75.300, -0.835)),
    Vector((-3.435, 75.410, -0.784)),
    Vector((-3.432, 75.495, -0.742)),
]
right_forearm_r = [
    (0.058, 0.058),
    (0.059, 0.058),
    (0.056, 0.054),
    (0.051, 0.049),
    (0.046, 0.044),
    (0.041, 0.039),
    (0.037, 0.035),
]
make_tube(bm_arms, right_forearm_pts, right_forearm_r, segs=28)

fist1_center = Vector((-3.468, 75.290, -0.735))
disc1_attach = Vector((-3.588, 75.055, -0.270))
rod1_dir = (disc1_attach - fist1_center).normalized()
rod1_bot = fist1_center - rod1_dir * 0.070

fist2_center = Vector((-3.412, 75.510, -0.735))
disc2_attach = Vector((-3.582, 75.745, -0.270))
rod2_dir = (disc2_attach - fist2_center).normalized()
rod2_bot = fist2_center - rod2_dir * 0.070

add_fist(bm_arms, fist1_center, rod1_dir, +1.0)
add_fist(bm_arms, fist2_center, rod2_dir, -1.0)

make_tube(bm_arms, [rod1_bot, fist1_center, disc1_attach], [0.011, 0.011, 0.010], segs=16)
make_tube(bm_arms, [rod2_bot, fist2_center, disc2_attach], [0.011, 0.011, 0.010], segs=16)

bmesh.ops.recalc_face_normals(bm_arms, faces=bm_arms.faces)
me_arms = bpy.data.meshes.new('king1_new_arms')
bm_arms.to_mesh(me_arms)
bm_arms.free()

me_arms.uv_layers.new(name='UVMap')
me_arms.uv_layers.new(name='UVMap.001')
for p in me_arms.polygons:
    p.use_smooth = True

arms_obj = bpy.data.objects.new('king1_new_arms', me_arms)
bpy.context.scene.collection.objects.link(arms_obj)

bpy.context.view_layer.objects.active = arms_obj
for uv_name in ['UVMap', 'UVMap.001']:
    mod = arms_obj.modifiers.new(name=f'DT_{uv_name}', type='DATA_TRANSFER')
    mod.object = ref_obj
    mod.use_loop_data = True
    mod.data_types_loops = {'UV'}
    mod.loop_mapping = 'POLYINTERP_NEAREST'
    mod.layers_uv_select_src = uv_name
    mod.layers_uv_select_dst = uv_name
    bpy.ops.object.modifier_apply(modifier=mod.name)

bpy.ops.object.select_all(action='DESELECT')
orig_obj.select_set(True)
arms_obj.select_set(True)
bpy.context.view_layer.objects.active = orig_obj
bpy.ops.object.join()

bpy.data.objects.remove(ref_obj, do_unlink=True)

bpy.ops.object.select_all(action='DESELECT')
orig_obj.select_set(True)
bpy.ops.export_scene.gltf(
    filepath=OUT_GLB,
    export_format='GLB',
    use_selection=True,
    export_texcoords=True,
    export_normals=True,
    export_materials='NONE',
    export_yup=True,
)
print(f"Exported {OUT_GLB}: verts={len(orig_obj.data.vertices)} tris={sum(len(p.vertices)-2 for p in orig_obj.data.polygons)}")

