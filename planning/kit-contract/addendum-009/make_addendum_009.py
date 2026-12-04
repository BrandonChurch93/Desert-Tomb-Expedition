#!/usr/bin/env python3
"""Addendum 009 for the Swamp: fills the template from the repo it is run on, checks it, writes the file and one README line.
Usage: make_addendum_009.py <repo folder> "<clock> MT" <base commit, 7 letters> "<the tests line>" <measured.json> [--dry <out file>]

The repo is the one the pass was applied to (apply_009.py <repo> "<clock> MT"), standing at the base commit.
The tests line reads: "<n> test files (all but tests/hands/reading.test.mjs): <the rest>."
measured.json holds what was measured on the base commit for rule 7: ALLIGATOR_LINE, HAND_TICK, HAND_AFTER, HAND_BEFORE, SHIFT,
WEBS_AFTER, WEBS_BEFORE (all strings).

Found in the repo, and a loud stop if not found: the three rows of the escape's table in src/walk/WALK.md (E13 and E14, E15, E16),
the two lines of the build that say the wave carries the boat, the kit lines the text quotes, the words of addendum 008, rule 10,
that rule 10 leans on, the config's numbers the text names.
Put in from the files, never typed: the layout's sha256 in rule 1. A loud stop if world/layout.json, its copy under planning/,
world.layout.sha256 and the settled point "layout" of config/showcase.json do not all carry the same sha.
Checked, and a loud stop if off: the clock against the applied data, the wave's figures in the text and in the wave's note
against the applied layout (0.005 m), the three lengths of the boat (its line now, the escape's path points 14 to 17, its line
at the commit the build's speed note was written at), the two notes of the layout that rule 12 quotes (at the base commit and
as applied) and its three measures of the two boat boxes, the words rule 12 quotes on the alligators (the layout's note, and
kit/02-SUBJECT.md lines 118 and 132, each at the base commit and as applied), the falling blocks' box over the hall's path and
the second alligator's box against the wading path, the words of addendum 008 on cue C10 that rule 10 quotes, the heading
"Decisions made by the Builder" of kit/PROGRESS.md that rule 12 names, the two ways rules 5 and 12 measure a cut (the leg's own
line, and the walker's body; rule 5's on the layout of the base commit), every sentence at 60 words or under, every time of day
with MT and a date, no placeholder left.
The clock given must not be earlier than a time of Dec 3, 2026, that the text names: a warning with --dry, a stop when writing.
With --dry nothing is written into the repo."""
import hashlib, json, math, pathlib, re, subprocess, sys


def stop(msg):
    sys.exit('STOP (make_addendum_009): ' + msg)


here = pathlib.Path(__file__).parent
if len(sys.argv) not in (6, 8) or (len(sys.argv) == 8 and sys.argv[6] != '--dry'):
    stop('usage: <repo> "<clock> MT" <base7> "<tests line>" <measured.json> [--dry <out>]')
repo = pathlib.Path(sys.argv[1])
clock = sys.argv[2]
if not re.fullmatch(r'(1[0-2]|[1-9]):[0-5][0-9] (AM|PM) MT', clock):
    stop('the clock must read like "1:20 PM MT": ' + repr(clock))
base, tests = sys.argv[3], sys.argv[4]
if not re.fullmatch(r'[0-9a-f]{7}', base):
    stop('the base commit must be 7 hex letters: ' + repr(base))


def read(rel):
    p = repo / rel
    if not p.is_file():
        stop('not found in the repo: ' + rel)
    return p.read_text(encoding='utf-8')


# ---- the repo stands at the base commit ----
head = subprocess.run(['git', '-C', str(repo), 'rev-parse', 'HEAD'], capture_output=True, text=True)
if head.returncode != 0 or not head.stdout.strip().startswith(base):
    stop('the repo is not at commit ' + base + ' (git says: ' + (head.stdout.strip() or head.stderr.strip()) + ')')

# ---- the tests line ----
m = re.fullmatch(r'(\d+) test files \(all but tests/hands/reading\.test\.mjs\): (.+\.)', tests)
if not m or 'passed' not in m.group(2) or 'failed' not in m.group(2):
    stop('the tests line must read "<n> test files (all but tests/hands/reading.test.mjs): <the rest>.": ' + repr(tests))
TEST_FILES, TESTS_REST = m.group(1), m.group(2)

# ---- what was measured for rule 7 ----
measured = json.loads(pathlib.Path(sys.argv[5]).read_text(encoding='utf-8'))
KEYS = ['ALLIGATOR_LINE', 'HAND_TICK', 'HAND_AFTER', 'HAND_BEFORE', 'SHIFT', 'WEBS_AFTER', 'WEBS_BEFORE']
if sorted(measured) != sorted(KEYS):
    stop('measured.json must hold exactly ' + ', '.join(KEYS) + '; it holds ' + ', '.join(sorted(measured)))
for k in KEYS:
    if not (isinstance(measured[k], str) and measured[k].strip()):
        stop('measured.json: ' + k + ' is not a filled string')


def whole(s, k):
    if not re.fullmatch(r'\d{1,3}(,\d{3})*|\d+', s):
        stop('measured.json: ' + k + ' is not a whole number: ' + repr(s))
    return int(s.replace(',', ''))


shift = whole(measured['SHIFT'], 'SHIFT')
webs_diff = whole(measured['WEBS_AFTER'], 'WEBS_AFTER') - whole(measured['WEBS_BEFORE'], 'WEBS_BEFORE')
if not 0 < webs_diff < shift:
    stop('WEBS_AFTER less WEBS_BEFORE is %d and SHIFT is %d: rule 7 says a part of the shift comes from the webs and the rest after' % (webs_diff, shift))

# ---- the applied data: sha, clock ----
lay_raw = (repo / 'world/layout.json').read_bytes()
sha = hashlib.sha256(lay_raw).hexdigest()
if (repo / 'planning/Swamp Temple Expedition - World Layout.json').read_bytes() != lay_raw:
    stop('the copy under planning/ is not world/layout.json')
cfg_text = read('config/showcase.json')
if cfg_text.count(sha) != 2:
    stop('config/showcase.json holds the sha of the layout %d times, not 2: %s' % (cfg_text.count(sha), sha))
L = json.loads(lay_raw.decode('utf-8'))
cfg = json.loads(cfg_text)
if cfg['world']['layout']['sha256'] != sha:
    stop('world.layout.sha256 in config/showcase.json is not the sha of world/layout.json: ' + str(cfg['world']['layout']['sha256']))
point = [s for s in cfg['settled'] if s.get('id') == 'layout']
if len(point) != 1 or ('The layout is final, sha256 ' + sha + ' (') not in point[0]['point']:
    stop('the settled point "layout" of config/showcase.json does not carry the sha of world/layout.json: ' + sha)
changed = L['rulings']['changed']
want = 'Seventh pass, Dec 3, 2026, ' + clock + ':'
if not changed[-1].startswith('Seventh pass, Dec 3, 2026, '):
    stop('the pass is not applied: the last line of rulings.changed is not the seventh pass')
if not changed[-1].startswith(want):
    stop('the clock given (' + clock + ') is not the one in rulings.changed: ' + changed[-1][:48])
paper = [s for s in read('planning/Swamp Temple Expedition - World Layout.md').split('\n') if s.startswith('- Seventh pass, Dec 3, 2026, ')]
if len(paper) != 1 or not paper[0].startswith('- ' + want):
    stop('the clock given (' + clock + ') is not the one in the World Layout page: ' + (paper[0][:50] if paper else 'no line of the pass'))
if cfg_text.count('(the seventh pass, addendum 009, Dec 3, 2026, ') != 1 or '(the seventh pass, addendum 009, Dec 3, 2026, ' + clock + ': ' not in cfg_text:
    stop('the clock given (' + clock + ') is not the one in the settled point of config/showcase.json')

# ---- the build's numbers the text names ----
def need(cond, msg):
    if not cond:
        stop(msg)


need(cfg['performer']['build']['clearWorldM'] == 0.01, 'performer.build.clearWorldM is not 0.01 (rule 7)')
need(cfg['performer']['build']['idleHandM'] == 0.011, 'performer.build.idleHandM is not 0.011 (rule 7)')
SPEED = cfg['units']['escape']['build']['boatSpeedMps']
need(SPEED == 1.3, 'units.escape.build.boatSpeedMps is not 1.3: the seconds of rules 2, 3 and 8 are written at 1.3 m/s')
need('the wave carries the flat boat off' in cfg['units']['escape']['build']['boatSpeedMpsNote'],
     'units.escape.build.boatSpeedMpsNote no longer says "the wave carries the flat boat off" (rule 8)')
NOTE_OLD = 'the line of 34.8 m takes about 27 s'
need(NOTE_OLD in cfg['units']['escape']['build']['boatSpeedMpsNote'],
     'units.escape.build.boatSpeedMpsNote no longer says "' + NOTE_OLD + '" (rule 8, How the Builder logs this)')
need(cfg['walk']['measured']['boatLegM'] == 36.2, 'walk.measured.boatLegM is not 36.2 (rules 1 and 8)')
need(L['eye_height_m'] == 1.65, 'eye_height_m is not 1.65 (rule 10)')
look = read('config/look.json')
need('"lantern-tin"' in look and '"lantern-glass"' in look, 'config/look.json does not carry lantern-tin and lantern-glass (rule 11)')


def line_of(rel, words, what):
    at = [i + 1 for i, s in enumerate(read(rel).split('\n')) if words in s]
    if len(at) != 1:
        stop('%s: looked in %s for one line with "%s" and found %d' % (what, rel, words, len(at)))
    return str(at[0])


def line_is(rel, n, words):
    rows = read(rel).split('\n')
    if len(rows) < n or words not in rows[n - 1]:
        stop('%s line %d does not hold "%s"' % (rel, n, words))


SYSTEM_LINE = line_of('src/scenes/escape/system.ts', 'the flat boat that the wave carries off', 'rule 8, the words that say the wave carries the boat')
ESCAPE_TS_LINE = line_of('src/walk/areas/09-escape.ts', 'the wave reaches the boat: the hull lifts and knocks, and the boat is carried off',
                         'rule 8, the row set off by boarding')
line_is('kit/02-SUBJECT.md', 230, 'It rears before each strike. Step back, then hit it')
line_is('kit/02-SUBJECT.md', 86, 'The boat leg runs from point 14 to the last point, 36.2 m')
a008 = read('kit/addenda/008-the-layouts-sixth-pass.md').split('\n')
r10 = [i for i, s in enumerate(a008) if s.startswith('Rule 10. Where the spider lands.')]
r11 = [i for i, s in enumerate(a008) if s.startswith('Rule 11. ')]
if len(r10) != 1 or len(r11) != 1 or r11[0] < r10[0]:
    stop('addendum 008: rule 10 ("Where the spider lands") and rule 11 not found one after the other')
rule10 = '\n'.join(a008[r10[0]:r11[0]])
C10_ONCE = 'when the table comes to the state of the cut webs'
for words in ('the webs are cut into, and the walker stands 2.5 m or more from the place it lands on',
              'cue C10 goes off where the build sets it off now, ' + C10_ONCE + ', and cue C11 goes with the landing',
              'Until then it is up in the webs, in plain sight, and the webs strain: cue C10 goes off',
              "Whether the strain sounds again while he stays is the builder's."):
    if words not in rule10:
        stop('addendum 008, rule 10, no longer holds "' + words + '" (this addendum, rule 10)')
r5 = [i for i, s in enumerate(a008) if s.startswith("Rule 5. The boat's line out.")]
r6 = [i for i, s in enumerate(a008) if s.startswith('Rule 6. ')]
if len(r5) != 1 or len(r6) != 1 or '`walk.measured.boatLegM` stays 36.2, measured on them' not in '\n'.join(a008[r5[0]:r6[0]]):
    stop('addendum 008, rule 5, no longer says that boatLegM is measured on the path points 14 to 17 (this addendum, rule 8)')
line_is('kit/02-SUBJECT.md', 132, 'two pairs of eyes')
if read('kit/PROGRESS.md').split('\n').count('## Decisions made by the Builder') != 1:
    stop('kit/PROGRESS.md does not hold the heading "## Decisions made by the Builder" once (rule 12, How the Builder logs this)')
line_is('kit/02-SUBJECT.md', 368, 'the boat at the end')
line_is('kit/01-BRIEF.md', 145, 'when the boat carries the walker')
line_is('kit/03-METHOD.md', 256, 'only the crown of the tree above water (settled point SP12), then the wave')
line_is('kit/06-ASSETS.md', 141, 'with skeletons and actions inside')
line_is('kit/08-BUILD-ORDER.md', 101, 'from the inputs of step 3')
line_is('kit/08-BUILD-ORDER.md', 159, 'the wave, seen from the boat')

# ---- the rows of the escape's table in src/walk/WALK.md ----
walk = read('src/walk/WALK.md').split('\n')
tops = [i for i, s in enumerate(walk) if s.startswith('## Area 9 ')]
if len(tops) != 1:
    stop('src/walk/WALK.md: looked for one heading "## Area 9 ..." (the escape) and found %d' % len(tops))
end = next((i for i in range(tops[0] + 1, len(walk)) if walk[i].startswith('## ')), len(walk))


def walk_row(cues, what):
    at = [i + 1 for i in range(tops[0], end)
          if walk[i].startswith('- ') and 'Cue' in walk[i] and all(re.search(r'\b' + c + r' "', walk[i]) for c in cues)]
    if len(at) != 1:
        stop('src/walk/WALK.md, the escape\'s table: looked for one row of %s and found %d (lines %s)' % (what, len(at), at))
    return at[0]


W1, W2, W3 = walk_row(['E13', 'E14'], 'E13 and E14'), walk_row(['E15'], 'E15'), walk_row(['E16'], 'E16')
if len({W1, W2, W3}) != 3:
    stop('src/walk/WALK.md: the rows of E13 and E14, E15 and E16 are not three rows: %s' % [W1, W2, W3])

# ---- the wave by the boat's metres, from the applied layout ----
def area(i):
    return [a for a in L['areas'] if a['id'] == i][0]


def solid(i, name):
    f = [s for s in area(i)['solids'] if s['name'] == name]
    if len(f) != 1:
        stop('the layout has %d solids named "%s" in area %s' % (len(f), name, i))
    return f[0]


b9, wv = solid('9', 'Flat boat, waiting'), solid('9', 'The wave')
bl = [(p[0], p[2]) for p in b9['line']]
seg = [math.dist(bl[i], bl[i + 1]) for i in range(len(bl) - 1)]
tot = sum(seg)
half = b9['size'][2] / 2
f0, tr = wv['centre'][2] + wv['size'][2] / 2, wv['travel'][2]


def boat_z(mm):
    mm = max(0.0, min(tot, mm)); i = 0
    while i < len(seg) - 1 and mm > seg[i]:
        mm -= seg[i]; i += 1
    return bl[i][1] + (bl[i + 1][1] - bl[i][1]) * mm / seg[i]


def front(mm):
    return f0 + tr * mm / tot


def meet(off):
    lo, hi = 0.0, tot
    for _ in range(200):
        mid = (lo + hi) / 2
        if front(mid) < boat_z(mid) + off:
            lo = mid
        else:
            hi = mid
    return lo


p916 = area('9')['path'][16]
if (p916['p'][0], p916['p'][2]) != bl[2] or p916['stop_s'] != 6:
    stop('area 9, path, index 16 is no longer the 6 s look back at the boat line\'s third corner')
M_MEET, M_LEAVE = meet(-half), meet(half)
LOOK_FROM = seg[0] + seg[1]
LOOK_TO = LOOK_FROM + 6 * SPEED
WAVE = {
    'the boat line (m)': tot, 'front meets the temple-side end (boat metre)': M_MEET, 'front leaves the far end (boat metre)': M_LEAVE,
    'look back from (boat metre)': LOOK_FROM, 'look back to (boat metre)': LOOK_TO,
    'stretch from the look back to the meeting (m)': M_MEET - LOOK_FROM, 'speed bound (m/s)': (M_MEET - LOOK_FROM) / 6,
    'look back ends (s)': LOOK_TO / SPEED, 'front meets the boat (s)': M_MEET / SPEED, 'line ends (s)': tot / SPEED,
    'picture 14\'s moment (s)': 10.5 / SPEED, 'wave speed (m/s)': tr / (tot / SPEED),
    'front at boat metre 10.5 (z)': front(10.5), 'front off the temple-side end at metre 10.5 (m)': boat_z(10.5) - half - front(10.5),
    'causeway from (boat metre)': (4 - f0) * tot / tr, 'causeway to (boat metre)': (20 - f0) * tot / tr,
}
# the three lengths written for the boat (rule 8): its line now, the path points 14 to 17, its line when the build's note was written
p9 = area('9')['path']
if len(p9) != 18 or area('9').get('boat_from_index') != 15 or not p9[14]['note'].startswith('Into the boat'):
    stop('area 9, path: point 14 is no longer "Into the boat", or the path no longer ends at point 17')
WAVE['the escape\'s path points 14 to 17 (m)'] = sum(math.dist(p9[i]['p'], p9[i + 1]['p']) for i in range(14, 17))
if round(WAVE['the escape\'s path points 14 to 17 (m)'], 1) != cfg['walk']['measured']['boatLegM']:
    stop('the path points 14 to 17 are %.4f m and do not read walk.measured.boatLegM to one decimal' % WAVE['the escape\'s path points 14 to 17 (m)'])
NOTE_AT = '5f24357'


def git_show(what):
    r = subprocess.run(['git', '-C', str(repo), 'show', what], capture_output=True, text=True)
    if r.returncode != 0:
        stop('git show ' + what + ' failed: ' + r.stderr.strip()[:200])
    return r.stdout


if NOTE_OLD not in git_show(NOTE_AT + ':config/showcase.json') or NOTE_OLD in git_show(NOTE_AT + '^:config/showcase.json'):
    stop('commit ' + NOTE_AT + ' is not the commit that first wrote "' + NOTE_OLD + '" into config/showcase.json')
old9 = [a for a in json.loads(git_show(NOTE_AT + ':world/layout.json'))['areas'] if a['id'] == '9'][0]
oldb = [s for s in old9['solids'] if s['name'] == 'Flat boat, waiting']
if len(oldb) != 1:
    stop('the layout at commit ' + NOTE_AT + ' has no one solid "Flat boat, waiting" in area 9')
WAVE['the boat line when the build\'s note was written (m)'] = sum(math.dist(a, b) for a, b in zip(oldb[0]['line'], oldb[0]['line'][1:]))
if '%.1f' % WAVE['the boat line when the build\'s note was written (m)'] != '34.8':
    stop('the boat line at commit %s is %.4f m and does not read 34.8 to one decimal' % (NOTE_AT, WAVE['the boat line when the build\'s note was written (m)']))
# rule 12, the one flat boat: the two notes it quotes, at the base commit and as applied; the build's name for the part
NOTE_W = 'The same boat as at the landing.'
NOTE_L = ('At the end it waits at the foot of the causeway flight (area 9), about 43 m from here in a straight line. '
          'RULED: the flood lifts it off its mooring and the water running in toward the temple carries it there.')
for what, lay in (('at commit ' + base, json.loads(git_show(base + ':world/layout.json'))), ('as applied', L)):
    by = {a['id']: a for a in lay['areas']}
    nw = [s['note'] for s in by['9']['solids'] if s['name'] == 'Flat boat, waiting']
    nl = [s['note'] for s in by['1']['solids'] if s['name'] == 'Flat boat']
    if len(nw) != 1 or not nw[0].startswith(NOTE_W + ' '):
        stop('the layout %s: the note of "Flat boat, waiting" (area 9) does not begin "%s" (rule 12)' % (what, NOTE_W))
    if len(nl) != 1 or not nl[0].endswith(NOTE_L):
        stop('the layout %s: the note of "Flat boat" (area 1) does not end with the two sentences rule 12 quotes' % what)
# rule 12, the other solids of area 9: the words quoted on the alligators, at the base commit and as applied
NOTE_A = 'where the way in left it lying (the end of the line of area 1)'
NOTE_A2 = 'Field "line" is the second animal, near left (this box, which stands at the start of the line)'
KIT_118 = 'one on the way in (areas 1, 2 and 2a)'
KIT_132 = 'There is one on the way in, the big one.'
for what, lay, kit in (('at commit ' + base, json.loads(git_show(base + ':world/layout.json')), git_show(base + ':kit/02-SUBJECT.md')),
                       ('as applied', L, read('kit/02-SUBJECT.md'))):
    na = [s['note'] for a in lay['areas'] if a['id'] == '9' for s in a['solids'] if s['name'] == 'Alligators scattering from the wave']
    if len(na) != 1 or na[0].count('Field "line_2" is the big one, on the right: it starts ' + NOTE_A + ',') != 1 or na[0].count(NOTE_A2) != 1:
        stop('the layout %s: the note of "Alligators scattering from the wave" no longer says that the big one starts "%s", or that its box is the second animal\'s (rule 12)' % (what, NOTE_A))
    rows = kit.split('\n')
    if len(rows) < 132 or rows[117].count(KIT_118) != 1 or not rows[117].startswith('| Big alligator |') or rows[131].count(KIT_132) != 1:
        stop('kit/02-SUBJECT.md %s: line 118 does not hold "%s" once in the row of the big alligator, or line 132 does not hold "%s" once (rule 12)' % (what, KIT_118, KIT_132))
if read('src/scenes/escape/parts.json').count('"id": "escape.flat-boat-waiting"') != 1:
    stop('src/scenes/escape/parts.json does not hold the part escape.flat-boat-waiting once (rule 12)')
b1 = solid('1', 'Flat boat')
if (b9.get('turn_y_deg') or 0) != 0 or (b1.get('turn_y_deg') or 0) != 0:
    stop('one of the two boat boxes is turned: rule 12 measures them unturned')


def box(s, at=None):
    c = at or (s['centre'][0], s['centre'][2])
    return (c[0] - s['size'][0] / 2, c[0] + s['size'][0] / 2, c[1] - s['size'][2] / 2, c[1] + s['size'][2] / 2)


def to_box(q, r):
    """Distance of a point to a box seen from above; less than 0 inside it, by its depth."""
    dx, dz = max(r[0] - q[0], 0, q[0] - r[1]), max(r[2] - q[1], 0, q[1] - r[3])
    if dx > 0 or dz > 0:
        return math.hypot(dx, dz)
    return -min(q[0] - r[0], r[1] - q[0], q[1] - r[2], r[3] - q[1])


def leg_to_box(a, b, r, n=20000):
    return min(to_box((a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n), r) for k in range(n + 1))


# rule 5, why 9:3 and 9:4 moved: the leg from 9:3 to 9:4 against the head, on the layout of the base commit (before this pass)
BODY = cfg['walk']['bodyWidthM']
if BODY != 0.4:
    stop('walk.bodyWidthM is not 0.4 (rules 1, 5 and 12)')
base9 = [a for a in json.loads(git_show(base + ':world/layout.json'))['areas'] if a['id'] in ('7', '9')]
HEAD = 'Carved head on the back wall, right (ring)'
bh = [s for a in base9 if a['id'] == '7' for s in a['solids'] if s['name'] == HEAD]
bp = [a['path'] for a in base9 if a['id'] == '9']
if len(bh) != 1 or (bh[0].get('turn_y_deg') or 0) != 0 or len(bp) != 1 or len(bp[0]) < 5:
    stop('the layout at commit ' + base + ' has no one unturned solid "' + HEAD + '" in area 7, or no path points 9:3 and 9:4 (rule 5)')
WAVE['before the pass, the line of leg 9:3 to 9:4 inside the head (m)'] = -leg_to_box(
    (bp[0][3]['p'][0], bp[0][3]['p'][2]), (bp[0][4]['p'][0], bp[0][4]['p'][2]), box(bh[0]), 200000)
WAVE['before the pass, the body on leg 9:3 to 9:4 inside the head (m)'] = WAVE['before the pass, the line of leg 9:3 to 9:4 inside the head (m)'] + BODY / 2
if WAVE['before the pass, the line of leg 9:3 to 9:4 inside the head (m)'] <= 0:
    stop('at commit ' + base + ' the leg from 9:3 to 9:4 does not cut into "' + HEAD + '": rule 5 says it did before this pass')
p2a, p3 = area('2a')['path'], area('3')['path']
if len(p2a) != 4 or not p3[0]['note'].startswith('Out of the water onto the flight'):
    stop('area 2a no longer has four path points, or area 3 no longer starts at the foot of the flight (rule 12)')
WAVE['the way in\'s leg inside the box of the waiting boat (m)'] = -leg_to_box((p2a[3]['p'][0], p2a[3]['p'][2]), (p3[0]['p'][0], p3[0]['p'][2]), box(b9))
WAVE['the walker\'s body on that leg inside the box of the waiting boat (m)'] = WAVE['the way in\'s leg inside the box of the waiting boat (m)'] + BODY / 2
if WAVE['the way in\'s leg inside the box of the waiting boat (m)'] <= 0:
    stop('the way in\'s leg from area 2a, index 3, to area 3, index 0, no longer runs through the box of "Flat boat, waiting" (rule 12)')
r1 = box(b1)
WAVE['the boat\'s box at its line\'s end to the landing boat\'s box (m)'] = math.hypot(
    max(box(b9, bl[-1])[0] - r1[1], r1[0] - box(b9, bl[-1])[1], 0), max(box(b9, bl[-1])[2] - r1[3], r1[2] - box(b9, bl[-1])[3], 0))
esc = [(q['p'][0], q['p'][2]) for q in p9]
WAVE['the escape\'s path and the boat\'s line, least to the landing boat\'s box (m)'] = min(
    [leg_to_box(esc[i], esc[i + 1], r1, 2000) for i in range(len(esc) - 1)] + [leg_to_box(bl[i], bl[i + 1], r1, 2000) for i in range(len(bl) - 1)])
if b9['line'][-1][2] != 56.8:
    stop('the boat\'s line no longer ends at z 56.8 (rule 12)')
al = solid('9', 'Alligators scattering from the wave')


# rule 12, the other solids of area 9
def corners(s):
    """A box seen from above, turned as the layout's turned boxes are: its long (z) axis lies along (sin t, cos t)."""
    t_ = math.radians(s.get('turn_y_deg') or 0)
    c, n = math.cos(t_), math.sin(t_)
    hx, hz = s['size'][0] / 2, s['size'][2] / 2
    return [(s['centre'][0] + ox * c + oz * n, s['centre'][2] - ox * n + oz * c) for ox, oz in ((-hx, -hz), (hx, -hz), (hx, hz), (-hx, hz))]


def to_edge(q, a, b):
    dx, dz = b[0] - a[0], b[1] - a[1]
    k = max(0.0, min(1.0, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dz) / (dx * dx + dz * dz)))
    return math.hypot(q[0] - (a[0] + k * dx), q[1] - (a[1] + k * dz))


def to_turned(q, r):
    """Distance of a point to a turned box seen from above; 0 inside it."""
    side = [(q[0] - r[i][0]) * -(r[(i + 1) % 4][1] - r[i][1]) + (q[1] - r[i][1]) * (r[(i + 1) % 4][0] - r[i][0]) for i in range(4)]
    if all(x >= 0 for x in side) or all(x <= 0 for x in side):
        return 0.0
    return min(to_edge(q, r[i], r[(i + 1) % 4]) for i in range(4))


if abs(math.degrees(math.atan2(al['line'][1][0] - al['line'][0][0], al['line'][1][2] - al['line'][0][2])) - al['turn_y_deg']) > 0.05 or \
        [al['centre'][0], al['centre'][2]] != [al['line'][0][0], al['line'][0][2]]:
    stop('the box of "Alligators scattering from the wave" is no longer turned along its line, or no longer stands at the line\'s start (rule 12)')
ra = corners(al)
wade = [(q['p'][0], q['p'][2]) for q in area('2')['path'][-1:] + p2a + p3[:1]]      # the broken end, the crossing's four points, the foot of the flight
WAVE['the second alligator\'s box at rest to the way in\'s wading path (m)'] = min(
    to_turned((a[0] + (b[0] - a[0]) * k / 20000, a[1] + (b[1] - a[1]) * k / 20000), ra) for a, b in zip(wade, wade[1:]) for k in range(20001))
fb = solid('9', 'Falling blocks in the hall')
if (fb.get('turn_y_deg') or 0) != 0:
    stop('the box of "Falling blocks in the hall" is turned: rule 12 measures it unturned')
FB_Y = (fb['centre'][1] - fb['size'][1] / 2, fb['centre'][1] + fb['size'][1] / 2)
FB_Z = (fb['centre'][2] - fb['size'][2] / 2, fb['centre'][2] + fb['size'][2] / 2)
p6 = [(q['p'][0], q['p'][2]) for q in area('6')['path']]
WAVE['the hall\'s path to the falling blocks\' box (m)'] = min(leg_to_box(p6[i], p6[i + 1], box(fb)) for i in range(len(p6) - 1))
if FB_Y != (3.0, 3.5) or FB_Z != (-22.0, -21.5):
    stop('the box of "Falling blocks in the hall" is no longer at y 3.0 to 3.5 and z -22.0 to -21.5: y %s, z %s (rule 12)' % (FB_Y, FB_Z))
if abs(WAVE['the hall\'s path to the falling blocks\' box (m)']) > 1e-6 or max(q['p'][1] for q in area('6')['path']) >= FB_Y[0]:
    stop('the way in\'s path in the hall no longer runs under the edge of the box of "Falling blocks in the hall": %.4f m from it (rule 12)'
         % WAVE['the hall\'s path to the falling blocks\' box (m)'])
WAVE['front at the end of line (boat metre)'] = (al['line'][-1][2] - f0) * tot / tr
WAVE['front at the end of line_2 (boat metre)'] = (al['line_2'][-1][2] - f0) * tot / tr

text = (here / 'template_009.md').read_text(encoding='utf-8')
note = wv['note']


def figure(where, src, pattern, key, tol, group=1):
    """One figure as written, against the same figure from the applied layout."""
    f = re.findall(pattern, src)
    if len(f) != 1:
        stop('%s: looked for one "%s" and found %d' % (where, pattern, len(f)))
    got = float(f[0] if isinstance(f[0], str) else f[0][group - 1])
    if abs(got - WAVE[key]) > tol + 1e-9:
        stop('%s: %s is written %s and the layout gives %.4f (off by more than %s)' % (where, key, got, WAVE[key], tol))


# the metres the manager's call names: to 0.005 m
T = 0.005
figure('template, rule 2', text, r'temple-side end at metre ([0-9.]+) and leaves', 'front meets the temple-side end (boat metre)', T)
figure('template, rule 2', text, r'far end of the boat at metre ([0-9.]+)\.', 'front leaves the far end (boat metre)', T)
figure('template, rule 2', text, r'starts at boat metre ([0-9.]+)\.', 'look back from (boat metre)', T)
figure('template, rule 2', text, r'it ends at metre ([0-9.]+) \(', 'look back to (boat metre)', T)
figure('template, rule 3', text, r'\(boat metres ([0-9.]+) to [0-9.]+ at 1\.3 m/s\)', 'look back from (boat metre)', T)
figure('template, rule 3', text, r'\(boat metres [0-9.]+ to ([0-9.]+) at 1\.3 m/s\)', 'look back to (boat metre)', T)
figure('template, rule 2', text, r'its stretch of ([0-9.]+) m only', 'stretch from the look back to the meeting (m)', T)
figure('template, rule 2', text, r"share of its ([0-9.]+) m line", 'the boat line (m)', T)
figure('the wave\'s note in the layout', note, r'temple-side end at metre ([0-9.]+) \(', 'front meets the temple-side end (boat metre)', T)
figure('the wave\'s note in the layout', note, r'leaves its far end at metre ([0-9.]+),', 'front leaves the far end (boat metre)', T)
figure('the wave\'s note in the layout', note, r"share of its ([0-9.]+) m line", 'the boat line (m)', T)
figure('template, rule 8', text, r'\"Flat boat, waiting\"\), ([0-9.]+) m since the sixth pass', 'the boat line (m)', T)
figure('template, rule 8', text, r'path points 14 to 17 \(([0-9.]+) m\), which mark the leg', 'the escape\'s path points 14 to 17 (m)', T)
figure('template, rule 8', text, r'before the sixth pass \(([0-9.]+) m\)\.', 'the boat line when the build\'s note was written (m)', T)
figure('template, How the Builder logs this', text, r'in the layout is ([0-9.]+) m, which takes', 'the boat line (m)', T)
if text.count('at commit `' + NOTE_AT + '`') != 1 or text.count('\"' + NOTE_OLD + '\"') != 1:
    stop('the template does not name commit ' + NOTE_AT + ' once, or does not quote the build\'s note once')
figure('template, rule 12', text, r'"Flat boat, waiting", up to ([0-9.]+) m inside it', 'the way in\'s leg inside the box of the waiting boat (m)', T)
figure('template, rule 12', text, r"The ([0-9.]+) m is the leg's own line; the walker's body, 0\.4 m wide, reaches [0-9.]+ m inside\.", 'the way in\'s leg inside the box of the waiting boat (m)', T)
figure('template, rule 12', text, r"the walker's body, 0\.4 m wide, reaches ([0-9.]+) m inside\.", 'the walker\'s body on that leg inside the box of the waiting boat (m)', T)
figure('template, rule 5', text, r"the walker's body, 0\.4 m wide, on the leg from 9:3 to 9:4 cut ([0-9.]+) m into \"" + re.escape(HEAD) + '"',
       'before the pass, the body on leg 9:3 to 9:4 inside the head (m)', T)
figure('template, rule 5', text, r"The leg's own line cut ([0-9.]+) m into it\.", 'before the pass, the line of leg 9:3 to 9:4 inside the head (m)', 0.0005)
if text.count('which goes off once, "' + C10_ONCE + '"') != 1:
    stop('the template does not quote addendum 008 on cue C10 once, word for word (rule 10)')
figure('template, rule 12', text, r"the boat's box stands ([0-9.]+) m from the box of the landing's", 'the boat\'s box at its line\'s end to the landing boat\'s box (m)', T)
figure('template, rule 12', text, r'nearer to that box than ([0-9.]+) m', 'the escape\'s path and the boat\'s line, least to the landing boat\'s box (m)', T)
if text.count('"' + NOTE_W + '"') != 1 or text.count('"' + NOTE_L + '"') != 1:
    stop('the template does not quote each of the two layout notes of rule 12 once, word for word')
figure('template, rule 12', text, r'turned along its line as the layout has it, stands ([0-9.]+) m from the way in\'s wading path',
       'the second alligator\'s box at rest to the way in\'s wading path (m)', T)
if text.count('the big one starts "' + NOTE_A + '", in the words of the layout\'s note') != 1:
    stop('the template does not quote the alligators\' note of rule 12 once, word for word')
if text.count('`kit/02-SUBJECT.md`, as at commit {BASE7}, says so at line 118 ("' + KIT_118 + '") and at line 132 ("' + KIT_132 + '")') != 1:
    stop('the template does not quote kit/02-SUBJECT.md lines 118 and 132 (rule 12) once, word for word, as at the base commit')
if text.count('the box is at y 3.0 to 3.5, and the way in\'s path in the hall runs under its edge at z -22.0 to -21.5') != 1:
    stop('the template does not give the falling blocks\' box once as the maker checks it: y 3.0 to 3.5, z -22.0 to -21.5 (rule 12)')
if text.count('For "The wave", rule 2 says so.') != 1 or text.count('Rule in words: no wave is in the scene before the boat leaves the flight.') != 1:
    stop('rule 12 leans on rule 2 for the wave, and rule 2 no longer says "no wave is in the scene before the boat leaves the flight"')
# the figures written to one decimal or as a bound: to half of their last place
figure('template, How the Builder logs this', text, r'which takes ([0-9.]+) s at 1\.3 m/s', 'line ends (s)', 0.05)
figure('template, rule 2', text, r'stays under ([0-9.]+) m/s', 'speed bound (m/s)', 0.005)
figure('template, rule 2', text, r'it ends at metre [0-9.]+ \(([0-9.]+) s\)', 'look back ends (s)', 0.05)
figure('template, rule 2', text, r'front meets the boat at ([0-9.]+) s', 'front meets the boat (s)', 0.05)
figure('template, rule 2', text, r'the line ends at ([0-9.]+) s', 'line ends (s)', 0.05)
figure('template, rule 2', text, r"moment comes at ([0-9.]+) s", "picture 14's moment (s)", 0.05)
figure('template, rule 2', text, r'then runs at ([0-9.]+) m/s', 'wave speed (m/s)', 0.005)
figure('template, rule 2', text, r'stands at z ([0-9.]+) at boat metre 10\.5', 'front at boat metre 10.5 (z)', 0.05)
figure('template, rule 2', text, r'moment, ([0-9.]+) m off the boat', 'front off the temple-side end at metre 10.5 (m)', 0.05)
figure('template, rule 2', text, r'during boat metres ([0-9.]+) to [0-9.]+\.', 'causeway from (boat metre)', 0.05)
figure('template, rule 2', text, r'during boat metres [0-9.]+ to ([0-9.]+)\. ', 'causeway to (boat metre)', 0.05)
figure('template, rule 9', text, r'at boat metres ([0-9.]+) and [0-9.]+ \(MEASURED', 'front at the end of line (boat metre)', 0.05)
figure('template, rule 9', text, r'at boat metres [0-9.]+ and ([0-9.]+) \(MEASURED', 'front at the end of line_2 (boat metre)', 0.05)
figure('the wave\'s note in the layout', note, r'\(([0-9.]+) s at 1\.3 m/s', 'front meets the boat (s)', 0.05)
if M_MEET <= LOOK_TO:
    stop('at %.2f m/s the 6 s look back ends at boat metre %.2f, after the front meets the boat at %.2f: rules 2 and 3 say before' % (SPEED, LOOK_TO, M_MEET))

# ---- fill ----
FILL = dict(measured)
FILL.update(BASE7=base, TEST_FILES=TEST_FILES, TESTS_REST=TESTS_REST, WEBS_DIFF=format(webs_diff, ','),
            SYSTEM_LINE=SYSTEM_LINE, ESCAPE_TS_LINE=ESCAPE_TS_LINE, WALK_E13_E14=str(W1), WALK_E15=str(W2), WALK_E16=str(W3),
            LAYOUT_SHA=sha)
if re.search(r'[0-9a-f]{64}', text):
    stop('the template holds a typed sha256: the layout\'s sha is put in from the files only')
if '{CLOCK} MT' not in text:
    stop('the template has no {CLOCK} MT')
text = text.replace('{CLOCK} MT', clock)
for k, v in FILL.items():
    if '{' + k + '}' not in text:
        stop('the template has no {' + k + '}')
    text = text.replace('{' + k + '}', v)
if '{' in text or '}' in text:
    stop('a placeholder is left: ' + ', '.join(sorted(set(re.findall(r'\{[^}]*\}?', text)))))
if re.findall(r'[0-9a-f]{64}', text) != [sha]:
    stop('the text does not hold the layout\'s sha256 exactly once: ' + ', '.join(re.findall(r'[0-9a-f]{64}', text)))

NAME = '009-the-layouts-seventh-pass.md'
LINE = (
    "- `" + NAME + "`, from the manager, Dec 3, 2026, after the build started: the seventh pass of `world/layout.json`. "
    "Its Part A re-lays the wave on the picture's order (starting at z 0.0 when the boat leaves the flight), mends the sinking note, "
    "and widens \"Webs across the far end\" to 5.0 m. "
    "It moves three flooded-room path points clear of walls and carved heads without changing any one-decimal walk figure. "
    "It extends area 1 to z 90 with `line_in` on the flat boat and `line_before` on the landing alligator, and it updates the layout's sha in `config/showcase.json`. "
    "Its Part B rules in words on the escape's timing, cues, hull lift, alligators, spider rest, the build's findings through 9:40 AM MT, Dec 3, 2026, the one flat boat and the escape's other solids on the way in, and changes no data. "
    "It rewrites no kit file. It is read whole when it arrives and with the whole readings of a phase; Part A of 007 stays what is read after a compaction.\n"
)

# ---- the house rules a script can hold: sentence length, and MT and a date on every time ----
def house(body, what):
    rule11 = False
    for n, row in enumerate(body.split('\n'), 1):
        if row.startswith('Rule ') or row.startswith('## '):
            rule11 = row.startswith('Rule 11.') and 'Every time in this rule is of Dec 3, 2026.' in row
        for s in re.split(r'(?<=[.?!])\s+', row):
            if len(s.split()) > 60:
                stop('%s, line %d: a sentence of %d words: %s ...' % (what, n, len(s.split()), s[:70]))
        for t in re.finditer(r'\b\d{1,2}:\d{2}\b( [AP]M)?( MT)?', row):
            if not (t.group(1) and t.group(2)):
                stop('%s, line %d: a time without AM or PM and MT: %s' % (what, n, row[max(0, t.start() - 20):t.end() + 10]))
            if not (rule11 or re.search(r'\bDec \d{1,2}, 2026', row)):
                stop('%s, line %d: a time with no date in its line: %s' % (what, n, row[max(0, t.start() - 20):t.end() + 10]))


house(text, 'the addendum')
house(LINE, 'the README line')


def minutes(s):
    h, mm, ap = re.fullmatch(r'(\d{1,2}):(\d{2}) ([AP]M)(?: MT)?', s).groups()
    return (int(h) % 12 + (12 if ap == 'PM' else 0)) * 60 + int(mm)


# the addendum's own time is the clock given, of Dec 3, 2026: it may not be earlier than a time of that day the text names
LATE = []
for row in text.split('\n'):
    for tm in re.finditer(r'(Dec (\d{1,2}), 2026, )?(\d{1,2}:\d{2} [AP]M) MT(, Dec (\d{1,2}), 2026)?', row):
        day = tm.group(2) or tm.group(5) or '3'      # a time with no date beside it stands in a line or a rule of Dec 3, 2026 (checked above)
        if day == '3' and minutes(tm.group(3)) > minutes(clock):
            LATE.append(tm.group(3) + ' MT')
if LATE:
    late = 'the clock given (%s) is earlier than %d time(s) of Dec 3, 2026, that the text names: %s' % (clock, len(LATE), ', '.join(sorted(set(LATE), key=minutes)))
    if len(sys.argv) == 8:
        print('WARNING (dry run only; a stop when writing):', late)
    else:
        stop(late)

print('layout sha256', sha, '(its copy under planning/, world.layout.sha256 and the settled point agree; rule 1 prints it)')
print('boat lengths: line %.4f m; path points 14 to 17 %.4f m; line at commit %s %.4f m' % (
    tot, WAVE['the escape\'s path points 14 to 17 (m)'], NOTE_AT, WAVE['the boat line when the build\'s note was written (m)']))
print('clock', clock, 'is the clock of rulings.changed, of the World Layout page and of the settled point')
print('wave: boat line %.4f m; meets %.3f; leaves %.3f; look back %.3f to %.3f; stretch %.3f m; speed bound %.4f m/s' % (
    tot, M_MEET, M_LEAVE, LOOK_FROM, LOOK_TO, M_MEET - LOOK_FROM, (M_MEET - LOOK_FROM) / 6))
print('rule 12: way in leg %.4f m inside the waiting boat\'s box; boat boxes %.4f m apart at the line\'s end; path and line least %.4f m' % (
    WAVE['the way in\'s leg inside the box of the waiting boat (m)'], WAVE['the boat\'s box at its line\'s end to the landing boat\'s box (m)'],
    WAVE['the escape\'s path and the boat\'s line, least to the landing boat\'s box (m)']))
print('rule 5, before the pass: the line of leg 9:3 to 9:4 %.4f m inside the head, the body %.4f m; rule 12: the body %.4f m inside the waiting boat\'s box' % (
    WAVE['before the pass, the line of leg 9:3 to 9:4 inside the head (m)'], WAVE['before the pass, the body on leg 9:3 to 9:4 inside the head (m)'],
    WAVE['the walker\'s body on that leg inside the box of the waiting boat (m)']))
print('rule 12, the other solids: the second alligator\'s box, turned %.1f deg, %.4f m from the wading path; the falling blocks\' box y %s to %s, z %s to %s, the hall\'s path %.4f m from it' % (
    al['turn_y_deg'], WAVE['the second alligator\'s box at rest to the way in\'s wading path (m)'], FB_Y[0], FB_Y[1], FB_Z[0], FB_Z[1],
    abs(WAVE['the hall\'s path to the falling blocks\' box (m)'])))
print('WALK.md rows: E13 and E14 line %d, E15 line %d, E16 line %d; system.ts line %s; 09-escape.ts line %s; webs %d of %d ticks' % (
    W1, W2, W3, SYSTEM_LINE, ESCAPE_TS_LINE, webs_diff, shift))

if len(sys.argv) == 8:
    pathlib.Path(sys.argv[7]).write_text(text + '\n=== README line ===\n' + LINE, encoding='utf-8')
    print('dry', len(text), 'bytes;', len(text.split()), 'words; nothing written into the repo')
    sys.exit(0)

out = repo / 'kit' / 'addenda' / NAME
if out.exists():
    stop('already there: ' + str(out))
readme = repo / 'kit' / 'addenda' / 'README.md'
r = readme.read_text(encoding='utf-8')
if NAME in r or not r.endswith('\n') or not r.rstrip('\n').splitlines()[-1].startswith('- `008-'):
    stop('kit/addenda/README.md does not end with the line of 008, or names 009 already')
out.write_text(text, encoding='utf-8')
readme.write_text(r + LINE, encoding='utf-8')
print('written', out, len(text), 'bytes; README line added')
