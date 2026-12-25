# Order 495cn — Film Sound Mux Design Note

Base commit: `2839f0423c8ace5ca56407abc347cee98508edb7` (133rd merge, `join/candidate-133-batch`).  
Read-only investigation: zero ElevenLabs calls, zero credit spend, zero WAV written, zero edits to `tools/film-run.mjs` or `tools/record-walk.mjs`.  
Listening status: `UNKNOWN` (a model cannot hear; every claim about how the mix sounds stays `UNKNOWN` until Brandon listens). Real Quest 3 stays `UNKNOWN`.

---

## 1. Walk Sound-Event Log (Item a)

- **Existing saved log:** None on disk at `2839f0423c8ace5ca56407abc347cee98508edb7` (`MEASURED`).
- **Can one be written without a browser run?** **Yes** (`MEASURED`). Both `src/walk/simulation.ts` (`WalkSimulation`, `buildFullRouteScript`) and `src/audio/soundEvents.ts` (`SoundEventRouter`) are pure TypeScript with zero DOM or WebAudio dependencies.
  - Loading both via Vite `createServer` + `ssrLoadModule` (the exact pattern already used in `tools/walk.mjs:39-57`) and stepping `buildFullRouteScript({ includeTreasury: true, escapeRun: true })` (matching `src/core/engine.ts:674`) reaches `finalTick: 24533` (`408.8833 s` at `tickHz: 60`), matching `tools/film-shot-map.json` (`walkLastMovingTick: 24533`) to the exact tick with zero browser launch.
  - **Required router settings (`MEASURED`):** `SoundEventRouter` defaults to `onlyPackCues = true` (`src/audio/soundEvents.ts:198`), which drops cues absent from `audio/packs.json` before logging, and caps its internal `eventLog` ring buffer at `4000` entries (`:191`). Passing `{ seed: config.seed, onlyPackCues: false }` and collecting `step()` return values (`plays` and active `loops` spans) per tick yields the complete, unfiltered walk event log and slices directly onto the 32 film shots of `tools/film-shot-map.json` + `cut/cut-list.json` (`164.0 s`).

---

## 2. Offline Mix Dry-Run Results (Item b)

`tools/mix.mjs` already supports `--dry-run` (`tools/mix.mjs:356,373`: runs `mixEventsOffline`, skips `writeWav`, prints the JSON report). Dry-run results against `audio/private/sfx/ship/` (`147` WAV files, zero WAV written, `MEASURED`):

| Scope | Duration | Events Total | Present Mixed | Missing / Skipped | Unique Cues (Mixed / Missing) | Dry-Run Loudness / Peak / Clips |
|---|---:|---:|---:|---:|---:|---|
| Full recorded walk (`0..24533`) | `408.88 s` | `1,345` (`1,310` shots, `35` loops) | `777` | `568` | `123` / `12` | `-25.64 LUFS`, `-1.0 dBTP`, `0` clips |
| 32-shot film cut (`film-shot-map.json`) | `164.00 s` | `652` (`518` shots, `134` loops) | `443` | `209` | `98` / `6` | `-23.71 LUFS`, `-1.0 dBTP`, `0` clips |

### Missing cues triggered on the walk & film cut (`MEASURED`, `onlyPackCues: false`)

- **Inside the 32-shot film cut (6 cues, 209 events):**
  - `F11` (Clothes and kit, `Should`) — `198` events across walking shots (starting `m1-s1` tick `33`, `camp_arrival`).
  - `A12` (Tall hall bed, `Should`) — `4` loop spans (`m4-s1`, `m4-s2`, `m5-s1`, `m5-s2`, Hall of Pillars).
  - `L12` (Grit falls from ceiling, `Should`) — `3` events (`m3-s1` tick `5749`, `m3-s2` tick `6168`, `m9-s2` tick `22344`).
  - `L11` (Draught through a crack, `Could`) — `2` events (`m5-s2` tick `13518`, `m9-s3` tick `23682`).
  - `P03` (Packing straw, `Should`) — `1` event (`m1-s4` tick `1041`, sun disc lifted).
  - `P05` (Sun disc knocks, `Should`) — `1` event (`m2-s2` tick `4751`, sun disc seated/turned).
- **On off-cut walk ticks only (6 additional cues, 9 events; plus `352` off-cut `F11` + `1` off-cut `L12` + `1` off-cut `L11`):**
  - `H28` (Swept sand runs away, `Should`) — `2` events (tick `4390` `front_seal_cleared`, tick `10248` `treasury_wall_cleared`).
  - `L04` (Tent ropes and poles creak, `Could`) — `1` event (tick `1703` `camp_torch_lit`).
  - `L03` (Canvas snaps in a gust, `Should`) — `1` event (tick `2008` `camp_torch_lit`).
  - `P22` (Hand through heaped treasure, `Should`) — `1` event (tick `9762` `treasury_chest_opened`).
  - `P23` (Treasure pile slides, `Should`) — `1` event (tick `9762` `treasury_chest_opened`).
  - `H27` (Brush on a painted wall, `Should`) — `1` event (tick `10248` `treasury_wall_cleared`).
- **Intentionally not bought / never emitted (`MEASURED`):** `U01`, `U02`, `H25` are blocked in `src/audio/soundEvents.ts:197` and skipped in `tools/mix.mjs:220` per `sound/cues.json:5`.
- **Other 14 missing cues not reached by the scripted walk (`MEASURED`):** `L02, L07, L13, F08, H29, H30, P06, P08, P13, P14, P15, P20, P21, P28`.
- **Stand-ins not used in offline film mix (`MEASURED`):** `src/audio/cueAliases.ts` maps 27 ungenerated cues to existing pack cues for live play; `tools/mix.mjs` does not apply stand-ins, matching `user:film-sound` (never use an unapproved substitute without asking).

### Music expectation (`MEASURED` from `config/showcase.json:1539-1551`)

- **Expected for the final film:** Yes (`config/showcase.json:1550`: `"The final render waits for his file."`).
- **Present today:** No (`config/showcase.json:1542`: `"file": "None yet"`, `"generated": false`; `audio/private/music/source` does not exist on disk).
- When Brandon supplies a royalty-free track, `beat-sync` maps it, `cut/cut-list.json` re-times in whole bars, and `tools/mix.mjs --music <music.wav>` mixes world sound `12 dB` below music (`mix.soundUnderMusicDb: 12`, matched to `-18 LUFS`). Until then, preview/test muxes run world-SFX-only.

---

## 3. Smallest Change to Get Sound into Film Join (Item c)

Per `user:film-sound`, keep music and sound-effect stems separate from picture and exclude audio keys from picture/piece hashes so sound revisions remux frames without re-rendering any browser piece.

### Step 1 — Standalone pure-Node event emitter (`tools/walk-sound-events.mjs`, ~80 lines)

- Reuses `tools/walk.mjs`'s Vite `ssrLoadModule` pattern (zero browser).
- Runs `WalkSimulation` + `buildFullRouteScript({ includeTreasury: true, escapeRun: true })` with `SoundEventRouter({ seed: config.seed, onlyPackCues: false })`.
- Slices ticks onto `tools/film-shot-map.json` + `cut/cut-list.json` and writes `<take>/film-events.json` (`durationS`, `tickHz`, `shots`, `events`).
- Existing `npm run mix -- --events <take>/film-events.json --sfx-dir audio/private/sfx/ship [--music <music.wav>] --out <take>/film-mix.wav --report <take>/film-mix-report.json` renders the deterministic 48 kHz stereo WAV (`-18 LUFS`, `-1 dBTP`).

### Step 2 — Minimal diff in `tools/film-run.mjs` (~15 lines)

1. Accept an optional `--sound <path.wav>` flag on `--join` (default omitted = current silent behavior unchanged).
2. Before invoking `ffmpeg`, if `a.sound` is set, verify the file exists (`existsSync(soundPath)`), failing fast with exit `1` if missing.
3. At `tools/film-run.mjs:263`, build the `ffmpeg` args so:
   - Without `--sound`: keep `-an` unchanged.
   - With `--sound <wav>`: replace `-an` with `-i <wav> -c:a aac -b:a 192k -ar 48000 -ac 2 -shortest` (using `<take>/row/frame-%06d.png` already on disk — zero browser re-render).
4. At `tools/film-run.mjs:269`, change `sound.length === 0` to `wantSound ? sound.length === 1 : sound.length === 0`.
5. In `manifest.json` / `manifest-test.json` (`:270`), record `soundStreams: sound.length` and, when `--sound` is given, `soundFile` and `soundSha256` — leaving per-piece records and frame hashes untouched.

### Who should make it

- **Gallery Hall** owns `tools/film-run.mjs` (and `tools/record-walk.mjs`) and should implement the ~15-line `--sound <wav>` flag + its tests in `tools/film-run.test.mjs`.
- **Treasury** (or Sound owner) can implement the standalone `tools/walk-sound-events.mjs` + `tools/walk-sound-events.test.mjs` with zero file overlap against Gallery Hall.
- **Judge** audits both before merge.

### Which tests

1. `tools/film-run.test.mjs`:
   - Default `--join` (no `--sound`): passes `-an`, probes `soundStreams === 0` (no regression).
   - `--join --sound <fixture.wav>`: probes `soundStreams === 1`, video frame count and `fps` unchanged, `manifest*.json` includes `soundSha256`.
   - `--join --sound <missing.wav>`: exits non-zero before invoking `ffmpeg`.
2. `tools/walk-sound-events.test.mjs`:
   - Pure-Node replay ends at `walkLastMovingTick` (`24533`), produces byte-identical JSON across two runs, film-cut `durationS` equals `cut/cut-list.json` total seconds (`164 s`), and passes `mixEventsOffline` with `clippedRuns === 0`.
3. Existing `tools/mix.test.mjs`: unchanged, continues to verify PCM mix determinism, `-18 LUFS` / `-1 dBTP` normalization, and `--music` `-12 dB` ducking.

### What stays silent with today's 147 files

- **In the 32-shot film cut:** `209` of `652` events (`6` cues: `F11` x198, `A12` x4, `L12` x3, `L11` x2, `P03` x1, `P05` x1) remain silent unless Brandon approves Review stop 2 and raises the credit cap to buy them (or explicitly approves stand-ins).
- **In the full walk:** `568` of `1,345` events (`12` cues: the 6 above plus `H28` x2, `L04` x1, `L03` x1, `P22` x1, `P23` x1, `H27` x1) remain silent; `U01`, `U02`, `H25` stay silent by design.
- **Variation takes:** `82` cues in `sound/cues.json` are single-take (`1/2..6` files in `ship/`), so repeated events (footsteps, swings, impacts) replay one take until rows 2–5 are bought.
- **Music stem:** Silent / absent until Brandon supplies his royalty-free track (`config/showcase.json:1542`).
