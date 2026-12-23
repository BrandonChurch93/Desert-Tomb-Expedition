# Candidate: the camp's hand play-through as a tracked tool, with a test that holds it and can run it (494st; brief 50 item 3)

Branch `candidate/camp-hand-play-tool-494st` (from `agent/camp-hand-play-tool-494st-109`), cut on the 109th merge
`join/candidate-494sp-494ss @ 510d63ca07d4618ac47a3f59df3c12dc5b065439` (lead's order of Dec 23, 12:32 AM). Tool and
test commit `0e9410c5e41c3b679becd5d03c992b3310446acb`.

## The form chosen

A tracked tool with a test that runs it. Two new files and this note; no change to the game, to `world/`, to any other
tool or to any other test (MEASURED, `git diff --numstat 510d63ca 0e9410c5`):

- `tools/camp-hand-play.mjs` (+511 lines, 0 removed; 34,487 B, sha256
  548abdd1858ada485981cb07d6307fb8784165e2b23beb93d3fd663541fbfa53): the script that lived at
  `out/work/restart_dec21/playthrough/xr-camp-playthrough-swing-538qw.mjs`, with a header, arguments and exit codes.
- `src/world/camp/campHandPlayTool.test.ts` (+100 lines, 0 removed; 5,813 B, sha256
  0523dd2ffc00fb94392c36ee5f6359a170ac3a0a860483e60c465f232d643780).

0 bytes added to the site and to the first download (STATED from what the files are: a tool and a test; nothing under
`src/` that the page loads and nothing under `public/` changes; dist was not weighed).

Why a tool and not a plain test: a run opens a browser and takes many minutes (times below). In a plain
`npx vitest run` it would add that to every whole-suite run and put a second browser beside the suite's own. So the
browser run is asked for, not automatic. Said plainly: a plain suite run does NOT play the camp by hand; it only holds
the tool to what it says of itself (4 tests, about 1 s).

## How another helper runs it

    npm run build
    node tools/camp-hand-play.mjs [--mode swing|controller|hand] [--quick] [--record <file>]
    git checkout -- tools/reports/phase-2/      (the kit's emulator rewrites those tracked files as it opens)

or through the test, one mode after the other, never two browsers at once:

    CAMP_HAND_PLAY=swing,controller,hand CAMP_HAND_PLAY_RECORD=<dir> npx vitest run src/world/camp/campHandPlayTool.test.ts

- `--mode swing` (the default): tracked hands from start to finish, no controller at any tick; he walks by swinging
  both arms; every closing and opening of a hand is a pinch.
- `--mode controller`: two controllers from start to finish; the left stick walks him (pressed for a run); a squeeze
  closes a hand.
- `--mode hand`: tracked hands (pinch) for the hands; he walks with the controllers' stick.
- `--quick`: only the start, the taking, the lamp and the crates.

Exit 0: every check passed and all eight steps work. Exit 1: a check failed, a step does not work, or the run broke
off with an error. Exit 2: a wrong argument.

It starts COLD: the session opens at the camp's entry with nothing set; the tool never places the walker and never
sets a mechanism. The eight steps: the start; the torch, the sun disc and the pry bar taken; the torch lit at the lamp
by touch; the map taken up, read, carried and laid back; the lit torch let go, its lines, taken back lit; three crate
lids levered by touch; a solid stops him (the tent); the run to the canyon mouth and back.

The test, always on (node, no page): the tool never calls `.place(` or `.mech(` and never seeds; its two touch reaches
are the game's `CAMP_LAMP_TOUCH_M` and `CAMP_CRATE_BAR_TOUCH_M`; its flame and its map's place are the game's; its
three crates are the three the game lets him lever, box for box. With `CAMP_HAND_PLAY` set it also spawns the tool and
holds it to exit 0, no failed check, 8 of 8.

The emulator (iwer 2.9.2, Quest 3 profile) is not a headset: no number below is a headset's. Real Quest 3: UNKNOWN.

## Run times and results (all MEASURED on this machine, Dec 23, 2026, software headset)

On this branch (the 109th and the tool, 0e9410c5; dist code 771ea0ab3ec5), the tool run from its tracked path through
its test:

| mode | result | run time | lines (under `out/work/restart_dec21/c109/`), bytes, sha256 |
|---|---|---|---|
| `controller` | 46 of 46 checks, 8 of 8 steps, exit 0, 5,130 ticks | 915.1 s | `camp-hand-play-controller.txt`, 9,260 B, 4bb5e91e1586a3f4ba2d35d4afc68033ce6c2b3c5881910dbec0ec8ea7a36b89 |
| `swing` (tracked hands) | 46 of 46 checks, 8 of 8 steps, exit 0, 10,453 ticks | 2,418.2 s | `camp-hand-play-swing.txt`, 9,563 B, 44d6acaa255c9a373891df95e12644e51991577d786feb8a0c3d434e9f696b97 |
| `hand` | not run on the 109th when this note was written: UNKNOWN here (it runs after the suite; see the 107th below) | | |

The same two files, byte for byte, on the 107th merge before the move (`agent/camp-hand-play-tool-494st-107 @ 0fdb6222`,
dist code 958a8541d65c; lines under `out/work/restart_dec21/c105/`):

| mode | result | run time | lines, bytes, sha256 |
|---|---|---|---|
| `controller` | 46 of 46 checks, 8 of 8 steps, exit 0, 5,130 ticks | 934.8 s | `camp-hand-play-controller.txt`, 9,260 B, 75e8170539d9472321955df688ac41c18d50b6c34b06cbb6cce10aec9db26ad4 |
| `swing` (tracked hands) | 46 of 46 checks, 8 of 8 steps, exit 0, 10,453 ticks | 2,455.7 s | `camp-hand-play-swing.txt`, 9,563 B, 18de84ed6b07c581bcf6f17aadc7d8d0cbabb9ff501f03e41f08f95ef7f803ad |
| `hand` | 46 of 46 checks, 8 of 8 steps, exit 0, 5,188 ticks | 988.5 s | `camp-hand-play-hand.txt`, 9,251 B, 13afb826ef573f5352a5d8520fe5fcddb2eb2e5363ad94370dacf60952cbe04a |

The controller and swing lines on the 109th are the same as on the 107th, line for line but for the dist code. On the
107th: gate 14 PASS, 0 FAIL; whole suite 402 of 402 files, 2,228 of 2,228 tests, exit 0, 1,317.34 s.

Other checks on this branch (0e9410c5):

| check | result | log (under `out/work/restart_dec21/c109/`), bytes, sha256 |
|---|---|---|
| `npx tsc --noEmit -p .` | exit 0 | `tsc-tool-109th.log`, 7 B, 19eaf43821a7660ec323a87c8457bf74823beb296c39f5e01aa8a683aa50f061 |
| the test alone, plain | 4 of 4, exit 0, 0.94 s | `tool-test-plain-109th.log`, 290 B, 0e8be348ffa34de7fc11e73ccb8d45f47315a1d7597228fb32ca9e786da3ff56 |
| a wrong argument: `--mode nonsense` | exit 2 | `tool-bad-argument-109th.log`, 73 B, aaf20707c8a9bfe59fd002e8cd8f9f5db605c6cc6ff7f5d4e60a8efb5822500f |
| `npm run build` | exit 0, dist code 771ea0ab3ec5 | `build-494st-109th.log`, 1,190 B, 76ef966c1e20c3da378bea773625af8edc0ea482826be793f5ad6cde5e01d037 |
| `node tools/gate.mjs --start` | 14 PASS, 0 FAIL, exit 0 | `gate-start-494st-109th.log`, 2,458 B, 93457b63ab3ce18c5262d93877d8e5462c0cfbb6fff7b6ad414ea54433e98f3f |
| whole suite, `npx vitest run --maxWorkers=1`, dist built first | 406 of 406 files, 2,294 of 2,294 tests, exit 0, 1,430.37 s | `suite-494st-109th.log`, 1,325,138 B, 53804b29f9912189ec83e73dec298e082f2d99b49c9067a1138c88eca09f0397 |

## What went worse, plainly

- The hand play-through is not in a plain suite run. It runs only when someone asks for it. If nobody asks, a change
  that breaks the camp for headset hands is not caught by this candidate.
- A run is long: about 15 minutes with controllers, about 40 minutes with tracked hands, about 16 minutes in the
  mixed mode, on this machine with no graphics card.
- The mixed mode (`--mode hand`) was not run on the 109th before this note; its figures are the 107th's.
- The tool's places (where he stands, where the hands go) are written into it. The test holds the reaches, the flame,
  the map's place and the three crates to the game's numbers; it does not hold the walking way-points. A change to
  `world/layout.json` that moves the camp's props would need the way-points moved by hand.
- The kit's emulator rewrites tracked `tools/reports/phase-2/*.txt` each time it opens; they must be checked out
  again after a run.
- The emulator is not a headset. Real Quest 3: UNKNOWN.
