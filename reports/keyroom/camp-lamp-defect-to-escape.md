# Key Room to Escape: camp lamp left dark after the night (Dec 21, 4:26 PM MT)

Passed by Ruling 538mr. No line under `src/world/escape/` was edited; no code changed in this job.

Evidence: `agent/keyroom-play-proofs-r34` @ `2b43b870`, `proof/keyroom/round34/job7/camp-lamp-defect-for-escape.txt`, `diff-1-before-the-mend.txt`, `note-2-page-lines-and-lamp.log`, `lampprobe.mjs`.

Effect, MEASURED (hand-driven play to the end, then the restart before its mend): `camp_oil_lamp_light` strength 0 on the played page, 0.936 on a never-played page, same tick.

Cause, line numbers of join 494ks:
- `escapePointLightBudget.ts` 121–126 puts the far lamp out (0) and keeps 0.936 itself; its restore runs only at the next apply (75).
- `index.ts` 548 runs the night before the budget (557), so the night meets the 0.
- `nightSky.ts` 1256 saves that 0; 1450–1451 blend from it; 1527 writes it back when the night ends.
- Live play never runs the camp's update again (`blockoutCore.ts` 2613 is reached only from `engine.ts` 2798), so nothing sets 0.936.

Write order, MEASURED by a trap on the lamp (debug run, end reached by the walk's script): 0 budget, 0.936 restore, 0 budget, 11.5 night, 0 night restore, 0.936 the restart's mend. Six writes in all.

Where it shows today: only the restart at the end, mended there (`src/core/engine.ts` `restartAtEnd`, 494md). The night's saved 0 remains.

Possible mend, not tried: `pointLightBudget.restore()` before `nightAtmosphere.apply`.

UNKNOWN: other far lights saved at 0 the same way; Quest 3.

Gates: not run, no code changed.
