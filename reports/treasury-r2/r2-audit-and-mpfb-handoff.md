# Treasury Graphics Round 2 — Step 1 Collectible Audit & MPFB Fallen Figure Handoff

Branch: `agent/treasury-r1`
Baseline commit audited: `c9680ef66fd9d2eb42c73b49654e638f4964a99c` (R1 Commit 3)
Exact S05 reference: `references/approved/Desert Tomb Expedition - SR2 05 Treasury - 2720x1530.png` (sha256 `12e265ee3aa920b6f2beb6c162be66a9c7701579450b0d3688117ed499661ef6`)

---

## 1. Collectible, Duplicate & GLB Audit

### Shipped `treasury.glb` inspection
- File: `public/assets/pillars_treasury/treasury.glb` (`6,579` vertices, `6,938` triangles, single mesh `treasury`).
- Hero chest box footprint (`x ∈ [10.55, 11.20]`, `y ∈ [-3.08, -2.20]`, `z ∈ [-40.55, -39.38]`):
  - `chestBoxVerts = 116`
  - `maxRimY = -2.6695`
  - `aboveRimVerts (y > -2.66) = 0`
- Conclusion: **`treasury.glb` contains zero duplicate lid, zero duplicate cloth, and zero duplicate scorpion jewel.** The hero chest box ends cleanly at the rim (`y = -2.6695`).

### Scene meshes for the hero chest & collectible
All active hero-chest-top meshes live exclusively in `src/world/treasury/geometry.ts` (zero duplicates in `blockout.ts`, `tools`, or `treasury.glb`):
- `treasury_hero_chest_lid_pivot` (rotates `rotation.z` from `0°` closed to `-100°` open via `setChestOpen`)
  - `treasury_hero_chest_lid_wood` (vaulted 7-stave wooden lid)
  - `treasury_hero_chest_lid_bronze` (3 arched straps + rivets + front hasp)
- `treasury_chest_lining_cloth` (12×18 sculpted rumpled linen cushion)
- `treasury_gold_scorpion_jewel` (gold scorpion body, arching tail, pincers, legs; `visible = !taken`)
- `treasury_gold_scorpion_jewel_lapis` (lapis dorsal inlay; `visible = !taken`)

### Exact matched-state measurement (same walker camera, light, route, tick)
- Route placement: `[6.1, -3.5, -39.55]`, `yaw = -π/2`, `tick = 2` (normal gameplay `openEmulator`, `tier: 'preview'`, `1280×720`).
- Walker camera: `pos = [6.1, -1.83, -39.55]`, `lookAt = [10.4, -2.62, -40.15]`, `vfov = 55.0°`.
- Close-up camera: `pos = [9.55, -2.18, -39.62]`, `lookAt = [10.86, -2.56, -39.96]`, `vfov = 42.0°`.

| Transition | Meshes changed | Walker changed px (% of 1280×720) | Walker changed bbox | Close-up changed px (% of 1280×720) | Close-up mean RGB delta |
| --- | --- | --- | --- | --- | --- |
| `closed -> open` | 1 pivot rotation (`-100°`, 2 child lid meshes) | `13,813` px (`1.4988%`) | `[592, 274, 753, 370]` | `323,394` px (`35.0905%`) | `51.77` |
| `open -> taken` | 2 meshes hidden (`treasury_gold_scorpion_jewel`, `treasury_gold_scorpion_jewel_lapis`) | **`452` px (`0.0490%`)** | `[650, 327, 697, 352]` (`47×25` px) | `11,262` px (`1.2220%`) | `52.18` |

### Separation of State Bug vs. Art Readability
1. **State / Gameplay observation (separate from art):**
   - `setChestOpen` and `setJewelTaken` toggle the exact lid pivot and both jewel meshes cleanly with zero leftover duplicate meshes (`treasury.test.ts` + pixel audit confirmed).
   - In `src/walk/simulation.ts:619–632`, the scripted action `pry_treasury_chest` sets **both** `m.treasuryChestOpened = true` and `m.treasuryJewelTaken = true` in a single atomic step, and `src/walk/live-step.ts` does not yet wire a live hand/E interaction for the Area 4a chest. Because R2 forbids route/interaction changes, we leave `simulation.ts` and `live-step.ts` untouched and flag this cleanly for gameplay wiring.
2. **Art readability gap (to fix in Trial 1):**
   - In the close-up (`r2_audit_close_open.png`), the cloth cushion is overly pale, smooth, untextured beige with sharp rectangular corners, so at walker height (`47×25` px footprint) the warm gold scorpion blends into the pale cloth.
   - The vaulted lid wood is too dark/mahogany and the bronze straps read nearly black compared to the warm weathered cedar-oak planks and verdigris-patinated bronze straps of the Blender hero chest box directly beneath it.

### Proof artifacts (`reports/treasury-r2/`)
- `r2_audit_walker_closed.png` — sha256 `f740ebb9559bc539290dc9e3a4dde6fbe3d6ed05259b0af9695da75cba453728`
- `r2_audit_walker_open.png` — sha256 `2e1e09f9057b1e7c5a35245a6e50b65ce7c7a961d8c646ae07a560f3f386f655`
- `r2_audit_walker_taken.png` — sha256 `4823f75f69ccab3786edef6b46dd5306e310bbaf0732bbeed9bd8f93f09151f7`
- `r2_audit_close_closed.png` — sha256 `99942f37effb0f0f976cc19658a7ef4f089c14ca3330e6aa097ceeffa00c9298`
- `r2_audit_close_open.png` — sha256 `5a6c0f528ac5c96afb0b17abfa0d86140af3fdbd9d8189aaa190b6ac1c305469`
- `r2_audit_close_taken.png` — sha256 `a1c8b8cf2058296af211d6680c7495ec8b41425a463721b26099a4c9c454cbce`
- `r2_audit_pickup_silent.mp4` (3.0 s silent H.264 clip, `-an`, closed -> open -> taken) — sha256 `503abac61eb61acd38256f119fae423a76c4b68d607274ddc825f031bd33abc3`

---

## 2. MPFB Fallen Gold Figure Handoff Spec (for a Blender-Equipped Slot)

- **Target part ID:** `treasury.small-gold-statue-with-a-rayed-crown-toppled-aga` (currently represented by clearly labelled code stand-in `treasury_toppled_statue`, `userData.isStandIn = true`, `unit = treasury`).
- **Compliance rule (`kit/addenda/007`, Part B):**
  - Head, hands, and body must start from the pinned CC0 **MPFB v2.0.18** base installed by `pipeline/install_mpfb.sh` (`mpfb2-v2.0.18.tar.gz`, sha256 `2909fdf3de140d7ba13b024f3316e8c9862b312d80b39469dfeaba25af30d1c8`, external MakeHuman asset packs: none).
  - Do **not** model a face or hands from primitives, do **not** use the Blender Studio bundle without Brandon's word, and do **not** substitute a 3.5 m Gallery King or wrapped mummy.
- **Exact world transform & scale (`world/layout.json`, `src/world/treasury/spec.ts`, `kit/sheets/treasury.md`):**
  - Layout centre: `[9.224, -2.700, -41.900]` (stand-in currently offset `+0.19 m` in `+Z` to `[9.224, -2.700, -41.710]` to clear the carved north wall face at `z = -42.25`).
  - Bounding box size: `[0.50, 1.60, 0.50]` m (standing height `~1.42 m` figure + `0.18 m` 9-rayed sun crown = `1.60 m` total; ~`0.46×` the 3.5 m Gallery King scale).
  - Floor plane: `y = -3.500 m` (base/feet rest on floor at `y = -3.50`, leaning back against the north carved wall at `tilt_x_deg = -25°` / S05 diagonal lean beside the spoked wheel at `[8.832, -3.0, -41.95]`).
  - Facing: `+Z` (toward the room interior & `treasury.s05` camera at `[6.0, -2.124, -38.004]`).
- **S05 design & material targets (`kit/04-LOOK.md`, `kit/sheets/treasury.md`):**
  - Draped pleated gold robe, broad collar/pectoral, arms resting at sides/lightly bent with MPFB hands, calm sculpted royal face with false beard, and 9-rayed sun crown (matching S05 beside the spoked wheel).
  - Surface: dusty dull-polished gold (`#c9ae74` dusty gold patina in crevices & upward-facing planes, `#e5ba56` burnished gold on raised folds/crown/cheekbones; `metalness 0.55–0.78`, `roughness 0.32–0.62`, baked AO/dust in ORM map).
- **Budget & packaging targets (`src/world/treasury/spec.ts` `TREASURY_BUDGET`):**
  - Unit ceilings: `unitMaxTriangles = 35,000` (existing `treasury.glb` uses `6,938` tris; procedural interactive/prop meshes use `~12,000` tris -> **target `6,000–12,000` triangles** for the fallen gold statue GLB so total room triangles stay well under `35,000`).
  - Draw calls: **1 mesh / 1 material** (single packed PBR set: `albedo`, `normal`, `orm` at `1024×1024` or `2048×2048`, `<= 4 MB` VRAM to keep unit well under `unitMaxTextureMb = 32`).
  - Output path suggestion: `public/assets/pillars_treasury/treasury_statue.glb` + `manifest.json` + `ASSETS.md` / `CREDITS.md` entry, hiding `treasury_toppled_statue` stand-in only when the asset loads.
