final

Branch: `agent/still-fresh` (merged `origin/main` `5696ca38` at `a4667ec0`; head pushed at `8a6e1874`).
All rows stay `stand-in`. No unit builder folder was touched except the three files explicitly ruled in Task 94 (`src/world/gallery/architecture/loader.ts`, `src/world/gallery/lighting.ts`, `src/world/gallery/kings/loader.ts`).

---

## Task 93 — Lightness mends for the six fitted views (one commit per view, furthest first)

Each attached pair is unmarked 2720x1530 (top: key beside BEFORE; bottom: key beside AFTER). All measurements are `tools/look-meas.mjs` (L* mean, C* mean, diff = still - picture) across the four standard boxes (`whole`, `top_quarter`, `middle_half`, `bottom_quarter`).

### 1. `escape.s13b.fit` — commit `149ac5db` (mends BOTH the walk outside during escape AND the view)
- Changed:
  - `src/world/exterior/horizonLoader.ts` lines 16–95: added `NIGHT_EXTERIOR_ATMOSPHERE_SPEC` and `applyNightExteriorAtmosphere` (cool night sky/fog `0x080d18`, `FogExp2` density `0.011`).
  - `src/world/escape/spec.ts` lines 199–211: cool moonlight threshold (`0x9eb8de` / `0xb8cceb`, `maxIntensity: 0.25`).
  - `src/world/escape/index.ts` lines 313–320: dimmed `daylightShaftOuter`/`Core` opacity to `0.05`/`0.09`.
  - `src/scenes/blockout.ts` lines 710–766: added `'night'` lighting mode (`hemi 0.08 #182848/#090d16`, `sun 0.0`).
  - `src/core/engine.ts`: `syncBlockoutVisuals` switches to `'night'` + `applyNightExteriorAtmosphere` when `outside && escapeActive` (mending the walk itself), and `escape.s13b.fit` uses it.
- Lightness & chroma (key | BEFORE -> AFTER):
  - `whole`: key L=14.52 C=9.14 | BEFORE L=69.60 C=35.46 (dL=+55.08, dC=+26.32) -> AFTER L=14.00 C=7.22 (dL=-0.52, dC=-1.92)
  - `top_quarter`: key L=8.99 C=9.52 | BEFORE L=73.86 C=33.85 (dL=+64.87, dC=+24.33) -> AFTER L=3.56 C=12.39 (dL=-5.44, dC=+2.86)
  - `middle_half`: key L=16.67 C=9.99 | BEFORE L=69.30 C=36.55 (dL=+52.63, dC=+26.56) -> AFTER L=12.34 C=4.57 (dL=-4.32, dC=-5.42)
  - `bottom_quarter`: key L=15.75 C=7.08 | BEFORE L=65.92 C=34.90 (dL=+50.17, dC=+27.82) -> AFTER L=27.76 C=7.37 (dL=+12.01, dC=+0.29)
- Stills (sha256 in place):
  - AFTER still `out/work/stills/t93-s13b-after.png`: `e22c655d0868e11db36a2c9505ea1f3abfdddc2779658b66e49224545c6ec1f7`
  - Pair `out/work/t93-pairs/t93-01-escape.s13b.fit.pair.2720x1530.png`: `2e53c8332bb9fc0c9e5287a6190b4e247a34debc19bff71cfe7648578725b9ac` (attached)

### 2. `escape.s13a.fit` — commit `2d7ac1af` (mends BOTH the walk outside during escape AND the view)
- Changed:
  - `src/core/engine.ts`: wired `escape.s13a.fit` through the walk's outside night escape state (`syncBlockoutVisuals()`).
- Lightness & chroma (key | BEFORE -> AFTER):
  - `whole`: key L=16.34 C=6.44 | BEFORE L=60.54 C=40.84 (dL=+44.20, dC=+34.40) -> AFTER L=17.94 C=11.29 (dL=+1.59, dC=+4.85)
  - `top_quarter`: key L=11.94 C=6.23 | BEFORE L=55.10 C=38.98 (dL=+43.16, dC=+32.75) -> AFTER L=11.25 C=5.26 (dL=-0.70, dC=-0.97)
  - `middle_half`: key L=16.11 C=5.68 | BEFORE L=64.25 C=39.01 (dL=+48.14, dC=+33.33) -> AFTER L=17.75 C=10.14 (dL=+1.64, dC=+4.46)
  - `bottom_quarter`: key L=21.22 C=8.17 | BEFORE L=58.56 C=46.37 (dL=+37.34, dC=+38.20) -> AFTER L=25.00 C=19.63 (dL=+3.78, dC=+11.46)
- Stills (sha256 in place):
  - AFTER still `out/work/stills/t93-s13a-after.png`: `9eecc1534626d5cf098b17eecde7867166c6b334497ab16c56613a8b1e570d86`
  - Pair `out/work/t93-pairs/t93-02-escape.s13a.fit.pair.2720x1530.png`: `0f96b07c2f267c5e27f47f965c331a5c1d11a0a093a6e771f74c88823ade6554` (attached)

### 3. `front.fit` — commit `3b44035e` (mends BOTH the walk at Area 2 AND the view)
- Changed:
  - `src/scenes/blockout.ts` lines 710–778: added `'front_sunset'` lighting mode (`hemi 0.18 #2a3f66/#160f0b`, `sun 1.35 #ff9b42` at 24 deg elev, -38 deg azim targeting `[0, 1.5, 4]`).
  - `src/core/engine.ts`: `syncBlockoutVisuals` applies `'front_sunset'`, `bg 0x211612`, `FogExp2(0x211612, 0.012)`, `exposure 0.85` when `outside && !escapeActive && areaId === '2'` (mending the walk itself); `setPhase4View('front.test')` sets walker to `camSpec.p` and calls `syncBlockoutVisuals()`.
- Lightness & chroma (key | BEFORE -> AFTER):
  - `whole`: key L=21.98 C=15.17 | BEFORE L=63.96 C=44.75 (dL=+41.99, dC=+29.58) -> AFTER L=18.33 C=35.88 (dL=-3.65, dC=+20.72)
  - `top_quarter`: key L=25.57 C=16.00 | BEFORE L=59.90 C=42.66 (dL=+34.33, dC=+26.66) -> AFTER L=18.77 C=36.69 (dL=-6.80, dC=+20.69)
  - `middle_half`: key L=24.30 C=17.00 | BEFORE L=67.83 C=42.82 (dL=+43.53, dC=+25.81) -> AFTER L=19.66 C=36.81 (dL=-4.64, dC=+19.81)
  - `bottom_quarter`: key L=13.72 C=10.65 | BEFORE L=60.29 C=50.71 (dL=+46.57, dC=+40.07) -> AFTER L=15.22 C=33.22 (dL=+1.50, dC=+22.57)
- Stills (sha256 in place):
  - AFTER still `out/work/stills/t93-front-after.png`: `c5c9ffb05c2fff14bb1d74e02d4a68cdc70924bd94b26a40c10e6b72adbd2c15`
  - Pair `out/work/t93-pairs/t93-03-front.fit.pair.2720x1530.png`: `83b12196da538b8b4f34f5fd27d6b2471232b4bd7f884af36b565796a8b01c81` (attached)

### 4. `escape.s12.fit` — commit `9f85f061` (view-only: `src/world/gallery/` untouched per folder rule)
- Changed:
  - `src/core/engine.ts` lines 2205–2228: lit all 16 gallery wall torches + key-room torches, set `scorpionDefeated = true` (removes resting scorpion claw from foreground), enabled carried torch (`intensity 5.5, distance 18.0`), set warm escape haze `FogExp2(0x1f140a, 0.014)` and `exposure 1.25`. Upper ceiling remains dark because `src/world/gallery/` baked ceiling lighting only covers the near look torches and was not modified.
- Lightness & chroma (key | BEFORE -> AFTER):
  - `whole`: key L=37.32 C=28.90 | BEFORE L=15.68 C=15.43 (dL=-21.64, dC=-13.47) -> AFTER L=20.46 C=25.64 (dL=-16.86, dC=-3.26)
  - `top_quarter`: key L=31.65 C=24.85 | BEFORE L=0.12 C=0.13 (dL=-31.53, dC=-24.72) -> AFTER L=0.20 C=0.24 (dL=-31.45, dC=-24.61)
  - `middle_half`: key L=41.62 C=32.25 | BEFORE L=13.12 C=12.98 (dL=-28.50, dC=-19.27) -> AFTER L=16.17 C=19.93 (dL=-25.45, dC=-12.32)
  - `bottom_quarter`: key L=34.40 C=26.25 | BEFORE L=36.41 C=35.68 (dL=+2.01, dC=+9.42) -> AFTER L=49.37 C=62.56 (dL=+14.97, dC=+36.31)
- Stills (sha256 in place):
  - AFTER still `out/work/stills/t93-s12-after.png`: `6761ae8295e803275237fe34cc60a857403cbd6727b22d1a803c6925950f6f15`
  - Pair `out/work/t93-pairs/t93-04-escape.s12.fit.pair.2720x1530.png`: `8e1a7f61082ba53dedafa2d0f880d3c81a89f4d1960edc7a3293ae9d6ec94e91` (attached)

### 5. `mask.fit` — commit `d0652efe` (mends BOTH the walk in the burial chamber AND the view)
- Changed:
  - `src/world/burial/spec.ts` lines 137–175: raised `BURIAL_FIRE_LIGHTS` above the sarcophagus rim to represent gold-wall / smoke bounce (`y=-1.65` back `baseIntensity 10.5`, `y=-1.95` trough `baseIntensity 8.5`, `decay 1.5`, warm amber `0xffc078`/`0xffb464`).
  - `src/core/engine.ts` lines 1811–1814: switched `setBurialTestView` from cold blue haze (`0x07090f, 0.016`) to `config/look.json`'s warm burial haze (`0x140d09, 0.012`).
- Lightness & chroma (key | BEFORE -> AFTER):
  - `whole`: key L=37.10 C=17.56 | BEFORE L=17.78 C=19.55 (dL=-19.33, dC=+1.99) -> AFTER L=36.97 C=36.93 (dL=-0.13, dC=+19.37)
  - `top_quarter`: key L=44.38 C=21.20 | BEFORE L=21.68 C=22.11 (dL=-22.70, dC=+0.91) -> AFTER L=31.20 C=31.71 (dL=-13.18, dC=+10.51)
  - `middle_half`: key L=36.93 C=17.27 | BEFORE L=21.50 C=25.27 (dL=-15.42, dC=+8.00) -> AFTER L=46.02 C=43.86 (dL=+9.09, dC=+26.58)
  - `bottom_quarter`: key L=30.15 C=14.47 | BEFORE L=6.40 C=5.52 (dL=-23.75, dC=-8.95) -> AFTER L=24.62 C=28.30 (dL=-5.53, dC=+13.82)
- Stills (sha256 in place):
  - AFTER still `out/work/stills/t93-mask-after.png`: `add6a7f10e5084a4f727810b75b89a1068fb9b8456f03a064262aa403fc5a69a`
  - Pair `out/work/t93-pairs/t93-05-mask.fit.pair.2720x1530.png`: `919f8c2a67ec2d3e3fb7d949fb2dcc1963465cca83c33db15869a0908aeac5cd` (attached)

### 6. `pillars.fit` — commit `0bfff6cb` (mends BOTH the walk in Hall of Pillars AND the view)
- Changed:
  - `src/world/pillars/spec.ts` lines 284–303: lifted `PILLARS_LIGHTING.roofShaft` (`dayIntensity 3.4 -> 14.0`, `distance 18 -> 28`, `decay 1.6 -> 1.3`) and `troughBaseIntensity` (`4.6 -> 6.2`, `distance 16 -> 18`, `decay 2.0 -> 1.6`).
  - `src/core/engine.ts` lines 2189–2194: stopped `pillars.fit` from inheriting `gallery.look`'s `FogExp2(0x020203, 0.05)`; applied `config/look.json` pillars haze (`FogExp2(0x0c0e14, 0.014)`) and `exposure 1.02`.
- Lightness & chroma (key | BEFORE -> AFTER):
  - `whole`: key L=35.32 C=20.49 | BEFORE L=19.44 C=27.96 (dL=-15.87, dC=+7.47) -> AFTER L=32.19 C=39.78 (dL=-3.13, dC=+19.29)
  - `top_quarter`: key L=30.33 C=14.13 | BEFORE L=12.59 C=17.37 (dL=-17.74, dC=+3.24) -> AFTER L=27.49 C=29.08 (dL=-2.84, dC=+14.96)
  - `middle_half`: key L=36.16 C=23.97 | BEFORE L=20.54 C=28.56 (dL=-15.62, dC=+4.58) -> AFTER L=34.01 C=43.33 (dL=-2.15, dC=+19.36)
  - `bottom_quarter`: key L=38.63 C=19.91 | BEFORE L=24.13 C=37.38 (dL=-14.50, dC=+17.47) -> AFTER L=33.26 C=43.39 (dL=-5.37, dC=+23.48)
- Stills (sha256 in place):
  - AFTER still `out/work/stills/t93-pillars-after.png`: `de91e045d9c15945118be5b6d9e8aeed009aa0c5625746e9bcac26c31ab6876f`
  - Pair `out/work/t93-pairs/t93-06-pillars.fit.pair.2720x1530.png`: `fa370534421e1cee87a39731b6664dac474d86b7e9faa378fa0385f9aac7c78d` (attached)

---

## Task 94 — The red gate (`tools/still-fresh.test.mjs`)

- Plain conclusion: **Neither change ended the drift.** Both the ~32–34 pixel cluster and the 1-pixel drift still recur intermittently across fresh sessions with both mends in place.
- Mend 1 (`e2d5fb8a`): `src/world/gallery/architecture/loader.ts` lines 539–544 & 676–683 only — returned each mesh from `Promise.all` and added them to `meshes` and `group` in fixed `[...byPart.entries()]` order after all loads finish.
  - `still-fresh.test.mjs` alone: Run 1 = **34** differing pixels (`exit=1`), Run 2 = **0** differing pixels (`exit=0`). Because Run 1 still drifted by 34 pixels, we proceeded directly to Mend 2 rather than burning time on runs 3–12 of Mend 1 alone.
- Mend 2 (`4e808fa9`): applied `parts/gallery-env-order.patch`'s two hunks only — `src/world/gallery/lighting.ts` lines 606–635 (split per-gold cubemap capture from `applyEnv` assignment) and `src/world/gallery/kings/loader.ts` lines 1148–1171 (buffer gold-target registrations and register in fixed `IN_WORK_KINGS` order; used `Parameters<GalleryEnvCapture['registerGoldTarget']>[0]` to avoid touching imports).
  - `still-fresh.test.mjs` alone (6 sequential fresh sessions completed within time budget; runs 7–12 not reached):
    - Run 1: **0** differing pixels (`exit=0`, 206.0 s)
    - Run 2: **0** differing pixels (`exit=0`, 220.2 s)
    - Run 3: **33** differing pixels (`exit=1`, 114.2 s)
    - Run 4: **0** differing pixels (`exit=0`, 213.3 s)
    - Run 5: **32** differing pixels (`exit=1`, 126.5 s)
    - Run 6: **1** differing pixel (`exit=1`, 107.6 s)
  - `npm test` (3 runs, 80 test files / 568 tests):
    - Run 1: `still-fresh.test.mjs` **0** differing pixels (PASS, 451.1 s; 80/80 files, 568/568 tests passed; `npm test` exit=1 on worker teardown)
    - Run 2: `still-fresh.test.mjs` **1** differing pixel (FAIL at line 42, 210.7 s; 79/80 files, 567/568 tests passed; exit=1)
    - Run 3: `still-fresh.test.mjs` **0** differing pixels (PASS, 395.2 s; 80/80 files, 568/568 tests passed; exit=1 on worker teardown)

---

## Task 95 — Hide floating prompts in still views, keep them in the walk

- Commit `8a6e1874`:
  - `src/core/engine.ts` lines 74–94, 346, 1906–2047, 2188–2190, 2593–2595: added `shouldHidePromptsForStill(view)` (hides for every still view except `msg-bright` and `msg-dark`) and `withStillPromptsHidden(this.blockout?.messagesGroup, this.suppressPromptsForStill, ...)` around `drawBlockoutFrame`, restoring `messagesGroup.visible` in `finally`. Because `msg_prybar_take` lives in `this.blockout.messagesGroup`, this hides it during all non-message stills (including `Engine.setCampLookView` once merged from `agent/camp-look`) while leaving live walk draws untouched.
  - `src/core/still-prompts.test.ts` lines 1–63: 5 unit tests covering `camp.walk.crate`, `msg-bright`/`msg-dark`, hiding `msg_prybar_take` during still draw and restoring after (including on throw), and leaving live walk prompts visible.

---

## Gates on `agent/still-fresh` (`8a6e1874`)

- `npm run typecheck`: exit 0
- `npx vitest run src/core/still-prompts.test.ts`: exit 0 (5/5 passed)
- `npm run build`: exit 0 (`dist/` code `ba1e8f93d012`)
- `npm run dist-check`: exit 0 (PASS, 378 files, 0 forbidden strings, 0 disallowed hosts)
- `npm test` (3 runs): Run 1 (568/568 tests passed, `still-fresh` 0 diff, exit 1), Run 2 (567/568 passed, `still-fresh` 1 diff, exit 1), Run 3 (568/568 passed, `still-fresh` 0 diff, exit 1).

## Not reached

- Task 94: runs 3–12 of `still-fresh` alone and 3 `npm test` runs on Mend 1 alone (stopped after Run 1 confirmed 34 differing pixels); runs 7–12 of `still-fresh` alone on Mend 1 + Mend 2 (stopped after Run 6 to complete all 3 `npm test` runs before the 120-minute limit).
- Task 96 (`agent/still-fresh-join`, "if time remains"): not reached within the 120-minute limit.
