Report 88: lift wait measured (538qp item 1). 11:40 AM MST, Dec 22.

Tool only: `tools/lift-wait-measure.mjs`, `candidate/lift-wait-measure-538qp @ 470a8ddd819e2c9e7fc0a089b6fbadd95d21abd8` (one new file). All MEASURED, two runs each, rough 320x180 software-drawn page, 10 Mbit/s + 20 ms from the lift, exit 0.

(a) Seconds, lift to ready flag (run 1 / run 2):
- Door 3, Entry Ramp's refusal: plain page 13.1 / 13.7 (Entry Ramp STATED 13.6; 14.2 unlimited); session, walker at the door 150.7 / 146.5.
- Door 3, my refusal: plain 25.8 / 26.3; session 173.0 / 171.5 (Report 86: 173.8).
- Door 2, my refusal: plain 7.5 / 7.2; session 53.2 / 50.1 (Report 86: 62.5).
The gap comes from the page kind, not the refused files.

(b) Run 2. Door 3 session: files in by 43.9 s (queued behind ramp 5.1, hall 38.2); parse and decode to 67.4; card and first draw to 171.5 (495 session frames, 0.35 s each); release: 32 ticks, the 0.7 m walk alone. Door 2 session: files in by 3.3; decoded by 3.6; card and draw to 50.1 (146 frames); release 14 ticks.

(c) The tool waits for the section's `deferredLoadStatus()` ready: the door's own release condition, nothing later. Entry Ramp read the same flag.

The emulated page tells order, counts and frames. Seconds on a real Quest 3: UNKNOWN.

tsc 0; gate 14 PASS; by-folder 328 of 329 files (still-fresh: browser closed; alone 1 of 1). Disk 2,167 MB. 494py unmerged; 2c follows.
