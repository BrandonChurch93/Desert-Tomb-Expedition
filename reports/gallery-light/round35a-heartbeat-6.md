Round 35A, heartbeat 6, in work. Note of 00:13 saved; baseline stays 426fe304, not restarted.

MEASURED, take escape.walk, rough, 640x360, blockout, capture page, seed 1922, six isolated processes per state (fresh 177, fresh 360, fresh 720, forward, backward, repeat), decoded RGB against the fresh draw:
- Baseline, main 426fe304: frame 177 backward differs in 50,037 pixels, up to 26/255; other draws equal. Frame 360 shows four pictures in five draws, worst 57,074 pixels, up to 44/255. Frame 720 equal in all five.
- Complete trial, 540672f7 (bounds, my capture mirror, kings' order): 177, 360 and 720 each give one picture in all five draws, 0 pixels differ, and each equals the baseline's fresh picture (4350f647, b2871a9c, d13f5daf).
- No error, no off-origin request in the twelve processes.
- Capture cost: first draw of a page 35 to 42 s in both; a later new frame 1.4 to 4.4 s on baseline, 5.3 to 8.4 s on the complete trial; the same frame again 0.8 to 2.3 s in both.

Bounds-only (6f9bc3c5) is drawing; mirror plus bounds (81abf164) follows; then the live check and live cost, then the S12 controls on updated main and the capture-only fire-state trial.

Proofs f9d73d24, folder proof/gallery-light/round35a/trial/: 30 unmarked originals, manifest.json, checksums. Heads: integration 540672f7, mirror fe69b141, camera da291807. Rows stay stand-in.

No paid call. No blocked-turn notice. Nothing published.
