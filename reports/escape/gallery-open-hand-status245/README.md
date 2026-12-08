# Status 245: the open hand candidate at player height, two plain stills

Nothing is finished. Two new stills of the palm-up candidate of commit `215c40aa`
(`../gallery-open-hand-candidate/open-hand.glb`, sha256 `eb3119e9f3309fc797ac37b647b13201058c981239f2e2c38e78f0e91cdf9298`),
one from the aisle and one from the corner, on the still-only route of Status 241 to 243. One run of one process,
22:44:01 to 22:44:09 Mountain Time, Dec 7, 2026; it did not fail and was not run again. No new model, walk,
install, deployment or sound. Collision clearance is the lead's and is not touched here.

Labels: MEASURED = from this run or the files; STATED = looked at by one viewer (me); UNKNOWN = not checked.

## The originals (unmarked, lossless, 960 by 540)

- `media/Desert Tomb Expedition - Status 245 - Gallery - Open Hand from the Aisle - 960x540.png`
  884,677 bytes, sha256 `de73bf95133b312616b40ce1564de8d9ec26dc527b92d0e9cb946c0bf29f7d6c`
- `media/Desert Tomb Expedition - Status 245 - Gallery - Open Hand at the Turn - 960x540.png`
  847,028 bytes, sha256 `1c45b6b60d19ae0caeda1260138d89dbf0f16db0cefc05b8a5094c1e4a639139`

## Matched (MEASURED, `measurements.json`, `compare.json`)

- Eye, target, camera and projection matrices, the figure's transform, held torch and hands, wall fires 6, 7, 14,
  15, exposure and floor: difference from the Status 242 record 0 in every one. Engine text and asset hashes equal.
  No fault logged by the page. Model drawn: the sha256 above.
- Against the Status 243 frames, cells differ only where the old arm stood or the new arm lies: 3,529 cells inside
  x 378 to 513, y 258 to 392 at the aisle; 3,494 inside x 241 to 435, y 261 to 393 at the corner. Every other cell
  of both pictures is equal.

## What I see (STATED; full frames, and cuts enlarged without marks that are not kept)

- The raised fist of that arm is gone in both views. The chest it lay on shows whole there: the band runs on and
  no hole or dark gap is seen.
- Aisle, the arm: it reads as an arm lying on the floor beside the body, but thin, like a tapering rod or a root.
  It is clearly thinner than the figure's other arm. MEASURED: its skin is 0.3515 m2 against 0.7632 m2 for the other
  arm and 0.7741 m2 for the arm it replaced, so about half the girth at a like length (lengths not measured).
  That is my fault in the candidate: I set its thickness without measuring the figure's own arms.
- Aisle, the shoulder: no shoulder is seen. The upper arm is sunk in the flank, so the arm seems to come out from
  under the body near the chest band, not from a shoulder. No crack or open seam is seen at the join.
- Aisle, the hand: about 33 by 19 cells. Its outline is a small upturned scoop with a hooked end. The curl reads;
  separate fingers and a thumb do not, and "palm up" is only weakly told. It lies past the waist break, by the thigh.
- Corner: the hand is not seen. The walker's own torch hand and sleeve cover it; 3 of its cells show (MEASURED;
  the model alone would show 350). Of the arm, a short stub shows on the floor right of the walker's hand, and
  left of it the forearm cannot be told from the lower edge of the body. The shoulder is hidden by the body.
- The arm is a little paler than the robe beside it. The other arm still lies on the chest with its own fist.
- Against the approved S12 (reduced copy, looked at again): there the arm on the floor is thick bare gold, comes
  from a plain shoulder, and ends in a large open hand, palm up, fingers curled, beside the hip. The candidate has
  the place and the gesture, not the mass: arm and hand are too slight and the shoulder is missing.

## Proved and not proved

- Proved (MEASURED): these two stills are of the exact `215c40aa` model at the same two cameras and light as the
  fist stills, and differ from them only at the arm.
- Not proved: that the pose reads as S12 to anyone but me; anything at other distances or angles; the hand at the
  corner (covered in this pose); motion, sand, dust, headset. Software drawing, room maps reduced to 256 px.
  Staged end-bay scene: not a played escape, not a collision test, nothing installed; the playable build keeps
  the fallen column. Walking clearance: not looked at here.

## Reproduce

`DTE_ROOT=<checkout of main at 27e5bda3> node capture.cjs` (refuses to run again while `measurements.json`
stands), then `node compare.cjs`.
