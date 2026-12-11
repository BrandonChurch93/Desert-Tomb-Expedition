# Re-Judge 23 — Scorpion (`quality3/scorpion`)

- **Date (MT):** Dec 11, 2026, 2:13 AM MT
- **Branch:** `quality3/scorpion`
- **Commit (MEASURED):** `235a52698f6563c9f8755cbea1ee1dd669f4d419`
- **Baseline (`242c116b`):** `3.5 / 10`
- **Previous re-judge (`bf294496`):** `6.0 / 10`
- **New score:** **6.5 / 10** (`+3.0` vs baseline, `+0.5` vs previous)
- **Console errors (MEASURED):** `0`
- **Stand-ins count (MEASURED):** `0`
- **Scope check (MEASURED):** Clean — `public/assets/creatures/scorpion/*` and `src/creatures/scorpion*` only (plus upstream `kit/PROGRESS.md`).

## Draw Calls & Triangles (MEASURED; baseline `242c116b` UNKNOWN)
- `scorpion-ref-rough` (rough): `169` draw calls, `408,088` triangles
- `scorpion-fwd-rough` (rough): `158` draw calls, `408,066` triangles
- `scorpion-side-rough` (rough): `116` draw calls, `288,862` triangles
- `scorpion-ref-film` (film): `169` draw calls, `408,088` triangles

## Baseline Gaps Status
1. Dark muddy front chitin & specular rim contrast: **PARTLY FIXED** (close-up carapace dimpling and warm highlight sheen look much better in `scorpion-side-rough`, but front views still read as dark brown silhouette lacking `S09`'s gleaming obsidian rim and pale dusty dorsal plates).
2. Pale foot-tip triangles & grounded foot dust clouds: **PARTLY FIXED** (pale triangular artifacts on right-side foot tips are 100% gone and all 8 feet sit grounded, but the floor sand-dust plumes around the feet are barely visible).
3. Close-up claw faceting / specular blowout: **PARTLY FIXED** (closer claw surface is smoother overall, but `scorpion-side-rough` still shows a bright blown-out pale-yellow flat-faceted specular patch on the foreground pincer).

## Three Most Visible Gaps Now
1. Front-view obsidian rim & dusty carapace contrast (`scorpion-ref-film`, `scorpion-fwd-rough`): the scorpion still reads as dark chocolate-brown silhouette rather than `S09`'s gleaming wet-black obsidian chitin with sharp torch-lit Fresnel rims (especially on the arched tail/stinger and pincers) and pale limestone-sand dorsal dust.
2. Foot-tip sand-dust clouds (`scorpion-ref-film`, `scorpion-fwd-rough`): now that the pale foot-tip triangles are gone, the kicked-up sand puffs around the splayed feet are too faint to read compared to `S09`'s billowing floor dust clouds.
3. Foreground claw specular blowout & shape (`scorpion-side-rough`, `scorpion-fwd-rough`): the foreground right claw in `scorpion-side-rough` still clips to a bright pale-yellow flat-faceted highlight, and the pincer tips in `scorpion-ref-film` read slightly blocky.

## Regressions
- None observed (`0` console errors, `0` stand-ins).
