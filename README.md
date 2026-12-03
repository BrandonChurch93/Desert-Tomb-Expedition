# Desert Tomb Expedition

A walk-through adventure for VR, in two versions: a showcase version at the highest picture quality, which the showcase film is recorded from, and afterwards a version for Meta Quest in the browser.

This repo is building the showcase version: the world at full quality and the film made from it.

Stage: the build is running. It started on Dec 2, 2026 and is in Phase 3, the look sample. Phases 0 to 2 are complete. What the page draws today is the world in staging shapes made in code: every part of it is still a stand-in, the look of no part, and it does not ship. The first place, the gallery of kings, is being made by its planned method on work branches.

Written anew by the lead of the build on Dec 2, 2026, in Phase 0 (`kit/08-BUILD-ORDER.md`, Phase 0 · Ground truth, step 10). It is finished at delivery.

## Where it lives

- The world will be on Vercel, at an address of its own, once the build is delivered. That address does not exist yet.
- While the build runs there is a working copy for review. It is private, and no address for it is given here.
- The film gets a review page of its own at delivery, as a page of the same site.

## How to run it

The page, the build and the tests need Node 20 and npm. The helper commands that draw also need a Chromium of Playwright in its cache on the machine, or the path of one in `DTE_CHROMIUM`; the build drives Chrome for Testing 159 without a window.

```
npm ci
npm run dev        # the page, served on this machine
npm run build      # the whole static site, into dist/
npm test
```

`npm run build` checks `config/showcase.json` first and stops if it does not hold. The site it makes is static: relative paths, no server code, no outside calls. Built from this repo alone the world is silent, and that is not a failure (see below).

## Modes and address parameters

The mode is read from the address. One example each:

- `?mode=live`: the world runs in real time and is walked with the keys. This is the default.
- `?mode=autopilot`: a recorded take is played back in real time. Only the test scene's take exists yet.
- `?mode=capture`: nothing runs by itself. A frame is drawn when a tool asks for it; this is how stills and the film are made.
- `?mode=probe`: as `capture`, for measuring. It is thin for now.

Further parameters, never shown on the page:

- `?tier=film`: the drawing tier, one of `rough`, `preview` and `film`.
- `?seed=1922`: the seed, a whole number.
- `?preset=heavy-test`: the scene and settings loaded. Only the test scene's preset exists yet.
- `?view=standins`: a diagnostic view. Built so far: `standins`, `ids`, `albedo`, `normals`, `depth`, `light` and `fires`.
- `?stats=1`: counters on the page.

A value that is not allowed is repaired to the nearest one that is, with a note in the console.

Keys in `live`, as the test scene has them: W and S or the up and down arrows to walk, A and D to step sideways, Q and E or the left and right arrows to turn, Shift to run, F to light the next fire. The test scene has no light but its fires, so in `live` its first fire is lit at the start, and a note names the keys until one is pressed. The walker's own keys come with the walk.

## Helper commands

- `npm run still -- --view heavy-test.fixed --tier film --size 1280x720`: one still, with the sha256 of its file and of its pixels.
- `npm run determinism`: draws frames of a take several ways and says whether each is the same every time.
- `npm run budget`: the seconds a frame takes at each tier and size, and the load time.
- `npm run caps`: the graphics limits of this machine and browser.
- `npm run look -- --part <id>`: one look at a part while it is worked on.
- `npm run world`: checks `world/inventory.json` and `world/layout.json` against the config.
- `npm run gate -- --phase 0`: the checks that end a phase.
- `npm run clock`, `npm run status`, `npm run vercel-locks`, `npm run phase0-report`: the builder's own records.

Stills, frames and records are written under `out/work/`, which git ignores.

## The plan

The plan is the kit: `AGENTS.md`, `kit/`, `config/showcase.json`, `world/` and `sound/`. `kit/00-README.md` gives the order to read it in and says which file wins where two differ. For any number, id, name or file path that is `config/showcase.json`. Changes made after the kit was written are in `kit/addenda/`, and the newest wins on its topic.

What was settled before the build, with the words it rests on and their dates, is in the config and in the addenda. The builder's log is `kit/PROGRESS.md`: what is done, what was measured, what was decided and why.

## Where the sound files live

No generated sound file is in this repo, and none is published at an address by itself. The build keeps them in a private repo, `Desert-Tomb-Expedition-Sound`. This repo keeps text only: the sound list, the ledger, the records and the pack index. The world loads its sounds as packs, several sounds in one file, which are copied in at build time where they are present. A build made from this repo alone is a silent world, and that is not a failure (`kit/12-SOUND.md`, 10. Where the sound files live).

## What is in the repo

- `AGENTS.md`: the builder's rules of work.
- `kit/`: the kit files 00 to 10 and 12, the builder's log (`kit/PROGRESS.md`), the clock, the addenda folder, and `kit/shared/`, a copy of the studio's shared rules.
- `config/showcase.json`: every number and name the kit uses.
- `world/inventory.json` and `world/layout.json`: every thing in the world, and where each stands and how big it is.
- `sound/cues.json`: the sound list: every sound, its length and its stated cost. It holds no prompt text.
- `references/approved/`: the pictures the build is measured against. `references/drafts/`: every picture round, kept as a record.
- `planning/`: the planning record. Where one of its papers and a kit file differ, the kit file is the plan.
- `src/`: the code of the page. `tools/`: the helper commands. `tests/`: their tests. `pipeline/`: scripts that make assets, with their test reports.
- `ASSETS.md`: every tool and outside file the build uses, with its source and its terms. `parts/`: the register of the world's parts.
- `vercel.json` and `.vercelignore`: how the site is built on Vercel, and what never ships. Nothing builds there until Brandon has connected a project and said so.
