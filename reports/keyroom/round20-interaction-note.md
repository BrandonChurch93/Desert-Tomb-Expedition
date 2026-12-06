# Key room round 20: key and jam in free play (a note; nothing changed)

Read on main `426fe304`; `src/walk` and `src/scenes/mechanisms.ts` are equal on `5df452e1` and on my branch.

Why the scheduled walk jams early

- `buildFullRouteScript` (`simulation.ts` 968-971): `take_key`, wait 3 s, walk 2.1 m, `jam_gears`. Nothing ties the jam to the ceiling.
- MEASURED: the jam lands 280 ticks (4.67 s) after the key; the ceiling goes 0.0375 m/s (`mechanisms.ts` 112, 521): 0.175 m.
- 0.7 m needs 18.7 s; the set-back comes at 0.75 m, 20 s (`simulation.ts` 350-354). A wait near 17 s would show it: the route's timing, not mine, not changed.

Free play today

- `interactLive` (`live-step.ts` 144-205) takes the key by `pickUpTool` alone: `keyTaken`, `keyRoomTrapActive`, `keyRoomDoorsDropped` stay false. No slabs, no ceiling; the drawn key stays on the pedestal (`blockout.ts` 1304).
- No branch for the gears. `take_key` and `jam_gears` live only in `performAction` (`simulation.ts` 668-695), called by the script alone.

Smallest safe extension (proposed, for the walk's owner; one file)

- After the pickup, if the tool is `key`: set those three flags.
- A branch before "none": trap active, not jammed, walker or hand near the recess (left wall, z -69.5 to -68.5): `sim.performAction({kind:'action',action:'jam_gears'})`; it already asks for the pry bar.
- Free play steps `stepOneTick`: ceiling, set-back and reset work unchanged. No new state.

Not to duplicate: `agent/treasury-r3` adds a chest branch at the same place in `interactLive`, same pattern; land after it.

To check: desktop reach is 3.2 m, so the key can be taken from the doorway.
