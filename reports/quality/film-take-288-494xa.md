# Film take 288: pieces 6 and 29 redrawn, joined with take 249b

Written 12:35 PM MT, Dec 29, 2026. Job 494xa, GPU and headset measurer. Measure only: nothing in the game was changed by me.

**Headless page on a cloud T4 (one T4 for each piece; the join on a cloud machine without a GPU). No headset, no real Quest: real Quest 3 UNKNOWN.** 1080p60 preview only: no 4K, no final render, no sound, no paid sound call, nothing published, nothing to main. All figures MEASURED unless marked.

**Verdict: DONE. Pieces 6 and 29 drawn on the first try with 0 page errors, joined with the other 30 pieces of take 249b into /results/film-preview-288. The other 30 pieces measure unchanged.**

This ran on Gallery Hall's LIST 288 (12:08 PM MT), which rests on the Lead's Order 288 (STATED by Gallery Hall), under the Lead's standing word for builders' numbered lists.

## Build

- Branch film/hide-prompts-197 @ 27cc8251e1508cd12968a7ceaffd158eed3061dd, code hash 871b3899849f (the hash Gallery Hall named), 1,011 of 1,011 files identical to the checkout on the cloud machine. Page code 2d0187d6df70.
- Same wrapper as takes 197 to 249b (film-preview-197.sh, sha256 42891f8b93279e10), same commands.

## The two pieces

| Piece | Shot, eye | Ticks | Frames | Size | Page errors | Try | Seconds | Frame bytes | Call |
|---|---|---|---|---|---|---|---|---|---|
| 6 | m2-s1, T-J | 3051 to 3410 | 360 of 360 | 1920x1080 at 60, film tier, words not drawn | 0 | 1 | 459 | 783,498,993 | fc-01MB1KETY59CT0VADZC00880MJ |
| 29 | m9-s1, S12 | 21216 to 21575 | 360 of 360 | 1920x1080 at 60, film tier, words not drawn | 0 | 1 | 608 | 926,969,892 | fc-01MB1KEV486GMDN605817T0E4A |

Both sent 12:12:10 PM MT, back by 12:22 PM.

## The join

- Call fc-01MB1M2KNNKDYCA3XP70F16XYT, sent 12:22:58 PM, back 12:32 PM MT, exit 0. Base take /results/film-preview-249b (read only), pieces 6 and 29 from this take; 32 pieces joined, none left out.
- 9,840 frames, 164.000 s, no sound stream.
- 1080p: /results/film-preview-288/out/Desert Tomb Expedition - Film Preview - 1920x1080 60fps.mp4, 185,785,996 bytes, sha256 b7be30594d3c350cfd89018967885f4fe2860c5a75c34b5cb2ba4cb78da12973. Volume dte-494xa-results. Kept on the volume.
- 1080p copy of at most 150 MB: .../out/delivery/Desert Tomb Expedition - Film Preview - 1920x1080 60fps delivery.mp4, 139,087,965 bytes, sha256 120b4b3077e9d0215d910d9efa6727470a880e0440dadb079d8e23bf963ab152.
- 720p check copy (h264, 1280x720, 60 a second, 9,840 frames): 41,848,656 bytes, sha256 eb756f41a9000226134733db66185c90b3efec38fb646686c4daa43c66e62452. The local copy matches this sha256.
- Takes 249 and 249b were not written to.

## Change against take 249b

Measured between the two 720p check copies, frame by frame at 640x360 grey (tools/measure-494xa/diff249b.py). Both copies are encoded again, so an unchanged piece still shows a small difference.

| Piece | Share of the picture moved by over 24 grey, mean | Largest in one frame | Mean brightness 249b to 288 |
|---|---|---|---|
| 6 (frames 960 to 1319) | 13.12 % | 30.90 % | 79.0 to 80.6 |
| 29 (frames 8400 to 8759) | 0.24 % | 0.44 % | 93.8 to 94.1 |
| The other 30 pieces (9,120 frames) | 0.004 % | 0.07 % | 68.3 to 68.3 |

- Pieces 1 to 5, 7 to 28 and 30 to 32: each at or under 0.02 % mean; unchanged.
- Piece 6, by frame (1280x720 check copy, grey): first frame 76.6, middle 82.2, last 82.0. Gallery Hall's own figure was 74.0 to 80.2 (STATED, 960x540, another machine and copy; not compared closely).
- Piece 6, last frame, bottom 40 rows of the picture: 23.9 grey in take 249b, 67.8 in take 288. By my look the dark strip along the bottom edge is gone; a small dark dune corner still shows at the bottom right of the last frame.
- Piece 29, by frame: first 89.6, middle 90.6, last 101.1 (Gallery Hall: about 88 to 99, STATED). By my look at the middle frame of the check copy, no dark dots show in the dust or on the sand.

## What this does not show

- A look at single frames of the 720p copy, not of every 1080p frame.
- Other pieces that show the Gallery collapse were not redrawn (not on the list), so they still come from the earlier build.

## Files

- Tools: tools/measure-494xa/job_film.py (take profile 288), filmmany288.sh, filmwait288.sh, filmjoin288.sh.
- Not in git: out/work/494xa/gpu/film-288-*.json, out/work/494xa/film288/.
