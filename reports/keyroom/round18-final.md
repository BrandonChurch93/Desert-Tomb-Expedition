# Key room round 18, final

Branch `agent/keyroom-look`; the mail names this file's pushed commit. Code head `c7cc5240`; later commits are reports only. MEASURED, each run alone: typecheck 0, clean build 0, dist-check 0, walk 43 PASS, film 32,483 triangles and 35 draws. `npm test` by itself: exit 1, 554 of 555; the one is `tools/still-fresh.test.mjs`, untouched, 1 pixel.

Round 17's missing originals: `agent/keyroom-look-proofs-r17`, `b25e9d67`, `proof/keyroom/round17/` (SHAs: heartbeat 1).

Round 18 film: `agent/keyroom-look-proofs-r18`, `3cd737d391195786308693b558f8a441d5276270`, `proof/keyroom/round18/`: fit, clay fit, after (slab 0.7 m down), rest, pairs, `SHA256SUMS.txt`. Editable source: `src/world/keyroom/look.ts` at `c7cc5240`. Re-create: `git fetch origin agent/keyroom-look-proofs-r18 && git cat-file blob FETCH_HEAD:proof/keyroom/round18/<name> | sha256sum`.

Film fit, S07/round 17/round 18: back wall L 48/58/49. Nearer wheel, median L 12.3/46.7/13.7. Right wall L 28.3/29.9/29.9. Floor far right 17.8/22.3/22.3. Worse: Delta-E 8.62 to 8.71; near-black 12.97 to 13.69 %. `reports/keyroom/round18-measures.md`.

Landing: `reports/keyroom/round18-landing-recipe.md`. `agent/keyroom-landing-r18` at `39f2d0ce83adecbd29ffdc8ca3703e8c4f754b1f`: rounds 1 to 16, lining and walls, floor and door, round 18, then main `aad794d5` merged (only that agent ref pushed). `npm test` there: 1 failed, 578 passed: the freshness check, 1 pixel. Baseline, plain main `36cddee3`: 2 failed, 561 passed: the freshness check (34 pixels) and main's own `fitViews` line 28, which main repaired in `aad794d5`. No assertion changed.

Freshness: `reports/keyroom/round18-freshness.md`. Not the key room; cause UNKNOWN.

Not reached: slab pictures below 0.7 m (code only); the door's relief in an engine view (the shut-door picture stays a diagnostic override); the wheels' greener colour; main's own holder at the frame's edge. No attachments.
