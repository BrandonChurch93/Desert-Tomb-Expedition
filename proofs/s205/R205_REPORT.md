# Status 205 — Gallery of Kings Far-Bay `king4_left8` Carried-Torch Audit & Localized Finish Correction

- **Target identified**: `gallery_built_king4_left8` (`sourceId: 'king4'`, twin-plumed crown with lotus scepters and geometric kilt), slot `left_8`, bay 8 on the left (`x = -3.85`, `z = -99.9`, plinth top `y = -2.800 m`, world bounds `min: [-4.088, -2.8, -100.381]`, `max: [-3.317, 0.7, -99.419]`, Area 7 `world/layout.json` bounds `[-4.4, -3.5, -104.5]` to `[4.4, 3.0, -70.2]`).
- **Capture methodology (explicitly distinguished)**:
  - **Simulated camera + posed/mounted carried Hero Torch** (`engine.setHandsMounted(true, phaseS)` + `engine.setCamera(...)` + `engine.drawLive(true)` in real Chromium WebGL renderer, `roomCullingEnabled = true`, default room lights unchanged).
  - **NOT actual desktop input** (no live mouse/keyboard walk loop).
  - **Pose 1 (matched before/after)**: `[-0.55, -1.85, -97.30] -> [-3.85, -1.35, -99.90]`, `vfov = 55`, `phaseS = 0`.
  - **Pose 2 (2-pose carried-torch sweep witness)**: `[-1.15, -1.85, -98.35] -> [-3.85, -1.20, -99.90]`, `vfov = 55`, `phaseS = 0.35`.
- **Localized change (`src/world/gallery/kings/surface.ts` only)**:
  - Added dedicated `left_8` entry in `KING_TUNE_BY_SLOT`: `{ exposure: 0.38, enamelSaturation: 1.45, enamelGain: 0.78, enamelRoughnessCap: 0.42, contrast: 1.38, blueLift: 0.5, saturation: 1.28 }`.
  - Zero changes to global/aisle lighting, camera, near-bay `left_4` (`king4`), `left_6` (`king5_left6`), or retained Status 203/204 captures.
- **Verification**: `tsc --noEmit` (0 errors); `src/world/gallery/kings/surface.test.ts` (10/10 pass).
- **Observed**: Under the carried Hero Torch sweep, `king4_left8` shifts from blown-out chalky pale cream-tan (`KING_TUNE_DEFAULT`) to burnished antique bronze-gold matching the flanking gilded pillars, with deep obsidian/carnelian collar and kilt inlays and controlled specular roll-off across both sweep poses.
- **Unknown / Limits**: Live desktop keyboard/mouse walk input was not driven; lighting of the far wall torches on pillars 6–9 was not toggled (room lights held constant per brief).
