# heartbeat 1 — canyon ground apron r1 (03:47 sandbox clock)

Branch `agent/camp-ground-apron-r1`, from the route repair's tip `ef266b67`. Not merged, no sound, no paid call, no deployment. Under 250 words.

**Verified (MEASURED).** Attached `S02.png` sha256 `f33dfd62…97481d` = the in-place approved file = `config/showcase.json` `S02.sha256`. Attached `04-LOOK.md` sha256 `5c907eba…8c96d` = `kit/04-LOOK.md`; read.

**Where the ground is missing (MEASURED on the page, route alone, 17,088 rays from the route's middle at runs 10–33, both ways, plus the route repair's 10 wall-foot views).**
- Facing out: 226 rays meet nothing; they cross the floor's level left of the bent slab (78), right of it (21) and in the band between the bent slab's end and the camp's sand (127).
- Facing in: 140 rays meet nothing, all in the court (z < 10), along the court slab's two edges. Unchanged main has these too at the two stations where its eye is not inside rock (31 at runs 10–11). The court is the front unit's; not touched here.
- 141 more rays first meet rock lower than 0.4 m under the floor (the trench beside the slab).
- Wall-foot count reproduces: main 14, route alone 31.
- Unchanged main: at 15 of 24 middle stations the eye is behind the cliff's skin (8,197 of 16,128 rays).

**Staging in code.** `src/world/camp/ground.ts` (+ test): a sand surface (6,686 triangles) and 11 half-buried rocks in the camp's own baked material, added in `loader.ts` for the camp only; switch `CAMP_GROUND_APRON`. No cliff point, collider, fog, light or camera changed. Typecheck exit 0; camp tests 20 of 20; build `dda9ecde2f2a`; dist-check exit 0.

**Running.** The same rays on route + ground. No picture yet: none made.

**Worse, plainly.** Nothing measured on the new build yet.
