#!/usr/bin/env python3
"""The sixth pass of the Swamp's world/layout.json (addendum 008).
Usage: patch_008.py <layout in> <layout out> "<clock> MT"
Loads the layout, proves it comes back byte for byte, applies the changes, writes the result the same way."""
import json, sys
src, dst, clock = sys.argv[1], sys.argv[2], sys.argv[3]
raw = open(src, encoding='utf-8').read()
L = json.loads(raw)
assert json.dumps(L, indent=1, ensure_ascii=False) == raw, 'the layout does not come back byte for byte'
def area(i): return [a for a in L['areas'] if a['id'] == i][0]
def solid(i, name):
    f = [s for s in area(i)['solids'] if s['name'] == name]; assert len(f) == 1, (i, name, len(f)); return f[0]
def swap(s, key, old, new):
    assert old in s[key], (s['name'], key, old); assert s[key].count(old) == 1; s[key] = s[key].replace(old, new)
Y = -1.2

# 1. The landing: the step onto the boardwalk, clear of the dock post.
p = area('1')['path'][2]; assert p['p'] == [3.0, -0.7, 60.4], p
p['p'] = [3.28, -0.7, 60.4]
assert p['note'] == 'Onto the boardwalk at the far left of the platform.'
p['note'] = 'Onto the boardwalk at the left of the platform, between the leaning dock post and the centre far post.'

# 2. The alligator's line on the way in.
g = solid('1', 'Alligator (wake)'); assert len(g['line']) == 6 and g['line'][0] == [-4.0, -1.2, 55.0]
g['line'] = [[-4.0, Y, 55.0], [-9.0, Y, 48.0], [-7.0, Y, 42.8], [4.0, Y, 35.2], [4.4, Y, 28.5]]
swap(g, 'note', 'Line through the water (field "line"): away from the landing, past the broken end of the boardwalk, to the duckweed right of the causeway steps. About 50 m in all.',
     'Line through the water (field "line"), re-laid in the sixth pass clear of every trunk and post: away from the landing, round the left of the boardwalk, across the axis 2.0 m past the broken end, then down the right of the crossing, where it lies 3.8 m to the right of the walker\'s wading path. About 34 m in all.')

# 3. The trunk right of the boardwalk, and the boat's line out.
t = solid('2', 'Trunk, boardwalk right'); assert t['centre'] == [4.6, 6.9, 47.5]
t['centre'] = [8.8, 6.9, 47.5]
swap(t, 'note', 'Not pictured.', 'Not pictured. Sixth pass: moved 4.2 m to the right, out of the boat\'s way out.')
b = solid('9', 'Flat boat, waiting'); assert len(b['line']) == 6 and b['line'][-1] == [8.3, -1.2, 58.0]
b['line'] = [[0, Y, 24.4], [0.5, Y, 31.0], [2.3, Y, 38.0], [2.3, Y, 41.0], [7.4, Y, 53.0], [8.3, Y, 56.8]]
swap(b, 'note', 'about 36 m, with the bow still toward the temple as in picture 14.',
     'about 34 m, with the bow still toward the temple as in picture 14. Sixth pass: the line is re-laid so that the boat, carried along it without turning, clears every trunk and post.')

# 4. The two that scatter.
s = solid('9', 'Alligators scattering from the wave')
assert s['line'] == [[-6, -1.2, 33], [-14, -1.2, 37]] and s['line_2'] == [[5.0, -1.2, 34.0], [13.0, -1.2, 38.0]] and s['centre'] == [-6.0, -1.35, 33.0] and s['turn_y_deg'] == 70
s['line'] = [[-4.0, Y, 32.4], [-9.2, Y, 38.5]]
s['line_2'] = [[4.17, Y, 32.29], [4.09, Y, 33.59], [8.67, Y, 39.2]]
s['centre'] = [-4.0, -1.35, 32.4]; s['turn_y_deg'] = -40.4
s['note'] = ('Picture 14: two pairs of eyes (near left, middle right) and 3 or 4 dark shapes in the wave. RULED (Dec 2): two alligators scatter, the big one and one more '
             '(the two pairs of eyes of picture 14). The 3 or 4 dark shapes in the wave are logs and wreckage. Sixth pass: both lines are re-laid through gaps between the trunks, '
             'and both end inside the water of the crossing. Field "line" is the second animal, near left (this box, which stands at the start of the line): it makes off to the far left, about 8 m. '
             'Field "line_2" is the big one, on the right: it starts where the way in left it lying (the end of the line of area 1), turned end for end, and makes off to the far right, about 8.5 m. '
             'Rest positions and lines CHOSEN.')

# 5. The disc: on the eighth step of the flight.
d = solid('2a', 'Stone disc in the shallows by the steps'); assert d['centre'] == [1.3, -1.94, 23.0]
d['centre'] = [1.3, -1.53, 23.0]
swap(d, 'note', 'Not pictured in place.', 'Not pictured in place. Sixth pass: lifted 0.41 m. As a level solid it lies on the eighth step of the flight (0.01 m over its top) and overhangs the two steps below, under 0.27 m of water; dressed, it may lie tilted on the steps.')

# 6. The line of the pass.
ch = L['rulings']['changed']; assert len(ch) == 7 and ch[6].startswith('Fifth pass')
ch.append('Sixth pass, Dec 3, 2026, ' + clock + ': the walker steps onto the boardwalk 0.28 m further right, clear of the dock post; the alligator\'s line on the way in is re-laid clear of every trunk and post and crosses the axis 2.0 m past the broken end; '
          'the solid "Trunk, boardwalk right" of area 2 stands 4.2 m further right, and the boat\'s line out is re-laid so that the boat clears every trunk; the two lines of the scatter are re-laid inside the water of the crossing, and the big one is the one on the right; '
          'the stone disc lies on the eighth step of the flight. The way in is 0.009 m shorter, 138.84 m, which reads 138.8 to one decimal where 138.85 read 138.9. No time of the walk changed, and no other length.')
open(dst, 'w', encoding='utf-8').write(json.dumps(L, indent=1, ensure_ascii=False))
