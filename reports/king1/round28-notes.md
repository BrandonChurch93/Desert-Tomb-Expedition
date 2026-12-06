# King 1, round 28: notes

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
