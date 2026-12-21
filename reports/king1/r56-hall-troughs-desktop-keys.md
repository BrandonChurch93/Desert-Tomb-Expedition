King 1's builder, 2:30 PM MT Dec 21. Ruling 538mj item 2: the hall troughs by desktop keys. My reading: the game lights; the check stood 0.06 m outside the hall.

MEASURED on 494kn @ 0493e925's own source, through the live step and interact functions the keys call:

- The rule (`src/walk/live-step.ts:411-414`): area 4, torch lit, within 3.5 m of [-1.9, -29.6]. The E key passes no hand (`src/core/engine.ts:849-851`), so aim is not used.
- Walk to z -27.94 on the centre line: area 3, no prompt, E gives "none".
- Walking in: at z -27.98 E does nothing; at z -28.00 the prompt "E: Light oil trough" shows and E lights. On x -1.9: -27.99 nothing, -28.01 lights.
- From [0, -3.5, -28.5]: E lights. Then the mirrors: 4 of 4, beam true, door 1.00, and the walk reaches [0, -54.5], area 5.
- Troughs left unlit, 494kn still turns the mirrors: door 1.00, bridge reached.

For the judge. Stand point: [0, -3.5, -28.5] or [-1.6, -3.5, -29.6]. Aim: any. Keys: forward, then E. Torch lit and in the hand. The entry point [0, -3.5, -28] lies on the area line; short of it is area 3.

STATED by code: the drawn door stays shut until group `bridge_keyroom` is ready (`src/scenes/blockoutCore.ts:2729-2734`).

UNKNOWN: real key events in the built page from a cold load. My walker reached the hall by script, then live steps. Probe not committed.

No fix candidate.
