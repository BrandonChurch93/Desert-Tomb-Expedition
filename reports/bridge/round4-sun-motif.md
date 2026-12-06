# Blade Bridge R4 — Decorative Bronze Sun Motif Refinement

- **Branch:** `agent/bridge-r4` (branched from `agent/bridge-r3` `0113c5a3` + `origin/main` `a1322716`)
- **Proof branch:** `agent/bridge-r4-proof` (orphan branch holding all new R4 unmarked PNGs, `1.00×` real-time silent crossing & return MP4 passes for both `hub-only` and `hub-and-rib`, preserved weak `flat-uv-r3` contrast, metrics JSONs, and this report)
- **R3 baseline reused (no duplicate render of R3):** `angle-only` stills and `1.00×` passes live on `agent/bridge-r3-proof` (`8ee0ec4c`, folder `angle-only/`).
- **Scope:** Refine ONLY the decorative bronze sun motif UVs on the central sun boss and 13 sculpted ribs (`src/world/bridge/geometry.ts`), keeping the `bladeBronze` texture, material finish, blade thickness, chains, collision, camera, lighting, and audio 100% unchanged.

## Core Question & Verdict

**Does removing the miniature crescent in the central boss improve the S06 look while retaining the worked surface?**
- **Yes.** Remapping the central boss UVs smoothly across `bladeBronze`'s existing worked `isSunHub` half-disc (`rad ∈ [0.008, 0.224] < 0.24`, `dy >= 0`) eliminates the distracting miniature upside-down crescent-blade + pale C-ring stamped inside the sun boss on both faces (`+z` front and `-z` rear), while retaining genuine `fbmTiled` hammered-bronze grain, radial bevel darkening toward the boss rim, and roughness/bump variation (verified by code: 2D UV span `Δu > 0.15`, `Δv > 0.10`, never flat single-texel gold).
- **Recommended variant on `agent/bridge-r4`: `hub-and-rib`** (worked-surface `mapSunHubUvs` on the central boss + worked blade-space `mapSunRibUvs` on the 13 sculpted ribs). Because `mapSunHubUvs` and `mapSunRibUvs` are independent helpers, reverting to `hub-only` is a 1-line toggle.

## Like-With-Like Comparison (`angle-only` vs `hub-only` vs `hub-and-rib` vs weak `flat-uv-r3`)

| Variant | Central Sun Boss | 13 Sculpted Ribs | Same-pose diff vs `angle-only` (`mid-span-front` / `film-s06`) | Assessment vs `S06-target.png` & `kit/04-LOOK.md` |
| --- | --- | --- | --- | --- |
| **`angle-only`** *(R3 baseline, reused)* | Default cylinder UVs stamp a miniature upside-down crescent + pale cream C-ring inside the boss | Default box UVs pick up pale silver-cream `isCuttingEdge` stripes | Baseline (`0.00%`) | Correct ray direction, but miniature blade in boss is an obvious UV artifact |
| **`hub-only`** *(R4 candidate A)* | Worked 2D `mapSunHubUvs` across `isSunHub` half-disc: hammered bronze grain + radial bevel darkening, zero miniature crescent | Unchanged default box UVs (bright pale-cream tips/stripes) | `1.78%` (`mean_abs = 0.729`) / `0.81%` (`mean_abs = 0.354`) | Cleanly fixes boss and keeps strong rib contrast in both lit and unlit `entry-dark` views, but pale-cream default rib stripes look brighter/flatter than S06's forged dark-bronze ribs |
| **`hub-and-rib`** *(R4 committed)* | Identical worked 2D `mapSunHubUvs` across `isSunHub` half-disc | Worked 2D `mapSunRibUvs` projecting blade-local `(x, y)` into `bladeBronze`'s patinated-bronze & engraved-ray field (`u ∈ [0.14, 0.86]`, `v ∈ [0.26, 0.88]`) | `3.11%` (`mean_abs = 1.243`) / `2.25%` (`mean_abs = 1.065`) | **Closest to `S06-target.png`:** removes miniature boss crescent AND pale default rib stripes; rays read as forged dark-bronze relief catching warm golden firelight along their 3D bevels. **Honest tradeoff:** dark rib tips create tiny dark notches where they touch the pale cutting-edge band, and ribs read slightly quieter in unlit `entry-dark` |
| **`flat-uv-r3`** *(weak attempt preserved)* | Single-texel constant UV `(0.50, 0.92)` | Single-texel constant UV `(0.50, 0.90)` | `2.58%` / `2.18%` vs `hub-and-rib` | **Rejected / weak:** removes miniature crescent but makes warm gold uniformly flat with zero hammered grain, bevel rolloff, or roughness variation |

## Engraved/Painted Look vs 3D Sculpted Shape (Lit & Unlit, Crossing & Return)

- **Lit crossing (`player-mid-span-front`, `player-entry-lit`, `pass-crossing-1x.mp4`, `film-s06`) and lit return (`player-return-back`, `pass-return-1x.mp4`):**
  - **Engraved/painted surface (`bladeBronze`):** The radial dark-brown/ochre painted rays and hammered-bronze patina remain legible on the crescent face in all variants. In `hub-and-rib`, the sculpted ribs share the same forged bronze patina family as the blade body instead of introducing artificial pale-cream stripes.
  - **3D sculpted shape:** The central boss and 13 raised ribs read primarily through their physical 3D bevel highlights catching firelight from the near/far braziers. Separating painted/engraved patina from 3D relief makes the golden highlights on `hub-and-rib` appear strictly where light strikes the raised 3D rib flanks (matching `S06-target.png`).
- **Unlit contrary view (`player-entry-dark`, fires off):**
  - Painted/engraved texture detail disappears into the dark bronze silhouette in all variants.
  - 3D sculpted rib shape still catches faint grazing specular highlights from corridor/torch light (`hub-only` is slightly brighter on the ribs than `hub-and-rib` in the unlit view; both show a clean dark hammered-bronze boss with no miniature crescent).

## Code & Verification

- **Changed files on `agent/bridge-r4`:**
  - `src/world/bridge/geometry.ts`: Added `mapSunHubUvs` (2D worked-surface UV remap onto `isSunHub`) and `mapSunRibUvs` (2D blade-space UV projection into `bladeBronze`'s worked bronze ray field). Zero texture, material, thickness, chain, collision, camera, light, or audio changes.
  - `src/world/bridge/bridge.test.ts`: Added R4 unit test verifying by code that sun-hub UVs stay strictly inside `isSunHub` (`rad < 0.24 && dy >= 0`) with non-degenerate 2D spread (`Δu > 0.15`, `Δv > 0.10`).
- **Checks:**
  - `npm run typecheck`: **PASS** (`0` errors)
  - `npx vitest run src/world/bridge/bridge.test.ts src/scenes/blockout.test.ts --maxWorkers=1`: **15/15 PASS** (8/8 `bridge.test.ts` + 7/7 `blockout.test.ts`)
  - `npm run walk`: **PASS** (`24532` ticks, `6m 48.9s`, `0` regressions)
  - Browser captures (`hub-only`, `hub-and-rib`): **0 console/page errors**
