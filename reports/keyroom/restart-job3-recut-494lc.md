# Key Room job 3 re-cut for the judge's HOLD on 494lc (Dec 21, 6:33 PM MT)

Branch `agent/keyroom-scorpions-r35` @ `a9f58f2e273053b8ba96ec8fddab8207bcab9c78`, updated in place by fast-forward: `972a404d` + merge of join 494lb (`c7079b60`) + one mend commit. Nothing rebased or forced.

The fault, MEASURED on the merged tree before the mend: `src/scenes/door4-kings-far-hold.test.ts` fails with `this.keyroomUnit.setCreaturesScattered is not a function` at `src/scenes/blockoutCore.ts:2876`. Its Key Room unit double has no such method.

The mend: the call is now optional (`setCreaturesScattered?.(`) with one comment line. The test file, not mine, is not edited. After: that test passes.

Merge conflict, one: `src/walk/simulation.ts`. The Key Room scatter block and the join's ramp, pillars/bridge and gallery blocks are all kept, Key Room first.

Against 494lb, 8 files, +662/−1. Shared files: `src/scenes/blockoutCore.ts` 2876–2880; `src/scenes/mechanisms.ts` 71–76, 440–441; `src/walk/simulation.ts` 388–396. The rest is under `src/world/keyroom/`.

Gates green, MEASURED: typecheck; 472 tests in 2 targeted runs (scenes, keyroom, walk, treasury, ramp: 419; perform, bridge, ui: 53); start gate 14 PASS; build; dist-check.

Not run: the full test suite (by standing rule; the judge's run found only this one failure of 1,464, STATED); browser play; a headset.

UNKNOWN: Quest 3 behavior.
