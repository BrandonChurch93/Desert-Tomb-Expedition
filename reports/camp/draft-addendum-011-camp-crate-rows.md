# DRAFT, not in force: Addendum 011 · Two crate rows of the camp in `world/layout.json`

This is a draft by the Dig Camp builder (`/root/king6_mpfb_figure_builder`), written on the lead's Ruling 538oe
(Dec 21, 2026, about 11:05 PM MT), option (b). It is a file outside `kit/` on purpose: only the manager writes an
addendum, and `kit/addenda/README.md` says a change to `world/layout.json` "is an addendum that names the file, the
entry and the new value. Where the config carries that file's sha256 (`world`), it is changed in the same commit."
The piece that carries this draft is marked hold-for-addendum: it is not to be joined before the manager's own
addendum stands in `kit/addenda/`. The number 011 is the next free one on the base of this piece (MEASURED: the
newest there is `010-after-a-memory-cut-carry-on.md`); the manager numbers it.

Every figure is marked MEASURED, STATED or UNKNOWN.

## Why

The two single closed crates of the camp are drawn 0.241 m and 0.381 m from the place the layout gives them
(MEASURED, `src/world/camp/campCornersAndDrop.test.ts`, the block of Ruling 538ne item 1). By the lead's Ruling 538ne
("Both drawn crates stay where they are drawn. Move only their two box middles") the box the walker meets was moved
to the drawn place in code (`CAMP_CRATES_DRAWN_MIDDLE` in `src/scenes/colliders.ts`), and the layout's rows were left
"a layout correction for later". This is that correction: the rows say where the crates are, and the code's own
override goes.

## The change, as an addendum would name it

File: `world/layout.json`, area `1` (the camp), `solids`.

| Entry (`name`) | Key | Old value | New value |
| --- | --- | --- | --- |
| `Closed crate left of the tent` | `centre` | `[19.042, -0.975, 53.892]` | `[19.12, -0.975, 54.12]` |
| `Closed crate at the right edge` | `centre` | `[24.804, -0.975, 52.38]` | `[25.18, -0.975, 52.32]` |

Nothing else in either entry changes: `size [0.8, 0.45, 0.5]`, `turn_y_deg 35`, `kind prop`, `moves false`, `basis`
and `note` stay. Four lines of the file change (291, 293, 310, 312), no other byte (MEASURED by diff).

File: `config/showcase.json`, one line, in the same commit:

| Key | Old value | New value |
| --- | --- | --- |
| `world.layout.sha256` | `fdea3955bcf55985610412e52e3affc91f98e8cb96579e3e20d25ab2d31a906e` | `9db02d7d290b9004811152e17d8e33c5d39e9b4de6d080d760224b811fcdfb5a` |

The new values are the places the crates are drawn at: `CAMP_CLOSED_CRATES` in `src/world/camp/spec.ts` (MEASURED).

## What follows in code, in the same piece

- `src/scenes/colliders.ts`: `CAMP_CRATES_DRAWN_MIDDLE` and the lines that read it are removed; the two boxes come
  from the layout's rows again. The boxes the walker meets do not move (MEASURED by the piece's test).
- `src/world/camp/campCornersAndDrop.test.ts`: the block of Ruling 538ne item 1 asserted the old rows and the
  0.241 m and 0.381 m between row and box; it asserts the new rows and no distance now.

## What the piece does not change, for the manager and the owners

- `kit/sheets/camp.md`, lines 59 and 60, still give `[19.042, -0.975, 53.892]` and `[24.804, -0.975, 52.38]`
  (MEASURED). The kit is not the builder's to edit.
- `tools/emulator-messages.mjs`, line 208, holds `const crate = [24.804, -0.975, 52.38];` (MEASURED). `tools/` is
  not the builder's to edit.
- A copy of the layout under `planning/`: UNKNOWN. The builder never opens `planning/`. If there is one, it holds
  the old rows.
- `world.layout.differences` in `config/showcase.json` reads 14. What it counts against is UNKNOWN to the builder
  (no code reads it, MEASURED by search); if it counts differences from the planning copy, it is the manager's to
  set.
- Records under `reports/scorpion/` and `reports/camp/candidate-cans-turned-recut-538ns.md` hold the old sha256 or
  the old rows. They are records of their day and are not changed.
