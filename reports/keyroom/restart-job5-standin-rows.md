# Key Room: restart job 5, the two stand-in rows (Ruling 538mh)

Dec 21, 2026, 2:14 PM MT. Candidate `agent/keyroom-standin-rows-r38` @ `dcfad72b4db522787c4d0b603986921dc18f313e`, cut from join head 494kn `0493e925`.

**Verdict: the flag was wrong. No stand-in shows in the Key Room (MEASURED).**

By row, MEASURED per mesh in a headless browser, walker placed in the room:
- Gear pair (4 meshes, 2 show): the 2 flagged are hidden staging in code. The built gears show.
- Wall torches (17, 6 show): the 5 flagged are hidden staging. The 6 showing are built.
- Slab doors (4, 4 show): the 2 flagged are carriers that write no colour or depth; they hold the built doors.
- Mine: the key carrier, same kind; the pedestal pin, code-made map, 4 mm inside the stone.

Cause: the row took its flag from the first mesh met.

Mend:
- `src/parts/register.ts` (SHARED; lines 481–486, 515–517, 570–578, 590, 622–633, 642–645): a mesh writing neither colour nor depth is not flagged; a row is flagged when a showing mesh is; new field `standInVisibleCount`.
- `src/world/keyroom/index.ts` 1395–1398: the pin takes the built iron maps.
- `src/world/keyroom/standinRows.test.ts`: 5 tests.

After: Key Room rows showing and flagged 0 (was 4); meshes 0 (was 4). MEASURED.

Gates: typecheck clean; 145 files / 759 tests pass; `gate --start` 14 PASS; build, dist-check PASS. Walk, perform: not run, no walk code touched.

Proof: `agent/keyroom-play-proofs-r34` @ `50d9faa7`, `job5/`.

Not reached: a built-site reading; other units' rows, now read by the same rule.
