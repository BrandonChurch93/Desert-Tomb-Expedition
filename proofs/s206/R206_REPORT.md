# Status 206 — Moving-Light Review of `king4_left8` (Bay 8 Left, Twin-Plumed King)

- **Retained candidate reviewed**: `c0146eedcbf69afc0f45d0b7630f6041e236f7ef` (`left_8` tune in `src/world/gallery/kings/surface.ts`: `{ exposure: 0.38, enamelSaturation: 1.45, enamelGain: 0.78, enamelRoughnessCap: 0.42, contrast: 1.38, blueLift: 0.5, saturation: 1.28 }`) vs original `956ece478e802c6328d4c6337a8656b2f5d813e7` (`KING_TUNE_DEFAULT`).
- **Capture methodology (explicitly distinguished)**:
  - **Controlled moving camera + mounted carried Hero Torch trial** (`engine.setHandsMounted(true, phaseS)` + `engine.setCamera(...)` + `engine.drawLive(true)` in Chromium WebGL, `roomCullingEnabled = true`, default room lights unchanged). **NOT live desktop keyboard/mouse input.**
  - Player walks at ordinary standing height (`y = -1.85 m` + `0.025 m` walking head-bob) along `x = -1.45` from `z = -97.60` to `z = -101.20` over 36 frames (12 fps, 3.0 s), tracking `king4_left8`'s face at `[-3.85, -0.35, -99.90]` (`vfov = 55`).
  - Does NOT repeat Status 205's posed views (`[-0.55, -1.85, -97.30]` / `[-1.15, -1.85, -98.35]`).
- **Deliverables**:
  - `proofs/s206/s206_king4_left8_orig_crossing.png` — matched frame 18/36 (`[-1.45, -1.85, -99.45]`, `phaseS = 1.50`), original `KING_TUNE_DEFAULT` as torch crosses face.
  - `proofs/s206/s206_king4_left8_bronze_crossing.png` — matched frame 18/36, retained bronze `c0146eed` as torch crosses face.
  - `proofs/s206/s206_king4_left8_bronze_pass.mp4` — silent 3.0 s (`36` frames @ 12 fps, `960x540`, H.264, no audio) moving-pass preview on retained bronze `c0146eed`.
  - `proofs/s206/s206_gallery_look_standing.png` — new unmarked canonical standing `gallery.look` frame (`PHASE3_GALLERY_CAMERAS['gallery.look']`) confirming zero collateral change to LOOK / S08 or neighboring kings.
- **Observed**: As the carried torch crosses `king4_left8`'s face, original `KING_TUNE_DEFAULT` bleaches the face, shoulders, and twin plumes into flat chalky cream-tan, whereas retained bronze `c0146eed` holds burnished antique bronze-gold with crisp warm facial highlights, dark recessed brow/cheek shadows, rich obsidian/carnelian collar/kilt inlays, and continuity with the flanking gold pillars. Canonical `gallery.look` remains unchanged.
- **Limits / Unknown**: Controlled scripted camera/torch pass rather than live desktop input; far wall torches on pillars 6–9 left in their default unlit state.
