Gallery R40A final 1/3 (clock), 07:41 Boise. In work; rows stay stand-in.

Head: agent/gallery-clock-r40a-work ac1094dc = trial 66fda4b1 plus merge of main a4468e49. Main f83ab78e (bridge change, notes) not joined; merge computes clean. Camera da291807. Proofs commit: last line.

MEASURED, real app, ordinary desktop mode, LOOK eye, software rendering:
- Unmodified main 4a7719c4 is frozen. The gallery time uniform is uploaded once, as 0, and never again through idling, W held and after; all 11 time uniforms likewise, while the walk tick runs 156 to 333. Screenshots seconds apart change 0 to 69 px.
- Trial, four lines in Engine.stepBlockoutLive (the scene is stepped with the walk's own tick): gallery time equals tick / 60 at all 26 samples, neither frozen nor doubled. Screenshots change 3,730 to 8,033 px.
- Frames withheld 6 s: tick and time hold (712, 11.867), then go on.
- Main build against trial build, pixel hashes: LOOK still equal; recorded walk frames 0 to 12 equal; escape frames 141 and 249 equal; frame 249 sought on a fresh page equal. S12: both builds give the same two pictures, one pixel apart, run to run.
- Typecheck clean. Suite 644 of 645: one render test timed out under my live run's load; alone it holds.

STATED from the code: scene time is absolute (tick / 60), so nothing integrates twice; escape and seek get no new clock.

Supersedes d4ca579e (named older main).

No paid call. No blocked-turn notice. Nothing published.
