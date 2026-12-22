Report 82, King 1, 7:02 AM MT Dec 22. 538pm item 4. Head: 68th join `67994181`.

MEASURED (scene law by code, node, 3,600 ticks, walker standing in blade 1's line, put back after each set-back): drawn blade inside the body 1,461 ticks in 26 passes; 1,189 of those ticks the acting blade was away and no set-back came. Acting blade in reach 617 ticks; drawn blade in the body in 260 of them. At set-backs the drawn blade was up to 0.71 m clear. Blades 2 to 4 alike (no set-back 1,198, 1,175, 1,227 ticks).

MEASURED (built page, rough tier, emulated Quest 3, software-drawn, 600 frames, blade 1): the drawn pivot follows the bridge unit's own law to 0.0000 rad. Same frame: drawn blade at x -1.57, acting blade at x +3.15. 4 set-backs.

STATED (code): drawn, `src/world/bridge/spec.ts`: swing 1.75 m as the layout says, 1.35/1.48/1.62/1.28 rad/s. Acting, `src/scenes/mechanisms.ts:579`, `colliders.ts:280`: swing 3.16 m (walls at 2.75), 1.4 rad/s. Nothing ties them.

A standing player sees the blade pass through his body, mostly with no set-back; set-backs come with the drawn blade elsewhere. Defect.

Cure, building now, own files: the drawn blades take the acting blades' speed and phases, so both cross the middle on the same tick. Left over: acting swing 3.16 m against drawn 1.75 m. Exact match needs two numbers in `mechanisms.ts` and `colliders.ts` (not mine; recorded walk timing changes): ruling asked.

UNKNOWN: real headset. Next 538px. Disk 2239 MB.
