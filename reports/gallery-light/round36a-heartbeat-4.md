Round 36A heartbeat 4 (01:33 Boise), in work. Rows stay stand-in.

Art trial for the collapse: branch agent/gallery-collapse-air-trial-r36a, head bada1599, four commits on shared main 357dbee8. New `src/world/gallery/collapseAir.ts` and its test, 10 lines in `index.ts`; nothing else.

STATED
- What it is: soft sand sprites below the escape's own five gallery openings (positions read from the escape's table), a low billow where each stream lands, a burst where each falling piece reaches the floor and a thin trail above it. One material, six draws.
- It adds no light and emits nothing. Each sprite takes its colour from the point and spot lights already in the scene. Lit-fire count untouched. Zero when the escape is not shown.

MEASURED
- Fixed S12 film 1360: art 0748b10b against main 604a597e: 274,646 px differ, largest step 23, L* 23.2 against 23.4. S12 holds no lit fire, so the air there is almost unseen.
- Walker 720 (outside the gallery): art equals main, d13f5daf.
- Walker 177 on the third version 28507d5a: 18ad366a in two fresh pages; 167,092 px differ from main, 60,440 by 8 or more, all in the far middle of the hall.
- That third version darkened S12 (75a9844f, mean 50.5 to 46.8): unlit air drew as dark smoke. Kept; corrected in bada1599.

UNKNOWN
- Walker and moving samples and controls on bada1599: rendering now.

Originals: agent/gallery-light-proofs-r36a 36bdb10c; sandbox out/work/r36/.
Camera da291807.
No paid call. No blocked-turn notice. Nothing published.
