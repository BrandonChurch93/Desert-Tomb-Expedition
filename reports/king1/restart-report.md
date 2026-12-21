King 1 restart report, Dec 21, 2026, 11:59 AM MT.

(a) King 1 figure builder (/root/king3_mpfb_figure_builder). Area: gold king on plinth left 1, gallery. Work tree intact, MEASURED: old branch `agent/king1-round34` clean at `1b0c49c2`. New branch `agent/king1-restart` cut from main `c51b3389`. Free disk 804 MB, MEASURED.

(b) Stand-ins: 1, MEASURED, the row `gallery.gold-kings-eight-designs` in `parts/PARTS.json`, shared by eight kings. King 1's model (45,608 triangles), three maps and five light sheets are on main, MEASURED. Missing for King 1 on main, MEASURED:
- `pipeline/blender/look/generated/king_left1_chevron_inlay_gen.png` and its `RECIPE.md`, both logged in `ASSETS.md` line 348, lie only in commit `0bd750ef` on other branches;
- the King 1 build scripts (`pipeline/kings/king1/`, 16 entries, old branch only).
The row also waits on the other seven kings, STATED by its note.

(c) Mechanics not proven in ordinary play: 2, MEASURED count.
- Contact with King 1 and his plinth. Boxes exist in `world/layout.json`; no walk from Dig Camp tests them. Proof lacking.
- His light sheets following lit torches. Unit tests green (17 of 17, MEASURED); no walk proof.
King 1 has no part in the escape falls, MEASURED from `src/world/escape`.

(d) Open play-blocking defects: 0 known; UNKNOWN until job 1.

(e) Jobs:
1. Scripted walk from Dig Camp against King 1 and plinth; model bounds against collider box. 40 minutes.
2. Bring the missing source map, recipe and scripts to my branch. 40 minutes.
3. Take a missing mechanic or king from the lead. UNKNOWN.

Job 1 has started.
