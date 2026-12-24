# Film runner: design (Order 495ar, item 3)

Written design only. No runner is built before the camera flag of `tools/record-walk.mjs` and the camera proposals are pushed and ruled on. No film take is kept before Review stop 1 is released.

## What governs

Ruling 538yf: the cut list governs the film. `cut/cut-list.json` holds 32 shots, 82 bars at 2 s a bar = 164.0 s; `config/showcase.json` gives `film.fps` 30 and `film.maxSeconds` 180. Frame count = length x `film.fps` = 4,920 frames. The runner computes these from the two files on every run and never carries them as its own numbers.

## What the runner reads

1. `cut/cut-list.json`: the shots in film order, each with its bars. Length of a shot = bars x the grid's seconds a bar.
2. `config/showcase.json`: `film.fps`, `film.maxSeconds`, `clock.tickHz`, the tiers.
3. A shot map (a new data file, one row for each cut-list shot; the camera proposal file of this order is its first draft): the eye of the shot (`walker`, a film camera of `src/capture/filmShots.ts`, or a camera of the camera file) and the first tick of the shot on the walk. The last tick is not stored: it follows from the shot's length, so the map cannot disagree with the cut list.
4. The cameras themselves: the page's `filmCameras()` and the camera file, through the recorder.

The runner is a tool beside the recorder (`tools/film-run.mjs`); it changes nothing on the page. The page's `film()` and `filmState()` go on answering "not built" until a ruling says the page should know the film.

It reads nothing else. It does not read `world/` or `sound/`; the picture has no sound stream, and sound is laid on by the sound step.

## The pieces and their order

One piece for each shot, numbered in film order (01 to 32). A piece is one call of the recorder:

`node tools/record-walk.mjs --from-tick <first> --ticks <shot seconds x tickHz> --fps <film.fps> --size 1920x1080 --tier film --camera <eye> [--camera-file <file>] --frames-dir <take>/pieces/<nn>-<shot id>`

- The walk plays in real time: a shot of n seconds covers n x tickHz ticks; at 30 frames a second the recorder draws every second tick.
- Every frame depends only on its tick and its eye, so pieces can be drawn in any order and side by side: 4 pieces a send to the GPU helper under Ruling 538wt, 8 sends for 32 pieces. Neighbouring shots on the same stretch of the walk may share one call through `--cuts`; that is a saving, not a need.
- The last shot ("the picture holds"): past the walk's end every frame is the same picture, so the runner may repeat the last drawn frame instead of drawing it again.
- A dry mode (`--plan`) prints the piece list and runs every arithmetic check below without opening a browser. It can be built and tested before any frame is drawn.
- A shot that goes from a film camera back to the walker's eye inside one call costs one fresh page load and the run-up to its tick (the page has no call that takes a set camera off). One piece for each shot never pays that: each piece opens its own page.

## Joining

Pieces are kept as raw frames (PNG, `--frames-dir`). The runner numbers the frames of all pieces on into one row in film order and encodes that row once, with the recorder's own encoder settings. There is no clip-to-clip join and no second encode, so a cut costs nothing in quality and falls exactly on a frame.

## Checks (the film is not written unless every one holds)

Before drawing:
1. Every cut-list shot has exactly one row in the shot map and the map has no other row.
2. Every eye named exists; every first tick is a whole number; first tick plus the shot's ticks does not pass the walk's last moving tick, except for the shot marked as held.
3. Sum of the shots' seconds = the cut list's own total; it is at most `film.maxSeconds`; sum of frames = total seconds x `film.fps`.

After each piece (from its `record.json`):
4. Frames written = frames asked = the shot's seconds x `film.fps`; page errors 0; first and last frame tick as planned; the eye as planned.
5. Page code, tier, size, frames a second, seed and renderer are the same in every piece.

After the join:
6. Frames in the row = the cut list's frame count; the encoded file, probed, holds that many frames at `film.fps`, has no sound stream, and lasts frames / `film.fps` seconds.
7. A manifest lists every piece with its shot, eye, ticks, frame count and the sha256 of each frame, so one piece can be redrawn and checked against the first drawing without redrawing the film.

## What the runner does not decide

- Which stretch of the walk a shot shows and through which eye: that is the shot map, ruled on by the lead.
- The opening prompt of the With Prompt cut (at most 15 s): it is not on the walk; who draws it is UNKNOWN to me.
- What the walk shows on a tick: the runner draws the game as the walk plays it. Example, MEASURED on this head: the Gallery's wall torches are all unlit until the walk lights six of them in one step after tick 18,573, so every Gallery shot before that tick is very dark through any eye.
- Whether a take is kept: none is, before Review stop 1.
