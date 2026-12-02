# Eighth round: what changed in your files (kit_build_order_writer)

Every change below is already made in both clones, by exact, counted replacement. Kits: S is the Swamp, D is the Desert.
Clones: `<manager's machine>/repos/Swamp-Temple-Expedition/planning/kit-draft` and `<manager's machine>/repos/Desert-Tomb-Expedition/planning/kit-draft`.

OLD is the text that stood; NEW is the text that stands now. A change marked "added after" keeps its OLD text and puts the new sentences straight after it.

## Change 10 (C155): `kit/08-BUILD-ORDER.md`, kits S, D, 1 place a kit

OLD:

```
If units are parked, it also asks, once and for all parked units together, what he wants done with them, unless the quality check has asked first (`AGENTS.md`, Showing the work).
```

NEW:

```
"For the user to decide:" carries one thing and no other: approve the stop, or send notes (`AGENTS.md`, Showing the work). Parked units are named in "Critic status" and shown with the rest; at stop 3 they get no question of their own, because approving the stop accepts every unit it shows.
```

## Change 35 (C157): `kit/08-BUILD-ORDER.md`, kits S, D, 1 place a kit

OLD:

```
Install what the workspace lacks into a git-ignored folder. Run `npm run caps`.
```

NEW:

```
Install what the workspace lacks into a git-ignored folder. Run `npm run caps`. Write the rows of `ASSETS.md`, Terms of the tools, one for each tool that makes a picture, a sound or a model; no picture the build generates is committed before the row of the picture generator is written (`kit/06-ASSETS.md`, Terms of the tools; the manager's call, Dec 2, 2026).
```

## Change 36 (C157): `kit/08-BUILD-ORDER.md`, kits S, D, 1 place a kit

OLD:

```
every version pinned;
```

NEW:

```
every version pinned; the rows of Terms of the tools written;
```

## Change 37 (C159): `kit/08-BUILD-ORDER.md`, kits S, D, 1 place a kit

OLD:

```
Stage: finished and posted; the chat's title can move to (Ready for Review).
```

NEW:

```
Stage: delivered; the chat's title can move to (Ready for Review).
```

## Change 53 (C163): `kit/08-BUILD-ORDER.md`, kits S, D, 1 place a kit

OLD:

```
and it means no paid call, not even a test [HOUSE-RULES 17]
```

NEW:

```
and it means no call to ElevenLabs of any kind, not even a test [HOUSE-RULES 17]
```

## Change 54 (C163): `kit/08-BUILD-ORDER.md`, kits S, D, 1 place a kit

OLD:

```
while either holds no number no paid call is made.
```

NEW:

```
while either holds no number no call to ElevenLabs of any kind is made.
```

## Change 55 (C163): `kit/08-BUILD-ORDER.md`, kits S, D, 1 place a kit

OLD:

```
No paid sound call, not even a test, until Brandon gives a number.
```

NEW:

```
No call to ElevenLabs of any kind, not even a test, until Brandon gives a number.
```

## Change 63 (C165, C166): `kit/08-BUILD-ORDER.md`, kits S, 1 place a kit

OLD:

```
- The far things of the two stills. The stills look down the axis and show the causeway (kerbs, flight, heads; unit `causeway`) and the temple front with the round door and the tree (unit `gate`). The quality team builds those far things in this phase, to the finish the two stills and the clip need as seen from the boardwalk through the fog, and no nearer. Each stays a part of its own unit in `parts/PARTS.json`. They are made in their own units' folders (`src/scenes/causeway/`, `src/scenes/gate/`, `pipeline/blender/causeway/`, `pipeline/blender/gate/`). Until "Look lock" is written in `kit/PROGRESS.md` the quality team owns those folders as it owns the boardwalk's; then all pass to the build team in the same logged line (the manager's call, Dec 2, 2026; `kit/05-ARCHITECTURE.md`, Folders). Each is `built` when it holds no flagged pixel in the `standins` view from the two cameras and along the clip. Each is finished for near views in Phase 4, with its unit.
```

NEW:

```
- What the stop has in sight of other units. "Shows" means in a straight line of sight in a frame of the stop, lit or not: the `standins` view decides, and the builder runs it on every frame of the two stills and the two clips before the stop is delivered. MEASURED by the manager on the solids of `world/layout.json`, not in a built scene, with light and fog not counted and each moving piece where the layout has it at rest: the two stills have in sight the water beyond the broken end with its trunks, its old posts and the fallen head (unit `crossing`; 42.4 % of the still beside `S02` and 29.8 % of the still beside `LOOK`, the water from 4.9 m), the causeway with its kerbs, its flight, its heads and the vines that close the way (unit `causeway`; 6.7 % and 9.2 %) and the temple front with its tiers, its door frame, the tree on its roof and the two trunks beside it (unit `gate`; 2.0 % and 4.6 %). Looking back, the clips have in sight the water, the trunks, the dock and the first run of the boardwalk at the landing (unit `landing`; 26.8 % of rays all round from the walker's eye, a point every half metre of the boardwalk's path). The builder checks it in the scene. Which parts a clip has in sight depends on where the performer looks: the builder picks the takes and logs them. In this phase the quality team builds the parts of other units that a frame of the stop has in sight, to the finish the frames of the stop need, and no nearer. Each stays a part of its own unit in `parts/PARTS.json`. Each is made in a subfolder `sample/` of its unit's two folders (`src/scenes/<unit>/sample/`, `pipeline/blender/<unit>/sample/`). Until "Look lock" is written in `kit/PROGRESS.md` the quality team owns those subfolders as it owns the boardwalk's folders, and the rest of each unit's folders stays the build team's; then the subfolders pass to the build team in the same logged line (the manager's call, Dec 2, 2026; `kit/05-ARCHITECTURE.md`, Folders). A part is `built` when the `standins` view flags none of it in any frame of the stop. Each is finished in Phase 4, with its unit, and is not started over. Where the `standins` view flags a room inside the temple through a gap between the temple's boxes in the layout (MEASURED the same way in the still beside `LOOK`: 288 pixels of `roots`, 79 of `sideroom` and 18 of `heart`, of 4,161,600), the builder closes the gap with the temple's own stone and logs it.
```

## Change 64 (C165, C166): `kit/08-BUILD-ORDER.md`, kits S, 1 place a kit

OLD:

```
The far things of `causeway` and `gate` that Phase 3 built for the stills of Review stop 1 are finished here for near views: the build team finishes each and does not start it over, and what Phase 3 made stays as the part's far form.
```

NEW:

```
The parts of these units that Phase 3 built for the frames of Review stop 1 (in each unit's `sample/` subfolder) are finished here with their units: the build team finishes each and does not start it over, and what Phase 3 made is kept and built on; where the stop had a part only far off, it stays as the part's far form.
```

## Change 71 (C165, C167): `kit/08-BUILD-ORDER.md`, kits D, 1 place a kit

OLD:

```
- A creature is its own unit. It holds stop 1 only if the stop shows it. Here the scorpion is not shown: it is still in its end bay and not seen.
```

NEW:

```
- A creature is its own unit. It holds stop 1 only if the stop shows it. Here the scorpion is shown: where it rests, in the dark end bay, it is in a straight line of sight in both stills and from every point of the clips' path (MEASURED by the manager on the solids of `world/layout.json`, not in a built scene: its box in the layout takes 5,630 pixels of the still beside `S08` and 5,822 of the still beside `LOOK`, of 4,161,600, 0.14 % of each, from 32.3 m, and is in sight from all 81 points taken along the path; the end bay is open to the aisle, and no king or plinth hides a 3 m body: only the dark does). So it holds the stop as it rests: it is built in this phase as it lies in its end bay, by the build team with its surface by the quality team, to the finish the frames of the stop need, and no nearer (the manager's call, Dec 2, 2026). It is not lit for the stop: the far end stays black, as `S08` and `LOOK` show it. The builder checks it in the scene.
- What the stop has in sight of other units. "Shows" means in a straight line of sight in a frame of the stop, lit or not: the `standins` view decides, and the builder runs it on every frame of the two stills and the two clips before the stop is delivered. MEASURED by the manager on the solids of `world/layout.json`, not in a built scene, with light not counted and each moving piece where the layout has it at rest: the two stills have in sight, through the far doorway (2.2 m wide and 2.6 m high, 34.2 m from the camera of the still beside `S08`), the burial chamber with its gold back wall, sun disc and star band, its sarcophagus, its raised floor and step, its two short fire troughs and its floor (unit `burial`; 0.21 % of the still beside `S08` and 0.22 % of the still beside `LOOK`, from 34.8 m), and so has a clip that looks down the gallery. Looking back, the clips have in sight the wall the gallery shares with the key room, which is a solid of `keyroom` in the layout, and through its open door the key room (unit `keyroom`; 7.5 % of rays all round from the walker's eye, a point every half metre of the clips' path), and beyond it parts of the blade bridge (unit `bridge`; 0.08 %) and the far door and far wall of the hall of pillars (unit `pillars`; 0.05 %, from 17.1 m). The builder checks it in the scene. Which parts a clip has in sight depends on where the performer looks: the builder picks the takes and logs them. In this phase the quality team builds the parts of other units that a frame of the stop has in sight, to the finish the frames of the stop need, and no nearer. Each stays a part of its own unit in `parts/PARTS.json`. Each is made in a subfolder `sample/` of its unit's two folders (`src/scenes/<unit>/sample/`, `pipeline/blender/<unit>/sample/`). Until "Look lock" is written in `kit/PROGRESS.md` the quality team owns those subfolders as it owns the gallery's folders, and the rest of each unit's folders stays the build team's; then the subfolders pass to the build team in the same logged line (the manager's call, Dec 2, 2026; `kit/05-ARCHITECTURE.md`, Folders). A part is `built` when the `standins` view flags none of it in any frame of the stop. Each is finished in Phase 4, with its unit, and is not started over.
```

## Change 72 (C167): `kit/08-BUILD-ORDER.md`, kits D, 1 place a kit

OLD:

```
the scorpion is still in its end bay and is seen in neither (the manager's call, Dec 2, 2026).
```

NEW:

```
the scorpion is still at rest in its end bay, in the dark, and it is in a straight line of sight from every point of that path, so it is built as it rests before the stop is delivered (the manager's call, Dec 2, 2026).
```

## Change 73 (C165, C167): `kit/08-BUILD-ORDER.md`, kits D, 1 place a kit

OLD:

```
`keyroom`, `burial`. `scorpion`, begun in Phase 3, is finished with `gallery`.
```

NEW:

```
`keyroom`, `burial`. The parts of these units that Phase 3 built for the frames of Review stop 1 (in each unit's `sample/` subfolder) are finished here with their units: the build team finishes each and does not start it over, and what Phase 3 made is kept and built on; where the stop had a part only far off, it stays as the part's far form. `scorpion`, begun in Phase 3, is finished with `gallery`.
```

## Change 85 (C167): `kit/08-BUILD-ORDER.md`, kits D, 1 place a kit

OLD:

```
the far end is black, and the scorpion is still in its end bay and not seen
```

NEW:

```
the far end is black, and the scorpion is still at rest in its end bay, in the dark, where both stills have it in a straight line of sight
```
