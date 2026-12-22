# Key Room, tracked hands only (538ra, 538rc), 1:31 PM MT Dec 22

Emulator (iwer 2.9.2, no headset), 81st merge `19677de2`, 320x180, two runs. All MEASURED; real Quest 3 UNKNOWN; sound UNKNOWN. Walking is arm swing, turning the head; the test only placed the walker at [0, -63.5] (tick 241).

1. Camp set-up: yes. Pry bar pinched tick 103, rides 107; torch 137; lit 235.
2. Walk in: yes. Area 6 at tick 353.
3. Right wall torch by touch: yes, tick 785; flame drawn.
4. Far wall torch: yes, tick 951.
5. Key by right pinch: yes, tick 1064; rides at once; slabs drop, ceiling starts.
6. No jam (run 1): far slab holds at z -69.80; set-back 20.1 s after the key; room reset, torches stay lit.
7. Gears by empty right pinch: yes, tick 1161.
8. Far slab up in 3.0 s; into area 7 at tick 1722; Door 4 held 0 ticks.

Catches, none in my files (`src/walk/`):
- Opening the hand after the jam drops the pry bar (tick 1522).
- Turning the body 90 degrees in 1.0 s, hands at the body, walks 1.44 m; head alone 0.000 m.
- No words at any step.
- One speed: 1.30 m/s; coasts 0.45 m after the swing stops.

Not reached: thumb-to-middle turn (no emulator pose); other rooms. Four console 404 lines, files UNKNOWN.

No source edited. No shared file. Gates not run: no code change. Proof: `agent/keyroom-play-proofs-r34` at `83d84810`, `proof/keyroom/round34/r50/`.
