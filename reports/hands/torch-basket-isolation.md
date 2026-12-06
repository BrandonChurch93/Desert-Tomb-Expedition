# Torch basket: carried flame only

The source is `agent/hands-torch-basket` at `810e6a5d`; the five original pictures are on `agent/hands-torch-basket-proofs` at `a03d3fe8`, under `proofs/hands-torch-basket/`. Only the material hook is ported. No edited mesh, lamp, camera, rerigged grip, bake, or reference is part of this candidate.

The lit torch separates oil-soaked cloth from metallic iron by its existing packed metalness and head-height mask. The extra shoulder for brass is set only inside the lit carried-torch branch. All other surfaces retain their material ceiling. The shader program key is advanced.

The upstream shader increased the unlit metallic shoulder from 0.50 to 0.78. In the actual compiled fragment hook a synthetic metallic collar rendered (101, 68, 34) with the flame out instead of (78, 53, 26). After correction the WebGL readback passes for four roles, five material/height probes and three successive states (60 draws). `tools/torch-collar-pixels.test.mjs` runs the hook, not a second copy of the shader. Together with the two hands suites, 11 tests passed. This is coverage of the lighting error, not approval of the look.

Native 880 × 1150 details, with zero-based half-open regions (left, top, right, bottom) and median pixel brightness using sRGB luma weights: strap (408,398,431,433) 81.1 → 8.1; cloth (335,346,363,370) 22.0 → 60.1; collar (366,653,402,666) 78.7 → 115.2. These are independently chosen patches, not the original report’s unspecified sample locations.

The old shared full picture and V2 differ in 875,439 pixels across the image. They do not prove an isolated torch change. Between the two submitted lit trials 82,779 pixels differ; right of column 949 just 21 pixels change, by one channel level at most. The lead’s separate production baseline on Chromium 156 returned a black image with raw-shader errors. Preserve it as a failed capture rather than calling it a match. Keep the candidate off the shared build until matched whole-world pictures on the established renderer are available. The grip and its contact measurements are separate.
