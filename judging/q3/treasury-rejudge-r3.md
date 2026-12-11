# Re-Judge 58 — Treasury (`quality3/treasury` @ `e98915f4`)

- **Date/Time:** 2026-12-11 07:21 AM MST (MEASURED via `TZ=America/Boise date`)
- **Branch / Commit:** `quality3/treasury` @ `e98915f4b43272c985e08cb7f89491b53c91ad08`
- **Previous Score:** `7.5 / 10` (`c7304bbe`)
- **New Score:** **`8.3 / 10`** (`+0.8`)
- **Frame-Time Gate (`treasury.s05`, 15-draw A/B/A vs baseline `242c116b`):** **PASS (`-13.46%`, far faster than baseline)**
  - Baseline `242c116b` A1: `1120.9 ms` (50 drawCalls, 80,850 tris) (MEASURED)
  - Trial `e98915f4` B: `954.0 ms` (49 drawCalls, 79,067 tris) (MEASURED)
  - Baseline `242c116b` A2: `1083.8 ms` (50 drawCalls, 80,850 tris) (MEASURED)
  - Baseline mean: `1102.35 ms` | Baseline spread: `3.37%` (even against the lower baseline leg `1083.8 ms`, trial is `-11.98%` faster) | Delta: **`-13.46%` PASS**
- **Sheet:** `judging/q3/sheets/treasury-e98915f4-sheet.jpg` (111 KB, unmarked 2x2: `treasury.s05` film, `02-player-in-film`, `03-player-statue-film`, `04-player-back-rough`)

## What Improved
- Unified weathered cedar chest stack & hero chest wood/bronze straps (`01`, `02`, `03`), chalky dusty desert-ochre amphorae with tied flax-taupe linen wraps (`01`, `02`), dusty antique bronze spoked chariot wheel patina (`01`–`03`), leaning sun-king statue, and warm brass vessel pile on the left sand mound — all while slashing frame time `-13.46%` (`49` vs `50` drawCalls, `79,067` vs `80,850` tris).

## Top Three Remaining Gaps
1. **Wall carving relief & faded lapis-blue scorpion accent (`01`–`04`):** The wall scorpion/star/sun-disc panels still read somewhat flat/stenciled compared to `SR2 05`'s deeply chiseled relief limestone and the distinctive faded lapis-blue pigment wash on one left-wall scorpion carving.
2. **Hero chest focal lighting, cloth cushion & splintered front plank (`01`–`03`):** In `01-treasury-s05-film`, the hero chest sits slightly dim/recessed and the golden scorpion rests on bare wood; adding `SR2 05`'s draped cloth bed under the scorpion, subtle lapis/obsidian jewel accents on the scorpion, a splintered/rotted front plank notch, and a slightly warmer focal pool on the open chest would elevate the centerpiece.
3. **Cobweb drapery & corner light falloff (`01`, `02`):** Add subtle translucent cobweb veils across upper wall corners, amphorae, and the chariot wheel, and tighten light falloff into the back-right corner to match `SR2 05`'s dramatic chiaroscuro.
