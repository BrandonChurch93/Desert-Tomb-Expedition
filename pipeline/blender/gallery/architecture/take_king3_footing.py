"""King 3's footing, taken from his own manifest on agent/king3-mpfb (by fetch), for the broken plinth at left 3.

  git fetch origin agent/king3-mpfb
  python3 pipeline/blender/gallery/architecture/take_king3_footing.py        # writes king3_footing.json here

extras.py reads king3_footing.json: the plane of both soles and the point of the spear's butt, in the world. The king
is another builder's and is not moved; nothing of his is copied into this branch but these numbers.
"""
import json, os, subprocess
HERE = os.path.dirname(os.path.abspath(__file__))
REF = os.environ.get('ARCH_KING3_REF', 'origin/agent/king3-mpfb')
commit = subprocess.check_output(['git', 'rev-parse', '--short', REF], cwd=HERE).decode().strip()
m = json.loads(subprocess.check_output(['git', 'show', f'{REF}:public/assets/gallery/kings/king3/manifest.json'], cwd=HERE))
f = m['footing']
out = {'from': f'public/assets/gallery/kings/king3/manifest.json, `footing`, agent/king3-mpfb at {commit}', 'commit': commit,
       'model_sha256': next(x['sha256'] for x in m['files'] if x['kind'] == 'model'),
       'placing': f['placing'], 'plane_of_both_soles_world': f['plane_of_both_soles']['world'],
       'largest_distance_from_plane_m': f['plane_of_both_soles']['model']['largest_distance_from_plane_m'],
       'spear_butt_world': f['spear_butt']['world']['point'],
       'soles_world': {k: {q: v['world'][q] for q in ('toe', 'heel', 'lowest_point', 'highest_point')} for k, v in f['soles'].items()}}
json.dump(out, open(os.path.join(HERE, 'king3_footing.json'), 'w'), indent=1)
print(json.dumps(out)[:600])
