# heartbeat 1 (02:47 sandbox clock), camp / entrance route repair, trial 1

State: stand-in; staging in code; a trial. No row changed. Not final.

- Branch `agent/camp-route-repair-r1`, from main `1f795b53`; code commit `1a29262afc77ac66ff4ebe34cb3935ba5948a521`: `src/world/camp/route.ts` (15,622 bytes, new), `src/world/camp/route.test.ts` (6,624 bytes, new), `src/world/camp/loader.ts` (5,943 bytes; one import and one call added). Nothing else is changed: the camp's file, its textures, the layout, the colliders, the walker and the cameras are as on main (STATED from the diff).
- What it does (STATED): when the camp's file has loaded, the points of the one mesh `camp_canyon_cliffs_hero` that stand in the walking route are carried back across the route to the walls' line (1.3 m from the route's middle; the layout's walls are at 1.25). 1,334 of 7,220 points move, the furthest 3.55 m; one boulder at the mouth is moved whole 0.55 m. No point, triangle or uv is added or removed.
- MEASURED from the mesh (`route.test.ts`): sampled points of the cliffs inside the route 14,942 as loaded, 0 reshaped; in the court 86, 0. Points that lie together as loaded (648) lie together reshaped, none apart: no seam is opened between them.
- MEASURED gates at `1a29262a`: typecheck 0; `npx vitest run src/world/camp src/scenes src/walk src/world/escape` 0 (17 files, 153 tests); build 0 (code `051b74f3035f`).
- MEASURED in the page (live mode, the page's own walking camera, real keys, eye y 0.45 = 1.65 m over the floor): one go from the camp's start to the bend, run in to the court and out, walk in to the court and out, run back to the camp's start. 22 legs, all reached; 331 pictures taken in motion, 202 of them in the canyon. Eye inside a mesh: 0 pictures (main: inside the cliffs at z 18). Nearest first drawn surface on the middle ray in the canyon: 2.69 m (main: 0.163 m at z 20, 0.284 m at z 18, 0.991 m at z 11 facing out).
- At the stops, repair: z 20 in 13.8 m (the court's sand), z 18 in 13.2 m, z 11 out 13.8 m (the cliffs at the bend), running; walking 13.9, 13.1, 13.8. The stops by keys fell up to 0.37 m from main's positions (the walker coasts); a second run that creeps to main's exact positions is queued, on the repair and on unchanged main.

Not yet: fixed views before and after (camp, court, ramp, fitted S02 view), wall contact left and right, views from outside and above, the same passage on unchanged main.

Pictures (proof branch `agent/front-quality-r1-proof`, commit `670d39ea0188379f8d4d271a567a64c5a8fea267`, folder `proof/route_r1/`):

| File | Bytes | sha256 | Shows |
|---|---|---|---|
| `rr1_before_after_stations.png` | 937,553 | `5175a950d74f5a6647049010a0fa6a19af49b64d9ff045973be4702e20659c20` | left unchanged main, right the repair; rows: z 20 facing in, z 18 facing in, z 11 facing out. Left: rock fills the picture or half of it. Right: a slot with the tomb front, or the bend, at its end. |
| `rr1_passage_strip.png` | 1,852,446 | `0c07b7d8e4d248f38e56110c7557025180682332fd490dc196c0f88ea98835da` | twelve places of the one passage, in order. |
| `rr1_passage.mp4` | 3,557,405 | `c15d6151946e425e520d1e545d752c3f24a8f09eaee30318745d36788c6caac1` | the 331 pictures in order, no sound. |
