# Re-Judge 47 — Dig Camp (`camp`)

- **Timestamp:** Dec 11, 2026, 5:35 AM MT
- **Branch / Commit:** `quality3/camp` @ `b504eea799599fd1654a01aec190b3dd0c717a66` (newest head when unit was reached; includes Trials 12–21)
- **Score:** **8.4 / 10** (+0.6 vs `30cedf6c` at 7.8 / 10 — ties for #2 overall)
- **Frame-time gate (15-draw A/B/A vs branch point `242c116b`, `camp.test`, 1280x720 rough, MEASURED):**
  - `A1` 654.7 ms / `b504eea7` 591.1 ms / `A2` 640.7 ms (73 draw calls, 94,376 tris vs 76 / 109,299).
  - Cumulative delta vs baseline mean (647.7 ms): **-8.74%** (faster than both baseline legs) -> **PASS**.
- **Sheet:** `judging/q3/sheets/camp-b504eea7-sheet.jpg`

## What improved
- Seamless anisotropic sandstone cliffs (`T15`) completely remove the horizontal tiling seams and wood-grain artifacts; Trial 20 also adds crisp warm-brown stratified sandstone bedding to the rear canyon exit cliff seen in `front-back-rough`.
- Sun-bleached neutral-oatmeal tent duck linen (`T13`/`T21`), wind-buried sandstone chips (`T14`), sun-bleached expedition crates (`T17`), clear amber oil lamp chimney with visible flame (`T19`), and soft sunset haze glow (`T16`/`T18`) all elevate the scene while staying -8.74% faster than branch point.

## Top three gaps (polish toward 9.0)
1. **Foreground open gear crate weathered planks & hero prop punch (`01-camp-ref-film`):** The open crate still reads as smooth pale-tan wood with small/subdued tools inside compared to `SR1 01`'s rough plank-slatted weathered crate brimming with straw, crowbar, torch, and prominent bronze mirror shield.
2. **Upper-right sunset bloom & diagonal golden-hour shafts (`01-camp-ref-film`):** The sky notch above the right cliff lacks `SR1 01`'s radiant low sun flare and sweeping diagonal golden rays across the camp table and blowing surface sand.
3. **Geometric tent prism silhouette (`01-camp-ref-film`):** While the canvas color and weave look great, the tent still forms a crisp straight-edged triangular prism without `SR1 01`'s draped open entrance flaps, subtle ridge sag, and leaning shovel.
