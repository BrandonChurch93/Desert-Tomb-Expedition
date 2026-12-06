# Gallery exit: fill the threshold gap

Source: `agent/gallery-r45b-sill` at `4a662be0f95b8796dcf41291a4de0c26c800067e`. Matched untouched pictures: `a9463c9e9171c87e993936650b70fbf5398459ee:proofs/r45b-sill/`. This is a local repair, not acceptance of the gallery.

Restore only `public/assets/gallery/architecture/end_wall.glb`, `public/assets/gallery/architecture/maps/end_wall_albedo.png` and `public/assets/gallery/architecture/maps/end_wall_orm.png` from the source commit. Run `node tools/gallery-architecture-inventory.mjs --write`, then repeat without `--write` and run the gallery output manifest tests. Do not copy the candidate manifest. Regeneration keeps the previously installed beams, surfaces and every placement transform.

The original 14 oriented triangles are identical in position, normal, UV0 and UV1 after the change. Six new triangles form the sill, with local bounds x ±1.10, y −0.045 to 0 and z −0.498 to −0.002 m. Its upper face is at the floor level and has a 2 mm setback at each end. The identical 55,470 changed texels in each 1024 × 768 map lie within x 404–618, y 506–763 (inclusive); the metalness channel is zero there. Placed gallery architecture goes from 86,972 to 86,978 triangles; this is not a whole-world count.

At the same close camera 22,894 pixels differ by 8 or more in at least one channel (maximum 159). The bright slit is replaced by a warm stone threshold, not by a black metal patch. The rest of the gallery still needs its separate floor and lighting work.
