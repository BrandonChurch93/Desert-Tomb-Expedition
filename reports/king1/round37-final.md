Round 37 final, King 1, clock read 13:03 MT

Read-only handoff; nothing sampled again, rendered, baked or changed. Gates not run: only `reports/king1/` changed.

Branch `agent/king1-round34`:
- `reports/king1/round37-hands/hands_king_left1.json` (3,105 bytes): the model's identity (path, git blob 9acc3a6a, sha256, bytes, mesh, primitive 0) and both sets as rising index ranges: far hand 2,906 vertices in 24 ranges, near hand 2,921 in 26, with digests.
- `reports/king1/round37-hands/decode_hands.py`: standard-library decoder; checks the model and the digests, derives the triangles, writes nothing.
- Use: `git show origin/main:public/assets/gallery/bay1/king_left1.glb | python3 decode_hands.py hands_king_left1.json -`

MEASURED:
- On the bytes from main every decoder check held.
- The decoded lists equal round 36's sets index for index, and give back its figures (3,069 and 3,064 triangles, 66 and 67 rim, boxes, centres).
- A spoiled copy and my branch's model both fail.

Recorded sha256 against main's bytes (cf3fb0c0…effd, 2,264,724 bytes):
- `bay1/manifest.json` has no `modelSha256`; its model `sha256` is equal. `bay1/sheets.json` `modelSha256`: equal.
- `architecture/king1/sheets.json` `modelSha256`: 875b58af…c28e, DIFFERENT; it is the model at 9dd1e3a.
- STATED from main's loader: bay1's sheets are taken first; the architecture ones only as a fallback its text does not satisfy. UNKNOWN what a running build loads.

Not a wrist determination: my convention, handed over as it was.

`left_1` unchanged: exposure 0.94, contrast 1.75, roughnessFloor 0.32, mirrorFill 0.68, kneeStart 0.33, kneeCeiling 2.6, cavityFloor 0.6, grainRoughness 0.02, grainColour 0.02, paintContrast 0.

Details: `reports/king1/round37-details.md`, sha256 4a77779eb6340f9a3f16f8b1062e5a15948551917298be504c105d035516e4ad.
