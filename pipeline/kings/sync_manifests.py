"""After polish_maps.py: write each changed map's size and sha256 back into its manifest.

Only the "bytes" and "sha256" of files that differ on disk are touched; layout is kept.
Run:  python3 pipeline/kings/sync_manifests.py
"""
import glob
import hashlib
import json
import os

MANIFESTS = ['public/assets/gallery/bay1/manifest.json'] + sorted(
    glob.glob('public/assets/gallery/kings/*/manifest.json'))


def entries(o):
    if isinstance(o, dict):
        if 'sha256' in o and 'path' in o:
            yield o
        for v in o.values():
            yield from entries(v)
    elif isinstance(o, list):
        for v in o:
            yield from entries(v)


for mp in MANIFESTS:
    text = open(mp).read()
    changed = 0
    for e in entries(json.loads(text)):
        if not os.path.exists(e['path']):
            continue
        data = open(e['path'], 'rb').read()
        sha = hashlib.sha256(data).hexdigest()
        if sha == e['sha256']:
            continue
        at = text.index(e['sha256'])
        if 'bytes' in e:
            old = f'"bytes": {e["bytes"]}'
            b = text.rfind(old, 0, at)
            if b < 0:
                b = text.index(old, at)
            text = text[:b] + f'"bytes": {len(data)}' + text[b + len(old):]
            at = text.index(e['sha256'])
        text = text[:at] + sha + text[at + 64:]
        changed += 1
    open(mp, 'w').write(text)
    print(mp, 'entries updated:', changed)
