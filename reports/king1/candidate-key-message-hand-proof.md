# Candidate: proof of the key message in hand-driven play (tests only)

Branch `candidate/key-message-hand-proof-494kc`. King 1's builder, Dec 21, 2026, Mountain Time.
Lead's order after 12:40 PM, item 6(c).

## What it stacks on

One line of candidates, each on the one before, all now merged up to `join/candidate-494kj @ 8887e721`:
Treasury `696ee4d3`, mirrors `c707be7e`, small scorpions `6d842fa1`, gutter run `a65d4dca`, then this.
No game code is changed here: one test file, `src/walk/hand-play-areas456.test.ts`.

## What is asked

`src/walk/STATE-TABLE.md` line 239: "Key (`neededLater`, no start message): `Pick up the key.` after 3 s on
reachable ground (or once at 1.5 m reading distance past 4 m); auto-returns to left-hip satchel after 8 s if
unreachable, with no message."

## What the tests show (MEASURED, live steps, presses and hands only)

1. The words and numbers are the config's: "Pick up the key.", 3 s, 4 m, 8 s, 1.5 m.
2. No words while the key rides or is held. Let go on the floor, the words stand above the key from 3 s on
   (within 2 ticks), on the key's own spot, and stay.
3. Past 4 m the words come once at reading distance (1.5 m from the eye, within 0.2 m), stand, fade and are gone
   after 3 s; they do not come again. Back within 4 m they stand above the key. A hand takes the key and they go.
4. Desktop keys: the press takes the key back from the floor and the words go.
5. The key let go into the wall is out of reach: no words, and it rides again after 8 s (within 2 ticks).

Row "Key message" of the table: WORKS.

## Two play notes (no fix made)

- A headset hand at the riding place takes what rides there in a set order (torch, pry bar, disc, brush, key):
  all riding things share one point, 0.9 m above the floor under the walker
  (`src/hands/tools.ts:472-478`, `src/walk/live-step.ts:262-279`). To get the key into a hand the walker must
  first lay the pry bar and the brush down. The kit names the satchel on the left hip for the key.
- On desktop keys nothing takes a riding thing into the hand (`live-step.ts:272`, hands only), so the key can
  be let go only in a headset.

## Tests (MEASURED, two workers, not the whole repo)

- `src/walk/hand-play-areas456.test.ts`: 36 of 36 (5 new).
- `src/walk`: 9 files, 153 of 153.
- `npx tsc --noEmit`: 0 errors. `node tools/gate.mjs --start`: 14 PASS, 0 FAIL.
- The other folders were run on the gutter candidate under this one (117 files, 617 of 617 at `a65d4dca`); this
  candidate adds tests only.

## Not checked

- The drawn words in a browser or a headset: UNKNOWN.
