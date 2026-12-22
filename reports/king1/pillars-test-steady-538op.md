# Hall of Pillars: the fixed view `pillars.test` drew one of two pictures (Ruling 538op)

King 1 builder, Tue Dec 22, 2026. Every figure below is MEASURED by me unless it says STATED or UNKNOWN. No picture was opened; pictures were compared by code.

## What was read

Setup: Gallery Hall's tool, unchanged (capture path, playable detail, scene blockout, 320 x 180, `still('pillars.test')` on a cold page, then `gallery.test` and `burial.test`, each drawn twice).

On `join/candidate-494oe @ 2456dcb7`, ten cold loads:

- `pillars.test`: 6 of 10 loads differ from the first. There are two pictures only: sha256 `3c9abaf8...` (4 loads) and `8cfcb28a...` (6 loads). The two draws inside one load always agree.
- The two pictures differ in 2 pixels of 57,600 (x from the left, y from the top, RGBA): (186, 47) `[128,102,61,255]` against `[134,107,64,255]`; (185, 124) `[43,32,16,255]` against `[51,38,19,255]`. These are the same two pixels and values Gallery Hall STATED.
- `gallery.test` and `burial.test`: 0 of 10 differ.

## What draws those pixels

Read from the page by code (the draw lists of the still, and rays through the two pixels against the meshes):

- At both pixels two opaque meshes lie within millimetres of each other along the line of sight: `hall_pillars` (material `hall_pillars_baked_pbr`) and `pillars_carved_stonework` (material `hall_stonework_baked_pbr`). At the points tried: 21.719 m against 21.728 m, and 15.507 m against 15.514 m.
- three.js draws opaque meshes in the order of their materials' ids. A material gets its id when it is made. Both materials were made when their own files arrived (`Promise.all` in `buildPillarsUnit`), so which id was lower depended on which files came first.
- In 5 of 5 loads whose draw lists were read: pillars drawn first gives `3c9abaf8`; stonework drawn first gives `8cfcb28a`.
- Ids of other materials also change from load to load, between two loads with the same picture. In this view only this pair reaches pixels.

No wall clock and no random number reaches these pixels. It is the order in which downloaded files arrive.

UNKNOWN: why a gap of 7 to 9 mm at 15 to 22 m resolves by draw order (depth precision of the capture target, or a closer meeting at the true sample points). Not needed for the cure.

## The cure

`src/world/pillars/index.ts`, `loadHallStonework`: the stonework's material is made at the top of the function, before any file is asked for; its maps are set when they arrive. Its id is then always lower than the pillars' material's id, so the stonework is always drawn first.

No change to the look is intended, and none is claimed beyond this: the order now fixed is one of the two orders the build already drew, and the picture it gives (`8cfcb28a`) is the commoner of the two before (6 of 10 loads here; 3 of 4, STATED by Gallery Hall).

Test: `src/world/pillars/stoneworkDrawOrder.test.ts`, both orders of arrival. Without the cure 1 of 2 fails; with it 2 of 2 hold.

## Measured with the cure

Two heads were read. `e6539f69` is the cure alone on `join/candidate-494oe @ 2456dcb7`. `0d9a1e85` is that commit merged (automatic) with `join/candidate-494om-494on @ 391318e2`.

- On `e6539f69`, ten cold loads (20 stills): `pillars.test` is `8cfcb28a...` in 10 of 10 loads; 0 differ from the first. `gallery.test` (`8e26f9e7...`) and `burial.test` (`1ed5dad3...`) are as on `2456dcb7` without the cure. Page errors 0 in each load.
- On `0d9a1e85`, ten cold loads (20 stills): `pillars.test` `8cfcb28a...` 20 of 20; `gallery.test` `8e26f9e7...` 20 of 20; `burial.test` `a40e9fbb...` 20 of 20. Page errors 0 in each load.
- `burial.test` has another hash on the newer join than on the older one. One cold load of `391318e2` without the cure gives `burial.test` `a40e9fbb...` too, so that change comes from the join and not from the cure. That same load gave `pillars.test` `3c9abaf8...`: the two-picture reading is still there on `391318e2` without the cure.
- Tests by folder on `0d9a1e85`, `tools` included, `dist` built first: 291 files of 291, 1,577 tests of 1,577.
- `npx tsc --noEmit`: 0 errors. `node tools/gate.mjs --start`: 14 PASS, 0 FAIL.
- A trial merge of `0d9a1e85` with `join/candidate-494op @ 8f38565e` (in memory, `git merge-tree`) has no conflict.
- Files changed by the cure: `src/world/pillars/index.ts` and the new test. Nothing under `world/`, `sound/`, `parts/` or `public/`.

## Not done

- The same kind of race may exist between other pairs of materials in other rooms or other views; only `pillars.test`, `gallery.test` and `burial.test` were read.
- Live play was not read for this; the draw order rule is the same there.
