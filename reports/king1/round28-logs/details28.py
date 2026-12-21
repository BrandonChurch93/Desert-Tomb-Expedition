"""details28.py: writes reports/king1/round28-details.md from this round's notes and logs (numbers are copied from the logs by code, not retyped)."""
import os
R = '/home/user/workspace/dte/'; W = R + 'out/work/king1/'
def rd(p): return open(p).read().rstrip('\n') if os.path.exists(p) else '(not made)'
o = ['# King 1, round 28: details\n',
     'Rows stay `stand-in`. Trials only: nothing installed, no acceptance asked, no score. Words: MEASURED = read by code from the mesh, the maps, the scene or a still; STATED = my own reading of a picture or of a cause; UNKNOWN = not established.\n',
     '## What the round asked, and what was done\n', rd(W + 'r24/asked28.md') + '\n',
     '## Commits, refs and exact files\n', rd(W + 'r24/commits28.txt') + '\n',
     rd(R + 'reports/king1/round28-notes.md').replace('# King 1, round 28: notes', '## Notes as written through the round') + '\n',
     '## The walk under flicker, every pair (MEASURED; `walkan28.py`)\n', '```\n' + rd(W + 'walkan28.log') + '\n```\n',
     '## Stills, pair by pair (MEASURED; `ulip28.py`, one line a pair)\n', '```\n' + rd(W + 'r24/ulip28.jsonl') + '\n```\n',
     '## Render budget (each job counted before it was started)\n', '```\n' + rd(W + 'budget_r28.log') + '\n```\n',
     '## Proof pictures and motion (branch `agent/king1-proofs-round28`, never merged)\n', rd(W + 'r24/proofs28.txt') + '\n',
     '## Gates\n', rd(W + 'r24/gates28.md') + '\n',
     '## `left_1` (unchanged this round)\n', 'exposure 0.94, contrast 1.75, roughnessFloor 0.32, mirrorFill 0.68, kneeStart 0.33, kneeCeiling 2.6, cavityFloor 0.6, grainRoughness 0.02, grainColour 0.02, paintContrast 0.\n',
     '## Open and UNKNOWN\n', rd(W + 'r24/unknown28.md') + '\n']
open(R + 'reports/king1/round28-details.md', 'w').write('\n'.join(o)); print(len('\n'.join(o).split()), 'words')
