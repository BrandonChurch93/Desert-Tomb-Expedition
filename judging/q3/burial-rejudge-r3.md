# Re-Judge 71 — Burial Chamber (`quality3/burial` @ `08ca05a4`)

- **Date/Time:** 2026-12-11 09:29 AM MST (MEASURED via `TZ=America/Boise date`)
- **Branch / Commit:** `quality3/burial` @ `08ca05a4c74015c47ea5f64d8c249fbe45bc48b8`
- **Previous Score:** `8.6 / 10` (`b38d05cd`)
- **New Score:** **`9.1 / 10`** (`+0.5` — **FIFTH `9.0+` UNIT ON THE SCOREBOARD!**)
- **Frame-Time Gate (`burial.test`, 30-draw A/B/A vs baseline `242c116b`):** **PASS (`-39.56%`, massive speedup!)**
  - Baseline `242c116b` A1: `1300.4 ms` | A2: `1245.7 ms` -> **mean `1273.05 ms`**, spread `4.30%` (58 drawCalls, 204,656 tris) (MEASURED)
  - Trial `08ca05a4` B: `769.4 ms` (58 drawCalls, 168,788 tris) (MEASURED)
  - Delta vs baseline mean: **`-39.56%` PASS** (`-38.24%` even vs faster baseline leg `A2`)
- **Sheet:** `judging/q3/sheets/burial-08ca05a4-sheet.jpg` (148 KB, unmarked 2x2: `burial.test` rough, `burial-vault-up` rough, `burial.mask.close` film, `burial.test` film)

## What Improved (T19–T22)
- **45-degree diagonal ceiling glow seam 100% eliminated (`e5ee68ec`, `08ca05a4`):** The diagonal triangle cutoff and bumpy localized grey smoke clouds are completely gone, replaced by a soft arched twilight mist veil rising seamlessly into the starry barrel vault.
- **Hammered antique burnished bronze braziers (`7fb5b1d1`):** Both flanking standing braziers now gleam with rich hammered antique bronze catching warm firelight instead of flat black silhouettes.
- **S11 Mummy & Pillow Linen (`b5fca3d5`):** Zero moire on `burial.mask.close` — organic woven linen pillow and shrouds frame the hammered gold death mask, lapis/carnelian collar, dried garlands, and lapis bead strands cleanly.

## Top Three Remaining Gaps (for 9.3+)
1. **Vault ceiling twilight mist centering (`02-burial-vault-up-rough`):** Looking straight up, the arched twilight glow at the vault crown still reads slightly bright oval-blue at dead center; softening its peak opacity by ~20% would make the night-sky dome blend even more naturally into the golden starfield.
2. **Sarcophagus front & lid specular patina (`01-burial-ref-rough`, `04-burial-ref-film`):** Subtle warm firelight graze along the dark obsidian/basalt front panels and beveled lid edges would give the central sarcophagus slightly more sculptural separation against the bright rear fire troughs.
3. **Floor flagstone dust & vessel grounding:** Faint ambient-occlusion darkening around the bases of the pale alabaster and dark amphora jars flanking the dais would anchor them even more firmly onto the stone floor.
