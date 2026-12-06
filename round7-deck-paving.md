# Blade Bridge R7 — Deck Paving Flatness & Value Study

- **Work branch**: `agent/bridge-r7` (branched cleanly from `origin/main` `f83ab78e88798d1fe2c2da91823df4094b1f1d82`; R6 `agent/bridge-r6` `78530af3` and `agent/bridge-r6-proof` `bbc0e956` preserved untouched)
- **Proof branch**: `agent/bridge-r7-proof` (orphan)
- **Fitted S06 control**: reused verified ignored copies (`out/work/bridge-r5/S06.png` `01a5a843…44`, `out/work/bridge-r5/04-LOOK.md` `5c907eba…6d`; no new transfer)
- **Scope**: At most one bounded local artwork change on deck paving only; profile, `0.24 m` shoulders, `0.08 m` seams, collision, abutment ledges (`ledgeStone`), hub, edge, chains, lighting, timing, and gameplay held fixed.

## Diagnosis (By Eye and By Code)

Comparing `r7-baseline` (`origin/main`) against approved `S06.png`:

1. **Under the walker (`player-entry-lit`)**: Deck paving measures `lum = 146.2` (`p50 = 151.5`, `p90 = 160.1`, `grad = 2.70`) vs `S06.png` `lum = 121.1` (`p50 = 123.3`, `p90 = 141.4`, `grad = 5.21`). The bright `materials.bridgeDeck` tint (`color: 0xd0c8ba`), smooth low-contrast `atlas.bridgeDeck` (`fbmTiled` modulation `±0.12`, `bumpScale: 0.056`, `roughness: 0.86`), and high `envMapIntensity = 0.28 * f` blow out under the walker's held torch and read as pale, smooth slabs with straight ruler-like diagonal hatch lines.
2. **In `film-s06` (no player torch)**: The same baseline paving measures `lum = 72.9`, `std = 10.3`, `grad = 1.86` — dimmer than `S06.png` (`121.1`) and much flatter (`grad 1.86` vs `5.21`).

## Separated Controls & Bounded Change

1. **Baseline (`r7-baseline`)**: Exact `origin/main` (`f83ab78e`).
2. **Unsuccessful control (`r7-unsuccessful-darken-only`)**: Value + roughness only (`color: 0xd0c8ba → 0x8e867a`, `roughness: 0.86 → 0.96`), leaving `atlas.bridgeDeck` unchanged.
   - Result: Lowers `entry-lit` brightness (`146.2 → 96.2`), **but** drops texture contrast further (`grad 2.70 → 1.90`, `std 18.1 → 13.7`), leaves the straight geometric scratch lines on a flat sheet, and makes `film-s06` muddy (`lum 72.9 → 47.5`, `grad 1.86 → 1.26`).
3. **Bounded candidate (`r7-candidate-deck-paving`)**:
   - `src/world/bridge/textures.ts`: Added dedicated `atlas.deckPaving` (`512×512` film, `repeat 1×1`, leaving `atlas.bridgeDeck` untouched for `ledgeStone`). Uses 4-octave weathered limestone grain (`4/10/28/56`), clustered dark mineral pitting, noise-warped organic hairline fissures (replacing straight lines), stronger value mottling, and deeper height relief (`0.05..0.98`).
   - `src/world/bridge/materials.ts`: Bound `materials.bridgeDeck` to `atlas.deckPaving` with `bumpScale: 0.14`, `roughness: 0.94`, `color: 0xb6aea2`, and `setFireEnvScale` `0.16 * f` (unlit `0`). Zero geometry, draw-call (`207` unchanged), or triangle changes.

## Camera Positions, Actual Offsets & Native Speed

All player-eye stills use `eyeY = -1.85 m` (`+1.65 m` above `-3.50 m` floor, `x = 0`, `yaw = 0` outward / `-π` return). Both passes run at **native `1.00×` speed** (`fps = 10`, `ticksPerFrame = 6`, `60 ticks/s`; crossing `4.0 s` / 40 frames, return `2.0 s` / 20 frames).

| View / Pass | `r7-baseline` pos / zRange | `darken-only` pos | `candidate` pos / zRange | Actual Offset (`cand` vs `base` / `cand` vs `fail`) |
|---|---|---|---|---|
| `film-s06` | fixed film camera | fixed film camera | fixed film camera | `0.0000 m` / `0.0000 m` |
| `player-entry-dark` (`t=13629`) | `[0, -3.5, -54.8417]` | `[0, -3.5, -54.9283]` | `[0, -3.5, -54.9283]` | `-0.0866 m` / `0.0000 m` |
| `player-entry-lit` (`t=15060`) | `[0, -3.5, -56.1300]` | `[0, -3.5, -56.2167]` | `[0, -3.5, -56.2167]` | `-0.0867 m` / `0.0000 m` |
| `player-mid-span-front` (`t=15245`) | `[0, -3.5, -59.0000]` | `[0, -3.5, -59.0000]` | `[0, -3.5, -59.0000]` | `0.0000 m` / `0.0000 m` |
| `player-crossing` (`t=15420`) | `[0, -3.5, -61.3183]` | `[0, -3.5, -61.4050]` | `[0, -3.5, -61.4050]` | `-0.0867 m` / `0.0000 m` |
| `player-return-back` (`t=22240`) | `[0, -3.5, -61.4867]` | `[0, -3.5, -61.3133]` | `[0, -3.5, -61.3133]` | `+0.1734 m` / `0.0000 m` |
| `pass-crossing-1x` (`1.00×`, 4.0 s) | `z ∈ [-56.043, -59.000]` | — | `z ∈ [-56.043, -59.000]` | `0.000 m` |
| `pass-return-1x` (`1.00×`, 2.0 s) | `z ∈ [-61.487, -56.553]` | — | `z ∈ [-61.313, -56.380]` | `+0.174 m` |

*(The `0.0867 m` / `0.1734 m` walker Z offset between `r7-baseline` and the two subsequent captures is 2–4 ticks of boot-time animation framing in `session.mjs`; `darken-only` and `candidate` match to `0.0000 m` on every still, with `0.00%` pixel diff on `player-crossing` and `player-return-back`.)*

## Measured Deck Paving Metrics vs Approved `S06.png`

| Sample | Mean RGB | Lum | Std | p10 / p50 / p90 | Local Grad |
|---|---|---:|---:|---|---:|
| `S06.png` (approved) | `(148.0, 115.7, 95.5)` | `121.1` | `19.0` | `100.1 / 123.3 / 141.4` | `5.21` |
| `r7-baseline` `entry-lit` | `(180.0, 142.5, 82.7)` | `146.2` | `18.1` | `118.5 / 151.5 / 160.1` | `2.70` |
| `darken-only` `entry-lit` | `(129.9, 91.2, 46.5)` | `96.2` | `13.7` | `72.6 / 100.2 / 107.1` | `1.90` |
| `candidate` `entry-lit` | `(139.7, 99.1, 51.3)` | `104.3` | `16.9` | `81.2 / 107.3 / 121.2` | `2.67` |
| `r7-baseline` `entry-dark` | `(127.0, 84.8, 38.1)` | `90.4` | `16.6` | `78.5 / 92.9 / 102.7` | `3.09` |
| `darken-only` `entry-dark` | `(74.7, 43.9, 16.4)` | `48.4` | `10.3` | `41.0 / 49.8 / 56.1` | `1.85` |
| `candidate` `entry-dark` | `(87.7, 52.9, 21.2)` | `58.0` | `13.5` | `46.5 / 58.3 / 71.7` | `2.62` |
| `r7-baseline` `film-s06` | `(96.1, 69.4, 39.1)` | `72.9` | `10.3` | `63.2 / 74.5 / 82.8` | `1.86` |
| `darken-only` `film-s06` | `(64.6, 44.8, 24.6)` | `47.5` | `8.4` | `40.3 / 48.0 / 57.0` | `1.26` |
| `candidate` `film-s06` | `(60.7, 41.0, 22.0)` | `43.8` | `9.3` | `34.5 / 44.5 / 54.2` | `1.79` |

## Gates & Budgets

- **Draw calls**: `+0` (`207` `film-s06`, `190` `entry-lit`, `185` `mid-span-front`, `0` errors).
- **`npm run typecheck`**: PASS (`0` errors).
- **Unit tests** (`npx vitest run src/world/bridge/bridge.test.ts src/scenes/blockout.test.ts --maxWorkers=1`): `2 passed (2)`, `15 passed (15)` (includes new R7 deck paving test).
- **Headless walk** (`npm run walk`): PASS (`24532` ticks, `408.87 s`, all 10 areas and escape/set-back checks green).

## Honest Verdict

**Mixed result — do not auto-install as a blanket win without Brandon's visual call.**

1. **Where the candidate helps**: In player approach (`entry-lit`, `entry-dark`), the dedicated `deckPaving` texture + stronger bump relief (`0.14`) + matte roughness (`0.94`) replaces the bright pale blowout (`lum 146.2 → 104.3`, `p90 160.1 → 121.2`) and artificial straight ruler-lines with natural mottled, pitted, fissured limestone (`std 16.9`, `grad 2.67` vs `darken-only`'s flat `std 13.7`, `grad 1.90`), with zero regressions on abutment ledges, blades, chains, crossing, or return.
2. **Where holding lighting fixed hits a hard ceiling**: Because `entry-lit` is lit by the walker's close-range held torch (`lum 146.2` baseline) while `film-s06` has no player torch (`lum 72.9` baseline vs `S06.png` `121.1`), lowering deck albedo/envMap to tame `entry-lit` simultaneously darkens `film-s06` further away from `S06.png` (`72.9 → 43.8`). Achieving S06's brighter `film-s06` stone value without blowing out `entry-lit` cannot be solved by darkening deck value alone under fixed lighting; either keep the new `deckPaving` texture/relief at baseline brightness (`color ~0xd0c8ba`, `envMapIntensity ~0.28 * f`) or rebalance the torch-to-chamber lighting ratio in a lighting-permitted pass.
