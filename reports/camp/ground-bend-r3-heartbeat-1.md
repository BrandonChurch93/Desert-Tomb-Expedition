# heartbeat 1, ground round 3 (06:28 sandbox clock; brief 06:12, limit 08:12)

State: staging in code; stand-in. Nothing merged, deployed, bought; no sound; no full render.

- Read: `kit/04-LOOK.md` (sha256 `5c907eba…c96d`, the same as round 2's), `kit/sheets/camp.md` whole, the court and floor lines of `kit/sheets/front.md`.
- Disk (MEASURED): 177 MB free at the start. 249 files of `public/` were byte for byte the files of the kept `dist` copies; they now share those files by hard links (content unchanged, `git status` clean): 541 MB free. A build takes 381 MB while it runs and gives it back.
- Why the overlap prototype failed two tests (MEASURED, `proof/ground_r3/records/trial_lap_vitest.log.txt`): its sand stood 1.5 cm over the court slab's top at the rim (−1.185 against a top of −1.2; the test wants it 2 cm under wherever the slab is) and 2.7 mm over the bent slab's top at its far end (−1.1973; the test wants 5 mm under). Both tests guard one thing: none of my sand lies on a walked slab. That is a real invariant; both tests are kept unchanged and pass on this round's code.
- Cause of the line (MEASURED from the height code): the apron is 3 cm under the slab's top on the rim and climbs to 0.5 to 3.6 cm over it within 0.25 m, so a trough runs along the end face and the face's top shows at its back.
- Change (code `747871ef821aae3509c7b61216fe34c8fc4feffb`, build `72110c660bd0`, tree clean): one new small mesh, `camp_sand_terrain_bend_fill` (960 triangles), a level sheet of the same sand filling that trough. It starts on the end face's line 0.2 mm under the top and goes under the apron within 0.45 to 0.75 m. It lies wholly outside both slabs. Round 2's meshes, tests and heights are untouched; the switch `CAMP_GROUND_BEND_FILL` off gives round 2's ground.
- First measure, on the first fill (0.5 mm under, build `3f7c933bc793`): darkest on the end face against the slab's top behind it, original 24.1 and 25.1 levels darker (3 m and 7 m past the bend facing in), prototype 3.9 and 0.5, fill −0.9 and −0.6. The native still enlarged three times still showed a hairline and a tick at the bent slab's corner; hence the second fill (0.2 mm, 0.2 mm clear), now running.
- Running (two renders): stations and moving path with rays on the fill. Then the passage by keys, alone.
- Gates so far: typecheck exit 0; the two camp ground test files exit 0 (14 tests); build exit 0; dist-check exit 0.
- Pictures so far: `agent/front-quality-r1-proof` at `b765d3222f0dbedd4a99d01008cffd8044e8acad`, `proof/ground_r3/` (manifest, 17 files).
- Not yet: coverage before and after, the passage, the orange band in the court and the strip's edge at walking height (to be measured, not expected to change), the matched moving comparison.
