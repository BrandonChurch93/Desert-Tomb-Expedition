"""details33.py: writes reports/king1/round33-details.md from this round's notes and logs (numbers are copied from the logs by code, not retyped)."""
import os, hashlib, glob, json
R = '/home/user/workspace/dte/'; W = R + 'out/work/king1/'; L = R + 'reports/king1/round33-logs/'
def rd(p): return open(p).read().rstrip('\n') if os.path.exists(p) else '(not made)'
def sha(p): return hashlib.sha256(open(p, 'rb').read()).hexdigest()
stills = sorted(glob.glob(R + 'out/work/stills/k1_r33_*.png'))
refs = [R + 'references/approved/Desert Tomb Expedition - DS K1 - 2720x1530.png', R + 'kit/04-LOOK.md']
states = [('R25, the installed king', W + 'shape27/C/king_left1.glb'), ('R32 (H3e), plain (masks, clay)', W + 'shape31/WH3e/king_left1.glb'), ('R32 (H3e) on the fist charts (gold)', W + 'shape31/WH3eM2/king_left1.glb'),
          ('R32 occlusion sheet Td', W + 'maps32/Td/king_left1_orm.png'), ('R32 clay sheet Tdclay', W + 'maps32/Tdclay/king_left1_orm.png')] + \
         [('far-hand step %s (plain); F1, F2 kept as failures, F3 is candidate F' % n, W + 'shape33/%s/king_left1.glb' % n) for n in ('F1', 'F2', 'F3')] + \
         [('candidate F on the fist charts (gold)', W + 'shape33/F3M2/king_left1.glb'), ('F occlusion sheet Fd', W + 'maps32/Fd/king_left1_orm.png'), ('F clay sheet Fdclay', W + 'maps32/Fdclay/king_left1_orm.png'),
          ('untreated occlusion sheet (maps30/M2_205), test Fplain', W + 'maps30/M2_205/king_left1_orm.png')]
lit = []
for n in ('Flit', 'Tlit'):
    p = W + 'shape33/%s/lit.json' % n
    if os.path.exists(p) and os.path.getsize(p):
        j = json.load(open(p)); lit.append('%s  %d  light test %s (TEST ONLY; %s; local copy removed for room, re-makable by lit33.py from %s)' % (j['out_sha256'], j['out_bytes'], n, 'drawn at p2, t1' if n == 'Flit' else 'made, never drawn', j['src']))
logs = sorted(glob.glob(L + '*'))
def block(t): return '```\n' + t + '\n```\n'
def js(name): return '`%s`\n\n' % name + block(rd(W + name))
o = ['# King 1, round 33: details\n',
     'Rows stay `stand-in`. Trials only: nothing installed, no acceptance asked, no score. Words: MEASURED = read by code from the mesh, the scene or a still; STATED = my own reading of a picture or of a cause; UNKNOWN = not established.\n',
     '## What the round asked, and what was done\n', rd(W + 'r24/asked33.md') + '\n',
     '## Commits, refs and exact files\n', rd(W + 'r24/commits33.txt') + '\n',
     rd(R + 'reports/king1/round33-notes.md').replace('# King 1, round 33: notes', '## Notes as written through the round') + '\n',
     '## States and trial sheets (local, not installed, not committed): sha256, bytes\n', block('\n'.join(['%s  %d  %s' % (sha(p), os.path.getsize(p), n) for n, p in states if os.path.exists(p)] + lit)),
     '## Fist measures on the stills (MEASURED; `meas33.py` through each still\'s own camera)\n'] + [js(os.path.basename(p)) for p in sorted(glob.glob(W + 'r33_fist*.json'))] + [
     '## How much of the far hand is seen and what hides it (MEASURED from the shapes; `seen33.py`, `hide33.py`)\n', block(rd(W + 'r33_hide_R32.log') + '\n' + rd(W + 'r33_hide_F3.log')),
     '## Baked torch light on the fists (MEASURED; `lm33.py`, `lmstill33.py`, `lmdir33.py`)\n', js('r33_lm.json'), js('r33_lmstill.json'), js('r33_lmdir.json'),
     '## Light test Flit (TEST ONLY): the tool\'s own read-back, and the far hand\'s pixels grouped by the baked light they held before\n', block(rd(W + 'shape33/Flit/lit.json')), js('r33_lmstill_Flit.json'),
     '## Render budget (each job counted before it was started)\n', block(rd(W + 'budget_r33.log')),
     '## Room on the disk (what was removed, how it was checked, and my slips)\n', block(rd(W + 'r33_room.log')),
     '## Proof pictures (branch `agent/king1-proofs-round33`, never merged; each line: path, sha256 as pushed, sha256 read back, bytes)\n', block(rd(W + 'r24/proofs33_raw.txt')),
     '## Composites checked against the stills (MEASURED)\n', block(rd(W + 'r33_cells.log')),
     '## Stills drawn this round (local, `out/work/stills/`, not committed): sha256, bytes\n', block('\n'.join('%s  %d  %s' % (sha(p), os.path.getsize(p), os.path.basename(p)) for p in stills)),
     '## References read, not touched: sha256\n', block('\n'.join('%s  %s' % (sha(p), os.path.relpath(p, R)) for p in refs)),
     '## Committed logs (`reports/king1/round33-logs/`): sha256\n', block('\n'.join('%s  %s' % (sha(p), os.path.basename(p)) for p in logs if os.path.isfile(p))),
     '## Gates\n', rd(W + 'r24/gates33.md') + '\n',
     '## `left_1` (unchanged this round)\n', 'exposure 0.94, contrast 1.75, roughnessFloor 0.32, mirrorFill 0.68, kneeStart 0.33, kneeCeiling 2.6, cavityFloor 0.6, grainRoughness 0.02, grainColour 0.02, paintContrast 0.\n']
open(R + 'reports/king1/round33-details.md', 'w').write('\n'.join(o)); print(len('\n'.join(o).split()), 'words')
