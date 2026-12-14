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
    if rel.startswith('king1/'):
        return "King 1's baked light" if rel.endswith('.png') else "King 1's baked light, notes"
    return 'placement' if rel == 'placement.json' else 'other'


def king_sheets():
    """king1/sheets.json: the list of King 1's own sheets (one a torch whose reach covers him), for the loader."""
    kd = os.path.join(ROOT, 'king1')
    if not os.path.isdir(kd):
        return
    rows = []
    for n in sorted(os.listdir(kd)):
        if n.startswith('fires_') and n.endswith('.json'):
            j = json.load(open(os.path.join(kd, n)))
            rows.append({'file': n[:-5] + '.png', 'fireId': j['fireId'], 'torchIndex': j['fireIndex'], 'range': j['range'],
                         'distanceToKingM': j.get('distanceToKingM')})
    if rows:
        rows.sort(key=lambda r: r['torchIndex'])
        j0 = json.load(open(os.path.join(kd, rows[0]['file'][:-4] + '.json')))
        json.dump({'what': "King 1's own baked light, one sheet a torch whose reach covers him, in the first bay's form (rgbm_pow4, his second UV set).",
                   'target': 'king_left1', 'model': j0.get('model'), 'modelVertices': j0.get('modelVertices'), 'modelSha256': j0.get('modelSha256'), 'uv2Sha256': j0.get('uv2Sha256'), 'encoding': 'rgbm_pow4', 'power': 4, 'width': j0['width'], 'height': j0['height'],
                   'sheets': rows}, open(os.path.join(kd, 'sheets.json'), 'w'), indent=1)
        print('king 1 sheets:', [r['fireId'] for r in rows])


def main():
    king_sheets()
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
