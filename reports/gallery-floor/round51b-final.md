# Gallery Weathering — Round 51B Final Report

- **Date / Time**: 2026-12-06, completed at `04:12 AM MST` (within the 120-minute `05:37 AM MST` limit).
- **Base build**: `origin/main` @ `b80da819` (installed paving `floor.glb` and `sand.glb` left **100% untouched**).
- **Recommended plinth-only trial (worn cream limestone under warm fire)**: `agent/gallery-r51b-half-cool` (branched from `agent/gallery-r51b-near-plinths` @ `515de005`, which branched cleanly from `origin/main` @ `b80da819`).
- **Full-cool comparison trial (preserved separately)**: `agent/gallery-r51b-near-plinths` @ `515de005`.
- **Proofs archive branch**: `agent/gallery-r51b-proofs` (updated with all R51B stills, unmarked comparisons, `1.65 m` walk MP4, and `r51b/MANIFEST.txt`).

---

## 1. Preflight Validation & Dependency Audit

1. **Disk check**: `3.3 GB` free on `/` (`git config gc.auto 0` active; temporary walk frame folders deleted immediately after MP4 encode).
2. **Supplied reference validation (SHA-256)**:
   - Supplied `LOOK.png`: `fc67a056c39a2b079e0b70def544ccb4212da34ea86d6f2ef0b789e2b23b3c65` — exact match to repo original `references/approved/Desert Tomb Expedition - R2 1B - 2720x1530.png`.
   - Supplied `04-LOOK.md`: `5c907eba7d0c23d9d2979b288846eebf551dc34a8332a8c7661dd5395cc8c96d` — exact match to repo original `kit/04-LOOK.md`.
3. **Stripped R48B dependency**:
   - Audited `origin/main` (`b80da819`) vs R50B's base (`016fa8c5`). R48B's floor/sand experiment (`floor_rough.glb`, `sand_rough.glb`, and its floor/sand `tierSwaps`) does not exist on `origin/main`.
   - Instead of transplanting the whole room or floor/sand swaps, we stripped all R48B floor/sand dependencies and added a minimal, self-contained `nearPlinthSwaps` + `setTier` in `src/world/gallery/architecture/loader.ts` and `src/world/gallery/index.ts` that swaps **only** the two closest plinths (`Left-1` and `Right-1`) between `film` (`plinth_near_l.glb` / `plinth_near_r.glb`, `1,920` tris each) and `rough` (`plinth.glb`, `30` tris each), leaving installed paving and sand completely untouched.
4. **Zero Blender scripts on asset branches**: `git diff --name-only origin/main..agent/gallery-r51b-half-cool` touches exactly **8 files** (plus this report) — zero `.py` or `pipeline/blender/` files.
5. **Preserved independent controls (all untouched)**:
   - R48B: `agent/gallery-r48b-integration` (`d9f40842`), `agent/gallery-r48b-floor-art` (`fc6d96ef`), `agent/gallery-r48b-proofs` (`a6fcda53`).
   - R49B: `agent/gallery-r49b-plinth-ground` (`6698f1ce`), `agent/gallery-r49b-proofs` (`efb653b0`), `agent/blender-gallery-r49b` (`7dd899c3`).
   - R50B: `agent/gallery-r50b-near-plinths` (`bae390dd`), `agent/gallery-r50b-sand-alone` (`4b0e9f75`), `agent/blender-gallery-r50b` (`94b4151c`), `agent/gallery-r50b-proofs` (`1295ee09`).

---

## 2. Visual Verdict: Worn Cream Limestone vs Gray Concrete

We tested **Trial 1 (`full_cool` @ `515de005`)** and **Trial 2 (`half_cool` @ `ab07aa6d`)** separately on `origin/main` (`b80da819`), comparing unmarked side-by-side renders on `gallery.look`, `near_left`, `near_right`, and `LOOK`:

| Variant | Left-1 Face RGB (`gallery.look`) | Left-1 R/B | Right-1 Face RGB (`gallery.look`) | Right-1 R/B | Visual Read Under Warm Torchlight |
| --- | --- | --- | --- | --- | --- |
| Approved `LOOK` | `[133.2, 79.6, 39.7]` | `3.352` | `[116.3, 66.6, 31.9]` | `3.650` | Warm-lit worn cream/buff limestone |
| `origin/main` (`b80da819`) | `[146.6, 87.1, 48.9]` | `3.000` | `[145.0, 85.5, 47.4]` | `3.062` | Too orange/terracotta; sharp unchipped box edges |
| Trial 1 `full_cool` (`515de005`) | `[132.8, 82.8, 53.8]` | `2.469` | `[131.8, 81.7, 52.2]` | `2.522` | Clean 3D chips, **but leans slightly gray-concrete / slate** on top & shadowed front faces |
| **Trial 2 `half_cool` (`ab07aa6d`)** | **`[140.0, 85.0, 51.3]`** | **`2.730`** | **`[138.8, 83.8, 49.9]`** | **`2.784`** | **Reads cleanly as worn cream limestone under warm fire, NOT gray concrete; matches the further plinths** |
| `half_cool` (`tier: 'rough'`) | `[139.4, 84.7, 51.1]` | `2.729` | `[137.9, 83.1, 49.4]` | `2.791` | Zero tone pop across `film` <-> `rough` swap |

- **Direct answer to the round's question**: On `origin/main`'s lighting, `full_cool` (`515de005`) cooled slightly too far on the top and shadowed front faces, reading a bit like cool gray concrete. The separate **half-strength local colour (`half_cool`, 50/50 blend between `origin/main` limestone and `full_cool`, preserving 100% masonry grain and identical 3D chipped geometry + normal/ORM maps)** solves this cleanly: both `Left-1` and `Right-1` read unmistakably as **worn cream limestone under warm fire**, with crisp 3D corner chips visible from both `gallery.look` and `1.65 m` player-height inspection.

---

## 3. Standalone Sand Comparison (Separate — Not Combined as Default)

Per the brief, no duplicate R50B capture was run and no combined design is installed or submitted as the default. Comparing the existing R50B standalone sand trial (`agent/gallery-r50b-sand-alone` @ `4b0e9f75`, proofs on `agent/gallery-r50b-proofs` @ `1295ee09`) separately against `agent/gallery-r51b-half-cool` (`ab07aa6d`):

- **`half_cool` near plinths alone (`agent/gallery-r51b-half-cool`)**: Highest visual gain on `origin/main` with zero risk to installed paving/sand. Removes the sharp box silhouette and terracotta mismatch on the two foreground plinths while keeping `floor.glb` and `sand.glb` 100% untouched.
- **Standalone sand alone (`agent/gallery-r50b-sand-alone` @ `4b0e9f75`)**: Softens wind-carved sand-drift relief along plinth bases without changing plinth silhouettes or colour. Should remain an independent, optional decision — not bundled into the plinth-only default.

---

## 4. Controls, Walk, Budgets & Tests

- **Real player-height walk (`1.65 m` eye height, silent, `tier: 'film'`)**: `r51b_half_cool_walk165.mp4` (`854x480`, 16 frames @ 6 fps, `556,331 B`) + `r51b_half_cool_walk_strip.png` verified visually — smooth parallax past both chipped cream-limestone plinths, zero flicker, zero z-fighting, zero clipping into floor or sand.
- **`film` vs `rough` control**: `r51b_sbs_half_cool_film_vs_rough.png` verified — chipped `1,920`-tri film plinths swap cleanly to `30`-tri rough fallback plinths with identical tone (`R/B` delta `<= 0.007`).
- **Threshold & neighboring-room controls**: `r51b_half_cool_end_wall_sill.png`, `r51b_half_cool_keyroom_test.png`, and `r51b_half_cool_burial_test.png` all visually inspected — 100% clean, zero bleed or regressions.
- **Allowed figures & texture budgets (`config/showcase.json`)**:
  - `budgets.rough`: `triangles <= 200,000`, `drawCalls <= 100`, `textureMb <= 256` (live gallery unit budget test `stays well within budgets.rough` **PASS**).
  - Placed architecture triangles (`manifest.json`): `86,978` across `70` placements (`43.5%` of `200,000` limit; `rough` tier adds `0` triangles; `film` tier adds `+3,780` triangles for the two near plinths).
  - Added asset disk footprint: `1,912,233 B` (`1.82 MB` across 5 files: `plinth_near_l.glb` `66,696 B`, `plinth_near_r.glb` `66,696 B`, `plinth_near_albedo.png` `486,716 B`, `plinth_near_normal.png` `797,676 B`, `plinth_near_orm.png` `494,449 B`). Largest added file is `0.76 MB` (`<< 10 MB` `site.largestFileMb` cap).
  - Added texture VRAM (3 x `1024x1024` RGB with mipmaps): `~16.0 MB` (`6.25%` of `256 MB` `budgets.rough.textureMb`).
- **Automated checks**: `gallery-architecture-inventory.mjs` PASS (`86,978` tris), `npm run typecheck` PASS, `npx vitest run src/world/gallery/ tools/gallery-output-manifest.test.mjs` **55/55 PASS**, `npm run build` PASS (`code 213ed2e1da6e`).
