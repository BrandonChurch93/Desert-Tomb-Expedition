#!/usr/bin/env python3
"""Addendum 012: gather what was measured into one file the maker reads.
Usage: facts_012.py <measured_012.json> <walk base.json> <walk with.json> <cover.json> <sight base.txt> <sight with.txt>
                    <tests base.json> <tests with.json> <world with.txt> <trace base prefix> <trace with prefix>
                    <skin points.json> <skin cover.json> <judged base.log> <judged with.log> <out.json>
<cover.json> is the drawing with the walk's own pieces of the alligator (cover_012.py); <skin points.json> the points of the
build's skin, counted by the code of the build's own test (zz_skin012.test.ts.txt); <skin cover.json> the drawing with that
skin (skin_cover_012.py); the two logs are the build's own tests/creatures/alligator-judged.test.ts, without and with the pass.
Every figure is read from a raw output; nothing is typed in. It stops where two outputs disagree."""
import hashlib, json, re, sys
(measured, walk_base, walk_with, cover, sight_base, sight_with, tests_base, tests_with, world_with, trace_base, trace_with, skin_points, skin_cover, judged_base, judged_with, out) = sys.argv[1:17]
def stop(m): sys.exit('STOP (facts_012): ' + m)
J = lambda p: json.load(open(p, encoding='utf-8'))
M, WB, WW, CV = J(measured), J(walk_base), J(walk_with), J(cover)
F = {}

# the branch
b = M['branch']
F['TOP_M'] = round(b['topOverDeck'], 3); F['RISE_M'] = b['rise']
F['BOAT_NEW'] = round(b['boat']['new']['line']['branch'][0][0], 2); F['BOAT_OLD'] = round(b['boat']['laid']['line']['branch'][0][0], 2)
F['BOAT_LEAST'] = [[round(v, 2), n] for v, n in b['boat']['new']['line']['least']]
F['TIP_DEG'] = M['alligatorTest']['leastTipDownForBranch']
F['ALLIGATOR_TEST_MOST_COVERED'] = max(a['mostCovered'] for a in M['alligatorTest']['aims'].values())
p = M['plank']
if p['clean'] or not p['alligatorLineCutsCentreLine'] or p['fallFloorGap'] != 0.0: stop('the plank is not as the text has it')
F['PLANK'] = {'lengthM': round(p['lengthM'], 2), 'cutFromEndM': round(p['cutFromEnd0M'], 2), 'setBackM': round(p['setBackGap'], 2)}

# the walk: at the base commit three worlds; with the files applied the files' own world
steps = ('steps at x 0', 'steps at x -0.15', 'steps at x 0.15')
def ticks(w): return [(w[s]['downTicks'], w[s]['upTicks']) for s in steps]
laid, stops, free = (WB['walks'][k] for k in ('as laid', 'moved, stops', 'moved, noStop'))
now = WW['walks']['moved, noStop']
if WW['branchInFiles'] != {'centre': [-0.19, -0.64, 40.36], 'size': [1.13, 0.12, 0.12], 'turn_y_deg': 33.4}: stop('the files of the second walk do not hold the new branch')
if WW['noStopInFiles'] != ['Fallen branch across the planks']: stop('the files of the second walk do not hold the noStop')
if not (ticks(laid) == ticks(free) == ticks(now)): stop('the ticks down and up differ: %s %s %s' % (ticks(laid), ticks(free), ticks(now)))
for w in (laid, stops, free, now):
    if not w['deck']['reaches'] or any(not w[s]['down'] or not w[s]['up'] or w[s]['setBacks'] or w[s]['refused'] for s in steps): stop('a walk does not reach, or is set back or refused')
F['DOWN_TICKS'] = sorted({d for d, _ in ticks(now)}); F['UP_TICKS'] = sorted({u for _, u in ticks(now)})
# the two outer lines across the way: 0.3 m to either side of the middle
LEFT, RIGHT = 'steps at x -0.3', 'steps at x 0.3'
for w in (laid, free, now):
    if not w[LEFT]['down'] or not w[LEFT]['up'] or w[LEFT]['setBacks'] or w[LEFT]['refused']: stop('at x -0.3 a walk does not get down and up')
    if (w[LEFT]['downTicks'], w[LEFT]['upTicks']) != (now[LEFT]['downTicks'], now[LEFT]['upTicks']): stop('at x -0.3 the ticks differ before and after')
    if w[RIGHT]['down']: stop('at x 0.3 a walk gets down')
F['OUTER_TICKS'] = [now[LEFT]['downTicks'], now[LEFT]['upTicks']]
F['LINES_TRIED'] = [0, -0.15, 0.15, -0.3, 0.3]
F['SIDE_M'] = round(max(stops[s]['sideM'] for s in steps), 2)
F['SIDE_FREE_M'] = round(max(now[s]['sideM'] for s in steps), 4)
late = max(stops[s]['upTicks'] - free[s]['upTicks'] for s in steps)
F['LATE_TICKS'] = late; F['LATE_S'] = round(late / 60, 1)
F['SET_BACK'] = WW['setBack']['point']
if WW['setBack']['point'] != WB['setBack']['point']: stop('the set-back point moved')

# the alligator's line by the manager's sight program (first block: boxes turned as the layout gives them)
def look_rows(path):
    t = open(path, encoding='utf-8').read().split('=== boxes square')[0]
    rows = t.split('-- LOOK camera')[1].strip().split('\n')[1:]
    s02 = t.split('-- LOOK camera')[0]
    return rows, s02
rb, s02b = look_rows(sight_base); rw, s02w = look_rows(sight_with)
if 'Fallen branch' in s02b or 'Fallen branch' in s02w: stop('from S02 the branch hides some of the line')
if s02b != s02w: stop('the S02 block differs')
alone = [r for r in rb if r.rstrip().endswith('hidden by Fallen branch across the planks')]
if len(alone) != 1: stop('not one stretch hidden by the branch alone at the base: %d' % len(alone))
m = re.match(r'\s*x\s+(-?[\d.]+) z\s+[\d.]+\s+to\s+x\s+(-?[\d.]+) z', alone[0])
F['HID_FROM'], F['HID_TO'] = m.group(1), m.group(2)
for r in rw:
    if 'Fallen branch' in r and 'Boardwalk, last run to the break' not in r: stop('with the pass the branch hides a stretch the deck does not: ' + r)
def shows(rows):          # the first stretch that shows from LOOK: the one near the deck's left
    hit = [r for r in rows if r.rstrip().endswith('SHOWS')]
    if not hit: stop('no stretch shows from LOOK')
    m = re.match(r'\s*x\s+(-?[\d.]+) z\s+[\d.]+\s+to\s+x\s+(-?[\d.]+) z', hit[0])
    return [m.group(1), m.group(2)]
F['SHOWS_BASE'], F['SHOWS_WITH'] = shows(rb), shows(rw)

# the alligator's own pixels, by the manager's own drawing
if CV['preview'] != [1280, 720]: stop('the preview is not 1280x720')
F['TICK'] = CV['judgedTick']
lk, s2 = CV['cams']['LOOK']['water hides'], CV['cams']['S02']['water hides']
F['LOOK_NONE'], F['LOOK_OLD'], F['LOOK_NEW'] = lk['judged']; F['S02_NONE'], F['S02_OLD'], F['S02_NEW'] = s2['judged']
F['LOOK_BEST_OLD'], F['LOOK_BEST_NEW'] = lk['best_even_tick_laid'], lk['best_even_tick_new']
F['LOOK_NEW_COVERS'] = {'most': lk['most_covered_by_new'], 'ticks': lk['ticks_new_covers']}
F['S02_NEW_COVERS'] = s2['most_covered_by_new']
if CV['judgedTick'] != WB['gator']['tick']: stop('the drawing and the walk do not hold the same judged tick')
F['PIX_PIECES'] = {}
for cam in ('LOOK', 'S02'):
    over, clear = CV['cams'][cam]['water hides']['judged'], CV['cams'][cam]['water clear']['judged']
    if any(c < o for c, o in zip(clear, over)): stop('with the water clear fewer pixels are the alligator\'s than over the water line')
    under = [c - o for c, o in zip(clear, over)]
    # each: [the alligator's own pixels with no branch, those the old branch covers, those the new branch covers]
    F['PIX_PIECES'][cam] = {'over': [over[0], over[0] - over[1], over[0] - over[2]], 'under': [under[0], under[0] - under[1], under[0] - under[2]]}

# the build's own skin: its points by the code of the build's test, and its pixels by the manager's drawing
SP, SC = J(skin_points), J(skin_cover)
if SP['judgedTick'] != F['TICK'] or SC['judgedTick'] != F['TICK']: stop('the skin was not counted at the judged tick')
if SP['branchInFiles'] != {'centre': [-0.2, -0.64, 41.3], 'size': [3, 0.12, 0.12], 'turn_y_deg': 20} or SP['new'] != {'centre': [-0.19, -0.64, 40.36], 'size': [1.13, 0.12, 0.12], 'turn_y_deg': 33.4}:
    stop('the skin was not counted with the old branch in the files and the new one beside it')
if SC['size'] != [1280, 720] or SC['points'] != SP['ticks'][str(F['TICK'])]['points']: stop('the drawing of the skin is not 1280x720 or not of the points counted')
row = SP['ticks'][str(F['TICK'])]
F['SKIN'] = {'points': row['points'], 'dry': row['dry'], 'model': SP['model'], 'waterY': SP['waterY']}
F['SKIN_POINTS'] = {}
for cam in ('LOOK', 'S02'):
    c = row['cams'][cam]
    # each: [the points that show with no branch, of them the old branch covers, of them the new covers]
    F['SKIN_POINTS'][cam] = {'over': [c['none']['dry'], c['none']['dry'] - c['old']['dry'], c['none']['dry'] - c['new']['dry']],
                             'under': [c['none']['wet'], c['none']['wet'] - c['old']['wet'], c['none']['wet'] - c['new']['wet']],
                             'share': [round((c[h]['dry'] + c[h]['wet']) / row['points'], 5) for h in ('old', 'new')]}
# the ticks of those counted at which the new branch covers a point over the water line, from either camera
F['SKIN_NEW_COVERS_DRY_AT'] = sorted(int(t) for t, r in SP['ticks'].items() if any(r['cams'][k]['none']['dry'] != r['cams'][k]['new']['dry'] for k in ('LOOK', 'S02')))
F['SKIN_OLD_COVERS_DRY_AT'] = sorted(int(t) for t, r in SP['ticks'].items() if any(r['cams'][k]['none']['dry'] != r['cams'][k]['old']['dry'] for k in ('LOOK', 'S02')))
F['SKIN_TICKS_COUNTED'] = [min(int(t) for t in SP['ticks']), max(int(t) for t in SP['ticks'])]
F['PIX'] = {cam: {'over': SC['cams'][cam]['over'], 'under': SC['cams'][cam]['under']} for cam in ('LOOK', 'S02')}
# the build's own test, without and with the pass: what it prints, and that it passes
def judged(path):
    t = re.sub(r'\x1b\[[0-9;]*m', '', open(path, encoding='utf-8', errors='replace').read())
    a = re.search(r'alligator, judged tick: (\d+) .*?the row is ticks (\d+) to (\d+), .*?of the skin\'s points ([\d.]+) show from S02 and ([\d.]+) show from LOOK\.', t)
    b = re.search(r'alligator, judged: dry points (\d+); all of them show right of the deck .*?from tick (\d+) .*? to tick (\d+) .*?of the whole skin ([\d.]+) and ([\d.]+) percent show at the last of them\.', t)
    ok = re.search(r'✓ tests/creatures/alligator-judged\.test\.ts \(2 tests\)', t)
    if not (a and b and ok): stop('the build\'s test of the judged tick did not pass, or did not print its two lines: ' + path)
    return {'tick': int(a.group(1)), 'row': [int(a.group(2)), int(a.group(3))], 'S02': float(a.group(4)), 'LOOK': float(a.group(5)), 'dry': int(b.group(1)), 'lastS02': float(b.group(4)), 'lastLOOK': float(b.group(5))}
F['JUDGED_BASE'], F['JUDGED_WITH'] = judged(judged_base), judged(judged_with)
for k, h in (('JUDGED_BASE', 0), ('JUDGED_WITH', 1)):
    if F[k]['tick'] != F['TICK'] or F[k]['dry'] != F['SKIN']['dry'] or [F[k]['LOOK'], F[k]['S02']] != [F['SKIN_POINTS']['LOOK']['share'][h], F['SKIN_POINTS']['S02']['share'][h]]:
        stop('the build\'s test and the count of the skin\'s points disagree: %s %s' % (F[k], F['SKIN_POINTS']))

# the tests
def tests(path):
    T = J(path)
    files = len(T['testResults']); bad = sorted(r['name'].split('Swamp-Temple-Expedition/')[1] for r in T['testResults'] if r['status'] == 'failed')
    def at(rel, a):          # the line of the test file that the failure's own trace names first
        m = re.search(re.escape(rel) + r':(\d+):\d+', '\n'.join(a.get('failureMessages') or []))
        return int(m.group(1)) if m else None
    red = sorted((rel, a['fullName'], at(rel, a)) for r in T['testResults'] for rel in [r['name'].split('Swamp-Temple-Expedition/')[1]] for a in r['assertionResults'] if a['status'] == 'failed')
    return {'fileNames': sorted(r['name'].split('Swamp-Temple-Expedition/')[1] for r in T['testResults']), 'files': files, 'filesFailed': len(bad), 'filesPassed': files - len(bad), 'failedFiles': bad, 'tests': T['numTotalTests'], 'passed': T['numPassedTests'], 'failed': T['numFailedTests'], 'skipped': T['numPendingTests'], 'red': red,
            'emptyFailedFiles': sorted(r['name'].split('Swamp-Temple-Expedition/')[1] for r in T['testResults'] if r['status'] == 'failed' and not any(a['status'] == 'failed' for a in r['assertionResults']))}
F['TESTS_BASE'], F['TESTS_WITH'] = tests(tests_base), tests(tests_with)
# the base run may hold fewer files than the run with the pass; it must hold every file that is red with the pass
for r in F['TESTS_WITH']['red']:
    if r[0] not in F['TESTS_BASE']['fileNames']: stop('red with the pass and not run at the base commit: ' + r[0])
F['NEW_RED'] = [r for r in F['TESTS_WITH']['red'] if [r[0], r[1]] not in [[x[0], x[1]] for x in F['TESTS_BASE']['red']]]
F['GONE_RED'] = [r for r in F['TESTS_BASE']['red'] if [r[0], r[1]] not in [[x[0], x[1]] for x in F['TESTS_WITH']['red']]]

# npm run world, with
w = open(world_with, encoding='utf-8').read()
m = re.search(r'world: (\d+) of (\d+) checks pass', w)
F['WORLD'] = [int(m.group(1)), int(m.group(2))]; F['WORLD_FAILS'] = [r for r in w.split('\n') if r.startswith('FAIL')]

# the whole take, tick for tick
def sha(p): return hashlib.sha256(open(p, 'rb').read()).hexdigest()
F['TRACE'] = {}
for ext in ('.txt', '.steps.txt', '.events.txt'):
    a, c = sha(trace_base + ext), sha(trace_with + ext)
    F['TRACE'][ext] = {'same': a == c, 'base': a[:12], 'with': c[:12]}
F['TRACE_TICKS'] = sum(1 for _ in open(trace_with + '.txt'))
json.dump(F, open(out, 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
print(json.dumps({k: v for k, v in F.items() if k not in ('TESTS_BASE', 'TESTS_WITH')}, ensure_ascii=False))
