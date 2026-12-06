SCORPION, ROUND 19 — Clay 3 checkpoint (`d96bd3fb`, pushed to `origin/agent/scorpion-look`), before any surface work.

Attached (2720x1530, unmarked, copied into `out/work/scorpion_r19/attach/`):
- `scorpion_r19_clay3_fit.png` — sha256 `330d1dfa003918d683b11c8136af55dec7e6c3a8138d79fd44f773341efae9aa`
- `scorpion_r19_clay3_beside_s09.png` — sha256 `08e851c598f1b7ea6e99cf8e0c338132052f043f46d834f96110d7df679b0cf8`

Form changes made in Clay 3:
1. Claws: replaced rounded balls with long, flat, ridged armored wedges where palm and fixed finger are one continuous tapering piece and the moving finger lies closely along it with interlocking teeth (zero ball).
2. Tail: removed the dorsal comb and stacked blocks; rebuilt as one continuous rounded arch of tapered segments curving forward over the back, with a large teardrop bulb and curved sting hanging straight down over the head toward the viewer (`telson_tip_x = +0.001 m`, `+0.634 m` forward of carapace front, `+0.320 m` clear air above back).
3. Legs: all 4 pairs (8 legs) long and thin, crisply jointed with knees rising `+0.171 m` above the carapace back (`knee_max_y = 2.539 m` vs `back_max_y = 2.368 m`), spread to `6.001 m` (`1.91x` body breadth), with pointed feet planted on the floor (`y ≈ 0.00 m`).
4. Body: broad armored shell of overlapping plates with head shield, eye mound, and jaws, carried clear of the floor (`body_y = [0.566, 2.368] m`, `+0.566 m` open clearance underneath).

Code-measured ratios (Clay 3 vs S09):
- Claw length vs body breadth:
  - Clay 3 (3D scene): `body_breadth = 3.148 m`; each chela wedge (palm + fixed finger) = `2.740 m` (`0.87x` body breadth); each full pedipalp (shoulder to tip) = `3.339 m` (`1.06x` body breadth); `claw_span = 9.117 m`, `0` plinth penetrations (`+0.032 m` clearance above 0.70 m plinth tops).
  - S09 (2720x1530 frame, pixel-measured): carapace breadth at `y = 0.58 H` is `607 px` (`0.223 W`, `x = [1051, 1658]`); each full claw arm dark silhouette is `1005 px` (`0.370 W`, left `x = [82, 1087]`, right `x = [1632, 2637]`), i.e., `1.66x` carapace breadth (chela wedge alone `~560 px`, `~0.92x` carapace breadth).
- Tail arch height vs body length:
  - Clay 3 (3D scene): `body_length = 3.264 m` (`z = [-1.620, +1.644] m`); `tail_arch_top_y = 4.552 m` above floor (`1.39x` body length), rising `+2.184 m` above the carapace back (`0.67x` body length).
  - S09 (2720x1530 frame, pixel-measured): tail arch top `y = 154 px` (`0.101 H`), carapace top `~0.47 H`, feet floor `~0.80 H` (tail-to-floor span `~0.70 H`, rise above carapace `~0.37 H`; at the hall's 54-degree fit distance this is `~4.1–4.3 m` above floor, `~1.25–1.35x` body length, and `~0.60–0.65x` body length above the carapace back).

Plainly noted before surface work:
- Budget: `11,832` unique / `17,460` instanced tris (well under `< 25,000` cap).
- In the 70-degree clay fit camera, the extreme claw tips touch/crop the left/right edges (`clawLeftU = -0.057`, `clawRightU = 1.057`) and the tail arch top sits slightly high (`v = 0.020` vs S09 `~0.10–0.13`); I can pull claw tips ~10% inward/forward and lower tail arch ~0.35 m if you want that adjusted, or proceed straight into syncing `src/creatures/scorpion.ts` + glossy dark chitin surface + dust + trial/test/side renders once you clear the form.

Standing by for your go-ahead (~35 minutes left before 21:57 UTC deadline).
