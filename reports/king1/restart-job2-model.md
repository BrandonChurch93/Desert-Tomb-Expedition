King 1, job 2, Dec 21, 2026, 12:08 PM MT.

Correction 1. The generated chevron sheet and its recipe are not missing. `ASSETS.md` records them on `agent/blender-gallery-bay1` at `a57f55ec`; both are there, MEASURED. I restored nothing.

Correction 2. Main's King 1 is the model of Dec 4 (45,608 triangles). My rounds 11 to 25 never reached main, MEASURED (five round commits tested, none an ancestor of main): model of 66,456 triangles, three maps, five light sheets, the loader's sheet check, the `left_1` values. Why they were not joined: UNKNOWN.

Prepared, not for main until you say: `agent/king1-restart-model` at `8865e1fa` = main `c51b3389` plus King 1's own files (834 files, 20.5 MB, 803 of them reports). MEASURED there: 46 of 46 targeted tests, typecheck clean, gate start 14 PASS, 0 FAIL; the contact test holds with that model too.
New `pipeline/kings/king1/RECIPE.md`: two commands rebuild the ten asset files from main's, byte for byte (10 of 10, run today, under 90 s).
Left out: the old branch's change to `kings/loader.ts` (King 3's rubble, also never joined) and the round 30 trial sets.

One choice: which King 1 the game carries, main's or that branch. I make no claim about either's appearance.

Stand-ins: King 1 lacks nothing for the shared row, by the row's own note (STATED). `agent/king1-restart` stays main plus the contact test.

Job 3 while I wait: a count of scripted route actions with no press in live play.
