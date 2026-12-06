# Blade Bridge R3 — Isolated Sunburst Direction Fix (`angle-only`)

- **Branch:** `agent/bridge-r3` (from `origin/main` `a4468e49b4bc790e9e4477708dc44c3e2182414e`)
- **Proof branch:** `agent/bridge-r3-proof` (orphan branch holding all unmarked PNGs, `1.00×` real-time silent MP4 swing passes, metrics JSONs, and this report)
- **Scope:** Isolate ONLY the R1 sculpted sunburst rib direction fix (`src/world/bridge/geometry.ts:333`) against current `main`, keeping the existing blade finish, texture, thickness, UVs, chain model, behaviour, traps, audio, references, and lighting 100% unchanged.
- **Prior work kept separate:**
  - R1 full darker blade trial & rejected bright trial remain isolated on `agent/bridge-r1` (`02a86c52`) / `agent/bridge-r1-proof` (`a14e4d1b`).
  - R2 isolated support-chain silhouette & wrought-iron finish remain isolated on `agent/bridge-r2` (`c47357d0`) / `agent/bridge-r2-proof` (`a693b3db`).

## Code Change (`agent/bridge-r3`)

1. **`src/world/bridge/geometry.ts` (line 333 — 1-line change):**
   - `main` (`a4468e49`): `makeTransform(rx, ry, face * (thick * 0.48), 0, 0, a - Math.PI * 0.5)`
   - `angle-only`: `makeTransform(rx, ry, face * (thick * 0.48), 0, 0, Math.PI * 0.5 - a)`
   - **Geometry proof:** Each rib is a `BoxGeometry(0.028, ribLen, 0.026)` whose long axis is local `+Y (0, 1, 0)`. Under Z-rotation `rz`, local `+Y` maps to `(-sin(rz), cos(rz), 0)`. For polar angle `a ∈ [0.09π, 0.91π]`, the outward radial vector from the sun hub `(0, topY - 0.08)` to the curved crescent rim is `(+cos(a), -sin(a), 0)`. The old `rz = a - π/2` mapped `+Y` to `(+cos(a), +sin(a))` (vertically inverted, converging into an X-tangle at the bottom edge). Changing to `rz = π/2 - a` maps `+Y` to `(-cos(a), +sin(a))`, which is exact collinear alignment with the radial ray on both faces (`face = -1` rear, `face = +1` front).
2. **`src/world/bridge/bridge.test.ts`:**
   - Added deterministic unit test `R3 sunburst direction: confirms all 13 sculpted relief ribs on both faces radiate outward from the sun hub`, verifying directly on `bridge.blades[0].bladeMesh.geometry` that every rib on `face = -1` and `face = +1` has mesh vertices within `< 0.025 m` of both its true hub-side inner endpoint and rim-side outer endpoint along `(+cos(a), -sin(a))`.

## Visual Comparison: `main-baseline` vs `angle-only`

All captures were run in the real browser bundle (`dist/`) with `0` console/page errors, same lighting, and unmarked renders.

| View | Face / Pose | `main-baseline` (`a4468e49`) | `angle-only` (`Math.PI * 0.5 - a`) | Same-pose pixel diff |
| --- | --- | --- | --- | --- |
| `player-mid-span-front` | Front (`+z`) face at player eye (`z = -59.0`) | 13 ribs converge upside-down at bottom edge in a crossed fan | All 13 ribs radiate cleanly outward from sun hub to crescent rim | `1.88%` px > 5 (`mean_abs = 0.953`) |
| `player-entry-lit` | Front (`+z`) face at player eye (`z = -56.13`) | Inverted rib tangle clearly visible on blade 1 & 2 | Clean outward sunburst fan across all foreground blades | Live swing capture |
| `player-crossing` | Mid-crossing near blade 4 (`z = -61.32`) | Front chain / blade pass at player eye | Matches exact crossing timing (`pass-crossing-1x.mp4`) | Live swing capture |
| `player-return-back` | Rear (`-z`) face looking back toward Hall of Pillars (`z = -61.49`) | Inverted rib tangle clearly visible on rear face of swinging blades | All 13 rear-face ribs radiate cleanly hub-to-rim on both visible blades | Live swing capture |
| `film-s06` | Canonical S06 shot (`film` tier) | Inverted ribs on all 4 blades | Clean outward sunburst on all 4 blades | `1.98%` px > 5 (`mean_abs = 0.989`) |
| `player-entry-dark` *(contrary view)* | Unlit fires before torch ignition (`z = -54.84`) | Dark silhouette; inverted ribs catch faint specular glint | Dark silhouette; outward ribs catch faint grazing highlight | Live swing capture |

Normal-speed (`1.00×` real-time, `6` ticks/frame at `10 fps`, silent `H.264`) motion passes are preserved for both `main-baseline` and `angle-only`:
- `pass-crossing-1x.mp4` (forward crossing viewing front `+z` faces in motion)
- `pass-return-1x.mp4` (return pass viewing rear `-z` faces in motion)

## Does Paint or Relief Vanish Against the Bronze?

- **In lit views (front `+z` at crossing/mid-span, rear `-z` at return, and `film-s06`): neither vanishes.**
  - **3D sculpted relief:** Remains clearly legible on both faces. The raised side walls of the 13 ribs catch warm firelight/specular highlights and separate cleanly against the darker patinated bronze crescent.
  - **Painted texture rays (`bladeBronze`):** Also remain clearly legible underneath the 3D ribs in lit views, reading as warm ochre/brown radial stripes beneath the raised bars.
- **In the contrary dark view (`player-entry-dark`, fires unlit): paint vanishes first, while 3D relief survives faintly.**
  - Without brazier light, the painted radial rays disappear into the dark bronze silhouette, whereas the 3D sculpted ribs still catch subtle grazing corridor/torch specular edges.

## Separate Reversible Choice Against `angle-only`: `angle-plus-hub-uv` (Not Committed)

Inspecting `angle-only` closely at player's eye (`mid-span-front`, `return-back`, `entry-lit`, and `film-s06`) revealed a secondary UV-mapping artifact that is completely separate from the rib angle:
- Because the central round sun boss (`CylinderGeometry`) and 13 ribs (`BoxGeometry`) keep Three.js's default `[0..1]` UVs on the `bladeBronze` atlas, **a miniature copy of the entire crescent-blade texture (complete with a pale cream cutting-edge C-ring and tiny sunburst) is stamped inside the round sun hub on both faces**, and the rib ends pick up pale cream patches from the cutting-edge region of the atlas.
- As a **separate, reversible choice** (NOT committed to `agent/bridge-r3`), we tested `angle-plus-hub-uv`: a 10-line helper in `buildSingleBladeGeometry` that pins only the hub cylinder vertices to `(0.50, 0.92)` and rib box vertices to `(0.50, 0.90)` — sampling the existing burnished-gold sun-hub swatch of the **unchanged** `bladeBronze` texture (zero texture, material, finish, thickness, or chain changes).
- **Result (`angle-plus-hub-uv` vs `angle-only`):** `film-s06` changes `2.27%` of pixels (`mean_abs = 0.875`), `player-mid-span-front` changes `3.17%` (`mean_abs = 1.346`). The miniature stamped blade inside the sun hub disappears completely on both faces (`mid-span-front`, `return-back`, `film-s06`), leaving a clean burnished-gold solar disc and 13 crisp raised gold-bronze rays against the dark bronze crescent.
- All `angle-plus-hub-uv` unmarked stills and metrics are included on `agent/bridge-r3-proof` so the lead can either merge pure `angle-only` from `agent/bridge-r3` or apply the 10-line UV-pinning follow-up cleanly.

## Verification

- `npm run typecheck`: **PASS** (`0` errors)
- `npx vitest run src/world/bridge/bridge.test.ts src/scenes/blockout.test.ts --maxWorkers=1`: **14/14 PASS** (7/7 `bridge.test.ts` including new R3 sunburst geometry test + 7/7 `blockout.test.ts`)
- `npm run walk`: **PASS** (`24532` ticks, `6m 48.9s`, all setbacks, door-seal gates, and escape checks passed, `0` regressions)
- Browser captures (`main-baseline`, `angle-only`, `angle-plus-hub-uv`): **0 console/page errors**
