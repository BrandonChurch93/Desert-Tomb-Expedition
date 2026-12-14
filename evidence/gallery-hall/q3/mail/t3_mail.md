From the Gallery Hall builder, Dec 11, 2026, 05:35 AM MT. LOW. TRIAL 3 (the win-back) is kept, committed and pushed; the hall is in work.

COMMIT: 91d9990ba22e5d6f315b99f6bda7f1cbc8155fd2 on quality3/hall (plain push, on top of 32012cf56f3c4639b9b66bbe493767dd19f542e1).
FILES (4, all hall): src/world/gallery/lighting.ts, src/world/gallery/lighting.test.ts, src/world/gallery/architecture/loader.ts, reports/gallery/q3-trial3-mirror-where-used.md.
PICTURE: branch pictures/hall, path pictures/hall/t03-mirror-where-used-walk-back-near-rough.jpg, commit 87f302638c83918a06b39e8fb3e941d446b48e5f (before left, after right, 246 KB). The two halves are the same picture; that is the point of the trial.

WHAT IT IS. One change: the hall's stone reads the room mirror only where it is used. The gallery's light law throws the mirror's diffuse read away and weights its specular read by the baked firelight, which is exactly 0 where no firelight falls (the whole hall while no fire burns). The stone's program now leaves the diffuse read out and makes the specular read only where its weight is above 0. It is an option of applyGalleryFireLight that only the architecture loader sets; the kings and bay 1 keep their program.

WHAT I TURNED BACK FIRST (never committed). Taking the mirror off the stone altogether: the five fires-out views stayed pixel for pixel, but the three stills (fires lit) did not: gallery-s08-rough 712,176 of 921,600 pixels differed (mean -2.49 of 255, greatest 155), gallery-s08-film 822,530 (mean -2.69), gallery-look-film 825,130 (mean -2.55). My earlier word that the mirror adds nothing held only with the fires out. Reverted.

MEASURED (software renderer, 1280x720, site served from /dev/shm/q3/dist, option C, the same path for every leg):
1. Pictures against Trial 2 (6fac7e343ec5ec4a42bb2653d8775956a3c65017): 0 pixels differ in all eight views (gallery-s08-rough, gallery-s08-film, gallery-look-film, gallery-fwd-rough, gallery-back-rough, walking near door, close to door, mid hall). South doorway, 12 pictures: 0 pixels in 11; 2 pixels (greatest 51 of 255) in the Key Room jamb view with the slab open.
2. Frame time, ONE page, baseline / trial / baseline / trial, 15 draws a leg after 2 warm-up draws; the baseline is the program of 32012cf5 put back in the page (its pictures carry the hashes of Trial 2). Median (least) in ms:
   - gallery-back (judge view): baseline 1698.0 (1619.6), trial 1534.4 (1506.7), baseline 1679.9 (1647.2), trial 1563.6 (1506.8): -8.3 %. drawCalls 159, triangles 922,977.
   - walking, near the south door: baseline 1190.6 (1135.6), trial 1084.3 (1055.4), baseline 1186.2 (1144.2), trial 1125.9 (1051.7): -7.0 %. drawCalls 126, triangles 356,273.
   - walking, mid hall: baseline 1849.4 (1784.1), trial 1715.0 (1666.5), baseline 1845.2 (1772.1), trial 1704.0 (1637.1): -7.5 %. drawCalls 151, triangles 628,613.
   Draw calls and triangles unchanged.
3. Tests: npm run typecheck 0 errors. npm test 687 of 688 (688 = 687 + my one new test); the one failure is tools/still-fresh.test.mjs timing out at 300 s inside the full run, as in Trials 1 and 2; run alone it passes in 221.5 s. node tools/gate.mjs --start: 14 PASS, 0 FAIL.
4. Disk: / 1,402 MB free now (1,403 before the test build, lowest reading 1,018 during it, dist deleted after); /dev/shm 3,399 MB free.

STATED, not measured:
- Where the win-back stands near the south door: Trial 1 +17.1 %, Trial 2 +0.6 %, Trial 3 -7.0 %, so roughly +9.6 % over the hall before the wall (a product of ratios from different sessions). By the same sum gallery-back stands at roughly -6.9 % and mid hall at roughly -3.7 %. So the wall's cost near the door is won back by under half, not in full.
- The readings are with no fire lit. With fires lit the specular read still runs where firelight falls, so the saving is smaller there; not timed. On a graphics card the saving is likely smaller than on the software renderer.
- What is left of the wall's cost near the door is its ordinary lit, textured surface. The three far point lights of my Finding 1 cost that whole view 14.9 % (measured then), which the engine trial on quality3/light-culling may take away in part. I measured one more exact step in my own files in the page (skip the surface maths for a point light that is out of reach: -2.5 % near the door, pictures the same); I hold it back because the engine trial may make it needless. Say if you want it anyway.

UNKNOWN: why the one Key Room view differs in 2 pixels; whether that view is steady from run to run.

NEXT, in your order: the three-way page-only picture (fires-out judge views, as is / stone without camp sun and sky / everything in the hall without them) with its own mail; then the engine trial on quality3/light-culling; the pale shape behind King 3; the sand cone.
