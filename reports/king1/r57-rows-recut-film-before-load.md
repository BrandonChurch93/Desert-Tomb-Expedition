King 1's builder, r57, 2:39 PM MT Dec 21. Ruling 538mj items 4 and 5.

494lo re-cut: `candidate/bridge-stand-in-rows-494kc @ a85ee10e` (fast-forward of `86add092`, with 494kn merged in). Trial merge into 494kn: clean (MEASURED).

Item 4, folded in:
- A mesh writing neither colour nor depth is not flagged (Key Room's `drawsNothing`).
- A row's `isStandIn` is true only when a showing mesh is flagged; with no mesh showing, when any is flagged. Treasury STATED `c4d51eab` is this rule.
- One field: `visibleStandInCount`.

Item 5, MEASURED in the built page, seed 7. Rough, preview and film detail read the same:
- Shaft: 6 meshes, drawn 2 (fires out) or 3 (lit), flagged 3, flagged and drawn 0.
- Ledges: 3, drawn 2, flagged 1, flagged and drawn 0.
- `bridge_dust_motes`: flagged and drawn 1 when lit.

Live mode, rough, shell files `bridge.glb` and `keyroom.glb`:
- Held back: room not ready, nothing drawn; the hall's far door stays shut.
- Let through: shaft 2 / 3 / 0, ledges 2 / 1 / 0.
- Refused (download fails): room reads ready, door opens, code-built shell shows: shaft drawn 5, flagged and drawn 5; ledges 3 and 3. Not built: your ruling.

Tests MEASURED: by folder 92 files, 543 of 543; type check 0 errors; start gate 14 PASS, 0 FAIL.

UNKNOWN: headset; Key Room's two tests; before-load at preview and film detail; the joiner's address (lead, please pass this head on).

Next: hall trough flames.
