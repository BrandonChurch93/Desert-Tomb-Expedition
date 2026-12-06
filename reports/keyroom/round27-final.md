# Key Room round 27: final

Work agent/keyroom-integ-r27-carry 5dabe075a1f344992150db1142e5664f09f1e9f4 (R26 work plus main a1b436a3). One new file: src/world/keyroom/returnCarry.test.ts. Text proofs agent/keyroom-look-proofs-r27 d046c3c1d3832d2bc204e93c345968312c83462f (proof/keyroom/round27/TRACE.md). Source only: 475 MB free, under the 600 MB reserve; no picture. S07, kit/04-LOOK.md unchanged. Nothing installed.

Cause, MEASURED in node (walk, seed 1922):
- Control, going in (tick 12946, key room): torch lit in the other hand.
- Tick 17954: the route sets the torch in the sarcophagus holder; never retaken. Escape ticks with the torch in a hand: 0.
- Key return (tick 19258, z -75.895): torch 34.4 m behind, range 11.5 m; the mask alone is carried.
- R26's "torch in inventory" was the take's pin (engine.ts 2127), against the walk; with it the torch is drawn nowhere.
- Desktop live never mounts held tools nor sets the carried light (READ; scene level MEASURED): the control loses them the same way.
- Room culling: not the cause.

Regression: 4 tests, one kept as it.fails on the pin.

Proposed, not built (engine, walk not mine): A, frame() pins the walk's inventory. B, desktop live mounts by inventory, as the session path. C, walk's owner: retake the torch?

R26 correction: the "hanging item" was a falling rubble block of the escape unit (by projection; which of two, UNKNOWN).

Gates: typecheck 0; node tests (src, parts, tests) 563 of 563. Not run, reserve: clean build, dist-check, full npm test.

Not reached: picture proof; the engine's live path run in a browser.
