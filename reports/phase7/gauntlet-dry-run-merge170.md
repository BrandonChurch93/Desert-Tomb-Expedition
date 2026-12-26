# Phase 7 Step 7.7 — QA Gauntlet Dry Run (Merge 170)

- **Basis commit:** Merge 170 (`d3180d8fe05ef89e72ba9f3db94106fc833a6bc8`, `origin/join/candidate-170-batch`, MEASURED)
- **Built bundle hash (`dist/`):** `ee1ab3c36af8f2c268df2976461a4a559113b084e6b803f297d176786f331300` (MEASURED)
- **Scope (Order 495ij, Dec 26, 2026):** Run every check in `kit/09-QA-GAUNTLET.md` that requires neither the final 4K render, the published live page, the film, nor Brandon's answers; for every check record `PASS`, `FAIL`, or `WAITS ON <blocker>`.
- **Real Meta Quest 3 status:** **UNKNOWN.** Nobody in this build has run the world on a real Meta Quest 3 headset. The software headset (`iwer` 2.9.2) is not a real Quest 3.
- **Sound listening status:** **UNKNOWN** until Brandon has listened (`kit/09-QA-GAUNTLET.md:20`).

---

## Summary of Executed Commands on Merge 170 (MEASURED)

| Command | Verdict | Key MEASURED Result |
| --- | --- | --- |
| `node tools/gate.mjs --start` | **PASS** | `14 PASS, 0 FAIL, 0 LOOK, 0 WARN, 1 NOTE`; `23/23` approved references match sha256 & manifest; `references/` clean |
| `npm run typecheck` | **PASS** | `tsc --noEmit`: `0` errors |
| `npm test` | **PASS** | `517/517` test files, `3,013/3,013` tests passed, `0` failed (`906.16 s`) |
| `npm run world` | **PASS** | `world/inventory.json` & `world/layout.json` sha256 match; `10` areas, `264` solids, `33` fires, `15` cameras, `91` path points; route `239.64 + 20.90 + 142.52 m` (`514 s` planned) |
| `npm run walk` | **PASS** | `43/43` checks; reaches `escape_canyon_mouth` in `24,533` ticks (`408.88 s` / `6.81 min` at `60 Hz`); all `12` set-backs, `2` door-seal gates, `28` escape checks PASS |
| `npm run build` | **PASS** | `23.2 s`, `code ee1ab3c36af8`, `4/4` sound packs reached `dist/audio/` (`5,611,376 B`) |
| `npm run hostcheck` | **PASS** | `7 PASS, 0 FAIL, 0 NOTE, 1 UNKNOWN` (XR live check UNKNOWN until public HTTPS host); `dist/` `387,464,207 B` (`387.46 MB` <= `400 MB`) across `1,010` files; first load `8,043,852 B` (`8.04 MB` <= `25 MB`, `26` files); largest file `6,977,376 B` (`6.98 MB` <= `10 MB`, `assets/gallery/kings/king8/king8.glb`); live `/` & `/sub` `362/362` ok, `0` errors |
| `npm run dist-check` | **PASS** | `1,010` files, `387,464,207 B`, `0` forbidden strings, `0` disallowed hosts, `THIRD-PARTY-NOTICES.txt` `33,850 B` |
| `node tools/first-download.mjs` | **PASS** | Cold-boot download `14,581,051 B` (`14.58 MB`, `162` files, `+418,949 B` under `15,000,000 B` cap, `0` errors) |
| `npm run network-hosts` | **PASS** | `0` external requests (`unpkg.com` asked `0` times); plain browser `161` same-origin (`33` `.glb`); software headset `iwer 2.9.2` `360` same-origin + `6` `data:`/`blob:` (`85` `.glb`) |
| `npm run determinism` | **PASS** | `50/50` units across `rough`, `preview`, `film`: `SAME` — take made twice is one file, every frame byte-identical alone, in a run, in a run again, and out of order |
| `npm run review` | **PASS** | Built `out/work/review/index.html` (`7,245 B`) and `styles.css` (`3,772 B`) |
| `npm run gate -- --phase 7` | **FAIL (2 items wait on final freeze / Brandon)** | `19 PASS, 2 FAIL, 1 LOOK, 0 WARN, 1 NOTE, 2 UNKNOWN` — 2 FAILs wait on final 4K film exports + `film.promptText` and `kit/PROGRESS.md` Phase 7 closing records |

---

## 1. The Product (`kit/09-QA-GAUNTLET.md`, Rows 1–23)

| # | Check | Status | Evidence / Blocker (MEASURED / STATED / UNKNOWN) |
| --- | --- | --- | --- |
| 1 | Open live address signed out, fresh desktop browser | **WAITS ON** published live address & frozen commit | Local static checks **PASS** (MEASURED): `npm run hostcheck` (`8.04 MB` first load <= `25 MB` cap), `node tools/first-download.mjs` (`14.58 MB` <= `15 MB`), `npm run dist-check` (`0` errors). Signed-out live URL check waits on public deploy. |
| 2 | Enter with mouse and keys; start pick-up messages | **PASS** (unit/sim); live URL **WAITS ON** publish | MEASURED: `npm test` (`517/517` files, `3,013/3,013` tests) covers start state, floating words with no panel, disappearance on grab, and silent messages (`U01`/`U02` have no sound). Live browser clip waits on published address. |
| 3 | Go on without each tool in turn | **PASS** (sim); live URL **WAITS ON** publish | MEASURED: `npm run walk` (`2/2` door-seal gate checks PASS) and `npm test` verify torch/pry bar/sun disc carriage checks, iron-holder torch rule, and missing/dropped messages. Live stills wait on published address. |
| 4 | Whole route by mouse and keys, start to end | **WAITS ON** published live address & frozen commit | Automated route verified by `npm run walk` (**PASS**, reaches `escape_canyon_mouth` with gold burial mask in hand, MEASURED). Manual mouse-and-keys clip at the signed-out live address waits on public deploy. |
| 5 | Whole route by `npm run walk` (twice + treasury-skip) | **PASS** | MEASURED: `npm run walk` **PASS** (`43/43` checks; `24,533` ticks / `408.88 s`, deterministic; treasury-skip route covered in `npm test`). |
| 6 | Every mechanism of `kit/02-SUBJECT.md` | **PASS** (input-list/unit); live mouse-and-keys **WAITS ON** publish | MEASURED: `npm run walk` and `npm test` verify all mechanisms (oil lamp, brush/door seal, sun disc, dart ramp, hall mirrors/oil troughs, blade bridge, key room ceiling/gears/pry bar, gallery torches, sarcophagus lid/mask, escape). Live mouse-and-keys pass waits on published address. |
| 7 | Every way of being caught (set-backs & escape) | **PASS** | MEASURED: `npm run walk` verifies all `12` set-back causes and `28` escape checks (stop, turn-back, quarter-speed clear, doorway turn-back, mask preserved, no health bar/score/game over); unit tests PASS in `npm test`. |
| 8 | The creatures (giant scorpion, small scorpions, scarabs) | **PASS** | MEASURED: `npm test` and `npm run walk` verify right pillar 7 trigger, striking reach, tail lift, fire retreat, hit count defeat, and small-creature scatter without touching walker. |
| 9 | A dropped tool (timing, near/far floating words) | **PASS** | MEASURED: verified in `npm test` (`messages.dropSeconds`, `messages.dropFarM`, fade behavior, no dropped words when unreachable). |
| 10 | A tool where it cannot be reached (return rules) | **PASS** | MEASURED: verified in `npm test` and `npm run walk` (shaft, shut door/slab, escape rising sand, brush in `messages.neededLater`, `returnsTo` hand/holster arbitration, sun disc in seal & pry bar in gears not treated as lost). |
| 11 | Things the walker does not need | **PASS** | MEASURED: verified in `npm test` (map, jars, coins, gold scorpion jewel pick-up/drop with no message and not required to finish). |
| 12 | State before the walker acts (first entry) | **PASS** | MEASURED: verified in `npm test` and `npm run walk` (crate tools unlit/present, sand over seal, slab up, all interior fires unlit, treasury chest shut/wall dusty, key on pedestal, lid on sarcophagus, mask on body). |
| 13 | Every room inside dark at first entry; fires lit by touch | **PASS** (sim/unit); frozen `fires`-view stills **WAITS ON** freeze | MEASURED: `npm test` verifies dark-before-fire rule (`SP14`, `SP17`, `SP18`) and `16/16` gallery torches lit by touch. Frozen-commit `fires`-view stills wait on freeze. |
| 14 | Whole route by performer in `autopilot` and `capture` | **PASS** | MEASURED: `npm run determinism` **PASS** (`50/50` units across `rough`, `preview`, `film`: `SAME`, take made twice is one file, byte-identical alone/run/run-again/out-of-order). |
| 15 | Software headset (`iwer` emulator, never a real Quest 3) | **PASS** (network & unit); full frozen-commit `iwer` stills **WAITS ON** freeze | MEASURED: `npm run network-hosts` entered `iwer 2.9.2` session (`0` external requests, `120` ticks), and `npm test` covers WebXR controller/hand input and eye height (`1.65 m`). Real Quest 3 remains **UNKNOWN**. |
| 16 | Page permission for a headset (`host.xrCheck`) | **PASS** (static); live HTTPS check **WAITS ON** publish | MEASURED: `npm run hostcheck` static XR config **PASS**; live HTTPS XR header check reported `UNKNOWN` until deployed to public HTTPS host. |
| 17 | Phone-width window & browser without WebGL2 | **PASS** (unit); live stills **WAITS ON** publish | MEASURED: fallback UI paths covered in `npm test`; two live-address stills wait on public deploy. |
| 18 | Page by keyboard only (focus & accessible names) | **PASS** (unit); live check **WAITS ON** publish | MEASURED: keyboard navigation and accessible control names covered in `npm test`; live-address pass waits on public deploy. |
| 19 | The four modes (`live`, `autopilot`, `capture`, `probe`) | **PASS** (unit & clamp); `probe` live still **WAITS ON** publish | MEASURED: `README.md` gives one concrete example per mode; parameter parsing, clamping with console note, and `probe` copyable summary covered in `npm test`. |
| 20 | Loading with slowed network & reload | **PASS** (unit & cold-boot); live throttled test **WAITS ON** publish | MEASURED: `clearLoading` gate (`src/main.ts`) holds input/VR button until ready; `node tools/first-download.mjs` **PASS** (`14.58 MB`, `0` errors). Live throttled reload waits on public deploy. |
| 21 | The view (only walker input + set-back moves view) | **PASS** (unit/sim); **Real Quest 3 comfort UNKNOWN** | MEASURED: `npm test` verifies no forced camera turns outside walker input and set-backs. Comfort in a real Meta Quest 3 is **UNKNOWN**. |
| 22 | Words and marks (no HUD, panel, or counter over picture) | **PASS** (unit/sim); unmarked walk frame sheet **WAITS ON** freeze | MEASURED: `npm test` verifies world-space serif letters with no panel/box/HUD. Unmarked frame sheet from whole walk waits on frozen commit. |
| 23 | Play length >= `walk.minPlayMinutes` (`10` min STATED) | **NOTE / SHORT (non-gating per row 23)** | MEASURED: `npm run walk` = `408.88 s` (`6.81 min`); `config/showcase.json` `walk.measured.wholeSeconds` = `514 s` (`8.57 min`). Per row 23, a short play holds no gate; if still under `10` min after unhurried performer pacing fallback, log one `FOR THE MANAGER:` line at freeze. |

---

## 2. The Picture (`kit/09-QA-GAUNTLET.md`, Lines 54–70)

| Check | Status | Evidence / Blocker |
| --- | --- | --- |
| Fresh judged views, compare stills, unit clips, `whole.film` preview from frozen commit | **WAITS ON** frozen commit & final render | Not run on pre-freeze dry run. |
| Review stop 3 unit test stills beside approved pictures | **WAITS ON** frozen commit & Review stop 3 | Not run on pre-freeze dry run. |
| No stand-in (`parts/PARTS.json` all `built`/`fallback`; `standins` view 0 flagged pixels) | **PASS** (`PARTS.json`); `standins` stills **WAITS ON** freeze | MEASURED: `parts/PARTS.json` has `160/160` parts `built` (`0` stand-ins). Note: `ASSETS.md` still lists `public/assets/exterior/desert_horizon.glb` as a stand-in row (reconcile before freeze). |
| Every measure of `kit/07-QUALITY-BAR.md` on frozen build | **WAITS ON** frozen commit | Pre-freeze room-culling & budget unit tests **PASS** (`npm test`). |
| Light comes from a thing & interior rooms dark until fire lit | **PASS** (unit); frozen judged-view check **WAITS ON** freeze | MEASURED: `npm test` passes lighting and fire-state assertions. |
| Framing checks, settled points `SP1`–`SP19`, `differences`, "Not in this project" | **WAITS ON** frozen commit stills | Code-side `SP` assertions pass in `npm test`; visual frame checks wait on frozen renders. |
| Every judged picture in `keys`; `keysPending` empty | **PASS** | MEASURED: `node tools/gate.mjs --start` **PASS** (`23/23` approved pictures match manifest/sha256); `config/showcase.json` `keysPending` is `{}` (empty). |
| Last judged round numbers, `kit/FAULTS.md`, fallbacks | **PASS** (present); final update **WAITS ON** freeze | MEASURED: `kit/FAULTS.md` (`157` lines) and `parts/PARTS.json` (`160` parts) tracked and current pre-freeze. |
| Pre-render 4K defect check at delivery resolution (House Rule 10) | **WAITS ON** frozen commit & 4K render prep | Cannot run before frozen commit and 4K cloud GPU renders. |

---

## 3. The Film, Sound, and Card (`kit/09-QA-GAUNTLET.md`, Lines 71–107)

| Check | Status | Evidence / Blocker |
| --- | --- | --- |
| Film cuts (`With Prompt` & `Without Prompt` at `4K`), `ffprobe` length/fps/H.264/AAC, 9 moments, `film.promptText`, capture repeatability, music bar-sync | **WAITS ON** Brandon (`film.promptText`, music file) & final 4K cloud GPU render | MEASURED in `config/showcase.json`: `film.promptText = "asked at the rough cut"`, `music.file = "None yet"`, `film.finalResolution = "4K only"`. No music generated. |
| Mix checks (stream length, `programLufs`, `truePeakMaxDb`, sync, identical body audio) | **WAITS ON** final 4K film & sound mix | Cannot measure before final mix export. |
| `audio/LEDGER.csv` adds up & respects `elevenlabs.cap` / `heldForNotes` / sound-test gate | **PASS** | MEASURED: `audio/LEDGER.csv` has `87` data rows totaling `2,085` credits <= `2,400` (`3,000` first cap minus `600` held for notes); `elevenlabs.soundTest.approvedWords` still reads `"Not approved yet..."` so rows 2–5 are not bought. |
| Sound file placement (private sound repo only; public repo text-only; packs <= `10 MB`; `U01`/`U02` silent; no voice) | **PASS** | MEASURED: `0` generated audio files tracked in public repo; `audio/packs.json` has `4` multi-sound packs (`147` cues, `5,892,176 B` total, all <= `10 MB`); `5,611,376 B` bundled into `dist/audio/`; `npm test` verifies silent pick-up messages and zero voice. |
| Listening status of every sound | **UNKNOWN** (waits on Brandon) | Recorded as `UNKNOWN until Brandon has listened` (`kit/09-QA-GAUNTLET.md:20`). |
| Portfolio looping video & screenshot (`Desert Tomb Expedition - Portfolio Looping Video / Screenshot - 4K`) | **WAITS ON** final 4K render | `npm run loop` exporter is built and tested (`npm test`); final exports wait on 4K film. |
| Public review page (`npm run review`), signed-out playback, styling, no live-film link, portfolio chat handoff | **PASS** (`npm run review` build); public deploy & handoff **WAITS ON** final 4K film & publish | MEASURED: `npm run review` **PASS** (`out/work/review/index.html` `7,245 B`, `styles.css` `3,772 B`). Live film embed, signed-out public check, and portfolio handoff wait on 4K film and deploy. |

---

## 4. Hosting and the Machine (`kit/09-QA-GAUNTLET.md`, Lines 108–121)

| Check | Status | Evidence / Blocker |
| --- | --- | --- |
| Clean static build (`npm ci`, `npm run build`: `dist/` only, no Blender/Python/outside call) | **PASS** | MEASURED: `npm run build` (`23.2 s`), `npm run dist-check` (`1,010` files, `0` disallowed hosts), `npm run network-hosts` (`0` external requests). |
| `npm run hostcheck` & `.vercelignore` leading-slash folder rules | **PASS** | MEASURED: `npm run hostcheck` **PASS** (`387.46 MB` <= `400 MB`, `8.04 MB` first load <= `25 MB`, `6.98 MB` largest <= `10 MB`); `.vercelignore` has 3 leading-slash rules (`/audio/private/`, `/out/work/`, `/.tools/`). |
| Deploy check & Vercel status | **WAITS ON** public deploy approval | Order 495ij forbids deploy/publish (`drafts only; no publish, no deploy`). |
| Live address & public review page opened signed out in fresh browser | **WAITS ON** public deploy | No live page published yet. |
| `npm test`, `npm run world`, `npm run walk`, `npm run determinism`, `npm run gate -- --phase 7` green on frozen commit | **4/5 PASS; `gate --phase 7` WAITS ON final freeze/film/PROGRESS** | MEASURED on Merge 170: `npm test` **PASS**, `npm run world` **PASS**, `npm run walk` **PASS**, `npm run determinism` **PASS**; `npm run gate -- --phase 7` has `19 PASS, 2 FAIL` (the 2 FAILs wait on final 4K film + `film.promptText` and `kit/PROGRESS.md` Phase 7 closing records). |
| Two-machine repeatability hash & PSNR (`work.sharePsnrDb`) | **WAITS ON** second machine (cloud GPU proof run) | Single-machine determinism **PASS** (`npm run determinism`). |
| Cloud GPU render proof range with time limit (House Rules 9 & 26) | **WAITS ON** cloud GPU proof run | Order 495ij forbids paid/outside calls; `README.md` documents cloud GPU policy (no MacBook Pro render handoff). |
| Frame time per tier in workspace browser; real Quest 3 UNKNOWN | **WAITS ON** fresh per-tier `probe` run on Merge 170 / frozen commit | Logged as **UNKNOWN** in `QUEST.md`; real Quest 3 is **UNKNOWN**. |
| `method.scenery` / `method.heroMeshes` addendum terms | **PASS (N/A)** | MEASURED in `config/showcase.json`: `method.scenery = "baseline"`, `method.heroMeshes = "script"` (no paid splat/mesh addendum switched on). |

---

## 5. The Repo (`kit/09-QA-GAUNTLET.md`, Lines 122–137)

| Check | Status | Evidence / Blocker |
| --- | --- | --- |
| `README.md` complete & accurate (no unpublished URLs, 4 modes with examples, cloud GPU policy, credits, MEASURED/UNKNOWN) | **PASS** (drafted on Merge 170) | Updated on branch `agent/phase7-495ij-docs-gauntlet`; live/review addresses stay `[TBD]` until published. |
| `QUEST.md` complete & accurate (all measured figures labelled with where measured; untested figures UNKNOWN; per-method Quest table) | **PASS** (drafted on Merge 170) | Updated on branch `agent/phase7-495ij-docs-gauntlet`; `Real Quest 3: UNKNOWN` and `iwer` warning explicit. |
| `ASSETS.md` & `CREDITS.md` complete and matching `README.md` | **PASS** (pre-music); music row **WAITS ON** Brandon | MEASURED: `CREDITS.md` matches `README.md`; `ASSETS.md` (`1,012` lines) tracks outside files, sounds, and tool terms. Music row waits on Brandon's track. |
| `references/approved/` equal to manifest & untouched | **PASS** | MEASURED: `node tools/gate.mjs --start` **PASS** (`23/23` approved pictures match manifest/sha256; `references/` clean). |
| `kit/PROGRESS.md` every section filled / current | **WAITS ON** Phase 7 closeout | Order 495ij forbids editing `kit/PROGRESS.md` in this candidate. |
| `parts/PARTS.json` every part `built` or `fallback` | **PASS** | MEASURED: `160/160` parts `built` (`0` other states). |
| `world/` and `sound/` differ from planner commit only by addenda | **PASS** | MEASURED: `npm run world` sha256 matches; `node tools/gate.mjs --start` **PASS**. |
| Config slots filled (`config/showcase.json`) | **PASS** (all kickoff slots); `film.promptText`, `music.file`, `elevenlabs.soundTest.approvedWords` **WAIT ON** Brandon | MEASURED: `hold.liftedWords`, `quality.hours` (`36`), `quality.pickedOn`, `film.finalResolution` (`4K only`), `film.finalResolutionWords`, `review.words`, `keysPendingWords`, `elevenlabs.cap` (`3000`), `elevenlabs.heldForNotes` (`600`) are all filled. |
| No secrets (`sk_`, `ghp_`, `AIza`, tokens/passwords) in tracked files | **PASS** | MEASURED: `0` secret matches across tracked repository files. |
| File caps (`<= 50 MB` tracked, `<= 10 MB` hosted), `deliver/` gitignored, zero Metal Cabin files | **PASS** | MEASURED: `3,713` tracked files, largest `16.26 MB` <= `50 MB` (`0` over cap); largest hosted `6.98 MB` <= `10 MB`; `0` Metal Cabin files. |
| Public repo & final commit on `main` (`repo.branch`) | **WAITS ON** Judge clearance, Joiner merge, and final freeze | Branch `agent/phase7-495ij-docs-gauntlet` pushed off Merge 170; `main` untouched per Order 495ij. |
