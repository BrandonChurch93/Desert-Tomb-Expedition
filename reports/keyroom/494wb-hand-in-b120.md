# Job 494wb hand-in: gears jam by the touch of the held pry bar only (538tw, 538uc, 538ue)

Second Key Room, Dec 23, 2026, 7:39 PM MST. Candidate `agent/keyroom-jam-touch-538tw-494wb-b120` @ `5a3b525d91b6f61994b0ffd33a8b9bb30ed7ddc2`, one commit on the 120th `c914a4a8`. The simulated headset (iwer 2.9.2) is not a real Quest 3; real Quest 3 UNKNOWN. Walks cold from camp. All figures MEASURED unless marked.

Files touched (13): `src/walk/live-step.ts` (+2 −2: lines 832, 1229); new tests `src/world/keyroom/jamNeedsTouch538tw.test.ts`, `beltDrawBesideGears538ue.test.ts`; adapted tests `src/world/keyroom/gearsPressDuringLift494tw.test.ts`, `keyMessage.test.ts`, `src/hands/beltPriority494tz.test.ts`, `src/walk/hands-carry-538rh.test.ts`, `hands-followup-538rj.test.ts`, `hands-keyroom-538ro.test.ts`, `hands-oil-touch-538rh.test.ts`, `headset-session-parity.test.ts`, `hand-play-areas456.test.ts`; `tools/emulator-full-playthrough-494tc.mjs`.

Failing first: 538tw 12 of 20 failed, then 20 pass; 538ue 18 of 25 failed, then 25 pass.

Whole gate run 1: 444 of 444 files, 2,491 of 2,491 tests pass; exit 1. Runner error: `[vitest-worker]: Timeout calling "onTaskUpdate"`, raised in vitest's own worker channel (`node_modules/vitest/dist/chunks/rpc.-pEldfrD.js:53`); which test file's worker: UNKNOWN (the runner names none). Run 2 is going.

|walk|result|Key Room|ceiling spare|
|controllers|completed, 0 set-backs, 0 page errors, 12,913 ticks|draw by squeeze, jam by touch, 144 ticks after the key|17.55 s of 20.0 s|
|tracked hands|completed, 0 set-backs, 0 page errors, 14,847 ticks|draw by pinch, jam by touch, 179 ticks|16.97 s of 20.0 s|

Scorpion: 4 strikes in 4 loops in both (494wo not seen). Tracked hands took 173 min of real time.

Onto the 123rd `c06888d3`: `git merge-tree` clean; the merge itself not tested.

Not reached: gate run 2, part C.
