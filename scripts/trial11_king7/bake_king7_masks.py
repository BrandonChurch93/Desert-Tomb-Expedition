import bpy, numpy as np

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath="/dev/shm/q3-kings/public/assets/gallery/kings/king7/king7.glb")
obj = [o for o in bpy.context.scene.objects if o.type == 'MESH'][0]
mesh = obj.data
bpy.context.view_layer.objects.active = obj

n_v = len(mesh.vertices)
co = np.array([obj.matrix_world @ v.co for v in mesh.vertices], dtype=np.float32) # Blender: X, Y=-glTF_Z, Z=glTF_Y

keys = np.round(co, 4)
_, inv = np.unique(keys, axis=0, return_inverse=True)
n_u = int(inv.max()) + 1
parent = list(range(n_u))
def find(x):
    while parent[x] != x:
        parent[x] = parent[parent[x]]
        x = parent[x]
    return x
def union(a, b):
    ra, rb = find(a), find(b)
    if ra != rb:
        parent[ra] = rb

for e in mesh.edges:
    union(int(inv[e.vertices[0]]), int(inv[e.vertices[1]]))

roots = np.array([find(int(inv[i])) for i in range(n_v)])
uniq_roots = np.unique(roots)

part_id_per_v = np.zeros(n_v, dtype=np.uint8)
for r in uniq_roots:
    m = roots == r
    cnt = int(m.sum())
    if cnt < 200:
        continue
    p = co[m]
    zmin, zmax = float(p[:,2].min()), float(p[:,2].max())
    ymin, ymax = float(p[:,1].min()), float(p[:,1].max())
    if cnt > 25000 and zmin < -2.4:
        part_id_per_v[m] = 1 # robe + central sash
        print(f"Robe CC: verts={cnt}, Z=[{zmin:.3f},{zmax:.3f}]")
    elif 2000 < cnt < 4000 and zmin < -2.75 and zmax < -2.45:
        part_id_per_v[m] = 2 # foot pedestal
        print(f"FootBlock CC: verts={cnt}, Z=[{zmin:.3f},{zmax:.3f}]")
    elif 300 < cnt < 500 and -0.42 < zmin < -0.34:
        part_id_per_v[m] = 3 # daggers (both)
        print(f"Dagger CC: verts={cnt}, Y=[{ymin:.3f},{ymax:.3f}], Z=[{zmin:.3f},{zmax:.3f}]")
    elif 800 < cnt < 1300 and zmin > 0.40:
        part_id_per_v[m] = 4 # crown
        print(f"Crown CC: verts={cnt}, Z=[{zmin:.3f},{zmax:.3f}]")

vcol = mesh.color_attributes.new(name="PartMask", type='FLOAT_COLOR', domain='CORNER')
part_colors = {
    0: (0.0, 0.0, 0.0, 1.0),
    1: (1.0, 0.0, 0.0, 1.0), # robe
    2: (0.0, 1.0, 0.0, 1.0), # foot block
    3: (0.0, 0.0, 1.0, 1.0), # daggers
    4: (1.0, 1.0, 0.0, 1.0), # crown
}
for poly in mesh.polygons:
    pid = int(part_id_per_v[poly.vertices[0]])
    c = part_colors[pid]
    for li in poly.loop_indices:
        vcol.data[li].color = c

S = 2048
mat = bpy.data.materials.new("MaskBake")
mat.use_nodes = True
nt = mat.node_tree
nt.nodes.clear()
out = nt.nodes.new("ShaderNodeOutputMaterial")
emit = nt.nodes.new("ShaderNodeEmission")
ca = nt.nodes.new("ShaderNodeVertexColor")
ca.layer_name = "PartMask"
nt.links.new(ca.outputs['Color'], emit.inputs['Color'])
nt.links.new(emit.outputs['Emission'], out.inputs['Surface'])

img_mask = bpy.data.images.new("mask", width=S, height=S, alpha=False, float_buffer=True)
tn = nt.nodes.new("ShaderNodeTexImage")
tn.image = img_mask
nt.nodes.active = tn

obj.data.materials.clear()
obj.data.materials.append(mat)
if obj.data.uv_layers:
    obj.data.uv_layers.active_index = 0

scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = 1
scene.cycles.use_denoising = False
scene.render.bake.margin = 6
scene.render.bake.use_clear = True

bpy.ops.object.select_all(action='DESELECT')
obj.select_set(True)
bpy.ops.object.bake(type='EMIT')

px_m = np.array(img_mask.pixels[:], dtype=np.float32).reshape(S, S, 4)[::-1, :, :3]
pid_map = np.zeros((S, S), dtype=np.uint8)
r, g, b = px_m[:,:,0], px_m[:,:,1], px_m[:,:,2]
pid_map[(r > 0.5) & (g < 0.5) & (b < 0.5)] = 1
pid_map[(r < 0.5) & (g > 0.5) & (b < 0.5)] = 2
pid_map[(r < 0.5) & (g < 0.5) & (b > 0.5)] = 3
pid_map[(r > 0.5) & (g > 0.5) & (b < 0.5)] = 4
np.save("/dev/shm/tmp-q3/king7-bake/king7_part_uv0.npy", pid_map)
for k, nm in [(1,"robe"),(2,"foot_block"),(3,"daggers"),(4,"crown")]:
    print(f"Baked mask {nm:10s}: {int((pid_map==k).sum())} px")

mn = co.min(axis=0)
mx = co.max(axis=0)
ext = np.maximum(mx - mn, 1e-5)

nt.nodes.clear()
out = nt.nodes.new("ShaderNodeOutputMaterial")
emit = nt.nodes.new("ShaderNodeEmission")
geom = nt.nodes.new("ShaderNodeNewGeometry")
sub = nt.nodes.new("ShaderNodeVectorMath"); sub.operation = 'SUBTRACT'; sub.inputs[1].default_value = tuple(mn.tolist())
div = nt.nodes.new("ShaderNodeVectorMath"); div.operation = 'DIVIDE'; div.inputs[1].default_value = tuple(ext.tolist())
nt.links.new(geom.outputs['Position'], sub.inputs[0])
nt.links.new(sub.outputs['Vector'], div.inputs[0])
nt.links.new(div.outputs['Vector'], emit.inputs['Color'])
nt.links.new(emit.outputs['Emission'], out.inputs['Surface'])

img_pos = bpy.data.images.new("pos", width=S, height=S, alpha=False, float_buffer=True)
tn2 = nt.nodes.new("ShaderNodeTexImage")
tn2.image = img_pos
nt.nodes.active = tn2

bpy.ops.object.bake(type='EMIT')
px_p = np.array(img_pos.pixels[:], dtype=np.float32).reshape(S, S, 4)[::-1, :, :3]
world_pos = px_p * ext[None, None, :] + mn[None, None, :]
np.save("/dev/shm/tmp-q3/king7-bake/king7_pos_uv0.npy", world_pos.astype(np.float32))
print("Saved king7_part_uv0.npy and king7_pos_uv0.npy")
