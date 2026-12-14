"""Trial 2 of the hall (quality3/hall): the hood over the Key Room doorway. Applies the ONE change to the tree on top of
trial 1 (f1b2b3f4): the wall's glb with the over-door panel 0.075 m proud, its baked light, the triangle count.
`git checkout -- public/assets/gallery/architecture` takes it back. Run from the checkout:

  python3 out/work/q3/bake/apply_trial2.py PACKS_DIR WALL.glb TRIANGLES
then  node tools/gallery-architecture-inventory.mjs --write
"""
import json, shutil, sys, collections
A = 'public/assets/gallery/architecture/'
packs, GLB, TRIS = sys.argv[1], sys.argv[2], int(sys.argv[3])
shutil.copyfile(GLB, A + 'end_wall_south.glb')
for i in range(4):
    shutil.copyfile(f'{packs}/pack_{i}.png', A + f'lightmaps/pack_{i}.png')
p = A + 'placement.json'
d = json.load(open(p), object_pairs_hook=collections.OrderedDict)
assert d['parts']['end_wall_south']['triangles'] == 50
d['parts']['end_wall_south']['triangles'] = TRIS
open(p, 'w').write(json.dumps(d, indent=1))
print('applied')
