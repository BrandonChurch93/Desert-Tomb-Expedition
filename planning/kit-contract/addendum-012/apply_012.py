#!/usr/bin/env python3
"""Apply addendum 012 to a clone of the Swamp's repo. Usage: apply_012.py <repo folder> "<clock> MT"
Writes world/layout.json (the eighth pass), its copy under planning/, the readable paper's one new line, and in
config/showcase.json: the two pins and three sentences of the layout, `noStop` and `noStopNote` under
units.boardwalk.build, and the view `causeway.head` right after `causeway.test`. It also puts the two changed
entries into their copies in kit/sheets/boardwalk.md. It does not write the addendum or the README line: the maker does."""
import hashlib, json, pathlib, subprocess, sys

repo = pathlib.Path(sys.argv[1])
clock = sys.argv[2]
here = pathlib.Path(__file__).parent
OLD = 'e8e0585ee1658e79ab30d245daf21c943840ee67616d29458597fdae805c80b2'
BRANCH = 'Fallen branch across the planks'
PLANK = 'Loose plank standing on end at the break'
lay = repo / 'world/layout.json'
cop = repo / 'planning/Swamp Temple Expedition - World Layout.json'
old_raw = lay.read_bytes()
assert cop.read_bytes() == old_raw, 'the copy under planning/ is not the layout'
old = hashlib.sha256(old_raw).hexdigest()
assert old == OLD, old
OLD_L = json.loads(old_raw.decode('utf-8'))

subprocess.run([sys.executable, str(here / 'patch_012.py'), str(lay), str(lay), clock], check=True)
new_raw = lay.read_bytes()
cop.write_bytes(new_raw)
new = hashlib.sha256(new_raw).hexdigest()
L = json.loads(new_raw.decode('utf-8'))

def swap(t, a, b):
    assert t.count(a) == 1, (t.count(a), a)
    return t.replace(a, b)

def after_line(t, start, new_lines):
    """Insert new_lines after the one line that starts with `start` (indent and all)."""
    rows = t.split('\n')
    at = [i for i, s in enumerate(rows) if s.startswith(start)]
    assert len(at) == 1, (start, at)
    return '\n'.join(rows[:at[0] + 1] + new_lines + rows[at[0] + 1:]), at[0] + 1

# ---- the config
cfg = repo / 'config/showcase.json'
t = cfg.read_text(encoding='utf-8')
C0 = json.loads(t)
assert t.count(old) == 2, t.count(old)
t = t.replace(old, new)
t = swap(
    t,
    '(the seventh pass, addendum 009, Dec 3, 2026, 2:38 PM MT: ',
    '(the eighth pass, addendum 012, Dec 3, 2026, ' + clock + ': the fallen branch laid where S02 has it, 1.13 m long on the deck at the broken end, no path point, line or camera changed; before it the seventh pass, addendum 009, Dec 3, 2026, 2:38 PM MT: '
)
t = swap(
    t,
    'the seventh pass is the manager\'s (addendum 009, Dec 3, 2026)"',
    'the seventh pass is the manager\'s (addendum 009, Dec 3, 2026); the eighth pass is the manager\'s (addendum 012, Dec 3, 2026)"'
)
t = swap(
    t,
    'its sixth pass, Dec 3, 2026, and its seventh pass, Dec 3, 2026)',
    'its sixth pass, Dec 3, 2026, its seventh pass, Dec 3, 2026, and its eighth pass, Dec 3, 2026)'
)

# units.boardwalk.build: the branch stops no body. The key is new in this unit; it goes after `fallsNote`, where the landing has it.
assert 'noStop' not in C0['units']['boardwalk']['build'], 'the boardwalk already has a noStop'
NOTE = (
    'Things of the layout that are drawn and do not stop the body. One, by the manager\'s order (addendum 012, rule 2): '
    '"' + BRANCH + '". It lies on the deck at the broken end and is 0.12 m thick, under walk.build.stepRiseM, so on the deck it stops nobody. '
    'Left to stop, it turned aside a walker who came back up the way down: up to 0.24 m aside and 0.6 s more '
    '(MEASURED by the manager, by the walk\'s own code, Dec 3, 2026). '
    'It stays drawn where the layout has it.'
)
t, _ = after_line(t, '        "fallsNote": "Floors a fall ends on (src/walk/HANDING-IN.md, 4:', [
    '        "noStop": [',
    '          ' + json.dumps(BRANCH, ensure_ascii=False),
    '        ],',
    '        "noStopNote": ' + json.dumps(NOTE, ensure_ascii=False) + ',',
])

# views: the close view of a causeway head, right after causeway.test. The words are the manager's, as mailed.
HEAD = [
    ('unit', 'causeway'),
    ('camera', 'at walk.eyeHeightM over the floor, at a place where the walker can stand, in front of the head made from T-G and no further than 2.5 m from its face, looking at the face'),
    ('fovDegrees', 'formats.captureFovDegrees'),
    ('tier', 'film'),
    ('format', 'formats.sceneStill'),
    ('beside', 'none'),
    ('lookTargets', ['S04', 'T-G']),
    ('note', 'The close still of the hero\'s early test (kit/03-METHOD.md, Hero things; kit/08-BUILD-ORDER.md, Phase 3): the walker comes close to the heads on the causeway, and causeway.test, the camera of S04, stands further off. It stands at no picture\'s camera (beside is "none"): S04 is read for the look of the place and of the head in it, T-G for the head, neither for the camera. Every critic but R1 judges it; R1 keeps the head\'s compare still. The builder places the view and records the place, the state and the tick in kit/PROGRESS.md under Decisions made by the Builder. While a stand-in stands in its frame, quality-bar rule 35 holds its score, and the faults listed on the head and its roots are what the early test reads. It is not a frame of Review stop 1; at a later review stop that shows the causeway it is shown beside its look targets. The manager\'s call (Dec 3, 2026; addendum 012).'),
]
assert 'causeway.head' not in C0['views'] and len(C0['views']) == 19, len(C0['views'])
rows = t.split('\n')
at = [i for i, s in enumerate(rows) if s == '    "causeway.test": {']
assert len(at) == 1, at
end = at[0]
while rows[end] != '    },': end += 1
assert end - at[0] == 4, (at, end)   # unit, camera, beside, and the closing line
block = ['    "causeway.head": {']
for k, (key, val) in enumerate(HEAD):
    tail = ',' if k < len(HEAD) - 1 else ''
    if isinstance(val, list):
        block += ['      ' + json.dumps(key) + ': ['] + ['        ' + json.dumps(v) + (',' if j < len(val) - 1 else '') for j, v in enumerate(val)] + ['      ]' + tail]
    else:
        block.append('      ' + json.dumps(key) + ': ' + json.dumps(val, ensure_ascii=False) + tail)
block.append('    },')
rows[end + 1:end + 1] = block
t = '\n'.join(rows)

# proofs on the config: it loads, and nothing but what is named above differs
C1 = json.loads(t)
keys = list(C1['views'])
assert len(keys) == 20 and keys[keys.index('causeway.test') + 1] == 'causeway.head', keys
assert C1['views']['causeway.head'] == dict(HEAD) and list(C1['views']['causeway.head']) == [k for k, _ in HEAD]
bk = list(C1['units']['boardwalk']['build'])
assert bk[bk.index('fallsNote') + 1:bk.index('fallsNote') + 3] == ['noStop', 'noStopNote'], bk
assert C1['units']['boardwalk']['build']['noStop'] == [BRANCH]
assert C1['units']['landing']['build']['noStop'] == [] and C1['units']['landing']['build']['noStopNote'] == C0['units']['landing']['build']['noStopNote']
back = json.loads(t)
del back['views']['causeway.head'], back['units']['boardwalk']['build']['noStop'], back['units']['boardwalk']['build']['noStopNote']
back['world']['layout']['sha256'] = C0['world']['layout']['sha256']
back['world']['stillOpenNote'] = C0['world']['stillOpenNote']
lp = [k for k, s in enumerate(back['settled']) if s['id'] == 'layout']
assert len(lp) == 1
back['settled'][lp[0]] = C0['settled'][lp[0]]
assert back == C0, 'the config differs in more than the named keys'
cfg.write_text(t, encoding='utf-8')

# ---- the readable paper: the one line of the pass, after the seventh
line = L['rulings']['changed'][-1]
md = repo / 'planning/Swamp Temple Expedition - World Layout.md'
m = md.read_text(encoding='utf-8').split('\n')
at = [i for i, s in enumerate(m) if s.startswith('- Seventh pass, Dec 3, 2026, 2:38 PM MT:')]
assert len(at) == 1, at
m.insert(at[0] + 1, '- ' + line + ' The rest of this paper and the drawn map are not re-made for it: where either differs from `world/layout.json`, the file holds.')
md.write_text('\n'.join(m), encoding='utf-8')

# ---- the unit's sheet: its copies of the two entries, each on its own line
def entry(Lx, name):
    return [s for s in [a for a in Lx['areas'] if a['id'] == '2'][0]['solids'] if s['name'] == name][0]
sh = repo / 'kit/sheets/boardwalk.md'
s = sh.read_text(encoding='utf-8')
for name in (BRANCH, PLANK):
    a = json.dumps(entry(OLD_L, name), ensure_ascii=False)
    b = json.dumps(entry(L, name), ensure_ascii=False)
    assert s.count('\n' + a + '\n') == 1, (name, s.count(a))
    s = s.replace('\n' + a + '\n', '\n' + b + '\n')
sh.write_text(s, encoding='utf-8')

print('old', old)
print('new', new)
