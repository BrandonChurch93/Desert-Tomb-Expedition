"""Places the hall's near end wall (part end_wall_south) in the tree. Run from the repo's root:

  python3 pipeline/blender/gallery_hall/place_end_wall_south.py PACKS_DIR OUT.glb TRIANGLES
  node tools/gallery-architecture-inventory.mjs --write        (re-derives manifest.json from the files)

PACKS_DIR holds pack_0..3.png as write_end_wall_south_light.py wrote them; OUT.glb is the wall as
make_end_wall_south.py wrote it; TRIANGLES its triangle count (54 with the hood, 50 without).

It copies the glb and the four sheets into public/assets/gallery/architecture/, adds the part and its one placing to
placement.json (or sets the triangle count when they are there already), lists the glb in manifest.json when it is
not listed, and names the part in the three lists of src/world/gallery/architecture/loader.ts when it is not named
there. Run twice it changes nothing the second time. Looks only: no collision, layout or route file is touched.
Recipe: reports/gallery/q3-end-wall-south-RECIPE.md.
"""
import json, shutil, sys, collections

A = 'public/assets/gallery/architecture/'
packs, GLB, TRIS = sys.argv[1], sys.argv[2], int(sys.argv[3])
RECT = [0.55, 0.25, 0.30, 0.19168]
OD = collections.OrderedDict

shutil.copyfile(GLB, A + 'end_wall_south.glb')
for i in range(4):
    shutil.copyfile(f'{packs}/pack_{i}.png', A + f'lightmaps/pack_{i}.png')

p = A + 'placement.json'
d = json.load(open(p), object_pairs_hook=OD)
if 'end_wall_south' not in d['parts']:
    parts = OD()
    for k, v in d['parts'].items():
        parts[k] = v
        if k == 'end_wall':
            parts['end_wall_south'] = OD([('glb', 'end_wall_south.glb'), ('triangles', TRIS), ('maps', [1024, 2048]), ('wrap', True),
                                          ('mapsOf', 'wall_side'), ('lightmapChartM', [10.24, 6.5]), ('alpha', False)])
    d['parts'] = parts
d['parts']['end_wall_south']['triangles'] = TRIS
if not any(q['part'] == 'end_wall_south' for q in d['placements']):
    i = [n for n, q in enumerate(d['placements']) if q['part'] == 'end_wall']
    assert len(i) == 1
    d['placements'].insert(i[0] + 1, OD([('id', 'Gallery near end wall round the doorway from the key room'), ('part', 'end_wall_south'),
                                         ('position', [0, -3.5, -70.32]), ('turnYDeg', 180), ('lightmapRect', RECT)]))
open(p, 'w').write(json.dumps(d, indent=1))

m = A + 'manifest.json'
md = json.load(open(m), object_pairs_hook=OD)
if not any(f['path'].endswith('end_wall_south.glb') for f in md['files']):
    md['files'].append(OD([('path', A + 'end_wall_south.glb'), ('kind', 'model'), ('bytes', 0), ('sha256', '')]))
    open(m, 'w').write(json.dumps(md, indent=2) + '\n')

L = 'src/world/gallery/architecture/loader.ts'
s = open(L).read()
if 'end_wall_south' not in s:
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
print('placed: end_wall_south,', TRIS, 'triangles')
