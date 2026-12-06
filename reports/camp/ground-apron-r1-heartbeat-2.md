# heartbeat 2 — canyon ground apron r1 (04:10 sandbox clock)

Branch `agent/camp-ground-apron-r1`. Not merged, no sound, no paid call, no deployment. About 300 words. Correction: heartbeat 1 said "under 250 words"; it was 288.

**Rays, same stations, three builds (MEASURED on the page; 16,128 rays from the route's middle, runs 10–33, both ways, + 960 wall-foot rays).**

| build | facing out: nothing / rock under floor | facing in: nothing / under floor | wall feet: nothing / under | eye behind the cliff's skin |
|---|---|---|---|---|
| unchanged main `787af9e4252e` | 0 / 0 | 31 / 10 | 14 / 12 | 8,197 rays, 15 of 24 stations |
| route alone `051b74f3035f` | 226 / 18 | 140 / 123 | 31 / 28 | 0 |
| route + ground, build 1 `dda9ecde2f2a` | 1 / 0 | 140 / 34 | 23 / 0 | 0 |
| route + ground, build 2 `014ce474c26a` | 0 / 0 | 140 / 34 | 23 / 0 | 0 |

- Every ray still meeting nothing on build 2 (163) crosses the floor's level in the court, z < 10, outside the court slab's two edges (|x| 3.6–12.9); route alone has the same 163 there. The 34 "under floor" are the desert horizon seen through the same gap. The court is the front unit's; not touched.
- Build 1's one ray (from run 18, facing out) slipped under the camp sand's edge past the apron's end; build 2 carries the apron 4 m in under that sand. Build 1 is kept.
- Main's low counts are not a better floor: at 15 stations its rays start behind the rock.

**Offline (MEASURED).** No apron point lies at or above the camp's sand where that sand lies (5,115 points). Its place in the camp's picture is sand (mean 200.6, 172.6, 133.4; the terrain's 201, 173, 134); the rocks' is cliff foot (164.7, 108.3, 76.7).

**Look.** One matched native pair, run 22 facing out: route alone, and route + ground (build 1). The second shows pale sand and two rocks beside the red floor slab where the first shows haze. The slab stays red; the sand beside it is the camp's paler sand.

**Gates, build 2.** Typecheck exit 0; camp tests 20/20; build exit 0; dist-check exit 0.

**Running.** Build 2's native still and moving frames; main's and route's moving frames; camp-mouth views.

**Worse, plainly.** Two native stills at once ran the machine out of memory for five minutes; main's first still was lost and is being made again. The court's 163 rays are untouched.

**Not reached yet.** Moving comparison, camp-mouth numbers, walking with keys.
