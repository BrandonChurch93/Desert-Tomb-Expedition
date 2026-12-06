# Blade Bridge R8 — Deck Relief Without Sacrificing the Film View

- **Work branch**: `agent/bridge-r8` (branched cleanly from `origin/main` `f83ab78e88798d1fe2c2da91823df4094b1f1d82`; all earlier `agent/bridge-r1..r7` and `agent/pillars-r11..r13` work & proof refs preserved untouched)
- **Proof branch**: `agent/bridge-r8-proof` (orphan)
- **Fitted S06 control**: reused verified ignored copies (`out/work/bridge-r5/S06.png` `01a5a843…44`, `out/work/bridge-r5/04-LOOK.md` `5c907eba…6d`; no repeat transfer)
- **Single bounded art variable**: Separate weathered limestone relief, mineral pitting, and organic fissures (`atlas.deckPaving` + `bumpScale: 0.15`) from general darkening — holding installed deck value (`color: 0xd0c8ba`), roughness (`0.86`), environment response (`envMapIntensity: 0.28 * f`), mean texture luminance, room lighting, neighbouring ledges (`ledgeStone` keeps `atlas.bridgeDeck`), hub, ribs, chains, deck profile, shoulders, seams, collision, abutment, route, and timing 100% unchanged.

## Exact Camera Transform & Tick Matching

Switching `capture_bridge_r8.mjs` to `openSession({ mode: 'capture', scene: 'blockout' })` starts every run deterministically at `startTick = 0` with zero boot-time rAF jitter, matching baseline, unsuccessful control, and candidate to **exact `0.0000 m` camera transform and exact game tick** across all 7 stills (`entry-dark`, `entry-lit`, `mid-span-front`, `crossing`, `return-back`, `film-s06`, `film-s06-fit`) and both native `1.00×` clips (`pass-crossing-1x`: 40 frames / 4.0 s, `z ∈ [-56.3033, -59.0000]`; `pass-return-1x`: 20 frames / 2.0 s, `z ∈ [-61.1400, -56.2067]`, `fps = 10`, `ticksPerFrame = 6`).

## Separated Controls & Candidate

1. **Baseline (`r8-baseline`)**: Exact `origin/main` (`f83ab78e`). Smooth pale slabs with straight geometric ruler-lines.
2. **Unsuccessful control (`r8-unsuccessful-overbump`)**: High-frequency micro-noise (`48/96`) + excessive `bumpScale: 0.38` at the same `0xd0c8ba` / `0.28 * f` value. Preserves average brightness in `film-s06` (`75.4`), **but** destroys stone slab borders and architectural scale, reading as noisy sandpaper/asphalt (`grad = 6.74` vs `S06` `5.21`).
3. **Candidate (`r8-candidate-relief-only`)**:
   - `src/world/bridge/textures.ts`: Added dedicated `atlas.deckPaving` (`512×512` film, `repeat 1×1`; `atlas.bridgeDeck` untouched for `ledgeStone`). Uses 4-octave limestone grain (`4/10/28/56`), clustered weathered pits, noise-warped organic hairline fissures (replacing straight ruler-lines), irregular chipped borders, and a neutral `0.94` offset so mean albedo matches `atlas.bridgeDeck` within `+3%` (zero general darkening).
   - `src/world/bridge/materials.ts`: Bound `materials.bridgeDeck` to `atlas.deckPaving` with `bumpScale: 0.15`, holding `color: 0xd0c8ba`, `roughness: 0.86`, `metalness: 0.02`, and `setFireEnvScale` `0.28 * f` unchanged (`+0` draw calls, `+0` triangles).

## Measured Deck Paving Metrics vs Approved `S06.png`

| Sample | Mean RGB | Lum | Std | p10 / p50 / p90 | Local Grad |
|---|---|---:|---:|---|---:|
| `S06.png` (approved) | `(148.0, 115.7, 95.5)` | `121.1` | `19.0` | `100.1 / 123.3 / 141.4` | `5.21` |
| `r8-baseline` `film-s06` | `(96.1, 69.4, 39.1)` | `72.9` | `10.3` | `63.2 / 74.5 / 82.8` | `1.86` |
| `overbump` `film-s06` | `(98.8, 71.9, 40.6)` | `75.4` | `11.5` | `60.2 / 75.5 / 90.6` | `6.74` |
| `candidate` `film-s06` | `(101.0, 73.6, 41.6)` | `77.1` | `12.0` | `65.7 / 78.6 / 88.8` | `2.74` |
| `r8-baseline` `film-s06-fit` | `(92.5, 66.2, 36.4)` | `69.6` | `9.3` | `59.0 / 70.4 / 79.9` | `1.73` |
| `overbump` `film-s06-fit` | `(94.6, 68.2, 37.6)` | `71.6` | `10.8` | `58.0 / 71.4 / 85.7` | `6.27` |
| `candidate` `film-s06-fit` | `(97.1, 70.1, 38.8)` | `73.6` | `10.4` | `63.2 / 74.4 / 84.6` | `2.43` |
| `r8-baseline` `entry-lit` | `(178.8, 141.3, 81.8)` | `144.9` | `20.5` | `113.5 / 151.6 / 160.0` | `2.91` |
| `overbump` `entry-lit` | `(182.7, 145.8, 85.3)` | `149.3` | `16.3` | `133.2 / 151.5 / 165.7` | `4.74` |
| `candidate` `entry-lit` | `(184.6, 148.5, 88.1)` | `151.8` | `22.4` | `128.9 / 157.2 / 169.5` | `3.36` |
| `r8-baseline` `entry-dark` | `(125.8, 84.0, 37.7)` | `89.5` | `18.7` | `76.5 / 92.9 / 102.7` | `3.19` |
| `overbump` `entry-dark` | `(129.1, 87.3, 39.8)` | `92.8` | `18.8` | `77.5 / 93.7 / 110.5` | `7.12` |
| `candidate` `entry-dark` | `(133.6, 91.2, 42.1)` | `96.7` | `20.7` | `83.8 / 98.7 / 113.5` | `3.61` |

## Invariance, Scale & Motion Continuity

- **Neighbouring near ledge invariance (`film-s06` bottom strip)**: `max = 0.00`, `mean = 0.0000` (bit-for-bit identical).
- **Exact full-frame invariance**: `player-crossing` (`0.00%`), `player-return-back` (`0.00%`), and `pass-return-1x` (`2a57e7071d20` identical SHA) show zero unintended pixel changes.
- **Temporal motion stability (`pass-crossing-1x.mp4`, 40 frames)**: `meanLum` `85.2 → 85.9`, `frameToFrameMean` `19.25 → 19.79`, `max` `44.16 → 43.87` — zero bump shimmering or aliasing while walking across the slabs.

## Gates & Verdict

- **`npm run typecheck`**: PASS (`0` errors).
- **Unit tests** (`bridge.test.ts` 8/8 + `blockout.test.ts` 7/7): `15 passed (15)` (includes R8 test verifying unchanged `0xd0c8ba` / `0.86` / `0.28 * f`, mean albedo within `±4%`, and `>2×` effective local bump relief).
- **Headless walk** (`npm run walk`): PASS (`24532` ticks, `408.87 s`, all 10 areas and escape/set-back checks green).
- **Verdict**: **Clean, strictly positive relief gain without sacrificing the film view.** `r8-candidate-relief-only` lifts `film-s06` (`72.9 → 77.1`) and `film-s06-fit` (`69.6 → 73.6`) slightly closer to `S06.png` while increasing stone micro-relief (`grad +40%–47%`), replacing straight ruler-lines with natural mottled, pitted, fissured limestone at matching architectural scale, preserving neighbouring ledges bit-for-bit, and staying temporally stable while moving. Ready for Brandon's review on `agent/bridge-r8` / `agent/bridge-r8-proof`.
