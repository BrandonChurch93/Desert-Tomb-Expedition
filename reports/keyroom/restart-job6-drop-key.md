# Key Room builder: job 6, desktop drop key (Ruling 538mh)

Dec 21, 2026, 1:49 PM MT. Sent to the judge.

**Cause found: no defect in the game.** The judge's check erred twice (STATED by the judge, 1:45 PM, after its own repeat run): it read `location === 'dropped'`, the game writes `'ground'`; it waited 3.4 real seconds, the words come after 3 game seconds.

**MEASURED by me, built site, headless Chromium 640x360, real key presses:**
- Q drops the pry bar at once in five press forms, also at the judge's spot beside the camp lamp.
- Words "Pick up your pry bar." came 183 ticks after the press: 20 and 23 real seconds on SwiftShader (about 8 ticks a second).
- Only a key event with no `code` does nothing. Not mended: no real keyboard sends that.

**Candidate (tests only, no game code):** `agent/keyroom-dropkey-r37` @ `34d9acccde3ad54cae2443c8ab290eb4651e3375`, on join 494kl `4279b2e5`. One new file in a shared folder: `src/ui/desktop-drop-key.test.ts`, 4 tests through `bindDesktopControls` wired as `src/main.ts` wires it: Q main hand then other hand, held Q no repeat, words timing, Tomb Front door seal shut with dropped words then open.

**Gates (MEASURED):** typecheck clean; 68 files, 344 tests pass; `gate --start` 14 PASS; build and dist-check PASS.

**Proof:** `agent/keyroom-play-proofs-r34` @ `4b4a1dcc`, `proof/keyroom/round34/job6/`.

**Not reached:** a real headset (UNKNOWN). Hand-play state id stays `camp_arrival` at Tomb Front (MEASURED): Dig Camp's builder owns that.

Dig Camp's builder told: none of his lines touched. Next: job 5.
