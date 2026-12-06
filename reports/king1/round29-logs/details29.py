"""details29.py: writes reports/king1/round29-details.md from this round's notes and logs (numbers are copied from the logs by code, not retyped)."""
import os
R = '/home/user/workspace/dte/'; W = R + 'out/work/king1/'
def rd(p): return open(p).read().rstrip('\n') if os.path.exists(p) else '(not made)'
o = ['# King 1, round 29: details\n',
     'Rows stay `stand-in`. Trials only: nothing installed, no acceptance asked, no score. Words: MEASURED = read by code from the mesh, the maps, the scene or a still; STATED = my own reading of a picture or of a cause; UNKNOWN = not established.\n',
     '## What the round asked, and what was done\n', rd(W + 'r24/asked29.md') + '\n',
     '## Commits, refs and exact files\n', rd(W + 'r24/commits29.txt') + '\n',
     rd(R + 'reports/king1/round29-notes.md').replace('# King 1, round 29: notes', '## Notes as written through the round') + '\n',
     '## State against state: stills and the 20 walk frames, seconds a frame, load and draw seconds (MEASURED; `wan29.py`)\n', '```\n' + rd(W + 'wan29.log') + '\n```\n',
     '## The fists against the adjoining wrists in every still (MEASURED; `fistdist29.py`, `fistlum29.py`; CIE L* at the 10th, 50th, 90th hundredth, hue, chroma)\n', '```\n' + rd(W + 'fist29.log') + '\n```\n',
     '## Model costs (MEASURED from each glb)\n', '```\n' + rd(W + 'cost29.log') + '\n```\n',
     '## Render budget (each job counted before it was started)\n', '```\n' + rd(W + 'budget_r29.log') + '\n```\n',
     '## Proof pictures and motion (branch `agent/king1-proofs-round29`, never merged)\n', rd(W + 'r24/proofs29.txt') + '\n',
     '## Gates\n', rd(W + 'r24/gates29.md') + '\n',
     '## `left_1` (unchanged this round)\n', 'exposure 0.94, contrast 1.75, roughnessFloor 0.32, mirrorFill 0.68, kneeStart 0.33, kneeCeiling 2.6, cavityFloor 0.6, grainRoughness 0.02, grainColour 0.02, paintContrast 0.\n',
     '## Open and UNKNOWN\n', rd(W + 'r24/unknown29.md') + '\n']
open(R + 'reports/king1/round29-details.md', 'w').write('\n'.join(o)); print(len('\n'.join(o).split()), 'words')
