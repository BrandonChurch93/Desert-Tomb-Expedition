# Round 14 — Combined Treasury Figure Trial (R13B Head/Neck Pose + Post-Pose R13A Shoulder Seam Split)

Trial only; nothing merged to `main`. R12 (`6bcda1e0` / `87c65f4a`) and both isolated R13 alternatives (`53439bf9` / `152f08d4`) remain untouched.

## Verified References & Branches
- `S05.png` sha256: `12e265ee3aa920b6f2beb6c162be66a9c7701579450b0d3688117ed499661ef6` (verified match)
- `04-LOOK.md` sha256: `5c907eba7d0c23d9d2979b288846eebf551dc34a8332a8c7661dd5395cc8c96d` (verified match)
- Base `origin/main` control: `345f4aa1` (unchanged room geometry, cloth maps, shaders, lighting, and installed figure)
- Source art branch/commit: `agent/treasury-figure-r14-art` (`423c4cb9a2b7f03aefcb6d0548caee88b905bb7d`) — `pipeline/blender/treasury/build_treasury_figure_r14.py`
- Smallest installable non-bpy port branch/commit: `agent/treasury-figure-r14-port` (`49fa36682a6474f91be23096b75086c63abd2473`) — pure 2-file GLB diff (`public/assets/pillars_treasury/treasury_fallen_figure.glb` + `treasury_fallen_figure_rough.glb`), `npx vitest run treasury` 6/6 files, 35/35 tests passed

## What Was Combined
- **Head/neck pose (from R13B)**: `neck01` `(-1.0°, -2.0°, +2.0°)` and `head` `(-1.5°, -3.0°, +3.0°)` applied cleanly to the un-decimated source rig before world placement.
- **Post-pose left-shoulder seam split (from R13A)**: After applying the head/neck pose, world placement, and 13k decimation, sharp fold edges (`> 65°` dihedral angle) inside the post-pose left-shoulder rim region (`x > 9.55, -2.60 <= y <= -2.28`) were computed dynamically (`59` edges) and split — no vertex indices assumed to survive.
- **No other changes**: Zero new room geometry, cloth maps, lighting, camera/exposure, or separate-vessel work.

## Live Game Verification (1.65 m Eye Height, Installed Main Control)
- **Identical exposure/camera**: Background left-wall reference mean luminance is `119.695` across all 7 captures (`installed_rough`, `installed_film`, `r12_rough`, `r13a_rough`, `r13b_rough`, `r14_rough`, `r14_film`).
- **Contacts & clearances (R14 rough / film)**:
  - Right foot floor gap: `0.080 mm` | Left foot floor gap: `1.771 mm` (no floating heel; `19` live sole verts `<= 3 mm`)
  - Back shoulder wall gap: `0.080 mm` (no floating shoulder; `14` live wall verts `<= 3 mm`)
  - Crown top-10cm wall clearance: `10.701 cm` (rough) / `10.999 cm` (film)
  - Nearest chariot wheel vertex clearance: `13.798 cm` (vs `3.938 cm` on Installed; zero wheel overlap)
  - BVH room-shell overlaps: `0`
- **Bounding path**: R14 world AABB `[9.1697, -3.4999, -42.2499]` to `[10.0772, -2.0383, -41.5431]`; nearest point on the `1.65 m` walk path `evalPath(u)` (`ez = -40.16..-40.72`) is `0.823 m` in Z (`0.986 m` in 2D XZ) clear of the figure.
- **Chest pickup**: Live `interactLive` verified `none` (`30,950` tris) -> `pry_treasury_chest` (`open=true`, `30,950` tris) -> `take_treasury_jewel` (`taken=true`, `28,890` tris).
- **Budgets (rough tier)**: `12,999` figure tris, `30,950` loaded room tris (`+4,050` headroom vs `35,000`), `19` batches, `18` images, `9,437,184` base texture bytes (identical to Installed).
- **Left-shoulder seam dark pixels (`shoulder_rgb0` on `collar_detail`)**: `installed_rough = 17`, `r12_rough = 146`, `r13b_rough = 162`, `r13a_rough = 0`, `r14_rough = 1` (99.4% reduction vs R13B; zero visible seam), `r14_film = 0`.

## File Lists, Byte Sizes & SHA-256 Hashes

### Models (GLB)
- `out/work/treasury_figure_r14/trials/treasury_fallen_figure_r14_film.glb` (R14 Combined film GLB): `1166528` bytes | sha256 `7a13565537f996cc092cd2f25ed0d7a648190480f6f32c7462210ade98e1cd4d`
- `out/work/treasury_figure_r14/trials/treasury_fallen_figure_r14_rough_13k.glb` (R14 Combined rough 13k GLB): `545064` bytes | sha256 `148c81f94aba91bb8e20e66358077d6c60b8e766f9b1be1632a5e357a1d418fa`
- `public/assets/pillars_treasury/treasury_fallen_figure.glb` (Installed main film GLB (control)): `1136996` bytes | sha256 `4e72a8ec0d697201b0fb9f6f7370dc905db89609044db2bcd186e4b922031f11`
- `public/assets/pillars_treasury/treasury_fallen_figure_rough.glb` (Installed main rough GLB (control)): `549336` bytes | sha256 `1fb4eb680c9ea9082b14d9392d61357dc0afb806c35ec804d55cdd0347b70b5a`

### Proof Plates & Silent Matched Walk
- `proofs/treasury_figure_r14/r14_plate1_walk_comparison.png` (Plate 1 (1.65 m walk comparison)): `758133` bytes | sha256 `7dd4b15a3b3851c01161add31f77736671d4cd5e59b54e5c5bb1f706979174b4`
- `proofs/treasury_figure_r14/r14_plate2_detail_and_film.png` (Plate 2 (collar detail + film/rough)): `916604` bytes | sha256 `74908ddab59135096c24455f7a0a62a2b68ec504067253dc7bd80340f2974c61`
- `proofs/treasury_figure_r14/r14_matched_walk_installed_vs_r14.mp4` (Silent matched walk MP4 (Installed vs R14)): `1055457` bytes | sha256 `ece0e82e59a247864a0cc1c5e516a66448777a974d311d8ce1846504eca4b9a6`

### Raw Live Renders (`out/work/treasury_figure_r14/live_renders/`)
- `installed_film-approach.png`: `797014` bytes | sha256 `da4a8206522dc7c6e000dc42f1c3a11d992bef650fa44be5e78c51ba3682de18`
- `installed_film-collar_detail.png`: `548435` bytes | sha256 `977a753b75368bca696757e42246ff842ce1d9cb4fdd6dc954beea26ff410275`
- `installed_film-lookback.png`: `702467` bytes | sha256 `eae9dec176eeeed81b938a32dd2493cc4e580dc7384fd7499065a19e889a2c9d`
- `installed_film-pass.png`: `795477` bytes | sha256 `17774fd4041b8063cf54d1f929ca23584601f165ca99f581e7e0b555e62db5cc`
- `installed_rough-approach.png`: `795678` bytes | sha256 `c9f149f281629a2655118a954be533143d6d7d02e25a8a3172d34fbb14187da1`
- `installed_rough-collar_detail.png`: `540202` bytes | sha256 `d9ac081f2c5c992e0b7d3a5a478cb94e0ea8b6dcee589e15cb2ed55b666bc0ce`
- `installed_rough-lookback.png`: `701063` bytes | sha256 `9b24c55d27584a0db84681ae9a8e98b68a52afcc1717648623f01bdb6d3f37f4`
- `installed_rough-pass.png`: `792586` bytes | sha256 `a306a731faaf0e233897bb1b3b5065a5e0e8250a0c358b6ef65c12050b3e0348`
- `r14_film-approach.png`: `795069` bytes | sha256 `c3339070576c4ac2a4bb7f48d6c7ef8a21857e52d94d67509de2ec34ac8560d4`
- `r14_film-collar_detail.png`: `570769` bytes | sha256 `0ac0ea5a3a63c15f6c21cf068ec9cba2a684beea987ad8e3e5cf14436827ebcc`
- `r14_film-lookback.png`: `704641` bytes | sha256 `24ce8f2c6a87756e4948f5b235914ea289b3a4641c4b69db14cf1b49edff31b0`
- `r14_film-pass.png`: `794728` bytes | sha256 `e59c0db3497d73af3b7d600db642a43ef743f2718eaaf683b3bd904ffb8ec677`
- `r14_rough-approach.png`: `792750` bytes | sha256 `9ba2928c41cac6442f000d10835403cd795f6743106f80065ce1fc361647d8de`
- `r14_rough-collar_detail.png`: `559773` bytes | sha256 `8dd11ec6ea73749ae68835a64a588fbd028f9f694632a90f12201a00d1e4befd`
- `r14_rough-lookback.png`: `701991` bytes | sha256 `fa4924d92a60f2fb825ebf095866febe8525f75736fe3091af1cb9611018d966`
- `r14_rough-pass.png`: `790141` bytes | sha256 `c794b90656cf4aba7d9f4e7cfadf3ae63db1936e57accfe7dc1c18fbd42d0d2f`

## Repeatable Comparison Recipe (Non-bpy)
1. Check out `origin/main` (`345f4aa1`) or `agent/treasury-figure-r14-proofs`.
2. Obtain the two R14 GLBs from `agent/treasury-figure-r14-port` (`49fa36682a6474f91be23096b75086c63abd2473`) or rebuild them from `agent/treasury-figure-r14-art` (`423c4cb9a2b7f03aefcb6d0548caee88b905bb7d`) with:
   `.tools/blender-4.5.17-linux-x64/blender --background --python pipeline/blender/treasury/build_treasury_figure_r14.py`
3. Run the bundled headless Three.js/Playwright live-game capture (exact `1.65 m` eye height `FLOOR_Y + 1.65 = -1.85 m`, identical torch/camera/FOV, chest pickup, and 48 matched walk frames):
   `node proofs/treasury_figure_r14/capture_r14_live.mjs`
4. Encode the silent side-by-side matched walk (Installed rough left, R14 rough right, unmarked, `-an`):
   `ffmpeg -y -framerate 12 -i out/work/treasury_figure_r14/walk_frames/installed_rough_%03d.png -framerate 12 -i out/work/treasury_figure_r14/walk_frames/r14_rough_%03d.png -filter_complex "[0:v]scale=640:360[l];[1:v]scale=640:360[r];[l][r]hstack=inputs=2[v]" -map "[v]" -an -c:v libx264 -pix_fmt yuv420p -crf 20 -movflags +faststart r14_matched_walk_installed_vs_r14.mp4`
5. Verify treasury unit & drop-in tests on the port branch: `npx vitest run treasury`.
