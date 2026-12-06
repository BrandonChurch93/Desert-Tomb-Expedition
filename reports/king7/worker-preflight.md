# King 7, gold proof of V21 on a worker: space and browser preflight

Worker: the sandbox of `/root/bake_timer`. START from the lead at 10:47 PM MT, Dec 5 2026; this report Sat Dec  5 22:51:47 MST 2026.
Marks: MEASURED = read by code here; CALCULATED = arithmetic on measured figures; STATED = from the packet; UNKNOWN.
1 MiB = 1,048,576 bytes; the gate of goldproofW.sh reads df -B1M --output=avail and asks 15000.

**Result: the gate cannot pass on this machine. Stopped before any setup. Nothing was fetched, installed, built, baked, rendered or removed. No film exists.**

## Disk (MEASURED)

- Free for the gate: 15,566,028,800 bytes = 14844.9 MiB. The gate asks 15000 MiB. Short before any setup: 155.1 MiB.
- `/tmp` is on the same disk. `/dev/shm` is memory (the handoff rules it out); not used.

## What rule 10 of addendum 004 lets go without asking (MEASURED, nothing released)

| what | bytes |
|---|---|
| ~/.npm (package cache) | 82,722,816 |
| ~/.cache/ms-playwright/ffmpeg-1013 (download, not used by a still) | 5,300,224 |
| ~/.cache/google-chrome-for-testing-headless (browser profile scratch of my Dec 2 check) | 25,416,192 |
| total | 113,439,232 = 108.2 MiB |

With all of it gone and no setup at all: 14953.1 MiB, still under 15000.

Kept, not eligible (bytes on disk):

- out/work/bake (my finished bake test, previous work): 556,651,520
- .tools/blender-4.5.17-linux-x64 (needed): 1,179,791,872
- ~/.cache/ms-playwright/chromium-1255 (the still browser, needed): 433,069,568
- .git of the prior checkout (objects shared, needed): 721,548,800

## What the setup would write (CALCULATED)

Trees of 388df58a and 5df5b6fb read from the GitHub API with each blob size; each blob sha checked against the object store of the prior checkout (git cat-file --batch-check). Fetch figures are the raw sizes of the blobs not held; they are mostly PNG and GLB, so a pack is hardly smaller. Growth of the npm cache during npm ci is not counted (UNKNOWN), which would make every figure worse.

| route | writes MiB | free after setup MiB | short of 15000 MiB | short after every eligible release MiB |
|---|---|---|---|---|
| A. the packet recipe with a shared-object worktree, whole tree | 2253.2 | 12591.7 | 2408.3 | 2300.1 |
| B. rule 10 worktree without references/ and planning/ | 1393.7 | 13451.2 | 1548.8 | 1440.6 |
| C. as B, the king7 script files had without fetching the scripts tree (lowest count I can make) | 1058.8 | 13786.1 | 1213.9 | 1105.7 |

Parts, bytes:

- A. the packet recipe with a shared-object worktree, whole tree: fetch asset commit 388df58a (blobs not in my object store) 392,328,841; fetch scripts commit 5df5b6fb (further blobs) 351,213,879; working tree, whole 1,292,985,064; node_modules by npm ci (STATED in passW-handoff.md) 230,755,455; scripts laid out by layoutV.sh 95,413,389
- B. rule 10 worktree without references/ and planning/: fetch asset commit 392,328,841; fetch scripts commit 351,213,879; working tree without references/ and planning/ 391,710,929; node_modules (STATED) 230,755,455; scripts laid out 95,413,389
- C. as B, the king7 script files had without fetching the scripts tree (lowest count I can make): fetch asset commit 392,328,841; working tree without references/ and planning/ 391,710,929; node_modules (STATED) 230,755,455; scripts laid out 95,413,389

After the gate the run itself would write (STATED, passW-handoff.md part 3): dist of one build 397,810,862 bytes; the proof's own new bytes, worst case, about 680,000,000.

## The packet (MEASURED)

- tar_bytes: 1512196
- tar_sha256: 6b6ee9ac5edf32f600ad77ee9d6c6a96623f42794802b239437f8f5a21e5c431
- inside_manifest: 15 of 15 files equal in sha256 and bytes; MANIFEST.txt inside equals the mailed one
- scene: scene/king7_U18.blend 6467752 bytes ad2d1c2e7845c0570bd9f249616f02561382e531db00577243ad378409ab1a1f
- unpacked_to: out/work/king7/packet/ (git-ignored), bytes on disk 6542336
- scripts_read: goldproofW.sh, rgateW.sh, layoutV.sh read whole, none run

## Tools on this machine (MEASURED)

- blender: 4.5.17 LTS, hash 2f5ec98689b8, at .tools/blender-4.5.17-linux-x64/blender
- node: v20.20.2
- npm: 10.8.2
- still_browser: playwright revision 1255 present in ~/.cache/ms-playwright; Google Chrome for Testing 159.0.8154.6 (its --version line). chromium_headless_shell-1255/chrome-headless-shell is a link to the full chromium-1255 chrome binary, not a separate headless shell. Whether that draws the same bytes as the former machine: UNKNOWN
- memory: 7957 MB, no swap, 4 processors, no graphics card
- node_modules: none in the checkout; /home/user/node_modules holds none of the build dependencies (vite, vitest, typescript, pngjs, iwer, three, @iwsdk/core absent; playwright-core 1.65.1 against 1.65.0 asked)
- fixed_path: the scripts cd to /home/user/workspace/dte, which is my prior checkout (agent/bake-test, clean, pushed). A private mount namespace is available (unshare -Urm true: ok), so a worktree could stand at that path without touching the prior checkout; not done

## Not done

- No fetch, no worktree, no npm ci, no layout of scripts, no check, no U22 films, no bake, no V21 films, no restore.
- No vertex comparison against V21_verts.npz: there is no shaped scene here to compare.
- No cache was released: it could not make the gate pass.
