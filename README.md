# Desert Tomb Expedition

A torchlit walk-through adventure for VR and desktop browsers, built in two stages: first a full-quality showcase world and 4K film captured directly from it (this repository), and afterwards a Meta Quest browser stage documented in `QUEST.md`.

Stage: Phase 7 delivery preparation (pre-freeze). The eight-area world, WebXR controller and tracked-hand locomotion, room occlusion culling, Phase 5 sound package plumbing, portfolio loop exporter (`npm run loop`), public review page source (`review/`, `npm run review`), Quest handover draft (`QUEST.md`), and Phase 7 gate (`tools/gates/phase-7.mjs`) are built. Final 4K film renders, music timing, Review stops 1–3, and public deployment wait on Brandon's approvals and inputs.

## Where it lives

- Public live world (Vercel): `[TBD — awaits Brandon's public deploy go on the frozen commit]`
- Public review page (`review/`): `[TBD — awaits final 4K film and public deploy]`
- Working review page (`npm run review-page`): private build log written to `out/work/review-page/` (gitignored).

## How to run, build, and test

Requires Node 20+, npm, and (for capture/export helpers) `ffmpeg` plus a Playwright Chromium binary (or `DTE_CHROMIUM`).

```bash
npm ci
npm run dev              # serve locally with Vite
npm run build            # validate config/showcase.json and build static site into dist/
npm run build:play-only  # build playable-only static bundle
npm run typecheck        # TypeScript check (tsc --noEmit)
npm test                 # unit test suite (vitest run)
```

The built site in `dist/` is static: relative paths, no server code, and no outside host calls (`npm run hostcheck`, `npm run dist-check`). Built from this public repository alone, the world is silent by design (see Sound below).

## Modes and address parameters

- `?mode=live`: real-time walk (default).
- `?mode=autopilot`: plays back a recorded take in real time.
- `?mode=capture`: deterministic frame-by-frame capture for stills, clips, and the 4K film.
- `?mode=probe`: measurement mode.
- `?tier=rough|preview|film`: drawing quality tier.
- `?seed=1922`: deterministic world seed.
- `?view=standins|ids|albedo|normals|depth|light|fires`: diagnostic views.
- `?stats=1`: on-page performance counters.

Invalid parameter values clamp to the nearest allowed value with a console note.

## Controls

- Desktop (`?mode=live`): `W/A/S/D` or arrows to move, `Shift` to run, mouse to look, `E` to grab/use, `Q` to drop, `K` for satchel, hold `R` for 2.0 s at the canyon-mouth end state to restart.
- WebXR controllers and tracked hands: see `QUEST.md` for the full measured control map (two Touch Plus controllers and bare tracked hands).

## Capture, export, and Phase 7 helper commands

- `npm run still -- --view <view> --tier film --size 1280x720`: render one still with file and pixel sha256.
- `npm run loop -- --input <mp4-or-frame-dir> --start <sec> --duration <6..9>`: export the silent portfolio loop (`3840x2160` master, frame-0 screenshot PNG, `4:3` and `1:1` crops, `<= 10 MB` 720p web copy) and run the last-vs-first frame loop-closure check.
- `npm run review -- [--film <final.mp4>] [--poster <poster.png>]`: validate `review/` and build the standalone public review page into `out/work/review/`.
- `npm run gate -- --phase 7`: run the read-only Phase 7 delivery gate.
- `npm run determinism`, `npm run budget`, `npm run caps`, `npm run stress`, `npm run world`, `npm run dist-check`, `npm run hostcheck`: verification and measurement helpers.

## Rendering policy (Cloud GPU)

Per `kit/shared/HOUSE-RULES.md` (House Rules 9 and 26, updated Dec 23, 2026), all previews and 4K final renders run on cloud GPU. No local or MacBook Pro render handoff is used.

## Sound architecture

No generated audio file is tracked in this public repository, and none is published at a standalone URL (`kit/12-SOUND.md`). Generated sound effects live in the private repository `Desert-Tomb-Expedition-Sound` and are bundled into multi-sound packs (`<= 10 MB` each) at build time when present. This repository tracks text records only: `sound/cues.json`, `audio/LEDGER.csv`, and `audio/packs.json`. Building from this repository alone produces a silent world, which is expected.

## Quest handover (`QUEST.md`)

See `QUEST.md` for Quest Browser opening steps, measured controller and tracked-hand controls, comfort settings as built, software-headset (`iwer`) / NVIDIA Tesla T4 caveats (a T4 is not the Snapdragon XR2 Gen 2 chip of a Meta Quest 3), and per-method Quest handover notes. Real Meta Quest 3 performance, comfort, and tracked-hand behavior remain `UNKNOWN` until measured on physical hardware.

## Credits

Full sources, hashes, and licenses are recorded in `CREDITS.md` and `ASSETS.md`:

- **Human base mesh (build-time):** MPFB v2.0.18 (MakeHuman Team), CC0 1.0 Universal base mesh, targets, and rigs.
- **Surface sets (CC0):** Poly Haven — Large Sandstone Blocks 01, Old Sandstone 02, Blue Plaster Weathered, Coast Sand 01, Metal Plate 02, Green Metal Rust.
- **Generated surface sheets:** AI-generated decorative relief/band textures listed in `CREDITS.md`.
- **Music and final sound mix:** `[TBD — awaits Brandon's music track and Review stop 2 approval]`.

## Repository layout

- `AGENTS.md`, `kit/`, `config/showcase.json`: build rules, progress log (`kit/PROGRESS.md`), addenda, and authoritative config.
- `world/`: `inventory.json` and `layout.json`.
- `src/`: Three.js / WebXR world, walk loop, room culling, and tests.
- `tools/`: capture, export (`loop.mjs`, `review.mjs`), verification, and phase gates (`tools/gates/`).
- `review/`: tracked source for the public review page.
- `parts/`, `pipeline/`, `references/`, `sound/`, `audio/`: part register, asset scripts, approved references, and sound text records.
- `vercel.json`, `.vercelignore`: static deploy configuration (public deploy waits on Brandon's approval).
