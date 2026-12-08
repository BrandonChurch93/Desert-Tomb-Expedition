# Status 244: open hand candidate for the fallen king (geometry only)

Nothing is finished. This is one isolated candidate shape, checked by code. No picture was made, nothing was
rendered, walked, merged, installed or deployed. How it looks is UNKNOWN.

## What stands (MEASURED unless marked)

- Candidate: `open-hand.glb`, 957,436 bytes, sha256 `eb3119e9f3309fc797ac37b647b13201058c981239f2e2c38e78f0e91cdf9298`.
  Two runs of `shape.cjs` gave the same file.
- Start: `../gallery-fist-mesh-repair/fist-repair.glb`, sha256 `2f7363bae650b2c2f35eac4a84da6ca3002068e6815a64b3e774672634a009f4`,
  same size. That file is the project's own fallen king (`gallery/kings/king2/king2.glb`, the MPFB-derived figure)
  on the existing route; no other figure or clone is used.
- Only the arm on the aisle side moved: corners 10410 to 11279 (290 triangles). 19,791 bytes differ, 0 of them
  outside the positions and normals of those corners. The JSON part, colours, UVs, texture, material, triangle
  count and the whole-model box are the same. The other arm (still crossed on the chest) is not touched.
- Pose: the 290 triangles are laid out again as one closed skin lying beside the body near the floor: shoulder end
  seated in the flank (8 triangles), upper arm (48), forearm (48), wrist to palm (18), palm (38), four fingers
  curling up from the floor (104), thumb (26). Palm side up. The raised fist is gone.
- To reverse: use the start file, or put back corners 10410 to 11279. Nothing else differs.

| Check | Before (raised fist) | After (open hand) |
|---|---|---|
| Arm skin: edges / open / wound two ways / shared by more than two | 438 / 12 / 0 / 0 | 435 / 0 / 0 / 0 |
| Arm pieces | 2 | 1, closed, about 6,589 cm3 |
| Hand alone: edges / open | not split | 283 / 0 |
| Forearm alone: edges / open | not split | 80 / 0 |
| Triangles without area; faces against stored normals | 2; 1 | 0; 0 |
| Arm crossing itself (pairs of faces) | 67 | 0 |
| Arm crossing the rest of the model | 194 (124 body, 70 other arm) | 32, all upper arm in the flank |
| Forearm and hand crossing the rest of the model | not split | 0 |
| Lowest point above the floor | 111.4 mm | 2.0 mm (knuckle row and finger roots, 5 places within 5 mm) |
| Places under the floor | 0 | 0 |
| Top of the arm above the floor | 0.674 m | 0.269 m |
| Arm past the layout solid (half sizes 1.75, 0.35, 0.5) | 6.3 mm toward the aisle | 0 on every side |
| Thinnest triangle | 7.7 mm | 6.5 mm |

Folds: three edges turn more than 120 degrees (sharpest 172). All three are the clefts between neighbouring
fingers at the knuckle row, inward folds, by design of fingers that share a root. No other edge is that sharp.

## Envelope, kept apart from looks, and not a walk

- The layout solid and `world/layout.json` are not edited; the installed column is kept; the game collider is not
  in these files. Whether a player can pass is UNKNOWN from this work.
- The arm now lies wholly inside the layout solid (7.2 mm to spare toward the aisle, at the thumb).
- The figure's own outline changes inside that solid. Beside the hips and thighs, where the floor was bare, the
  model now reaches further toward the aisle: 0.369 to 0.457 m (slice x -0.75 to -0.5) and 0.342 to 0.493 m
  (slice x -0.5 to -0.25), at most 9 cm high. Beside the chest it draws back: 0.506 to 0.478 m. Slices are in
  `geometry-check.json`.
- At the two recorded cameras (counts of cells by code, model alone, no picture): the hand is nearest in 344 and
  350 cells, a box of about 33 by 19 and 35 by 17. Cells where the rest of the model is seen from its inside stay
  at 39 and 95, so lifting the forearm off the chest adds none there.

## Against the approved key S12 (one viewer, reduced copy, read earlier this hour)

S12 shows the king on his back with the arm out along the floor, hand open, palm up, fingers loosely curled.
The candidate has that pose, but its arm lies closer to the body than in S12: it is held inside the layout
solid so the envelope does not grow. `kit/04-LOOK.md` and `kit/sheets/escape.md` say nothing on how the hands
are carved; the key wins.

## Missing or unresolved

- Look: UNKNOWN. No view of this shape exists.
- The upper arm is sunk into the flank (32 crossing pairs, a corner 1 mm from the body). How that join reads is UNKNOWN.
- Whether the chest surface that the old forearm covered is whole is UNKNOWN without a picture.
- The other arm still lies crossed on the chest with its own raised forearm.
- The fingers and thumb are four-sided and coarse (290 triangles for the whole arm).
- Not a collision test, not a played escape, no headset claim.

## Reproduce

`node shape.cjs` writes `open-hand.glb` and `shape-check.json`; `node check.mjs` writes `geometry-check.json`.
Both refuse to overwrite. The numbers that shape the arm are in `plan` at the top of `shape.cjs`.
