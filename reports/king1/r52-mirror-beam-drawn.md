King 1's builder, 1:46 PM MT Dec 21. Item 7: the drawn mirror turn and beam, checked by code.

Branch `candidate/pillars-mirror-beam-drawn-494kc @ 220c8aa8`, on the fire race 5af2f3b0.

1. Found (MEASURED on the built unit): every turned mirror was drawn at 45 degrees. The four plates were off the drawn beam's bounce by 28.7, 20.0, 2.9 and 54.0 degrees. No leg of the beam was drawn until the fourth press, then all four.
2. Built: each turned mirror now has its own angle, worked out from the beam's points (-153.9, 65.0, -132.1, -82.5 degrees). Exact level with the floor; the stands do not tilt, so 21.9, 0.1, 0.1 and 15.3 degrees stay. The beam is drawn leg by leg: leg k when mirrors 1 to k are turned.
3. MEASURED by live presses: in the light's order the mesh draws 1, 2, 3, 4 legs; in the order 4, 2, 1, 3 it draws 0, 0, 2, 4. The seal glows only after the fourth. Door leaves: 0.7 m at 1.5 s, 1.4 m each at 3.05 s. Escape night: no leg.
4. The turn is one frame. Not changed.
5. Hook lines, `src/scenes/blockoutCore.ts`: 75 (import), 2737 (new, beam legs), 2741 (the angle).
6. Tests MEASURED by folder: 59 files, 395 of 395; type check 0 errors; start gate 14 PASS 0 FAIL. Trial merge onto 494km dff51365: clean.
7. UNKNOWN: browser, headset, how the new angles look.

Next: the bridge stand-in rows.
