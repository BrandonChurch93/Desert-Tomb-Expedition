#!/usr/bin/env python3
"""Apply the seventh pass to a clone of the Swamp's repo. Usage: apply_009.py <repo folder> "<clock> MT"
Writes world/layout.json, its copy under planning/, the readable paper's one new line, and the pins and words of config/showcase.json."""
import hashlib, json, pathlib, subprocess, sys

repo = pathlib.Path(sys.argv[1])
clock = sys.argv[2]
here = pathlib.Path(__file__).parent
lay = repo / 'world/layout.json'
cop = repo / 'planning/Swamp Temple Expedition - World Layout.json'
old_raw = lay.read_bytes()
assert cop.read_bytes() == old_raw, 'the copy under planning/ is not the layout'
old = hashlib.sha256(old_raw).hexdigest()
assert old == 'f3d2ae1c8a434e3800b48ea43465bf571aa3e000d3309c4eb6180c9346be5e3b', old

subprocess.run([sys.executable, str(here / 'patch_009.py'), str(lay), str(lay), clock], check=True)
new_raw = lay.read_bytes()
cop.write_bytes(new_raw)
new = hashlib.sha256(new_raw).hexdigest()

# the config: two pins, three sentences
cfg = repo / 'config/showcase.json'
t = cfg.read_text(encoding='utf-8')
assert t.count(old) == 2, t.count(old)
t = t.replace(old, new)

def swap(t, a, b):
    assert t.count(a) == 1, (t.count(a), a)
    return t.replace(a, b)

t = swap(
    t,
    '(the sixth pass, addendum 008, Dec 3, 2026, 5:40 AM MT: ',
    '(the seventh pass, addendum 009, Dec 3, 2026, ' + clock + ': the wave re-laid from z 0.0 on the picture\'s order, webs 5.0 m wide, three flooded-room path points clear of walls and carved heads, landing arrival out to z 90 with boat and wake lines, no one-decimal walk figure changed; before it the sixth pass, addendum 008, Dec 3, 2026, 5:40 AM MT: '
)
t = swap(
    t,
    'the sixth pass is the manager\'s (addendum 008, Dec 3, 2026)"',
    'the sixth pass is the manager\'s (addendum 008, Dec 3, 2026); the seventh pass is the manager\'s (addendum 009, Dec 3, 2026)"'
)
t = swap(
    t,
    '(the manager\'s rulings, Dec 1, 2026, its fifth pass, Dec 2, 2026, and its sixth pass, Dec 3, 2026)',
    '(the manager\'s rulings, Dec 1, 2026, its fifth pass, Dec 2, 2026, its sixth pass, Dec 3, 2026, and its seventh pass, Dec 3, 2026)'
)
json.loads(t)
cfg.write_text(t, encoding='utf-8')

# the readable paper: the one line of the pass, after the sixth
L = json.loads(new_raw.decode('utf-8'))
line = L['rulings']['changed'][-1]
md = repo / 'planning/Swamp Temple Expedition - World Layout.md'
m = md.read_text(encoding='utf-8').split('\n')
at = [i for i, s in enumerate(m) if s.startswith('- Sixth pass, Dec 3, 2026, 5:40 AM MT:')]
assert len(at) == 1, at
m.insert(at[0] + 1, '- ' + line + ' The rest of this paper and the drawn map are not re-made for it: where either differs from `world/layout.json`, the file holds.')
md.write_text('\n'.join(m), encoding='utf-8')

print('old', old)
print('new', new)
