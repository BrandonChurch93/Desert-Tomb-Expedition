# Key room round 18, heartbeat 3

22:10 MT. The note of 9:54 PM is saved word for word and read.

Landing trial, MEASURED: `agent/keyroom-landing-r18` at `9c2e4bf82178d8f8b5d5c17191dc420fb276c31e` (pushed, ls-remote equal; only that agent ref, no force, nothing discarded). Its line: main `36cddee3`, then `2d500407` (rounds 1 to 16), `ec08e9f9` (round 17 lining and walls), `9c2e4bf8` (round 17 floor and door).

On `9c2e4bf8`, each run alone: typecheck 0, clean build 0, dist-check 0, walk 43 PASS, film 32,483 triangles and 35 draws. `npm test` by itself: 1 failed, 566 passed. The one: `src/core/fitViews.test.ts` line 28, an untouched assertion. Main's `engine.ts` has lacked the string it expects since main's `e4d96928` (git grep on plain main: 0), so it fails on plain main too. No fix made by me. The freshness check passed inside that run.

Film fit on the landing against round 17's original: 7,789 pixels differ, all in one patch at the frame's right edge (rows 891 to 1009, columns 2617 to 2719). A striped block draws there on main. Main's `b5b22b23` turned the wall torch holders (`src/scenes/blockout.ts`); which object it is: UNKNOWN until checked by code. Not in my paths, not changed.

Main moved to `dedc068e` during the round: six commits, none on the eleven paths.

Wheels, cause MEASURED: the recess's share faded from 0.14 m inside, and the nearer wheel stood in the fade (L 75). In hand, with the back wall.

Not reached yet: round 18 stills, recipe file, final. No attachments.
