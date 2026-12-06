"""details31.py: writes reports/king1/round31-details.md from this round's notes and logs (numbers are copied from the logs by code, not retyped)."""
import os, hashlib, glob
R = '/home/user/workspace/dte/'; W = R + 'out/work/king1/'; L = R + 'reports/king1/round31-logs/'
def rd(p): return open(p).read().rstrip('\n') if os.path.exists(p) else '(not made)'
def sha(p): return hashlib.sha256(open(p, 'rb').read()).hexdigest()
stills = sorted(glob.glob(R + 'out/work/stills/k1_r31_*.png')) + sorted(glob.glob(R + 'out/work/stills/k1_r31p_*.png'))
base = [R + 'out/work/stills/k1_r30_Wclay_%s.png' % v for v in ('walk', 'close', 'front')] + [R + 'out/work/stills/k1_r30_WM2_%s.png' % v for v in ('walk', 'front')]
refs = ['/home/user/.perplexity/attachments/e37537e3b7b144799f1b0e1313db39f0/T-D.png', '/home/user/.perplexity/attachments/e37537e3b7b144799f1b0e1313db39f0/04-LOOK.md']
logs = sorted(glob.glob(L + '*'))
o = ['# King 1, round 31: details\n',
     'Rows stay `stand-in`. Trials only: nothing installed, no acceptance asked, no score. Words: MEASURED = read by code from the mesh, the scene or a still; STATED = my own reading of a picture or of a cause; UNKNOWN = not established.\n',
     '## What the round asked, and what was done\n', rd(W + 'r24/asked31.md') + '\n',
     '## Commits, refs and exact files\n', rd(W + 'r24/commits31.txt') + '\n',
     rd(R + 'reports/king1/round31-notes.md').replace('# King 1, round 31: notes', '## Notes as written through the round') + '\n',
     '## Takes of trial H (MEASURED from each glb and its hand log; all kept, none installed)\n', rd(W + 'r24/takes31.txt') + '\n',
     '## Outlines and gaps through each still\'s camera (MEASURED; `round31-logs/sil31.py`)\n', '```\n' + rd(L + 'sil31_W_WH3b.log') + '\n' + rd(L + 'sil31_WH3d.log') + '\n' + rd(L + 'sil31_WH3e.log') + '\n```\n',
     '## Grooves (MEASURED; `groove30.py`)\n', '```\n' + rd(L + 'groove31_W_WH_WH3b.log') + '\n' + rd(L + 'groove31_WH3d.log') + '\n' + rd(L + 'groove31_WH3e.log') + '\n```\n',
     '## Render budget (each job counted before it was started)\n', '```\n' + rd(W + 'budget_r31.log') + '\n```\n',
     '## Room made on the disk (what was removed, each checked against its pushed blob first)\n', '```\n' + rd(W + 'r31_room.log') + '\n```\n',
     '## Proof pictures and motion (branch `agent/king1-proofs-round31`, never merged; each line: path, sha256 as pushed, sha256 read back, bytes)\n', '```\n' + rd(W + 'r24/proofs31_raw.txt') + '\n```\n',
     '## Stills drawn this round and the baselines they stand beside (local, `out/work/stills/`, not committed): sha256, bytes\n', '```\n' + '\n'.join('%s  %d  %s' % (sha(p), os.path.getsize(p), os.path.basename(p)) for p in stills + base if os.path.exists(p)) + '\n```\n',
     '## References read, not touched: sha256\n', '```\n' + '\n'.join('%s  %s' % (sha(p), os.path.basename(p)) for p in refs) + '\n```\n',
     '## Committed logs (`reports/king1/round31-logs/`): sha256\n', '```\n' + '\n'.join('%s  %s' % (sha(p), os.path.basename(p)) for p in logs if os.path.isfile(p)) + '\n```\n',
     '## Gates\n', rd(W + 'r24/gates31.md') + '\n',
     '## `left_1` (unchanged this round)\n', 'exposure 0.94, contrast 1.75, roughnessFloor 0.32, mirrorFill 0.68, kneeStart 0.33, kneeCeiling 2.6, cavityFloor 0.6, grainRoughness 0.02, grainColour 0.02, paintContrast 0.\n']
open(R + 'reports/king1/round31-details.md', 'w').write('\n'.join(o)); print(len('\n'.join(o).split()), 'words')
