# ground round 5, check-in 1 (08:14 MT; brief received 07:54 MT, limit 09:54 MT)

Marks: MEASURED = by code this round; STATED = from a file or record, not re-measured; UNKNOWN.

## read and verified before starting
- Brief saved word for word: `out/work/ground_r5/brief-ground_r5-01.md` (git-ignored); copy on the proof branch. MEASURED.
- Supplied `S02.png`: sha256 `f33dfd62b5033e336ac2eaaed3f2a052fa70517083a6699ac6962a30ae97481d`, 6461950 bytes; the tracked `references/approved/Desert Tomb Expedition - SR2 02 Tomb Front - 2720x1530.png` has the same sha256. MEASURED.
- Supplied `04-LOOK.md`: sha256 `5c907eba7d0c23d9d2979b288846eebf551dc34a8332a8c7661dd5395cc8c96d`, equal to tracked `kit/04-LOOK.md`. MEASURED.
- Unit sheet `kit/sheets/front.md` read whole. Its judged view `front.test` is the layout camera fitted to S02: `[0.043, 0.45, 16.882]` looking at `[-0.136, 0.585, 6.885]`, 32.71 degrees (`world/layout.json`, Area 2, `cameras[0]`). STATED by the sheet, MEASURED equal in the layout file.
- Storage: 645 MB free at 07:54. At 07:58 the disk reached 0: my own `git fetch` had set off git's automatic repack (51 packs), which wrote a 664 MB temporary pack and died. I removed that one temporary file (git's own garbage, no kept material), switched the automatic repack off in this repository's local settings, and checked the object store (`git fsck --connectivity-only`, no output). 589 MB free now. MEASURED.

## a correction to round 4
Round 4's picture called "S02 camera `front.test`" was taken with the page's own `front.test` still camera, which stands at `[0, 0.95, 9.4]` with a 44 degree field (MEASURED now from the record). That is not the fitted camera. Round 5 reads the fitted camera from `world/layout.json`.

## the trial (staging in code, not yet committed; gates not yet run)
- New file `src/world/camp/groundVeil.ts` and its tests (8 tests, vitest exit 0 on the two camp ground files before a one-line type fix; not re-run since).
- A sheet of the camp's own, `camp_sand_court_veil`, made from the front floor's own top triangles as the page holds them, cut finer, each point on its triangle's plane (within 0.00001 m by test). It wears the floor's own pictures and mapping and is coloured per point: pale from z 0 to 17.6, back to the floor's own colour, unevenly, by z 19.8. Past that it is the floor's colour exactly, so it has no edge of its own. It wins the draw by a depth bias. The front unit's mesh, material and files are read, never written (by test).
- Nothing of the canyon floor past z 19.8, of the bent leg, of the apron or of the camp sand is tinted. It does tint 60 to 80 % of the two slabs' top area (by test); most of the straight slab lies under the cliffs.
- Two strengths: whole way (build `0dc3c19c2173`) and half (build `0c8b26970792`, the weak trial). Both builds are from an uncommitted tree.
- First look, one probe, build `64a501a0fb58` (the same code before the type fix): at run 10 facing out the floor between the drift's streaks is pale and rippled; the orange begins about 8 to 10 m ahead, past the drift's end. Proof branch `agent/front-quality-r1-proof` at `ae4cc0b622b49a7c78b25b290494b0165a31f726`:
  - `proof/ground_r5/first_look/run10_out_r5_full_build64a501a0.png`, 407623 bytes, sha256 `3ad8192ac1ddcb1960ec2ad8a2a18ce020ef0a4ce1e230b1f3dba37fdb26c651`
  - `proof/ground_r5/first_look/run14_out_r5_full_build64a501a0.png`, 394142 bytes, sha256 `f08ae103188ecc9e18ab6eb56ac8af2348f6baead56c86f2c886fcdabbd7f3cd`

## main
`origin/main` is `f83ab78e`. The main build on this machine is of `1f795b53` (my branch's base, build `787af9e4252e`). Between the two: 44 files, none under `src/world/camp`, `src/world/front`, `src/walk`, `world` or `config`; `src/core/engine.ts` and `src/scenes/blockout.ts` differ by one treasury line each. MEASURED by diff. A build of `f83ab78e` itself is not made: no room on this disk for a second tree.

## running now
16 views each (the 12 of round 4 in the same order, then the fitted S02 camera, then runs 7, 12, 16 facing out) on main's build and on the whole-way trial; then the weak trial and round 4's build; then the passage by keys.

## what went worse, plainly
- The disk filled once (above); about 3 minutes lost.
- I ran a build beside two renders: it took 199 s instead of 20 and the machine stopped answering for about 3 minutes.
- The first trial build failed typecheck (one line); fixed, rebuilt, its probe restarted.
