"""Writes public/assets/gallery/architecture/manifest.json: every file of the hall with its bytes and sha256.

  python3 pipeline/blender/gallery/architecture/make_manifest.py
"""
import hashlib, json, os, sys
sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..', '..'))
ROOT = os.path.join(REPO, 'public', 'assets', 'gallery', 'architecture')


def kind(rel):
    if rel.endswith('.glb'):
        return 'model'
    if rel.startswith('maps/'):
        return 'map ' + rel.rsplit('_', 1)[-1].split('.')[0]
    if rel.startswith('lightmaps/'):
        return 'baked light' if rel.endswith('.png') else 'baked light index'
    return 'placement' if rel == 'placement.json' else 'other'


def main():
    files = []
    for d, _, names in os.walk(ROOT):
        for n in sorted(names):
            p = os.path.join(d, n); rel = os.path.relpath(p, ROOT).replace(os.sep, '/')
            if rel == 'manifest.json':
                continue
            files.append({'path': 'public/assets/gallery/architecture/' + rel, 'kind': kind(rel), 'bytes': os.path.getsize(p),
                          'sha256': hashlib.sha256(open(p, 'rb').read()).hexdigest()})
    files.sort(key=lambda f: f['path'])
    pl = json.load(open(os.path.join(ROOT, 'placement.json')))
    tris = sum(pl['parts'][p['part']]['triangles'] for p in pl['placements'])
    out = {'unit': 'gallery', 'what': 'The hall of Area 7 without its figures: in work', 'route': 'mesh (torches: mesh-with-fire)',
           'madeBy': 'pipeline/blender/gallery/architecture/', 'placings': len(pl['placements']), 'triangles': tris,
           'bytes': sum(f['bytes'] for f in files), 'files': files}
    json.dump(out, open(os.path.join(ROOT, 'manifest.json'), 'w'), indent=1)
    print('manifest:', len(files), 'files,', out['bytes'], 'bytes,', tris, 'triangles')


if __name__ == '__main__':
    main()
