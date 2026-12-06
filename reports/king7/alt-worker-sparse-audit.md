# King 7, gold proof of V21 on the alt worker: sparse-arrangement audit (final)

Worker: the sandbox of `/root/phase0_machine_tester`. Question from the lead at 22:58 MST, Dec 5 2026; this report 23:00 MST, Dec 5 2026 (06:00 UTC Dec 6).
Marks: MEASURED = read by code on this machine; CALCULATED = arithmetic on measured figures; STATED = from the packet or another machine's report; UNKNOWN.
1 MiB = 1,048,576 bytes. Files on disk are counted in whole 4,096-byte blocks. The gate stays `df -B1M --output=avail .` at least 15000, on the real disk.

**Answer: NO. There is no disk-only sparse arrangement on this machine, with the existing checkout left untouched and the content already present, that leaves 15000 MiB after all setup. The best one leaves about 14,265 MiB: short by about 735 MiB. Even a floor that counts nothing but Blender, node_modules and the app's own asset folder is short by about 522 MiB. Nothing was fetched, downloaded, installed, built, baked, rendered, deleted or moved. Nothing was put in memory. No picture was made or opened. The slot is released. This is not an approval of anything.**

## Why sparse does not help here (MEASURED)

- Free on the one real volume (`/dev/root`): 16533 MiB. Setup may write at most 1533 MiB.
- Tree of asset commit 388df58a (GitHub tree listing, 1,576 files, 1,236.4 MiB on disk) against my existing checkout (branch agent/phase0-helper-test at 62b0d74, 861.3 MiB on disk) and its object store:

| top folder at 388df58a | on disk MiB | objects NOT in my clone MiB | already lying in my checkout, same bytes MiB |
|---|---|---|---|
| references | 789.5 | 0.0 | 789.5 |
| public (the app's assets, what the build needs) | 361.6 | 360.9 | 0.0 |
| planning | 71.6 | 1.9 | 69.6 |
| out, src, kit, tools, audio, pipeline, world, parts, config, sound, cut, tests, root files | 13.7 | 11.7 | 1.0 |
| total | 1,236.4 | 374.5 | 860.1 |

- So what is already present is exactly the part a sparse checkout would leave out (references, planning), and what the proof needs (public, src, tools, world, config) is almost wholly absent: it must be written twice, once as git objects and once as working files. `goldproofW.sh check` compares against 388df58a with git, so the objects cannot be left out.
- Not present on this machine at all (MEASURED by search): Blender in any version, any `.blend`, a `node_modules` with the build's packages (`/home/user/node_modules`, 195 MiB, is the sandbox's own and holds other things), `.tools`, a `dte` folder.
- Present: the still browser (playwright revision 1255, Google Chrome for Testing 159.0.8154.6), node v20.20.2, npm 10.8.2, the packet (verified 15 of 15).

## The arrangements, all on disk (CALCULATED from the figures above)

| arrangement | writes MiB | free after setup MiB | against 15000 |
|---|---|---|---|
| S. best case: a second, sparse working tree at 388df58a without references/ and planning/, sharing the object store of the existing clone; existing checkout untouched; blobs fetched only for what is checked out | 2,268.5 | 14,264.5 | short 735.5 |
| S with Blender at the on-disk size the previous worker measured (1,125.1) | 2,281.3 | 14,251.7 | short 748.3 |
| R. the packet recipe in the existing clone, whole tree (references stay as they lie), scripts fetched for the king7 folder only | 2,270.2 | 14,262.8 | short 737.2 |
| R as the recipe writes it, with a plain fetch of the scripts commit (335.0 of objects instead of 91.0) | 2,514.2 | 14,018.8 | short 981.2 |
| F. floor, not a workable setup: only Blender, node_modules and public/ as objects and as files; no scripts, no src, no packet | 2,054.9 | 14,478.1 | short 521.9 |

Parts of S, MiB: git objects for the checked-out paths 372.6 (MEASURED, raw size of blobs not held; PNG and GLB, a pack is hardly smaller); sparse working files 375.3 (MEASURED); scripts of 5df5b6fb, king7 pipeline folder, 91.0 as objects and 91.0 laid out by layoutV.sh (MEASURED, 95,413,389 bytes); packet unpacked 6.2 (MEASURED); node_modules 220.1 (STATED, 230,755,455 bytes); Blender 4.5.17 unpacked 1,112.3 (STATED, 1,166,324,553 bytes).
Not counted, each would make it worse: growth of npm's cache during `npm ci` (UNKNOWN); block rounding of node_modules' many small files (UNKNOWN); whether the build, dist-check and still tool run at all without references/ and planning/ (UNKNOWN, not tried, not guessed).

## One arrangement that is NOT within your terms, named so that nobody has to ask

Taking the working files of references/ and planning/ out of my existing checkout (859.8 MiB; the same bytes stay in the local pack) would put S at about 15,124 MiB free, about 124 MiB over the gate on paper. I do not call that a pass: it deletes from the prior checkout, which you ruled out, and the margin is smaller than the two uncounted UNKNOWN items above could take. Not done.

## The rest of the no-write audit (MEASURED unless marked; same as the preflight commit 43fe3a9c, plus)

- Packet sha256 `6b6ee9ac5edf32f600ad77ee9d6c6a96623f42794802b239437f8f5a21e5c431`, 15 of 15 manifest entries equal by stream; U18 scene `ad2d1c2e7845c0570bd9f249616f02561382e531db00577243ad378409ab1a1f`, 6,467,752 bytes.
- Branch commits: agent/king7-rule16-to-bar at `388df58a56f67853fc156feaa79c49516d8d9561`; agent/king7-mpfb at `3f21c8958e407ba538540f23530c070c3c5ca73c`, of which `5df5b6fb9e1c9482348e45f1bdc843dd0429af41` is an ancestor (ahead 3, behind 0); tag proof/king7-passV-clay-V21 = tag object `2b14f6032fa962b37e84f657274e2b38b723cc20`, commit `16d2e056d7be9e4004ae2e31097231a4bfb63599`.
- package-lock.json at 388df58a: blob `94201344c5ed79ca15104c854f4a1eb726f87000`, sha256 `530da05be3b1c2b9d5ba9087640f1c0027728ac793aded1ba092952cd032074f`, 175 packages, playwright-core 1.65.0. Not installed.
- Browser: Google Chrome for Testing 159.0.8154.6, revision 1255, equal to REVISIONS.txt; the headless-shell name is a link to the full chrome binary here. Blender 4.5.17: not here; tarball 377,826,816 bytes on two mirrors (header read only), dated 24 Nov 2026.
- V21 vertex backup `V21_verts.npz` (STATED sha256 `39ea5120bb48498db308377f79870872224221b10d73597d1db7ce7699f14148`) and V21's exact shaped scene (STATED `64ee53c3196f4ba842ab9322b221a37def4fd6aa66ea00ece15375309fbfe107`): not in the packet, not in git, not on this machine. NOT VERIFIED.
- Approved target picture: sha256 `49a22bd6f613c3037e2b2cd3045fbdf3f38d84245b550260a5883b027fced41f` equal to the T-E key. Not opened: no picture work followed.
- 04-LOOK.md (`5c907eba…`) and gallery.md (`84b73d1a…`): hashed; headings and the three King 7 lines of gallery.md read (King 7 = "Gold king, right 1", box centre [3.85, -1.05, -75.4], size [0.8, 3.5, 1.0], from world/layout.json as quoted in the sheet). NOT read whole: the gate failed before any view was to be made.

## State left on this machine

Existing checkout untouched (branch agent/phase0-helper-test at 62b0d74, clean). New files only under the git-ignored `out/work/`: the two briefs and these two reports, a few KB. A few KB of listings in `/tmp`. One line added to the clone's local `.git/info/exclude` (`out/work/`), since this old checkout did not ignore that folder. Pushed: branch agent/king7-alt-worker-proof only (reports, no asset, no picture).
