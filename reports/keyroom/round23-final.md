# Key room look, round 23, final

06:30 Mountain Time, December 6 2026.

**Outcome**: the treatment fails by eye; the original stands; one gate fails on the new main.

- **Compared**: main against the last jamb, one walk tick for tick, same eye, shutter, carried torch; leaving twice, returning to the far doorway at z -73.0, -72.0, -71.1. Frames 1360x765; full size 2 of 2.
- **By ray**: main: no far wall, the model's frame 0.07 m deep. Mine: `keyroom_far_wall_gallery_face`, sides 0.17 m deep, L 43.2 and 52.8 at -72.0; S07's stone 39 to 50. Seen through the escape unit's dust sheet.
- **Treatment** (aged edge, `look.ts` only, kept): band 66.6 and 58.4 down to 50.9 and 51.0, control unchanged. By eye: dark smudges, a clean straight edge.
- **Fault, not altered**: my torch lights pass the far wall, bleaching the escape unit's posts: 85.4, main 59.8.
- **Trap** ticks 15693, 15973, 16153, 16308 in every walk.
- **Main moved** to `de24d5d3`: returns walked again, under 0.12 % of pixels differ (one central patch); again to `a4468e49`, not merged.

**Branches**, on `de24d5d3`: original `agent/keyroom-integ-r23b-jamb` `afb738d52d8b2960f658b396d3aa0b3b4cac4e72`; treatment `agent/keyroom-integ-r23b-jamb2` `aa0ce3699c5ec57bb7423fb8931d029eecef97df`. Looks `agent/keyroom-look-proofs-r23` `2609381d671b8bb3b07773b7deeca9546ff1febd`.

**Gates**, both: typecheck, clean build, dist-check 0. `npm test` alone: treatment 0, 98 files, 648 tests; **original exit 1 twice**, 647 of 648: `tools/still-fresh.test.mjs` timed out at 300 s; alone it passes in 241.4 s. Cause UNKNOWN.

**Not reached**: triangle and draw counts (no mesh added, STATED); doorway-camera still; main at full size; the original on `de24d5d3` walked.
