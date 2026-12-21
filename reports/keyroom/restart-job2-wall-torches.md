# Job 2 finished: key room wall torches light in ordinary play

Fix branch for the joiner: `agent/keyroom-play-r34` `af240bdb` (2 commits on `join/candidate-494kc` `d4721a34`). Proofs: `agent/keyroom-play-proofs-r34` `d0902e02`.

Built (all MEASURED; Node walks from Dig Camp, no seeded state, scene not drawn):
- Desktop: with the lit torch in a hand, inside the room, within 2.0 m of an unlit wall torch, the prompt "E: Light wall torch" shows and the press lights that torch alone. Nearer the key, the press takes the key. Prompt and press ask one function.
- Headset: the hand holding the lit torch within 0.85 m of the flame lights it, no press (gallery builder's pattern, `6d9f6868c`).
- Each torch burns by itself in the room unit, and stays lit after the ceiling set-back.
- Defect fixed: the key is taken from inside the room only. A press at the set-back point does nothing.
- Walk G: both torches lit, key, jam, gallery; 0 set-backs.

Gates run, all green: typecheck; 37 test files, 253 tests; `blockout.test.ts` 9; `npm run walk` 43 PASS; `npm run perform`; `gate --start` 14 PASS; `npm run build` and `dist-check` PASS. Not run: full `npm test` (browser capture).

Edits: `src/world/keyroom/index.ts`, `liveTorches.test.ts` (14 tests). Shared files, flagged: `src/walk/live-step.ts`, `src/walk/session-input.ts`, `src/scenes/blockoutCore.ts` (2 lines). The gallery torch branch edits the same two walk files: a small conflict for the joiner.

Not reached: a drawn check in a browser.

Area 6 mechanics still missing: 1 (small scorpions scatter). Job 3 starts now.
