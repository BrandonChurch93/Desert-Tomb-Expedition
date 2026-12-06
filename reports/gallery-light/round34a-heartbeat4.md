Gallery light, round 34A, heartbeat 4 (in work). Row stays stand-in.

Flood fallback at the source, MEASURED: it works without the cube guard. Own branch agent/gallery-light-floodnormal-r34a = main 1a764b99 + 3399e409d6298fef70c11acc50507e8453ac9bfa. No recipe, guard, light, camera or exposure change. By your 22:27 order the change sits in the escape unit's src/world/escape/materials.ts (flood material only, own program key) plus floodNormal.test.ts (3 tests). Three's bump line is kept; only a bumped normal that is not a finite unit vector falls back to the unperturbed normal.

Regular escape.s12, film, 1360x765, blockout, main > fallback: whole 16.4 > 23.7; top quarter L* 0.11 > 8.41; second 3.38 > 17.63; third 24.71 > 31.22; bottom 37.32 > 37.33. Equal to the guard picture's readings; 17 pixels differ from it.

Ripples: front sand, rows 620-765, columns 60-260: 0 of 29,000 pixels changed.

gallery.look, same settings, main against fallback: 0 pixels differ, same sha256 30e06f39…57c2.

Pile pair c9a82e67 > 1a764b99, MEASURED: 207 pixels differ, all at the piles; top quarter 0.11 in both.

Gates at recipe head 61441d36, MEASURED: typecheck 0; gallery tests 52 of 52; dist-check PASS; determinism DIFFERENT (escape.walk frames 177, 360); still-fresh alone fails by 1 pixel. Which of recipe, guard or main causes that: UNKNOWN, bisecting now. Full npm test stopped by me.

Proof ref agent/gallery-light-proofs-r34a 9e78a02791726258c6945d744fd93aa98cf9035d, proof/gallery-light/round34a/. Fallback escape still 8cc5adb3…2290, 1,286,579 bytes.

The far end stays black; the sand fall stays thin.
No paid call. No blocked-turn notice. Nothing published.
