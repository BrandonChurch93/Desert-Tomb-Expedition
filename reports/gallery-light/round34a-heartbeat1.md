Gallery light, round 34A, heartbeat 1 (in work). Rows stay `stand-in`.

Heads: recipe `57078fe4` on branch `agent/gallery-lighting-r34a` = main `a4281dcf` + one commit; camera `da291807` (in main). No floor branch joined.

MEASURED, the recipe: three files, +126/-2: `src/world/gallery/polish.ts`, `polish.test.ts`, `architecture/loader.ts` (one line). One shader term on the pillars' gold shafts, ported from `f2369fc7`: a lit fire on another pillar holds up the shaft face turned to it. No scene light added; floor maps, kings, capitals, haze, exposure, camera untouched.

MEASURED at 1360x765, same camera, same six fires, main before > recipe after (LOOK):
- first-to-second fire, left 56.2 > 60.0 (59.6); right 52.4 > 55.7 (60.8)
- second-to-third, left 40.6 > 46.1 (66.7); right 52.0 > 55.3 (60.7)
- far end 1.8 > 1.9; front paving 53.7 > 53.7; centre haze 40.3 > 40.5; first flares 43.0/40.5 > 43.0/40.6

MEASURED, the straight corner mark: same pixels before and after, so not my light. It lies along height 2.00 m on both side walls, straight to 0.3 px: it follows geometry. I tell the floor owner next.

STATED: your 21:35 note is saved. The escape view is not on main; I reproduce it on a trial join with `bde4524f` before any change.

In work: 2720 stills before and after, then tests.

The far end stays black; the sand fall stays thin.
No paid call. No blocked-turn notice. Nothing published.
