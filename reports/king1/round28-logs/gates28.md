Run on the committed tree with the installed (untouched) king, after every render job had ended; `dist` re-built from that tree first.

```
tree a0f22f12912ca0e4118e8c5fb0b70bb5ce7b9434 start 03:55:45
typecheck exit 0
dist-check exit 0
still-fresh exit 0
end 03:59:27
--- typecheck (tail)
> desert-tomb-expedition@0.0.0 typecheck
> tsc --noEmit

--- dist-check (tail)
  www.w3.org (1601; name; three and the headset SDK): the names of the XHTML, SVG and XLink namespaces given to createElementNS; a name, not a file
the build record that ships (build-record.json) names the machine that built it: no
shipped third-party notices (THIRD-PARTY-NOTICES.txt): present and valid (82039 bytes)
dist-check: PASS
--- still-fresh (tail)

stdout | tools/still-fresh.test.mjs > Engine.still() freshness across views (Task 80) > gallery.look after gallery.look.clay (and after other views) in one Engine matches a fresh Engine pixel for pixel
free disk: 1.0 GB; work.freeDiskGb asks 10 GB -- SHORT

 ✓ tools/still-fresh.test.mjs (1 test) 207085ms
   ✓ Engine.still() freshness across views (Task 80) > gallery.look after gallery.look.clay (and after other views) in one Engine matches a fresh Engine pixel for pixel  207083ms

 Test Files  1 passed (1)
      Tests  1 passed (1)
   Start at  10:55:59
   Duration  207.84s (transform 56ms, setup 0ms, collect 453ms, tests 207.09s, environment 0ms, prepare 78ms)

```

- `git status` after the last job: 0 changed files under `public`, `src`, `pipeline`.
- `__pycache__` under `pipeline`: 0.
- No file imports `bpy`: 0 under `pipeline/kings/king1`.
- The gates were run twice. First on tree `b1ae53f8` (main `b80da819` merged) from 03:50:25 to 03:54:12: all three exit 0 (`round28-logs/gate_r28_summary_first.log`). Main then moved once more (a pillars report and a test file) and was merged at the next push; the run above is on that tip, `a0f22f12` (main `345f4aa1` merged). A merge of main at the last push of this round, if main moves again, is not gated.
