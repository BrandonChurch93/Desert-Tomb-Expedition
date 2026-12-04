#!/usr/bin/env python3
"""Apply addendum 014 to a clone of the Swamp's repo. Usage: apply_014.py <repo folder> "<clock> MT"
Writes world/layout.json (the ninth pass, by patch_014.py: four things), its copy under planning/, the readable paper's
one new line, and in config/showcase.json three keys: world.layout.sha256, the entry `layout` of `settled` (its `point`
and its `from`) and world.stillOpenNote. `differences` stays 9 in the layout and in the config (the manager's ruling,
mail of 6:48 PM MT, Dec 3, 2026). No file under kit/sheets/ holds a copy of the fire, of "Right wall, upper, near" or of
"Roots sprawling over the floor on the path" and its old note: the script looks, and stops if one does. It does not write the addendum or the README line: the maker does."""
import hashlib, json, pathlib, re, subprocess, sys

if len(sys.argv) != 3:
    sys.exit('usage: apply_014.py <repo folder> "<clock> MT"')
repo = pathlib.Path(sys.argv[1])
clock = sys.argv[2]
assert re.fullmatch(r'(1[0-2]|[1-9]):[0-5][0-9] (AM|PM) MT', clock), 'the clock must read like "7:05 PM MT": ' + repr(clock)
here = pathlib.Path(__file__).parent
OLD = '1959033dc7b6598519ec6a1bdcec058c0dc2aa3191c8ed32534227dc8bf15684'   # the layout of the eighth pass, as landed at 31e5c49
FIRE, NEAR = 'Gap high in the right wall', 'Right wall, upper, near'
FLOOR = 'Roots sprawling over the floor on the path'
lay = repo / 'world/layout.json'
cop = repo / 'planning/Swamp Temple Expedition - World Layout.json'
old_raw = lay.read_bytes()
assert cop.read_bytes() == old_raw, 'the copy under planning/ is not the layout'
old = hashlib.sha256(old_raw).hexdigest()
assert old == OLD, 'world/layout.json is not the layout of the eighth pass: ' + old
OLD_L = json.loads(old_raw.decode('utf-8'))

# ---- before anything is written: no copy of a changed entry in the kit's sheets
sheets = sorted((repo / 'kit/sheets').glob('*.md'))
assert sheets, 'no file under kit/sheets/'
a6 = [a for a in OLD_L['areas'] if a['id'] == '6'][0]
old_fire = [f for f in a6['fires'] if f['name'] == FIRE][0]
old_near = [s for s in a6['solids'] if s['name'] == NEAR][0]
old_floor = [s for s in a6['solids'] if s['name'] == FLOOR]
assert len(old_floor) == 1 and old_floor[0]['note'], old_floor
old_floor = old_floor[0]
for sh in sheets:
    s = sh.read_text(encoding='utf-8')
    for w in (FIRE, NEAR, old_fire['note'], json.dumps(old_fire['p']), FLOOR, old_floor['note']):
        assert w not in s, 'a sheet holds a copy that this script does not know: %s: %s' % (sh.name, w[:60])

subprocess.run([sys.executable, str(here / 'patch_014.py'), str(lay), str(lay), clock], check=True)
new_raw = lay.read_bytes()
cop.write_bytes(new_raw)
new = hashlib.sha256(new_raw).hexdigest()
L = json.loads(new_raw.decode('utf-8'))


def swap(t, a, b):
    assert t.count(a) == 1, (t.count(a), a)
    return t.replace(a, b)


# ---- the config
cfg = repo / 'config/showcase.json'
t = cfg.read_text(encoding='utf-8')
C0 = json.loads(t)
assert t.count(old) == 2, t.count(old)
t = t.replace(old, new)
t = swap(
    t,
    '(the eighth pass, addendum 012, Dec 3, 2026, 6:31 PM MT: ',
    '(the ninth pass, addendum 014, Dec 3, 2026, ' + clock + ': in the hall of roots the fire of the gap high in the right wall set at the void of the same name, '
    'its bright patch about 0.9 m long near (0.35, 0, -16.95), the slot over it no opening, the box of the roots over the floor a start by its note, '
    'no box, path point, line or camera changed; before it the eighth pass, addendum 012, Dec 3, 2026, 6:31 PM MT: '
)
t = swap(
    t,
    'the eighth pass is the manager\'s (addendum 012, Dec 3, 2026)"',
    'the eighth pass is the manager\'s (addendum 012, Dec 3, 2026); the ninth pass is the manager\'s (addendum 014, Dec 3, 2026)"'
)
t = swap(
    t,
    'its seventh pass, Dec 3, 2026, and its eighth pass, Dec 3, 2026)',
    'its seventh pass, Dec 3, 2026, its eighth pass, Dec 3, 2026, and its ninth pass, Dec 3, 2026)'
)
assert C0['world']['layout']['differences'] == 9 and len(OLD_L['differences']) == 9 and L['differences'] == OLD_L['differences']
assert t.count('), with nine differences."') == 1

# proofs on the config: it loads, and nothing but what is named above differs
C1 = json.loads(t)
back = json.loads(t)
back['world']['layout']['sha256'] = C0['world']['layout']['sha256']
back['world']['stillOpenNote'] = C0['world']['stillOpenNote']
lp = [k for k, s in enumerate(back['settled']) if s['id'] == 'layout']
assert len(lp) == 1
assert sorted(k for k in back['settled'][lp[0]] if back['settled'][lp[0]][k] != C0['settled'][lp[0]][k]) == ['from', 'point']
back['settled'][lp[0]] = C0['settled'][lp[0]]
assert back == C0, 'the config differs in more than the named keys'
assert C1['world']['layout']['sha256'] == new and C1['world']['layout']['differences'] == 9
assert len(t.split('\n')) == len(cfg.read_text(encoding='utf-8').split('\n')), 'the config has another count of lines'
cfg.write_text(t, encoding='utf-8')

# ---- the readable paper: the one line of the pass, after the eighth
line = L['rulings']['changed'][-1]
md = repo / 'planning/Swamp Temple Expedition - World Layout.md'
m = md.read_text(encoding='utf-8').split('\n')
at = [i for i, s in enumerate(m) if s.startswith('- Eighth pass, Dec 3, 2026, 6:31 PM MT:')]
assert len(at) == 1, at
m.insert(at[0] + 1, '- ' + line + ' The rest of this paper and the drawn map are not re-made for it: where either differs from `world/layout.json`, the file holds.')
md.write_text('\n'.join(m), encoding='utf-8')

print('old', old)
print('new', new)
print('world.layout.differences', C1['world']['layout']['differences'], '(as it was)')
