"""details27.py: writes reports/king1/round27-details.md from this round's notes and logs (numbers are copied from the logs by code, not retyped)."""
import os, subprocess
R = '/home/user/workspace/dte/'; W = R + 'out/work/king1/'; L = R + 'reports/king1/round27-logs/'
def rd(p): return open(p).read().rstrip('\n') if os.path.exists(p) else '(not made)'
o = ['# King 1, round 27: details\n',
     'Rows stay `stand-in`. Trial only: nothing installed, no acceptance asked, no score. Words: MEASURED = read by code from the mesh, the maps, the scene or a still; STATED = my own reading of a picture or of a cause; UNKNOWN = not established.\n',
     '## What the round asked, and what was done\n', rd(W + 'r24/asked27.md') + '\n',
     '## Commits, refs and exact files\n', rd(W + 'r24/commits27.txt') + '\n',
     rd(R + 'reports/king1/round27-notes.md').replace('# King 1, round 27: notes', '## Notes as written through the round') + '\n',
     '## Every number of the comparison (MEASURED; `meas27.sh`)\n',
     'Columns: pixels of the mouth\'s place (the changed skin laid through each camera); mm a pixel; L* median, 99th percentile, largest; step = L* per pixel between neighbours (99th percentile, largest); hard_pct = share of pixels over 6 L* per pixel; hot_y, hot_z = the brightest 2% of the place, their middle in the world (height; metres off the middle line, + toward the gallery camera); the diff lines count pixels changed by over 4 and over 12 levels inside and outside the place.\n',
     '```\n' + rd(W + 'meas27.log') + '\n```\n',
     '## The moving torch pass (MEASURED; `torch27.mjs`, `lip27.py torch`)\n', rd(W + 'r24/torch_reading27.md') + '\n', '```\n' + rd(W + 'torch27.log') + '\n```\n',
     '## Render budget (each still counted before it was started)\n', '```\n' + rd(W + 'budget_r27.log') + '\n```\n',
     '## Proof pictures (branch `agent/king1-proofs-round27`, never merged)\n', rd(W + 'r24/proofs27.txt') + '\n',
     '## Gates\n', rd(W + 'r24/gates27.md') + '\n',
     '## `left_1` (unchanged this round)\n', 'exposure 0.94, contrast 1.75, roughnessFloor 0.32, mirrorFill 0.68, kneeStart 0.33, kneeCeiling 2.6, cavityFloor 0.6, grainRoughness 0.02, grainColour 0.02, paintContrast 0.\n',
     '## Open and UNKNOWN\n', rd(W + 'r24/unknown27.md') + '\n']
open(R + 'reports/king1/round27-details.md', 'w').write('\n'.join(o)); print(len('\n'.join(o).split()), 'words')
