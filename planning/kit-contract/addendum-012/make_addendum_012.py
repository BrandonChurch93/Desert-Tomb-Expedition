#!/usr/bin/env python3
"""Addendum 012 for the Swamp: fills the template from the repo it is run on, checks it, writes the file and one README line.
Usage: make_addendum_012.py <repo folder> "<clock> MT" <base commit, 7 letters> <tested commit, 7 letters> <facts.json> [--dry <out file>]

The repo is the one the pass was applied to (apply_012.py <repo> "<clock> MT"), standing at the base commit.
The tested commit is the one the scratch stood on, with the pass applied, when the tests of facts.json ran; rule 5 names it.
It is the base commit, or the base differs from it in nothing but kit/CLOCK.json, kit/PROGRESS.md and files under planning/
(the build's log and the manager's papers): a loud stop otherwise, and then the tests are run again on the base.
facts.json is what facts_012.py gathered from the raw outputs of the measures, the tests, `npm run world` and the traces.

Put in from the files, never typed: the branch's new values (the applied layout) and its old ones (the layout at the base
commit), the layout's sha256, the two lines of the sheet, the figures of facts.json.
Checked, and a loud stop if off: the repo at the base commit; world/layout.json, its copy under planning/, world.layout.sha256
and the settled point "layout" carry one sha; the clock is the one of rulings.changed, of the World Layout page and of the
settled point; units.boardwalk.build.noStop and noStopNote; views.causeway.head (its place after causeway.test, its keys, 20
views); every kit line, addendum line and build line the text cites still says what the text takes it to say; the two rows of
parts/PARTS.json are found by the beginning of their names, and no third; the branch's top over the deck and the step's rise
against the layout and the config; the figures of noStopNote against facts.json; the take the same tick for tick; the three
reds of rule 5 by file, name and line, and none red at the base commit; the lines read with rule 6, each opened; rule 7 counts
275 words, rule 6 the 257 it had and the two sentences on its unit, all the rest 920 or under (the manager's bound, a stop);
rule 3's word on the build's own test of the judged tick against facts.json; every sentence at 45 words or
under; every time of day with MT and a date in its line; no placeholder left; the sha in the text is the files'.
Rule 3's sentences on the alligator's pixels are made from the counts of facts.json, whatever they are: none is typed.
The clock given must not be earlier than a time of Dec 3, 2026, that the text names: a warning with --dry, a stop when writing.
With --dry nothing is written into the repo."""
import hashlib, json, pathlib, re, subprocess, sys


def stop(msg):
    sys.exit('STOP (make_addendum_012): ' + msg)


here = pathlib.Path(__file__).parent
if len(sys.argv) not in (6, 8) or (len(sys.argv) == 8 and sys.argv[6] != '--dry'):
    stop('usage: <repo> "<clock> MT" <base7> <tested7> <facts.json> [--dry <out>]')
repo = pathlib.Path(sys.argv[1])
clock, base, tested = sys.argv[2], sys.argv[3], sys.argv[4]
DRY = len(sys.argv) == 8
if not re.fullmatch(r'(1[0-2]|[1-9]):[0-5][0-9] (AM|PM) MT', clock):
    stop('the clock must read like "4:20 PM MT": ' + repr(clock))
if not re.fullmatch(r'[0-9a-f]{7}', base) or not re.fullmatch(r'[0-9a-f]{7}', tested):
    stop('the base commit and the tested commit must be 7 hex letters each: ' + repr(base) + ' ' + repr(tested))
F = json.loads(pathlib.Path(sys.argv[5]).read_text(encoding='utf-8'))


def need(cond, msg):
    if not cond:
        stop(msg)


def read(rel):
    p = repo / rel
    if not p.is_file():
        stop('not found in the repo: ' + rel)
    return p.read_text(encoding='utf-8')


def git_show(rel):
    r = subprocess.run(['git', '-C', str(repo), 'show', base + ':' + rel], capture_output=True)
    need(r.returncode == 0, 'git show %s:%s failed' % (base, rel))
    return r.stdout.decode('utf-8')


def line_is(rel, n, *words):
    rows = read(rel).split('\n')
    for w in words:
        if len(rows) < n or w not in rows[n - 1]:
            stop('%s line %d does not hold "%s"' % (rel, n, w))


# ---- the repo stands at the base commit ----
head = subprocess.run(['git', '-C', str(repo), 'rev-parse', 'HEAD'], capture_output=True, text=True)
need(head.returncode == 0 and head.stdout.strip().startswith(base), 'the repo is not at commit ' + base + ' (git says: ' + (head.stdout.strip() or head.stderr.strip()) + ')')
moved = subprocess.run(['git', '-C', str(repo), 'diff', '--name-only', tested, base], capture_output=True, text=True)
need(moved.returncode == 0, 'git does not know the tested commit ' + tested)
other_files = [f for f in moved.stdout.split('\n') if f and f not in ('kit/CLOCK.json', 'kit/PROGRESS.md') and not f.startswith('planning/')]
need(not other_files, 'between the tested commit %s and the base %s more differs than kit/CLOCK.json, kit/PROGRESS.md and planning/: %s. Run the tests again on the base.' % (tested, base, ', '.join(other_files)))

# ---- the applied data: sha, clock ----
lay_raw = (repo / 'world/layout.json').read_bytes()
sha = hashlib.sha256(lay_raw).hexdigest()
need((repo / 'planning/Swamp Temple Expedition - World Layout.json').read_bytes() == lay_raw, 'the copy under planning/ is not world/layout.json')
cfg_text = read('config/showcase.json')
need(cfg_text.count(sha) == 2, 'config/showcase.json holds the sha of the layout %d times, not 2: %s' % (cfg_text.count(sha), sha))
L = json.loads(lay_raw.decode('utf-8'))
L0 = json.loads(git_show('world/layout.json'))
cfg = json.loads(cfg_text)
cfg0 = json.loads(git_show('config/showcase.json'))
need(cfg['world']['layout']['sha256'] == sha, 'world.layout.sha256 is not the sha of world/layout.json')
point = [s for s in cfg['settled'] if s.get('id') == 'layout']
want = 'The layout is final, sha256 ' + sha + ' (the eighth pass, addendum 012, Dec 3, 2026, ' + clock + ': '
need(len(point) == 1 and want in point[0]['point'], 'the settled point "layout" does not carry the sha and the clock given (' + clock + ')')
changed = L['rulings']['changed']
need(changed[-1].startswith('Eighth pass, Dec 3, 2026, ' + clock + ':'), 'the last line of rulings.changed is not the eighth pass at the clock given: ' + changed[-1][:48])
need(changed[:-1] == L0['rulings']['changed'], 'rulings.changed differs from the base commit in more than its last line')
paper = [s for s in read('planning/Swamp Temple Expedition - World Layout.md').split('\n') if s.startswith('- Eighth pass, Dec 3, 2026, ')]
need(len(paper) == 1 and paper[0].startswith('- Eighth pass, Dec 3, 2026, ' + clock + ':'), 'the World Layout page has no line of the eighth pass at the clock given')
need('its eighth pass, Dec 3, 2026' in cfg['world']['stillOpenNote'], 'world.stillOpenNote does not name the eighth pass')

# ---- the layout: two entries of area 2, and nothing else ----
BRANCH, PLANK, DECK = 'Fallen branch across the planks', 'Loose plank standing on end at the break', 'Boardwalk, last run to the break'


def area2(lay):
    a = [x for x in lay['areas'] if x['id'] == '2']
    need(len(a) == 1 and a[0]['name'] == 'The boardwalk', 'area 2 is not "The boardwalk"')
    return a[0]


def solid(lay, name):
    s = [x for x in area2(lay)['solids'] if x['name'] == name]
    need(len(s) == 1, 'not one solid "%s" in area 2' % name)
    return s[0]


new, old = solid(L, BRANCH), solid(L0, BRANCH)
same = json.loads(json.dumps(L))
solid(same, BRANCH).update({k: old[k] for k in ('centre', 'size', 'turn_y_deg', 'note')})
solid(same, PLANK)['note'] = solid(L0, PLANK)['note']
same['rulings']['changed'] = L0['rulings']['changed']
need(same == L0, 'the layout differs from the base commit in more than the branch\'s centre, size, turn and note, the plank\'s note and one line of rulings.changed')
need(new['centre'] != old['centre'] and new['size'] != old['size'] and new['turn_y_deg'] != old['turn_y_deg'] and new['note'] != old['note'], 'the branch is not re-laid')
need(solid(L, PLANK)['note'] != solid(L0, PLANK)['note'] and 'It is not laid (eighth pass, addendum 012)' in solid(L, PLANK)['note'], 'the plank\'s note does not say that the floating plank is not laid')
for w in ('Its look target is picture 02 (S02); LOOK is no target for it', 'Not laid: the foot that comes up from the water at the deck\'s left edge', 'The model may carry that foot below the deck\'s edge, outside this box',
          'Laid: %s m of the inventory\'s ESTIMATED 3 m' % new['size'][0]):
    need(w in new['note'], 'the branch\'s note does not say: ' + w)
deck = solid(L, DECK)
top = round(new['centre'][1] + new['size'][1] / 2 - (deck['centre'][1] + deck['size'][1] / 2), 3)
need(top == F['TOP_M'] == 0.12, 'the branch\'s top over the deck is %s by the layout and %s by facts.json' % (top, F['TOP_M']))
RISE = cfg['walk']['build']['stepRiseM']
need(RISE == F['RISE_M'] and top < RISE, 'walk.build.stepRiseM is %s; facts.json has %s; the branch\'s top is %s' % (RISE, F['RISE_M'], top))
need(read('world/inventory.json') == git_show('world/inventory.json'), 'world/inventory.json differs from the base commit: addendum 005, rule 17, has it untouched')

# ---- the config: noStop, the view, and no other key ----
bw = cfg['units']['boardwalk']['build']
need(bw.get('noStop') == [BRANCH], 'units.boardwalk.build.noStop is not the branch alone')
need('noStop' not in cfg0['units']['boardwalk']['build'], 'units.boardwalk.build.noStop is there at the base commit already')
SIDE, LATE = '%.2f' % F['SIDE_M'], '%.1f' % F['LATE_S']
for w in ('addendum 012, rule 2', 'up to %s m aside and %s s more' % (SIDE, LATE), '%s m thick' % new['size'][1]):
    need(w in bw['noStopNote'], 'units.boardwalk.build.noStopNote does not say: ' + w)
# the whole note, word for word as the manager gave it (his mail of 6:17 PM MT, Dec 3, 2026): the thickness is said once
NOTE_WHOLE = ('Things of the layout that are drawn and do not stop the body. One, by the manager\'s order (addendum 012, rule 2): '
              '"Fallen branch across the planks". It lies on the deck at the broken end and is %s m thick, under walk.build.stepRiseM, so on the deck it stops nobody. '
              'Left to stop, it turned aside a walker who came back up the way down: up to %s m aside and %s s more '
              '(MEASURED by the manager, by the walk\'s own code, Dec 3, 2026). It stays drawn where the layout has it.' % (new['size'][1], SIDE, LATE))
need(bw['noStopNote'] == NOTE_WHOLE, 'units.boardwalk.build.noStopNote is not the manager\'s whole note, word for word')
views = list(cfg['views'])
need(len(views) == 20 and len(cfg0['views']) == 19 and [v for v in views if v not in cfg0['views']] == ['causeway.head'], 'views does not hold the 19 of the base commit and causeway.head')
need(views[views.index('causeway.head') - 1] == 'causeway.test', 'causeway.head does not stand after causeway.test')
hv = cfg['views']['causeway.head']
need(list(hv) == ['unit', 'camera', 'fovDegrees', 'tier', 'format', 'beside', 'lookTargets', 'note'], 'the keys of views.causeway.head are not in the file\'s order')
need(hv['unit'] == 'causeway' and hv['fovDegrees'] == 'formats.captureFovDegrees' and hv['tier'] == 'film' and hv['format'] == 'formats.sceneStill'
     and hv['beside'] == 'none' and hv['lookTargets'] == ['S04', 'T-G'], 'views.causeway.head is not as rule 6 has it')
need(hv['camera'] == 'at walk.eyeHeightM over the floor, at a place where the walker can stand, in front of the head made from T-G and no further than 2.5 m from its face, looking at the face',
     'the camera words of views.causeway.head are not those of rule 6')
other = json.loads(json.dumps(cfg))
del other['views']['causeway.head']
del other['units']['boardwalk']['build']['noStop'], other['units']['boardwalk']['build']['noStopNote']
other['world']['layout']['sha256'] = cfg0['world']['layout']['sha256']
other['world']['stillOpenNote'] = cfg0['world']['stillOpenNote']
for s, s0 in zip(other['settled'], cfg0['settled']):
    if s.get('id') == 'layout':
        need(s['point'] != s0['point'] and s['from'] == s0['from'] + '; the eighth pass is the manager\'s (addendum 012, Dec 3, 2026)', 'the entry "layout" of settled: its point and its from are not both changed as the text says')
        s['point'], s['from'] = s0['point'], s0['from']
need(other == cfg0, 'config/showcase.json differs from the base commit in a key the text does not name')
need(cfg['walk']['eyeHeightM'] == 1.65 and cfg['formats']['captureFovDegrees'] == 70 and 'sceneStill' in cfg['formats'], 'walk.eyeHeightM, formats.captureFovDegrees or formats.sceneStill is not as it was read')
need(cfg['manager']['words'].startswith('Brandon, Dec 1, 2026, 3:44 PM MT: '), 'manager.words does not begin with Brandon\'s words of Dec 1, 2026, 3:44 PM MT')
CHAT = cfg['manager']['chat']
need(sorted(cfg['units']['boardwalk']['build']) == sorted(list(cfg0['units']['boardwalk']['build']) + ['noStop', 'noStopNote']), 'units.boardwalk.build holds other new keys')

# ---- the sheet: the copies of the two entries ----
sheet = read('kit/sheets/boardwalk.md').split('\n')
sheet0 = git_show('kit/sheets/boardwalk.md').split('\n')
need(len(sheet) == len(sheet0), 'kit/sheets/boardwalk.md has another count of lines than at the base commit')
diff = [i + 1 for i, (a, b) in enumerate(zip(sheet, sheet0)) if a != b]
need(len(diff) == 2, 'kit/sheets/boardwalk.md differs from the base commit in %d lines, not 2' % len(diff))
SHEET_A, SHEET_B = diff
need(json.loads(sheet[SHEET_A - 1]) == new and json.loads(sheet[SHEET_B - 1]) == solid(L, PLANK), 'the two lines of the sheet are not the two entries of the layout')

# ---- the lines the text cites, each as it stands in the repo ----
line_is('kit/03-METHOD.md', 157, 'in a close still at the film tier beside its sheet', 'not a frame of Review stop 1')
line_is('kit/03-METHOD.md', 69, '`parts/PARTS.json` lists every part, its unit, its state (`stand-in`, `built`, `fallback`)')
line_is('kit/08-BUILD-ORDER.md', 129, 'One hero thing (Hero things): one causeway head', 'in a close still at the film tier beside its sheet')
line_is('kit/08-BUILD-ORDER.md', 136, 'Two test views stand at no picture\'s camera.', 'records the place and the tick of each in `kit/PROGRESS.md` under "Decisions made by the Builder"')
line_is('kit/05-ARCHITECTURE.md', 141, 'Nothing is removed from it.')
line_is('kit/05-ARCHITECTURE.md', 87, '| `views` | One test view a unit (`<unit>.test`)', 'and `whole.film`.')
line_is('kit/07-QUALITY-BAR.md', 40, 'no part in state `stand-in` in `parts/PARTS.json`')
line_is('kit/07-QUALITY-BAR.md', 119, '## Judged views')
line_is('kit/07-QUALITY-BAR.md', 132, 'the line shows from `LOOK` for x from about -3.0 to -2.3', 'the builder picks the tick, through both cameras, at which most of it shows from the camera of `LOOK`')
# the same words stand in kit/04-LOOK.md and in its copy in the hands' sheet (the reader's second reading; the manager's mail of 6:28 PM MT, Dec 3, 2026)
line_is('kit/04-LOOK.md', 62, 'the line shows from `LOOK` for x from about -3.0 to -2.3')
line_is('kit/sheets/hands.md', 983, 'the line shows from `LOOK` for x from about -3.0 to -2.3')
need(read('kit/sheets/hands.md').split('\n')[982] == '> ' + read('kit/04-LOOK.md').split('\n')[61], 'line 983 of kit/sheets/hands.md is not the copy of line 62 of kit/04-LOOK.md')
ABOUT = subprocess.run(['git', '-C', str(repo), 'grep', '-l', '-F', 'about -3.0 to -2.3', '--', 'kit', 'AGENTS.md'], capture_output=True, text=True).stdout.split()
need(sorted(ABOUT) == ['kit/04-LOOK.md', 'kit/07-QUALITY-BAR.md', 'kit/sheets/hands.md'], '"about -3.0 to -2.3" stands in other files than the three rule 3 names: ' + str(ABOUT))
line_is('kit/07-QUALITY-BAR.md', 149, '| `causeway` | `causeway.test`, the camera of `S04` | `S04`; `T-G`, `T-H` |')
# the lines that do not list causeway.head and are read with rule 6 (the manager's list, mail of 5:20 PM MT, Dec 3, 2026)
SUBJ = 'Two test views are not a picture\'s camera: `alligator.test` and `hands.test`'
line_is('kit/02-SUBJECT.md', 502, 'Every unit\'s test view (`<unit>.test` in `views`) is the camera of its first scene picture', SUBJ)
COPY = {}
for sh in ('alligator', 'boardwalk', 'hands'):
    hit = [i + 1 for i, r in enumerate(read('kit/sheets/%s.md' % sh).split('\n')) if r == '> ' + read('kit/02-SUBJECT.md').split('\n')[501]]
    need(len(hit) == 1, 'kit/sheets/%s.md holds line 502 of kit/02-SUBJECT.md %d times, not once' % (sh, len(hit)))
    COPY[sh] = hit[0]
others = subprocess.run(['git', '-C', str(repo), 'grep', '-l', '-F', SUBJ, '--', 'kit'], capture_output=True, text=True).stdout.split()
need(sorted(others) == ['kit/02-SUBJECT.md', 'kit/sheets/alligator.md', 'kit/sheets/boardwalk.md', 'kit/sheets/hands.md'], 'line 502 of kit/02-SUBJECT.md has other copies in kit/ than the three sheets: ' + str(others))
NONE_CAM = 'A unit whose test view stands at no picture\'s camera ('
line_is('kit/07-QUALITY-BAR.md', 95, 'one still of every unit at its test view beside its picture', NONE_CAM, '`alligator` and `hands`')
line_is('kit/07-QUALITY-BAR.md', 121, 'Each unit has one fixed test view, `<unit>.test` in `views`', 'The look-sample unit has a second view, `boardwalk.look`')
line_is('kit/07-QUALITY-BAR.md', 216, 'one still of every unit at its test view beside its picture', NONE_CAM, '`alligator` and `hands`')
line_is('kit/08-BUILD-ORDER.md', 136, 'The builder places both in this phase, in the look-sample unit')
line_is('kit/08-BUILD-ORDER.md', 177, 'each unit\'s still beside its picture as it lands', NONE_CAM, 'here `alligator` and `hands`')
line_is('kit/08-BUILD-ORDER.md', 220, 'one still of every unit at its test view beside its picture', NONE_CAM, 'here `alligator` and `hands`')
line_is('kit/09-QA-GAUNTLET.md', 58, 'One still of every unit at its test view beside its picture', NONE_CAM, '`alligator` and `hands`')
# three more, found by the mender and taken by the manager (his mail of 6:17 PM MT, Dec 3, 2026)
line_is('kit/07-QUALITY-BAR.md', 136, 'The walker\'s stills are for the critics.', 'a unit whose test view stands at no picture\'s camera (`alligator` and `hands`) as its still beside its look targets')
line_is('kit/09-QA-GAUNTLET.md', 57, 'Every judged view of `kit/07-QUALITY-BAR.md`, Judged views, captured fresh from the frozen commit', 'a unit whose test view stands at no picture\'s camera, `alligator` and `hands`, beside its look targets')
line_is('AGENTS.md', 176, 'A unit is shown beside its picture, side by side and unmarked.', NONE_CAM + '`alligator` and `hands`; `beside` is "none" in `views`)')
line_is('kit/07-QUALITY-BAR.md', 142, 'a still of the thing alone on plain grey, laid out as its sheet')
line_is('kit/09-QA-GAUNTLET.md', 59, 'every part in `parts/PARTS.json` is `built` or `fallback`')
line_is('kit/09-QA-GAUNTLET.md', 130, '`parts/PARTS.json`: every part `built` or `fallback`.')
line_is('kit/shared/quality-bar.md', 121, '35. A placeholder anywhere in a scene holds its score at 4 or less.')
line_is('kit/addenda/005-calls-of-the-night-sound-test-parts.md', 54, 'Rule 17. `world/inventory.json`', 'The inventory stays as it is')
BOAT_OLD, BOAT_NEW = '%.2f' % F['BOAT_OLD'], '%.2f' % F['BOAT_NEW']
line_is('kit/addenda/008-the-layouts-sixth-pass.md', 41, '"Fallen branch across the planks" by ' + BOAT_OLD + ' m')
line_is('kit/addenda/009-the-layouts-seventh-pass.md', 29, 'Rule 4. Webs across the far end.')
line_is('tools/lib/world-core.mjs', 104, 'its camera words are not understood')
need(cfg['views']['boardwalk.look']['state']['tick'] == F['TICK'], 'views.boardwalk.look.state.tick is not the tick of facts.json: %s' % F['TICK'])
prog = read('kit/PROGRESS.md')
need('\n## Calls by the manager\n' in prog and '\n## Decisions made by the Builder\n' in prog, 'kit/PROGRESS.md has not the two headings the text names')
P = json.loads(read('parts/PARTS.json'))


def rows(o, unit=None):
    if isinstance(o, dict):
        if isinstance(o.get('name'), str) and 'state' in o:
            yield unit, o
        for k, v in o.items():
            yield from rows(v, k if k in cfg['units'] else unit)
    elif isinstance(o, list):
        for v in o:
            yield from rows(v, unit)


ended = [(u, r) for u, r in rows(P) if r['name'].startswith('STAND-IN to the wall: Webs across the far end')]
need(len(ended) == 2 and all(u == 'roots' for u, _ in ended), 'parts/PARTS.json: the rows whose names begin "STAND-IN to the wall: Webs across the far end" are not two rows of the unit roots: ' + str([(u, r['name']) for u, r in ended]))
need(sorted(P['counts']) == ['built', 'fallback', 'stand-in'], 'counts in parts/PARTS.json holds other keys than the three states: ' + str(sorted(P['counts'])))
need(read('parts/PARTS.json') == git_show('parts/PARTS.json'), 'parts/PARTS.json differs from the base commit')
need(subprocess.run(['git', '-C', str(repo), 'status', '--porcelain', '--', 'src', 'tests', 'tools', 'parts'], capture_output=True, text=True).stdout.strip() == '', 'src, tests, tools or parts differs from the base commit')

# ---- what was measured ----
need(all(v['same'] for v in F['TRACE'].values()), 'the take is not the same with the pass: ' + json.dumps(F['TRACE']))
TRACE = 'The performer\'s whole take is the same, tick for tick.'
need(F['TRACE_TICKS'] > 30000, 'the trace is short: %s ticks' % F['TRACE_TICKS'])
need(len(F['DOWN_TICKS']) == 1, 'more than one count of ticks down: ' + str(F['DOWN_TICKS']))
UP = F['UP_TICKS']
UP_TICKS = str(UP[0]) if len(UP) == 1 else '%d to %d' % (UP[0], UP[-1])
need([F['LINES_TRIED'], len(F['OUTER_TICKS'])] == [[0, -0.15, 0.15, -0.3, 0.3], 2], 'the lines across the way down are not the five rule 2 names')
need(F['SHOWS_BASE'][0] == F['SHOWS_WITH'][0] and float(F['HID_FROM']) > float(F['SHOWS_WITH'][0]) and float(F['HID_TO']) < float(F['SHOWS_WITH'][1]),
     'the stretch that shows from LOOK with the pass does not take in the stretch the old branch hid: ' + str(F['SHOWS_WITH']))


def none_or(n):
    return 'none' if n == 0 else '{:,}'.format(n)


# rule 3, the pixels: the sentences are made from the counts, whatever they are; each is [the alligator's own, the old branch covered, the new covers]
PX = F['PIX']
for cam in ('LOOK', 'S02'):
    for part in ('over', 'under'):
        own, was, now_ = PX[cam][part]
        need(own > 0 and 0 <= was <= own and 0 <= now_ <= own, 'the pixels of %s, %s the water line, make no sense: %s' % (cam, part, PX[cam][part]))
# the build's own test passed without and with the pass, at the tick of the config (its shares go into the report, not into the text)
JB, JW = F['JUDGED_BASE'], F['JUDGED_WITH']
need(JB['tick'] == JW['tick'] == F['TICK'] and JB['row'] == JW['row'], 'the build\'s test of the judged tick does not hold one tick and one row without and with the pass')
# rule 3 says the build's own test of that tick passes with this file applied and finds the tick again (the manager's call 3, mail of
# 6:17 PM MT, Dec 3, 2026). facts.json holds JUDGED_WITH only when the test's own log, with the pass applied, shows it passed and printed
# its tick (facts_012.py stops otherwise); the whole run with the pass must hold the file too, and not among its failed files.
JUDGED_TEST = 'tests/creatures/alligator-judged.test.ts'
need(JUDGED_TEST in F['TESTS_WITH']['fileNames'] and JUDGED_TEST not in F['TESTS_WITH']['failedFiles'] and not [r for r in F['TESTS_WITH']['red'] if r[0] == JUDGED_TEST],
     'rule 3 says %s passes with this file applied: the run of the tests with the pass does not show that' % JUDGED_TEST)
need(JW['tick'] == F['TICK'] == cfg['views']['boardwalk.look']['state']['tick'], 'rule 3 says the build\'s test finds the config\'s tick again with this file applied: it found %s' % JW['tick'])
need((repo / JUDGED_TEST).is_file(), 'the base has no ' + JUDGED_TEST)
line_is('tests/creatures/alligator-judged.test.ts', 193, 'of the skin\'s points ${run.keys.map((key, i) => `${shares[i].toFixed(5)} show from ${key}`).join(\' and \')}.')
lo, so, lu, su = PX['LOOK']['over'], PX['S02']['over'], PX['LOOK']['under'], PX['S02']['under']
if lo[1:] == [0, 0] and so[1:] == [0, 0]:
    OVER = 'Over the water line neither branch covers any, from the camera of `LOOK` ({:,} pixels) or of `S02` ({:,}).'.format(lo[0], so[0])
else:
    OVER = 'Over the water line: from the camera of `LOOK` the old branch covered {} of {:,} and the new covers {}; from that of `S02` the old covered {} of {:,} and the new covers {}.'.format(
        none_or(lo[1]), lo[0], none_or(lo[2]), none_or(so[1]), so[0], none_or(so[2]))
PIXELS = OVER + ' Under it, the water drawn clear: from `LOOK` the old covered {} of {:,} and the new covers {}; from `S02` the old covered {} of {:,} and the new covers {}.'.format(
    none_or(lu[1]), lu[0], none_or(lu[2]), none_or(su[1]), su[0], none_or(su[2]))
need(F['WORLD'] == [44, 45] and len(F['WORLD_FAILS']) == 1 and F['WORLD_FAILS'][0].startswith('FAIL  view causeway.head has its camera: its camera words are not understood'),
     '`npm run world` is not 44 of 45 with the one red of the new view: ' + str(F['WORLD']) + ' ' + str(F['WORLD_FAILS']))
TB, TW = F['TESTS_BASE'], F['TESTS_WITH']
need(not TW['emptyFailedFiles'] and not TB['emptyFailedFiles'], 'a test file failed with no failed test in it')
# the base run (the same commit without the pass) holds every file that is red with the pass: no test of those is red there
need(all(r[0] in TB['fileNames'] for r in TW['red']), 'a file that is red with the pass was not run at the base commit')
BOTH_RED = [r for r in TW['red'] if [r[0], r[1]] in [[x[0], x[1]] for x in TB['red']]]
need(not TB['red'] and not BOTH_RED and not F['GONE_RED'], 'a test is red at the base commit: name it by file and line under "Red before and after" first: ' + str(TB['red']))
checks = ['- `npm run world`: {} of {} checks pass. `tools/lib/world-core.mjs`, line 104, does not know the camera words of `causeway.head`. '
          'Those words stand as written and the build\'s tool learns them. This is no mismatch of `world/` and needs no `FOR THE MANAGER:` line.'.format(*F['WORLD']),
          '- The site builds.',
          '- Tests, {} files (all but `tests/hands/reading.test.mjs`, not run: UNKNOWN): {} passed, {} failed; {:,} tests: {:,} passed, {} failed, {} skipped.'.format(
              TW['files'], TW['filesPassed'], TW['filesFailed'], TW['tests'], TW['passed'], TW['failed'], TW['skipped'])]
# the three tests that turn red through this file: the text of rule 5 is written for these three and no other
WORLD_T, MODELS_T, GLB = 'tests/tools/world.test.mjs', 'src/scenes/boardwalk/models.test.ts', 'public/models/boardwalk/fallen-branch-across-the-planks.glb'
WANT_RED = [[MODELS_T, 'the built models of the boardwalk stands each model where world/layout.json has its thing', 334],
            [WORLD_T, 'world: the checks fails when a world file is not the one the config names', 24],
            [WORLD_T, 'world: the checks passes on the world as it is committed', 16]]
need(sorted(F['NEW_RED']) == sorted(WANT_RED) == sorted(TW['red']), 'the tests that are red with the pass are not the three that rule 5 is written for: ' + str(TW['red']))
need(TW['filesFailed'] == 2 and TW['failed'] == 3, 'not 2 files and 3 tests are red with the pass')
line_is(WORLD_T, 16, 'expect(lines.filter((l) => !l.ok)).toEqual([]);')
line_is(WORLD_T, 24, 'expect(bad.length).toBe(1);')
line_is(MODELS_T, 334, 'expect(min[i], `${thing.file} axis ${i}`).toBeLessThanOrEqual(solid.centre[i] + 0.05);')
need((repo / GLB).is_file(), 'not found in the repo: ' + GLB)
checks += ['- Red through rule 6: `%s`, lines 16 and 24, by the same camera words.' % WORLD_T,
           '- Red through rule 1: `%s`, line 334: the branch\'s built model still stands where the branch lay.' % MODELS_T,
           '- Red before and after: none. All of these are the build\'s to mend.']
CHECKS = '\n'.join(checks)

# ---- fill ----
text = (here / 'template_012.md').read_text(encoding='utf-8')
need(not re.search(r'[0-9a-f]{64}', text), 'the template holds a typed sha256')
FILL = {'CLOCK': clock, 'CHAT': CHAT, 'NEW_CENTRE': json.dumps(new['centre']), 'NEW_SIZE': json.dumps(new['size']), 'NEW_TURN': json.dumps(new['turn_y_deg']),
        'LAID_M': json.dumps(new['size'][0]), 'TOP_M': '%.2f' % top, 'RISE_M': json.dumps(RISE), 'SIDE_M': SIDE, 'LATE_S': LATE,
        'DOWN_TICKS': str(F['DOWN_TICKS'][0]), 'UP_TICKS': UP_TICKS, 'BOAT_NEW': BOAT_NEW, 'BOAT_OLD': BOAT_OLD, 'TRACE': TRACE,
        'HID_FROM': F['HID_FROM'], 'HID_TO': F['HID_TO'], 'TICK': str(F['TICK']), 'TESTED': tested, 'CHECKS': CHECKS, 'SHA': sha,
        'SHEET_A': str(SHEET_A), 'SHEET_B': str(SHEET_B), 'OUTER_DOWN': str(F['OUTER_TICKS'][0]), 'OUTER_UP': str(F['OUTER_TICKS'][1]),
        'SHOWS_FROM': F['SHOWS_WITH'][0], 'SHOWS_TO': F['SHOWS_WITH'][1], 'PIXELS': PIXELS,
        }
for k, v in FILL.items():
    need('{{' + k + '}}' in text, 'the template has no {{' + k + '}}')
    text = text.replace('{{' + k + '}}', v)
need('{{' not in text and '}}' not in text, 'a placeholder is left: ' + ', '.join(sorted(set(re.findall(r'\{\{[^}]*\}?\}?', text)))))
need(re.findall(r'[0-9a-f]{64}', text) == [sha], 'the text does not hold the layout\'s sha256 exactly once')

NAME = '012-the-fallen-branch-a-close-view-an-ended-part.md'
LINE = (
    "- `" + NAME + "`, from the manager, Dec 3, 2026, after the build started: the fallen branch, a close view of a causeway head, a part that an addendum ends. "
    "Its Part A is the eighth pass of `world/layout.json`: \"Fallen branch across the planks\" is laid where `S02` has it, on the deck at the broken end, "
    "and it stops no body (`units.boardwalk.build.noStop`); with it the layout's sha in the config changes. "
    "Its Part B writes the view `causeway.head` into `views`, the close still of the hero's early test, "
    "and rules in words on how a row of `parts/PARTS.json` carries the mark `ended` when an addendum ends its part by name. "
    "It rewrites no other kit file than two lines of `kit/sheets/boardwalk.md`. It is read whole when it arrives and with the whole readings of a phase.\n"
)


# ---- the house rules a script can hold ----
def house(body, what):
    for n, row in enumerate(body.split('\n'), 1):
        for s in re.split(r'(?<=[.?!])\s+', row):
            if len(s.split()) > 45:
                stop('%s, line %d: a sentence of %d words: %s ...' % (what, n, len(s.split()), s[:70]))
        for t in re.finditer(r'\b\d{1,2}:\d{2}\b( [AP]M)?( MT)?', row):
            if not (t.group(1) and t.group(2)):
                stop('%s, line %d: a time without AM or PM and MT: %s' % (what, n, row[max(0, t.start() - 20):t.end() + 10]))
            if not re.search(r'\bDec \d{1,2}, 2026', row):
                stop('%s, line %d: a time with no date in its line: %s' % (what, n, row[max(0, t.start() - 20):t.end() + 10]))
        if re.search(r'(^|[^*])\*[^*\s][^*]*\*([^*]|$)', row) or re.search(r'^\s+[-*] ', row):
            stop('%s, line %d: italics or a list inside a list' % (what, n))


house(text, 'the addendum')
house(LINE, 'the README line')

# ---- the counts of words ----
# rule 6: the 257 words it had and the two sentences on the unit it stands in (the manager's call D, mail of 5:20 PM MT, Dec 3, 2026)
D_WORDS = 'It stands in the unit `causeway`, not in the look-sample unit. `causeway` has it as a second view, as the look-sample unit has `boardwalk.look`.'
need(text.count('\n- ' + D_WORDS + '\n') == 1, 'rule 6 does not hold the two sentences on the unit the view stands in')
RULE6_WORDS = 257 + len(D_WORDS.split()) + 1
for keep in ('It is not a frame of Review stop 1.', 'No row leaves the register.', 'Nothing in this file lifts a hold or allows a paid call.'):
    need(text.count(keep) == 1, 'the text does not hold, once and word for word: ' + keep)
a, b, c = text.index('Rule 6. A close view of a causeway head.'), text.index('Rule 7. A part that an addendum ends.'), text.index('## What is whose')
W = lambda s: len(s.split())
close, endedw, part_a, shared = W(text[a:b]), W(text[b:c]), W(text[text.index('## Part A'):text.index('## Part B')]), W(text[c:])
rest = W(text) - close - endedw
need((close, endedw) == (RULE6_WORDS, 275), 'rules 6 and 7 count %d and %d words, not %d and 275: their words are the manager\'s and are not to change' % (close, endedw, RULE6_WORDS))
# the manager's bound for all but rules 6 and 7: 920 words (his mail of 6:17 PM MT, Dec 3, 2026: the 884 of the second draft
# stand, no cut, sense goes before the 820 of his mail of 5:20 PM MT, Dec 3, 2026). Over it the maker stops.
REST_BOUND = 920
need(rest <= REST_BOUND, 'all but rules 6 and 7 counts %d words, over the manager\'s bound of %d' % (rest, REST_BOUND))


def minutes(s):
    h, mm, ap = re.fullmatch(r'(\d{1,2}):(\d{2}) ([AP]M)(?: MT)?', s).groups()
    return (int(h) % 12 + (12 if ap == 'PM' else 0)) * 60 + int(mm)


LATE_T = []
for row in text.split('\n'):
    for tm in re.finditer(r'(Dec (\d{1,2}), 2026, )?(\d{1,2}:\d{2} [AP]M) MT(, Dec (\d{1,2}), 2026)?', row):
        day = tm.group(2) or tm.group(5) or '3'
        if day == '3' and minutes(tm.group(3)) > minutes(clock):
            LATE_T.append(tm.group(3) + ' MT')
if LATE_T:
    late = 'the clock given (%s) is earlier than a time of Dec 3, 2026, that the text names: %s' % (clock, ', '.join(sorted(set(LATE_T), key=minutes)))
    if DRY:
        print('WARNING (dry run only; a stop when writing):', late)
    else:
        stop(late)

print('layout sha256', sha, '(its copy under planning/, world.layout.sha256 and the settled point agree; the text prints it once)')
print('clock', clock, 'is the clock of rulings.changed, of the World Layout page and of the settled point; base', base, '; tested', tested)
print('branch: was', json.dumps(old['centre']), json.dumps(old['size']), old['turn_y_deg'], '; is', json.dumps(new['centre']), json.dumps(new['size']), new['turn_y_deg'], '; top over the deck', top, '; rise', RISE)
print('sheet lines', SHEET_A, SHEET_B, '; parts rows found by the beginning of their names:', [r['name'] for _, r in ended])
print('words: all %d; Part A (rules 1 to 5) %d; rule 6 %d; rule 7 %d; the three closing sections %d; all but rules 6 and 7 %d' % (W(text), part_a, close, endedw, shared, rest))
print('README line: %d words' % W(LINE))

if DRY:
    pathlib.Path(sys.argv[7]).write_text(text + '\n=== README line ===\n' + LINE, encoding='utf-8')
    print('dry', len(text.encode('utf-8')), 'bytes; nothing written into the repo')
    sys.exit(0)

out = repo / 'kit' / 'addenda' / NAME
need(not out.exists(), 'already there: ' + str(out))
readme = repo / 'kit' / 'addenda' / 'README.md'
r = readme.read_text(encoding='utf-8')
need(NAME not in r and r.endswith('\n') and r.rstrip('\n').splitlines()[-1].startswith('- `011-'), 'kit/addenda/README.md does not end with the line of 011, or names 012 already')
out.write_text(text, encoding='utf-8')
readme.write_text(r + LINE, encoding='utf-8')
print('written', out, len(text.encode('utf-8')), 'bytes; README line added after the line of 011')
