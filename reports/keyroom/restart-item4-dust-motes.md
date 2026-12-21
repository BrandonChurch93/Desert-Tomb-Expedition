# Key Room item 4: the dust motes, part row and made version (Dec 21, 4:12 PM MT)

Branch `agent/keyroom-dust-motes-r42` @ `f7ad1569`, cut from join 494ma, with join 494kr @ `e1f64e8f` merged in. It stacks on King 7's `candidate/ramp-dust-motes-538mi-494kn` @ `1e027e38` (not yet judged; I re-cut if his head moves). Proof: `agent/keyroom-play-proofs-r34` @ `112429a9`, `item4/inventory.txt`.

King 7's script and loader, unchanged: one card (4 points, 2 triangles, 1,156 B) and the falloff map (2,311 B, the ramp's bytes), 2 runs byte-identical. Same look: the tests compare the card with the one made in code; colour ×1.6 once, opacity 0.21 kept.

Edits: `src/world/keyroom/` (`dustMotesMade.ts`, its 5 tests, `index.ts`, `assetManifest.ts`), `public/assets/keyroom/` (2 files). Shared: `parts/PARTS.json` 3806–3836 (row `keyroom.dust-motes`), `ASSETS.md` 974–977. No edit to `src/parts/register.ts`.

MEASURED, headless Chromium, walker placed by state edit:
- Both torches lit: the row reads meshes 1, drawn 1, not flagged.
- Files refused: the card made in code stands, flagged.
- Local trial merge with job 5 (494mf), not pushed: 0 flagged meshes showing, fires out and lit.
- On the branch alone 4 flagged meshes show; job 5 settles them.

Gates green: typecheck; keyroom, bridge_keyroom, ramp, parts tests; blockout 9; start gate; rule 56 (148 rows, 0 errors); build; dist-check. One timed exit-slab test failed once under load (73 ms against 50); alone it passed. Not run: walk, perform (no play code changed).

UNKNOWN: Quest 3; shader-program cost; whether one instanced card is accepted. No frame compare run.

Next: Ruling 538mr.
