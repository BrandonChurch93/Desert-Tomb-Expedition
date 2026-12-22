# Key Room: show step baseline with nothing refused

Item 3. Run on `a6633f9208dbe3830f0c99bf78e9a7e31dbf99b6` (tree equal to `join/candidate-494pf` @ `ea3d7245`), dev server, real keys, walker waiting at Door 3.

Method: the files were held unanswered, not refused, and let go once the walker stood at Door 3. No file failed, none was asked twice, so no retry wait is in the figures.

MEASURED, seconds from letting go:

- `/assets/keyroom/` held (run alone): last file in at 0.23, Key Room load settled at 0.23, section ready at 30.03. Show step 29.8.
- `/assets/mechanisms/` held (a second probe running beside it): last file in at 0.57, section ready at 33.81. Show step 33.2.

Against the refused runs on `df90b78e`: 39.2 (keyroom) and 51.6 (mechanisms).

My reading: about 30 s of the 39 s is the plain show step on this box and is not caused by a refusal. The other 9.4 s and 18.4 s: cause UNKNOWN (a different head, other probes running, or the retry path).

Limits: one run each. Software-drawn headless browser, 4 processors; time on real hardware UNKNOWN. The step inside a first load with nothing held: not measured.

Discarded: a third run holding the small scorpion file never reached Door 3, since the Treasury needs that file. A probe artefact, not a game finding.

Proof: `agent/keyroom-play-proofs-r34` @ `8d0dcc3db2133a9aefef8fb5266637d169b57c2e`, folder `proof/keyroom/round34/r46/`, three `baseline-*` logs.

Edits: none. A local probe line in `src/main.ts` was removed, never committed. Gates: not run, no code changed.
