# Blade Bridge (Area 5) — Round 1: Real Expedition Cameras & Isolated Pendulum Blade-Finish Fix

**Branch (code + report):** `agent/bridge-r1` (branched from `origin/main` `ede719fe`)
**Evidence branch (orphan, unmarked PNGs + MP4 passes + metrics):** `agent/bridge-r1-proof`
**Unit state:** `stand-in` (unchanged; all pillar work R11/R12/R13 preserved on their own branches)
**Reference verification at arrival:**
- `S06` (`references/approved/Desert Tomb Expedition - SR3 06 Blade Bridge - 2720x1530.png`, copied to ignored `out/work/bridge-r1/S06-target.png`): `01a5a84319ea81bbf8e620e6fcf8f3f5eab170c94be68bfdd831253580c2ea44` (exact match)
- `kit/04-LOOK.md`: `5c907eba7d0c23d9d2979b288846eebf551dc34a8332a8c7661dd5395cc8c96d` (exact match)
- `kit/sheets/bridge.md`: verified present (`11,493` bytes)

---

## 1. Real Expedition Player-Eye Cameras (Separated from the `bridge.test` Film Shot)

All five player-eye views and both continuous travelling passes were captured from the live `WalkSimulation` expedition (`tools/lib/session.mjs`, zero blade timing, damage, path, puzzle, or player-camera changes). The `bridge.test` film shot (`film-s06`) was captured separately via `still('bridge.test')` and kept strictly distinct from player-eye evidence.

| Kind | View | Expedition Tick | Walker Position `[x, y, z]` | Yaw | State / Context |
| --- | --- | ---: | --- | ---: | --- |
| Player eye | `player-entry-dark` | `13629` | `[0, -3.50, -54.84]` | `0.00` | Arriving on near ledge from Area 4; fires unlit, bridge stowed |
| Player eye | `player-entry-lit` | `15060` | `[0, -3.50, -56.13]` | `0.00` | Oil lit, bridge extended level, looking straight down the full span |
| Player eye | `player-mid-span-safe` | `15245` | `[0, -3.50, -59.00]` | `0.00` | Safe 2 s mid-span pause (`t = 15185..15305`) between blades 2 and 3 |
| Player eye | `player-crossing` | `15420` | `[0, -3.50, -61.32]` | `0.00` | Actively crossing past blades 3 & 4 toward far ledge and doorway |
| Player eye | `player-return-escape` | `22240` | `[0, -3.50, -61.49]` | `-π` | Escape sprint back across collapsing span toward Area 4 |
| Film shot (separate) | `film-s06` (`bridge.test`) | — | `[0.023, -1.817, -50.4]` | — | `S06` still camera (`vfov 29.42°`), strictly separate from player eye |

Continuous real-expedition passes recorded for both `main-baseline` and `blade-fix`:
- `pass-crossing`: 16 frames (`t = 15060..15480`, `z = -56.13 -> -62.62`)
- `pass-return`: 12 frames (`t = 22240..22317`, `z = -61.49 -> -58.16`)

---

## 2. Biggest Visible Mismatch vs `S06` (Blade Finish vs Stone Deck & Surrounding Light)

Comparing all five `main-baseline` player-eye views and `film-s06` unmarked side-by-side against `S06`:
- **Stone deck & surrounding light**: Both already read cleanly in `main-baseline` (pale worn sandstone slabs with diagonal blade gouges over a black chasm; warm firelight from the two far-ledge fire bowls reflecting off the gilded doorway surround, rayed sun disc, painted gilded pillars, and ashlar chasm walls).
- **Pendulum blade finish (biggest mismatch by far)**: The four swinging blades occupy 11–34% of the frame across `player-entry-lit`, `player-mid-span-safe`, `player-return-escape`, and `film-s06`, and suffered from three compounding visual defects in `main-baseline`:
  1. **Inverted 3D sunburst rib rotation (`src/world/bridge/geometry.ts:333`)**: The 13 sculpted relief ribs used `rotZ = a - Math.PI * 0.5` instead of `Math.PI * 0.5 - a`, pointing all 13 ribs backwards so they converged in a tangled X-cluster at the bottom edge instead of radiating from the top central sun hub.
  2. **Pale cream-beige cartoon rim & spine bar**: `BoxGeometry`/`CylinderGeometry`/`TorusGeometry` sub-parts used default `[0..1]` UVs that sampled `isCuttingEdge` (`rad > 0.80`, bright cream `[178, 170, 154]`), painting the entire top spine bar, shackle rings, hub rim, and 20% of the curved blade face in pale cream-tan instead of dark forged aged bronze.
  3. **Washed-out bronze body**: `bladeBronze` (`color 0xc4b8a4`, `envMapIntensity 2.25 * f`) washed the blade body out relative to `S06`'s deep dark forged bronze (`#3D2D1B`–`#5A4226`), gleaming burnished gold-bronze sunburst inlay, and crisp narrow honed steel-bronze cutting bevel.

---

## 3. Single Local Correction (`blade-fix`) & Unsuccessful Control (`blade-reject`)

### Local Correction (`blade-fix`, carried through the walk)
Strictly local to pendulum blade surface/finish in `src/world/bridge/geometry.ts`, `textures.ts`, and `materials.ts` (zero change to blade width/depth/thickness, ceiling pivots, chain length, swing phase/amplitude/timing, damage, collisions, deck, or surrounding lights):
- **`src/world/bridge/geometry.ts` (`buildSingleBladeGeometry`)**:
  - Corrected the 13 sculpted relief rib angles from `a - Math.PI * 0.5` to `Math.PI * 0.5 - a` so every ray radiates cleanly from the top half-disc hub outward toward the curved crescent edge, and refined rib thickness (`0.020 × ribLen × 0.018`).
  - Assigned explicit constant UVs (`setConstUv`) to blade sub-parts: top spine bar and shackle bosses/rings -> `(0.08, 0.96)` (dark forged aged bronze); central half-disc hub and 13 radial ribs -> `(0.50, 0.88)` / `(0.50, 0.86)` (warm burnished hammered gold-bronze).
- **`src/world/bridge/textures.ts` (`bladeBronze`)**:
  - Deepened the aged bronze body (`[54, 42, 28]` base, `roughness 0.46`) with crisp engraved gold-bronze rays, warmed the burnished gold-bronze sun hub (`[204, 152, 56]`, `roughness 0.23`), and tightened `isCuttingEdge` from `rad > 0.80` to `rad > 0.91 && dy > 0.16` in honed dark steel-bronze (`[118, 108, 94]`, `roughness 0.21`).
- **`src/world/bridge/materials.ts` (`bladeBronze`)**:
  - Tuned to `color: 0xb8a68c`, `roughness: 0.34`, `metalness: 0.88`, `bumpScale: 0.052`, `envMapIntensity: 1.65 * f`.

### Unsuccessful Control (`blade-reject`)
Over-bright mirror-yellow brass finish (`color: 0xffe27a`, `roughness: 0.14`, `metalness: 0.98`, `envMapIntensity: 2.85 * f`). In `player-entry-lit`, `player-mid-span-safe`, and `film-s06`, `blade-reject` turns the sun hub and rays into flat neon-yellow cartoon stickers and blows out the dark forged spine bar into shiny toy brass, failing `kit/04-LOOK.md` and `S06`.

---

## 4. Comparison & Verification

- **Visual result**: Across `player-entry-lit`, `player-mid-span-safe`, `player-return-escape`, `pass-crossing`, `pass-return`, and the separate `film-s06` shot, `blade-fix` eliminates the upside-down ray tangle and pale cream border, delivering heavy dark forged bronze blades with gleaming gold-bronze sunburst rays and a crisp honed steel-bronze cutting edge closely matching `S06`.
- **`film-s06` isolated pixel delta (`blade-fix` vs `main-baseline`)**: `11.11%` of pixels changed (`mean = 6.99`), strictly on the four pendulum blades; identical draw calls (`207`).
- **Verification (including gate, pillar, bridge, and escape controls)**:
  - `npm run typecheck`: PASS (`0` errors)
  - `npx vitest run src/world/bridge/bridge.test.ts src/scenes/blockout.test.ts --maxWorkers=1`: PASS (`13/13` tests — deterministic build, budgets, layout bounds, R29 portable deck, pendulum swing/drop, pillar door crossing, and door-seal tomb gate)
  - `npm run walk`: PASS (`24532` ticks, `408.87 s`, all 12 set-backs including `sb_bridge_blade`, `sb_bridge_fall`, `sb_escape_bridge_sand`, `sb_escape_bridge_fall`, door-seal gate, pillar door, and every escape control green)
  - Browser console/page errors across all 3 capture runs: `0`
