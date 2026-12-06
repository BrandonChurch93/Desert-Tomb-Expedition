# Key room round 19, heartbeat 2 (23:22 MT)

Branch `agent/keyroom-look`; three separate code commits on top of round 18's `c7cc5240` (untouched):

- `7993344a` door travel, unit side: `setDoorDrop(entryProgress, exitProgress)`, 0 up, 1 shut.
- `8d1fc24d` wheel patina (the two wheels' own crust).
- `a8c229ad` right-edge holder (darker iron and wood).

MEASURED

- Door slabs, drawn top against solid top, 31 moments of the real walk: now 1.395 m (entry), 1.267 m (far); with `setDoorDrop(progress, progress)` 0.002 m, 0.000 m. The caller's line is with the lead; mine is local, unpushed.
- Wheels, preview 1360, lit 40 % of the nearer wheel's box: S07 L 28.0 a 2.8 b 17.6; round 18 L 40.3 a 11.7 b 28.6; now L 44.0 a 7.4 b 29.5. Less red, not darker.
- Wall patch right: L 29.9, contrast 2.78, as round 18.
- Typecheck 0, clean build 0 at `a8c229ad`.

STATED

- 0.7 m and lowest legal state: no engine film. The autopilot's route jams at 4.67 s (0.175 m); live play has no key or jam action. Both lie in `src/walk/`, `src/core/`: not mine.
- Door relief: the entry slab's gilt faces the bridge; neither view sees it. S07's far door is dark with faint relief; mine is a plain pale slab under dust (sheet line 104: plain). Not changed.
- Holder: shaft dark brown, plate dark grey; shaft's foot lighter than S07's, cause UNKNOWN.

Not reached: film stills (rendering), mid-travel film (waits on the caller), dist-check, `npm test`.
