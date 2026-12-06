# Escape sand: three piles under their ceiling streams

The sand used to grow by scaling a single mesh about the world origin. At escape progress 0.55 the gallery's three mound centres therefore moved 14.01, 13.28 and 12.69 metres down the hall. The shipped mesh was already in room coordinates: applying the fallback floor translation a second time put its floor at −6.396 m instead of −3.500 m. Its separate exterior drift was translated too.

The repair keeps one mesh and the original asset, texture coordinates, materials and triangles. Each gallery pile now grows about the stone contact point directly below its own stream. Its lower edge stays at the floor while its peak accommodates the rising sheet of sand. The exterior drift grows about its own ground, not the gallery floor. The two end poses and their normals are prepared only when the geometry changes; subsequent frames change two interpolation weights. Swapping the real asset into an already running escape preserves the current pose.

## What was measured

- On the previous shared version, a downward ray cast at the first stream missed its pile altogether in rough fallback, film fallback and the shipped mesh. All three added tests failed before the repair.
- Anchoring alone was insufficient: the second peak was still 4.4 cm below the moving sand at progress 0.35 in the test. The additional test measures both real triangle surfaces, not their bounding boxes.
- In the project's seed 1922 at progress 0.55 and time 2.4 s, the loaded mesh stands **0.705, 0.522 and 0.333 m** above the moving sand under the three streams. Across all three piles, four positive progress settings and three motion times, the smallest measured difference was **0.253 m**.
- The same probe cast 120 rays into the top quarter of the fitted escape camera. None hit an opaque escape-overlay mesh. This geometry-only diagnostic does not test transparent sheets, lighting, or renderer programs; it does not explain the blackout.

Reproduce the numeric sample with `npx vite-node tools/escape-sand-check.ts`. Tests: `npx vitest run src/world/escape src/scenes/blockout.test.ts --maxWorkers=1`; 17 passed. Type checking and the deterministic walk also passed. No camera, light, collider, gameplay state or animation timing was changed. A matched scene capture is still owed; geometric contact is not a visual approval.

## What the camera shows before the repair

The fitted escape still at proof revision `1e48530d5b87c8ebc40f8f0c2b22ebc8c842530f`, under `proof/gallery-light/round34a/`, reproduces the blackout before the sand repair. The fallen form and orange floor are visible. Most of the stone above them is not. The approved S12 picture instead shows the upper shafts, stone and suspended dust.

Counting decoded 8-bit RGB pixels with **all three channels below 16**, in the top quarter (floor the height divided by four), gave:

| Original image | Top-quarter sample | Nearly black |
| --- | ---: | ---: |
| Pre-repair fitted view, 1360 × 765 | 1360 × 191 | 258,693 of 259,760 (99.59%) |
| Approved S12, 2720 × 1530 | 2720 × 382 | 4,574 of 1,039,040 (0.44%) |

This is the fraction of nearly black pixels under one fixed threshold, not a lightness score. It measures the visible failure; it cannot identify its cause. The still is not an after picture of the repaired piles.
