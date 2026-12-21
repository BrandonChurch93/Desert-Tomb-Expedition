King 1's builder, 1:58 PM MT Dec 21. Ruling 538mh item 3, the bridge rows.

Branch `candidate/bridge-stand-in-rows-494kc @ 86add092`, on the mirror and beam 220c8aa8.

1. Shaft and ledges: nothing to replace. MEASURED in the built page (rough tier, fires out and lit): shaft 6 meshes, 3 flagged, 0 flagged and drawn; ledges 3 meshes, 1 flagged, 0 flagged and drawn. The flagged ones are the code-built `bridge_chasm_walls`, `bridge_far_wall_stone`, `bridge_ceiling_stone` and `bridge_ledges_stone`, which the Blender shell hides. From five eyes in the lit room no shaft or ledge mesh is named as a stand-in.
2. Cause (MEASURED): a row took its flag from the first mesh met, and in both rows that mesh is a hidden one.
3. Built: each row now also carries `standInCount` and `visibleStandInCount`. No row that read true now reads false. Hook lines: `src/parts/register.ts`, 12 lines in `collectMeshInventory`. New: 3 tests, and `tools/bridge-standin-rows.mjs`, which prints the proof by row and saves no picture.
4. Dust motes: a true finding, not built. `bridge_dust_motes` is drawn by code while a fire burns and has no part row. The same holds for the motes of the Key Room, Treasury, Entry Ramp and Burial Chamber (MEASURED by name). RULING ASKED: a part row as a code-drawn effect, or a card and baked map for each?
5. The key room slab doors row is Key Room's.
6. Tests MEASURED by folder: 64 files, 431 of 431; type check 0 errors; start gate 14 PASS 0 FAIL. Trial merge onto 494kn 0493e925: clean.
7. UNKNOWN: headset; film tier rows.
