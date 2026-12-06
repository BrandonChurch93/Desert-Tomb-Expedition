# Treasury wall torch

The approved treasury picture puts warm light on the near offerings and leaves the recess behind them dark. The original wall torch also lit the opposite end of the room. Shortening its reach separates the jewel and folded lining from the dark cedar when the lid opens; the room still looks more orange than the reference.

## Reproduce the change

The candidate comes from `agent/treasury-r13-lighting` at `e18336f3b5308f4867c06d8c57ff812725ee637a`. In its `reports/treasury-r13-lighting/` folder, use only `treasury-falloff-only.patch`. Set the treasury wall lamp’s base intensity to 9.5, maximum distance to 5.65 metres and decay to 2.35. The unchanged values were 12, 12 metres and 2. No colour, exposure, carried torch, mesh, material or renderer shadow setting changes.

## Compare the result

Use the matched fixed room, approach, return, closed chest, revealed jewel, empty chest and neighbouring hall views under the same branch and commit. Compare `falloff-only-play` with `unchanged-play`, and `falloff-only-film` with `unchanged-film`. The unlit and experimental-shadow folders are controls, not additional changes to install.

The original light had a 12 m maximum reach on both tiers. The far relief corner is 6.67 m from the flame at flame height; the new 5.65 m cutoff excludes it but includes the near offerings. In the trial pictures, the chest front darkens and the jewel can still be distinguished from the empty linen. These are the builder’s matched pictures, not a second render of the integrated build.

The neighbouring hall is not a pixel-identical control. Of 921,600 pixels in each comparison, 248,257 differed in play and 251,128 in film. The mean absolute difference per RGB channel was 0.4914 and 0.5007 respectively on a 0–255 scale. This comparison alone does not establish the cause.

Run `npm test -- src/world/treasury --maxWorkers 1 --no-file-parallelism` and `npm run typecheck`. The light-reach check uses the offering pedestal and the far relief corner from the room layout. It also checks extinguishing and relighting before and after the chest interaction. These are engineering checks, not a visual score or a new full-world render.
