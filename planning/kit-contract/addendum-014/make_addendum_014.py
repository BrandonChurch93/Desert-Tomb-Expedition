#!/usr/bin/env python3
"""Addendum 014 for the Swamp: fills the manager's text from the repo it is run on, checks it, writes the file and one README line.
Usage: make_addendum_014.py <repo folder> "<clock> MT" <base commit, 7 letters> <tested commit, 7 letters> <facts.json> [--dry <out file>]

The repo is the one the pass was applied to (apply_014.py <repo> "<clock> MT"), standing at the base commit.
The tested commit is the one the scratch stood on, with the pass applied, when the tests of facts.json ran; rule 4 names it.
It is the base commit, or the base differs from it in nothing but kit/CLOCK.json, kit/PROGRESS.md, files under planning/
(the build's log and the manager's papers) and the two files of addendum 013 if it landed first (its file, new, and one line
more of kit/addenda/README.md): a loud stop otherwise, and then the tests are run again on the base.
facts.json is what facts_014.py gathered from the raw outputs of measure_014.py, the tests and `npm run world`.

The text is the manager's: TEXT_014_from_manager.md beside this script, as it stands when the script runs. The script fills
[CLOCK], [SHA256], [DEG], [TESTED] and the bullets of rule 4, and puts in the mender's figure where the text's figure did not
come out by script (each such place is printed as a MARK). The README line is the text's, after "=== README line ===".

Checked, and a loud stop if off: the repo at the base commit; world/layout.json, its copy under planning/, world.layout.sha256
and the settled point "layout" carry one sha; the clock is the one of rulings.changed, of the World Layout page and of the
settled point; the layout differs from the base in the fire's p and note, the note of "Right wall, upper, near", the note of
"Roots sprawling over the floor on the path" and one line of rulings.changed, and in nothing else; `differences` is 9 lines and the config says 9; the config differs in three keys;
the fire's p and note are those the text prints; the void holds the reader's point; the slot and what covers it; the three
falls (line 192's, the new one, the one from the wall's face) recomputed from the points; every kit line, addendum line and
log line the text cites still says what the text takes it to say; the old point, the old patch and "67 degrees" stand in no
other line of the kit, the config or the build's code than those the text names; no sheet copies a changed entry; every
name of a solid, a pier and a picture is the layout's; the figures of rule 5 against facts.json; the beam's sums of rule 1
(the band through the void's whole box, the patch a beam lays when the inner face's edge alone cuts it) from the layout's
boxes and points; Part C: every quoted piece of kit/08-BUILD-ORDER.md (lines 89, 102, 106), of kit/03-METHOD.md (line 192)
and of views.causeway.head.camera letter for letter, rules 54 and 56 of addendum 005 and rules 6 and 7 of addendum 012 at
their lines, the register's three states and its mark `sample`, the manager's sum of rule 7 (the eye under the platform's
top) and the two figures of the lead's that the layout's boxes give (the platform's end before the face, the path's nearest
reach); rule 5's new lines (the far end of the solid over the murals, the reader's figures, the lead's 1.146 m against the mail as
the manager filed it, the share of the patch that the box of the roots over the floor hides from the camera of picture 07);
rule 6's last bullet (the merge commit and its time by git, the gate's note at the lines the text names, the two sentences
of the manager's sent mail of 5:49 PM MT); `npm run world` and the tests against facts.json: rule 4 is written for the green
case alone and any red is a loud stop; the counts of words and of sentences are printed; every sentence at 45 words or under
(a colon or a semicolon ends no sentence); every time of day with MT and a date in its line; no placeholder
left; the sha in the text is the files'. A NOTE line is printed for a thing the manager is told and the script does not stop on.
The clock given must not be earlier than a time of Dec 3, 2026, that the text names: a warning with --dry, a stop when writing.
With --dry nothing is written into the repo."""
import os
import hashlib, json, math, pathlib, re, subprocess, sys


def stop(msg):
    sys.exit('STOP (make_addendum_014): ' + msg)


here = pathlib.Path(__file__).parent
if len(sys.argv) not in (6, 8) or (len(sys.argv) == 8 and sys.argv[6] != '--dry'):
    stop('usage: <repo> "<clock> MT" <base7> <tested7> <facts.json> [--dry <out>]')
repo = pathlib.Path(sys.argv[1])
clock, base, tested = sys.argv[2], sys.argv[3], sys.argv[4]
DRY = len(sys.argv) == 8
if not re.fullmatch(r'(1[0-2]|[1-9]):[0-5][0-9] (AM|PM) MT', clock):
    stop('the clock must read like "7:20 PM MT": ' + repr(clock))
if not re.fullmatch(r'[0-9a-f]{7}', base) or not re.fullmatch(r'[0-9a-f]{7}', tested):
    stop('the base commit and the tested commit must be 7 hex letters each: ' + repr(base) + ' ' + repr(tested))
F = json.loads(pathlib.Path(sys.argv[5]).read_text(encoding='utf-8'))
MARKS = []
NOTES = []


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


def grep(word, *paths):
    """file:line of every line that holds the word, in the tracked files under the paths."""
    r = subprocess.run(['git', '-C', str(repo), 'grep', '-n', '-F', word, '--'] + list(paths), capture_output=True, text=True)
    return sorted(':'.join(x.split(':')[:2]) for x in r.stdout.split('\n') if x)


# ---- the repo stands at the base commit ----
head = subprocess.run(['git', '-C', str(repo), 'rev-parse', 'HEAD'], capture_output=True, text=True)
need(head.returncode == 0 and head.stdout.strip().startswith(base), 'the repo is not at commit ' + base + ' (git says: ' + (head.stdout.strip() or head.stderr.strip()) + ')')
moved = subprocess.run(['git', '-C', str(repo), 'diff', '--name-only', tested, base], capture_output=True, text=True)
need(moved.returncode == 0, 'git does not know the tested commit ' + tested)
A013 = 'kit/addenda/013-the-alligator-gives-way-the-boat-is-not-left.md'     # addendum 013 may land first (the manager's mail of Dec 3, 2026, 7:44 PM MT): its file, new, and one line more of the README
other_files = [f for f in moved.stdout.split('\n') if f and f not in ('kit/CLOCK.json', 'kit/PROGRESS.md', A013, 'kit/addenda/README.md') and not f.startswith('planning/')]
need(not other_files, 'between the tested commit %s and the base %s more differs than kit/CLOCK.json, kit/PROGRESS.md, planning/ and the two files of addendum 013: %s. Run the tests again on the base.' % (tested, base, ', '.join(other_files)))
moved_files = [f for f in moved.stdout.split('\n') if f]
if A013 in moved_files or 'kit/addenda/README.md' in moved_files:
    was = subprocess.run(['git', '-C', str(repo), 'show', tested + ':kit/addenda/README.md'], capture_output=True, text=True).stdout.rstrip('\n').split('\n')
    now = subprocess.run(['git', '-C', str(repo), 'show', base + ':kit/addenda/README.md'], capture_output=True, text=True).stdout.rstrip('\n').split('\n')
    need(now[:-1] == was and now[-1].startswith('- `013-the-alligator-gives-way-the-boat-is-not-left.md`'), 'between the tested commit and the base kit/addenda/README.md differs in more than one line more, the line of addendum 013')
    need(subprocess.run(['git', '-C', str(repo), 'cat-file', '-e', tested + ':' + A013], capture_output=True).returncode != 0 and subprocess.run(['git', '-C', str(repo), 'cat-file', '-e', base + ':' + A013], capture_output=True).returncode == 0,
         'the file of addendum 013 is not new between the tested commit and the base')
    NOTES.append('addendum 013 landed between the tested commit %s and the base %s: its file and its README line. The tests of rule 4 ran without it.' % (tested, base))

# ---- the manager's text ----
TEXT_FILE = here / 'TEXT_014_from_manager.md'
if os.environ.get('TEXT_014'):          # another text than the manager's newest: for a dry draft only
    if not DRY:
        stop('TEXT_014 names another text: that is for a dry draft only')
    TEXT_FILE = pathlib.Path(os.environ['TEXT_014'])
    print('NOTE: the text is read from', TEXT_FILE)
SOURCE = TEXT_FILE.read_text(encoding='utf-8')
need(SOURCE.count('\n=== README line ===\n') == 1, 'the text has not one "=== README line ==="')
text, LINE = SOURCE.split('\n=== README line ===\n')
text = text.rstrip('\n') + '\n'
LINE = LINE.strip('\n') + '\n'
need(LINE.count('\n') == 1 and LINE.startswith('- `014-the-layouts-ninth-pass.md`, from the manager, Dec 3, 2026, after the build started: '), 'the README line is not one line that names the file and the day')
need(not re.search(r'[0-9a-f]{64}', SOURCE), 'the text holds a typed sha256')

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
want = 'The layout is final, sha256 ' + sha + ' (the ninth pass, addendum 014, Dec 3, 2026, ' + clock + ': '
need(len(point) == 1 and want in point[0]['point'], 'the settled point "layout" does not carry the sha and the clock given (' + clock + ')')
need(point[0]['point'].endswith('), with nine differences.'), 'the settled point "layout" does not end "with nine differences."')
changed = L['rulings']['changed']
need(changed[-1].startswith('Ninth pass, Dec 3, 2026, ' + clock + ':'), 'the last line of rulings.changed is not the ninth pass at the clock given: ' + changed[-1][:48])
need(changed[:-1] == L0['rulings']['changed'], 'rulings.changed differs from the base commit in more than its last line')
FLOOR = 'Roots sprawling over the floor on the path'
need(changed[-1].endswith('The box of "' + FLOOR + '" is a start, by its note: the roots are laid by picture 07 and the floor under the patch stays bare. differences stays 9. No box, path point, line or camera moves.'), 'the line of the pass does not end as the manager wrote it')
need('the slot over it no opening, the box of the roots over the floor a start by its note, no box, path point, line or camera changed; before it the eighth pass' in point[0]['point'], 'the settled point "layout" has not the manager\'s words on the box of the roots over the floor')
paper = [s for s in read('planning/Swamp Temple Expedition - World Layout.md').split('\n') if s.startswith('- Ninth pass, Dec 3, 2026, ')]
need(len(paper) == 1 and paper[0].startswith('- ' + changed[-1]), 'the World Layout page has no line of the ninth pass at the clock given')
need('and its ninth pass, Dec 3, 2026)' in cfg['world']['stillOpenNote'], 'world.stillOpenNote does not name the ninth pass')

# ---- the layout: four things, and nothing else ----
FIRE, NEAR, FAR = 'Gap high in the right wall', 'Right wall, upper, near', 'Right wall, upper, far'


def area6(lay):
    a = [x for x in lay['areas'] if x['id'] == '6']
    need(len(a) == 1 and a[0]['name'] == 'The hall of roots', 'area 6 is not "The hall of roots"')
    return a[0]


def solid(lay, name, kind=None):
    s = [x for x in area6(lay)['solids'] if x['name'] == name and (kind is None or x['kind'] == kind)]
    need(len(s) == 1, 'not one solid "%s" in area 6' % name)
    return s[0]


def fire_of(lay):
    f = [x for x in area6(lay)['fires'] if x['name'] == FIRE]
    need(len(f) == 1, 'not one fire "%s" in area 6' % FIRE)
    return f[0]


def span(s):
    need(s['shape'] == 'box' and s['turn_y_deg'] == 0, '"%s" is not a box that stands square' % s['name'])
    return [(round(c - d / 2, 6), round(c + d / 2, 6)) for c, d in zip(s['centre'], s['size'])]


new, old = fire_of(L), fire_of(L0)
same = json.loads(json.dumps(L))
fire_of(same).update({'p': old['p'], 'note': old['note']})
solid(same, NEAR)['note'] = solid(L0, NEAR)['note']
solid(same, FLOOR, 'root')['note'] = solid(L0, FLOOR, 'root')['note']
same['rulings']['changed'] = L0['rulings']['changed']
need(same == L0, 'the layout differs from the base commit in more than the fire\'s p and note, the notes of "%s" and "%s" and one line of rulings.changed' % (NEAR, FLOOR))
OLD_FLOOR_NOTE = 'About 12 in all, up to 0.12 thick; the path steps over them.'
floor = solid(L, FLOOR, 'root')
need(solid(L0, FLOOR, 'root')['note'] == OLD_FLOOR_NOTE and floor['note'] == OLD_FLOOR_NOTE + ' Ninth pass (addendum 014): this box is a start. The roots are laid by picture 07, where 4 to 5 run from the left wall\'s roots over the floor to about x -0.1 at z -16.2 (ESTIMATED), and the floor under the gap\'s bright patch stays bare.',
     'the note of "%s" is not the manager\'s (his mail of Dec 3, 2026, 7:44 PM MT)' % FLOOR)
need((floor['centre'], floor['size'], floor['turn_y_deg']) == ([0.3, 0.05, -16.5], [3.0, 0.1, 0.4], 30), 'the box of "%s" is not the one the manager\'s mail names' % FLOOR)
need(L['differences'] == L0['differences'] and len(L['differences']) == 9 and cfg['world']['layout']['differences'] == 9, '`differences` is not the 9 lines of the base commit, or the config does not say 9')
void = solid(L, FIRE, 'void')
need(new['p'] == void['centre'] and new['p'] != old['p'] and new['note'] != old['note'], 'the fire does not stand at the centre of the void of the same name')
near_note = solid(L, NEAR)['note']
need(solid(L0, NEAR)['note'] == '' and near_note == 'Ninth pass (addendum 014): the slot between this box and "%s", at z -18 to -17, is no opening. It lies behind the vault\'s courses and no light comes in through it. The gap is the void "%s".' % (FAR, FIRE),
     'the note of "%s" is not the manager\'s' % NEAR)
need(read('world/inventory.json') == git_show('world/inventory.json'), 'world/inventory.json differs from the base commit: addendum 005, rule 17, has it untouched')

# ---- the config: three keys, and no other ----
other = json.loads(json.dumps(cfg))
other['world']['layout']['sha256'] = cfg0['world']['layout']['sha256']
other['world']['stillOpenNote'] = cfg0['world']['stillOpenNote']
for s, s0 in zip(other['settled'], cfg0['settled']):
    if s.get('id') == 'layout':
        need(s['point'] != s0['point'] and s['from'] == s0['from'] + '; the ninth pass is the manager\'s (addendum 014, Dec 3, 2026)', 'the entry "layout" of settled: its point and its from are not both changed as the text says')
        s['point'], s['from'] = s0['point'], s0['from']
need(other == cfg0, 'config/showcase.json differs from the base commit in a key the text does not name')
need(cfg['manager']['words'].startswith('Brandon, Dec 1, 2026, 3:44 PM MT: '), 'manager.words does not begin with Brandon\'s words of Dec 1, 2026, 3:44 PM MT')
CHAT = cfg['manager']['chat']
need(text.count('The manager\'s chat: ' + CHAT + ' (`manager.chat`).') == 1, 'the text does not hold manager.chat as the config has it')
need(subprocess.run(['git', '-C', str(repo), 'status', '--porcelain', '--', 'src', 'tests', 'tools', 'parts', 'kit'], capture_output=True, text=True).stdout.strip() == '', 'src, tests, tools, parts or kit differs from the base commit before the maker wrote')

# ---- rule 1: what the text prints of the fire is what the layout holds ----
J = lambda v: json.dumps(v)
need(text.count('- New `p`: %s, the centre of the void of the same name. It was %s.' % (J(new['p']), J(old['p']))) == 1, 'rule 1 does not print the fire\'s new p and its old p as the layout and the base commit have them')
need(text.count('- New `note`: "' + new['note'] + '"\n') == 1, 'rule 1 does not print the fire\'s new note letter for letter')
need(old['note'] == 'Slants down to the left; bright patch about 2 m long on the floor near (0.6, 0, -17.5).', 'the fire\'s old note is not the one the text speaks of')
PATCH = [0.35, 0, -16.95]
need('on the floor near (0.35, 0, -16.95)' in new['note'] and 'about 0.9 m long' in new['note'] and 'near [0.35, 0, -16.95]' in text, 'the patch\'s point is not (0.35, 0, -16.95) in the note and in rule 3')
# the reader's point, as the text has it, inside the void; the old point above the frame; the patch on the floor
m = re.search(r"falls on the wall's inner face at y ([0-9.]+), z (-[0-9.]+), inside the void\. The old point lies above the frame\.", text)
need(m, 'rule 1 has not the sentence on the bright core and the old point')
FACE = [span(void)[0][0], float(m.group(1)), float(m.group(2))]
need(FACE[0] == 2.5 and all(lo <= v <= hi for v, (lo, hi) in zip(FACE, span(void))), 'the void does not hold the point %s' % FACE)
need(F['VOID_SPAN'] == [list(x) for x in span(void)], 'facts.json has another void than the layout')
need(abs(F['CORE_ON_FACE'][1] - FACE[1]) <= 0.006 and abs(F['CORE_ON_FACE'][2] - FACE[2]) <= 0.006, 'the core\'s place by script (%s) is not the text\'s' % F['CORE_ON_FACE'])
need(F['OLD_FIRE_PIXEL'][1] < 0, 'by script the old point does not lie above the frame')
m = re.search(r'the patch lies on the floor at x (-?[0-9.]+) to ([0-9.]+), z (-[0-9.]+) to (-[0-9.]+)\. It is about 0\.9 m long; the old note had about 2 m\.', text)
need(m, 'rule 1 has not the sentence on the patch')
px, pz = F['PATCH_ON_FLOOR']['x'], F['PATCH_ON_FLOOR']['z']
need(all(abs(a - b) <= 0.05 for a, b in zip([float(g) for g in m.groups()], [px[0], px[1], pz[0], pz[1]])), 'the patch on the floor by script (%s, %s) is not the text\'s' % (px, pz))
need(abs((float(m.group(1)) + float(m.group(2))) / 2 - PATCH[0]) < 1e-9 and abs((float(m.group(3)) + float(m.group(4))) / 2 - PATCH[2]) < 1e-9, 'the patch\'s point is not the middle of the patch the text gives')
need(L['differences'][1].startswith('07 (weak pass): look target only for the camera height.'), '`differences` has not picture 07 as a weak pass')
need('Placed from picture 07 by its solved camera' in void['note'], 'the void\'s note does not say that it was placed from picture 07 by its solved camera')
cams = [c for a in L['areas'] for c in a.get('cameras', []) if c['scene'][:2] in ('07', '08', '13')]
need(len(cams) == 3 and all(c['p'] == cams[0]['p'] and c['look_at'] == cams[0]['look_at'] and c['vfov_deg'] == cams[0]['vfov_deg'] for c in cams), 'pictures 07, 08 and 13 have not one camera in the layout')

# ---- rule 2: the slot, from the boxes ----
ns, fs = span(solid(L, NEAR)), span(solid(L, FAR))
need(ns[0] == fs[0] == (2.5, 3.3) and ns[1] == fs[1] == (4.9, 6.5) and (fs[2][1], ns[2][0]) == (-18.0, -17.0), 'the slot between the two upper boxes is not z -18 to -17, y 4.9 to 6.5')
need(text.count('leave a slot at z -18 to -17, from y 4.9 to 6.5. It lies behind courses 2 and 3 of the vault on the right, and no light comes in through it.') == 1, 'rule 2 has not the slot as the boxes give it')
c2, c3, crown = span(solid(L, 'Stepped vault, course 2, right')), span(solid(L, 'Stepped vault, course 3, right')), span(solid(L, 'Vault crown, entry end'))
for c in (c2, c3):
    need(c[0][1] == 2.5 and c[2][0] <= -18.0 and c[2][1] >= -17.0, 'a course of the vault on the right does not stand against the slot\'s inner face')
need(c2[1][0] <= 4.9 and c2[1][1] == c3[1][0] and c3[1][1] >= 6.5 - 0.0101, 'courses 2 and 3 on the right do not cover the slot\'s inner face but for 0.01 m at its top: %s %s' % (c2[1], c3[1]))
OPEN = round(6.5 - c3[1][1], 4)
need(F['SLOT_COVERS'] == ['Stepped vault, course 2, right', 'Stepped vault, course 3, right'] and F['SLOT_OPEN_Y'] == ([[c3[1][1], 6.5]] if OPEN > 0 else []), 'facts.json has another cover of the slot than the layout: %s %s' % (F['SLOT_COVERS'], F['SLOT_OPEN_Y']))
if OPEN > 0:
    need(F['SLOT_STRIP'] and not F['SLOT_STRIP']['reachesBelowCourse3Left'] and crown[1][0] == 6.5 and crown[2][0] <= -18.0, 'the strip left open at the slot\'s top could light more than the top of course 3 on the left')


# ---- rule 3: the falls, from the points ----
def fall(a, b):
    return math.degrees(math.atan2(a[1] - b[1], math.hypot(a[0] - b[0], a[2] - b[2])))


line_is('kit/03-METHOD.md', 192, 'at [2.9, 5.4, -17.5]', 'near [0.6, 0, -17.5]', 'a fall of about 67 degrees', 'The site sun\'s direction is not used inside',
        'the site sun stands 15 degrees over the horizon on arrival, and the shafts of the pictures fall far steeper', 'The builder aims each opening\'s light so that its shaft and its bright patch fall where the unit\'s picture and the layout\'s note put them, and logs the direction.')
for w in ('It has the gap "at [2.9, 5.4, -17.5]", its patch "near [0.6, 0, -17.5]" and "a fall of about 67 degrees".',
          'and the fall is about [DEG] degrees from `p`. From the wall\'s inner face, where rule 1 has the cutting edge, it is about 47: the manager\'s mail of Dec 3, 2026, 6:21 PM MT had that figure.'):
    need(text.count(w) == 1, 'rule 3 does not hold: ' + w)
need(old['p'] == [2.9, 5.4, -17.5] and round(fall(old['p'], [0.6, 0, -17.5])) == 67, 'line 192\'s 67 degrees does not follow from its two points')
DEG_NEW, DEG_FACE = fall(new['p'], PATCH), fall(FACE, PATCH)
need(round(DEG_NEW, 2) == F['DEG_NEW'] and round(DEG_FACE, 2) == F['DEG_FACE'] and F['DEG_192'] == round(fall(old['p'], [0.6, 0, -17.5]), 2), 'the falls of facts.json are not those of the layout\'s points')
need(round(DEG_FACE) == 47, 'the fall from the wall\'s inner face is not about 47 degrees: %.2f' % DEG_FACE)
DEG = str(round(DEG_NEW))
# rule 3, the reader's two sentences: where a light of each fall lays the patch across the hall when the void's edge on the inner face cuts it
need(text.count('Cut on that face, a light that falls at about 47 degrees lays the patch across the hall within about 0.1 m of where `S07` has it. One that falls as from `p` lays it about 0.4 m further left. '
                'Both are MEASURED by a reader of the manager from the layout\'s points.') == 1, 'rule 3 has not the reader\'s two sentences on where each fall lays the patch')
need(L['sun']['on_arrival']['height_deg'] == 15 and DEG_NEW > 2 * 15, 'the site sun is not 15 degrees on arrival, or the new fall is not far steeper')
# rule 1, the beam through the void: the band through the whole box, and the patch when the inner face's edge alone cuts
wall = span(solid(L, 'Right wall, lower'))
TALL, THICK = round(span(void)[1][1] - span(void)[1][0], 6), round(span(void)[0][1] - span(void)[0][0], 6)
need(wall[0] == span(void)[0] == (2.5, 3.3) and wall[2][0] <= span(void)[2][0] and wall[2][1] >= span(void)[2][1], 'the void does not pass through "Right wall, lower" from x 2.5 to 3.3')
DROP_P = (new['p'][1] - PATCH[1]) / (new['p'][0] - PATCH[0])                       # the fall for each metre across the wall, from p
DROP_FACE = [(y - PATCH[1]) / (2.5 - PATCH[0]) for y in (FACE[1], new['p'][1])]    # from the inner face: the core's point, the void's middle
BAND = TALL - THICK * DROP_P
m = re.search(r"[Tt]hrough the void's whole box, ([0-9.]+) m tall in a wall ([0-9.]+) m thick, a straight beam that falls from `p` to the patch passes as a band ([0-9.]+) m high\. It lays no patch 0\.9 m long\.", text)
need(m, 'rule 1 has not the sentence on the band through the void\'s whole box')
need(float(m.group(1)) == TALL and float(m.group(2)) == THICK and m.group(3) == '%.3f' % BAND, 'the band through the void\'s whole box is %.3f m (%.1f m tall, %.1f m thick, a fall of %.4f for each metre across) by the layout, not as the text has it' % (BAND, TALL, THICK, DROP_P))
need(BAND / DROP_P < 0.2, 'the band lays a patch of %.2f m, not far under 0.9 m' % (BAND / DROP_P))
LAYS = sorted(TALL / d for d in [DROP_P] + DROP_FACE)
def laid_across(q):                                                                # x of the patch a light from q to PATCH lays, cut by the void's edge at x 2.5
    return sorted(2.5 + y * (PATCH[0] - q[0]) / (q[1] - PATCH[1]) for y in span(void)[1])
ACROSS_FACE, ACROSS_P = laid_across(FACE), laid_across(new['p'])
READ_X = F['FLOOR_ROOTS']['patch']['x']                                            # the reader's patch across the hall, as the note has it
need(max(abs(a - b) for a, b in zip(ACROSS_FACE, READ_X)) <= 0.15, 'cut on the inner face, a light of the fall from the core\'s point lays the patch at x %.2f to %.2f by the layout, not within about 0.1 m of %s' % (ACROSS_FACE[0], ACROSS_FACE[1], READ_X))
need(all(0.3 <= b - a <= 0.5 for a, b in zip(ACROSS_P, READ_X)), 'cut on the inner face, a light of the fall from `p` lays the patch at x %.2f to %.2f by the layout, not about 0.4 m left of %s' % (ACROSS_P[0], ACROSS_P[1], READ_X))
need(text.count('So the edge that cuts this shaft is the void\'s edge on the wall\'s inner face, at x 2.5. Line 192 has the shaft "cut by the opening\'s own edge".') == 1
     and text.count('Cut so, a beam lays a patch 0.8 to 0.9 m long across the hall (MEASURED by the same helper).') == 1, 'rule 1 has not the two sentences on the cutting edge and the patch a beam lays')
need(text.count('It lays no patch 0.9 m long. STATED by the build\'s lead, Dec 3, 2026, 6:56 PM MT; MEASURED by a helper of the manager from the layout\'s points.') == 1, 'rule 1 does not say who stated and who measured the band')
WIDE = round(span(void)[2][1] - span(void)[2][0], 6)
m = re.search(r'Along the hall the opening is ([0-9.]+) m wide, and the reader has the patch at ([0-9.]+) m: there the builder shapes the shaft by the still\. Rule 5 has roots in front of the gap, and line 192 has the light cut by what hangs in it\. How the build cuts the shaft is the builder\'s, logged\.', text)
need(m and float(m.group(1)) == WIDE and abs(float(m.group(2)) - (pz[1] - pz[0])) <= 0.011 and text.count('in front of the gap, feet on the plinth') == 1,
     'rule 1 has not the sentences on the patch along the hall as the void (%s m wide along the hall) and the reader\'s patch (z %s) give them, or rule 5 has no roots in front of the gap' % (WIDE, pz))
need(round(LAYS[0], 1) == 0.8 and round(LAYS[-1], 1) == 0.9, 'cut by the inner face\'s edge alone a beam lays %.2f to %.2f m by the layout, not 0.8 to 0.9' % (LAYS[0], LAYS[-1]))
line_is('kit/03-METHOD.md', 192, 'cut by the opening\'s own edge and by what hangs in the light')
prog = read('kit/PROGRESS.md')
need(any('Dec 3, 2026, 6:21 PM MT, by mail' in r and 'a fall of about 47 degrees' in r and '[2.5, 2.63, -18.04]' in r for r in prog.split('\n')), 'kit/PROGRESS.md has no line of the manager\'s mail of Dec 3, 2026, 6:21 PM MT with the 47 degrees')
need('\n## Calls by the manager\n' in prog and '\n## Decisions made by the Builder\n' in prog, 'kit/PROGRESS.md has not the two headings the text names')

# ---- the lines the text cites, each as it stands in the repo ----
line_is('kit/addenda/009-the-layouts-seventh-pass.md', 112, 'Dressed meshes passing rough layout solids', 'are allowed as dressed geometry so long as the walker\'s path stays clear')
line_is('kit/02-SUBJECT.md', 100, '| Root curtains over the murals | 6 |', 'the murals show the order of the rings clearly enough to read')
line_is('kit/02-SUBJECT.md', 66, '| 6 | The hall of roots | 07, 08, 13 |', 'Settled (SP4), from `world/layout.json`: 15 m long, 5 m wide, 6.5 m high.')
line_is('kit/00-README.md', 37, '`world/layout.json`. It beats an ESTIMATED size read off a picture (`settled`, SP4).')
line_is('kit/02-SUBJECT.md', 169, '| 6 |', 'Gold-white shaft through the gap high on the right, bright floor patch ESTIMATED 2 m long.')
ROW169 = read('kit/02-SUBJECT.md').split('\n')[168]
need(read('kit/sheets/hands.md').split('\n')[244] == ROW169 and read('kit/sheets/spider.md').split('\n')[130] == ROW169, 'line 245 of kit/sheets/hands.md or line 131 of kit/sheets/spider.md is not the copy of line 169 of kit/02-SUBJECT.md')
line_is('kit/addenda/005-calls-of-the-night-sound-test-parts.md', 54, 'Rule 17. `world/inventory.json`', 'The inventory stays as it is')
# where the old values stand: no other line of the kit, the config or the build's code than those the text names
SCOPE = ('kit', 'config', 'src', 'tests', 'tools', 'parts', 'AGENTS.md')
for word, where in (('5.4, -17.5', ['kit/03-METHOD.md:192']), ('0.6, 0, -17.5', ['kit/03-METHOD.md:192']), ('67 degrees', ['kit/03-METHOD.md:192']),
                    ('about 2 m long on the floor', []), ('patch ESTIMATED 2 m long', ['kit/02-SUBJECT.md:169', 'kit/sheets/hands.md:245', 'kit/sheets/spider.md:131']),
                    (FIRE, [])):
    got = [g for g in grep(word, *SCOPE) if not g.startswith('kit/PROGRESS.md:')]
    need(got == sorted(where), '"%s" stands at %s, not at %s alone' % (word, got, where))
# the names of the two solids whose notes change: in the register and in the hall's list of parts alone (their lines move with the build); the old note of the roots over the floor in no file of the build
for word in (NEAR, FLOOR):
    got = sorted(set(g.split(':')[0] for g in grep(word, *SCOPE) if not g.startswith('kit/PROGRESS.md:')))
    need(got == ['parts/PARTS.json', 'src/scenes/roots/parts.json'], 'the name "%s" stands in %s, not in the register and the hall\'s list of parts alone' % (word, got))
need(not grep('the path steps over them', *SCOPE), 'the old note of "%s" stands in a file of the kit, the config or the build' % FLOOR)
need(text.count('`kit/03-METHOD.md`, line 192, is read with rule 3. `kit/02-SUBJECT.md`, line 169, has the patch "ESTIMATED 2 m long", and so have its copies, `kit/sheets/hands.md`, line 245, and `kit/sheets/spider.md`, line 131: they are read with rule 1.') == 1,
     '"What it changes" does not name line 192, line 169 and its two copies as the repo has them')

# ---- rule 5: the names and the figures ----
for name in ('Hanging roots, thick, near left', 'Hanging roots, thick, right (over the murals)', 'Murals on the right wall', FLOOR, 'Square pier, right 2', 'Square pier, left 2'):
    solid(L, name)
    need(text.count('"' + name + '"') >= 1, 'rule 5 does not name "%s"' % name)
for pic in ('S07', 'S08', 'S13'):
    need(pic in cfg['pictures'] if isinstance(cfg.get('pictures'), dict) else ('"%s"' % pic) in cfg_text, 'the config does not know the picture ' + pic)
stops = [p['p'] for p in area6(L)['path'] if p.get('stop_s')]
need([0.8, 0, -16.0] in stops and [0, 0, -16.0] in stops, 'area 6 has not the murals\' stop and the fight\'s ground on its path')
need(solid(L, 'Floor slabs')['size'][0] == 5.0 and span(solid(L, 'Right wall, lower'))[0][0] == 2.5 and span(solid(L, 'Left wall'))[0][1] == -2.5, 'the hall is not 5 m wide with its wall faces at 2.5 m')
need(not [s for s in area6(L)['solids'] if 'plinth' in s['name'].lower()], 'the layout has a plinth in area 6')
need(F['THICK_LEFT_SPAN'] == [list(x) for x in span(solid(L, 'Hanging roots, thick, near left'))] and F['THICK_RIGHT_SPAN'] == [list(x) for x in span(solid(L, 'Hanging roots, thick, right (over the murals)'))], 'facts.json has other thick solids than the layout')
# the two shares: the text's figures against the script's; where they differ the script's go in, with a mark
m = re.search(r'MEASURED by ([^:]+) with its solved camera: the frame holds ([0-9.]+) percent of the left box and ([0-9.]+) percent of the right one\.', text)
need(m, 'rule 5 has not the sentence on the shares of the two boxes in the frame')
MINE = ('%.1f' % F['LEFT_PCT'], '%.1f' % F['RIGHT_PCT'])
if (m.group(2), m.group(3)) != MINE:
    put = 'MEASURED by the manager, by script, with its solved camera: the frame holds %s percent of the left box and %s percent of the right one.' % MINE
    MARKS.append('rule 5, first bullet: the text had "%s"; by script (measure_014.py) the shares are %s and %s percent; the draft has "%s"' % (m.group(0), F['LEFT_PCT'], F['RIGHT_PCT'], put))
    text = text.replace(m.group(0), put)
m = re.search(r'Its edges meet the wall faces at z (-[0-9.]+) on the left and z (-[0-9.]+) on the right\.', text)
need(m and abs(float(m.group(1)) - F['FACE_LEFT_Z']) <= 0.05 and abs(float(m.group(2)) - F['FACE_RIGHT_Z']) <= 0.011, 'the frame\'s edges meet the wall faces at %s and %s by script, not as the text has it' % (F['FACE_LEFT_Z'], F['FACE_RIGHT_Z']))
EDGE_L, EDGE_R = m.group(1), m.group(2)
RIGHT_END = span(solid(L, 'Hanging roots, thick, right (over the murals)'))[2][0]      # the far end of the solid over the murals
need(RIGHT_END == span(solid(L, 'Murals on the right wall'))[2][0] == -17.6, 'the solid over the murals and the murals do not both end at z -17.6')
for w in ('Left face, z %s to -19.0:' % EDGE_L, 'Right face, to z -18.6:', 'on the right face past the murals\' far end, to z -18.7, are the wall\'s surface',
          'On the right face the dressing starts at z %s, where the solid over the murals ends.' % RIGHT_END, '`S07` has that face from z %s: what it shows from there to z %s is read as the solid\'s far end, cut with it.' % (EDGE_R, RIGHT_END),
          'The 0.3 to 0.6 m is the reader\'s estimate of the flare and no bound.', 'a flare of 0.3 to 0.6 m at the floor',
          'By the reader, `S07` has 4 to 5 roots running from the foot of the left wall\'s roots over the floor to about x -0.1 at z -16.2 (ESTIMATED).',
          'Its box stays in the layout as a start, and its `note` says so.'):
    need(text.count(w) == 1, 'rule 5 does not hold: ' + w)
# the box of the roots over the floor and the patch, from the camera of picture 07 (measure_014_floor_roots.py; facts.json)
need(F.get('FLOOR_ROOTS') and F['FLOOR_ROOTS']['box'] == {k: floor[k] for k in ('name', 'centre', 'size', 'turn_y_deg')} and F['FLOOR_ROOTS']['camera']['p'] == cams[0]['p']
     and F['FLOOR_ROOTS']['patch']['x'] == [float(v) for v in re.search(r'the patch lies on the floor at x (-?[0-9.]+) to ([0-9.]+)', text).groups()], 'facts.json has not the measure of the roots over the floor for this layout and this patch')
HID = F['FLOOR_ROOTS']['asTheBuildTurns']['hiddenShare']
HID_ALL = HID == 1.0 and F['FLOOR_ROOTS']['theOtherHand']['hiddenShare'] == 1.0 and F['FLOOR_ROOTS']['asTheBuildTurns']['patchInFrameShareOfSample'] == 1.0
need(HID >= 0.5 and text.count('hides the gap\'s patch from the camera of picture 07') == 1, 'by script the box of "%s" hides %.0f percent of the patch from the camera of picture 07: rule 5 has it hide the patch' % (FLOOR, 100 * HID))
# the lead's mail of Dec 3, 2026, 7:32 PM MT, as the manager filed it on this machine (outside the repo: read when it is there)
MAIL = sorted(pathlib.Path('<manager's machine>/planning/mail').glob('2026-12-03_1932_from_swamp_lead_*.txt'))
m = re.search(r'STATED by the lead, Dec 3, 2026, 7:32 PM MT, as MEASURED by its builder: the left strands reach ([0-9.]+) m from the wall\'s face\.', text)
need(m, 'rule 5 has not the sentence on the lead\'s figure for the left strands')
if MAIL:
    mail = MAIL[-1].read_text(encoding='utf-8')
    need('the left strands reach %s m from the wall\'s face' % m.group(1) in mail and 'hide the gap\'s patch where `S07` has bare floor' in mail, 'the lead\'s mail of Dec 3, 2026, 7:32 PM MT, as filed (%s), has not the figure %s m or the hidden patch' % (MAIL[-1].name, m.group(1)))
    if 'AS_CARRIED' in MAIL[-1].name:
        NOTES.append('the lead\'s mail of Dec 3, 2026, 7:32 PM MT, is filed as the manager\'s summary carried it (%s), not word for word: the %s m and the hidden patch are held against that copy.' % (MAIL[-1].name, m.group(1)))
else:
    NOTES.append('the lead\'s mail of Dec 3, 2026, 7:32 PM MT, is not on this machine: the %s m is not held against it.' % m.group(1))
need(text.count('Line 112 of addendum 009 allows three dressed meshes that pass their solids "so long as the walker\'s path stays clear". This rule allows the hall\'s dressing on the same condition.') == 1, 'rule 5 does not quote line 112 of addendum 009')
line_is('kit/addenda/009-the-layouts-seventh-pass.md', 112, 'the boardwalk\'s left bole (', ') and right bole (', ', and the head\'s trunk exceeding `rootsOutM`, are allowed as dressed geometry')
# rule 5, what the text of Dec 3, 2026, 8:19 PM MT adds: the fight's ground, the spider's legs, the whole patch hidden, the sight line
P6 = area6(L)['path']
need(P6[4]['p'] == [0, 0, -16.0] and 'The spider stands at z -18.5' in P6[4]['note']
     and text.count('The fight\'s ground is the floor between the walker\'s stop at z -16.0 and the spider\'s place at z -18.5 (`path`, index 4), and the spider\'s way up the hall to that place. It is as wide as the spider\'s legs reach.') == 1,
     'rule 5 has not the fight\'s ground as index 4 of the path of area 6 has it (the stop at z -16.0, the spider at z -18.5)')
SPIDER = [x for x in area6(L)['obstacles'] + area6(L)['solids'] if 'leg span about 2.6' in x.get('note', '')]
need(len(SPIDER) == 1 and 'the fight place at z -18.5' in SPIDER[0]['note'], 'the layout has not one thing in area 6 with "leg span about 2.6" and "the fight place at z -18.5" in its note')
m = re.search(r"By the layout's figures they clear the spider's legs at z -18\.5 by ([0-9.]+) m \(MEASURED by a reader of the manager; the leg span of about 2\.6 m is the layout's estimate\)\.", text)
REACH = float(re.search(r"the left strands reach ([0-9.]+) m from the wall's face", text).group(1))
CLEAR = (span(solid(L, 'Left wall'))[0][1] + REACH) * -1 - 2.6 / 2
need(m and m.group(1) == '%.2f' % CLEAR and -19.0 <= -18.5 <= float(EDGE_L), 'strands %.3f m out from the left wall\'s face clear legs 2.6 m across at x 0 by %.3f m, not as rule 5 has it' % (REACH, CLEAR))
need(HID_ALL, 'by script the box of the roots over the floor does not hide the whole patch from the camera of picture 07 (%s): rule 5 has "the box hides the whole patch"' % F['FLOOR_ROOTS']['asTheBuildTurns']['hiddenShare'])
m = re.search(r"By the same helper's sum the sight line to the patch's near left corner crosses z (-[0-9.]+) at x (-[0-9.]+): roots that end at x (-[0-9.]+) there clear it by ([0-9.]+) m\. Both ends of that sum are ESTIMATED, so it is no leave and no bound: the still beside `S07` decides\.", text)
need(m, 'rule 5 has not the sentence on the sight line to the patch\'s near left corner')
CAM7, CORNER = cams[0]['p'], (F['FLOOR_ROOTS']['patch']['x'][0], max(F['FLOOR_ROOTS']['patch']['z']))
AT = CAM7[0] + (CORNER[0] - CAM7[0]) * (float(m.group(1)) - CAM7[2]) / (CORNER[1] - CAM7[2])
need(cams[0]['scene'][:2] == '07' and m.group(2) == '%.2f' % AT and m.group(4) == '%.2f' % (AT - float(m.group(3))) and 'to about x %s at z %s (ESTIMATED)' % (m.group(3), m.group(1)) in text,
     'from the camera of picture 07 the sight line to the patch\'s near left corner %s crosses z %s at x %.3f, and roots that end at x %s clear it by %.3f m: not as rule 5 has it' % (list(CORNER), m.group(1), AT, m.group(3), AT - float(m.group(3))))
READING = pathlib.Path('<manager's machine>/kitgen/addenda/l013/ROOTS_READING.md')
if READING.is_file():
    rr = READING.read_text(encoding='utf-8').split('\n')
    need('y 0 to above the frame top' in rr[7] and 'y 0 to above the frame top' in rr[12] and 'wall blocks show right behind, between the trunks' in rr[7] and 'Against the pier' in rr[11] and 'Depth UNKNOWN' in rr[8],
         'the reader\'s file (%s, lines 8, 9, 12 and 13) has not what the text of Dec 3, 2026, 8:19 PM MT takes from it' % READING)
else:
    NOTES.append('the reader\'s file ROOTS_READING.md is not on this machine: rule 5\'s new words from it are not held against it.')
for w in ('Both masses run from the floor to above the frame.', 'Wall blocks show between its trunks, so that it does not read as a curtain to cut.', 'How far before the pier they hang is UNKNOWN.',
          'MEASURED by a helper of the manager too, by script: from that camera the box hides the whole patch.', 'Until then, what the walker\'s feet meet there is the builder\'s, logged.',
          'That plinth is dressing too, as a thick trunk is in this rule: how far it stands out is the builder\'s, by the still beside `S07`.'):
    need(text.count(w) == 1, 'rule 5 does not hold: ' + w)

# ---- Part C, rule 6: the register at the gate of Phase 2 ----
A005, A012 = 'kit/addenda/005-calls-of-the-night-sound-test-parts.md', 'kit/addenda/012-the-fallen-branch-a-close-view-an-ended-part.md'
BO = 'kit/08-BUILD-ORDER.md'
line_is(BO, 89, 'Who: the build team.', 'The quality team starts on the recipes of the look sample (Phase 3) as soon as the engine draws a room; it does not wait for this phase\'s gate.')
line_is(BO, 102, '8. Every part is listed as `stand-in` in `parts/PARTS.json`;')
line_is(BO, 106, 'Done when: ', '; every part registered; judged list written.')
line_is(BO, 59, 'Phase 2, step 8, fills it with every part as `stand-in`.')
line_is('kit/03-METHOD.md', 69, 'its state (`stand-in`, `built`, `fallback`)', 'also carries the mark `sample` until its unit has finished it', 'Phase 2 fills it with every part as `stand-in`')
line_is('kit/05-ARCHITECTURE.md', 141, 'state (`stand-in`, `built`, `fallback`)', 'carries the mark `sample` until its unit has finished it')
for w in ('Rule 6. Phase 2, step 8: the register. Names: `kit/08-BUILD-ORDER.md`, lines 59, 89, 102 and 106; `kit/03-METHOD.md`, line 69; `kit/05-ARCHITECTURE.md`, line 141; rules 54 and 56 of addendum 005; rule 7 of addendum 012; `parts/PARTS.json`.',
          'Line 102 has "Every part is listed as `stand-in` in `parts/PARTS.json`".',
          '`kit/08-BUILD-ORDER.md`, line 59, and `kit/03-METHOD.md`, line 69, have "with every part as `stand-in`" and are read the same way.',
          'So is line 3 of `parts/PARTS.json`, which has "fills it with every part as stand-in".', 'By the time of the gate a row\'s state may read otherwise.',
          'Line 89 has the quality team at work before the gate: "it does not wait for this phase\'s gate".',
          'So a row reads `built` where rule 54 holds for it, and `fallback` by the fallback chain.',
          '`sample` stands as `kit/05-ARCHITECTURE.md`, line 141, has it, and `ended` as rule 7 of addendum 012 has it.',
          'The gate\'s words "every part registered" (line 106) pass when every part has its row and every row\'s state is `stand-in`, `built` or `fallback`.',
          'They pass only if every `built` row also holds by rule 54 and passes rule 56, and every `fallback` row is one by the fallback chain.',
          'They fail on a part without a row, on a state that is none of the three, on a `built` row that does not hold by rule 54 or fails rule 56, and on a `fallback` row that is none by the fallback chain.',
          'A row that carries `sample` or `ended` as those two have it does not fail for its mark.'):
    need(text.count(w) == 1, 'rule 6 does not hold: ' + w)
line_is(A005, 167, 'Rule 54. When a row reads `built`.', 'A row reads `fallback` only by The fallback chain, with what was tried.', 'Every other part is a stand-in, and its row reads `stand-in`.')
line_is(A005, 171, 'Rule 56. What a gate reads.', 'The gate fails on a `built` part of that kind')
line_is(A012, 47, 'Rule 7. A part that an addendum ends.')
line_is(A012, 51, 'The row of an ended part stays as it last stood and carries the mark `ended`')
REG = json.loads(read('parts/PARTS.json'))
for at in (base, tested):       # line 3 of the register, as rule 6 quotes it
    row3 = subprocess.run(['git', '-C', str(repo), 'show', at + ':parts/PARTS.json'], capture_output=True, text=True).stdout.split('\n')[2]
    need(row3.lstrip().startswith('"started": ') and 'Phase 2, step 8, fills it with every part as stand-in (kit/08-BUILD-ORDER.md)' in row3, 'line 3 of parts/PARTS.json at %s has not "fills it with every part as stand-in"' % at)
need(REG['states'] == ['stand-in', 'built', 'fallback'] and 'sample' in (REG.get('marks') or {}), 'parts/PARTS.json has other states than `stand-in`, `built`, `fallback`, or no mark `sample`')
need(any('Phase 2\'s step 8 was asked of the manager (5:41 PM MT) and ruled by him at 5:49 PM MT' in r and r.startswith('- Dec 3, 2026, ') for r in prog.split('\n')),
     'kit/PROGRESS.md has no line of the ruling on step 8 of Dec 3, 2026, 5:49 PM MT')
# the lines that say what line 102 says: each is named by rule 6, or the manager is told
ALSO = [g for g in grep('with every part as `stand-in`', 'kit') if not g.startswith('kit/PROGRESS.md:') and not g.startswith('kit/addenda/') and g not in ('kit/08-BUILD-ORDER.md:59', 'kit/03-METHOD.md:69')]
if ALSO:
    NOTES.append('these lines say what line 102 says ("with every part as `stand-in`") and rule 6 does not name them: ' + ', '.join(ALSO))
# the last bullet: the mail's reading, batch 14 on main, the gate's own words
GATE_ROWS = read('tools/lib/gate-core.mjs').split('\n')
MAIL_PASS = 'The line passes when every part has its row, every mark is one of the three, every `built` row holds by rule 54 of addendum 005 and passes its rule 56, and every `fallback` row is one by the fallback chain.'
MAIL_FAIL = 'It fails on a part without a row and on a `built` row that fails rule 56.'
m = re.search(r"The manager's mail of Dec 3, 2026, 5:49 PM MT read the line so for the three states, which it called marks; this rule has the whole reading\. STATED by the lead, Dec 3, 2026, 6:56 PM MT: the build is built to the mail's reading\. "
              r"Batch 14 is on `main` since `([0-9a-f]{7})` \(Dec 3, 2026, (\d{1,2}:\d{2} [AP]M) MT\)\. The gate there holds the mail's words \(`tools/lib/gate-core\.mjs`, lines (\d+) to (\d+)\)\. "
              r"At `([0-9a-f]{7})` the mark `ended` is not on `main` yet: the parts check there fails a row that carries it \(`tools/lib/parts-core\.mjs`, line (\d+)\)\. `kit/PROGRESS\.md` has it built at `([0-9a-f]{7})`, to come with batch 15\.", text)
need(m, 'rule 6 has not its last bullet as the text of Dec 3, 2026, 8:19 PM MT has it')
MERGE, G1, G2 = m.group(1), int(m.group(3)), int(m.group(4))
ENDED_AT, ENDED_LINE, ENDED_COMMIT = m.group(5), int(m.group(6)), m.group(7)
block = ' '.join(r[3:] if r.startswith('// ') else r for r in GATE_ROWS[G1 - 1:G2])
need(all(r.startswith('//') for r in GATE_ROWS[G1 - 1:G2]) and ('"' + MAIL_PASS + '" "' + MAIL_FAIL + '"') in block and 'as the manager ruled it on Dec 3, 2026, 5:49 PM MT' in block,
     'tools/lib/gate-core.mjs, lines %d to %d, does not hold the two sentences of the manager\'s mail of Dec 3, 2026, 5:49 PM MT' % (G1, G2))
need(not GATE_ROWS[G1 - 2].startswith('//') and not GATE_ROWS[G2].startswith('//'), 'the gate\'s note on "every part registered" is not lines %d to %d of tools/lib/gate-core.mjs' % (G1, G2))
anc = subprocess.run(['git', '-C', str(repo), 'merge-base', '--is-ancestor', MERGE, base], capture_output=True)
need(anc.returncode == 0, 'the commit %s that rule 6 names is not in the history of the base %s' % (MERGE, base))
when = subprocess.run(['git', '-C', str(repo), 'show', '-s', '--date=format-local:%-I:%M %p', '--format=%cd|%p|%s', MERGE], capture_output=True, text=True, env=dict(os.environ, TZ='America/Boise')).stdout.strip().split('|')
need(when[0] == m.group(2) and len(when[1].split()) == 2 and 'Batch 14 onto main' in when[2], 'the commit %s is not the merge of batch 14 of Dec 3, 2026, %s MT (git has %s)' % (MERGE, m.group(2), when[:2]))
need('in Phase 2 every part is listed as' not in '\n'.join(GATE_ROWS), 'the gate of the base commit still fails a row that is no `stand-in` (tools/lib/gate-core.mjs)')
SENT = sorted(pathlib.Path('<manager's machine>/planning/mail').glob('2026-12-03_1749_to_swamp_lead_*_SENT.txt'))
if SENT:
    sent = SENT[-1].read_text(encoding='utf-8').split('\n')
    need(MAIL_PASS in sent[7] and MAIL_FAIL in sent[8] and 'Step 8 names `stand-in` as the mark a part has when it is registered.' in sent[6], 'the manager\'s sent mail of Dec 3, 2026, 5:49 PM MT (%s, lines 7 to 9) has not the words the gate quotes' % SENT[-1].name)
else:
    NOTES.append('the manager\'s sent mail of Dec 3, 2026, 5:49 PM MT is not on this machine: the gate\'s quote is not held against it.')
# the mark `ended` at the commit the text names: not in the register's marks there, and the parts check faults a row that carries a mark it does not know
need(ENDED_AT == MERGE == tested, 'rule 6 speaks of the mark `ended` at %s: that is not the merge of batch 14 (%s) and the tested commit (%s)' % (ENDED_AT, MERGE, tested))
show_at = lambda at, rel: subprocess.run(['git', '-C', str(repo), 'show', at + ':' + rel], capture_output=True, text=True).stdout
PARTS_AT = json.loads(show_at(ENDED_AT, 'config/showcase.json'))['tools']['parts']
need('ended' not in (PARTS_AT.get('marks') or []) and not PARTS_AT.get('endedMark'), 'at %s the register knows the mark `ended` (tools.parts in config/showcase.json): rule 6 has it not on main yet' % ENDED_AT)
row = show_at(ENDED_AT, 'tools/lib/parts-core.mjs').split('\n')[ENDED_LINE - 1]
need('!settings.marks.includes(row.mark)' in row and 'is not a mark of the register' in row, 'tools/lib/parts-core.mjs, line %d at %s, is not the check that faults a row with a mark the register does not know' % (ENDED_LINE, ENDED_AT))
need(any(r.startswith('- Dec 3, 2026, ') and 'the mark `ended` is built (' in r and '`%s`' % ENDED_COMMIT in r.split('the mark `ended` is built (')[1].split(')')[0] and '), for batch 15.' in r for r in prog.split('\n')),
     'kit/PROGRESS.md has no line that has the mark `ended` built at `%s`, for batch 15' % ENDED_COMMIT)
LEAD1856 = sorted(pathlib.Path('<manager's machine>/planning/mail').glob('2026-12-03_1856_from_swamp_lead_*.txt'))
if LEAD1856:
    need(any('line 102' in r and 'your reading of 5:49 PM MT; built to the reading' in r for r in LEAD1856[-1].read_text(encoding='utf-8').split('\n')), 'the lead\'s mail of Dec 3, 2026, 6:56 PM MT, as filed (%s), has not "built to the reading"' % LEAD1856[-1].name)
else:
    NOTES.append('the lead\'s mail of Dec 3, 2026, 6:56 PM MT is not on this machine: "the build is built to the mail\'s reading" is not held against it.')
known = subprocess.run(['git', '-C', str(repo), 'cat-file', '-e', ENDED_COMMIT + '^{commit}'], capture_output=True).returncode == 0
if known and subprocess.run(['git', '-C', str(repo), 'merge-base', '--is-ancestor', ENDED_COMMIT, base], capture_output=True).returncode == 0:
    NOTES.append('rule 6: the commit %s that builds the mark `ended` is in the history of the base %s. "Not on `main` yet" holds at %s; it is on main now.' % (ENDED_COMMIT, base, ENDED_AT))
elif not known:
    NOTES.append('rule 6: this repo does not know the commit %s that kit/PROGRESS.md names for the mark `ended`: whether it is on main is not checked.' % ENDED_COMMIT)

# ---- Part C, rule 7: the camera of causeway.head ----
HEADCAM = 'in front of the head made from T-G and no further than 2.5 m from its face'
need(HEADCAM in cfg['views']['causeway.head']['camera'] and cfg['views']['causeway.head'] == cfg0['views']['causeway.head'] and text.count('Its `camera` has it "' + HEADCAM + '". By `sampleHead` under `units.causeway.build`, that head stands at the layout\'s "Near left head (wrapped in roots)".') == 1
     and cfg['units']['causeway']['build']['sampleHead']['solid'] == 'Near left head (wrapped in roots)',
     'views.causeway.head.camera does not hold the words rule 7 quotes, or the view differs from the base commit')
line_is(A012, 37, 'Rule 6. A close view of a causeway head.')
line_is(A012, 41, 'in front of the head made from `T-G` and no further than 2.5 m from its face, looking at the face. It is `formats.captureFovDegrees` wide')
line_is(A012, 42, 'records the place, the state and the tick in `kit/PROGRESS.md` under "Decisions made by the Builder".')
line_is(A005, 60, 'Rule 19. `formats.captureFovDegrees` is the width of the view, from side to side', 'At 16:9, 70 wide is 43.0 high.')
line_is('kit/03-METHOD.md', 157, 'The close still is the planner\'s call (Dec 1, 2026): the walker passes the heads at arm\'s length on the causeway.')
for w in ('Rule 7. The camera of `causeway.head`. Names: `views` in `config/showcase.json`; rule 6 of addendum 012; `kit/03-METHOD.md`, line 157.',
          'Line 157 has "the walker passes the heads at arm\'s length on the causeway".',
          'and logs the place as rule 6 of addendum 012 asks.'):
    need(text.count(w) == 1, 'rule 7 does not hold: ' + w)


def solid_of(lay, area, name):
    s = [x for a in lay['areas'] if a['id'] == area for x in a['solids'] if x['name'] == name]
    need(len(s) == 1, 'not one solid "%s" in area %s' % (name, area))
    return s[0]


bed, wing, nhead = span(solid_of(L, '2a', 'Bed under the crossing')), span(solid_of(L, '3', 'Head platform, left wing')), span(solid_of(L, '3', 'Near left head (wrapped in roots)'))
EYE = cfg['walk']['eyeHeightM']
UNDER = round(wing[1][1] - (bed[1][1] + EYE), 4)
m = re.search(r"the eye there stands ([0-9.]+) m under the platform's top", text)
need(m and float(m.group(1)) == UNDER and bed[1][1] == -2.2 and EYE == 1.65 and wing[1][1] == 0.0, 'the eye over the crossing\'s bed stands %s m under the top of "Head platform, left wing" by the layout and walk.eyeHeightM, not as rule 7 has it' % UNDER)
need(bed[2][0] <= nhead[2][1] + 0.5 and bed[0][0] <= nhead[0][0], 'the bed in front of the near left head is not "Bed under the crossing"')
# two of the lead's figures are the layout's boxes: held against them; the place on the flight is the lead's (see the report)
m = re.search(r'the platform ends ([0-9.]+) m before the face\.', text)
need(m and float(m.group(1)) == round(wing[2][1] - nhead[2][1], 4), 'by the layout "Head platform, left wing" ends %s m before the face of "Near left head (wrapped in roots)"' % round(wing[2][1] - nhead[2][1], 4))
FX, FZ = (nhead[0][0] + nhead[0][1]) / 2, nhead[2][1]
way = [p['p'] for a in L['areas'] if a['id'] == '3' for p in a['path']]


def reach(a, b):
    t = max(0.0, min(1.0, ((FX - a[0]) * (b[0] - a[0]) + (FZ - a[2]) * (b[2] - a[2])) / ((b[0] - a[0]) ** 2 + (b[2] - a[2]) ** 2)))
    return math.hypot(a[0] + t * (b[0] - a[0]) - FX, a[2] + t * (b[2] - a[2]) - FZ)


NEAREST = round(min(reach(way[i], way[i + 1]) for i in range(len(way) - 1)), 2)
m = re.search(r'The path comes no nearer than ([0-9.]+) m\.', text)
need(m and float(m.group(1)) == NEAREST, 'by the layout the path of area 3 comes within %s m of the middle of the head\'s face' % NEAREST)
# the helper's measures of rule 7, from the layout's boxes and the config's keys
HALF, RISE = cfg['walk']['bodyWidthM'] / 2, cfg['walk']['build']['stepRiseM']
side, plinth, kerb = span(solid_of(L, '3', 'Flight side wall, left')), span(solid_of(L, '3', 'Plinth of the near left head')), span(solid_of(L, '3', 'Kerb, left'))
STEPS = [span(solid_of(L, '3', 'Flight step %d' % k)) for k in (1, 2, 3)]
EDGE_X = round(side[0][1] + HALF, 4)                       # the walker's middle stands half a body from the flight's side wall
MID = [FX, (nhead[1][0] + nhead[1][1]) / 2, FZ]
CORNERS = [[x, y, FZ] for x in nhead[0] for y in nhead[1]]


def from_eye(x, top, z):
    e = [x, top + EYE, z]
    el = lambda c: math.degrees(math.atan2(c[1] - e[1], math.hypot(c[0] - e[0], c[2] - e[2])))
    az = [math.degrees(math.atan2(c[0] - e[0], -(c[2] - e[2]))) for c in CORNERS]
    high = max(el([x2, nhead[1][1], FZ]) - el([x2, nhead[1][0], FZ]) for x2 in nhead[0])   # the taller of the face's two upright edges
    return math.dist(e, MID), math.degrees(math.atan2(abs(e[0] - MID[0]), e[2] - MID[2])), high, max(az) - min(az)


S3 = from_eye(EDGE_X, STEPS[2][1][1], (STEPS[2][2][0] + STEPS[2][2][1]) / 2)
m = re.search(r"A standing place on the flight's left edge is ([0-9.]+) m from the face and ([0-9]+) degrees off its front\.", text)
need(m and m.group(1) == '%.1f' % S3[0] and m.group(2) == '%.0f' % S3[1], 'over the middle of \"Flight step 3\" at x %s the eye stands %.2f m from the middle of the face and %.1f degrees off its front by the layout, not as rule 7 has the lead\'s place' % (EDGE_X, S3[0], S3[1]))
S12 = [from_eye(EDGE_X, st[1][1], z) for st in STEPS[:2] for z in st[2]]
m = re.search(r"that place is over the middle of the flight's third step, at x (-[0-9.]+)\. Steps 1 and 2 on that edge are nearer, ([0-9.]+) to ([0-9.]+) m, and ([0-9]+) to ([0-9]+) degrees off the front\.", text)
need(m and float(m.group(1)) == EDGE_X and (m.group(2), m.group(3)) == ('%.1f' % min(d[0] for d in S12), '%.1f' % max(d[0] for d in S12)) and (m.group(4), m.group(5)) == ('%.0f' % min(d[1] for d in S12), '%.0f' % max(d[1] for d in S12)),
     'steps 1 and 2 on the flight\'s left edge (x %s) stand %.2f to %.2f m from the face\'s middle and %.1f to %.1f degrees off its front by the layout, not as rule 7 has it' % (EDGE_X, min(d[0] for d in S12), max(d[0] for d in S12), min(d[1] for d in S12), max(d[1] for d in S12)))
need(all(d[0] < S3[0] for d in S12), 'steps 1 and 2 are not nearer than the third step')
m = re.search(r"The close still need not hold the whole head\. From the third step the front of the head's box spans ([0-9]+) degrees of height and ([0-9]+) of width \(MEASURED by the same helper\)\. "
              r"The frame is ([0-9]+) degrees wide and ([0-9.]+) high \(`formats\.captureFovDegrees`; addendum 005, rule 19\)\. "
              r"So within 2\.5 m no place on that edge has the front of the box whole in the frame: the nearest that has it is ([0-9.]+) m off, on the (\w+) step, under the water \(MEASURED by a reader of the manager\)\. "
              r"By the layout's note the head is as tall as its box\. The camera looks at the face, and what of the head lies outside the frame is no fault of the still\.", text)
need(m, 'rule 7 has not its bullet on the frame as the text of Dec 3, 2026, 8:19 PM MT has it')
# the frame: captureFovDegrees is its width (addendum 005, rule 19); its height follows formats.sceneStill
STILL = cfg['formats']['sceneStill']
FRAME_HIGH = 2 * math.degrees(math.atan(math.tan(math.radians(cfg['formats']['captureFovDegrees'] / 2)) * STILL['height'] / STILL['width']))
need(m.group(1) == '%.0f' % S3[2] and m.group(2) == '%.0f' % S3[3] and float(m.group(3)) == cfg['formats']['captureFovDegrees'] and m.group(4) == '%.1f' % FRAME_HIGH,
     'from the third step the front of the head\'s box spans %.1f degrees of height and %.1f of width by the layout, and the frame is %s wide and %.1f high: not as rule 7 has it' % (S3[2], S3[3], cfg['formats']['captureFovDegrees'], FRAME_HIGH))
HEAD_SOLID = solid_of(L, '3', 'Near left head (wrapped in roots)')
need(HEAD_SOLID['note'].startswith('%s tall on its plinth' % HEAD_SOLID['size'][1]), 'the note of "Near left head (wrapped in roots)" has not the head as tall as its box (%s): %s' % (HEAD_SOLID['size'][1], HEAD_SOLID['note']))
# the nearest place with the front of the box whole in the frame: the helper's own measure, run on this layout and this config (measure_014_part_c.py; it writes nothing)
PC = subprocess.run([sys.executable, str(here / 'measure_014_part_c.py'), str(repo / 'world/layout.json'), str(repo / 'config/showcase.json')], capture_output=True, text=True)
need(PC.returncode == 0, 'measure_014_part_c.py did not run on this layout: ' + PC.stderr[-300:])
R7 = json.loads(PC.stdout)['rule7']
BEST = R7['nearest_flight_place_with_box_face_whole_in_frame']
ORD = {'first': 1, 'second': 2, 'third': 3, 'fourth': 4, 'fifth': 5, 'sixth': 6, 'seventh': 7, 'eighth': 8, 'ninth': 9, 'tenth': 10}
WATER3 = [a for a in L['areas'] if a['id'] == '3'][0]['water_level_y']
need(R7['flight_places_within_2_5_m'] > 0 and R7['of_them_with_box_face_whole_in_frame'] == 0 and BEST and m.group(5) == '%.2f' % BEST[0] and ORD.get(m.group(6)) == BEST[3] and BEST[1][0] == EDGE_X
     and span(solid_of(L, '3', 'Flight step %d' % BEST[3]))[1][1] < WATER3,
     'by the helper\'s measure %d of %d standing places of the flight within 2.5 m have the front of the box whole in the frame, and the nearest that has it is %s: not as rule 7 has it' % (R7['of_them_with_box_face_whole_in_frame'], R7['flight_places_within_2_5_m'], BEST))
NEAR25 = [(from_eye(x / 10, st[1][1], z)) for k, st in enumerate([span(solid_of(L, '3', 'Flight step %d' % k)) for k in range(1, 11)]) for z in (st[2][0], (st[2][0] + st[2][1]) / 2, st[2][1]) for x in range(int(round(EDGE_X * 10)), int(round(-EDGE_X * 10)) + 1)]
NEAR25 = [d for d in NEAR25 if d[0] <= 2.5]
need(NEAR25 and min(d[2] for d in NEAR25) > FRAME_HIGH, 'from a standing place of the flight within 2.5 m an upright edge of the front of the head\'s box spans no more than the frame\'s %.1f degrees of height: rule 7 has no such place' % FRAME_HIGH)
need(all(st[2][0] >= FZ for st in STEPS) and EDGE_X > FX, 'the flight\'s left edge does not lie on the side the face looks to')
for w in ('The 2.5 m of `camera` is from the eye to the middle of the face, through the air. The figures here are to the middle of the front of the head\'s box.',
          'So "in front of" is read: on the side the face looks to. The flight\'s left edge lies on that side.',
          'If the head as built hides its face from every place on that edge within 2.5 m, the lead says so in one `FOR THE MANAGER:` line, with the nearest place that shows it.'):
    need(text.count(w) == 1, 'rule 7 does not hold: ' + w)
m = re.search(r"By the layout his path passes the near heads' boxes at ([0-9.]+) m\.", text)
need(m and float(m.group(1)) == round(abs(nhead[0][1] - way[1][0]), 4) and all(q[0] == way[1][0] for q in way), 'by the layout the path of area 3 passes the box of the near left head at %s m, not as rule 7 has it' % round(abs(nhead[0][1] - way[1][0]), 4))
# "On the head platform's wings he comes to arm's length of a head": the wing is a floor, the top step meets it within a step's rise, and by the plinth he stands within an arm of the head's box
ARM = cfg['engine']['desktopHandFarM']
need('about the length of an arm' in cfg['engine']['desktopHandFarMNote'], 'engine.desktopHandFarMNote does not call its number the length of an arm')
BESIDE = round(plinth[0][1] + HALF - nhead[0][1], 4)
need(text.count('On the head platform\'s wings he comes to arm\'s length of a head.') == 1 and 'platform' in cfg['units']['causeway']['build']['kinds']['floors'] and solid_of(L, '3', 'Head platform, left wing')['kind'] == 'platform'
     and 0 <= wing[1][1] - STEPS[0][1][1] <= RISE and STEPS[0][2][0] == wing[2][1] and min(STEPS[0][0][1], wing[0][1]) - max(STEPS[0][0][0], side[0][1]) >= 2 * HALF and plinth[0][1] + HALF <= wing[0][1] and BESIDE <= ARM,
     'by the layout and the config the walker does not come to stand on the left wing within an arm (%s m) of the head\'s box: he stands %s m from it' % (ARM, BESIDE))
for w in ('- Part C rewrites nothing. `kit/08-BUILD-ORDER.md`, lines 59 and 102, and `kit/03-METHOD.md`, line 69, are read with rule 6. Rule 6 of addendum 012, the `camera` of `causeway.head` and `kit/03-METHOD.md`, line 157, are read with rule 7.',
          'Line 3 of `parts/PARTS.json` is read with rule 6 too.', 'The place of `causeway.head` is logged as rule 6 of addendum 012 asks.', 'The words of `camera` stand as written.'):
    need(text.count(w) == 1, 'Part C does not hold: ' + w)
need(read(BO) == git_show(BO) and read('parts/PARTS.json') == git_show('parts/PARTS.json') and read('kit/03-METHOD.md') == git_show('kit/03-METHOD.md'), 'kit/08-BUILD-ORDER.md, kit/03-METHOD.md or parts/PARTS.json differs from the base commit: Part C rewrites nothing')

# ---- rule 4: the build's own checks ----
# The bullets are those of rule 5 of addendum 012, written from the run at the tested commit (facts.json). The maker writes
# them for the green case alone: every check of `npm run world` passes before and after, the site builds, and no test is red
# with the pass. Any red is a loud stop: it is named by file, line and rule in the text first, "Red before and after" apart.
need(F['WORLD'][0] == F['WORLD'][1] and F['WORLD'] == F['WORLD_BASE'] and not F['WORLD_FAILS'] and not F['WORLD_BASE_FAILS'],
     '`npm run world` does not pass every check before and after: before %s, after %s, red %s' % (F['WORLD_BASE'], F['WORLD'], F['WORLD_FAILS']))
need(F['BUILDS'], 'the site did not build with the pass')
TB, TW = F['TESTS_BASE'], F['TESTS_WITH']
need(not TW['emptyFailedFiles'] and (TB is None or not TB['emptyFailedFiles']), 'a test file failed with no failed test in it')
need(not F['NEW_RED'], 'a test is red through this file: rule 4 is written for none. Name it by file, line and rule first: ' + str(F['NEW_RED']))
need(not F['BOTH_RED'] and not TW['red'] and TW['filesFailed'] == 0 and TW['failed'] == 0, 'a test is red before and after: name it apart in rule 4 first: ' + str(TW['red']))
need(not F['GONE_RED'], 'a test that is red at the base commit is green with the pass: say so in rule 4 first: ' + str(F['GONE_RED']))
need('tests/hands/reading.test.mjs' not in TW['fileNames'] and (repo / 'tests/hands/reading.test.mjs').is_file(), 'tests/hands/reading.test.mjs is not the one file left out')
# the three reds that addendum 012 left (its rule 5, lines 28, 31 and 32): each is run and green at the tested commit
line_is(A012, 26, 'Rule 5. The build\'s own checks')
line_is(A012, 28, '- `npm run world`: 44 of 45 checks pass. `tools/lib/world-core.mjs`, line 104, does not know the camera words of `causeway.head`.')
line_is(A012, 31, '- Red through rule 6: `tests/tools/world.test.mjs`, lines 16 and 24')
line_is(A012, 32, '- Red through rule 1: `src/scenes/boardwalk/models.test.ts`, line 334')
WORLD_T, MODELS_T = 'tests/tools/world.test.mjs', 'src/scenes/boardwalk/models.test.ts'
need(WORLD_T in TW['fileNames'] and MODELS_T in TW['fileNames'], 'the two test files that addendum 012 left red were not run')
need(any(r.startswith('pass  view causeway.head has its camera') for r in F['WORLD_PASSES']), '`npm run world` has no passing line on the camera of `causeway.head`')
CHECKS = '\n'.join([
    '- `npm run world`: {} of {} checks pass, as before this file.'.format(*F['WORLD']),
    '- The site builds.',
    '- Tests, {} files (all but `tests/hands/reading.test.mjs`, not run: UNKNOWN): {} passed, {} failed; {:,} tests: {:,} passed, {} failed, {} skipped.'.format(
        TW['files'], TW['filesPassed'], TW['filesFailed'], TW['tests'], TW['passed'], TW['failed'], TW['skipped']),
    '- Red through this file: none.',
    '- Red before and after: none. The three reds of addendum 012, rule 5, are green at this commit: batch 14 mended them.',
])

# ---- fill ----
BRACKET = [r for r in text.split('\n') if r.startswith('[the bullets of rule 5 of 012') and r.endswith(']')]
need(len(BRACKET) == 1, 'the text has not the one line in brackets that stands for the bullets of rule 4')
FILL = {'[CLOCK] MT': clock, '[SHA256]': sha, '[DEG]': DEG, '[TESTED]': tested, BRACKET[0]: CHECKS}
for k, v in FILL.items():
    need(text.count(k) == 1, 'the text has "%s" %d times, not once' % (k[:40], text.count(k)))
    text = text.replace(k, v)
left = sorted(set(re.findall(r'\[[A-Z][A-Z0-9_]*\]|\{\{[^}]*\}?\}?', text + LINE)))
need(not left, 'a placeholder is left: ' + ', '.join(left))
need(re.findall(r'[0-9a-f]{64}', text) == [sha], 'the text does not hold the layout\'s sha256 exactly once')
need(text.count('the fall is about %s degrees from `p`.' % DEG) == 1 and text.count('MEASURED by a helper of the manager at commit %s with this file applied.' % tested) == 1, 'rule 3 or rule 4 is not filled')
need(text.startswith('# Addendum 014 · The layout\'s ninth pass: ') and ('From the manager, the Desert/Swamp VR manager, Dec 3, 2026, ' + clock + ', after the build started.') in text, 'the head is not as the text has it')
for keep in ('This file is read whole when it arrives and with the whole readings of a phase. Nothing in this file lifts a hold or allows a paid call.', '`differences` stays 9. Its sha256 is ' + sha + '.', 'No other key.', '- None of this is a stop.'):
    need(text.count(keep) == 1, 'the text does not hold, once and word for word: ' + keep)
NAME = '014-the-layouts-ninth-pass.md'


# ---- the house rules a script can hold ----
def house(body, what):
    for n, row in enumerate(body.split('\n'), 1):
        for s in re.split(r'(?<=[.?!])\s+', row):
            if len(s.split()) > 45:
                long = '%s, line %d: a sentence of %d words: %s ...' % (what, n, len(s.split()), s[:70])
                if not DRY:
                    stop(long)
                print('FAULT (dry run only; a stop when writing):', long)
        for t in re.finditer(r'\b\d{1,2}:\d{2}\b( [AP]M)?( MT)?', row):
            if not (t.group(1) and t.group(2)):
                stop('%s, line %d: a time without AM or PM and MT: %s' % (what, n, row[max(0, t.start() - 20):t.end() + 10]))
            if not re.search(r'\bDec \d{1,2}, 2026', row):
                stop('%s, line %d: a time with no date in its line: %s' % (what, n, row[max(0, t.start() - 20):t.end() + 10]))
        if re.search(r'(^|[^*])\*[^*\s][^*]*\*([^*]|$)', row) or re.search(r'^\s+[-*] ', row):
            stop('%s, line %d: italics or a list inside a list' % (what, n))


house(text, 'the addendum')
house(LINE, 'the README line')
LONGEST = max((len(s.split()), s[:60]) for row in (text + LINE).split('\n') for s in re.split(r'(?<=[.?!])\s+', row))

# ---- the counts of words ----
W = lambda s: len(s.split())
a, b = text.index('Rule 4. The build\'s own checks'), text.index('## Part B')
rule4 = W(text[a:b])
rest = W(text) - rule4
SRC_BODY = W(SOURCE.split('\n=== README line ===\n')[0])     # the manager's own count is of his text as it stands, with the line in brackets for rule 4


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
print('fire: was', J(old['p']), '; is', J(new['p']), '; falls: line 192 %.2f, new %.2f (printed: about %s), from the wall\'s face %.2f' % (fall(old['p'], [0.6, 0, -17.5]), DEG_NEW, DEG, DEG_FACE))
print('slot: covered by courses 2 and 3 on the right from y 4.9 to %s; open at its top: %s m' % (c3[1][1], OPEN))
for mk in MARKS:
    print('MARK:', mk)
for nt in NOTES:
    print('NOTE:', nt)
print('beam: band through the void\'s whole box %.3f m (a fall of %.4f for each metre across, %.3f m through %.1f m of wall); cut by the inner face\'s edge alone a beam lays %.2f to %.2f m' % (BAND, DROP_P, THICK * DROP_P, THICK, LAYS[0], LAYS[-1]))
print('rule 7: the eye over the crossing\'s bed stands %s m under the platform\'s top; the platform ends %s m before the face; the path comes within %s m' % (UNDER, round(wing[2][1] - nhead[2][1], 4), NEAREST))
SENT = lambda body: sum(1 for row in body.split('\n') for s in re.split(r'(?<=[.?!])\s+', row) if s.strip() and re.search(r'[A-Za-z]', s) and not row.startswith('#'))
print('words: the manager\'s text as it stands %d (with the line in brackets of rule 4); filled: all %d; rule 4 %d; whole without rule 4 %d; sentences (a colon or a semicolon ends none): %d in the addendum, %d in the README line; longest sentence %d words (%s ...)' % (SRC_BODY, W(text), rule4, rest, SENT(text), SENT(LINE), LONGEST[0], LONGEST[1]))
print('README line: %d words' % W(LINE))

readme_rows = read('kit/addenda/README.md').rstrip('\n').splitlines()
AFTER = readme_rows[-1][:8]
if DRY:
    pathlib.Path(sys.argv[7]).write_text(text + '\n=== README line ===\n' + LINE, encoding='utf-8')
    print('dry', len(text.encode('utf-8')), 'bytes; nothing written into the repo; the README now ends with the line of', AFTER)
    sys.exit(0)

out = repo / 'kit' / 'addenda' / NAME
need(not out.exists(), 'already there: ' + str(out))
readme = repo / 'kit' / 'addenda' / 'README.md'
r = readme.read_text(encoding='utf-8')
need(NAME not in r and r.endswith('\n') and (readme_rows[-1].startswith('- `013-') or readme_rows[-1].startswith('- `012-')), 'kit/addenda/README.md does not end with the line of 013 or of 012, or names 014 already')
out.write_text(text, encoding='utf-8')
readme.write_text(r + LINE, encoding='utf-8')
print('written', out, len(text.encode('utf-8')), 'bytes; README line added after the line of', AFTER)
