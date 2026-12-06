Run on the committed tree with the installed (untouched) king, after every render job had ended; `dist` re-built from that tree first.

```
tree b1ae53f88c9bed39c9e3e4b3d53872c07625c8b0 start 03:50:25
typecheck exit 0
dist-check exit 0
still-fresh exit 0
end 03:54:12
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

 ✓ tools/still-fresh.test.mjs (1 test) 209106ms
   ✓ Engine.still() freshness across views (Task 80) > gallery.look after gallery.look.clay (and after other views) in one Engine matches a fresh Engine pixel for pixel  209104ms

 Test Files  1 passed (1)
      Tests  1 passed (1)
   Start at  10:50:42
   Duration  210.00s (transform 78ms, setup 0ms, collect 551ms, tests 209.11s, environment 1ms, prepare 69ms)

```

- `git status` after the last job: 0 changed files under `public`, `src`, `pipeline`.
- `__pycache__` under `pipeline`: 0.
- No file imports `bpy`: 0 under `pipeline/kings/king1`.
