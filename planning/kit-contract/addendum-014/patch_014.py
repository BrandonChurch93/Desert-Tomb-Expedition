#!/usr/bin/env python3
"""The ninth pass of the Swamp's world/layout.json (addendum 014).
Usage: patch_014.py <layout in> <layout out> "<clock> MT"
Loads the layout, proves it comes back byte for byte, applies the changes, writes the result the same way.
Four things, by the manager's rulings (his mails of 6:48 PM MT and 7:44 PM MT, Dec 3, 2026): in area 6 the fire
"Gap high in the right wall" gets a new `p` and a new `note`; the solid "Right wall, upper, near" gets a `note`; the solid
"Roots sprawling over the floor on the path" gets a new `note` (its centre, size and turn stay); one line is added to
`rulings.changed`. `differences` stays 9. Every word written is the manager's (the text of 014 and his mails of 6:38 PM MT,
6:48 PM MT and 7:44 PM MT, Dec 3, 2026). No box, path point, line or camera is touched: the script proves that too."""
import copy, json, sys

src, dst, clock = sys.argv[1], sys.argv[2], sys.argv[3]
raw = open(src, encoding='utf-8').read()
L = json.loads(raw)
assert json.dumps(L, indent=1, ensure_ascii=False) == raw, 'the layout does not come back byte for byte'
before = copy.deepcopy(L)

FIRE = 'Gap high in the right wall'            # the fire, and the void of the same name
NEAR, FAR = 'Right wall, upper, near', 'Right wall, upper, far'
OLD_P, NEW_P = [2.9, 5.4, -17.5], [2.9, 2.72, -18.05]
OLD_FIRE_NOTE = 'Slants down to the left; bright patch about 2 m long on the floor near (0.6, 0, -17.5).'
NEW_FIRE_NOTE = ('Comes in through the void of the same name and slants down to the left and toward the entry. '
                 'Bright patch about 0.9 m long on the floor near (0.35, 0, -16.95), ESTIMATED from picture 07 (ninth pass, addendum 014).')
NEAR_NOTE = ('Ninth pass (addendum 014): the slot between this box and "' + FAR + '", at z -18 to -17, is no opening. '
             'It lies behind the vault\'s courses and no light comes in through it. The gap is the void "' + FIRE + '".')
FLOOR = 'Roots sprawling over the floor on the path'
OLD_FLOOR_NOTE = 'About 12 in all, up to 0.12 thick; the path steps over them.'
NEW_FLOOR_NOTE = (OLD_FLOOR_NOTE + ' Ninth pass (addendum 014): this box is a start. The roots are laid by picture 07, '
                  'where 4 to 5 run from the left wall\'s roots over the floor to about x -0.1 at z -16.2 (ESTIMATED), '
                  'and the floor under the gap\'s bright patch stays bare.')
RULING = ('Ninth pass, Dec 3, 2026, ' + clock + ': in the hall of roots (area 6) the fire "' + FIRE + '" stands at the centre of the void of the same name, '
          'p [2.9, 2.72, -18.05] (it was [2.9, 5.4, -17.5]), where pictures 07 and 08 have the opening. '
          'Its note has the bright patch about 0.9 m long near (0.35, 0, -16.95); it had about 2 m near (0.6, 0, -17.5). '
          'The slot between the two upper boxes of the right wall is no opening, by the note of "' + NEAR + '". '
          'The box of "' + FLOOR + '" is a start, by its note: the roots are laid by picture 07 and the floor under the patch stays bare. '
          'differences stays 9. No box, path point, line or camera moves.')


def area6(lay):
    a = [x for x in lay['areas'] if x['id'] == '6']
    assert len(a) == 1 and a[0]['name'] == 'The hall of roots', a
    return a[0]


def one(rows, name, kind=None):
    f = [s for s in rows if s['name'] == name and (kind is None or s.get('kind') == kind)]
    assert len(f) == 1, (name, kind, len(f))
    return f[0]


# 1. The fire: at the centre of the void of the same name.
void = one(area6(L)['solids'], FIRE, 'void')
assert void['centre'] == NEW_P and void['size'] == [0.8, 1.0, 1.0], void
fire = one(area6(L)['fires'], FIRE)
assert fire['p'] == OLD_P and fire['note'] == OLD_FIRE_NOTE and fire['state'] == 'sun shaft', fire
fire['p'], fire['note'] = list(NEW_P), NEW_FIRE_NOTE

# 2. The solid over it: its note says that the slot is no opening.
near = one(area6(L)['solids'], NEAR)
far = one(area6(L)['solids'], FAR)
assert near['note'] == '' and near['centre'] == [2.9, 5.7, -15.0] and near['size'] == [0.8, 1.6, 4.0], near
assert far['centre'] == [2.9, 5.7, -23.0] and far['size'] == [0.8, 1.6, 10.0], far
# the slot of the note, from the two boxes: z -18 to -17
assert (far['centre'][2] + far['size'][2] / 2, near['centre'][2] - near['size'][2] / 2) == (-18.0, -17.0)
near['note'] = NEAR_NOTE

# 3. The roots over the floor: the note says that the box is a start. Centre, size and turn stay.
floor = one(area6(L)['solids'], FLOOR, 'root')
assert floor['note'] == OLD_FLOOR_NOTE and floor['centre'] == [0.3, 0.05, -16.5] and floor['size'] == [3.0, 0.1, 0.4] and floor['turn_y_deg'] == 30, floor
floor['note'] = NEW_FLOOR_NOTE

# 4. The line of the pass. differences stays 9.
assert len(L['differences']) == 9 and all(isinstance(d, str) for d in L['differences']), len(L['differences'])
ch = L['rulings']['changed']
assert len(ch) == 10 and ch[9].startswith('Eighth pass, Dec 3, 2026, '), (len(ch), ch[-1][:40])
ch.append(RULING)

# Proof that nothing else moved: put the old values back into a copy and compare with what was loaded.
T = copy.deepcopy(L)
tf = one(area6(T)['fires'], FIRE)
tf['p'], tf['note'] = OLD_P, OLD_FIRE_NOTE
one(area6(T)['solids'], NEAR)['note'] = ''
one(area6(T)['solids'], FLOOR, 'root')['note'] = OLD_FLOOR_NOTE
T['rulings']['changed'].pop()
assert T == before, 'something else than the fire, the two notes and the line of the pass changed'
assert L['differences'] == before['differences'] and len(L['differences']) == 9
assert list(fire) == list(one(area6(before)['fires'], FIRE)) and list(near) == list(one(area6(before)['solids'], NEAR)) \
    and list(floor) == list(one(area6(before)['solids'], FLOOR, 'root')), 'an entry\'s keys changed order'

open(dst, 'w', encoding='utf-8').write(json.dumps(L, indent=1, ensure_ascii=False))
