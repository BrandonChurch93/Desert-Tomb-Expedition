# King 1, round 43, notes: the first king's hand-to-rod shape in the installed model

All by code on the installed model. Nothing was drawn, rendered, captured, baked or installed in this round; no picture was opened with marks on it; no projection is offered as a picture. Each line is MEASURED unless it says STATED or UNKNOWN. Rows and unit stay `stand-in`.

## What was measured, and how

- Model: the installed `king_left1.glb`, sha256 `cf3fb0c01caa720451f59969c950c00b16bd026d5e7b0b6f69a6b0edac79effd`, 2,264,724 bytes, six primitives, in world metres. The hand sets are the ones of round 37 (`reports/king1/round37-hands/hands_king_left1.json`).
- Distances are exact point-to-triangle closest points (`lib43.py`, `closest_on_tris`), not boxes. "Inside the skin" is the winding number of the closed body skin. Sight lines are exact ray-to-triangle tests.
- Eyes come from `world/layout.json` as in `rodgrip43.json` (`scene`): floor −3.5, standing eye 1.65 m above it, capture 70° over 2,720 px (preview 1,280 px, ×0.47). Five eyes: closest standing place (1.49 m from the fists, 1.30 px per mm), walker's path level with him (2.18 m, 0.89), aisle centre (3.59 m, 0.54), walker's path 2 m before him (3.72 m, 0.52), torch stop of left pillar 2 (2.41 m, 0.80).
- The outline counts (`outline43.py`, and the same count inside `seat43.py`) use a window round the fists and the figure's faces within 0.9 m of them; a pixel is "open" when no such face lies on its sight line. Walls and pillars behind him are not in the count.
- Three kinds of number are kept apart: millimetres on the model; projected sizes (a length times px per mm, hiding not tested); visible pixels (counted only where a sight line from the eye reaches the surface unhidden).
- The brief says "seated". In the target and in the layout he stands; the outline as installed is the one kept (said in checkpoint 1).

## The shape as installed

- Both hands are fused into the body's one closed skin; there are no separate fingers. Each rod is a separate prism of radius 9.2 mm (near rod 558 mm long, far rod 581 mm).
- Neither rod is inside the skin anywhere (0 of 117 axis points each); fist-to-rod crossings 0. So there is no penetration of a rod by a finger.
- Rod surface to fist, closest, by 20 mm bands from the rod's lower end: near 22.6, 23.8, 27.3, 33.3, 40.1, 44.4, 52.6 mm; far 26.2, 26.7, 28.2, 33.3, 40.3, 43.2, 48.9 mm.
- Round each rod, skin within 60 mm spans at most 135° (near) and 130° (far), all on the body side; no skin on the aisle side. No finger wraps either rod: each rod stands free before its fist.
- Each rod's lower end lies 74 mm (near) and 66 mm (far) above its hand's lowest point; the lowest finger lies below the rod's end. STATED from the approved target: each fist grips a rod, fingers close over it, a short end shows below.
- The near rod touches the collar piece 242 mm up; the far rod clears it by 26.8 mm.
- Fingers (`furrows43.json`): four long furrows per fist, 95–137 mm long, median depth 5–9 mm, 41–54 mm apart, 57–85 mm from the rod's surface. They cross the rod's line at 60–76°, and the stack of fingers leans 28.7° (near) and 23.9° (far) off the rod's axis. The centre of each hand set lies 91.5 mm (near) and 92.6 mm (far) from its rod's axis.

## Gap by finger (millimetres, then projected, then visible)

| Fist | Finger (from the rod's lower end up) | Gap to rod, mm | Projected at closest place, px | Projected on the path, px |
|---|---|---|---|---|
| near | first above the end | 22.6–27 | 29–35 | 20–24 |
| near | second | 27–40 | 35–52 | 24–36 |
| near | third | 40–52 | 52–68 | 36–46 |
| far | first above the end | 26.2–28 | 34–36 | 23–25 |
| far | second | 28–43 | 36–56 | 25–38 |
| far | third | 43–49 | 56–64 | 38–44 |

The lowest finger of each fist lies below the rod's end and faces no rod. Projected sizes are the gap times px per mm; from the front the gap lies mostly along the sight line, so it is not a visible width.

Visible, from the four front eyes (`sight43.json`):

- Rod pixels along the fist: 2,118 (near) and 2,471 (far) from the closest place; 1,316 and 1,474 from the path; 572 and 607 from the aisle centre; 634 and 452 from 2 m before. Covered by a finger: 0% from all four. From the torch stop the near rod is 39.7% hidden by the far fist.
- Straight behind the rod, the fist is met on 90 (near) and 413 (far) px from the closest place, at a median 100 and 90 mm behind; elsewhere behind the rod is other body skin 444–479 mm behind, or nothing. On the path: 392 and 544 px, median 91 and 87 mm behind.
- Along the rod's outline, the nearest fist pixel lies 80 and 77 mm behind (closest place), 47 and 37 (path), 37 and 36 (aisle centre).
- When the head sways 100 mm sideways the rod slides over the fist by 8.7 and 7.8 px (closest place), 3.7 and 3.5 (path), 1.2 and 1.1 (aisle centre), 0.8 and 1.8 (2 m before).
- The sight line through the rod's lower end meets the fist 88 and 89 mm behind (closest place), 45 and 53 (path).

Reading (STATED, mine): what could read from standing height is not one finger's gap but the whole grip. From every front eye the rod lies wholly in front of the fist with no finger over it, 77–100 mm clear along the sight line at the closest place, and it slides over the fist as the head moves. The three upper fingers of each fist all share this; none is worse by itself except that the gap widens upward (23 to 52 mm).

## Crossings that exist now (`cross43.json`)

- The two fists pass through each other at 98 points (box 61 × 34 × 72 mm). Met by a clear sight line: 10 (closest place), 26 (path), 17 (aisle centre), 14 (2 m before), 0 (torch stop); their box on the path 17.5 × 8 px.
- Far fist: through forearm or chest skin 112 (met from the path 23, box 51 × 11 px), the chest band 27, primitive 1 94.
- Near fist: through forearm or chest skin 468 (met from the path 79, box 98 × 54 px; closest place 70, box 147 × 60 px), the chest band 171, primitive 1 227.
- STATED: these lie where the crossed arms meet each other and the chest. Whether they read as a fault is UNKNOWN; no picture was made.

## Is there a valid small correction?

Under the brief's conditions taken strictly (rods kept, outline kept, unrelated regions kept): none was found by moving the present skin, and the measurements say why. The rod stands 23–52 mm outside the fist's front, on the aisle side. Any move that brings skin to the rod carries the fist toward the aisle, and from the side eyes the fist is the outline there. A true grip (fingers over the rod) would need each fist's centre to travel about 92 mm and turn 24–29°, plus new finger shapes; that is a new sculpt, not a small bounded change, and is not proposed.

The nearest bounded candidate is a trial, kept as a script only (`seat43.py`); nothing is installed:

- Trial B: each fist, and nothing else, is turned and shifted as one stiff piece about its wrist ring until its skin touches its rod at 15 and 95 mm above the rod's end; the move fades to nothing over 120 mm from the wrist ring; then it backs off until the rod sinks no deeper than 1 mm (`kit/04-LOOK.md` names "a hand that passes through what it holds").
- Far fist 12.22° and 20.6 mm (backed off 3.0 mm), near fist 16.64° and 16.6 mm (0.5 mm). Largest move 49.6 and 57.3 mm, median 27.7 and 24.3. 5,729 of 28,577 points of primitive 0 move; 0 outside the hand sets; rods, other primitives and every other byte range unchanged (155,431 binary bytes differ; the JSON part differs only in the stated POSITION maximum, x −3.3601 to −3.3477).
- After: rod surface to skin by band, near 1.7, −0.5, 3.9, 0.9, −0.4, 8.1, 27.2 mm; far 3.3, −0.6, 0.8, 4.4, 1.7, 6.0, 21.3 mm (a minus is the rod sunk into the skin; deepest 0.52 and 0.62 mm). The rod rests on finger ridges; still no skin on the aisle side and no finger over the rod.
- After, closest place: fist straight behind the rod on 1,152 and 1,475 px (were 90, 413), median 35 and 38 mm behind (were 100, 90); head-sway slide 3.1 and 3.3 px (were 8.7, 7.8); path 1.1 (were 3.7, 3.5).
- Costs. Wrist edges change length by up to +33.4% and −24.5% (far), +30.0% and −24.6% (near). The model's front-most point moves 12.4 mm toward the aisle. Outline (`outline43_B.json`): closest place 1,451 px newly covered, up to 16.1 px (12.4 mm) outside the installed outline; path level 0; aisle centre 0; 2 m before 590 newly covered (up to 13.0 px, 24.9 mm) and 66 newly open; torch stop 2,465 newly covered (up to 19.1 px, 23.7 mm) and 81 newly open, some as far as 68 px inside the installed outline (a see-through place opens where a fist stood). From the torch stop the near rod becomes 81.8% hidden by a fist (was 39.7%) and the far rod 17.8% (was 0).
- Crossings after B (`cross43_B.json`): fist with its rod 32 (near) and 18 (far), none met by any eye; fists with each other 82 (were 98); far fist with other skin 57 (were 112), near 484 (were 468); band 7 and 45 (were 27, 171); primitive 1 54 and 178 (were 94, 227).
- STATED: any baked light sheets for the fists would be stale after such a move. How trial B looks is UNKNOWN.

So trial B is bounded and touches only the two hand sets, but it does not keep the outline from three of the five eyes and puts no finger over the rod. I do not call it a valid correction; it is the measured size of what a skin-only move costs and gains. Whether that outline change is acceptable is not mine to decide; if it were, B (or its half, D) is the change I would put on my own branch, with a fresh bake of the fists' sheets needed after it.

## Other variants tried

- A (fade over 70 mm instead of 120): same turn and shift; wrist edges +54% and −14% (far), +51% and −17% (near). Worse at the wrist; dropped for B.
- C (shift only, no turn): after the fix below it finds no seat (backed off 234 and 255 mm, both fists carried away from the rods). Kept as a failure; not a candidate.
- D (trial B's move taken by half: 6.11° and 10.3 mm far, 8.32° and 8.3 mm near; largest move 25.1 and 29.2 mm): rod to skin by band, near 12.1, 10.8, 14.1, 19.7, 19.5, 24.3, 36.0 mm; far 15.5, 12.8, 14.6, 21.5, 20.9, 24.4, 31.2 mm; no rod crossing; front-most point not moved; wrist edges +16.8% and −13.3% (far), +15.2% and −12.4% (near). Closest place: fist straight behind the rod on 660 and 975 px, median 69 and 74 mm behind; head-sway slide 6.0 and 6.4 px (path 2.4 and 2.3). Outline (`outline43_D.json`): closest place 575 px newly covered, up to 12.5 px (9.6 mm); path level 0; aisle centre 0; 2 m before 240 newly covered (up to 7.3 px, 13.9 mm) and 33 newly open; torch stop 1,444 newly covered (up to 12.0 px, 15.0 mm) and 13 newly open. From the torch stop the near rod is 58.2% hidden (was 39.7%). Fists with each other 104 crossings (were 98); near fist with other skin 494 (were 468). So half the move still changes the outline from the same three eyes, and leaves a gap of 11–24 mm along the first 120 mm.

## Failures, kept

- The first seating run pushed the fists 105 mm the wrong way (back-off sign and inside test).
- The first finger count, taken from sight depth, counted hiding steps as furrows; replaced by a count on the skin itself (`furrows43.py`). `sight43.json` no longer carries those rows; the first version is in the checkpoint 2 commit (`40106494`).
- Shift-only variant C ran away until the quick inside test was limited to 15 mm from the skin; after that it still finds no seat.
- The first bounds check failed because a seated fist passes the stated POSITION maximum; the trial copy restates it.
- The first outline measure mixed newly covered and newly open pixels and gave a "largest shift" of 68 px at the torch stop; they are now given apart.

## left_1

Unchanged: exposure 0.94, contrast 1.75, roughnessFloor 0.32, mirrorFill 0.68, kneeStart 0.33, kneeCeiling 2.6, cavityFloor 0.6, grainRoughness 0.02, grainColour 0.02, paintContrast 0. No lighting change is proposed in place of a shape change.

## To repeat

```
python3 -W ignore reports/king1/round43-hands/rodgrip43.py <installed model> reports/king1/round37-hands/hands_king_left1.json . rodgrip43.json
python3 -W ignore reports/king1/round43-hands/sight43.py <installed model> <hands.json> rodgrip43.json sight43.json
python3 -W ignore reports/king1/round43-hands/furrows43.py   (see its heading)
python3 -W ignore reports/king1/round43-hands/cross43.py <installed model> <hands.json> rodgrip43.json cross43.json
python3 -W ignore reports/king1/round43-hands/seat43.py <installed model> <hands.json> rodgrip43.json <scratch copy.glb> seat43_B.json 120 turn
python3 -W ignore reports/king1/round43-hands/outline43.py <installed model> <scratch copy.glb> rodgrip43.json outline43_B.json
(trial D: the same seat43.py line with `120 turn 0.5`; trial copies are measured with the same scripts and a last argument `trial`)
```

The trial copies are scratch files outside the tree and are not committed; their sha256 are in `round43-details.md`. Trial B was made three times, the last with the script as committed, and gave the same sha256 each time.
