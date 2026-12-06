"""details32.py: writes reports/king1/round32-details.md from this round's notes and logs (numbers are copied from the logs by code, not retyped)."""
import os, hashlib, glob
R = '/home/user/workspace/dte/'; W = R + 'out/work/king1/'; L = R + 'reports/king1/round32-logs/'
def rd(p): return open(p).read().rstrip('\n') if os.path.exists(p) else '(not made)'
def sha(p): return hashlib.sha256(open(p, 'rb').read()).hexdigest()
stills = sorted(glob.glob(R + 'out/work/stills/k1_r32_*.png')) + sorted(glob.glob(R + 'out/work/stills/k1_r32p_*.png'))
stills += sorted(glob.glob(R + 'out/work/stills/k1_r32q_*.png'))
base = [R + 'out/work/stills/' + n + '.png' for n in ('k1_r30_Cclay_walk', 'k1_r31_WH3eclay_walk', 'k1_r31_WH3eM2_walk', 'k1_r31_WH3eM2_front')]
A = '/home/user/.perplexity/attachments/b48c3dbd1542484ebb1dd50330307685/'
refs = [A + 'T-D.png', A + 'LOOK.png', A + '04-LOOK.md']
states = [('C, the installed king (round 25)', W + 'shape27/C/king_left1.glb'), ('H3e, plain (masks, clay)', W + 'shape31/WH3e/king_left1.glb'), ('H3e on the fist charts (gold)', W + 'shape31/WH3eM2/king_left1.glb'),
          ('untreated occlusion sheet (maps30/M2_205)', W + 'maps30/M2_205/king_left1_orm.png')] + [('%s occlusion sheet' % n, W + 'maps32/%s/king_left1_orm.png' % n) for n in ('T1', 'Ta', 'Tb', 'Tc', 'Td')] + [('%s clay sheet' % n, W + 'maps32/%sclay/king_left1_orm.png' % n) for n in ('Tc',)]
logs = sorted(glob.glob(L + '*'))
o = ['# King 1, round 32: details\n',
     'Rows stay `stand-in`. Trials only: nothing installed, no acceptance asked, no score. Words: MEASURED = read by code from the mesh, the scene or a still; STATED = my own reading of a picture or of a cause; UNKNOWN = not established.\n',
     '## What the round asked, and what was done\n', rd(W + 'r24/asked32.md') + '\n',
     '## Commits, refs and exact files\n', rd(W + 'r24/commits32.txt') + '\n',
     rd(R + 'reports/king1/round32-notes.md').replace('# King 1, round 32: notes', '## Notes as written through the round') + '\n',
     '## States and trial sheets (local, not installed, not committed): sha256, bytes\n', '```\n' + '\n'.join('%s  %d  %s' % (sha(p), os.path.getsize(p), n) for n, p in states if os.path.exists(p)) + '\n```\n',
     '## Fist measures on the stills (MEASURED; `fist30.py` through each still\'s own camera)\n', '```\n' + '\n'.join(rd(p) for p in sorted(glob.glob(L + 'r32_fist_*.log'))) + '\n```\n',
     '## Outlines of the installed king through the stills\' cameras (MEASURED; H3e\'s are in round 31\'s `sil31_WH3e.log`)\n', '```\n' + rd(L + 'sil31_C.log') + '\n```\n',
     '## Render budget (each job counted before it was started)\n', '```\n' + rd(W + 'budget_r32.log') + '\n```\n',
     '## Room made on the disk (what was removed and how it was checked to be re-fetchable)\n', '```\n' + rd(W + 'r32_room.log') + '\n```\n',
     '## Proof pictures and motion (branch `agent/king1-proofs-round32`, never merged; each line: path, sha256 as pushed, sha256 read back, bytes)\n', '```\n' + rd(W + 'r24/proofs32_raw.txt') + '\n```\n',
     '## Composites checked against the stills (MEASURED)\n', '```\n' + rd(W + 'r32_cells.log') + '\n```\n',
     '## Stills drawn this round and the baselines they stand beside (local, `out/work/stills/`, not committed): sha256, bytes\n', '```\n' + '\n'.join('%s  %d  %s' % (sha(p), os.path.getsize(p), os.path.basename(p)) for p in stills + base if os.path.exists(p)) + '\n```\n',
     '## References read, not touched: sha256\n', '```\n' + '\n'.join('%s  %s' % (sha(p), os.path.basename(p)) for p in refs) + '\n```\n',
     '## Committed logs (`reports/king1/round32-logs/`): sha256\n', '```\n' + '\n'.join('%s  %s' % (sha(p), os.path.basename(p)) for p in logs if os.path.isfile(p)) + '\n```\n',
     '## Gates\n', rd(W + 'r24/gates32.md') + '\n',
     '## `left_1` (unchanged this round)\n', 'exposure 0.94, contrast 1.75, roughnessFloor 0.32, mirrorFill 0.68, kneeStart 0.33, kneeCeiling 2.6, cavityFloor 0.6, grainRoughness 0.02, grainColour 0.02, paintContrast 0.\n']
open(R + 'reports/king1/round32-details.md', 'w').write('\n'.join(o)); print(len('\n'.join(o).split()), 'words')
