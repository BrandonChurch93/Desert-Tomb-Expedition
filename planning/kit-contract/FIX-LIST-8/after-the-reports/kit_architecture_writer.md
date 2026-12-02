# Eighth round, after the writers' reports: what changed in your files (kit_architecture_writer)

Every change below is already made in both clones, by exact, counted replacement. Kits: S is the Swamp, D is the Desert.
Clones: `<manager's machine>/repos/Swamp-Temple-Expedition/planning/kit-draft` and `<manager's machine>/repos/Desert-Tomb-Expedition/planning/kit-draft`.

OLD is the text that stood; NEW is the text that stands now. A change marked "added after" keeps its OLD text and puts the new sentences straight after it.

## Change 19 (C175): `kit/05-ARCHITECTURE.md`, kits D, 1 place a kit

OLD:

```
is built for the stop in its own folder, `src/creatures/scorpion/`, by the build team, with its surface by the quality team
```

NEW:

```
is built in Phase 3 in its own folders, `src/creatures/scorpion/` and `pipeline/blender/scorpion/`, by the build team, with its surface by the quality team
```

## Change 34 (C172): `kit/05-ARCHITECTURE.md`, kits S, D, 1 place a kit

OLD:

```
to the finish the frames of the stop need and no nearer
```

NEW:

```
to the finish the frames of the stop need and no further
```

## Change 35 (C173): `kit/05-ARCHITECTURE.md`, kits S, D, 1 place a kit

OLD:

```
- One agent per unit folder at a time.
```

NEW:

```
- One agent per unit folder at a time; a `sample/` subfolder counts as a folder of its own while the quality team owns it (above).
```

## Change 36 (C173): `kit/05-ARCHITECTURE.md`, kits S, D, 1 place a kit

OLD:

```
The unit's owner writes it before work on the unit starts, and makes it again after any addendum that names the unit.
```

NEW:

```
The unit's owner writes it before work on the unit starts, and makes it again after any addendum that names the unit. Where the quality team builds parts of a unit in Phase 3, in the unit's `sample/` subfolders, the unit's owner writes the sheet before those parts are started.
```

## Change 37 (C173): `kit/05-ARCHITECTURE.md`, kits S, D, 1 place a kit

OLD:

```
Each stays a part of its own unit in `parts/PARTS.json` and is finished in Phase 4 with its unit.
```

NEW:

```
Each stays a part of its own unit in `parts/PARTS.json`, where its row carries the mark `sample` until its unit has finished it, and is finished in Phase 4 with its unit: a unit goes to its critics with no row still marked `sample`.
```

## Change 38 (C173): `kit/05-ARCHITECTURE.md`, kits S, D, 1 place a kit

OLD:

```
- `parts/PARTS.json` lists every part with its unit, state (`stand-in`, `built`, `fallback`) and file hash. Nothing is removed from it.
```

NEW:

```
- `parts/PARTS.json` lists every part with its unit, state (`stand-in`, `built`, `fallback`) and file hash. Nothing is removed from it. A part built in Phase 3 for the frames of Review stop 1 carries the mark `sample` until its unit has finished it (Folders, above).
```

## Change 45 (C174): `kit/05-ARCHITECTURE.md`, kits S, 1 place a kit

OLD:

```
and where the stop had a part only far off it stays as the part's far form (the manager's call, Dec 2, 2026).
```

NEW:

```
and where the stop had a part only far off it stays as the part's far form. The alligator, which the two stills show, is built in Phase 3 in its own folders, `src/creatures/alligator/` and `pipeline/blender/alligator/`, by the build team, with its surface by the quality team (the manager's call, Dec 2, 2026).
```
