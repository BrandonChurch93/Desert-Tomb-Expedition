# King 1, round 28: details

Rows stay `stand-in`. Trials only: nothing installed, no acceptance asked, no score. Words: MEASURED = read by code from the mesh, the maps, the scene or a still; STATED = my own reading of a picture or of a cause; UNKNOWN = not established.

## What the round asked, and what was done

| Asked | Done |
|---|---|
| Continue on a separate branch, preserving round 27 and the original controls | Branch `agent/king1-round28` from round 27's tip; round 27's branch, proof ref and stills untouched; C (installed) is drawn again by this round's tree as the control of every pair. |
| Upper lip geometry only, against the lower-lip-only candidate | U = S with the upper lip's lower rim eased (`upperlip_king1.py`); S = round 27's lower-lip-only trial. Nothing else differs (MEASURED by the script). |
| Both under actual torch flicker and identical motion from the normal gallery/player view | `walk28.mjs`: 20 frames at the walker's speed (1.3 m/s) from the gallery camera's height on the hall's middle line, looking at him; the engine's own clock is stepped 5 ticks a frame, so the carried torch flickers as in play and identically for every state (MEASURED). Plus the engine's gallery camera still. |
| Keep the original finish for the sculpt comparison | The installed maps and `left_1` in every state; no satin. |
| Only pursue further if visible at the intended viewing distance | See the reading below: not pursued further. |
| Otherwise one isolated change on the most visible discrepancy of the whole king beside T-D and LOOK, honest controls | W = C with the fists shorter along their rods (`fists_king1.py`), from C alone; control C by the same tree, same cameras, same walk. |
| Do not mix the changes or install anything | U holds lip changes only; W holds the fists only (its lips are C's). Nothing under `public/assets` or `src` is changed by this round's commits. |
| Verify silhouette, face and film/playable cost | Outline by code at four cameras; head still W against C; counts, bytes, maps; frame times from the walk logs. |
| Preserve every original | Installed glb and maps bit-equal to the start (sha256 below); earlier stills, scenes and refs kept. |
| Unmarked comparison at walking distance plus close and short silent motion | Proof ref `agent/king1-proofs-round28`: gallery-camera strips, head and whole-figure strips, walk frames, mp4 without an audio stream. |
| Read kit/04-LOOK.md and the unit sheet | Read at the start (`kit/04-LOOK.md`, `kit/sheets/gallery.md`). |
| No new lead clone, no spend, audio or publishing | None. |
| Push only agent branches, staged list and sizes, fetch/merge before each push, co-author once; no bpy or licence on main | `gitpush28.sh` does each push that way (`round28-logs/r28_staged.log`); only `main` is fetched. Nothing went to main. No file imports `bpy`. |
| Looks and a text report each 20 minutes; first useful return immediately | See the reports' times in the commit list. |

## Commits, refs and exact files

- Work branch `agent/king1-round28` (never merged into main), made from round 27's branch `agent/king1-robe-crown` at `b34c8341`, which stays where it was (remote `b34c8341`). Round 28's commits, oldest first:
  - `88350284` Merge remote-tracking branch 'origin/main' into agent/king1-round28 (round 28, first step)
  - `169d0344` King 1 round 28: upper lip rim trial script (separate glb, not installed), notes, tools
  - `2548fc37` Merge remote-tracking branch 'origin/main' into agent/king1-round28
  - `74bf2506` King 1 round 28: first return (text)
  - `29f29fab` Merge remote-tracking branch 'origin/main' into agent/king1-round28
  - `dcdfb58f` King 1 round 28: fists shorter along their rods, trial script (separate glb, not installed)
  - `01313640` King 1 round 28: heartbeat 2 (text), notes, measuring tools
  - `f42dfb45` King 1 round 28: heartbeat 2, its clock time read
  - `5daa072b` King 1 round 28: heartbeat 3 (text), the walk's numbers, notes
  - `e3b5cd44` King 1 round 28: heartbeat 3, main's held merge said
  - `dd3bdc36` King 1 round 28: heartbeat 4 (C, S, U by one tree; walk with the control)
  - `d1ddb43c` King 1 round 28: heartbeat 4, main's hash as fetched
  - `f858ce20` King 1 round 28: heartbeat 5 (W against C, stills)
  - `b1ae53f8` Merge remote-tracking branch 'origin/main' into agent/king1-round28
  - `c543937d` King 1 round 28: final (text), details, gates, logs
  - `a0f22f12` Merge remote-tracking branch 'origin/main' into agent/king1-round28
- Main merged first, by merge (no rebase): `88350284` (main `bcfa363d`); later merges of main as it moved are in the list. Only `main` is fetched (a fetch of every branch does not fit this disk).
- Proof branch `agent/king1-proofs`; this round's own ref `agent/king1-proofs-round28` = `57da49c9a81de93836b2725bed10479a2e54c2ce`. Earlier rounds' refs untouched: round 27 `36769c5f`, round 26 `5670b6cb`, round 25 `0c9759e8`.
- Installed king (untouched, C): glb sha256 `314eb5e40f0553b2bed1f6b814ea43939e1e4934d8ab089eba4ceec15cc3c30a`; maps orm `4751237252aafaba9ddf6cbd71cf55e43bd0834e909d3b2596666d14c1d1025f`.
- Files under `public/assets` and `src` changed by this round's own commits (first parent, merges of main aside): 0.
- S (round 27's lower-lip-only trial, not installed): glb sha256 `46469161a4cee7c5fb5ea3e9104f171910cdb082eb943eca30a371675b2f60a3`.
- U (S with the upper lip's rim eased, not installed): `pipeline/kings/king1/upperlip_king1.py` (blob `38b6a1713618`) writes glb sha256 `5c556f43e7b93f55bc9215b83b765ac3c6dbdf63c18913e37c505852ede269c4`, 2808912 bytes.
- W (C with the fists shorter along their rods, not installed): `pipeline/kings/king1/fists_king1.py` (blob `9099a1a39d78`) writes glb sha256 `795e0d41c198c542c3efcfb402b8b1f7ec7c16b4ee4ead5e340f1cb9a54e1387`, 2808916 bytes.

## Notes as written through the round

Rows stay `stand-in`. Trial only: nothing installed, no acceptance asked, no score. MEASURED = read by code; STATED = my reading; UNKNOWN = not established.
Branch `agent/king1-round28` (from round 27's `agent/king1-robe-crown` at `b34c8341`, which is left as it was); main merged first by merge (`bcfa363d`).

## Machine
- MEASURED: a plain `git fetch origin` (every branch) wrote a 1,354 MB partial pack and filled the disk to 0 MB free; it failed. I removed that partial download only (`.git/objects/pack/tmp_pack_*`, made by that fetch a minute earlier); free again 1,354 MB. Nothing else was removed. From here only `git fetch origin main` is used (2 MB).
- Reserve this round: 1,050 MB (free 1,352 MB at the start; round 27 kept 1,300). Watcher stops the chain under 900 MB. Log: `round28-logs/budget_r28.log`.

## States
- C: the installed king, untouched (glb `314eb5e4…c30a`), the control.
- S: round 27's lower-lip trial (glb `46469161…60a3`), the lower-lip-only candidate.
- U: S with the upper lip's lower rim eased, `pipeline/kings/king1/upperlip_king1.py` (glb `5c556f43e7b93f55bc9215b83b765ac3c6dbdf63c18913e37c505852ede269c4`). Not installed.
- Finish: the installed maps and `left_1` in every state (no satin).

## U, the upper lip's rim (MEASURED by the script; `round28-logs/shape_U.json`)
- Input S. 84 points at 51 places moved (of 14,279 skin points), at most 0.78 mm, mean 0.38 mm (the two rows above the parting 0.6 mm back, about 0.5 mm up); nearest 1.1 mm over the parting, highest 15.0 mm.
- Middle line, shading normal: crest +8.4 to +6.2 degrees; the rim -28.2 to -22.5; the lip's edge on the parting -49.7 to -39.3 (the edge row itself is not moved).
- Steepest turn of the shading normal on the upper lip: 10.9 to 9.1 degrees per mm. Folds over 30 degrees: 5 to 2; over 20: 16 to 10; largest 39.4 to 38.7.
- The parting, the lower lip and all below, the other five pieces, triangles, UVs: equal to S.
- STATED: the upper lip has three rows between its top edge and the parting, and its folds are already near even (29, 39, 33 degrees on the middle line), so with this mesh an easing can only be small unless the lip is made flatter. This trial makes it slightly flatter underneath.

## How the flicker is driven (MEASURED; `round28-logs/flick28.mjs`)
- The engine's `step(5)` and `setHandsMotion(phase)` give the same frames (mean levels equal to three places at four ticks), and the frame changes from tick to tick, so the carried torch's flicker follows the engine's clock. The walk uses `step(5)` before each frame: the same ticks for every state.

## The tree changed under the control (MEASURED)
- Main's merge changed `src/world/gallery/lighting.ts`. C drawn again by this round's tree (`k1_r28_C_look`) against round 27's control (`k1_r26g_original_look`): 33,025 of 4,161,600 pixels differ, by at most 5 levels of 255; in the mouth's place none by more than 1. So every pair of this round is drawn by this round's tree; S is drawn again (gallery camera and head) for that reason.

## Upper lip, S against U: stills (MEASURED, `round28-logs/ulip28.py`; first reading with S from round 27's tree, to be replaced by S of this tree)
- Gallery camera (2720 wide, 3.37 mm a pixel; the upper lip's place is 83 pixels): 41 pixels differ by more than 4 levels, 15 by more than 12, the largest 30 levels (10.4 L*). The place's brightest L* is 72.3 in both; 99th 67.6 (S), 69.6 (U); strongest row step 30.1 L* a pixel in both.
- Head camera (0.9 mm a pixel; 1,069 pixels): 661 differ by more than 4, 362 by more than 12, largest 49. Brightest L* 90.3 (S), 92.4 (U); 99th 88.7, 91.3; median 43.6, 46.5; strongest row step 26.3 (S), 33.9 (U).
- STATED from my own enlargements (4x, not sent): at the gallery camera I cannot tell U from S; at the head camera U's upper lip is a little lighter underneath, and the thin light line over the parting is the same.
- STATED: the easing turns the lip's underside 6 to 10 degrees more toward the front, and the lights are below the mouth, so the rim does not catch less; it catches slightly more. The trial does not lessen the reflection.
- Outline (MEASURED, `sil27.py`, triangles laid through each camera at twice the still's size): S against U: 0 pixels at the gallery camera, head and three-quarter; 29 (7 at the still's size) in profile.

## The whole king beside T-D and LOOK (the round's second part)
- STATED, from the gallery camera's frame beside the sheet (unmarked, my own look): the most visible difference is the two fists: pale blocks of four ridges, about twice as long along their rods as the sheet's hands; then the forearms' depth before the chest, the flat shoulder, the face's height. Crown, discs, collar and robe sit near the sheet.
- MEASURED on the installed glb: a fist's own pieces run 0.384 m and 0.365 m along their rods (0.39 m upright; 0.26 m across). STATED from the sheet: a hand stands about 65 of the figure's 1,294 rows along its rod (0.05 of the height, 0.18 m at 3.5 m) and about 75 rows across (0.20 m).
- The record: round 23 made the fists larger (1.16) at the lead's word "hands larger". This trial does not undo that across the hand; it shortens the fist along the rod only.

## W: the fists shorter along their rods (`pipeline/kings/king1/fists_king1.py`; `round28-logs/shape_W.json`)
- Input C (the installed king; the lip trials are not in it). glb sha256 `795e0d41c198c542c3efcfb402b8b1f7ec7c16b4ee4ead5e340f1cb9a54e1387`. Not installed.
- Each fist's eight own pieces (four fingers, three blocks, the thumb) are scaled to 0.66 along the rod's own line about the wrist's side; the pieces at the wrist follow within 60 mm of the fist.
- MEASURED: along the rod 0.384 to 0.253 m and 0.365 to 0.241 m; fingers' row 0.275 to 0.182 and 0.280 to 0.185; across 0.266 to 0.255 and 0.259 to 0.244; 7,393 points moved, at most 105.6 mm; the body's skin (arms, sleeves, face): 0 points moved, 0 normals re-made; head and crown equal bit for bit; other five pieces equal; triangles 58,096, points 36,061, UVs equal.
- Cost: glb 2,808,912 to 2,808,916 bytes (4 more: the box's numbers in the header); maps untouched.
- The model's box: its front grows 3.4 mm (the front fist's top fingers come down and forward along the leaning rod); other sides equal.
- Outline, C against W (MEASURED): gallery camera 4,396 pixels at twice the still's size (about 1,100 at the still's size, 0.4 per cent of the figure), all at the front fist; head camera 0.

## Upper lip, S against U: the walk under the engine's own flicker (MEASURED, `walkan28.py`, 20 frames of 1360 x 765, 9.9 to 7.7 mm a pixel)
- The upper lip's place is 12 to 21 pixels in these frames. Between S and U, a frame has on average 4.8 pixels over 4 levels and 1.9 over 12; the largest difference in any frame 26 levels (8.9 L*; the frames' largest average 5.8 L*).
- The place's brightest L* runs 69.5 to 83.5 over the walk in S and the same in U; its change from frame to frame is 1.90 L* on average, 5.10 at the most, in S and the same in U. Strongest row step, average 28.6 (S), 28.8 (U); largest 33.6, 34.0.
- STATED: the flicker and the walk move the lip's light by far more (14 L* over the walk, up to 5 a frame) than U differs from S (2 pixels of a frame over 12 levels). In my own enlargement of the frames I cannot tell the two apart.
- The gate: the upper-lip change is NOT visible at the intended viewing distance (STATED from the stills and frames; the numbers above MEASURED). It is not pursued further. The thin light line on the upper lip's rim stays in C, S and U alike.

## Upper lip, S against U: stills by this round's tree (MEASURED, `round28-logs/stills28_SU.log`; they replace the first reading above and agree with it)
- S by round 27's tree against S by this tree, the mouth's place at the gallery camera: at most 2 levels.
- Gallery camera, upper lip (83 pixels): 41 pixels over 4 levels, 15 over 12, largest 30 levels (10.4 L*); brightest 72.3 in both; 99th 67.6 (S), 69.6 (U); strongest row step 30.1 in both. Outside the mouth: no pixel over 4.
- Head camera, upper lip (1,069 pixels): 661 over 4, 362 over 12, largest 49; brightest 90.3 (S), 92.4 (U); strongest row step 26.3 (S), 33.9 (U). Under the parting 5 pixels differ.
- For scale, C against S (round 27's lower-lip change) at the gallery camera, under the parting: 100 pixels over 12 levels, largest 20.9 L*; brightest 88.4 (C), 85.3 (S); strongest row step 39.0 (C), 30.1 (S). U changes neither of those two numbers.

## The walk under flicker with the control: C, S, U (MEASURED, `walkan28.log`; the same 20 frames, clock and path for each)
- Upper lip, pixels a frame differing by over 12 levels (mean): C against S 4.5, C against U 6.8, S against U 1.9. Whole mouth: C against S 8.3, S against U 1.9.
- Brightest L* in the mouth over the walk: C 76.2 to 85.3; S and U 75.4 to 83.5. Strongest row step (mean, largest): C 33.6, 40.3; S 28.6, 33.6; U 28.8, 34.0.
- STATED: what measures in the walk is round 27's lower-lip change (the step falls by about 5 of 34). The upper-lip change adds nothing that measures there. The gate stands: not pursued.

## W against C: stills (MEASURED, `wan28.py`, whole-frame difference; each pair drawn by this tree with the original finish)
- Gallery camera: 9,275 pixels differ by over 12 levels (0.22% of the frame), all within columns 212 to 428, rows 422 to 564 (the fists); in the rest of the frame 3 pixels over 12 (largest 21).
- Whole figure at T-D's framing: 16,296 pixels over 12 levels, all within columns 1252 to 1474, rows 543 to 700 (the fists).
- Head camera: the fists' tops enter the frame's lowest 62 rows and differ there; above row 1400 no pixel differs by more than 1 level: the face is the same picture.
- STATED (own reading of the unmarked pairs): W's fists are near the sheet's hands in length and read as hands gripping the rods; in C they read as blocks that hide the collar's lower edge. W's finger ridges sit closer together (squashed along the rod), and the fists stay paler than the arms: neither is addressed. Round 23 enlarged the fists at the lead's word; W shortens them along the rod only and keeps their width, so this is a trial for the lead's eye.

## W against C: the walk under flicker, and the cost (MEASURED, `wan28.py`, `round28-logs/wan28.json`)
- Film tier, the same 20 frames: a frame has on average 1,119 pixels differing by over 12 levels (0.108% of the frame; most 1,448), all within columns 649 to 830, rows 309 to 451 of the 1360 x 765 frame (the fists). Nothing else in the frame differs by that much.
- Film tier, seconds a frame (mean; least; most), each walk alone on the machine: C 30.55; 29.4; 33.1. W 30.24; 29.3; 32.9. S 30.36; 29.6; 32.3. U 30.29; 28.7; 33.3. No state costs more than another beyond the spread between frames.
- Counts that set the cost at any tier: triangles 58,096, points 36,061, pieces, UVs, maps and material equal in C and W; file 2,808,912 (C), 2,808,916 bytes (W).

## W against C at the lighter tier (MEASURED; `round28-logs/r28play.sh`, `r28play2.sh`)
- The engine's tiers are rough, preview and film. I read "playable" as the preview tier (STATED). The same walk, 6 frames of 1360 x 765, each run alone on the machine.
- Seconds a frame (mean of 6): C 8.50; C drawn a second time 8.48; W 8.48. Pixels a frame over 12 levels: C against C again 0 to 2 (the tier's own noise); C against W 821 to 944 (the fists).
- My error, corrected: the first "W" run at this tier was started after `public/assets` had been restored, so the session built C again (its code hash equals C's). It is kept under the name `k1_r28p_C2` as the second C above. W was then drawn with its glb in place (code hash `fbff34ff`, the film walk's W) and the installed file restored (sha256 read back: `314eb5e4…`).
- This is the time to draw and read back one frame in the capture harness, not a frame rate on a player's machine: that stays UNKNOWN. The counts are equal.

## Disk (MEASURED)
- Reserve 1,050 MB for every render job (each counted before it started, `budget_r28.log`; lowest while a job ran: see that log). After the last render had ended, the last proof push took free disk to 1,039 MB; the working copies of pictures already in the pushed proof ref (bytes compared by sha256 against the ref first, `round28-logs/r28_removed_copies.log`) were then removed: 1,069 MB. No original, still, scene or unpushed file was removed.

## The walk under flicker, every pair (MEASURED; `walkan28.py`)

```
C_vs_S_upper           px 12..21  mm/px 9.9..7.7  over4: mean 11.6 max 16  over12: mean 4.5 max 10  largest 39  dL* max: mean 8.89 max 13.53  outside over12: max 6
C_vs_U_upper           px 12..21  mm/px 9.9..7.7  over4: mean 16.6 max 23  over12: mean 6.8 max 14  largest 39  dL* max: mean 8.97 max 13.53  outside over12: max 6
S_vs_U_upper           px 12..21  mm/px 9.9..7.7  over4: mean 4.8 max 8  over12: mean 1.9 max 4  largest 26  dL* max: mean 5.78 max 8.93  outside over12: max 2
C_vs_S_mouth           px 32..60  mm/px 9.9..7.7  over4: mean 23.1 max 32  over12: mean 8.3 max 14  largest 39  dL* max: mean 9.46 max 13.53  outside over12: max 2
C_vs_U_mouth           px 32..60  mm/px 9.9..7.7  over4: mean 28.2 max 40  over12: mean 10.6 max 18  largest 39  dL* max: mean 9.46 max 13.53  outside over12: max 0
S_vs_U_mouth           px 31..59  mm/px 9.9..7.7  over4: mean 4.8 max 8  over12: mean 1.9 max 4  largest 26  dL* max: mean 5.78 max 8.93  outside over12: max 2
C        upper  brightest L*: 69.0..85.3, frame to frame: mean 1.42, largest 5.70; strongest row step: mean 33.6, largest 40.3
S        upper  brightest L*: 69.5..83.5, frame to frame: mean 1.90, largest 5.10; strongest row step: mean 28.6, largest 33.6
U        upper  brightest L*: 69.5..83.5, frame to frame: mean 1.90, largest 5.10; strongest row step: mean 28.8, largest 34.0
C        mouth  brightest L*: 76.2..85.3, frame to frame: mean 1.05, largest 4.70; strongest row step: mean 33.6, largest 40.3
S        mouth  brightest L*: 75.4..83.5, frame to frame: mean 1.15, largest 3.00; strongest row step: mean 28.6, largest 33.6
U        mouth  brightest L*: 75.4..83.5, frame to frame: mean 1.15, largest 3.00; strongest row step: mean 28.8, largest 34.0
```

## Stills, pair by pair (MEASURED; `ulip28.py`, one line a pair)

```
{"view": "look", "place": "upper", "A": "k1_r27_S_look", "B": "k1_r28_U_look", "mm_per_px": 3.37, "place_pixels_raw": 83, "place_pixels": 182, "over1": 62, "over2": 50, "over4": 41, "over12": 15, "max": 30, "mean": 3.462, "dL_max": 10.41, "dL_mean": 1.161, "L_A": [45.4, 67.6, 72.3], "L_B": [45.7, 69.6, 72.3], "row_step_max": [30.13, 30.13], "outside_over4": 27, "outside_over12": 3, "outside_max": 21}
{"view": "look", "place": "upper", "A": "k1_r26g_original_look", "B": "k1_r28_C_look", "mm_per_px": 3.37, "place_pixels_raw": 82, "place_pixels": 179, "over1": 0, "over2": 0, "over4": 0, "over12": 0, "max": 1, "mean": 0.034, "dL_max": 0.37, "dL_mean": 0.005, "L_A": [47.2, 76.6, 81.5], "L_B": [47.2, 76.6, 81.5], "row_step_max": [38.9, 39.01], "outside_over4": 13, "outside_over12": 0, "outside_max": 5}
{"view": "look", "place": "lower", "A": "k1_r27_S_look", "B": "k1_r28_U_look", "mm_per_px": 3.37, "place_pixels_raw": 205, "place_pixels": 341, "over1": 38, "over2": 32, "over4": 26, "over12": 12, "max": 30, "mean": 1.249, "dL_max": 10.41, "dL_mean": 0.419, "L_A": [55.4, 83.4, 85.3], "L_B": [55.4, 83.4, 85.3], "row_step_max": [30.13, 30.13], "outside_over4": 42, "outside_over12": 6, "outside_max": 21}
{"view": "look", "place": "lower", "A": "k1_r26g_original_look", "B": "k1_r28_C_look", "mm_per_px": 3.37, "place_pixels_raw": 205, "place_pixels": 341, "over1": 0, "over2": 0, "over4": 0, "over12": 0, "max": 1, "mean": 0.029, "dL_max": 0.37, "dL_mean": 0.005, "L_A": [54.2, 87.3, 88.4], "L_B": [54.2, 87.3, 88.4], "row_step_max": [38.9, 39.01], "outside_over4": 13, "outside_over12": 0, "outside_max": 5}
{"view": "head", "place": "upper", "A": "k1_r27_S_head", "B": "k1_r28_U_head", "mm_per_px": 0.9, "place_pixels_raw": 1069, "place_pixels": 1449, "over1": 999, "over2": 846, "over4": 661, "over12": 362, "max": 49, "mean": 8.314, "dL_max": 17.75, "dL_mean": 2.643, "L_A": [43.6, 88.7, 90.3], "L_B": [46.5, 91.3, 92.4], "row_step_max": [26.33, 33.92], "outside_over4": 56, "outside_over12": 0, "outside_max": 11}
{"view": "head", "place": "lower", "A": "k1_r27_S_head", "B": "k1_r28_U_head", "mm_per_px": 0.9, "place_pixels_raw": 2752, "place_pixels": 3248, "over1": 5, "over2": 5, "over4": 5, "over12": 5, "max": 23, "mean": 0.062, "dL_max": 8.1, "dL_mean": 0.017, "L_A": [64.2, 93.6, 94.3], "L_B": [64.2, 93.6, 94.3], "row_step_max": [44.19, 44.19], "outside_over4": 712, "outside_over12": 357, "outside_max": 49}
{"view": "look", "place": "upper", "A": "k1_r28_S_look", "B": "k1_r28_U_look", "mm_per_px": 3.37, "place_pixels_raw": 83, "place_pixels": 182, "over1": 62, "over2": 50, "over4": 41, "over12": 15, "max": 30, "mean": 3.434, "dL_max": 10.41, "dL_mean": 1.156, "L_A": [45.4, 67.6, 72.3], "L_B": [45.7, 69.6, 72.3], "row_step_max": [30.13, 30.13], "outside_over4": 0, "outside_over12": 0, "outside_max": 4}
{"view": "look", "place": "lower", "A": "k1_r28_S_look", "B": "k1_r28_U_look", "mm_per_px": 3.37, "place_pixels_raw": 205, "place_pixels": 341, "over1": 36, "over2": 32, "over4": 26, "over12": 12, "max": 30, "mean": 1.188, "dL_max": 10.41, "dL_mean": 0.406, "L_A": [55.4, 83.4, 85.3], "L_B": [55.4, 83.4, 85.3], "row_step_max": [30.13, 30.13], "outside_over4": 15, "outside_over12": 3, "outside_max": 20}
{"view": "head", "place": "upper", "A": "k1_r28_S_head", "B": "k1_r28_U_head", "mm_per_px": 0.9, "place_pixels_raw": 1069, "place_pixels": 1449, "over1": 1002, "over2": 845, "over4": 661, "over12": 362, "max": 49, "mean": 8.32, "dL_max": 17.75, "dL_mean": 2.648, "L_A": [43.6, 88.7, 90.3], "L_B": [46.5, 91.3, 92.4], "row_step_max": [26.33, 33.92], "outside_over4": 57, "outside_over12": 0, "outside_max": 11}
{"view": "head", "place": "lower", "A": "k1_r28_S_head", "B": "k1_r28_U_head", "mm_per_px": 0.9, "place_pixels_raw": 2752, "place_pixels": 3248, "over1": 5, "over2": 5, "over4": 5, "over12": 5, "max": 23, "mean": 0.033, "dL_max": 8.1, "dL_mean": 0.012, "L_A": [64.2, 93.6, 94.3], "L_B": [64.2, 93.6, 94.3], "row_step_max": [44.19, 44.19], "outside_over4": 713, "outside_over12": 357, "outside_max": 49}
{"view": "look", "place": "lower", "A": "k1_r28_C_look", "B": "k1_r28_S_look", "mm_per_px": 3.37, "place_pixels_raw": 207, "place_pixels": 343, "over1": 243, "over2": 220, "over4": 185, "over12": 100, "max": 61, "mean": 10.274, "dL_max": 20.86, "dL_mean": 3.377, "L_A": [54.5, 87.3, 88.4], "L_B": [55.4, 83.4, 85.3], "row_step_max": [39.01, 30.13], "outside_over4": 38, "outside_over12": 21, "outside_max": 31}
{"view": "look", "place": "mouth", "A": "k1_r27_S_look", "B": "k1_r28_S_look", "mm_per_px": 3.37, "place_pixels_raw": 283, "place_pixels": 436, "over1": 2, "over2": 0, "over4": 0, "over12": 0, "max": 2, "mean": 0.053, "dL_max": 0.73, "dL_mean": 0.01, "L_A": [52.3, 83.3, 85.3], "L_B": [52.3, 83.3, 85.3], "row_step_max": [30.13, 30.13], "outside_over4": 27, "outside_over12": 3, "outside_max": 21}
```

## Render budget (each job counted before it was started)

```
02:33:05 look C started: free 1346 MB, peak allowed 15 MB, left at the worst 1331 MB (reserve 1050 MB)
02:36:14 look C ended: free 1337 MB
02:36:34 look U started: free 1335 MB, peak allowed 15 MB, left at the worst 1320 MB (reserve 1050 MB)
02:39:40 look U ended: free 1327 MB
02:39:40 head U (head) started: free 1327 MB, peak allowed 30 MB, left at the worst 1297 MB (reserve 1050 MB)
02:41:42 head U ended: free 1322 MB
02:41:42 walk U started: free 1322 MB, peak allowed 45 MB, left at the worst 1277 MB (reserve 1050 MB)
02:52:47 walk U ended: free 1262 MB
02:53:07 walk S started: free 1262 MB, peak allowed 45 MB, left at the worst 1217 MB (reserve 1050 MB)
03:04:12 walk S ended: free 1230 MB
03:04:12 look S started: free 1230 MB, peak allowed 15 MB, left at the worst 1215 MB (reserve 1050 MB)
03:07:26 look S ended: free 1212 MB
03:07:26 head S (head) started: free 1212 MB, peak allowed 30 MB, left at the worst 1182 MB (reserve 1050 MB)
03:09:23 head S ended: free 1208 MB
03:09:44 walk C started: free 1207 MB, peak allowed 45 MB, left at the worst 1162 MB (reserve 1050 MB)
03:20:53 walk C ended: free 1173 MB
03:20:53 head C (head) started: free 1173 MB, peak allowed 30 MB, left at the worst 1143 MB (reserve 1050 MB)
03:22:50 head C ended: free 1169 MB
03:22:53 still C (front) started: free 1169 MB, peak allowed 30 MB, left at the worst 1139 MB (reserve 1050 MB)
03:25:03 still C (front) ended: free 1163 MB
03:25:25 look W started: free 1163 MB, peak allowed 15 MB, left at the worst 1148 MB (reserve 1050 MB)
03:28:34 look W ended: free 1142 MB
03:28:34 still W (front) started: free 1142 MB, peak allowed 30 MB, left at the worst 1112 MB (reserve 1050 MB)
03:30:38 still W (front) ended: free 1135 MB
03:30:38 still W (head) started: free 1135 MB, peak allowed 30 MB, left at the worst 1105 MB (reserve 1050 MB)
03:32:35 still W (head) ended: free 1131 MB
03:32:35 walk W started: free 1131 MB, peak allowed 45 MB, left at the worst 1086 MB (reserve 1050 MB)
03:43:38 walk W ended: free 1079 MB
03:43:40 preview walk W (6 frames) started: free 1079 MB, peak allowed 12 MB, left at the worst 1067 MB (reserve 1050 MB)
03:45:22 preview walk W ended: free 1070 MB
03:45:41 preview walk C (6 frames) started: free 1070 MB, peak allowed 12 MB, left at the worst 1058 MB (reserve 1050 MB)
03:47:04 preview walk C ended: free 1061 MB
03:47:53 preview walk W (6 frames, W in place) started: free 1080 MB, peak allowed 12 MB, left at the worst 1068 MB (reserve 1050 MB)
03:49:37 preview walk W ended: free 1071 MB
```

## Proof pictures and motion (branch `agent/king1-proofs-round28`, never merged)

Commit `57da49c9a81de93836b2725bed10479a2e54c2ce`. Each file's sha256 is read back from git (`git cat-file`):

| File under `proofs/king1/round28/` | sha256 | bytes |
|---|---|---|
| `r28_fists_close_C_W.png` | `ff630a15aa54aadc655d6ef5dc787f5cf9e773eb8cafc0acefe560ef1f966576` | 826685 |
| `r28_front_TD_C_W.png` | `b9937a37f5516e99ca1e24dea87698d7405c066b10dc9cb582d1e0b89604f761` | 3825638 |
| `r28_gallery_C_S27tree_U.png` | `6424926c79fed5fc1de5231f33cf172e848532ceb37f635fe7ffae67a5895073` | 1835057 |
| `r28_gallery_C_S_U.png` | `a8c31245936483da1dcc197bee4127b816ff820414daa168b22473823857ae3e` | 1779092 |
| `r28_gallery_C_W.png` | `0e30b79641e5cf4c8c553523100ce11412183677f29939366072edd030ab29c3` | 2447061 |
| `r28_gallery_full_C.png` | `1a72c2aecbf9e938d04b3c3a7497db1d5489f767d8e85d14e7eb076e6dcd4bf8` | 5403378 |
| `r28_gallery_full_U.png` | `6e068ce8e87aeef21bb94ed94060175d2e501d7b5c5c8b48018f255c5bb3727f` | 5403362 |
| `r28_head_C_W.png` | `aef7ccef3757dee8377d27a157291795a571d5a44766328cfeaa9db00f71a5a9` | 2021721 |
| `r28_head_S27tree_U.png` | `905f179e6494fb2896237a29d256ccbbad950394e0a8658c6b83ce7788142258` | 2051304 |
| `r28_head_S_U.png` | `6519f55e2a61cec9b0427d1e40c0bcf70cec54386adabdc0da9edfa6f6ddaec0` | 2006500 |
| `r28_walk_fists_x3_C_W.mp4` | `2c5bf7732af0fd6856ff8d82dfc560325b6f9dd88b4a5f655a4798f322f2cc1e` | 3736577 |
| `r28_walk_frames_C_S_U.png` | `7630574a4b2f2bfe237f6b10b1cd682952e8a62c3c231bd2b8928f97f834d17d` | 4571903 |
| `r28_walk_frames_C_W.png` | `230ef72d190ca401cad03433bd6a2fcbb8c8d696bc8ea19ec989ab33fca0143a` | 3048368 |
| `r28_walk_frames_S_U.png` | `24bb5419fc17934d097245a6884a2ff6ced5bff6ec48b9a3ec16cf2c2294f163` | 3047971 |
| `r28_walk_head_x4_C_S_U.mp4` | `c9060e8aefa65739f6d9f2d65923305fa1e73ef2b504d54f95db353ee81092b1` | 3718615 |
| `r28_walk_head_x4_S_U.mp4` | `fe53865487afbad8a854a2d6440202bd40c17080cbf1d7b2132e20000e8fa8af` | 2483117 |
| `r28_walk_whole_C_W.mp4` | `3ee473bbafdc94899b9ab7d083a731e2303f3da2d5d08a7ba2240f563cc4d7f8` | 5272326 |

C = the installed king; S = round 27's lower-lip-only trial; U = S with the upper lip's rim eased; W = C with the fists shorter along their rods. Original finish in all. Strips are native cuts side by side in the order of the file's name, no marks. `*_full_*` are whole frames as rendered. `S27tree` = S as round 27's tree drew it (the first looks, before this tree's S was drawn). The mp4 files have no audio stream; `x4` in a name = enlarged four times (lanczos), otherwise native.

`r28_front_TD_C_W.png`: the approved sheet's King 1 (T-D), then C and W at that framing. `r28_fists_close_C_W.png`: a native cut of the same whole-figure stills. `r28_walk_whole_C_W.mp4`, `r28_walk_fists_x3_C_W.mp4` (enlarged three times): the 20 walk frames at 12 a second, played three times, no audio stream. The working copies of these pictures under `out/work/king1/pic28/` were removed after their bytes were compared with this ref (disk); the ref holds them.

## Gates

Run on the committed tree with the installed (untouched) king, after every render job had ended; `dist` re-built from that tree first.

```
tree a0f22f12912ca0e4118e8c5fb0b70bb5ce7b9434 start 03:55:45
typecheck exit 0
dist-check exit 0
still-fresh exit 0
end 03:59:27
--- typecheck (tail)
> desert-tomb-expedition@0.0.0 typecheck
> tsc --noEmit

--- dist-check (tail)
  www.w3.org (1601; name; three and the headset SDK): the names of the XHTML, SVG and XLink namespaces given to createElementNS; a name, not a file
the build record that ships (build-record.json) names the machine that built it: no
shipped third-party notices (THIRD-PARTY-NOTICES.txt): present and valid (82039 bytes)
dist-check: PASS
--- still-fresh (tail)

stdout | tools/still-fresh.test.mjs > Engine.still() freshness across views (Task 80) > gallery.look after gallery.look.clay (and after other views) in one Engine matches a fresh Engine pixel for pixel
free disk: 1.0 GB; work.freeDiskGb asks 10 GB -- SHORT

 ✓ tools/still-fresh.test.mjs (1 test) 207085ms
   ✓ Engine.still() freshness across views (Task 80) > gallery.look after gallery.look.clay (and after other views) in one Engine matches a fresh Engine pixel for pixel  207083ms

 Test Files  1 passed (1)
      Tests  1 passed (1)
   Start at  10:55:59
   Duration  207.84s (transform 56ms, setup 0ms, collect 453ms, tests 207.09s, environment 0ms, prepare 78ms)

```

- `git status` after the last job: 0 changed files under `public`, `src`, `pipeline`.
- `__pycache__` under `pipeline`: 0.
- No file imports `bpy`: 0 under `pipeline/kings/king1`.
- The gates were run twice. First on tree `b1ae53f8` (main `b80da819` merged) from 03:50:25 to 03:54:12: all three exit 0 (`round28-logs/gate_r28_summary_first.log`). Main then moved once more (a pillars report and a test file) and was merged at the next push; the run above is on that tip, `a0f22f12` (main `345f4aa1` merged). A merge of main at the last push of this round, if main moves again, is not gated.

## `left_1` (unchanged this round)

exposure 0.94, contrast 1.75, roughnessFloor 0.32, mirrorFill 0.68, kneeStart 0.33, kneeCeiling 2.6, cavityFloor 0.6, grainRoughness 0.02, grainColour 0.02, paintContrast 0.

## Open and UNKNOWN

- UNKNOWN: whether the lead's eye finds the lip's thin light line distracting in the film itself; this round only shows that the upper-lip easing does not change it at the gallery camera or in the walk, and that close it is slightly brighter, not dimmer.
- UNKNOWN: whether a wholly re-cut upper lip (more rows of mesh, a rolled rim) would lessen the line; this mesh has three rows there, and the hall's lights are all below the mouth.
- STATED, not MEASURED by code: the sheet's hand sizes (read from the unmarked sheet by eye: about 65 of 1,294 rows along the rod, about 75 across).
- UNKNOWN: whether the shorter fists agree with the lead's word of round 23 ("hands larger"); W keeps the fists' width and depth and shortens them along the rod only. It is a trial for the lead's eye.
- NOT done this round: the fists' pale, ridged look (their finish and finger form), the forearms' depth before the chest, the flat shoulder, the face's height against the sheet. Each is a separate change.
- UNKNOWN: the frame rate on a player's machine. At the preview tier the harness draws one frame of the walk in 8.50 s (C) and 8.48 s (W) (MEASURED), and the counts that set the cost are equal; no frame was timed in a live player.
- The freshness test has failed once under load in an earlier round by one pixel (cause UNKNOWN); it is run here only after every render has ended.
