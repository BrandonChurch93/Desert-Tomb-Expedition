# Key room look, round 22, checkpoint 3 (04:14 MT, Dec 6)

Your 03:55 answer saved. Keys (MEASURED): LOOK `fc67a056…3c65`, S07 `4e7c0154…afcb`, attached copies equal `config/showcase.json`; guide equals `kit/04-LOOK.md`. Disk 394 MB free.

**Gallery patch, its own branch**: `agent/keyroom-gallery-mirror-order-r22` = `4ee1d73de1dac7eefb499e90c53c773b89c97317`, from `fd455a75`; two files: `src/world/gallery/lighting.ts` (one loop's order) and a narrow test `mirrorOrder.test.ts`. The pictures are taken by each king's lasting id, in the quiet machine's own order (MEASURED from the page: seven kings in work, eight far-bay kings, bay 1's king; all sixteen entered before the page says ready). No wait, no added picture, no light changed. Doorway trial untouched; nothing combined.

**MEASURED, one engine each, 128x72 `gallery.look`**
- before: quiet `6fca6cff`; king7 held back 122 pixels off; king2 held back 53.
- sorted by name instead (uncommitted try): all three equal each other but differ from the quiet frame; rejected.
- patched: king7 held back `6fca6cff`; king2 held back `6fca6cff`; each also equal on a second still and after the clay, camp and king5 views.
- patched, nothing held back: `e8c65b6b`, one pixel (x 91 y 21, `arch_pillar`, 10.75 m), steady through all five stills, pictures in the right order.

So a **second, smaller state remains**: the same single pixel that failed the unpatched baseline in suite run 1. Lights equal in order; object numbers differ between engines. Cause UNKNOWN.

**Running**: patched build inside the whole suite.

**Not reached**: second state; wall read on against off; return trip.
