#!/usr/bin/env python3
"""Addendum 008 for the Swamp: fills the clock into the template, writes the file and one README line.
Usage: make_addendum_008.py <repo folder> "<clock> MT" <base commit, 7 letters> "<the tests line>" [--dry <out file>]"""
import sys, pathlib
here = pathlib.Path(__file__).parent
repo = pathlib.Path(sys.argv[1]); clock = sys.argv[2]
assert clock.endswith(' MT') and ('AM' in clock or 'PM' in clock), clock
base, tests = sys.argv[3], sys.argv[4]
assert len(base) == 7 and 'files' in tests and 'passed' in tests, (base, tests)
text = (here / 'template_008.md').read_text(encoding='utf-8').replace('{CLOCK} MT', clock).replace('{BASE}', base).replace('{TESTS}', tests)
assert '{' not in text and '}' not in text, 'a placeholder is left'
NAME = '008-the-layouts-sixth-pass.md'
LINE = ("- `" + NAME + "`, from the manager, Dec 3, 2026, after the build started: the sixth pass of `world/layout.json`. "
        "Its Part A names six entries and their new values (the step onto the boardwalk, the alligator's line on the way in, one trunk, "
        "the boat's line out, the two alligators of the escape and the stone disc), and with them it changes the layout's sha in the config "
        "and `walk.measured.wayInM`, 138.8 where it was 138.9. Its Part B rules in words on what the build found in the layout, and on three things that are not the layout's (a tool's environment, a second choice of figures, the entry into a headset), and changes no data. "
        "It rewrites no kit file. It is read whole when it arrives and with the whole readings of a phase; Part A of 007 stays what is read after a compaction.\n")
if len(sys.argv) > 5 and sys.argv[5] == '--dry':
    pathlib.Path(sys.argv[6]).write_text(text + '\n=== README line ===\n' + LINE, encoding='utf-8'); print('dry', len(text)); sys.exit(0)
out = repo / 'kit' / 'addenda' / NAME
assert not out.exists(), 'already there'
out.write_text(text, encoding='utf-8')
readme = repo / 'kit' / 'addenda' / 'README.md'
r = readme.read_text(encoding='utf-8')
assert NAME not in r and r.endswith('\n') and r.rstrip('\n').splitlines()[-1].startswith('- `007-')
readme.write_text(r + LINE, encoding='utf-8')
print('written', out, len(text), 'bytes;', 'README line added')
