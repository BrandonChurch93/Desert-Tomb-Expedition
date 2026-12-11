import bpy, numpy as np
from mathutils import Vector

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath="/dev/shm/q3-kings/public/assets/gallery/bay1/king_left1.glb")
obj = [o for o in bpy.context.scene.objects if o.type == 'MESH'][0]
mesh = obj.data
bpy.context.view_layer.objects.active = obj

# Compute connected components in Blender mesh by vertex coordinate proximity
n_v = len(mesh.vertices)
co = np.array([obj.matrix_world @ v.co for v in mesh.vertices], dtype=np.float32) # (N, 3) Blender coords (X, -glTF_Z, glTF_Y)

# Build adjacency from edges + welded coords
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

# Identify target components by their world bounding box (Blender Z = glTF Y, Blender Y = -glTF Z)
part_id_per_v = np.zeros(n_v, dtype=np.uint8)
for r in uniq_roots:
    m = roots == r
    cnt = int(m.sum())
    if cnt < 100:
        continue
    p = co[m]
    zmin, zmax = float(p[:,2].min()), float(p[:,2].max())
    ymin, ymax = float(p[:,1].min()), float(p[:,1].max())
    if zmin > 0.03 and zmax > 0.65:
        part_id_per_v[m] = 1 # crown
        print(f"Crown CC: verts={cnt}, Z=[{zmin:.3f},{zmax:.3f}]")
    elif -0.62 < zmin < -0.55 and -0.38 < zmax < -0.32 and cnt > 1500:
        part_id_per_v[m] = 2 # collar
        print(f"Collar CC: verts={cnt}, Z=[{zmin:.3f},{zmax:.3f}]")
    elif -0.31 < zmin < -0.27 and -0.16 < zmax < -0.12 and 200 < cnt < 400:
        if ymin < 75.3:
            part_id_per_v[m] = 3 # paddle_R (glTF Z ~ -75.02 -> Blender Y ~ +75.02)
            print(f"Paddle_R CC: verts={cnt}, Y=[{ymin:.3f},{ymax:.3f}], Z=[{zmin:.3f},{zmax:.3f}]")
        else:
            part_id_per_v[m] = 4 # paddle_L (glTF Z ~ -75.78 -> Blender Y ~ +75.78)
            print(f"Paddle_L CC: verts={cnt}, Y=[{ymin:.3f},{ymax:.3f}], Z=[{zmin:.3f},{zmax:.3f}]")
    elif -0.02 < zmin < 0.01 and 0.03 < zmax < 0.06 and 300 < cnt < 700:
        part_id_per_v[m] = 5 # bead_band
        print(f"BeadBand CC: verts={cnt}, Z=[{zmin:.3f},{zmax:.3f}]")

# Encode part_id as vertex color (float attribute) so Cycles Emit bake writes exact mask!
vcol = mesh.color_attributes.new(name="PartMask", type='FLOAT_COLOR', domain='CORNER')
part_colors = {
    0: (0.0, 0.0, 0.0, 1.0),
    1: (1.0, 0.0, 0.0, 1.0), # R = crown
    2: (0.0, 1.0, 0.0, 1.0), # G = collar
    3: (0.0, 0.0, 1.0, 1.0), # B = paddle_R
    4: (1.0, 1.0, 0.0, 1.0), # R+G = paddle_L
    5: (0.0, 1.0, 1.0, 1.0), # G+B = bead_band
}
for poly in mesh.polygons:
    pid = int(part_id_per_v[poly.vertices[0]])
    c = part_colors[pid]
    for li in poly.loop_indices:
        vcol.data[li].color = c

# Bake 1: PartMask at 2048x2048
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

# Blender pixels are bottom-to-top (v=0 at bottom); flip vertically to match PIL top-to-bottom (v=0 at top in glTF!)
px_m = np.array(img_mask.pixels[:], dtype=np.float32).reshape(S, S, 4)[::-1, :, :3]
# Decode back to uint8 part id
pid_map = np.zeros((S, S), dtype=np.uint8)
r, g, b = px_m[:,:,0], px_m[:,:,1], px_m[:,:,2]
pid_map[(r > 0.5) & (g < 0.5) & (b < 0.5)] = 1
pid_map[(r < 0.5) & (g > 0.5) & (b < 0.5)] = 2
pid_map[(r < 0.5) & (g < 0.5) & (b > 0.5)] = 3
pid_map[(r > 0.5) & (g > 0.5) & (b < 0.5)] = 4
pid_map[(r < 0.5) & (g > 0.5) & (b > 0.5)] = 5
np.save("/dev/shm/tmp-q3/king1-bake/king1_part_uv0.npy", pid_map)
for k, nm in [(1,"crown"),(2,"collar"),(3,"paddle_R"),(4,"paddle_L"),(5,"bead_band")]:
    print(f"Baked mask {nm:10s}: {int((pid_map==k).sum())} px")

# Bake 2: World position (Blender coords: X, -glTF_Z, glTF_Y) normalized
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
np.save("/dev/shm/tmp-q3/king1-bake/king1_pos_uv0.npy", world_pos.astype(np.float32))
print("Saved king1_part_uv0.npy and king1_pos_uv0.npy")
