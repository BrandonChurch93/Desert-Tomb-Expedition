# ground round 5, check-in 2 (08:25 MT; brief 07:54 MT, clarification 08:16 MT, limit 09:54 MT)

Marks: MEASURED = by code this round; STATED = from a file or record, not re-measured; UNKNOWN. About 450 words, over the usual 250.

## the clarification, applied
- Saved word for word: `out/work/ground_r5/brief-ground_r5-02.md` (git-ignored); copy on the proof branch.
- The sheet on the slab (whole and half strength) is now a control only. Its source is out of `src/` and is not on the code branch; it lies as text records on the proof branch (`proof/ground_r5/records/control-veil-*.txt`). Its two builds and every picture of them are kept. MEASURED: `git status` shows no veil file in the tree.
- The front floor, the slab and collision are untouched. STATED from the diff: two files, both under `src/world/camp/`.

## the candidate (staging in code, not committed, no gate run yet)
`CAMP_GROUND_COURT_RIM_DEPTH = 1.0` in `src/world/camp/groundSurface.ts`. Round 4 read the drift on one line 0.15 m inside the slab's side. Now the camp's own sand beside the slab is pale wherever the drift lies within 1 m of the rim. Colour of camp sand only; no point moves; 0 gives round 4 back. One new test.
Why this: from round 4's ray records, the camp-owned orange left beside the slab is at x -4.0 to -3.6, z 8 to 10.3 (34 points at run 4 facing out, 14 at run 16 facing in), where the drift starts about 0.5 m inside a bare rim. MEASURED.
Expect a weak result: the orange between the drifts on the slab is the front's floor and is not touched.

## pictures voided and redone
The first 16-view probes took the fitted S02 camera straight after `exterior.camp`, so it was drawn in that view's light and background (older main's fitted picture is 19.7 % black). MEASURED. Those pictures are kept as poor pictures; the probes are running again with `front.test` set first (17 views).

## older main, not the lead's baseline
"Older main" here is `1f795b53` (build `787af9e4252e`). It is not `origin/main f83ab78e`, of which no render exists on this machine. At run 10 facing out older main's picture is a cliff face (118840 bytes). MEASURED.

## running now
Older main and round 4, 17 views each. Then, built alone: the candidate; then candidate and whole-way control; then coverage stations and half control; then the passage by keys, alone.

## evidence on `agent/front-quality-r1-proof`
See the manifest `proof/ground_r5/MANIFEST.sha256.txt` for bytes and sha256; proof commit `6303793af29d0b4bf73a4249c5bb0a9b348bfa0f`.

## what went worse, plainly
- About 12 minutes of probes had to be run again (fitted view in the wrong state).
- The first approach was ruled out as a candidate.
- Check-in 1's first-look pictures were not from the fitted camera.
