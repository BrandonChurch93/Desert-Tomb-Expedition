Report 86, King 1. Tue Dec 22 2026, 10:33 AM MT. Rulings 538qd item 3, 538px, 538pj.

Candidate `candidate/reask-tools-538pa-494pq` @ `1d890e8f7c80c008f3b36393cf7d7d8f7f466c57`, on the 74th head `8490de1b`; two tool files.

MEASURED, emulated session
- Before: pillars 0 checks in 200 s, cut (line 43); bridge 1 of 5 held, 4 FAILED.
- After: pillars 11 of 11; bridge 12 of 12.
- Pillars, Door 2, refused: not ready, 0 meshes drawn, 0 flagged and drawn, walker held at z -18.00. Asks 15, 11, 12 in 46.9 s; longest gap 5.5 s. Lifted, no reload: ready in 62.5 s (132 ticks); files served within 4.8 s.
- Bridge, Door 3: the same; held at z -52.80. Asks 29, 11, 13; longest gap 5.2 s. Ready in 173.8 s (392 ticks); served within 3.8 s.
- 538px bounds: 120 s, 300 s, run 900 s; a bound reached prints FAIL, the tool goes on.
- By folder with tools, dist built: 329/329 files, 1,796/1,796 tests. Gate 14 PASS, 0 FAIL. tsc 0.

Finding: I changed my tool after a failing run. First bridge run: 11 of 12; "section set off within 120 s" failed. The page sets the bridge's section off before its door only when ramp and hall are ready; both read the refused flame picture. Set-off is now checked at the door.

Worse: lift to ready 62.5 s and 173.8 s; Entry Ramp STATED 14.2 s.

Real headset UNKNOWN. Free disk 2,166 MB.
