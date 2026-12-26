# Desert Tomb Expedition

A torchlit walk-through adventure for VR and desktop browsers, built in two stages: first a full-quality showcase world and 4K film captured directly from it (this repository), and afterwards a Meta Quest browser stage documented in `QUEST.md`.

- **Draft basis:** Merge 170 (`d3180d8fe05ef89e72ba9f3db94106fc833a6bc8`, pre-freeze, MEASURED).
- **Stage:** Phase 7 delivery preparation (STATED). The 10-area world (`world/layout.json`), WebXR controller and tracked-hand locomotion, dark-threshold room occlusion culling, Phase 5 sound package plumbing, portfolio loop exporter (`npm run loop`), public review page source (`review/`, `npm run review`), Quest handover draft (`QUEST.md`), and Phase 7 gate (`tools/gates/phase-7.mjs`) are built. Final 4K film renders, Brandon's music track, prompt opening text (`film.promptText`), Review stops 1–3, and public deployment wait on Brandon's approvals and inputs.
- **Real Meta Quest 3 status:** **UNKNOWN.** Nobody in this build has run the world on a real Meta Quest 3 headset. The software headset (`iwer` 2.9.2) is not a real Quest 3.

## Where it lives

No live page is published yet; links will be added only after the frozen commit is deployed with Brandon's approval:

- Public live world (Vercel): `[TBD — not published; awaits frozen commit and Brandon's public deploy approval]`
- Public review page (`review/`): `[TBD — not published; awaits final 4K film and public deploy]`
- Local working review page (`npm run review-page`): private build log written to `out/work/review-page/` (gitignored).

## How to run, build, and test

Requires Node 20+, npm, and (for capture/export helpers) `ffmpeg` plus a Playwright Chromium binary (or `DTE_CHROMIUM`).

```bash
npm ci
npm run dev              # serve locally with Vite
npm run build            # validate config/showcase.json and build static site into dist/
npm run build:play-only  # build playable-only static bundle
npm run typecheck        # TypeScript check (tsc --noEmit)
npm test                 # full unit test suite (vitest run)
npm run world            # validate world/layout.json, world/inventory.json, and route
npm run walk             # run scripted full-route walk & escape checks (43 checks)
node tools/gate.mjs --start  # verify approved references, hashes, and repo guardrails
```

The built site in `dist/` is static: relative paths, no server code, and zero outside host calls (`npm run hostcheck`, `npm run dist-check`, `npm run network-hosts`). Built from this public repository alone, the world is silent by design (see Sound architecture below).

## Modes and address parameters

Each of the four modes can be opened locally against `npm run dev` (or any static server serving `dist/`):

- **Live walk (`?mode=live`):** Real-time interactive walk (default).
  Example: `http://localhost:5173/?mode=live&tier=rough&seed=1922`
- **Autopilot (`?mode=autopilot`):** Plays back a recorded take in real time.
  Example: `http://localhost:5173/?mode=autopilot&tier=preview&seed=1922`
- **Capture (`?mode=capture`):** Deterministic frame-by-frame capture for stills, clips, and the 4K film.
  Example: `http://localhost:5173/?mode=capture&tier=film&seed=1922`
- **Probe (`?mode=probe`):** Measurement mode that ends in a copyable performance summary.
  Example: `http://localhost:5173/?mode=probe&tier=rough&seed=1922`

Additional parameters:

- `?tier=rough|preview|film`: drawing quality tier.
- `?seed=1922`: deterministic world seed.
- `?view=standins|ids|albedo|normals|depth|light|fires`: diagnostic views.
- `?stats=1`: on-page performance counters.

Invalid parameter values clamp to the nearest allowed value with a console note.

## Controls

- **Desktop (`?mode=live`):** `W/A/S/D` or arrow keys to move, `Shift` to run, mouse to look, `E` to grab/use, `Q` to drop, `K` for satchel, hold `R` for `2.0 s` at the canyon-mouth end state to restart.
- **WebXR controllers and tracked hands:** See `QUEST.md` for the full control map as built (two Touch Plus controllers and bare tracked hands).

## Capture, export, and verification commands

- `npm run still -- --view <view> --tier film --size 1280x720`: render one still with file and pixel sha256.
- `npm run loop -- --input <mp4-or-frame-dir> --start <sec> --duration <6..9>`: export the silent portfolio loop (`3840x2160` master, frame-0 screenshot PNG, `4:3` and `1:1` crops, `<= 10 MB` 720p web copy) and run the last-vs-first frame loop-closure check.
- `npm run review -- [--film <final.mp4>] [--poster <poster.png>]`: validate `review/` and build the standalone public review page into `out/work/review/`.
- `npm run gate -- --phase 7`: run the read-only Phase 7 delivery gate.
- `npm run determinism`, `npm run hostcheck`, `npm run dist-check`, `npm run network-hosts`, `node tools/first-download.mjs`: repeatability, packaging, and network-isolation checks.

## Rendering policy (Cloud GPU)

Per `kit/shared/HOUSE-RULES.md` (House Rules 9 and 26, updated Dec 23, 2026), all previews and 4K final renders run on cloud GPU with a job time limit. No MacBook Pro or local computer render handoff is used.

## Sound architecture

No generated audio file is tracked in this public repository, and none is published at a standalone URL (`kit/12-SOUND.md`). Generated sound effects live in the private repository `Desert-Tomb-Expedition-Sound` and are bundled into multi-sound packs (`<= 10 MB` each) at build time when present. This repository tracks text records only: `sound/cues.json`, `audio/LEDGER.csv`, `audio/packs.json`, and `audio/records/`. Building from this repository alone produces a silent world, which is expected.

## Measured vs. unknown at Merge 170 (`d3180d8fe05e`)

- **Unit tests (`npm test`, MEASURED):** `517/517` test files, `3,013/3,013` tests passing (`0` failures).
- **Static build & hosting (`npm run hostcheck`, `npm run dist-check`, MEASURED):** `dist/` total `387.46 MB` (`387,464,207 B` across `1,010` files, `<= 400 MB` cap), first load `8.04 MB` (`8,043,852 B` across `26` entry files, `<= 25 MB` cap), largest hosted file `6.98 MB` (`assets/gallery/kings/king8/king8.glb`, `<= 10 MB` cap), `0` forbidden strings, `0` disallowed hosts.
- **Cold-boot first download (`node tools/first-download.mjs`, MEASURED):** `14.58 MB` (`14,581,051 B` across `162` files, `<= 15 MB` cap, `0` errors).
- **Network isolation (`npm run network-hosts`, MEASURED):** `0` external requests in both plain browser (`161` same-origin) and software headset `iwer 2.9.2` (`360` same-origin + `6` `data:`/`blob:`).
- **Scripted full route (`npm run walk`, MEASURED):** `43/43` checks passing; full route reaches `escape_canyon_mouth` in `24,533` ticks (`408.88 s` / `6.81 min` at `60 Hz`).
- **Parts register (`parts/PARTS.json`, MEASURED):** `160/160` parts marked `built` (`0` stand-ins).
- **Real Meta Quest 3 (UNKNOWN):** Frame rate, load time, memory, comfort, and real tracked hands on physical Meta Quest 3 hardware are **UNKNOWN** (the software headset `iwer` is not a real Quest 3). See `QUEST.md` for full handover details.
- **Sound listening quality (UNKNOWN):** Listening status of every generated sound is **UNKNOWN** until Brandon has listened.

## Credits

Full sources, hashes, and licenses are recorded in `CREDITS.md` and `ASSETS.md`:

- **Build-time human base mesh (CC0 1.0 Universal):** MPFB (MakeHuman Plugin For Blender) v2.0.18 by the MakeHuman Team (base mesh, targets, and rigs under CC0 1.0 Universal; source GPLv3 build-time only, never shipped).
- **Outside surface sets (Poly Haven, CC0):** Large Sandstone Blocks 01 (Rob Tuytel), Old Sandstone 02 (Dimitrios Savva), Blue Plaster Weathered (Amal Kumar), Coast Sand 01 (Rob Tuytel), Metal Plate 02 (Rob Tuytel), Green Metal Rust (Rob Tuytel).
- **Generated surface sheets (AI-generated, `generate_image`):** `king_left1_chevron_inlay_gen.png`, `pillar_left2_painted_bands_gen.png`, and `wall_left_bay1_painting_gen.png` (Perplexity Computer `generate_image`, model `nano_banana_pro`, Google, Dec 3, 2026).
- **Music and final sound mix:** `[TBD — awaits Brandon's music track and Review stop 2 sound-test approval]`.

## Repository layout

- `AGENTS.md`, `kit/`, `config/showcase.json`: build rules, progress log (`kit/PROGRESS.md`), addenda, and authoritative config.
- `world/`: `inventory.json` and `layout.json`.
- `src/`: Three.js / WebXR world, walk loop, room culling, and unit tests.
- `tools/`: capture, export (`loop.mjs`, `review.mjs`), verification, and phase gates (`tools/gates/`).
- `review/`: tracked source for the public review page.
- `parts/`, `pipeline/`, `references/`, `sound/`, `audio/`: part register, asset scripts, approved references, and sound text records.
- `vercel.json`, `.vercelignore`: static deploy configuration (public deploy waits on Brandon's approval).
