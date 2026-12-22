# Key Room words, tracked hands, 494qy (7144dd96): rows that differ (538rl item 4)

Emulator iwer 2.9.2: real Quest 3 UNKNOWN. One run, steps 1, 2, 3, 6, 7, exit 0. Read from `report().words` (places) and the texts drawn on the page's canvas. All MEASURED unless marked.

Rows that differ from the Key Room unit's controller table:

1. Entry. Controllers: "Light wall torch" at [1.20, -1.34, -67.40]. Tracked hands, standing at [0.00, -65.88]: the key's words show first, at [-0.60, -2.11, -68.00]; the wall torch words show from [0.65, -67.30]. My reading, not proven: the side test at `src/walk/live-step.ts:338` holds the torch words back at the entry slab; the key words have no such test (`:1220-1222`). No turn hint in the room: it runs 4 s from the first tracked-hand frame, which is at the camp (`src/core/engine.ts:1056-1058`, drawn `:738`).
2. Key. Controllers: "Squeeze to take the tomb key." Tracked hands: "Pinch to take the tomb key.", same place (`src/walk/live-step.ts:1164`, `:1222`; `src/core/engine.ts:737`).
3. Walk out. Controllers: none. Tracked hands: "Pinch to pick up your pry bar." at [-2.29, -2.95, -68.86] from the hand's opening on, still showing from area 7 (`src/core/engine.ts:734`; `src/scenes/blockoutCore.ts:3251-3253`). It follows the known dropped bar; cure 494rl.

Same as controllers: wall torches, gears ("Jam gears with pry bar" at [-1.90, -2.00, -68.80]), none after the jam. Dropped key: not reached.

Proof: `agent/keyroom-play-proofs-r34`, r50/play6-words-7144dd96.log. No source edited; no shared file.
