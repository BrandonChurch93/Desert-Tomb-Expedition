# Walk drive (Order 344)

The headset walk drive of the earlier GPU walks (Orders 296 to 333), saved so a cloud helper can reuse it.

- `tools/measure-494xa/make-torch-drive.mjs` and `tools/measure-494xa/make-places-296.mjs`: copied unchanged from
  `agent/gpu-headset-measure-494xa` (cf5f5f0db4). They rewrite the repository's drive
  `tools/emulator-full-playthrough-494tc.mjs` into `tools/emulator-full-playthrough-494tc-touch-walltorches.generated.mjs`.
- `tools/walk-344/make-walk-344.mjs`: adds the Enter VR wait (page flag `window.__enterVrAllowed`, recorded as
  `out.enterVr344`), one still at the end of the escape, and the game's own `sessionReport()` in the result.
- `tools/walk-344/serve-stub.mjs`: replaces `tools/lib/serve.mjs` for the run, so nothing is built; the page is read
  from `DTE_URL`.
- `tools/walk-344/static-serve.mjs`: a read-only static server for a prebuilt `dist/`.
- `tools/walk-344/run-walk-344.sh`: makes the drive (mode `main301`) and runs ONE controllers walk.

Run (CPU, 320x180 is the drive's default size):

    node tools/walk-344/static-serve.mjs <dist> <port> &
    DTE_URL=http://127.0.0.1:<port>/ DTE_OUT=<folder holding one empty sub-folder for stills> \
      DTE_CHROMIUM=<chrome> tools/walk-344/run-walk-344.sh

`run-walk-344.sh` overwrites `tools/lib/serve.mjs` in the folder it runs in: use a scratch copy of the tree, not a
checkout you care about. The result is `out/work/494tc/run-controller.json`; stills go to `DTE_OUT/<sub-folder>/`.
