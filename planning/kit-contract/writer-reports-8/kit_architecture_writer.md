# Eighth round read-back: kit_architecture_writer

Written 11:02 AM MT, Dec 2, 2026. File read: `kit/05-ARCHITECTURE.md`, kits S and D. No kit file changed.

## Changes

- Change 49: OK. S line 60 and D line 60, 1 place each; the old text is gone. It agrees with the `sound` bullet ("it makes no call at all") and with `kit/12-SOUND.md`, 5. Spending.
- Change 65: OK. S line 50, 1 place; the old text is gone. The four units (`crossing`, `causeway`, `gate`, `landing`) are units of the config and are the four that `kit/08-BUILD-ORDER.md`, Phase 3 · The look sample (quality team), names. One wording problem, below.
- Change 74: OK. D line 50, 1 place. The four units (`burial`, `keyroom`, `bridge`, `pillars`) are units of the config and are the four that `kit/08-BUILD-ORDER.md`, Phase 3, names. The scorpion sentence agrees with the folder block (D line 31, "build team; surfaces are the quality team's"). Same wording problem, below.
- Wording problem in changes 65 and 74: `kit/05-ARCHITECTURE.md`, S line 50 and D line 50, "to the finish the frames of the stop need and no nearer". "No nearer" stood on "as seen from the boardwalk", which is gone, so it now has nothing to be nearer than. `kit/08-BUILD-ORDER.md` carries the same words in both kits (S line 123, D line 123).

## Contradictions found

- `kit/05-ARCHITECTURE.md`, S line 53 and D line 53: "One agent per unit folder at a time." Against line 50 in both: the quality team works in `src/scenes/<unit>/sample/` while "the rest of each unit's folders stays the build team's", and Phase 4 runs alongside Phase 3. Two agents are then in one unit folder at a time. The opening of Folders (line 20, "One owner per folder") holds only if a subfolder counts as a folder of its own.
- `kit/05-ARCHITECTURE.md`, S line 137 and D line 137: "state (`stand-in`, `built`, `fallback`)". Against line 50 in both: a part built in Phase 3 "to the finish the frames of the stop need" is `built` once the `standins` view flags none of it (`kit/08-BUILD-ORDER.md`, line 123), yet it "is finished in Phase 4 with its unit". No state tells a part built only for the stop from a finished part, so the parts check of line 138 passes it in Phase 4 before it is finished for near views.

Not contradictions, but gaps the changed sentences leave in this file:

- S line 50 tells nothing of the alligator. `kit/08-BUILD-ORDER.md`, S line 122, says "Here the alligator is shown", and the Desert's line 50 tells the scorpion. The folder block (S line 31) still gives `src/creatures/alligator/` to the build team with surfaces by the quality team, so nothing is wrong; the Swamp only lacks the sentence.
- D line 50 names one folder for the scorpion, "`src/creatures/scorpion/`". By D line 49 its shape and rig scripts are in `pipeline/blender/scorpion/`, also the build team's. No clash; the second folder is not named.
- S line 52 and D line 52: "The unit's owner writes it before work on the unit starts." In Phase 3 the quality team starts work on parts of four units it does not own. The line does not say who writes those units' sheets first.
