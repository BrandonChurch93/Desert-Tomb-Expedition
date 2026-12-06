# Treasury R5 — Hero Chest Scorpion Craft, Corner-Folded Linen & Ray/Triangle Fit Report

## Branch & Preserved History
- **Active R5 integration branch (over shared `main` `5519673c`):** `agent/treasury-r5-5519673c`
- **Separate art-only commit (narrow port over `5519673c`):** `a1dc466d` (`src/world/treasury/textures.ts`, `src/world/treasury/materials.ts`, `src/world/treasury/geometry.ts` only — zero logic, lighting, exposure, jar, fallen figure, or shared-material changes).
- **Preserved originals:**
  - `agent/treasury-r1` (`e69dfb4f`) — R1/R2 originals intact
  - `agent/treasury-r3` (`9b2be9ab`) — R3 logic & proofs intact
  - `agent/treasury-r4` (`fcb15e34`) — R4 originals & before proofs intact
  - `agent/treasury-r5` (`e339b9c8`) — pre-`5519673c` R5 WIP branch intact
- **Preserved from shared `main` (`5519673c`):**
  - Elliptical-shoulder vaulted lid (`archH = 0.233`, `vaultY(t) = archH * Math.sqrt(Math.max(0, 4 * t * (1 - t)))`)
  - Thick cedar inner rim (`treasury_hero_chest_rim_wood`)
  - Canonical blue inlay mesh name (`treasury_gold_scorpion_jewel_inlay`) and `parts/PARTS.json` registration
  - Separate hero-chest materials (`heroChestWood`, `lidBronze`, `jewelGold`, `jewelLapis`, `tornChestCloth`)
  - All `main` room-boundary reach guard tests in `src/walk/treasury-chest.test.ts` (9/9 passing)

## Unrelated R4 Changes Identified & Split Out
Audit of `git diff origin/main..agent/treasury-r4` identified three groups of non-hero-chest changes that were cleanly excluded from the R5 hero-chest port:
1. **Unrelated clay amphora / linen-cover art** (originating from R2 `4753a57e`): `textures.ts` (`clayAmphora`), `materials.ts` (`clayAmphora`, `linenCloth`), and `geometry.ts` (amphora geometry, ruffled linen covers, hemp cords).
2. **Unrelated shared-material mutations** in `materials.ts`: `chestWood` (shared across all 7 chests) and `lapisInlay` (shared across room inlaid gold offerings).
3. **Dropped room-boundary tests & inlay mesh rename** in R4: `src/walk/treasury-chest.test.ts` (`above the ceiling`, `below the floor`, `behind the back wall`) and `treasury_gold_scorpion_jewel_lapis` rename. All are preserved in `5519673c` and `agent/treasury-r5-5519673c`.

## Art Craft Refinements (`a1dc466d`, S05 & `kit/04-LOOK.md`)
- **Crafted gold-and-lapis scorpion (`treasury_gold_scorpion_jewel` + `treasury_gold_scorpion_jewel_inlay`):**
  - **Tapered overlapping carapace & tail plates:** 6 imbricated beveled trapezoidal tergite plates + 6 tapered, curved, overlapping metasoma tail plates (replacing the vertical beaded tail) ending in a sculpted telson bulb and 2-segment recurved stinger.
  - **Linked articulated claws:** coxa-shoulder → angled femur → elbow collar → patella → beveled lapis-inlaid chela palm → dual curved 2-segment crescent pincers.
  - **3-jointed bent-knee legs:** 4 pairs of articulated femur → raised patella knee → bent tibia → ankle joint → tarsus foot seated directly onto the local cloth height (eliminating straight rods).
  - **Gold-to-lapis seam wear:** raised gold bezel collets around each beveled lapis inlay with vertex-colored subtle antique patina darkening along the gold-lapis border (`jewelGold` & `jewelLapis`, `roughness: 0.42, metalness: 0.06` on lapis so royal ultramarine reads without white specular washout).
- **Corner-folded draped linen lining (`treasury_chest_lining_cloth`):**
  - Concave draped cloth basin (`32 × 48` mesh, `0.444 m × 0.954 m`) reaching cleanly into all 4 square inner corners of the cedar rim with mitered diagonal corner creases and organic diagonal/transverse linen pleats (eliminating the rounded padded cushion and round dents).
  - Appropriately scaled fine ancient linen weave (`chestCloth` at `8 × 16` repeat, ~1.8 mm thread pitch with hand-spun slubbing).

## Ray/Triangle Contact, Lid Clearance & Exhibit Checks
- **`CHEST_CLEARANCE_REPORT=1 npx vitest run src/world/treasury/chestArt.test.ts`:**
  - **11-pose vertical ray check (0.0..1.0 across all distinct jewel vertices):** `1,070` samples, `0` uncovered, **closed-lid vertical gap = `93.14 mm`**, **minimum across all 11 hinge poses = `93.14 mm`**.
  - **Ray/triangle cloth contact:** `minGap = -0.75 mm` (sub-millimeter physical seating without sinking or floating), `54` lowest-band contact vertices resting directly on `treasury_chest_lining_cloth` triangles; cloth corners match all 4 square inner rim corners within `< 5 mm`.
  - **Exact 3D triangle-to-vertex lid clearance:**
    - Closed (`0.0`): **`23.36 mm`**
    - Halfway (`0.5`): **`69.66 mm`**
    - Open (`1.0`): **`87.86 mm`**
- **Player-height fit study (`node tools/treasury-exhibit-check.mjs out/work/chest-fit`):**
  - Passed with 0 console/page errors and 0 missing assets (`shell: true`, `closed` 14 calls / `open` 14 calls / `taken` 12 calls).
  - Saved unmarked proofs: `r5_exhibit_closed.png`, `r5_exhibit_open.png`, `r5_exhibit_taken.png`.
- **Full automated verification (`npm run typecheck && npx vitest run src/world/treasury/ src/walk/ src/perform/`):**
  - **8 test files, 103/103 tests passing.**

## Normal-World Unmarked Proofs & Silent Move Clip
Captured from real `?mode=autopilot&tier=preview` run (`ENTERED_4A` tick `9238`, `closed` `9460`, `pry` `9461`, `revealed` `9581`, `take` `9762`, `carried_away` `9882`, walked out `awayTick=10702` `x=5.96`, `returned_empty` `10702`):
- **Unmarked close-up:** `reports/treasury-r5/r5_close_revealed.png`
- **Actual walker (before = R4 `reports/treasury-r4/r4_r3_plus_r2_walk_*.png`; after = R5 `reports/treasury-r5/r5_walk_*.png`):**
  - `walk_closed` vs `walk_revealed`: `355,777` changed px (`38.6043%`, `maxDelta 236`)
  - `walk_revealed` vs `walk_carried_away`: `9,713` changed px (`1.0539%`, `maxDelta 235`)
  - `walk_carried_away` vs `walk_returned_empty`: `0` changed px (`0%`, exact empty-chest persistence)
- **Far-room unchanged S05 (`PILLARS_TREASURY_STILL_CAMERAS['treasury.s05']`, before = R4 `r4_r3_plus_r2_s05_*.png`; after = R5 `r5_s05_*.png`):**
  - `s05_closed` vs `s05_revealed`: `15,815` changed px (`1.7160%`, `maxDelta 201`)
  - `s05_revealed` vs `s05_carried_away`: `425` changed px (`0.0461%`, `maxDelta 174`)
- **Short silent move clip:** `reports/treasury-r5/r5_walk_silent.mp4` (`1280×720`, H.264, `24 fps`, `5.79 s`, `-an` silent, `1.5 MB`).
