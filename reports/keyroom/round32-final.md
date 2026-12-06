# Round 32 final: leaving the key room, holder flame against the carried torch

No source change; edits nowhere. R31 candidate `ecfab6694ecbf1c3f7f02cef6e4cf6a75c8d7ce4` and proofs `38b95c91` untouched, nothing installed, no inspection lamp.

Evidence: `agent/keyroom-look-proofs-r32` `193d49220444ca1de0e17b3246774930c8c3939d`, `proof/keyroom/round32/`: `TRACE.md`, `pairs/` (five unmarked side-by-side pairs of existing R24/R26 pictures), `band-measure.txt`, `summary.txt`, `probe-door.txt`.

Findings:
- Yes, both states: door edge and way into the gallery are visible from walking height (eye 1.65 m MEASURED) in the existing pictures, with and without the carried torch's light.
- The key room's two wall torches and the camp's unshadowed sun and sky show them, not the torch.
- Holder flame: sarcophagus holder 40.30 m away, share 0; `holder_keyroom` at most 0.6 of 24.6 (code measurement, not a picture).
- Carried torch, MEASURED in pictures: door side L 66.6 to 105.2 (torch pixels included), gallery through the opening 49.9 to 53.2; its head hides part of the opening's edge.
- S07 shows the far door shut: no target for the gallery view. LOOK lines 50 and 56 agree; camp light underground disagrees with line 51.

Not reached:
- No new picture. Capture machine unchanged since the 14:27 timeout, 452 MB free; not retried. Missing: the opening looking into the gallery, the torch in `holder_keyroom`, the return toward the bridge as played.
- No correction isolated: no fault hides the door; three candidates named in `TRACE.md`, unjudged without matched pictures.

Gates: build, dist check, render, `npm test` not run (no source change); node probes exit 0.
