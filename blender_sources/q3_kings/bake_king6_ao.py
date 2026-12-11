import bpy

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath='/dev/shm/q3-kings/public/assets/gallery/kings/king6/king6.glb')
obj = [o for o in bpy.data.objects if o.type == 'MESH'][0]
bpy.context.view_layer.objects.active = obj
obj.select_set(True)
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

# Print Z range of non-gold crown blocks by checking vertex Z distribution near top
zs = sorted(v.co.z for v in obj.data.vertices)
print(f"King6 Z min={zs[0]:.3f}, p90={zs[int(len(zs)*0.9)]:.3f}, max={zs[-1]:.3f}")

scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = 24
scene.cycles.use_denoising = False
scene.render.bake.margin = 8
scene.render.bake.use_clear = True

# Active UV = UVMap
obj.data.uv_layers.active = obj.data.uv_layers['UVMap']

# Material with Ambient Occlusion node -> Emission for clean fast AO bake
mat = bpy.data.materials.new('bake_ao')
mat.use_nodes = True
nt = mat.node_tree
nt.nodes.clear()
out = nt.nodes.new('ShaderNodeOutputMaterial')
emit = nt.nodes.new('ShaderNodeEmission')
ao = nt.nodes.new('ShaderNodeAmbientOcclusion')
ao.samples = 16
ao.inputs['Distance'].default_value = 0.35
tex = nt.nodes.new('ShaderNodeTexImage')
img_ao = bpy.data.images.new('king6_ao', width=1024, height=1024, alpha=False)
tex.image = img_ao
nt.links.new(ao.outputs['AO'], emit.inputs['Color'])
nt.links.new(emit.outputs['Emission'], out.inputs['Surface'])
nt.nodes.active = tex
obj.data.materials.clear()
obj.data.materials.append(mat)

bpy.ops.object.bake(type='EMIT')
img_ao.filepath_raw = '/dev/shm/tmp-q3/king6-bake/king6_ao_bake.png'
img_ao.file_format = 'PNG'
img_ao.save()
print("Saved king6_ao_bake.png")

# Bake normalized Z height (Z in [-2.8, 0.7] -> [0, 1]) so we have exact pixel-level mask of the stepped crown (Z > 0.14)
nt.nodes.clear()
out = nt.nodes.new('ShaderNodeOutputMaterial')
emit = nt.nodes.new('ShaderNodeEmission')
geom = nt.nodes.new('ShaderNodeNewGeometry')
sep = nt.nodes.new('ShaderNodeSeparateXYZ')
mr = nt.nodes.new('ShaderNodeMapRange')
mr.inputs['From Min'].default_value = -2.8
mr.inputs['From Max'].default_value = 0.7
mr.inputs['To Min'].default_value = 0.0
mr.inputs['To Max'].default_value = 1.0
tex2 = nt.nodes.new('ShaderNodeTexImage')
img_z = bpy.data.images.new('king6_z', width=1024, height=1024, alpha=False)
tex2.image = img_z
nt.links.new(geom.outputs['Position'], sep.inputs['Vector'])
nt.links.new(sep.outputs['Z'], mr.inputs['Value'])
nt.links.new(mr.outputs['Result'], emit.inputs['Color'])
nt.links.new(emit.outputs['Emission'], out.inputs['Surface'])
nt.nodes.active = tex2

bpy.ops.object.bake(type='EMIT')
img_z.filepath_raw = '/dev/shm/tmp-q3/king6-bake/king6_z_bake.png'
img_z.file_format = 'PNG'
img_z.save()
print("Saved king6_z_bake.png")
