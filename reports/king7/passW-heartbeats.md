# King 7, pass W: heartbeats (in work; rows stay `stand-in`)

## Heartbeat 1, 22:25 MST (brief 22:17, limit 00:17)

Done so far (MEASURED; details in `reports/king7/passW-handoff.md`):
- Brief saved word for word (`out/work/king7_W/brief-king7-pass-W.md`). Read whole: `kit/04-LOOK.md`; of `kit/sheets/gallery.md`
  (which I take to be "the figure sheet": the unit sheet that holds the kings; no file of that exact name exists) the parts
  Materials, settled, keys and King 7's rows of the layout, not the whole 74 KB.
- Clay proof ref: annotated tag `proof/king7-passV-clay-V21` pushed (tag object `2b14f6032fa962b37e84f657274e2b38b723cc20`,
  commit `16d2e056d7be9e4004ae2e31097231a4bfb63599`, no parent). 17 blobs read back equal to the files in place by sha256 and bytes.
- Originals verified in place: T-E's approved file equals `keys["T-E"].sha256`; U22's three films; U18's scene; the nine files equal `388df58a`.
- Room measured before any copy: 462 905 344 bytes free; the copies' true bytes 6 495 848 plus text. After the package, its gzip,
  the attach copies and one check copy: 440274944 bytes free.
- Transfer package made as fresh copies: `out/work/king7_W/transfer/king7_V21_goldproof_handoff/` (scene, 9 env files, 3 scripts,
  REVISIONS, RECIPE, MANIFEST) and `.tar.gz` (sha256 `6b6ee9ac5edf32f600ad77ee9d6c6a96623f42794802b239437f8f5a21e5c431`, 1 512 196 bytes).
  Scene's copy sha256 = source's = the logged `ad2d1c2e7845c0570bd9f249616f02561382e531db00577243ad378409ab1a1f`, 6 467 752 bytes; the
  original's file time unchanged (Dec 5 21:05:24 MST). Unpacked once to check: the scene inside the gzip has the same sha256.
- Worker script `rule16/passW/goldproofW.sh` (check, U22 films, bake of V21 under U22's unchanged finish, V21 films, restore) and the
  portable two-slot gate `rule16/passW/rgateW.sh`: written, syntax-checked, NOT run. Scripts revision for the worker: `5df5b6fb9e1c9482348e45f1bdc843dd0429af41`.
- Room and needs: see part 3 of the handoff report. In short: the proof's own new files about 0.68 GB worst case, the still tool asks
  10 GB free, 15 GB free asked on a worker; bake's peak memory 1.14 GB by Blender's count; the still's peak UNKNOWN.
  **I propose no RAM volume and have no separate worker**; `/dev/shm` (4.17 GB tmpfs, RAM-backed, no swap, gone on restart) was not written to.

Plain disclosures:
- At 22:23 I ran `blender --version` once outside the gate, by mistake (to read the version for REVISIONS.txt). It opens no
  scene and renders nothing and ended at once; no other Blender process was running. Every other Blender call stays behind the gate.
- One check copy of the unpacked package lies in `/tmp/k7untar` (6.5 MB, on the same disk). I leave it; I delete nothing.
- No Blender job, no render, no bake, no finish, no sculpt in this pass so far. Sheets 0, paid calls 0.

Next: the diagnostic by code (no new sculpt): the jagged inner upper eyelid of V21 by face index, from the saved vertices.
