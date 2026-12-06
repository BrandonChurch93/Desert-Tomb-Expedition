# Burial Mask R1 — Discovery, Lid Opening, Taking & Inlay Material Refinement

## Immutable Branch & Commit Map

- Base `origin/main` at branch creation: `056d9a4e` (baseline capture built against `origin/main` `fc16811d`, dist codeHash `bc5e603732ad`; `public/assets/burial/mask/*` unchanged between `fc16811d` and `056d9a4e`).
- Art branch (repeatable refinement script only; **not** for merge to `main`):
  - `agent/burial-mask-r1-art` @ `14561ecff56c272622bf975615c17b4f2340523c`
  - `pipeline/blender/mask/refine_mask_inlay_maps.py` (7,252 B)
- Port branch (mask-only material maps + `manifest.json`; `mask.glb` untouched):
  - `agent/burial-mask-r1-port` @ `76279def8950e8605ec69c443571b613bb0942f6`
  - `public/assets/burial/mask/mask_albedo.png` (3,019,848 B)
  - `public/assets/burial/mask/mask_normal.png` (2,788,722 B)
  - `public/assets/burial/mask/mask_orm.png` (2,603,807 B)
  - `public/assets/burial/mask/manifest.json` (`totalBytes`: 9,058,797 B < 10,485,760 B budget)
  - `public/assets/burial/mask/mask.glb` untouched (646,420 B, 18,338 tris, 1 draw call, 0 embedded images, 0 emissive)
- Proofs branch: `agent/burial-mask-r1-proofs` (this commit)
  - `proofs/burial_mask_r1/REPORT.md`
  - `proofs/burial_mask_r1/plate_01_closeup_and_tiers.png`
  - `proofs/burial_mask_r1/plate_02_moving_pass.png`
  - `proofs/burial_mask_r1/plate_03_real_walk_and_room_eye.png`
  - `proofs/burial_mask_r1/burial_milestones.json`
  - `proofs/burial_mask_r1/burial_mask_manifest.json`
- Retained Treasury branches (unchanged):
  - `agent/treasury-figure-r15-art` (`45c177204b105661ce3dc1925fe31ba5ffbd844f` — archived lower hem)
  - `agent/treasury-figure-r15-proofs` (`f58603f235cddbc2caba02fc13fa812715a8a6b5`)
  - `agent/treasury-figure-r16-port` (`a6ee5f56d950aaaf61dafbe39126548bcb775cff`)
  - `agent/treasury-figure-r16-proofs` (`92ab7d0138fa46a64e9d4a3cc0a64bf79926e02b`)

---

## MEASURED

### 1. Volume Free Space & Expected Bytes
- `/dev/root` free space at start: `411 MiB` free (`25 GiB` total, `24 GiB` used).
- Updated mask asset bundle on `agent/burial-mask-r1-port`: `9,058,797` B (`8.64 MiB`), strictly below the `10,485,760` B (`10 MiB`) `mask.test.ts` budget (`+599,454` B over original `8,459,343` B).

### 2. Reference Verification (Bit-for-Bit SHA-256 Against Repo Originals)
- `S10.png` = `references/approved/Desert Tomb Expedition - SR2 10 Burial Chamber - 2720x1530.png`
  - SHA-256: `05bcbb30c773e383530938b451daf0611aa96e46b0db5ab9b1cf84cb6f142764` (EXACT MATCH)
- `T-F.png` = `references/approved/Desert Tomb Expedition - SR1 Anchor Mask - 2720x1530.png`
  - SHA-256: `e8fa662eae1131e116281717ea9debd2c621216736625832aa3c66822fd57c6b` (EXACT MATCH)
- `04-LOOK.md` = `kit/04-LOOK.md`
  - SHA-256: `5c907eba7d0c23d9d2979b288846eebf551dc34a8332a8c7661dd5395cc8c96d` (EXACT MATCH)

### 3. Production Walk & Visibility Baseline (`seed = 1922`, 60 Hz, Unchanged Eye)
- Burial chamber milestones from `burial_milestones.json`:
  - `t = 19622`: `burial_lit`
  - `t = 20247`: `burial_unlocked`
  - `t = 20594`: `burial_lid_open` (`sarcophagusLidOpenProgress` slides `0.01 -> 1.00`)
  - `t = 20996`: `escape_burial_start` (`maskLifted: true`)
- Sampled real-walk beats (Original vs Trial B):
  - Approach (`t = 20450`, unlocked): `max_diff = 0`, `px_gt5 = 0`
  - Lid Opening (`t = 20750`, `lid = 0.45`): `max_diff = 0`, `px_gt5 = 0`
  - Pickup (`t = 20994`, `lid = 1.00`, `maskLifted = false`): `max_diff = 0`, `px_gt5 = 0`
  - After Taking (`t = 21030`, `maskLifted = true`): `max_diff = 0`, `px_gt5 = 0`
- Why the unchanged autopilot eye shows `0` pixels of the resting mask: during ticks `20450..21030`, the walker stands at `[-1.312, -1.35, -110.25..-111.125]` with fixed `pitch = -0.100`, `yaw = 0..+0.627` facing the NW/N gold wall (`bestAlign.dot = 0.5235`, `58.4°` off-axis from the resting mask at `[0, -2.475, -111.188]`).
- `S11` pass camera (`x = +0.15..+0.35`): the slid sarcophagus lid (`+x` half) occludes the mask from the `+x` side, whereas the open `-x` half (`burial.mask.close` at `[-0.34, -2.02, -110.93]` and our matched 3-beat moving pass along `x = -0.42 -> -0.34`) has an unobstructed line of sight to the resting mask.

### 4. Isolated Defect & Trial Comparison
- Biggest visible defect in `burial.mask.close` vs `T-F.png` and `04-LOOK.md`: under the unchanged `2250 K` firelight, the collar turquoise inlays read as garish neon traffic-light green, carnelian inlays read as flat plastic stop-sign red, lapis headdress tiles collapse into muddy charcoal-brown, and stone inlays lack recessed gold cloison bezel AO/bevel depth.
- Trial A (failed take, rejected): over-bright painted cyan/blue/red with overly glossy roughness (`0.16`), visually pasted-on and violating `04-LOOK.md` restraint (shown in `plate_01_closeup_and_tiers.png`).
- Trial B (kept candidate on `agent/burial-mask-r1-port`): aged desert slate-teal turquoise with dark matrix veining, deep oxblood carnelian, restrained royal ultramarine lapis with subtle pyrite flecks separated cleanly from glossy obsidian (`roughness = 0.14`), and recessed gold cloison bezel AO + normal bevel. Face, gold metal, brow star, eyes, tassels, and `mask.glb` geometry (`18,338` tris) are 100% untouched.

### 5. Pixel-Diff & Unit Test Verification (Original vs Trial B)
- `npx vitest run src/world/burial/mask/mask.test.ts`: **7 passed (7)** (`38ms`).
- Rendered pixel diffs (`960×540`):
  - `play-close` (`rough` tier): `max_diff = 120`, `px_gt5 = 11,885`, `mean = 0.7229`
  - `film-close` (`film` tier): `max_diff = 118`, `px_gt5 = 12,228`, `mean = 0.7077` (play/film parity confirmed)
  - `play-mpass_00` (`[-0.42, -1.80, -110.50]`): `max_diff = 88`, `px_gt5 = 1,455`, `mean = 0.0510`
  - `play-mpass_05` (`[-0.38, -1.92, -110.75]`): `max_diff = 112`, `px_gt5 = 4,408`, `mean = 0.2171`
  - `play-mpass_10` (`[-0.34, -2.02, -111.00]`): `max_diff = 130`, `px_gt5 = 15,857`, `mean = 1.0044`
  - `play-room_walker` (`burial.walker`, approved room eye): `max_diff = 159`, `px_gt5 = 1`, `mean = 0.0003` (zero room spill)
  - Real walk (`approach`, `open_lid`, `pickup`, `after`): `max_diff = 0`, `px_gt5 = 0`, `mean = 0.0000` (bit-identical; zero spill onto lid, mummy, torch, camera, or room)

---

## STATED

- Lid, timing, light, carried torch, camera, mummy, collision, `mask.glb` geometry, and all other builders' work were left strictly unchanged.
- No paid calls, sound, publishing, refs edits, or Blender branch merges were performed.
- No grids, cells, numbered squares, rulers, or lines were drawn across any render; all plates are unmarked side-by-side comparisons.

---

## UNKNOWN

- How a future human-controlled or updated autopilot camera that pitches downward toward `[0, -2.475, -111.188]` during lid opening and pickup will frame the mask (not tested because camera and timing were kept strictly unchanged per brief).
- Whether the `S11` film shot camera (`x = +0.15..+0.35`) is intended to be shifted to the open `-x` side in a separate camera-scoped task (outside this mask-only unit).
