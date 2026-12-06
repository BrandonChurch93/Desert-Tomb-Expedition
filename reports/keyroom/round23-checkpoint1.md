# Key room look, round 23, checkpoint 1 (05:12 MT, Dec 6)

Brief saved. Main is `0c0f506d`; it does not hold the key room look. My last jamb, merged onto it without conflict: `agent/keyroom-integ-r23-jamb` `6b7cfdea`.

**Same walk, both builds** (MEASURED): the walker's path on the return is equal tick for tick; key 15693, jam 15973, open 16153 in both. Frames 1360x765, carried torch: two on the approach, three on the return at z -73.0, -72.0, -71.1 (walker x 0, facing the room), one of them also without the torch.

**Read by ray** (reader on `agent/keyroom-diag-r23` `e7c3ee3f`, never merged; walker's lens: horizontal 70, STATED in config), on the last jamb:
- far doorway: both sides appear in all three return frames; they are `keyroom_far_wall_gallery_face`. Sides L 40 to 53 at -73 and -72; 70 and 58 at -71.1. The wall face beside them at -71.1: 88 on the torch's side.
- entry doorway, seen through the room, both sides: `corridors_portals_minor` L 84 to 90 (not mine); my `keyroom_entry_gilt_lining` 70 to 85; `bk_bridge_shell_2` 53 to 73. The carried torch adds under 1 L there.

**Main**: from the gallery the far wall does not draw; the room stands open with thin lines where the doorway is. Whether any jamb surface is there is UNKNOWN until read by ray.

**Proofs**: `agent/keyroom-look-proofs-r23` `54bd2bc6`: six pairs, main left, last jamb right, unmarked.

**Next**: ray on main; one aged-edge treatment on my own surfaces.
