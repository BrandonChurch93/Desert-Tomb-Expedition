#!/usr/bin/env python3
"""Addendum 014: gather what was measured into one file the maker reads.
Usage: facts_014.py <measured_014.json> <tests base.json | none> <tests with.json> <world base.txt> <world with.txt> <build with.log> <floor roots.json> <out.json>
<measured_014.json> is what measure_014.py computed from the layout at the base commit; the two test files are the JSON
reports of the build's own tests at the base commit (at least every file that is red with the pass) and with the pass
applied (all files but tests/hands/reading.test.mjs); the two texts are `npm run world` without and with the pass;
<floor roots.json> is what measure_014_floor_roots.py computed. "none" for the tests at the base commit is taken only when
no test is red with the pass: then no red stands before and after, whatever the base has.
Every figure is read from a raw output; nothing is typed in. It stops where two outputs disagree."""
import json, re, sys
(measured, tests_base, tests_with, world_base, world_with, build_with, floor_roots, out) = sys.argv[1:9]
def stop(m): sys.exit('STOP (facts_014): ' + m)
J = lambda p: json.load(open(p, encoding='utf-8'))
M = J(measured)
F = {}

# a. the void and the point of the reader
a = M['a']
if not (a['newPIsVoidCentre'] and a['voidHoldsReadersPoint'] and a['voidHoldsCore'] and a['coreRoundsToReaders']): stop('the void does not hold the point, or the new p is not its centre')
F['VOID_SPAN'] = a['voidSpan']; F['CORE_ON_FACE'] = a['coreOnWallFace']; F['OLD_FIRE_PIXEL'] = a['oldFirePixel']
if not a['oldFirePixel'][1] < 0: stop('the old point does not lie above the frame')
F['PATCH_ON_FLOOR'] = a['patchOnFloor']; F['PATCH_CENTRE'] = a['patchCentrePixelOnFloor']

# b. the slot
b = M['b']
F['SLOT'] = b['slot']; F['SLOT_COVERS'] = [c['name'] for c in b['covers']]; F['SLOT_COVERED_Y'] = b['coveredY']; F['SLOT_OPEN_Y'] = b['openY']
F['SLOT_COVERED_SHARE'] = b['coveredShare']; F['SLOT_OPEN_M2'] = b['openM2']; F['SLOT_STRIP'] = b.get('strip')

# c. the falls
c = M['c']
F['DEG_192'] = c['line192']['deg']; F['DEG_NEW'] = c['newP']['deg']; F['DEG_FACE'] = c['wallFace']['deg']; F['SUN_DEG'] = c['siteSunHeightDeg']
F['LINE_THROUGH'] = [[t['name'], t['kind'], t['lengthM']] for t in c['lineNewPToPatch']['passesThrough']]

# d. the frame and the solids
d = M['d']
F['FACE_LEFT_Z'] = d['leftFace']['nearestZInFrame']; F['FACE_RIGHT_Z'] = d['rightFace']['nearestZInFrame']
F['FACE_LEFT_FLOOR_Z'] = d['leftFace']['atFloor']; F['FACE_RIGHT_FLOOR_Z'] = d['rightFace']['atFloor']
F['LEFT_PCT'] = d['thickLeft']['shareOfBoxInFramePercent']; F['RIGHT_PCT'] = d['thickRight']['shareOfBoxInFramePercent']
F['THICK_LEFT_SPAN'] = d['thickLeft']['span']; F['THICK_RIGHT_SPAN'] = d['thickRight']['span']


# the tests
def tests(path):
    T = J(path)
    rel = lambda r: r['name'].split('Swamp-Temple-Expedition/')[1]
    files = len(T['testResults']); bad = sorted(rel(r) for r in T['testResults'] if r['status'] == 'failed')
    def at(name, x):          # the line of the test file that the failure's own trace names first
        m = re.search(re.escape(name) + r':(\d+):\d+', '\n'.join(x.get('failureMessages') or []))
        return int(m.group(1)) if m else None
    red = sorted([rel(r), x['fullName'], at(rel(r), x)] for r in T['testResults'] for x in r['assertionResults'] if x['status'] == 'failed')
    return {'fileNames': sorted(rel(r) for r in T['testResults']), 'files': files, 'filesFailed': len(bad), 'filesPassed': files - len(bad), 'failedFiles': bad,
            'tests': T['numTotalTests'], 'passed': T['numPassedTests'], 'failed': T['numFailedTests'], 'skipped': T['numPendingTests'], 'red': red,
            'emptyFailedFiles': sorted(rel(r) for r in T['testResults'] if r['status'] == 'failed' and not any(x['status'] == 'failed' for x in r['assertionResults']))}


F['TESTS_WITH'] = tests(tests_with)
if tests_base == 'none':
    if F['TESTS_WITH']['red'] or F['TESTS_WITH']['failedFiles']: stop('a test is red with the pass: the tests at the base commit are needed')
    F['TESTS_BASE'] = None
else:
    F['TESTS_BASE'] = tests(tests_base)
BASE_RED = F['TESTS_BASE']['red'] if F['TESTS_BASE'] else []
BASE_FILES = F['TESTS_BASE']['fileNames'] if F['TESTS_BASE'] else []
if 'tests/hands/reading.test.mjs' in F['TESTS_WITH']['fileNames']: stop('the run with the pass holds tests/hands/reading.test.mjs')
for r in F['TESTS_WITH']['red']:
    if r[0] not in BASE_FILES: stop('red with the pass and not run at the base commit: ' + r[0])
key = lambda r: [r[0], r[1]]
F['NEW_RED'] = [r for r in F['TESTS_WITH']['red'] if key(r) not in [key(x) for x in BASE_RED]]
F['BOTH_RED'] = [r for r in F['TESTS_WITH']['red'] if key(r) in [key(x) for x in BASE_RED]]
F['GONE_RED'] = [r for r in BASE_RED if key(r) not in [key(x) for x in F['TESTS_WITH']['red']] and r[0] in F['TESTS_WITH']['fileNames']]


# npm run world, base and with
def world(path):
    w = open(path, encoding='utf-8').read()
    m = re.search(r'world: (\d+) of (\d+) checks pass', w)
    if not m: stop('no count of checks in ' + path)
    return [int(m.group(1)), int(m.group(2))], [r for r in w.split('\n') if r.startswith('FAIL')], [r for r in w.split('\n') if r.startswith('pass')]


F['WORLD_BASE'], F['WORLD_BASE_FAILS'], _ = world(world_base)
F['WORLD'], F['WORLD_FAILS'], F['WORLD_PASSES'] = world(world_with)
bl = open(build_with, encoding='utf-8').read()
F['FLOOR_ROOTS'] = J(floor_roots)
F['BUILDS'] = bool(re.search(r'✓ built in ', bl)) and 'error' not in bl.lower()
json.dump(F, open(out, 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
print(json.dumps({k: v for k, v in F.items() if k not in ('TESTS_BASE', 'TESTS_WITH')}, ensure_ascii=False))
