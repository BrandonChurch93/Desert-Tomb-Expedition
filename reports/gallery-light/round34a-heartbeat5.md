Gallery light, round 34A, heartbeat 5 (in work). Row stays stand-in.

Recipe branch agent/gallery-lighting-r34a is now f27e357ffd417d39d68eb0241a6844ed05d78254 = recipe 57078fe4 + main 1a764b99; the mirror guard 9f276bbe is reverted there. The flood fallback (agent/gallery-light-floodnormal-r34a 3399e409) is the blackout repair I stand by.

Gates at f27e357f, MEASURED: typecheck 0; gallery tests 50 of 50; dist-check PASS; full npm test exit 1 in 151 s, 572 of 574.

Two failures:
- src/core/fitViews.test.ts: the engine lacks 's09.endPos, s09.endLookAt, s09.vfovDeg'. It fails on pure main 1a764b99 too, run alone. Not my file.
- still-fresh, by 1 pixel (gallery.look after the clay view). It comes and goes: the same tree passed alone in 226 s; main + flood fallback passed alone in 207 s; the earlier head with the guard failed alone. Cause UNKNOWN; the guard is not shown to be it, though my revert's commit message says so.

Determinism at f27e357f: DIFFERENT (escape.walk, rough, frames 177 and 360; frame 720 same), with the same pixel hashes as with the guard. Running the same check on pure main now to tell recipe from main.

Fitted S12 pairs: not reached.

Final follows by 23:10.

The far end stays black; the sand fall stays thin.
No paid call. No blocked-turn notice. Nothing published.
