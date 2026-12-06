# heartbeat 5 (ground round 2), 05:42 sandbox clock

State: stand-in; staging in code. Under 250 words.

MEASURED since heartbeat 4
- Court ground alone, moving every 0.25 m both ways: in 13968 rays, nothing 0, under 0, behind rock 0; out 0 / 0 / 0 (prior apron moving in: 210 / 50 / 0).
- First surface is the far desert: stations facing in 638 on the prior apron, 497 with the court ground; moving in 1047, then 732. The court ground is first in 281 and 525.
- Passage by keys on the better surface (`dist` = build `3d910262bb78`, from commit `7bd6d033`): 22 of 22 legs reached, 329 frames, eye inside a mesh in 0, first drawn surface nearer than 0.6 m in 0, nearest in the canyon 2.94 m, no console message, 541.0 s.
- `npm run -s dist-check` on that `dist`: exit 0.

Pushed to `agent/front-quality-r1-proof` `e1192bca4910b31bd8305bcbf832240909e9fe47` (manifest 54 files):
- `proof/ground_r2/ground_r2_main_route_apron_court_surface.mp4`, 4,688,093 B, sha256 `ac434b404fc32a6895a78c45e564dba8ca3c6066987bff23dbcffbb8b44b0af3`: five panels in a row, unmarked, no sound, 2584x288, 194 frames, 24.25 s: main, route alone, prior apron, court alone, better surface.
- `proof/ground_r2/rs_passage.mp4`, 4,287,953 B, sha256 `04b1ddf8eb4cf7cbba6a61a24b7dfd49c751cd9648efbbf33f3975b592f5c526`: the passage, 329 frames, 41.1 s.
- records: `g_rc_path.json`, `probe_rs_full.json`, `counts.md`.

Changed plan, plainly: the rejected control's stations will not be run; that time goes to the edge-lap trial (looks, then stations and moving rays). No second build for the gate: free disk is 329 MB and a build needs more; the build from the committed code at 04:58 (exit 0) stands for it.

Running: prior apron rebuilt (stills, views), rejected control (looks), main and route views for S02, then the edge-lap trial. Not reached: S02 sheet of all five, the final.
