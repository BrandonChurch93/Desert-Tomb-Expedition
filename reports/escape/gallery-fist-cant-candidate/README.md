# Under hand of the fallen king: cant and thumb candidate (geometry only)

Nothing is finished. This is one modest candidate for the big shape of the under hand, with its source and its
geometry checks. No picture was made, no walk was made, nothing is installed, and the game collider and
`world/layout.json` are not edited. The two comparisons of Status 242 are untouched.

How it looks to a player is UNKNOWN: there is no view of this candidate. Every number below is MEASURED by code from
the model file; the outline numbers are counts of picture cells drawn by code from the model alone at the two cameras
recorded in Status 241 and 242, without light, texture, hands, torch or room.

## Provenance

| | file | bytes | sha256 |
|---|---|---|---|
| start | `../gallery-fist-mesh-repair/fist-repair.glb` (commit `bdd49b2d`) | 957,436 | `2f7363bae650b2c2f35eac4a84da6ca3002068e6815a64b3e774672634a009f4` |
| candidate | `fist-cant.glb` | 957,436 | `0a531701deb19221540ac4d67c750093f8c4e9b91ee71a5bbba17d9fcde3b50e` |

- `shape.cjs` makes the candidate from the start file and writes `shape-check.json`. It refuses any other start file.
- `check.mjs` reads both files and writes `geometry-check.json`.
- Run again: `node shape.cjs /tmp/somewhere` then `node check.mjs /tmp/somewhere/fist-cant.glb /tmp/somewhere/g.json`.
  The same candidate sha256 came out of two runs.

## What changed in the shape

1. Cant. The fist is rolled 20 degrees about the line of the forearm: the palm side turns down and inward, the top
   leans toward the head.
2. Thumb. The thumb is a lobe of the one skin along the top on the palm side, parted from the knuckle mass by a valley
   that runs the whole length of the fist. The separate thumb body of the repair, which crossed the skin, is gone.
3. No finer grooves were added. The four finger bands stay as they were in kind.

Only positions and normals of the 196 old wrist and hand triangles changed (587 corners, 11,965 bytes). Colours, UVs,
textures, material, the forearm's 48 corners, the upper arm's 235 corners and every other byte of the buffer are the
same as in the start file.

## Geometry checks (before = repaired mesh, after = candidate)

| check | before | after |
|---|---|---|
| inconsistent edges on the hand / rest of the under arm | 0 / 0 | 0 / 0 |
| open edges on the hand | 0 | 0 |
| forearm wrist edges closed by a hand face, of 8 | 8 | 8 |
| degenerate hand triangles (exterior) | 2 (0) | 0 (0) |
| edges shared by more than two faces | 0 | 0 |
| hand faces wound against their stored normals | 0 | 0 |
| bodies | skin of 166 faces joined to the forearm, plus a closed thumb of 28 | one skin of 196 faces joined to the forearm |
| hand faces passing through other hand faces (pairs) | 46 | 0 |
| hand faces passing through the forearm / upper arm (pairs) | 0 / 0 | 0 / 0 |
| hand faces passing through the rest of the model (pairs) | 30 | 29 |
| sharpest turn between neighbouring faces | 116.3 degrees | 139.4 degrees (2 edges over 120) |
| thinnest hand triangle | 8.2 mm | 4.4 mm |
| hand cells seen from inside, aisle / side route | 0 / 0 | 0 / 0 |

Wrist ring: the same 8 points, middle and size identical to the last digit in both files (9.3 by 8.8 cm).

## Outline numbers at the two recorded cameras (not a picture, not a verdict)

| | aisle before | aisle after | side route before | side route after |
|---|---|---|---|---|
| hand cells shown past the rest of the model | 235 | 263 | 710 | 750 |
| box of the shown part, wide by high | 13 by 23 | 20 by 23 | 33 by 32 | 38 by 34 |
| notch in the top edge, deep | 0 | 4 cells | 0 | 0 |
| notch width at half depth; peaks apart | none | 3 cells; 9 cells | none | none |
| lean of the long axis of the shown part from upright | 16.7 degrees | 42.3 degrees | 58.5 degrees | 51.2 degrees |
| lean of the whole hand, nothing before it | 0.7 degrees | 17.5 degrees | 44.9 degrees | 47.9 degrees |
| share of the whole hand shown | 0.714 | 0.729 | 0.752 | 0.785 |

At the aisle the top edge now has two rises with a dip between them, and the outline is wider and leans. At the side
route the top edge has no notch. Whether 4 cells of notch reads as a thumb to a person is UNKNOWN.

## Envelope, reported apart from looks (not walk proof)

- The layout solid (half sizes 1.75, 0.35, 0.5 m) is not edited. The hand lies wholly inside it; the least room left
  is 2.4 cm under its top face.
- The box of the whole model is identical (`jsonBoundsUnchanged` true; top 0.33566 m).
- The under arm's reach past the solid is unchanged: 0.6 cm on one side, as before.
- The hand's own box did grow inside the solid: across the forearm from -0.038..0.096 m to -0.048..0.147 m (5.1 cm
  further toward the head, 1.0 cm the other way), 1.6 mm longer, top from 0.3239 to 0.3259 m. The under arm's box in
  model x grew from 0.612 to 0.662 m for that reason.
- None of this is a collision test and none of it is walk proof.

## Unresolved

- The look: UNKNOWN until two matched views of this candidate are taken at the same cameras.
- The hand still passes through other parts of the model in 29 pairs of faces (30 before). Which parts these are,
  and whether any of it can be seen, was not examined.
- Two edges turn by more than 120 degrees; shading there was not seen. Correction, Status 243: these were first
  called valley edges here. They fold outward, as ridges, at the highest corner of the hand (see
  `../gallery-fist-cant-status243/where.json`).
- Whether the two arms stay believable together is a judgement for a person with a picture. Only the wrist, forearm
  and upper arm being unmoved is measured.
- `kit/04-LOOK.md` and `kit/sheets/escape.md` say nothing about how the hands are carved, so the fist is my reading.
