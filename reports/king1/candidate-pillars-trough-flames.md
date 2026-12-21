# Candidate: the trough flames of the Hall of Pillars, the Blade Bridge way (Ruling 538mj item 3)

King 1's builder, Dec 21, 2026 (Mountain Time). Branch `candidate/pillars-trough-flames-494kn`, on the re-cut stand-in rows candidate `a85ee10e` (494lo), which holds `join/candidate-494kn @ 0493e925`. It stands on my stack, not on 494kn alone, because the fire race candidate (494li) changed the same flame lines of `src/world/pillars/index.ts`.

## What was there

`pillars_flames_core` and `pillars_flames_outer` (row `ramp.braziers-and-fire-bowls`, unit "pillars") were drawn by code: two `createPlumeMaterial` shader materials. With the troughs lit they were 2 flagged meshes drawn (STATED by the judge, 2:00 PM scan; MEASURED here in the state where the picture is refused, below).

## What changed

- `src/world/pillars/troughFlamesLoader.ts` (new): once the baked flame picture has loaded, both meshes are drawn with one plain `THREE.MeshBasicMaterial` that carries it, and their stand-in flag goes off. The material is the Blade Bridge's baked flame material, value for value (`src/world/bridge/braziersFlamesLoader.ts`). The picture is the Blade Bridge's own file, `public/assets/bridge_keyroom/bridge_flame_plume.webp` (15,642 B; core in the left half, outer tongue in the right half). No new picture was made.
- Each card's `uv` is moved into its half at the swap (core 0.004 to 0.496, outer 0.504 to 0.996, the bridge's numbers), not at build, so the code-drawn flame keeps its whole-card `uv` if the picture is refused.
- `src/world/pillars/index.ts` (hook lines): the import, `loadHallTroughFlames`, and one line in the hall's `blenderReady` list.
- `src/world/pillars/troughFlames.test.ts` (new, 6 tests). `tools/pillars-trough-flames-rows.mjs` (new): reads the row from the built page; saves and opens no picture.

Not changed: the race of the fire along the troughs, when the flames show, every light. The loader has no `.visible` write and touches no light (a test reads its source for this).

## MEASURED

In a unit test, with and without the swap, at fire progress 0.1, 0.5 and 1: the height of every flame card is equal, and the strength of every point light of the hall is equal.

In the built page, seed 7, capture mode. `pillars.test` is the hall with the troughs out; `vfx.pillars` is the hall with the troughs lit and the fire all the way round:

| Detail | State | Meshes of the row | Drawn | Flagged | Flagged and drawn |
|---|---|---|---|---|---|
| rough, preview, film (each the same) | troughs out | 6 | 0 | 0 | 0 |
| rough, preview, film (each the same) | troughs lit | 6 | 2 | 0 | 0 |

At each detail, from the view's own eye and three eyes in the hall, `standinsInView()` does not name the row.

With the flame picture refused (a failed download; rough detail; the page asked for it 6 times, each refused): troughs out 6 / 0 / 2 / 0; troughs lit 6 meshes, drawn 2, flagged 2, flagged and drawn 2, and `standinsInView()` names the row with 2 meshes. This is the hall as it was before this candidate, and it is what a player has if this one file fails. Under Ruling 538ml item 2 a failed download is to hold the door and retry; that is the next candidate's work, not this one's.

## Finding, not built here

With the mirror beam on, `standinsInView()` names `pillars_mirror_beams` (1 mesh) from every eye in the hall, at every detail read. It is drawn by code and has no part row. It is the next stand-in of this hall.

## What a download costs

The hall now asks for `bridge_flame_plume.webp` (15,642 B) when the hall loads, before the Blade Bridge asks for the same file. No file was added to the build. The hall is shown once this read has ended, like its other maps.

## Tests (MEASURED)

- By folder (`src/walk src/world/pillars src/world/smallLife src/scenes src/parts src/core src/perform src/world/mechanisms src/world/bridge src/world/bridge_keyroom src/world/keyroom src/hands src/capture`): 93 files, 549 of 549.
- Type check: 0 errors. Start gate: 14 PASS, 0 FAIL.
- `node tools/pillars-trough-flames-rows.mjs --refused`: ends with 0.
- The whole-repo run is off for this builder; the joiner runs it at merge.

## UNKNOWN

- How the flames look: no picture was opened and no look trial was run. The hall's cards are longer along the trough than the bridge's flame cards (0.34 by 1.1 m and 0.56 by 1.7 m), so the same picture is stretched along the trough.
- The headset.
- The row `ramp.braziers-and-fire-bowls` in `parts/PARTS.json` belongs to the Entry Ramp. Its `files` and `usedBy` do not name the hall or this picture; I did not edit another unit's row.
- `ASSETS.md` is not changed: no file was added.

## Merged up, Dec 21 about 4:00 PM MT

This head now stands on the re-stacked stack `342ba107` (join 494kq @ `94f4604b`, trough reach 494mc, the re-cut
mirrors 494kr, far door hold 494ma, and 494kx to 494lo). The merge had no conflict and no line of this
candidate changed. Read again on this head (MEASURED):

- `node tools/pillars-trough-flames-rows.mjs --refused`: ends with 0. Rough, preview and film, each the same:
  troughs out 6 meshes / 0 drawn / 0 flagged / 0 flagged and drawn; troughs lit 6 / 2 / 0 / 0; the row is not
  named by `standinsInView()` from any of the four eyes. `pillars_mirror_beams` is named from each (1 mesh).
- Flame picture refused (rough; 6 asks, each refused): troughs out 6 / 0 / 2 / 0; troughs lit 6 / 2 / 2 / 2, and
  the row is named with 2 meshes.
- By folder, now with escape, treasury, burial, gallery and ramp: 211 files, 1,101 of 1,101. Type check 0
  errors. Start gate 14 PASS, 0 FAIL.

Asked of the lead: by the counting rule of Ruling 538mi the refused state is one a player can reach, and in it
the 2 code-drawn flames show. The Blade Bridge's flames do the same when its picture is refused (same loader
pattern). If that must read 0, the flames can stay undrawn until the picture arrives and the picture be asked
for again without end (the rule of 494ma). Not built: it would leave lit troughs with no flame while it waits.
