#!/usr/bin/env python3
"""Write addendum 013 into a clone of the Swamp's repo. Usage: land_013.py <repo folder> "<clock> MT" <draft file>
Writes kit/addenda/013-the-alligator-gives-way-the-boat-is-not-left.md from the draft's body (its [CLOCK] filled) and adds
the draft's README line after the line of 012 in kit/addenda/README.md. It touches no other file, commits nothing and
pushes nothing. The date in the draft's head is "Dec 3, 2026": mend the draft if it lands after midnight."""
import pathlib, re, sys

if len(sys.argv) != 4:
    sys.exit('usage: land_013.py <repo folder> "<clock> MT" <draft file>')
repo, clock, draft = pathlib.Path(sys.argv[1]), sys.argv[2], pathlib.Path(sys.argv[3])
assert re.fullmatch(r'(1[0-2]|[1-9]):[0-5][0-9] (AM|PM) MT', clock), 'the clock must read like "7:05 PM MT": ' + repr(clock)
NAME = '013-the-alligator-gives-way-the-boat-is-not-left.md'
t = draft.read_text(encoding='utf-8')
assert t.count('=== README line ===') == 1
body, line = t.split('=== README line ===')
body = body.rstrip('\n') + '\n'
line = line.strip('\n')
assert '\n' not in line and line.startswith('- `' + NAME + '`, from the manager, Dec 3, 2026, after the build started: '), line[:120]
assert body.startswith('# Addendum 013 · The alligator gives way to the walker; the boat is not left on the water\n'), body[:90]
assert body.count('[CLOCK] MT') == 1 and body.count('[') - body.count('[CLOCK]') == body.count('[') - 1
body = body.replace('[CLOCK] MT', clock)
assert '[CLOCK]' not in body and '=== ' not in body
for bad in ('[DEG]', '[TESTED]', '[SHA256]', '[GATE]'):
    assert bad not in body and bad not in line, bad

out = repo / 'kit/addenda' / NAME
assert not out.exists(), 'the addendum is already there'
readme = repo / 'kit/addenda/README.md'
r = readme.read_text(encoding='utf-8')
assert r.endswith('\n') and not r.endswith('\n\n')
rows = r.split('\n')
last = [i for i, s in enumerate(rows) if s.startswith('- `0')]
assert rows[last[-1]].startswith('- `012-the-fallen-branch-a-close-view-an-ended-part.md`'), rows[last[-1]][:80]
assert last[-1] == len(rows) - 2, 'the line of 012 is not the last line of the README'
assert NAME not in r
rows.insert(last[-1] + 1, line)
readme.write_text('\n'.join(rows), encoding='utf-8')
out.write_text(body, encoding='utf-8')
print('wrote', out.relative_to(repo), len(body.split()), 'words;', 'README lines', len(r.split('\n')) - 1, '->', len(rows) - 1)
