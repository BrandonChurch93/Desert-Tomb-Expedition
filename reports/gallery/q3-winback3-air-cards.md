# Gallery hall, quality 3, win-back 3: air cards are not drawn where the camera sees only their faded part (in work)

Branch `quality3/hall`, on top of `c181ef3825a8bffa0e5af8fbad8a88fa87a7cfdb` (win-back 1, the lamp list). A cost
trial for the near-door walking view (lead's order of Dec 11, 10:03 AM MT, conditions of 11:07 AM MT, steps named
again at 3:41 PM MT). Third of the three cuts. The second cut, one mirror read on the south end wall, was tried and
NOT kept; it is at the end of this report.

## What changed

- `src/world/gallery/fire/litAir.ts`. The hall's lit air is drawn on flat cards: the fans of light under each lit
  torch (two sheets a torch), ten floor dust banks and five haze veils. Each card's own fragment program fades it to
  exactly nothing close to the camera: a fan sheet within 2.4 m, a bank or a veil within 1.8 m (`proxFade`, a
  `smoothstep` whose lower edge is that distance). Until now such a card was still drawn, and every pixel of it was
  worked out and added as nothing. Now, before each draw of a card, the part of it that the camera sees is worked
  out on the processor (the card cut by the six sides of the view), and when the farthest point of that part is
  inside the fade distance by at least 2 mm, or no part is seen at all, the draw is made empty for that one draw.
  The card's range is set whole again straight after the draw.
- The two fade distances are now named (`AIR_FAN_NEAR_FADE_M`, `AIR_DUST_NEAR_FADE_M`) and the two programs take
  them from those names, so the cut and the fade cannot drift apart. The program text is the same as before.
- Only a card wearing its own material is cut; a view that swaps materials (the clay view) draws every card as
  before. The rolling floor dust sheets, which do not fade near the camera, the motes, the embers and the fires are
  not touched.
- `src/world/gallery/fire/airCardCull.test.ts`, new: five tests (a card wholly in view: its farthest corner; a wide
  card close in front: only the piece inside the view counts; a card behind or beside the camera: nothing seen; the
  same card and camera always give the same answer; near the south door the cards the camera stands in are drawn
  empty, the others whole, and every card is whole again after each draw).
- Nothing else: no stone, kings, scorpion, sand, escape state, shared shader chunk, draw order, collision, route or
  sound.

## MEASURED

Software renderer (ANGLE SwiftShader), 1280x720, page `?mode=capture&tier=rough&scene=blockout`, site served from
memory (`/dev/shm/q3`, the lead's option C, the same path for every leg), Dec 11, 2026, 4:36 to 5:41 PM MT. Trial
build code `564cf73fd721`, head build (`c181ef38`) code `1cb7702338f7`, build of `53f9fc8e` code `f04d41cc4388`,
base build (`ccb370ec`, same hall as `242c116b`) code `9ea7a636ef1b`; the four codes were read from the builds' own
records before and after the run.

### Pictures, trial against head `c181ef38`

One page a build, in the order head, trial, head again. Pixels that differ, of 921,600, and the greatest difference
of 255 (red, green, blue):

| view | trial against first head page | trial against second head page | the two head pages against each other |
| --- | --- | --- | --- |
| near-door walking, fires lit | 0 | 0 | 0 |
| near-door walking, fires out | 0 | 0 | 0 |
| gallery-back-rough, fires lit | 0 | 0 | 0 |
| gallery-back-rough, fires out | 0 | 0 | 0 |
| gallery-fwd-rough, fires lit | 0 | 1 (24, 8, 1) | 1 (24, 8, 1) |
| gallery-fwd-rough, fires out | 0 | 2 (41, 16, 1) | 2 (41, 16, 1) |
| gallery.test, rough | 0 | 0 | 0 |
| gallery.test, film | 0 | 23 (5, 4, 4) | 23 (5, 4, 4) |
| gallery.look, rough | 0 | 2 (168, 93, 58) | 2 (168, 93, 58) |
| gallery.look, film | 1 (1, 1, 1) | 13 (12, 6, 2) | 14 (12, 6, 2) |

Mean difference per channel: 0.0002 of 255 or less in every cell. The trial page is the same as the first head page
at nine views and one pixel apart at the tenth; what it differs by from the second head page is what the two head
pages differ by from each other.

Against `53f9fc8e` (the judged 7.4 build) the trial stands where the head stands: near-door fires lit 123,690 pixels
at most 1 of 255 (mean 0.1041, 0.0327, 0.0042), gallery.look rough 16,636 at most 1, gallery.test rough 19,172 at
most 1; all of it is win-back 1.

### One page, the cut on and off (128 steps)

The strongest reading. One page of the trial build; at every step of both walks below the picture was drawn twice:
with the cards' hooks as built, and with the hooks taken off (every card drawn whole, which is what the head does;
the program text is the same in both builds).

- 128 steps, 0 pixels differ at every one of them. Draw calls equal at every step.
- The cut was at work in 106 of the 128 steps (up to 14 card draws made empty in one step).

### Walks, one page a build

- Through the doorway (60 steps: the aisle z -77 to -68.5 both ways, 0.1 m steps across z -71.2 to -70.3 both ways,
  two slanted views, one grazing the wall, one close to the jamb): trial against head 17 pixels in 15 steps, one or
  two a step, all in the steps that look north into the hall, greatest (153, 79, 56); 0 pixels in the 45 other
  steps. The two head pages against each other: 1 pixel in 1 step.
- The length of the hall (68 steps of 0.6 m, z -72 to -92 looking north, and back looking south): 102 pixels in 28
  steps, at most 11 a step, greatest (156, 87, 59). Draw calls equal at every step of both walks.
- What those pixels are, by code: slivers one pixel wide and one to five tall, flame coloured, in places that mirror
  each other left and right of the aisle. At the eight doorway-walk pixels looked at, the two head pages agree and
  the trial page is darker.
- They are not the cut. Two fresh pages, one of each build, drawn at three of those steps: at
  step tout 70.50, pixel (1110, 348), the trial page read (161, 81, 23) and the head page (8, 2, 1), the reverse of
  the walk pages; the same reversal at step tout 70.70, pixels (155, 334) and (151, 290). On each of these two pages
  the values stayed the same when the step was drawn again and when the cards' hooks were taken off and put back.
  So each such pixel has two states, a page holds one of them for as long as it lives, and both builds show both.
  With the one-page reading above (0 of 128 steps) the walk's pixels are differences between pages, which the head
  has too (the table above shows the same kind between its own two pages).
- Why a page holds one state or the other is UNKNOWN (not looked for; it is in the fires, not in the air cards).

### Frame time, one page a leg, base / trial / head / trial / base, 30 draws a leg

Fires lit (after `still('gallery.test')`), rough tier. Percent is against the mean of the two base medians.

| view | base median (least) ms | trial median (least) ms | head median (least) ms | trial | head |
| --- | --- | --- | --- | --- | --- |
| near-door walking | 1537.7 (1485.1), 1564.8 (1509.0) | 1646.9 (1573.7), 1673.8 (1607.5) | 1729.5 (1660.2) | +7.03 % | +11.49 % |
| gallery.look (rough draw) | 2264.5 (2179.0), 2317.8 (2216.9) | 2223.7 (2160.8), 2215.7 (2142.3) | 2221.0 (2118.5) | -3.12 % | -3.06 % |

Base spread 1.75 % (near-door) and 2.33 % (gallery.look). Near the door the trial is 69 ms a draw under the head
(1729.5 to 1660.35), which is 4.0 % of the head. Draw calls and triangles: near-door base 145 / 356,271, head
146 / 356,325, trial 146 / 356,299 (13 cards made empty); gallery.look base 254 / 1,138,724, head and trial
254 / 1,129,754 (no card is wholly inside its fade there).

An earlier short reading (12 draws a leg, head, trial, head, trial): head 1725.5 and 1716.5, trial 1658.0 and
1672.7, the same picture in all four legs.

### Gates

- `npm run typecheck`: clean.
- `npm test`: 106 files, 701 tests, 701 passed (the five new ones among them; `tools/still-fresh.test.mjs` passed).
- `node tools/gate.mjs --start`: 14 PASS, 0 FAIL.
- Free space after the run: 1,664 MB on `/`, 1,118 MB in `/dev/shm`.

## Where the win-back stands

Target: near-door at or under +2.0 % against `242c116b`, on the judge's host. On this host: `53f9fc8e` +18.8 %,
win-back 1 +11.5 %, with this cut +7.0 %. That is 78 ms a draw still to find (1660 against 1582). The judge's host
decides; its reading of this head is asked for.

The next cut, allowed by the lead on Dec 11, 4:51 PM MT as win-back step 4: while the camera stands inside the hall,
what lies wholly beyond the south end wall is drawn only inside the doorway's rectangle. A scratch reading of it
(page side only, nothing committed): near-door 1626 to 1646 ms as now against 895 to 899 ms, 0 pixels at 12 of 13
cameras and 2 stray pixels at the thirteenth.

## STATED

- The cut cannot change a picture by its construction: a card is left out only where every pixel of it that the
  camera can see is multiplied by exactly nothing in its own program. The readings above agree with that; they are
  readings at the views and steps named, not a proof for every camera.
- The judge has not yet seen this head.

## Win-back 2 (one mirror read on the south end wall): tried, NOT kept

For the record, since it has no commit. The south end wall's program read the hall's room picture twice (once sharp,
once soft) and mixed them; the trial read it once at the mixed softness. MEASURED, 30 draws a leg, 3:26 to 4:19 PM
MT: near-door base 1556.6 and 1545.2, trial 1710.8 and 1720.5 (+10.62 %), head 1710.3 (+10.28 %): no gain.
gallery.look trial -3.11 %, head -3.48 %. On the doorway walk up to 14 pixels a step changed by 2 of 255 where the
head's own two pages differed by spark strays only. An earlier 12-draw reading of 54 ms gained was not repeated by
the 30-draw run. Reverted; the patch is kept outside the repository's tracked files. One side-by-side picture is on
the picture branch (`pictures/hall/t07-one-mirror-read-NOT-KEPT-near-door.jpg`).
