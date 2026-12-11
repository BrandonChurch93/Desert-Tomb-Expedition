# Re-Judge 20 — Hall of Pillars (`quality3/pillars`)

- **Date (MT):** Dec 11, 2026, 1:48 AM MT
- **Branch:** `quality3/pillars`
- **Commit (MEASURED):** `bece78b5e1cb1e964ebe0a4324f42fc5c22ced4c`
- **Baseline (`242c116b`):** `5.5 / 10`
- **Previous re-judge (`319f6f74`):** `6.8 / 10`
- **New score:** **7.5 / 10** (`+2.0` vs baseline, `+0.7` vs previous) — **MEETS 7.0 BAR (HIGHEST SO FAR)**
- **Console errors (MEASURED):** `0`
- **Stand-ins count (MEASURED):** `0`
- **Scope check (MEASURED):** Clean — Pillars files only (`src/world/pillars/*`, `src/world/pillarsTreasury/*`, `src/world/mechanisms/mechanismLoader.ts`).
- **Trials 7–9 intact after perf fix (MEASURED):** Yes — polished bronze mirrors (zero flat white ovals), carved pale sandstone ashlar trough walls with oil-line soot, and reflected sunbeam into the glowing sunlit gold seal are all intact.

## Draw Calls & Triangles (MEASURED; baseline `242c116b` UNKNOWN)
- `01-refcam-rough` (rough): `94` draw calls, `109,858` triangles
- `02-player-fwd-rough` (rough): `77` draw calls, `95,868` triangles
- `03-player-mid-rough` (rough): `63` draw calls, `72,335` triangles
- `04-player-back-rough` (rough): `72` draw calls, `90,497` triangles
- `05-refcam-film` (film): `94` draw calls, `97,193` triangles
- `06-player-fwd-film` (film): `77` draw calls, `115,955` triangles
- `07-player-back-film` (film): `72` draw calls, `90,497` triangles

## Baseline Gaps Status
1. Flat pure-white oval mirror faces & dim far sun seal: **FIXED** (polished antique bronze mirrors catching warm sunlight; bright glowing golden sun seal on far double doors).
2. Plain dark-brown flat fire-trough boxes: **FIXED** (carved warm pale sandstone ashlar blocks, stepped plinths, pilasters, coping rims, and dark oil-line soot).
3. Sunbeam alignment/atmosphere, ceiling oculus, and floor weathering: **FIXED**

## Three Most Visible Gaps Now (Polish Toward 8–9)
1. Floor sand patches on lower-right and mid-left (`02-player-fwd-rough`, `04-player-back-rough`, `05-refcam-film`) still show sharp, flat polygonal boundaries against the flagstones instead of soft feathered drifted sand.
2. Ceiling oculus cutout (`05-refcam-film`) still reads as a crisp dark polygonal hole around a flat cream sky patch rather than S04's ragged crumbling limestone opening with softer backlit dust.
3. Far double-door surface (`02-player-fwd-rough`, `05-refcam-film`) and the bright mottled green/orange rear face of the nearest left mirror (`04-player-back-rough`) still read slightly simple/flat compared to the rich painted columns.

## Regressions
- None observed.
