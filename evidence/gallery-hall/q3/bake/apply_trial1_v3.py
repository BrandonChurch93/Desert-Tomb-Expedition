"""Trial 1 of the hall (quality3/hall): the near end wall. Applies the ONE change to the tree; `git checkout -- <files>`
plus removing end_wall_south.glb takes it back. Run from the checkout:

  python3 out/work/q3/bake/apply_trial1_v3.py PACKS_DIR WALL.glb TRIANGLES      (PACKS_DIR holds pack_0..3.png written by apply_south.py)
then  node tools/gallery-architecture-inventory.mjs --write   (re-derives manifest.json from the files)
"""
import json, shutil, sys, collections
A = 'public/assets/gallery/architecture/'
packs = sys.argv[1]
GLB = sys.argv[2]; TRIS = int(sys.argv[3])
RECT = [0.55, 0.25, 0.30, 0.19168]

shutil.copyfile(GLB, A + 'end_wall_south.glb')
for i in range(4):
    shutil.copyfile(f'{packs}/pack_{i}.png', A + f'lightmaps/pack_{i}.png')

p = A + 'placement.json'
d = json.load(open(p), object_pairs_hook=collections.OrderedDict)
assert 'end_wall_south' not in d['parts']
parts = collections.OrderedDict()
for k, v in d['parts'].items():
    parts[k] = v
    if k == 'end_wall':
        parts['end_wall_south'] = collections.OrderedDict([('glb', 'end_wall_south.glb'), ('triangles', TRIS), ('maps', [1024, 2048]), ('wrap', True),
                                                           ('mapsOf', 'wall_side'), ('lightmapChartM', [10.24, 6.5]), ('alpha', False)])
d['parts'] = parts
i = [n for n, q in enumerate(d['placements']) if q['part'] == 'end_wall']; assert len(i) == 1
d['placements'].insert(i[0] + 1, collections.OrderedDict([('id', 'Gallery near end wall round the doorway from the key room'), ('part', 'end_wall_south'),
                                                          ('position', [0, -3.5, -70.32]), ('turnYDeg', 180), ('lightmapRect', RECT)]))
open(p, 'w').write(json.dumps(d, indent=1))

m = A + 'manifest.json'
md = json.load(open(m), object_pairs_hook=collections.OrderedDict)
if not any(f['path'].endswith('end_wall_south.glb') for f in md['files']):
    md['files'].append(collections.OrderedDict([('path', A + 'end_wall_south.glb'), ('kind', 'model'), ('bytes', 0), ('sha256', '')]))
    open(m, 'w').write(json.dumps(md, indent=2) + '\n')

L = 'src/world/gallery/architecture/loader.ts'
s = open(L).read()
edits = [
    ("  end_wall: 'gallery.painted-side-walls-of-the-gallery',\n",
     "  end_wall: 'gallery.painted-side-walls-of-the-gallery',\n  end_wall_south: 'gallery.painted-side-walls-of-the-gallery',\n"),
    ("if (partName === 'wall_side' || partName === 'end_wall' || partName === 'floor') {",
     "if (partName === 'wall_side' || partName === 'end_wall' || partName === 'end_wall_south' || partName === 'floor') {"),
    ("} else if (partName === 'beam' || partName === 'wall_side' || partName === 'end_wall' || partName === 'pillar') {",
     "} else if (\n        partName === 'beam' ||\n        partName === 'wall_side' ||\n        partName === 'end_wall' ||\n        partName === 'end_wall_south' ||\n        partName === 'pillar'\n      ) {"),
]
for a, b in edits:
    assert s.count(a) == 1, a
    s = s.replace(a, b)
open(L, 'w').write(s)
print('applied')
