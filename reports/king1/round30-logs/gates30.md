Run on the committed tree with the installed (untouched) king, after every render job had ended; `dist` re-built from that tree first.

```
tree 1a028d864e5d659be303479a4af9fd4a3634cf59 start 06:34:36
typecheck exit 0
dist-check exit 0
still-fresh exit 0
end 06:38:32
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
free disk: 0.7 GB; work.freeDiskGb asks 10 GB -- SHORT

 ✓ tools/still-fresh.test.mjs (1 test) 221899ms
   ✓ Engine.still() freshness across views (Task 80) > gallery.look after gallery.look.clay (and after other views) in one Engine matches a fresh Engine pixel for pixel  221897ms

 Test Files  1 passed (1)
      Tests  1 passed (1)
   Start at  13:34:49
   Duration  222.83s (transform 80ms, setup 0ms, collect 553ms, tests 221.90s, environment 0ms, prepare 92ms)

```

- `git status` after the last job: 0 changed files under `public`, `src`, `pipeline`.
- `__pycache__` under `pipeline`: 0.
- No file imports `bpy`: 0 under `pipeline/kings/king1`.
