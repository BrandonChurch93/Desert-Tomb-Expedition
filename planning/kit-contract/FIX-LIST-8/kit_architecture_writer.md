# Eighth round: what changed in your files (kit_architecture_writer)

Every change below is already made in both clones, by exact, counted replacement. Kits: S is the Swamp, D is the Desert.
Clones: `<manager's machine>/repos/Swamp-Temple-Expedition/planning/kit-draft` and `<manager's machine>/repos/Desert-Tomb-Expedition/planning/kit-draft`.

OLD is the text that stood; NEW is the text that stands now. A change marked "added after" keeps its OLD text and puts the new sentences straight after it.

## Change 49 (C163): `kit/05-ARCHITECTURE.md`, kits S, D, 1 place a kit

OLD:

```
while either is not a number no paid call is made, not even a test
```

NEW:

```
while either is not a number no call to ElevenLabs of any kind is made, not even a test
```

## Change 65 (C165, C166): `kit/05-ARCHITECTURE.md`, kits S, 1 place a kit

OLD:

```
In Phase 3 the quality team also builds the far parts of `causeway` and `gate` that the look sample's two stills and its clip show, as seen from the boardwalk and no nearer (`kit/08-BUILD-ORDER.md`, Phase 3 · The look sample (quality team)). Each stays a part of its own unit in `parts/PARTS.json` and is finished in Phase 4 with its unit. They are made in their own units' folders (`src/scenes/causeway/`, `src/scenes/gate/`, `pipeline/blender/causeway/`, `pipeline/blender/gate/`). Until "Look lock" is written in `kit/PROGRESS.md` the quality team owns those folders as it owns the boardwalk's; then all pass to the build team in the same logged line. In Phase 4 the build team finishes each part for near views and does not start it over: what Phase 3 made stays as the part's far form (the manager's call, Dec 2, 2026).
```

NEW:

```
In Phase 3 the quality team also builds the parts of `crossing`, `causeway`, `gate` and `landing` that a frame of Review stop 1 has in a straight line of sight, to the finish the frames of the stop need and no nearer (`kit/08-BUILD-ORDER.md`, Phase 3 · The look sample (quality team)). Each stays a part of its own unit in `parts/PARTS.json` and is finished in Phase 4 with its unit. Each is made in a subfolder `sample/` of its unit's two folders (`src/scenes/<unit>/sample/`, `pipeline/blender/<unit>/sample/`). Until "Look lock" is written in `kit/PROGRESS.md` the quality team owns those subfolders as it owns the boardwalk's folders, and the rest of each unit's folders stays the build team's; then the subfolders pass to the build team in the same logged line. In Phase 4 the build team finishes each part with its unit and does not start it over: what Phase 3 made is kept and built on, and where the stop had a part only far off it stays as the part's far form (the manager's call, Dec 2, 2026).
```

## Change 74 (C165, C167): `kit/05-ARCHITECTURE.md`, kits D, 1 place a kit

OLD:

```
the quality team also owns `src/scenes/gallery/` and `pipeline/blender/gallery/`; then they pass to the build team, logged.
```

NEW:

```
the quality team also owns `src/scenes/gallery/` and `pipeline/blender/gallery/`; then they pass to the build team, logged. In Phase 3 the quality team also builds the parts of `burial`, `keyroom`, `bridge` and `pillars` that a frame of Review stop 1 has in a straight line of sight, to the finish the frames of the stop need and no nearer (`kit/08-BUILD-ORDER.md`, Phase 3 · The look sample (quality team)). Each stays a part of its own unit in `parts/PARTS.json` and is finished in Phase 4 with its unit. Each is made in a subfolder `sample/` of its unit's two folders (`src/scenes/<unit>/sample/`, `pipeline/blender/<unit>/sample/`). Until "Look lock" is written in `kit/PROGRESS.md` the quality team owns those subfolders as it owns the gallery's folders, and the rest of each unit's folders stays the build team's; then the subfolders pass to the build team in the same logged line. In Phase 4 the build team finishes each part with its unit and does not start it over: what Phase 3 made is kept and built on, and where the stop had a part only far off it stays as the part's far form. The scorpion, which the stop has in sight where it rests, is built for the stop in its own folder, `src/creatures/scorpion/`, by the build team, with its surface by the quality team (the manager's call, Dec 2, 2026).
```
