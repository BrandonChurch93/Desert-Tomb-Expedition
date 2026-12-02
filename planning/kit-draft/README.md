# Desert Tomb Expedition - Kit draft

This folder is a draft of the build kit for Desert Tomb Expedition. It is on hold. Nothing is built from it, and no chat is started from it.

Written by the Desert/Swamp VR manager. This page last changed Dec 2, 2026, 4:21 AM MT.

## Why it is a draft

- Brandon has held the final plan. His words, Dec 1, 2026, 3:29 PM MT: "Hold off on writing the finalize plan". And 7:06 PM MT: "let's just hold off on the final plan so all questions have been answered".
- Filling in the parts that are settled is preparation. The kit is not final until he lifts the hold in words that name it.
- His words of Dec 1, 2026, 11:51 PM MT, "These look great!", were an answer on the pictures he had just been sent. They are not his last look at the picture set, they settle no number, and they do not lift the hold.

## What is in it

- `AGENTS.md`: the builder's rules of work.
- `kit/`: the kit files 00 to 10 and 12, the builder's log, the clock, the addenda folder, and `kit/shared/` (a copy of the studio's shared rules at commit f3d58b2).
- `config/showcase.json`: every number and name the kit uses.
- `world/inventory.json` and `world/layout.json`: every thing in the world, and where each stands and how big it is.
- `sound/cues.json`: the sound list with every prompt. Nothing has been generated.

## What is open, and whose it is

Brandon's, each in his own words with the date:

1. His last look at the pictures. One picture is his own pick: the look (Round 2, picture 1B). The other twenty-two (fourteen scene pictures and eight pictures of things) were accepted by the manager under his delegation and are pending. They are listed in `keysPending` and stay in `references/drafts/`.
2. The quality clock: 12, 24 or 36 hours.
3. The final resolution of the film.
4. The ElevenLabs credit cap for this project. No ElevenLabs call is made before it holds a number.
5. The review stops.
6. His word that lifts the hold on the plan.

These are written in the files as open slots that begin `<FILL (Brandon's words, with date)`. There are five in `config/showcase.json`; four of them are repeated in `kit/10-KICKOFF.md` and one in `kit/CLOCK.json`.

Not his, and still UNKNOWN: whether a room made from the pictures reaches the quality floor of 7. No room has been made. The kit's method names the first tests and the fallback for each.

## What makes it final, in order

1. His last look at the pictures arrives. His words and the time go into `keysPendingWords` and into `planning/Desert Tomb Expedition - Final Picture Set.md`. Each picture is copied to `references/approved/`, `references/approved/MANIFEST.sha256` gets its hash, and its entry moves from `keysPending` to `keys`.
2. His four answers arrive. His words and the date go into `quality.hours` (also `kit/CLOCK.json`), `film.finalResolution`, `elevenlabs.cap` and `review.words`, and into the same four lines of `kit/10-KICKOFF.md`.
3. He lifts the hold in words that name the plan. Neither of the two answers above does that.
4. The look pick is copied to `references/approved/` with its hash in `MANIFEST.sha256`, if step 1 has not already made that folder.
5. The lines that say draft are rewritten: the first lines of `kit/10-KICKOFF.md`, the "Build:" line under Status in `kit/PROGRESS.md`, and the part "The hold" in `kit/PROGRESS.md`.
6. The files move to the root of the repo with `git mv`: `AGENTS.md`, `kit/`, `config/`, `world/`, `sound/`. This page is deleted.
7. Checks: `rg -n "<FILL" AGENTS.md kit/ config/` prints nothing. The project name is the same in the config, the README and every file name. The checksums in the config equal the files (`world.layout.sha256`, `world.inventory.sha256`, every picture in `keys`). No key or password is in any file. The copy of the shared rules in `kit/shared/` is the studio's current commit.
8. The repo and the commit go to Partner, who checks the kit.
9. The build starts on Brandon's word, in a new chat whose name ends in (Building), with the opener in `kit/10-KICKOFF.md`.

## Where the record is

- The planning record: `planning/` and `references/drafts/` in this repo.
- The contract the kit's writers worked from, and every change to it: `planning/kit-contract/`. Those are the manager's working files. Where one of them and a kit file differ, the kit file is the plan.
