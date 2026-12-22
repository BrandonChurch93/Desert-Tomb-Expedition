# Candidate: a quiet re-ask on the Blade Bridge for the flame picture and the made dust mote (Ruling 538mt)

King 1's builder, Dec 21, 2026 (Mountain Time). Branch `candidate/bridge-quiet-reask-538mt`, on the hall's re-ask head `410cb508` (494mu, gated in at 5:36 PM) with `candidate/bridge-dust-motes-538mi @ 6a68aa67` (494mn) and `join/candidate-494mo @ c11d3596` merged in. Merges only.

Ruling 538mt: "A quiet re-ask for the picture is welcome if it is a few lines in King 1's own files, not required." This is the part the hall's note named as not built: the same for the bridge.

## What was there

The bridge's fire bowls with their flame picture, and the made dust mote's card and baked map, were asked for once when the room loaded. If the files failed, the part stayed drawn by code and counted as a stand-in until the page was loaded again.

## What changed

- `src/world/bridge/index.ts` (+26, -16): the import of the hall's `quietReAsk`; the two asks are wrapped as `braziersFlamesOnce` and `dustMotesOnce` (each hands what it made to the room to dispose of and answers yes or no); they stay in the room's one loading list; after it, `if (!braziersFlames) quietReAsk(braziersFlamesOnce, () => disposed);` and the same for the motes. The room is ready after the first ask, as before; it does not wait for the re-ask.
- `src/world/bridge/quietReAsk.test.ts` (new, 3 tests, read from the source: the bridge's loaders read their files only in a browser). `tools/bridge-quiet-reask.mjs` (new): the page reading below.

Shared files: none but the new tool. No row, no asset, no line of `src/core`, `src/scenes`, `src/walk` or `src/parts` in this commit. No light touched. The two loaders and `quietReAsk.ts` are not changed. The waits are the section rule's (1 s, 2 s, 4 s, 8 s, 16 s, then 30 s each time). It holds no door and shows no cue. Where the scene has set no rule (capture, tests, the film) there is one try, as before.

## MEASURED

Built page, live play, rough, 640 by 360, the flame picture and the mote's two files refused as a failed download (`node tools/bridge-quiet-reask.mjs`; three runs, the last with join 494mo in). Rows of the unit "bridge", meshes flagged (of those, drawn), fires out:

| Moment | Dust motes | Fire bowls and flames | Asks refused (flame picture, mote card, mote map) | Served |
|---|---|---|---|---|
| The bridge's section loaded | 1 (0) | 4 (3) | 27 or 28, 5, 15 | 0 |
| 4 s on, still refused | 1 (0) | 4 (3) | 30, 5, 15 | 0 |
| Files served again | 0 | 0 after 12.5 to 13.6 s | 30, 5, 15 | 1, 1, 1 |
| 5 s on | 0 | 0 | 30, 5, 15 | 1, 1, 1 |

- The motes are hidden until a fire is lit (`geom.dustMotes.visible = anyLit`, `index.ts:365`, read), so "0 drawn" with the fires out; the lit state was not read on this page.
- The 12.5 to 13.6 s is the wait then running: five asks had failed, so the next came 16 s after the fifth (STATED from the rule; the count of 5 card asks is MEASURED).
- In each reading the rows `bridge.shaft` (3 flagged, 0 drawn) and `bridge.ledges-at-the-two-ends-of-the-bridge` (1 flagged, 0 drawn) were there before and after. They are the code-built shapes kept hidden under the made ones; this candidate does not touch them.

## Tests (MEASURED)

- By folder (`src/walk src/world/pillars src/world/smallLife src/scenes src/parts src/core src/perform src/world/mechanisms src/world/bridge src/world/bridge_keyroom src/world/keyroom src/hands src/capture src/world/treasury src/world/escape src/world/burial src/world/gallery src/world/ramp parts`), with join 494mo in: 220 files, 1,154 of 1,154.
- Type check: 0 errors. Start gate: 14 PASS, 0 FAIL.
- `node tools/bridge-quiet-reask.mjs`: every check holds, ends with 0 (twice before the merge of 494mo, once after).
- The whole-repo run is off for this builder; the joiner runs it at merge.

## UNKNOWN

- How the swap looks when it happens in the middle of play: no picture was opened.
- The swap with a fire lit (motes drawn at that moment): not read.
- The headset: not read in the Quest 3 software session, only in live play on the desktop page.
