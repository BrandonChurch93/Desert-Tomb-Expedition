# Gallery light and air, round 33A: final report (in work)

The whole text as mailed to the lead in seven parts. Rows stay `stand-in`.

final 1/7. GALLERY LIGHT AND AIR, ROUND 33A, in work. Rows stay `stand-in`.

Heads: light `f2369fc7` on `agent/gallery-lighting-r20` (main `f0fcff70` merged first, no rebase; later commits hold only this report); floor's newest, joined: `20f39f29`; camera `da291807`.

Stills, unmarked copies from `out/work/r33/send/`, sha256 of the copies in place:
- D, LOOK beside the look view on the floor's `20f39f29`, 5440x1530: `pair_LOOK-left_gallery.look-right_light-f2369fc7_floor-20f39f29_unmarked.png` `e7030129b8ce53199cdcecfc5d61ec03e4a0d66090f10ca4d936e475fb403803`
- D's look view alone, 2720x1530: `gallery.look_light-f2369fc7_floor-20f39f29_2720x1530.png` `96901145ca4168ac4355a62c8e8ce40bc14dd46c4faba58122a382245dbb469d`
- A, the same light on the floor's `f66a0ba8`, 23 minutes older: `pair_LOOK-left_gallery.look-right_light-f2369fc7_floor-f66a0ba8_unmarked.png` `4e83fe9fce54e36533137289b1c6044151706aef490cd8bb94469524b924dcea`
- C, light `0e589e08` on the floor's `5bbd016a`, 34 minutes older: `pair_LOOK-left_gallery.look-right_light-0e589e08_floor-5bbd016a_unmarked.png` `7fbd3aa95e93de9f078e1e62e8849539972f368e15e2c0406c1c44e0ee0fd013`

Parts 2 to 6 were written on A, before the floor pushed again; part 7 gives D's numbers.

Why C: MEASURED, the floor's `f66a0ba8` darkened the paving and the beams while my code for the floor stood still. Front paving 44.2 in C, 29.5 in A, 26.4 in D (LOOK 43.3). In its maps: `floor_orm` occlusion, linear mean 0.80 to 0.20; `floor_albedo` red 0.39 to 0.28; `beam_albedo` red 0.048 to 0.011. I did not light against the paving. The soffits I retuned, the third time this round.

SEEN in C, A and D, cause UNKNOWN: a thin straight white line at each top corner beside the first capitals, since the floor's `5bbd016a`. STATED: my code does not draw it.

No paid call. No blocked-turn notice. Nothing published.

final 2/7. Where the light and the dark lie. MEASURED by code, nothing drawn. L*; LOOK | start of round | C | A.

- top third: 19.8, under 10: 30% | 15.8, 52% | 16.0, 52% | 17.5, 46%
- its sides (pillars' tops, beams, ceiling's edges): 22.9, 25% | 16.5 | 18.7, 48% | 19.6, 45%
- its middle (star ceiling): 11.9 | 14.1 | 8.9 | 12.1
- middle third: 27.9, 30% | 25.4 | 26.6, 36% | 26.3, 36%
- bottom third: 31.6, 17% | 32.7 | 30.7, 16% | 22.6, 15%
- patches beside the first two fires: 79.5 66.4 79.4 71.8, mean 74.3 | 64.0 | 65.4 | 74.0 55.9 74.4 57.2, mean 65.4
- gaps between the fires: 54.9 57.5 57.4 60.9, mean 57.7 | 38.1 | 37.8 | 35.6 38.7 32.7 43.4, mean 37.6
- patch minus gap: 16.6 | 25.9 | 27.6 | 27.8

By this measure LOOK's gaps between the fires are lit gold, not shade; ours are darker beside and between, and our step from patch to gap is the larger. So I took the fill no further down. The first fires' patches read 74 against LOOK's 79; the second fires' 56, 57 against 66, 72: not reached. The top third's black share fell from 52 to 46 percent; LOOK 30: not reached.

Whole frame, LOOK | A: under 10: 25.7% | 32.4% (start 37.5%); over 60: 5.8% | 5.8%.

No paid call. No blocked-turn notice. Nothing published.

final 3/7. Items 2 and 3.

Item 2, my code, checked by reading. Confirmed: `gpsShaft = smoothstep(1.25, 0.7, y)` multiplied every fire term on a shaft, so the fires' light ended between 0.7 and 1.25 m. Not as written: `applyGalleryUpperShade` begins at 0.3 m, not 0.7, and takes a fifth to a quarter at a capital's height; left as it is. Mended by a new fire term on the upper bands (`capitalFireGain`).

MEASURED (`caps.py`), LOOK | A:
- first pillars' upper bands: 20.4, 20.5 | 19.1, 20.7
- first flaring tops: 18.4, 17.7 | 28.4, 24.5. Over. In C, with my hold at 0.5, they read 36.0, 32.1; from 0.28 to 0.17 they no longer fell. What else lights them is UNKNOWN.
- second pillars, top and band together: 22.7, 22.6 | tops 16.5, 19.9, bands 24.4, 24.1

The front darkening is out: `foreKeep` 0.52 to 1.0.

Item 3, kings, lit side / far side by my boxes. LOOK: 40.6/10.7, 33.7/29.1, 60.4/44.0 on the left; 35.0/21.9, 31.9/28.7 on the right.
- start: `left_2` 45.3/48.7, `right_2` 32.9/36.5
- A: `left_2` 43.6/45.1, `right_2` 33.4/33.0, `right_1` 32.5/21.8, `left_3` 49.4/62.2, `right_3` 44.9/62.2; `left_1` 33.0/29.4, not mine

The second kings are about even now, not yet LOOK's way round; the third still read reversed. UNKNOWN whether the third kings' far boxes read the slim statue or the wall behind it. The trial's five values are untouched.

No paid call. No blocked-turn notice. Nothing published.

final 4/7. Items 4 to 7.

Item 4, flames. A pale heart low in the flame, orange tongues above, taller. MEASURED by my flame rule: 0.65 of the holder's height (32A 0.42, LOOK 0.92). By my eye the tongues are fewer and shorter than LOOK's. The bowl is the shared prop, untouched: a flat dish, only darkened to iron by my shade.

Item 5, cobwebs. Three hair threads to a span between capitals, behind the row, two spans a side, above the kings' crowns; one small web a side. None across a king, none as bunting. MEASURED: pale threads 0.052 percent of the frame (32A 0.026, LOOK 0.063).

Item 6, sand. A thin bright line falls from the crack to the mound. The slanting rays near the far end: not reached. The rays' box reads 14.9 against LOOK's 9.9, yet no ray shows.

Item 7, LOOK | 32A | A:
- plinths' tops: 15.5, 19.6 | 5.0, 5.5 | 16.6, 16.0
- soffits: 24.8, 24.1 | 19.7, 18.5 | 24.0, 21.6
- foot to fire: 42.1, 42.7 | 37.8, 36.3 | 38.8, 38.2. Not reached.
- front corners: 18.0, 16.0 | 11.3, 12.1 | 12.3, 13.7. Not reached.

The soffits' shares follow the floor's beam paint: 3.4, 4.15 at the start; 0.84, 0.64 on `5ef18d47`; 3.2, 2.9 on `f66a0ba8`. They must be set again whenever the beams are repainted.

The haze is untouched: `fire/scatter.ts` is unchanged.

No paid call. No blocked-turn notice. Nothing published.

final 5/7. Same boxes, MEASURED. L*; LOOK | 32A | C | A.

- whole: 26.4 | 23.3 | 24.4 | 22.1
- bottom quarter: 31.5 | 28.4 | 30.5 | 20.4
- its darkest tenth: 4.9 | 3.0 | 7.4 | 8.5
- front paving: 43.3 | 41.5 | 44.2 | 29.5
- top quarter: 18.7 | 15.8 | 15.3 | 17.2
- six bands of the floor, far to near, LOOK: 35.0 50.7 52.7 47.3 41.1 31.1
- 32A: 36.5 49.4 52.5 49.1 37.8 30.2
- C: 39.0 50.5 50.9 48.8 43.4 38.3
- A: 38.4 44.9 35.5 27.4 23.2 19.9
- left vault: 16.2 | 16.5 | 14.5 | 16.7
- upper left wall: 7.8 | 10.9 | 10.5 | 10.4
- centre haze: 44.9 | 42.0 | 43.1 | 41.5
- far end: 0.8 | 0.6 | 0.8 | 0.8
- rays' box: 9.9 | 15.1 | 15.2 | 14.9
- shafts: 41.3, 46.3 | 44.6, 46.9 | 46.2, 47.8 | 46.2, 47.8
- frame's edges: 6.9, 7.1 | 11.1, 6.2 | 10.8, 4.8 | 10.7, 4.7

Reading. In C the front bands stand over LOOK's (43.4, 38.3 against 41.1, 31.1): the darkening toward the lower edge is out as ordered. In A the five nearer bands fall 6 to 20 under LOOK's on the floor's newest maps, under the same light. The far end stays black; the sand fall stays thin.

No paid call. No blocked-turn notice. Nothing published.

final 6/7. Tests, gates, not reached.

Gates at `f2369fc7` in a clean work tree, MEASURED: typecheck 0; dist-check 0; determinism 0; `tools/still-fresh.test.mjs` by itself 0 in 254 s; `npm test` 558 of 558 in 295 s.

On the join with `f66a0ba8` the gallery's tests read 50 of 51. The one that fails is not a file of mine: `architecture/architecture.test.ts`, "matches its manifest byte for byte" (a file of 239544 bytes where the floor's manifest says 6836).

Files changed in the round: `src/world/gallery/polish.ts`, `torchFire.ts`, `polish.test.ts` (my unit's own test: web sheets 18 to 24), `reports/gallery-light/*.md`. Nothing else.

Not reached, most visible first:
1. The top third: black share 46 percent against LOOK's 30; upper walls and top corners.
2. Between the fires: gaps 37.6 against 57.7; the second fires' patches.
3. The first flaring tops, over LOOK's.
4. Kings: the third pair reversed by my boxes, the second pair only even.
5. Slanting rays near the far end.
6. Flames: 0.65 against 0.92; the flat bowl.
7. Foot to fire; front corners.
8. In A and D the paving, under LOOK's on the floor's newest maps.

STATED: the gate's work tree left 0.15 GB of disk free. I removed the main tree's `dist` to make room; it is built fresh before every still.

No paid call. No blocked-turn notice. Nothing published.

final 7/7. Still D: the same light on the floor's `20f39f29` (its pillars' second UV set mended, its paving sharpened), drawn 21:16. MEASURED; LOOK | A | D.

- top third: 19.8, under 10: 30% | 17.5, 46% | 17.3, 47%
- its sides: 22.9 | 19.6 | 19.4
- its middle: 11.9 | 12.1 | 12.1
- middle third: 27.9 | 26.3 | 26.8
- bottom third: 31.6 | 22.6 | 21.9
- patches beside the fires: 74.3 | 65.4 | 64.9
- gaps between them: 57.7 | 37.6 | 37.6
- front paving: 43.3 | 29.5 | 26.4
- six bands in D: 39.3 44.6 31.9 21.7 19.1 16.6
- soffits: 24.8, 24.1 | 24.0, 21.6 | 24.4, 21.8
- first upper bands: 20.4, 20.5 | 19.1, 20.7 | 16.6, 18.2
- first flaring tops: 18.4, 17.7 | 28.4, 24.5 | 31.4, 31.6
- second pillars: 22.7, 22.6 | tops 16.5, 19.9, bands 24.4, 24.1 | tops 17.4, 20.2, bands 21.6, 22.8
- pale threads: 0.063 | 0.052 | 0.060
- whole: 26.4 | 22.1 | 22.0
- in D as in A: plinths 16.6, 16.0; front corners 12.4, 13.9; flame rule 0.65; far end 0.8; kings within 0.2

Reading. The floor's mended pillars moved my capitals' values again: the first tops stand further over LOOK's, the first bands under. The paving fell further. The speckles I saw on the first pillars' foot bands in A are gone in D. I made no retune after D: the round's time is up.

The gallery's tests on the join with `20f39f29`: 50 of 51, the same one failing. The gates stand at `f2369fc7`.

No paid call. No blocked-turn notice. Nothing published.
