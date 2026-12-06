# King 7, gold proof of V21 on the alt worker: preflight

Worker: the sandbox of `/root/phase0_machine_tester`. Assignment from the lead at 22:53 MST, Dec 5 2026 (05:53 UTC Dec 6); this report 23:01 MST.
Marks: MEASURED = read by code on this machine in this pass; STATED = from the packet or a report of another machine; UNKNOWN.
1 MiB = 1,048,576 bytes. The gate of `goldproofW.sh check` reads `df -B1M --output=avail .` and asks 15000. It was not changed.

**Result: the original gate cannot pass on this machine after setup. Stopped before any setup. Nothing was fetched, installed, built, baked, rendered, deleted or moved. No film exists. This is not an approval of anything.**

## Disk (MEASURED 05:56 UTC)

- One volume, `/dev/root`, 25,189 MiB; `/tmp` is the same volume. Free: 16,534 MiB. Setup may therefore write at most 1,534 MiB.
- `/dev/shm` is memory (tmpfs, 3,979 MiB, empty); the handoff rules it out; not used.
- Memory 7,957 MB, no swap, 4 processors, no graphics card.

## What setup would write (MiB)

| what | MiB | mark |
|---|---|---|
| Blender 4.5.17 unpacked (1,166,324,553 bytes) | 1,112 | STATED (passW-handoff); tarball 377,826,816 bytes MEASURED by header read, can be streamed and never lie on disk |
| node_modules by `npm ci` (230,755,455 bytes) | 220 | STATED (passW-handoff) |
| git objects of asset commit 388df58a not in my one clone (867 blobs, 392,668,803 bytes) | up to 374 | MEASURED: GitHub tree listing against my object store; mostly PNG and GLB |
| working tree growing from my checkout (901,549,583 bytes) to 388df58a (1,292,985,064 bytes) | 373 | MEASURED |
| scripts of 5df5b6fb, the king7 pipeline folder only (95,413,389 bytes), once as objects, once laid out by layoutV.sh | 182 | MEASURED; a plain fetch of the commit brings 335 of objects instead of 91, so 426 |
| packet unpacked | 6 | MEASURED |
| still browser | 0 | MEASURED: playwright revision 1255 already present |
| npm download cache | UNKNOWN | not counted in the best case |

- Best case: 2,267 MiB written, about 14,267 MiB free after setup, **short of 15000 by about 733 MiB**.
- Worst case (plain fetch of the scripts commit, about 100 MiB of npm cache): about 13,920 MiB free, short by about 1,080 MiB.
- Nothing of mine that could be let go is large enough: phase 0 leftovers outside the clone under 10 MiB, `~/.npm` 79 MiB. Nothing was released.
- For information only: about 14.2 GiB free after setup is above the still tool's own 10 GB check and above the proof's stated worst case of 0.68 GB. The gate value is the lead's, not mine.

## Verified at no disk cost (MEASURED)

- Packet `king7_V21_goldproof_handoff.tar.gz`: sha256 `6b6ee9ac5edf32f600ad77ee9d6c6a96623f42794802b239437f8f5a21e5c431`, 1,512,196 bytes. All 15 manifest entries read from the tar by stream: sha256 and bytes equal, 15 of 15. `MANIFEST.txt` inside equals the mailed one (`47baed43164d46b3bf6255b301291e1d210d6d5ab7d9a52087289c7ef12b22ad`). Not unpacked to disk.
- U18 source scene in the packet: `ad2d1c2e7845c0570bd9f249616f02561382e531db00577243ad378409ab1a1f`, 6,467,752 bytes; equal to the manifest, REVISIONS.txt and `SCENE_SHA` in goldproofW.sh.
- Mailed texts: passW-handoff.md `caf5d3ac7d9f5850c7dc64987b8cf6a96506cc4b1ff2840eb8aec362393ce6b6`; 04-LOOK.md `5c907eba7d0c23d9d2979b288846eebf551dc34a8332a8c7661dd5395cc8c96d`; gallery.md `84b73d1a8602e5adfa8fc109f7f658d7fb400766bd8d7cdaf35cec1df04a09f0`.
- Approved target picture: sha256 `49a22bd6f613c3037e2b2cd3045fbdf3f38d84245b550260a5883b027fced41f`, 6,728,603 bytes; equal to the T-E key stated in the handoff.
- Branch commits on origin: `agent/king7-rule16-to-bar` at `388df58a56f67853fc156feaa79c49516d8d9561` (equal to REVISIONS.txt). `agent/king7-mpfb` at `3f21c8958e407ba538540f23530c070c3c5ca73c`, three commits ahead of the `5df5b6fb9e1c9482348e45f1bdc843dd0429af41` of REVISIONS.txt, which is its ancestor (behind by 0). Tag `proof/king7-passV-clay-V21`: tag object `2b14f6032fa962b37e84f657274e2b38b723cc20`, commit `16d2e056d7be9e4004ae2e31097231a4bfb63599`.
- package-lock.json at 388df58a: git blob `94201344c5ed79ca15104c854f4a1eb726f87000`, sha256 `530da05be3b1c2b9d5ba9087640f1c0027728ac793aded1ba092952cd032074f`, 84,982 bytes, lockfileVersion 3, 175 packages; playwright 1.65.2, playwright-core 1.65.0, three 0.185.0, vite 7.3.1, typescript 5.9.3. Not installed.
- node v20.20.2, npm 10.8.2: equal to REVISIONS.txt.
- Still browser: `Google Chrome for Testing 159.0.8154.6`, playwright revision 1255: equal to REVISIONS.txt. Here `chromium_headless_shell-1255/chrome-headless-shell` is a link to the full chrome binary of `chromium-1255`, not a separate headless shell. Whether it draws the same bytes as pass U's machine: UNKNOWN.
- Blender: NOT on this machine. 4.5.17 linux x64 tarball on two mirrors: 377,826,816 bytes, last modified Tue 24 Nov 2026 08:53:31 GMT (equal to the build date in REVISIONS.txt). Not fetched.

## Not verified, and why

- V21 vertex backup `out/work/king7_J/V21_verts.npz` (STATED sha256 `39ea5120bb48498db308377f79870872224221b10d73597d1db7ce7699f14148` in passW-final.md): it is not in the packet, not in git and not on this machine, so it could not be checked, and a shaped figure made here could not be proven bit-equal to V21 without it.
- V21's exact shaped scene (`king7_shape.blend1`, STATED sha256 `64ee53c3196f4ba842ab9322b221a37def4fd6aa66ea00ece15375309fbfe107`): not here.

## Not done

No fetch, no checkout change, no `npm ci`, no Blender, no layout of scripts, no `check`, no U22 films, no bake, no V21 films, no restore. No picture made or opened.
