# Key room look, round 21, final (03:17 MT, Dec 6)

**Branches (pushed, ls-remote equal)**
- Baseline: `agent/keyroom-look` code `8a8b75cd62b307a0da5f62acf77792a8be7728b3`; `agent/keyroom-integ-r21` = `fd455a75dd852c4fbf672a28aac89ef8d637a163` (main `7d39eb28`)
- Trial, separate: `agent/keyroom-jamb-trial-r21` = `61f15ec387e64fc5a2a2f8482488bf16dffd659e`; `agent/keyroom-integ-r21-jamb` = `3d2a114a9d571bcf732e236c88f1fb11fded1805`
- Proofs: `agent/keyroom-look-proofs-r21` = `9d1a33ea4178c7c052841bb27db481dd15508a96`

**Trial**: material only. The far doorway's reveals and head take the room's wall stone, darker toward the carved face; far wall torch share 0.3 there (named approximation).

**Same walk, both builds, 2720x1530, wall torches and carried torch** (32 stills, 16 unmarked trios with S07): shut, mid-open, open, leaving, at the door, through, return 1.8 m and 0.67 m before the doorway. Unsatisfactory views: baseline leaving, at the door, return.

**MEASURED, baseline to trial (share of frame differing, L there)**
- Shut 0.13 %; mid-open, open, through 0.00 %
- Leaving 5.67 %, L 85.3 to 33.9; at the door 9.49 %, 85.3 to 30.2
- Return 1.8 m: 4.10 %, 70.9 to 40.2; 0.67 m: 16.28 %, 84.1 to 38.6; carried torch 94.4 to 76.4

**Gates (`npm test` by itself each time)**
- Baseline `fd455a75`: typecheck 0, build 0, 608 of 608.
- Trial `3d2a114a`: typecheck 0, clean build 0, dist-check 0; film 32,483 triangles / 35 draws, clearance -0.073 m. `npm test` 607 of 608, twice: `tools/still-fresh.test.mjs` FAILS (1, then 35 pixels of `gallery.look`, fresh against reused engine); alone it passes. Cause UNKNOWN. Do not merge the trial before that is settled.

**Not reached**: that cause; baseline clean build, dist-check; in-doorway return pair; geometry trial; main's later `0cc54135`.
