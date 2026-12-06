checkpoint 1 (baseline clay)

Burial Chamber — Round 1, Checkpoint 1 (baseline diagnosis)
Branch: `agent/burial-look-r1` | Baseline: `origin/main` `131f1226` (fresh branch from `origin/main`; hands and Blender script branches not merged).
Reference manifest verification (`references/approved/MANIFEST.sha256`):
- `S10` (`references/approved/Desert Tomb Expedition - SR2 10 Burial Chamber - 2720x1530.png`): `05bcbb30c773e383530938b451daf0611aa96e46b0db5ab9b1cf84cb6f142764` (match: True)
- `S11` (`references/approved/Desert Tomb Expedition - SR1 11 Mask - 2720x1530.png`): `e7cf100dd1856f6342c6db667bac965ca9025d50014219b46234dbf34af2979b` (match: True)
- `T-F` (`references/approved/Desert Tomb Expedition - SR1 Anchor Mask - 2720x1530.png`): `e8fa662eae1131e116281717ea9debd2c621216736625832aa3c66822fd57c6b` (match: True)

## View & threshold note
- `burial.test` (`[-0.01, -0.416, -102.839]`) sits `0.484 m` above the `2.6 m` doorway lintel (`y = -0.9 m`), so the doorway lintel blocks the top ~60% of the frame. `burial.walker` (`[-0.01, -1.85, -102.839]`, same plan position and heading at walker eye height) sees the full burial room and is used for the side-by-side comparison against `S10`.
- Threshold seam (`z = -104.5..-105.0, y = -3.5`): confirmed by code that gallery floor ends at `z = -104.5` and burial floor starts at `z = -105.0`; acknowledged your follow-up that Gallery owns the single threshold stone in the opening and burial will not extend its floor or add a second stone.

## Priority silhouette & placement shortfalls (baseline vs S10)
1. **Flat box troughs & razor-sharp dais steps (priority #1)**: Baseline front fire troughs are flat horizontal rectangular boxes slamming into vertical CAD-sharp dais risers with a straight center seam. `S10` has **raked (sloped) stone oil troughs** climbing smoothly from floor (`y = -3.5`) across the lower step (`-3.25`) to the dais top (`-3.0`), and chunky, chipped, irregular weathered limestone blocks with broad contact patches.
2. **Flat box ceiling & squat gold walls (priority #2)**: Baseline has a dead-flat horizontal ceiling at `y = +0.7` with a `1.2 m` vertical black-blue wall band above the star frieze (`y = -0.75..-0.5`), crushing the golden walls and sun discs. `S10` has a **curved deep-blue barrel vault** springing from the cornice/star frieze with grand tall hammered-gold wall sheets (subtle flush seams, not deep 35 mm elevator-door bevels or crinkled-foil normal noise).
3. **Sarcophagus box & lid silhouette**: Baseline lid has 5 stepped wedding-cake tiers plus a bright gold rim stripe, and the box front has two gold rectangular frame inlays absent from `S10`. `S10` is a monolithic dark speckled granite block with one crisp upper gold zigzag frieze and a clean thick beveled overhanging granite lid with chalky top scrape/dust patches.
4. **Door piers, negative space & offerings**: Baseline door piers are crisp 5-course blocks with sharp 12 mm horizontal grooves; `S10` has rough-hewn irregular weathered stone jambs. Baseline has stray lone objects sitting on top of the dais (spindly stand, lone vase/bowl, floating polka-dot dust motes) that break `S10`'s clean dais negative space and massed left/right wall treasure tiers.
5. **Pooled firelight & smoke**: Baseline firelight bake is red-orange and overly bright on the smooth floor; `S10` has golden-yellow pooled firelight behind the sarcophagus, dark gritty contact patches on the floor, and soft smoky blue-grey mist drifting up into the star vault.

## Baseline clay still (unmarked 2720x1530 copy under `out/work/burial_r1/attach/`, sha256 in place)
- `burial.pair.S10_vs_base_clay.2720x1530.png`: `9e75eb2c2782e721fbac59252ef668cc4c5cc60d480cf7a5aa6f7ab4cc3c2c4a`

Next: sculpting the large forms in Blender (source-only script kept off this branch, exporting only runtime assets to `public/assets/burial/chamber/`), tuning `fire.ts` to follow the raked troughs and soft vault smoke, and delivering the updated clay and film comparisons plus continuous lid-motion proof. Rows remain `stand-in`.
