# King 1, round 29: working notes (trial only, nothing installed)

Brief saved word for word at `out/work/king1/brief-king1-29-round29.md` (git-ignored). Attached T-D, LOOK and 04-LOOK.md checked on arrival: all three SHA-256 equal the brief's.
Baseline W = `fists_king1.py <C> <out> 0.66`, sha256 795e0d41c198c542c3efcfb402b8b1f7ec7c16b4ee4ead5e340f1cb9a54e1387. C, S, U, W and the installed statue are kept as they are.

## Controls
C drawn again by this round's tree (`k1_r29_C_look`) against round 28's C: the king's part of the frame (x < 520) equal pixel for pixel; 43 pixels elsewhere differ by more than 1 level (flame). So round 28's C and W stills and walks stand as this round's controls.

## What the fists are (MEASURED on W)
Each fist: four finger pieces of 504 points, a thumb of 392, three blocks of 260. All eight are unwrapped into one patch of about 57 x 57 texels of the 4096 maps: occlusion a flat 205, roughness about 100, normal map nearly flat. Their second UV set (the room's baked light) is one patch of about 11 x 17 texels of the 1024 sheets.
The arm's skin beside it: occlusion 75 to 90 (a baked occlusion: the arms lie against the chest), 220 at its open end; roughness 80 to 90.
The finish (`surface.ts`) reads the occlusion channel as cavity: 153 and over is high ground; below it the gold darkens toward cavityFloor and roughens.

## A: fingers only (`pipeline/kings/king1/fingers_king1.py`, log `round29-logs/WA_king_left1.fingers.json`)
Only the eight finger pieces and two thumb pieces move. Contact is counted before and after for every pair of pieces and for the rod's own surface.

## B: fist surface only (`pipeline/kings/king1/fistgold_king1.py`)
First try (kept as `round29-logs/fistgold_first_try.py`, log `WB1_first_try_king_left1.gold.json`): the fist laid on a square of the forearm with the wrist's own median values. Drawn (stills named `k1_r29_WB_*`): fists L* 11.7 and 22.2 at the gallery camera against the wrist's 59.6. Withdrawn.
Second: the arm's gold values with an occlusion that follows the fist's own creases; the level on open faces is a number on the command line, chosen by drawn front stills.

## Disk
Reserve this round 900 MB (round 28: 1,050). Planned writes about 140 MB. Budget lines: `round29-logs/budget_r29.log`.
