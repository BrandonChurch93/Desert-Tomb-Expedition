# Hall of Pillars: the doorway from the floor

The two gilded leaves previously slid sideways into plain sight. The fitted stone piers conceal them and the raised lintel marks the passage. The two existing far lights are at the two bowl flames, not at arbitrary offsets. No extra light, exposure change or reflected-bronze material was taken.

The measured comparison uses the production Blender room, both loaded door leaves, the original split seal, all five authored lights and the same camera. It is an isolated room, not a joined world: fully open looks into empty space here. Walking backward at night is not lit by a fictitious fill.

| Rough room, same fitted camera | Draw calls | Triangles |
|---|---:|---:|
| Before | 31 | 33,374 |
| Stone alone | 32 | 33,510 |
| Relocated lights alone | 31 | 33,374 |
| Doorstone and first light positioning | 32 | 33,510 |
| Mirror batching alone | 25 | 33,374 |
| Installed, lights at bowl centres | 26 | 33,510 |

At the closer doorway camera the count goes from 18 to 19, not down. These are submissions, not FPS. Four mirror heads still have separate yaw and scales of 1, .96, .92 and .82. The front discs preserve their authored axial offsets and thickness; the fork/rim assemblies scale with their heads.

Reproduce the installed result with `node tools/pillars-sun-check.mjs out/work/pocket-proof installed --pockets`. In seven matched poses six rays strike stone at the sides; three central rays clear at full opening, one at half opening and none when shut. The daylight effects switch off at night. No missing assets or browser errors were reported by this room check.

The separate local whole-world capture closed before it saved its first frame. No full-world performance or visual result for this installation, and no new full-route film, is claimed. Continue the torch-carry, passage and return checks on a machine that can load the full world. Older full-world pictures include a different bronze material and cannot stand in for the installed fit.

Origin: `agent/pillars-r7`, independent mirror batching `bb66725b` and doorway `3ebf2db2`, adapted file by file on main. The alternate reflection at `c11180a5` is not part of this fit.
