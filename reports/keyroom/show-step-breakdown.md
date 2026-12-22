# Key Room: show step timing breakdown (538pq item 4)

On `join/candidate-494pk` @ `67994181415562b74bc5a4b16d177131af87e3e9`. Three runs, each alone, software-drawn (SwiftShader, 640x360). Walk by the live step and interact paths called from the page, not key events. Key Room files held unanswered, let go with the walker at Door 3. Page-side timers only. All MEASURED; ranges cover three runs.

- Let go to `prepareAndShowGroupTree` called: 0.21 to 0.29 s.
- Called to section ready: 30.0 to 31.8 s, 88 to 95 frames.

In order:

1. Behind a Gallery job (`area_7_gallery`) already running at the queue head, not pre-empted: 9.3 to 11.2 s, 40 to 47 frames.
2. Bridge job, 18 meshes, 2 passes: 20 frames, 5.8 to 6.1 s.
3. Key Room job, 28 meshes, 2 passes: 28 frames, 14.6 to 14.8 s.

Why: one slice of 4 meshes per frame, two frames per slice (compile, then draw).

Per frame: about 230 ms behind the Gallery job, 300 ms in the Bridge job, 525 ms in the Key Room job (bridge shown by then). The page's own drawing code used 0.83 to 0.87 s of the 30 s; `compileAsync` done in 10 ms (middle), 34 ms most. The rest is waiting between frames on the software drawing.

Arithmetic, not measured: 88 frames at 72 per second is 1.2 s. Real hardware UNKNOWN.

Not obtained: frame time with the queue idle (busy 184 s after ready).

Proof: `agent/keyroom-play-proofs-r34` @ `526c7a065053863e66f9dd111f8cefec5577ae1b`, folder `proof/keyroom/round34/r47/`. Gates not run: no code changed.
