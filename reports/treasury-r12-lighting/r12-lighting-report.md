# Treasury R12 — Lighting-Only 3-Way Comparison & R11 Jar Fit Package

- **Branch:** `agent/treasury-r12-lighting` (no promotion to `main`; both R11 trials on `agent/treasury-r11-art` `@ 03b88dd8` and all R6–R10 branches remain untouched)
- **Source key verified:** `S05.png` SHA-256 `12e265ee3aa920b6f2beb6c162be66a9c7701579450b0d3688117ed499661ef6`
- **Tests on Trial A HEAD:** `npm run typecheck` clean; `npx vitest run` **93/93 test files, 621/621 tests passed** (including `treasury.test.ts`, `fallenFigureAsset.test.ts`, `shellTier.test.ts`, `chestArt.test.ts`, `treasury-chest.test.ts`, `pillars.test.ts`, `blockout.test.ts`, `still-fresh.test.mjs`)
- **Constraints honored:** Zero painted shadows, zero extra lamps, zero global exposure edits, zero camera/jar/figure edits, zero marked images, zero paid calls/sound/deployment.

---

## 1. Standalone R11 Jar Geometry Source Patch & Proof Manifest (Lead Fit Check)

Preserved from `agent/treasury-r11-art` `@ 03b88dd8` (`55d20a7c`) as a standalone fit-check package without touching R11:
- **Source patch:** `reports/treasury-r12-lighting/r11-jar-patch/r11-jar-geometry.patch` (`85 KB`, SHA-256 `80ff5134cdb3...`, verified `git apply --check` clean against `origin/main` `b80da819`). Touches only `clayJars.ts`, `clayJars.test.ts`, `geometry.ts`, `materials.ts`, `textures.ts` (zero registry, light, exposure, or black-decal edits).
- **Proof manifest:** `reports/treasury-r12-lighting/r11-jar-patch/jar-fit-manifest.json` (source commit SHAs, per-file SHA-256 hashes, and R11 unmarked full-film proof hashes including bit-identical Hall control `abdd31fe89ac` and empty chest `aa16c2b2b9c6`).

---

## 2. Three-Way Unmarked Lighting Comparison (Full Film Tier, Same 8 Views)

### Physical Root Cause on Unchanged `origin/main` (`b80da819`)
- Area `4a` bounds (`world/layout.json`): `6.0 m` (`x ∈ [5.6, 11.6]`) × `5.0 m` (`z ∈ [-42.25, -37.25]`) × `2.6 m` (`y ∈ [-3.5, -0.9]`).
- `TREASURY_SCONCE` at `[6.02, -1.72, -38.6]` uses `baseIntensity: 12.0`, `distance: 12.0`, `decay: 2.0`, `castShadow: false` — double the chamber length, so light never attenuates before the east back wall (`5.72 m`) or north-east corner (`6.68 m`), leaves the doorway jamb hot in `walk_out`, and leaks slight stray orange light through the shared wall into `pillars.s04`.

### Trial A — Physically Motivated Local Falloff & Sconce Occlusion Alone (Selected on `agent/treasury-r12-lighting` HEAD)
- **Diff:** Only `src/world/treasury/spec.ts` and `src/world/treasury/index.ts`.
- **Local falloff (`TREASURY_SCONCE`):** `baseIntensity: 9.5`, `distance: 5.65`, `decay: 2.35` (existing single wall sconce only; zero extra lamps, zero painted shadows, zero global exposure edits).
- **Local physical occlusion:** `sconceLight.castShadow = true` (`512x512`, `near: 0.28`, `far: 5.65`, `bias: -0.0008`, `normalBias: 0.06`), `receiveShadow = true` on opaque treasury meshes, `castShadow = true` on `chest|wheel|table|doorway` (plus already-enabled `fallenFigureAsset.ts`).

### Trial B — Trial A Local Falloff/Occlusion + R11 Rough East Stone (`rearWall.ts`, preserved at commit `cae8b374`)
- Combines Trial A's local falloff/occlusion with R11 Trial 1's rough-hewn dark limestone east wall (`src/world/treasury/rearWall.ts` from `7d06854f`, `receiveShadow = true`).

### Side-by-Side Unmarked Findings Across All 8 Views

| View | Unchanged (`unchanged/`) | Trial A: Local Falloff/Occlusion Alone (`trial-a-falloff/`) | Trial B: Falloff + Rough East Stone (`trial-b-falloff-plus-rough-east/`) |
|---|---|---|---|
| `s05` (fixed `treasury.s05`) | `8ebd4183ca9f` — north & east walls stay uniformly bright orange into rear corner | `d6440b7414c4` — north wall attenuates smoothly across wheel & fallen figure into deep warm shadow at NE corner; real wheel/figure shadows on floor; zero hard 90° corner seam | `e18cf5a49dba` — darker east recess behind chests, but visible vertical 90° value step where amber north wall meets charcoal east stone |
| `walk_in` (real player + actual carried torch, `x = 6.466`) | `d0bc5f358fa8` — uniform bright rear wall | `e340ff10065f` — natural warm sandstone continuity across north-to-east corner under actual carried torch; no hard black backdrop | `7b39e8015c89` — **hard light-to-dark 90° corner returns** where carried-torch-lit north wall meets near-black rough east stone |
| `motion_relief` (real player + actual carried torch, `x = 8.492`) | `7b9708ffe454` — crisp north carved relief | `b5a4e3122004` — crisp north carved relief and golden vessels, zero artifacts | `b5a4e3122004` — bit-identical to Trial A |
| `walk_out` (real player + actual carried torch, `x = 6.903`) | `d8b0d692dd95` — doorway jamb hot near sconce | `1791bcc06317` — cleaner jamb highlight, crisp view into burning Hall oil troughs and mirror | `1791bcc06317` — bit-identical to Trial A |
| `chest_closed` (actual carried torch, `opened=false`) | `caee312fbe9c` — bright rear wall behind closed lid | `966bb4158234` — warm continuous limestone behind closed chest; clear lid silhouette | `a4b382126c73` — stark black east wall behind bright beige floor & north corner |
| `chest_revealed` (actual carried torch, `opened=true, jewelTaken=false`) | `3e5aec44e839` — gleaming scorpion jewel on cloth | `f77102329c06` — gleaming gold/lapis scorpion jewel on woven cloth, warm natural room depth | `3b56c07d1529` — jewel readable, but hard black/beige corner break behind table |
| `chest_empty` (actual carried torch, `opened=true, jewelTaken=true`) | `ad126ee682c7` — clean empty cloth lining | `d081e29e9fe6` — clean empty cloth lining, natural background | `2ffe2a346909` — clean empty cloth lining, same hard black/beige corner break |
| `hall_control` (fixed `pillars.s04`) | `edea3ec5a86a` — slight stray orange bleed on right wall from `12 m` sconce | `fa1a6b68597f` — Hall intact; stray through-wall sconce bleed removed | `fa1a6b68597f` — bit-identical to Trial A |

---

## 3. Honest Recommendation

**Recommend Trial A (local falloff & physical sconce occlusion alone, HEAD of `agent/treasury-r12-lighting`) over both Unchanged and Trial B.**
- Trial A directly solves the smooth firelight falloff into the north-east corner on `s05` with two minimal files (`spec.ts`, `index.ts`), zero material discontinuity at the 90-degree corner under the player's actual carried torch (`walk_in`, `chest_closed`, `chest_revealed`, `chest_empty`), cleaner doorway jamb highlights on `walk_out`, crisp `motion_relief`, and zero stray light bleed into `pillars.s04`.
- Trial B confirms that adding the dark rough east stone (`rearWall.ts`) re-introduces a hard light-to-dark 90-degree corner whenever the player's carried torch illuminates the north wall and floor during normal play.
- Both Trial B (`cae8b374`) and the standalone R11 jar fit patch (`reports/treasury-r12-lighting/r11-jar-patch/`) remain preserved on `agent/treasury-r12-lighting` for inspection; nothing has been promoted to `main`.
