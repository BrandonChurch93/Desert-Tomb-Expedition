# Blade Bridge R6 — Bridge Deck & Abutment Depth Separation

- **Work branch**: `agent/bridge-r6` (branched from `origin/main` `f83ab78e88798d1fe2c2da91823df4094b1f1d82`)
- **Proof branch**: `agent/bridge-r6-proof` (orphan)
- **Fitted S06 control**: reused verified ignored R5 copies (`out/work/bridge-r5/S06.png` `01a5a843…44`, `out/work/bridge-r5/04-LOOK.md` `5c907eba…6d`; no new transfer)
- **Renders used**: 2 of 2 maximum on this machine (`r6-failed-no-fade`, `r6-abutment-masonry --passes`); baseline reused R3 `angle-only` (`0113c5a3` matches `origin/main` `f83ab78e` on all bridge runtime code, differing only by 1 comment line in `src/world/bridge/bridge.test.ts`).

## Single Largest Environmental Mismatch (By Eye and By Code)

Comparing the real approach (`player-entry-lit`, `player-entry-dark`), return (`player-return-back`), and `film-s06` against approved `S06.png` away from the decorative hub:

1. **By eye**: In `S06.png`, on both sides of the stone bridge deck, 3–4 carved ashlar stone courses descend down the far stone abutment wall and side chasm walls before fading smoothly into the dark chasm shadow. In `origin/main` (`angle-only`), two flat pitch-black rectangular voids with a razor-sharp horizontal cutoff appear just `0.65 m` below floor level (`y = -4.15 m`), cutting off both the far stone abutment and the lower side chasm walls and breaking the spatial separation between the deck, abutment, and chasm depth.
2. **By code**:
   - `src/world/bridge/geometry.ts:485–488` placed four `#040404` `bridge_shaft_void` vertical liners (`centerY = -9.825`, `height = 11.35`, so `y_top = -4.15 m`) directly inside the chasm walls (`z = -63.48`, `z = -56.02`, `x = ±2.73`), masking everything below `-4.15 m` into a flat black rectangle.
   - `farLedge` (`z = -63.50`, normal `+Z`) faces away from the two far fire bowls (`z = -63.95`, `dot(N, L) <= 0`) and uses `materials.ledgeStone` (`atlas.bridgeDeck` stretched `1×1`, `envMapIntensity = 0.08 * f`), so even if the black liner is removed, the far abutment wall below the ledge lip remains unlit and flat.

## Bounded Local Artwork Correction (`r6-abutment-masonry`)

Holding all gameplay geometry, collision, deck bounds, bronze blades, chains, lighting, and timing fixed:

- **`src/world/bridge/materials.ts`**: Added `abutmentMasonry` (`MeshStandardMaterial`, `map/bumpMap/roughnessMap` reusing existing `atlas.chasmWall`, `vertexColors: true`, `roughness: 0.90`, `metalness: 0.04`). Wired into `setFireEnvScale(f)` at `0.36 * f` so it stays `0` when the chamber is unlit.
- **`src/world/bridge/geometry.ts`**:
  - Lowered the four `bridge_shaft_void` vertical liners from `y_top = -4.15 m` to `y_top = -6.50 m` (`centerY = -11.0`, `height = 9.0`).
  - Added `bridge_abutment_masonry` (`+1` draw call, merged 4 thin vertical ashlar panels spanning `y ∈ [-6.50, -3.56]` at `z = -63.48`, `z = -56.02`, `x = ±2.735`), UV-scaled to match the upper `chasmWall` stone block size (`0.917 m × 0.50 m`), with 6 vertical subdivisions and monotonic vertex-color depth darkening (`shade = Math.pow(1 - t, 2.15) * 0.96 + 0.02`, fading smoothly from `0.98` at `-3.56 m` to `0.02` at `-6.50 m`).

## Comparison Results (Unmarked Side-by-Side + Pixel Metrics)

| View | `cand` vs `base` (mean / % > 5) | `fail` vs `base` (mean / % > 5) | `cand` vs `fail` (mean / % > 5) | Visual Read |
|---|---:|---:|---:|---|
| `film-s06` (exact camera) | `2.37 / 11.00%` | `0.29 / 2.06%` | `2.16 / 10.90%` | Candidate restores 3–4 visible depth-faded ashlar courses on the far abutment and smooth chasm-wall darkening; failed run leaves far abutment pitch black and removes side-wall chasm darkening. |
| `player-entry-lit` | `12.34 / 36.43%`* | `10.05 / 29.07%`* | `2.52 / 10.92%` | Candidate eliminates the harsh `-4.15 m` black rectangle cutoff on approach and grades masonry smoothly into the chasm; failed run shows a harsh brightness drop under the ledge lip and un-faded lower side walls. |
| `player-entry-dark` | `4.18 / 27.78%`* | `3.17 / 17.90%`* | `1.13 / 12.04%` | Candidate removes the broken-looking black cutoff in unlit approach while staying dark (`envMapIntensity = 0` when unlit) and fading cleanly to black below. |
| `player-mid-span-front` (exact `z = -59.0`) | `0.33 / 1.81%` | `0.01 / 0.06%` | `0.33 / 1.81%` | Subtle lower-left abutment continuity; deck, blades, chains, and columns untouched. |
| `player-crossing` | `19.13 / 44.82%`* | `19.13 / 44.82%`* | `0.00 / 0.00%` | Bit-for-bit identical between `cand` and `fail` (`0.00%`); zero unintended side effects. |
| `player-return-back` | `10.84 / 36.34%`* | `10.84 / 36.34%`* | `0.00 / 0.00%` | Bit-for-bit identical between `cand` and `fail` (`0.00%`); return view and escape deck untouched. |

*\*Note on R3 baseline vs `origin/main` walker offset*: R3 `angle-only` and R6 (`r6-failed-no-fade`, `r6-abutment-masonry`) share exact cameras on `film-s06` and `player-mid-span-front` (`z = -59.0`), while the other four player-eye views have a `0.0433 m` (`1` frame at `2.6 m/s`) walker Z offset between R3 (`0113c5a3`) and `origin/main` (`f83ab78e`), accounting for the `base` pixel delta on `player-crossing` and `player-return-back` where `cand` vs `fail` (both on `f83ab78e`) is `0.00 / 0.00%`.

## Gates & Budgets

- **Draw calls**: `+1` (`film-s06`: `207 → 208`; `player-entry-lit`: `190 → 190` in-frustum; `player-crossing`: `179 → 180`), `0` console/page errors.
- **`npm run typecheck`**: PASS (`0` errors).
- **Unit tests** (`npx vitest run src/world/bridge/bridge.test.ts src/scenes/blockout.test.ts --maxWorkers=1`): `2 passed (2)`, `15 passed (15)` — includes new private local test `R6 abutment masonry: sits below floor level with vertical depth fade, lowered void liner, and unlit env=0`.
- **Headless walk** (`npm run walk`): PASS (`24532` ticks, `408.87 s`, all 10 areas, all set-backs and escape checks green).

## Verdict

**Material visual gain confirmed** on the bridge abutment and chasm depth separation in both `film-s06` and lit/dark player approach, at `+1` draw call and zero gameplay, collision, bronze, chain, lighting, or timing changes. Ready for Brandon's visual review on `agent/bridge-r6` / `agent/bridge-r6-proof`.
