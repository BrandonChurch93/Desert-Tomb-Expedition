# Joins the two build records (out/work/pillars_treasury/*.record.json) into public/assets/pillars_treasury/manifest.json.
# Plain Python, no bpy. Run after build_hall.py and build_treasury.py: python3 pipeline/blender/pillars_treasury/write_manifest.py
import json, os, hashlib
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..'))
OUT = os.path.join(ROOT, 'public', 'assets', 'pillars_treasury'); WORK = os.path.join(ROOT, 'out', 'work', 'pillars_treasury')
assets = []
for name in ('hall_pillars', 'treasury'):
    rec = json.load(open(os.path.join(WORK, name + '.record.json')))
    for f in [rec['glb']] + list(rec['textures'].values()):                # the record must match the files as they lie
        p = os.path.join(OUT, f['file']); assert os.path.getsize(p) == f['bytes'], p
        assert hashlib.sha256(open(p, 'rb').read()).hexdigest() == f['sha256'], p
    assets.append(rec)
man = {
    'unit': 'pillars_treasury', 'round': 1, 'state': 'in work',
    'builtWith': 'headless Blender 4.5.17 (bpy + numpy), pipeline/blender/pillars_treasury/',
    'approvedPictures': ['references/approved/Desert Tomb Expedition - SR1 04 Hall of Pillars - 2720x1530.png',
                         'references/approved/Desert Tomb Expedition - SR2 05 Treasury - 2720x1530.png'],
    'emissive': False,
    'totals': {'triangles': sum(a['triangles'] for a in assets), 'drawCalls': sum(a['drawCalls'] for a in assets),
               'glbMb': round(sum(a['glb']['bytes'] for a in assets) / 1e6, 3),
               'textureMb': round(sum(a['textureMb'] for a in assets), 3)},
    'assets': assets,
}
json.dump(man, open(os.path.join(OUT, 'manifest.json'), 'w'), indent=1); open(os.path.join(OUT, 'manifest.json'), 'a').write('\n')
print(json.dumps(man['totals']))
