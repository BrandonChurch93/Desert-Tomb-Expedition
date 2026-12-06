final

(This report's whole text is `reports/king7/passU-final.md`, and the details file is `reports/king7/passU-details.md`, both in commit `f6550eb2` on `agent/king7-mpfb`, pushed 21:08 MST before this mail. Sent 21:10 MST, 31 minutes before the limit. All attachments are copies from the git-ignored folder `out/work/king7_U/attach/final/`.)

KING 7, PASS U: in work; rows stay `stand-in`. It is still a stand-in. The face's light is back to pass S's range, not to T-E's; the head is still not T-E's. All tables and the full not-reached list are in the attached details file.

Stills, unmarked, 2720x1530; sha256 taken in place (the attached copies are equal):
- front film `93849b6fd3a22668622285aa92aaac7b1496b267ada417a2aaaabf224c14ebbb`
- close film `d7332dd7eea6264dc9656038cdc5207bb0a9d195558bc9e9b537f265fdd7d82a`
- look film `3a6a134a6b746cb3e6d7de9d0ef8c0e76f787a41d15bf6631da2d373c9e80c2c`
- clay head as in the films (take U16), T-E | front | three-quarter | profile `b89803d92ccbc5b0dc08eaff77ecc9406d372dae4a4aca336a24f6ebd0284eef`
- pair T-E | front film `7b920572ddc5f5fd47ea5461a08548b1096580ba3590e1920b27095991e524d5`
- clay U18 (clay only, not in the films) `f1f925616973f53859273bac2f5e592fffa23014462dd7e11eee7721e9b0c84b`

1. The face's light (MEASURED). Cause of pass T's dark face, by code (`facedark.py`, pass S | pass T): the turn of the face first, the depth second, the albedo not at all. Albedo's median L* 64.6 | 63.7. Normals turned less than half toward the front: face 46.0 % | 58.7 %, cheeks 36.4 % | 61.4 %, orbits 26.3 % | 62.9 %. Baked occlusion (255 = open): face 135 | 118, orbits 172 | 152, forehead 167 | 140. Pass U takes the rounding, the orbits and the cheek's fold back and stands the face upright: cheeks 44.8 %, orbits 40.2 %, occlusion 135 / 170 / 165.
Front film, T-E | pass S | pass T | pass U:
- Face L* 10/50/90: 30.5/53.3/85.0 | 19.5/47.1/78.7 | 9.1/35.6/71.3 | 17.8/44.7/76.8; chroma 35.2 | 44.9 | 41.6 | 44.5; dark share 25.4 % | 28.6 % | 30.1 % | 28.7 %.
- Band over face (mean L*): 0.73 | 1.04 | 1.51 | 1.06. Means face 60.8/35.5/69.1 | 52.7/46.9/61.5 | 33.1/38.5/53.1 | 44.5/44.8/57.6; band 44.4/31.8/71.6 | 54.9/52.4/64.1 | 50.0/52.5/61.5 | 47.0/52.0/59.7.
- Arms L*: 53.6/72.6/94.5 | 23.5/56.0/84.0 | 20.7/51.9/83.3 | 24.3/54.0/83.9; chroma 33.5 | 40.7 | 26.9 | 29.8. Chest L*: 54.7/71.9/85.8 | 23.2/50.3/70.1 | 24.5/48.9/67.7 | 22.4/49.1/66.4.
- Eyes, darkest row minus cheek, left; right: -15.2; -33.2 | -29.2; -31.3 | -42.9; -21.2 | -28.0; -16.8.
- Robe: chroma over 30: 6.8 % | 18.1 % | 19.4 % | 19.5 %; field median L* 6.5 | 6.0 | 6.0 | 6.0; red 7.76 % | 4.44 % | 4.33 % | 4.50 %.
- Look film against QB0 outside his box: 1.33 % | 1.51 % | 1.54 % changed, largest 54 | 58 | 58. Triangles 210,264, glb = manifest.

2. Head in clay (MEASURED by code, pass T | pass U): jaw's lower edge at 0.000 / 0.024 / 0.036 / 0.042 H beside the mid line 0.794 / 0.800 / 0.842 / 0.850 (level, then a jump) | 0.802 / 0.808 / 0.820 / 0.824 (rises 0.022 H); orbits turned less than half to the front 80.0 % | 39.4 %; head's depth front to back at 0.868 H 117.2 | 127.0 of 1000 H (fuller skull). Lower face at 0.830 H: T-E 0.088 across, ours 0.080: now too narrow by 0.008.
3. Cap: band 0.912 to 0.934 H at the front (0.022 H high), 0.008 lower at the sides, 0.016 at the back. Dome's top edge at 0.050 H beside the mid line: T-E 0.9306, pass T 0.9379, pass U 0.9375: not lowered.
4. Arms: figure across at 0.72 H: T-E 0.267 | pass S 0.260 | pass T 0.240 | pass U 0.268 (`across.py`). The corner at the collar stays.
5. Collar: only the plate's lift was changed. T-E's rim and rows are not built.
6. Gold (median L* / chroma / hue), pass S | pass T | pass U | S09's king:
- look, upper arm: 32.2/40.6/50.4 | 30.6/33.0/50.3 | 31.5/34.5/50.4 | 28.6/26.0/49.8
- look, block: 30.5/38.2/52.1 | 27.1/29.3/52.1 | 26.7/29.7/52.1 | 23.5/22.2/48.9
- close, upper arm: 34.9/43.7/51.5 | 31.4/31.1/51.1 | 32.0/32.7/51.8 | 28.6/26.0/49.8
- close, block: 36.2/42.4/53.8 | 33.1/31.6/53.0 | 31.6/31.3/52.6 | 23.5/22.2/48.9
- look, face: 38.4/45.8/52.1 | 31.6/42.4/50.3 | 33.3/44.0/50.4 | 48.8/40.7/57.2
- close, face: 46.8/44.4/56.0 | 38.4/41.5/52.5 | 40.3/41.9/52.9 | 48.8/40.7/57.2
Front film against T-E (mean chroma): arms 30.7 against 31.5 (pass T 27.4); block 33.8 against 32.5. The two views pull opposite ways on one albedo: the hall's chroma stays 7 to 9 over S09's (upper arm 1.5 worse than pass T), the front film is within 1.3 of T-E. Upper arms' desaturation 0.50 to 0.40; `surface.ts` not touched.

Where my reading differs from your words (mine hold, as you said): the cause is the face's turn and depth, not the albedo; T-E's dome is narrower as well as lower at the sides; point 6's two targets pull against each other. On your note of 20:21 I read the same as you in the lit film; lids and mouth were worked on after it (chains U21, U22), the ears were not.

Gates (each alone, no render running), on the tree of `388df58a`: typecheck exit 0. `npm test` exit 1: 550 of 551; RED `tools/still-fresh.test.mjs`, pushed as it is, nothing mended. Proof of the tune exit 0: 16 slots equal, 0 differ. Fresh build and dist check before every still.

Commits: asset branch `712a285b` (merge of main `f0fcff70`), `388df58a` (nine asset files); scripts and reports on `agent/king7-mpfb`: this report is `reports/king7/passU-final.md` (its commit is named in the mail: `f6550eb2`); the clay mail's text is `reports/king7/passU-clay1.md` in `eb85f56b`. Nothing on `main`. Sheets 0, takes 0, paid calls 0.

One clay take after the films (U18; clay only, NOT in the films or the nine files; attached): dome's foot 0.88 to 0.78 with exponent 0.75, jaw and chin less narrow. MEASURED, T-E | films' head | U18: cap across at 0.950 H 0.061 | 0.080 | 0.066, at 0.940 0.088 | 0.097 | 0.085; dome's edge at 0.040 / 0.050 H beside the mid line 0.9438 / 0.9306 | 0.9500 / 0.9375 | 0.9430 / 0.9349; lower face at 0.830 H 0.088 | 0.080 | 0.086. No chain or film of it fitted before the limit; the values lie ready on the scripts branch (`xb_U18.txt`, `xs_U18.txt`).

Disclosed: at 20:22:39 to 20:22:47 three render processes ran for about 8 seconds (rule: two); one was killed at once. At about 20:51 the disk ran full; clay take U17 was lost and is not used; I freed space by deleting my own old git-ignored work files (old blends, stills never sent). The look film was taken while the disk was full; it reads whole and equals the still in place. The disk still has under 0.6 GB free.

Not reached, plainly:
- Face's light: median 44.7 against T-E's 53.3; the band still stands above the face (1.06 against 0.73).
- Eyes: in the lit film the lids still read as stacked bands, not one clear almond with an eye plane.
- Mouth: still a bar with a heavy lower lip; T-E's sculpted corners are not there.
- Ears: still thick wedges; not worked on after your note.
- Lower face: 0.007 to 0.008 H narrower than T-E's now; a hard dark line stays under the jaw; the head reads as a smooth mask without T-E's folds.
- Profile: fuller skull, but the nose is still large and stepped.
- Cap: the dome is not lower at the sides (0.007 H over T-E's at 0.050 H beside the mid line) and 0.009 to 0.019 H wider at 0.940 to 0.950 H.
- Arms: the level shoulders and the corner at the collar stay.
- Collar: a dark square plate with a thick ring; T-E's bright crescent with thin rim lines is not built.
- Gold: the hall's chroma is not nearer S09's than in pass T; arms and block are far darker than T-E's in the front film (arms' median L* 54.0 against 72.6).
- UNKNOWN: how the head reads at the hall's other views.

(Note added after sending: the text above is the mail as sent at 21:10 MST. Commit `f6550eb2` holds the report as written before the mail; the mail added the first bracketed paragraph, the commit's name in the line on commits, and the last sentence on the disk. Nothing else differs.)
