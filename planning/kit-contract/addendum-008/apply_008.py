#!/usr/bin/env python3
"""Apply the sixth pass to a clone of the Swamp's repo. Usage: apply_008.py <repo folder> "<clock> MT"
Writes world/layout.json, its copy under planning/, the readable paper's one new line, and the pins and words of config/showcase.json."""
import hashlib, json, pathlib, subprocess, sys
repo = pathlib.Path(sys.argv[1]); clock = sys.argv[2]
here = pathlib.Path(__file__).parent
lay = repo/'world/layout.json'; cop = repo/'planning/Swamp Temple Expedition - World Layout.json'
old_raw = lay.read_bytes(); assert cop.read_bytes() == old_raw, 'the copy under planning/ is not the layout'
old = hashlib.sha256(old_raw).hexdigest()
assert old == 'c5b363922946313996c93cf0f810f841446f8588b9a05dddcf044e4d6f683486', old
subprocess.run([sys.executable, str(here/'patch_008.py'), str(lay), str(lay), clock], check=True)
new_raw = lay.read_bytes(); cop.write_bytes(new_raw)
new = hashlib.sha256(new_raw).hexdigest()
# the config: two pins, three sentences
cfg = repo/'config/showcase.json'; t = cfg.read_text(encoding='utf-8')
assert t.count(old) == 2, t.count(old)
t = t.replace(old, new)
def swap(t, a, b):
    assert t.count(a) == 1, (t.count(a), a); return t.replace(a, b)
t = swap(t, '(the fifth pass, 1:20 AM MT, Dec 2, 2026, patched to 1:33 AM MT: ',
         '(the sixth pass, addendum 008, Dec 3, 2026, ' + clock + ': lines and solids outside the temple re-laid clear of one another, the way in 138.8 m where it read 138.9 m, no time of the walk changed; before it the fifth pass, 1:20 AM MT, Dec 2, 2026, patched to 1:33 AM MT: ')
t = swap(t, 'the fifth pass is the manager\'s ruling (Dec 2, 2026)"', 'the fifth pass is the manager\'s ruling (Dec 2, 2026); the sixth pass is the manager\'s (addendum 008, Dec 3, 2026)"')
t = swap(t, '(the manager\'s rulings, Dec 1, 2026, and its fifth pass, Dec 2, 2026)', '(the manager\'s rulings, Dec 1, 2026, its fifth pass, Dec 2, 2026, and its sixth pass, Dec 3, 2026)')
# the measured walk: the way in reads 138.8 to one decimal (138.842 m; it was 138.850 m). The whole on foot stays 211.5 (211.48 m).
t = swap(t, '"wayInM": 138.9,', '"wayInM": 138.8,')
json.loads(t); cfg.write_text(t, encoding='utf-8')
# the readable paper: the one line of the pass, after the fifth
L = json.loads(new_raw.decode('utf-8')); line = L['rulings']['changed'][-1]
md = repo/'planning/Swamp Temple Expedition - World Layout.md'; m = md.read_text(encoding='utf-8').split('\n')
at = [i for i, s in enumerate(m) if s.startswith('- Fifth pass, Dec 2, 2026, 1:20 AM MT:')]; assert len(at) == 1, at
m.insert(at[0]+1, '- ' + line + ' The rest of this paper and the drawn map are not re-made for it: where either differs from `world/layout.json`, the file holds.')
md.write_text('\n'.join(m), encoding='utf-8')
print('old', old); print('new', new)
