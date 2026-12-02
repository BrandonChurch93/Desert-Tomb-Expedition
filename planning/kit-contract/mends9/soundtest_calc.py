#!/usr/bin/env python3
# Ninth round: the sound test lists, counted against sound/cues.json of each kit draft. Prints; writes nothing.
import json, sys, pathlib, math
def up(x): return int(math.floor(x + 0.5))  # the kit rounds a half up: 1.5 s at 11 is 17, 2.5 s is 28
ROOT = pathlib.Path('<manager's machine>/repos')
CAND = {
 'Swamp-Temple-Expedition': dict(
  model=[('A01', 15), ('C14', None), ('M07', None)],
  ids='A04 A07 L01 L02 L05 L10 L11 C01 C05 C11 C12 C16 C17 C19 F02 F03 F04 F05 F06 F08 F09 F10 F15 F16 H02 H04 H05 H06 H07 H09 H12 H15 H17 H18 H20 H21 P02 P03 P07 P11 P13 P14 M01 M02 M05 M06 M09 M10 M11 M14 E01 E06 E08 E11 E12 B01 B02 U03 U04 U05'.split()),
 'Desert-Tomb-Expedition': dict(
  model=[('A07', 10), ('P09', None), ('C07', None)],
  ids='A04 A08 A19 L01 L05 L06 L08 L09 L10 C01 C03 C04 C05 C09 C10 C12 F01 F02 F03 F04 F06 F07 F10 H01 H04 H05 H07 H08 H09 H10 H13 H15 H16 H17 H18 H19 H26 P01 P04 P07 P10 P11 P12 P17 P18 P25 M01 M04 M05 M06 M09 M15 M18 M22 M24 M28 M32 M33 E02 E03 E05 E07 E10 E13 U03 U04 U06'.split()),
}
for proj, cand in CAND.items():
    c = json.load(open(ROOT / proj / 'planning/kit-draft/sound/cues.json', encoding='utf-8'))
    rate = c['rate_credits_per_second']
    by = {r['id']: r for r in c['cues']}
    print('=====', proj)
    mt = 0
    for cue, secs in cand['model']:
        r = by[cue]; s = secs if secs else r['seconds']
        cr = up(s * rate)
        mt += 2 * cr
        print(f"  model test {cue} {r['name']!r} {s}s x2 models = {2*cr} (row: {r['seconds']}s, {r['files']} files, {r['type']}, {r['priority']})")
    tot = 0; secs = 0
    bysec = {}
    for i in cand['ids']:
        if i not in by: print('   MISSING', i); continue
        r = by[i]
        tot += r['credits_each']; secs += r['seconds']
        bysec.setdefault(r['section'], []).append(i)
        print(f"  {i} {r['type']:4} {r['seconds']:>5}s files={r['files']} {r['priority']:6} {r['credits_each']:>4}  {r['name']}")
    print('  model test', mt, '; list', len(cand['ids']), 'cues', round(secs,1), 's', tot, 'credits; together', mt + tot)
    print('  by section:', {k: len(v) for k, v in bysec.items()})
    allsec = {}
    for r in c['cues']: allsec.setdefault(r['section'], []).append(r['id'])
    print('  sections in file:', {k: len(v) for k, v in allsec.items()})
