#!/usr/bin/env python3
"""The eighth pass of the Swamp's world/layout.json (addendum 012).
Usage: patch_012.py <layout in> <layout out> "<clock> MT"
Loads the layout, proves it comes back byte for byte, applies the changes, writes the result the same way.
Two entries of area 2 change (the fallen branch: place, size, turn, note; the loose plank: note only) and one line
is added to rulings.changed. No path point, line, camera or other solid is touched: the script proves that too."""
import copy, json, sys

src, dst, clock = sys.argv[1], sys.argv[2], sys.argv[3]
raw = open(src, encoding='utf-8').read()
L = json.loads(raw)
assert json.dumps(L, indent=1, ensure_ascii=False) == raw, 'the layout does not come back byte for byte'
before = copy.deepcopy(L)

BRANCH = 'Fallen branch across the planks'
PLANK = 'Loose plank standing on end at the break'
CENTRE, SIZE, TURN = [-0.19, -0.64, 40.36], [1.13, 0.12, 0.12], 33.4

def area(i):
    return [a for a in L['areas'] if a['id'] == i][0]

def solid(i, name):
    f = [s for s in area(i)['solids'] if s['name'] == name]
    assert len(f) == 1, (i, name, len(f))
    return f[0]

# 1. The fallen branch: laid where picture 02 has it, on the deck at the broken end.
b = solid('2', BRANCH)
assert b['centre'] == [-0.2, -0.64, 41.3] and b['size'] == [3.0, 0.12, 0.12] and b['turn_y_deg'] == 20 and b['note'] == 'Picture 02.', b
b['centre'], b['size'], b['turn_y_deg'] = CENTRE, SIZE, TURN
b['note'] = (
    'Picture 02. Eighth pass (addendum 012): laid where picture 02 has it, on the deck at the broken end, '
    'from near the deck\'s left edge toward the middle of the end. '
    'Laid: 1.13 m of the inventory\'s ESTIMATED 3 m. '
    'Not laid: the foot that comes up from the water at the deck\'s left edge, and the rest of that length. '
    'The model may carry that foot below the deck\'s edge, outside this box, as picture 02 shows it. '
    'Its look target is picture 02 (S02); LOOK is no target for it (LOOK has broken last planks there and no branch). '
    'It stops no body (units.boardwalk.build.noStop in config/showcase.json).'
)

# 2. The loose plank: its note said "not pictured" of floating planks, and LOOK shows one.
p = solid('2', PLANK)
old_note = 'Picture 02. The outline also asks for planks hanging and floating: not pictured.'
assert p['note'] == old_note, p['note']
p['note'] = (
    'Picture 02. The outline also asks for planks hanging and floating. '
    'Floating: LOOK shows a split plank on the water left of the deck\'s end. '
    'It is not laid (eighth pass, addendum 012): as LOOK has it, it would lie across the alligator\'s line and on the floor a fall ends on. '
    'Hanging: not pictured.'
)

# 3. The line of the pass.
ch = L['rulings']['changed']
assert len(ch) == 9 and ch[8].startswith('Seventh pass'), (len(ch), ch[-1][:40])
ch.append(
    'Eighth pass, Dec 3, 2026, ' + clock + ': \"' + BRANCH + '\" (area 2) is laid where picture 02 has it, on the deck at the broken end: '
    'centre [-0.19, -0.64, 40.36], size [1.13, 0.12, 0.12], turned 33.4 '
    '(it was centre [-0.2, -0.64, 41.3], size [3.0, 0.12, 0.12], turned 20). '
    'Of the inventory\'s ESTIMATED 3 m, 1.13 m is laid; the foot that comes up from the water at the deck\'s left edge is not laid. '
    'The note of \"' + PLANK + '\" is put right: LOOK shows a split plank floating left of the deck\'s end, and it is not laid. '
    'No path point, line, camera or other solid changes.'
)

# Proof that nothing else moved: put the three old values back into a copy and compare with what was loaded.
T = copy.deepcopy(L)
tb = [s for s in [a for a in T['areas'] if a['id'] == '2'][0]['solids'] if s['name'] == BRANCH][0]
tb['centre'], tb['size'], tb['turn_y_deg'], tb['note'] = [-0.2, -0.64, 41.3], [3.0, 0.12, 0.12], 20, 'Picture 02.'
tp = [s for s in [a for a in T['areas'] if a['id'] == '2'][0]['solids'] if s['name'] == PLANK][0]
tp['note'] = old_note
T['rulings']['changed'].pop()
assert T == before, 'something else than the two entries and the line of the pass changed'
assert list(b) == list([s for s in [a for a in before['areas'] if a['id'] == '2'][0]['solids'] if s['name'] == BRANCH][0]), 'the entry\'s keys changed order'

open(dst, 'w', encoding='utf-8').write(json.dumps(L, indent=1, ensure_ascii=False))
