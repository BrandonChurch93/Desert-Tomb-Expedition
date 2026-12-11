# Re-Judge 15 — Dig Camp (`quality3/camp`)

- **Date (MT):** Dec 11, 2026, 1:27 AM MT
- **Branch:** `quality3/camp`
- **Commit (MEASURED):** `b740d385806de4549cd110817e000f5dce2599d7`
- **Baseline (`242c116b`):** `3.5 / 10`
- **Previous re-judge (`296b7a55`):** `5.4 / 10`
- **New score:** `6.5 / 10` (`+3.0` vs baseline, `+1.1` vs previous)
- **Console errors (MEASURED):** `0`
- **Stand-ins count (MEASURED):** `0`
- **Scope check (MEASURED):** Clean — `src/world/camp/*` only.

## Draw Calls & Triangles (MEASURED; improved vs prior `296b7a55` 52–80 calls / 65,959–98,539 tris; baseline `242c116b` UNKNOWN)
- `camp-ref-rough` (rough): `74` draw calls, `94,808` triangles
- `camp-fwd-rough` (rough): `65` draw calls, `79,448` triangles
- `camp-back-rough` (rough): `52` draw calls, `65,719` triangles
- `camp-ref-film` (film): `74` draw calls, `94,808` triangles

## Baseline Gaps Status
1. Flat unshaded playdough sand with zero cast shadows and missing golden sunset sky/sunbeams: **PARTLY FIXED** (wind-rippled sand, grounded prop/tent/crate shadows, golden upper-right sky, and warm sunbeams are present; sand tone still leans slightly saturated yellow-orange and sunset flare + drifting foreground sand haze remain softer than S01).
2. Blobby low-poly blurred orange cliff curtain with rounded rock lumps and stray floating black arc: **PARTLY FIXED** (main left/right cliffs now have rich craggy fractured sandstone relief meeting the sand cleanly with no abrupt seam; however, the back canyon wall visible dead-center through the narrow cleft still shows vertically stretched blurry orange-brown UV striping).
3. Duplicate lanterns on map table, flat solid-yellow straw slab in open crate, stiff flat tent canvas with stick guy-ropes, and smooth grey cylinder cans: **FIXED** (single glowing hurricane lamp, 3D loose straw stalks in open crate, draped canvas folds with thin taut guy-ropes & stakes, and ribbed metal petrol cans).

## Three Most Visible Gaps Now
1. Sunset atmosphere & sand palette (`camp-ref-film` vs `S01`): sand still reads saturated yellow-orange rather than S01's pale sunlit desert beige with crisp raking shadows, and the upper-right blazing sunset glare, radiating sunbeams, and drifting low foreground sand haze remain softer than S01.
2. Center canyon cleft back wall (`camp-fwd-rough`, `camp-back-rough`, `camp-ref-film`): the distant cliff wall visible straight through the narrow central canyon gap still shows vertically stretched blurry orange-brown texture striping, contrasting sharply with the craggy foreground cliffs.
3. Wooden crate & tent weathering (`camp-ref-film`): crates still show slightly smooth uniform horizontal plank shading, and the tent canvas looks slightly clean/pale yellow rather than S01's dusty weathered canvas with crisp folds and a leaning camp shovel.

## Regressions
- None observed (draw calls and triangles decreased slightly vs `296b7a55`).
