# Front round 6, part 1: the obstructed eye positions (interim)

Unit state: stand-in. Unchanged main `cfc017219414ebd3f0d69d47730367ffe1e4f420` was built by itself (build exit 0, code `25772fd864b5`, working tree clean) and walked in a browser. No page source was changed: the ray test is a script injected before the page loads; it asks three.js for its own scene and renderer and tests every shown triangle.

## What was done (MEASURED)

- Real walking camera: live mode, rough tier, 960x540, run from the camp start (25.556, 55.011) through the mouth and the bend to the centre line; every leg reached. Stations z 20, 18, 16.9, 13.5, 11 facing in, then 11, 18, 20 facing out.
- Artist's path: capture mode, film tier, `exterior.front`, camera set to the same stations (eye y 0.45).
- Walking camera: eye y 0.45 (floor -1.2 + 1.65), vertical angle 43.0, near 0.05. Artist's path: same eye, vertical angle 54.9, near 0.05.

| station | walking camera: first drawn surface | artist's path: first drawn surface |
|---|---|---|
| z 20 in | 0.163 m, `camp_canyon_cliffs_hero`, at z 19.80 | 0.196 m, same mesh, at z 19.80 |
| z 18 in | 0.284 m, same mesh, at z 17.73 | 0.331 m, same mesh, at z 17.67 |
| z 16.9 in | 12.5 m, front sand (clear) | 16.6 m, door slab (clear) |
| z 13.5 in | 10.5 m, front sand (clear) | 13.2 m, door slab (clear) |
| z 11 in | 9.2 m, front sand (clear) | 10.7 m, door slab (clear) |
| z 11 out | 0.991 m, `camp_canyon_cliffs_hero`, at z 11.94 | 0.939 m, same mesh, at z 11.94 |
| z 18 out | 4.50 m, same mesh, at z 22.49 | 4.49 m, same mesh, at z 22.49 |
| z 20 out | 2.54 m, same mesh, at z 22.49 | 2.49 m, same mesh, at z 22.49 |

- The mesh is `area_1_camp / camp_blender_hero / Scene / camp_canyon_cliffs_hero` (the camp unit's cliffs, 13,088 triangles, material `camp_baked_matte`). Its world transform is the identity on both paths: the same object in the same place.
- Along the centre line at eye height its skin is crossed at z 11.94, 13.89, 17.7, 18.14, 18.6, 19.80, 19.87, 22.49 and 22.79.
- The walker's centre was not stopped at any of them.

## Reading

- Not a camera fault (MEASURED): eye height and near plane agree on both paths, and the same mesh with the same transform is the first surface at the same place on both. The angle differs (43 against 54.9) and changes only how much is seen.
- Actual penetration (MEASURED): drawn rock of the camp unit's cliffs stands across the slot's centre line, where the walker walks, in three bands (z about 11.9 to 13.9, 17.7 to 19.9, 22.5 to 22.8). The matched approach camera at z 16.88 stands between two bands and sees their back faces only, which are not drawn; so the fixed view is clear and the walk is not.
- It is not the front module and not round 5. The mesh is the camp's; I have not changed it.
- UNKNOWN: whether the mesh was meant to stop at the canyon mouth, and whether the walker's stops should stand in front of it. Both are for the camp unit's owner.

## Not reached yet

- The same two probes on the round 5 build; the stones; the moving walk.

## Added 01:55: the round 5 build, artist's path (MEASURED)

- Same stations on the round 5 build (`c30ba62c`, code `ca58d7c88038`): the same mesh is the first drawn surface at the same distances (0.196 m at z 20, 0.331 m at z 18, 0.939 m at z 11 facing out). Round 5 neither made nor moved it.
