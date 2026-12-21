# Key Room job 7: restart at the end (Dec 21, 3:30 PM MT)

Branch `agent/keyroom-restart-r40` @ `ab8b2179`, join 494kp merged in. Proofs: `agent/keyroom-play-proofs-r34` @ `bf89bb9e`, `job7/`.

Control: the state table names none. Chosen: desktop R; headset, a trigger press or empty-hand pinch that does nothing else. Both act only at `escape_canyon_mouth`. Words: "R: Start again"; in a session "Start again" (538lz).

MEASURED, desktop, headless Chromium: whole game by the live step and interact paths, 0 set-backs, end at tick 11955. Real Q there: no restart. Real R: `camp_arrival`, tick 0, Dig Camp start, tools, key and mask back in place. At tick 9000 against a never-played page: walk state, 0 fields differ; 1252 objects, 1243 equal.
Left differing: six scorpion claw joints by at most 0.008 (cause UNKNOWN, not mended); the unlit carried torch light; two hidden door cues.

MEASURED, headset emulator (not a headset): 9 of 9 checks; trigger and pinch restart, a held trigger does not repeat. The end there came by the route script. Real Quest: UNKNOWN.

Defect found, not mine, not edited: the escape night saves the camp lamp's strength after the light budget put it out (`src/world/escape/nightSky.ts` ~1256, ~1527), so the lamp stays dark. Mended inside the restart only.

Shared files: `src/core/engine.ts` 89, 709, 881–906, 1006, 1059–1060; `src/main.ts` 28, 30, 274–275, 283–289; `src/ui/desktop-controls.ts` 2, 8–9, 42; new `src/walk/live-restart.ts` and its 7 tests. No Key Room file.

Gates green: typecheck; 448 tests; blockout 9; walk; perform; start gate; build; dist-check.
