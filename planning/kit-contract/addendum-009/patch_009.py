#!/usr/bin/env python3
"""The seventh pass of the Swamp's world/layout.json (addendum 009).
Usage: patch_009.py <layout in> <layout out> "<clock> MT"
Loads the layout, proves it comes back byte for byte, applies the changes, writes the result the same way."""
import json, sys

src, dst, clock = sys.argv[1], sys.argv[2], sys.argv[3]
raw = open(src, encoding='utf-8').read()
L = json.loads(raw)
assert json.dumps(L, indent=1, ensure_ascii=False) == raw, 'the layout does not come back byte for byte'

def area(i):
    return [a for a in L['areas'] if a['id'] == i][0]

def solid(i, name):
    f = [s for s in area(i)['solids'] if s['name'] == name]
    assert len(f) == 1, (i, name, len(f))
    return f[0]

def swap(s, key, old, new):
    assert old in s[key], (s['name'], key, old)
    assert s[key].count(old) == 1
    s[key] = s[key].replace(old, new)

Y = -1.2

# 1. Area 9: The wave (picture's order, from the round door outward).
w = solid('9', 'The wave')
assert w['centre'] == [0.0, -0.575, 27.75] and w['travel'] == [0, 0, 30], w
w['centre'] = [0.0, -0.575, -0.75]
w['travel'] = [0, 0, 66.0]
w['note'] = (
    '1 to 1.5 m high, across the whole width, about 12 m from the bow in picture 14. '
    'Seventh pass: no wave in the scene before the boat leaves the flight; from then its place is '
    'centre plus travel times the boat\'s share of its 33.79 m line. Front starts at z 0.0 (the round door), '
    'reaches z 20.5 at boat metre 10.5 (picture 14\'s moment, 12.0 m off the temple-side end of the boat), '
    'meets the boat\'s temple-side end at metre 22.51 (17.3 s at 1.3 m/s, after the 6 s look back and settle end), '
    'leaves its far end at metre 26.86, and reaches z 66.0 at the line\'s end. Over paving and causeway deck (y 0) it runs as a sheet.'
)

# 2. Area 9: temple_goes_down note (top of front is y 5.5, so 10 m down is 3.3 m under y -1.2, not 5.7 m).
tgd = area('9')['water']['temple_goes_down']
old_tgd = 'the top of the front is 5.7 m under'
assert tgd['note'].count(old_tgd) == 1, tgd['note']
tgd['note'] = tgd['note'].replace(old_tgd, 'the top of the front (y 5.5) is 3.3 m under')

# 3. Area 6: Webs across the far end, full 5 m width of the hall.
wb = solid('6', 'Webs across the far end')
assert wb['size'] == [4.0, 5.0, 0.3], wb
wb['size'] = [5.0, 5.0, 0.3]
swap(wb, 'note', '3 to 4 wide, 5 high (inventory). Cut into by the walker.',
     '5 wide (seventh pass: spans the full 5 m hall between the walls; inventory read 3 to 4), 5 high. Cut into by the walker.')

# 4. Area 7 and Area 9: three path points in the flooded room move clear of every wall and carved head.
p77 = area('7')['path'][7]
assert p77['p'] == [-1.0, -2.2, -38.3], p77
p77['p'] = [-0.9, -2.2, -38.1]

p93 = area('9')['path'][3]
assert p93['p'] == [0, -2.2, -38.95], p93
p93['p'] = [0.0, -2.2, -38.2]

p94 = area('9')['path'][4]
assert p94['p'] == [1.4, -2.2, -38.3], p94
p94['p'] = [1.1, -2.2, -37.9]

# 5. Area 1: Landing arrival (bounds, water and bed out to z 90; boat line_in; alligator line_before).
a1 = area('1')
assert a1['bounds']['max'] == [24, 16, 72], a1['bounds']
a1['bounds']['max'] = [24, 16, 90]

sw1 = solid('1', 'Swamp water, landing')
assert sw1['centre'] == [3.0, -1.21, 58.0] and sw1['size'] == [42, 0.02, 28], sw1
sw1['centre'] = [3.0, -1.21, 67.0]
sw1['size'] = [42, 0.02, 46]

bd1 = solid('1', 'Bed under the landing')
assert bd1['centre'] == [3.0, -2.3, 58.0] and bd1['size'] == [42, 0.2, 28], bd1
bd1['centre'] = [3.0, -2.3, 67.0]
bd1['size'] = [42, 0.2, 46]

fb = solid('1', 'Flat boat')
assert 'line_in' not in fb, fb
fb['line_in'] = [[3.1, Y, 75.2], [3.1, Y, 67.2]]
swap(fb, 'note', 'Travel: drifts in the last 3 m along -z and nudges the dock.',
     'Travel (field "line_in", seventh pass): glides in 8.0 m along -z, slowing to nudge the dock (not more than about 10 to 12 s; dressing extends past z 90 to the fog\'s end).')

ag = solid('1', 'Alligator (wake)')
assert 'line_before' not in ag, ag
ag['line_before'] = [[8.5, Y, 82.3], [-6.0, Y, 84.0]]
swap(ag, 'note', 'Rest at the first sight: 15 m from the bow, ahead and left (picture 01).',
     'Arrival wake (field "line_before", seventh pass): crosses the water behind the boat as it glides in (14.6 m, clear of every solid), then goes under and is seen again at its rest 12.2 m from the bow, ahead and left (picture 01).')

# 6. The line of the pass.
ch = L['rulings']['changed']
assert len(ch) == 8 and ch[7].startswith('Sixth pass'), (len(ch), ch[-1][:40])
ch.append(
    'Seventh pass, Dec 3, 2026, ' + clock + ': the wave starts at z 0.0 (centre [0, -0.575, -0.75], travel [0, 0, 66.0]) when the boat leaves the flight, '
    'passing picture 14\'s moment 12.0 m off the boat\'s temple-side end and reaching the boat after the 6 s look back ends; '
    'the sinking note is mended (top of the front, y 5.5, is 3.3 m under at 10 m down); '
    '\"Webs across the far end\" is 5.0 m wide across the full hall; '
    'three path points in the flooded room (area 7 index 7, area 9 indices 3 and 4) move clear of every wall and carved head (way in 138.79 m, escape on foot 72.58 m; both one-decimal figures unchanged); '
    'area 1 extends to z 90 with \"line_in\" on the flat boat (8.0 m glide to the dock) and \"line_before\" on the alligator (14.6 m wake behind the boat).'
)

open(dst, 'w', encoding='utf-8').write(json.dumps(L, indent=1, ensure_ascii=False))
