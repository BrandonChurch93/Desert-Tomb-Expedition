=== part_b
## Part B · Figures: a face and hands may start from a human base

Rule 9. What was found at the manager's other build on Dec 3, 2026. STATED by its builder: script math alone could not make a face that holds beside its sheet. MEASURED by the manager's eye on its stills: the head was a smooth egg with a wedge for a nose, and the fists were knots. The same figure, started from a human base under CC0 and shaped by script, has a human face and closed fists (MEASURED by the manager on the builder's commit, rendered on the manager's machine).

Rule 10. The route is open here. The early test of Hero things (`kit/03-METHOD.md`, line [[l_hero_test]]) is run as it is written, and it decides for this project. If the script's own face does not hold beside its sheet, the builder takes the route of rule 11 without asking, and the lead says so in its next mail to the manager. The named fallback of line [[l_hero_fallback]] is then read with rule 11. For a figure the fallback is that line's tighter framing (further off, partly in shadow, or for a shorter time) on the route from the human base, and the script's own face is not gone back to.

Rule 11. The route. The head, the hands and the body of a figure start from an outside human base under CC0 and are shaped by script.

- First choice: MPFB, the MakeHuman add-on for Blender, at the version the install script pins. STATED in its licence file (https://github.com/makehumancommunity/mpfb2/blob/master/LICENSE.md): its code is GPLv3, its assets are CC0 1.0, and of what it makes "there is no limitation on what you can do with this combined output". MEASURED in a test of the manager's own on Dec 3, 2026: at version 2.0.18 it ran headless with no pack, and its rig crossed the arms on the chest and closed the fingers round a rod.
- Second choice, for meshes only and never for a face: the Human Base Meshes bundle of Blender Studio, STATED as CC0 on Blender's page of demo files (https://www.blender.org/download/demo-files/). MEASURED in the file by a helper of the manager's on Dec 3, 2026: its realistic body and heads are described there as a model from scan data, and whose scan is UNKNOWN; a text block in it carries a CC-BY licence; it has no rig for the fingers. No rig and no text is taken from it.

Rule 12. What holds on this route.

- The add-on runs at build time only. A script under `pipeline/` installs it into a folder git ignores, at a pinned version whose sha256 it checks. The add-on is never committed and never shipped (`kit/06-ASSETS.md`, Third-party files).
- A script that imports the add-on imports `bpy`: rule 13 of addendum 004 holds for it, and what it makes goes onto `main` as that rule has it.
- Only what the add-on bundles, and packs that MakeHuman Community's page of asset packs marks as CC0 (https://static.makehumancommunity.org/assets/assetpacks.html), are used: no pack under CC-BY or under any other terms. The row in `ASSETS.md` and the line in `CREDITS.md` name the add-on's version, each pack by its name, and the licence. `CREDITS.md` is not on `main` yet: it begins there with that line.
- The base is a generic figure. The face is set to the sheet's and is the likeness of no real person.
- Kept from Hero things as it is written: proportions measured on the sheet by code; surfaces generated with the sheet as the reference. The script is the recipe, and the thing is made again from the repo.
- `method.heroMeshes` stays `"script"`: no paid service, no sign-up, no spend.

Rule 13. The large form first. Line [[l_hero_planned]] has the large form "built from proportions measured on the sheet by code". For a face or a figure the large form is its pose, its build and its large shapes, as its sheet shows them. They stand before the small shapes and the surfaces are worked on.
=== part_c
## Part C · One cue row

Rule 14. The words of M19 changed in the commit that brought this file, in `sound/cues.json` and in its copy, `planning/Swamp Temple Expedition - Sound Cues.json`. It is the manager's edit (`kit/12-SOUND.md`, section 3), owed since addendum 006. `planning/Swamp Temple Expedition - Sound List and Budget.md` stays the paper of Dec 1 and 2, 2026, as addendum 006 has it, and is not changed.

- Before: "[[cue_old]]"
- Now: "[[cue_new]]"
- Why: the far door is a slab that sinks into the floor (the manager's call of Dec 2, 2026, 10:26 PM MT). No name, count, length or credit changed, and the numbers of `elevenlabs.list` stand.
- M19 is on no test list and has no take. It is bought in rows 2 to 5 of `elevenlabs.order` and not before (rule 8 of addendum 006).
- This file lifts no hold. The build's own words hold M19 until the manager's next addendum (`heldCues` in `pipeline/sound/lib/plan.mjs`, and `audio/records/M19.md`). The addendum meant is the one that brings Brandon's answer to the sound test, and the hold stays until that one comes. The build's words say so in its next commit to `main`.
- The build changes no word of `sound/cues.json`. Its prompt for M19 follows the new words already and stays. What the build wrote of the row still holding the old words is brought in line in the same commit: the notes in `audio/records/prompts.json` and `audio/records/M19.md`, and the reading in the walk's file for area 7 with its page.
- [[tests_line]]
=== why_own
Part B passes on what the manager's other build found on Dec 3, 2026, before this build reaches its first face. Part C mends a row the manager owed (mail of Dec 3, 2026, 2:10 AM MT).
=== changes_data
The words of one cue, M19, in `sound/cues.json` and in its copy in `planning/`, and one sentence added to that file's `changed` key.
=== changes_own
- `kit/03-METHOD.md`, Hero things: line [[l_hero_planned]] is read with rules 10 to 13 here. Line [[l_hero_test]], the early test, is run as rule 10 has it. Line [[l_hero_fallback]] is read with rule 10. No word of the file changes.
- The manager's mail of Dec 3, 2026, 12:45 AM MT, named this number for the addendum that brings Brandon's answer to the sound test. That one comes later, under its own number.
=== logs_own
- For Part B: nothing until a face is built. Then the row of the thing says by which route it was made, and `ASSETS.md` and `CREDITS.md` are as rule 12 has them.
- For Part C: the words of the hold as the fifth point has them and the notes of the sixth point, in the build's next commit to `main`.
