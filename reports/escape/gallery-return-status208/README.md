# Status 208 · Carrying the mask back to the key room

The revised route gets past the fallen king and the gallery sand with the recovered mask in hand. Chromium's keyboard and mouse controls reached the key room, but this is not evidence of a real-time run from camp or a completed escape. The full-detail sculpture was tested for fit and cost, not added to the game.

## Return route

| Test | Distance walked after recovering the mask | Where it ended |
| --- | ---: | --- |
| [First steering attempt](first-detour.json) | 29.55 m | Blocked by sand under a ceiling crack. Mask held; no setback. |
| [Revised steering simulation](route.json) | 45.43 m | Reached the key room with the mask. All 2,099 outward movement ticks registered. |
| [Desktop input test](desktop.json) | 45.56 m | Reached the key room at tick 2,875. Mask in main hand, no setbacks, one escape start. |

The revised steering goes around the obstacles instead of relaxing their collision boundaries. The [route driver](route.ts) stages the burial entrance and starting tools and then walks at fixed ticks. It neither forces a defeat nor advances the route by setting a checkpoint.

The [Chromium driver](desktop.cjs) uses trusted keyboard and mouse events with the [production control bindings](desktop-entry.ts). It registered 36 drags and 41 key presses. The sequence included lighting the oil, unlocking the sarcophagus, moving its lid, refusing an early lift, lifting the mask, dropping it and recovering it. Two kings had fallen and the scorpion was still active at the destination; no page errors were recorded. This fixture supplies a lit torch, pry bar and holstered key. It does not run the renderer or real-time loop, start at camp, demonstrate scorpion defeat or finish the escape.

## Sculpture fit and cost

The trial replaces only the two return-aisle stand-ins in an isolated copy of the mounted rough escape unit, using King 2 from `agent/king2-mpfb` at `65ce467`. Each stand-in is 1,046 triangles; each replacement is 42,464. The [fit measurements](fit.json) are for the escape unit, not the entire gallery or the image backgrounds.

| Rough escape unit | Before | Two full sculptures | Unit limit |
| --- | ---: | ---: | ---: |
| Triangles, counting instances | 42,731 | 125,567 | 30,000 |
| Base draw calls | 16 | 16 | 30 |
| Colour passes | 21 | 21 | — |
| Unique decoded textures, base-level RGBA8 | 85.5 MiB | 121.5 MiB | 24 MiB |

The trial adds 82,836 triangles and 36 MiB to a unit already over both limits. Texture sizes exclude mipmaps and do not measure GPU residency. Neither the cost table nor the stills measure frame rate. Instanced falling rubble alone accounts for 17,952 triangles before the swap.

The fallen figure fits the angled obstacle envelope, 3.50 m long, 0.70 m thick and 1.00 m wide, with the low point on the floor. Its face and regalia make it recognizable as a king rather than a broken column, but its glossy, intact body does not read as fractured stone. The falling figure rotates about a fixed sole pivot, yet its bounding box extends 8.7 cm below the floor at 45° and 21.8 cm at 76°. Keep the existing playable stand-ins; neither this sculpt nor a new bronze finish was installed.

## Indoor sand and inspection views

The source change reshapes the shoulders of the three 155-vertex indoor piles and changes their surface treatment. It preserves their floor rims and leaves the positions and normals of all 209 exterior vertices unchanged in the base and both growth poses. The targeted escape checks passed: 19 tests in five suites. The sand now looks matte and finely grained rather than striped; the crest is too pointed and the polygonal rim still cuts sharply into the floor.

The [three originals](stills/) are unmarked 1280 × 720 inspection renders. They use separate cameras and staged lights, not the desktop test's view. The [capture settings](captures.json) record the cameras and image sizes; [scene setup](capture-scene.js) and [capture driver](capture.cjs) document the recipe. Seven escape assets loaded and the captures recorded no page or console faults.

| Picture | What to inspect |
| --- | --- |
| 3856 · Fallen King Sculpture Trial | The face and regalia read from the aisle; a convincing break and stone finish are still missing. |
| 3857 · Falling King at Half Tilt | The outline clears the plinth, but the measured floor penetration rules out this pivot as the final fit. |
| 3858 · Wind-Shaped Sand in the Return Aisle | The surface has lost its stripes; the silhouette and the edge where it meets the paving remain obvious. |

## Next checks

1. Broaden the crest and feather the sand into the paving. Check it at player eye height on the rendered return without changing collision.
2. Make a lower-cost broken king that keeps the face and regalia, use smaller shared textures, and reduce the cost of instanced rubble. Recheck floor contact throughout the fall and measure the mounted unit again.
3. Inspect the eighth standing king under the player's own torch before any bronze installation. Verify the return in real-time play, including pry-bar contact, scorpion defeat, the slab and blade timing; the staged input test does not establish those.
