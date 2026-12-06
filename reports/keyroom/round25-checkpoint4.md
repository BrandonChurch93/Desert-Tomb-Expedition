# Key room look, round 25, checkpoint 4

Clock 09:05 MT. Limit 09:59 MT.

Two SET cameras off the centre line at the approach (tick 21963, z -72.992, a place inside the gallery's bounds in `world/layout.json`), each turned to one post, MEASURED:
- eye x +0.9, post at +x: 3.748 % moved, L 84.0 to 59.9.
- eye x -0.9, post at -x: 3.801 % moved, L 82.2 to 68.4; pixels with a channel at 250 or over 6464 to 0.
Moved lines meet the escape doorway frame (584 of 610, 574 of 609), the edge of my wall face, and the gallery's see-through dust sheets (another builder's, unchanged). The result does not hang on one camera.

Clip of the return crossing, z -75.981 to -70.522, ticks 21894 to 22020: 43 frames, 800x450, original and material drawn from the same walked state at every third tick, hands and carried torch moving. It is frame-stepped and plays at the walk's own speed, 20 frames a second, 2.15 s. It is NOT a desktop recording: this machine draws by software, 10 to 12 s a frame at that size. No empty frame.

Proofs `agent/keyroom-look-proofs-r25` 596edce5d4d1ef39aa5a8aeae9644472f78d1569: `proof/keyroom/round25/clip-frame-stepped/`, `approach-off-centre-set-camera/`, `pairs/`, `measured.txt`.

Running now on `agent/keyroom-integ-r25-posts` 8ffbb92ee627517fef7419009d45f5d84a1feb2b: typecheck, clean build, dist-check, then `npm test` by itself. Not installed.
