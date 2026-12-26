# Waiting-Rows Log — ElevenLabs Rows 2–5

Measured on Merge 170 (`d3180d8fe05e`, Order 495ig, Dec 26, 2026) from `sound/cues.json`, `config/showcase.json` (`elevenlabs.order`, `elevenlabs.soundTest`), `audio/LEDGER.csv`, and `audio/packs.json`.

Buying is paused under Addendum 008 (Dec 3, 2026, 2:46 PM MT) with no Review Stop 2 approval. No ElevenLabs call is made; events whose sounds are not yet bought stay without new audio.

## Summary (MEASURED)

- Credit ledger (`audio/LEDGER.csv`): 87 rows (86 charged, 1 failed HTTP 400 at 0 credits), **2,085 of 3,000** first-cap credits spent (`600` held for notes; `315` remaining under the `2,400` Row 1 spend limit).
- Full cue list (`sound/cues.json`): 176 cues, 373 files, 869.8 s, **9,648** first-pass credits + **3,064** Row 5 retake credits = **12,712** list credits (plus 288 model-test plan credits = 13,000).
- Packed audio (`audio/packs.json`, 4 MP3 packs, 5,892,176 B): 147 cues packed — **65 present** (full take count), **82 partial** (fewer takes than planned), **29 missing** (27 ungenerated cues + `U01`/`U02` intentionally silent).
- Row 1 (`elevenlabs.soundTest.cues`): 67 cues, 1 file each = **1,610** first-pass list credits (`12,712 - 1,610 = 11,102` unbought credits across Rows 2–5).
- Model-test `v3` keeps in `audio/LEDGER.csv`: `A07` (110 cr), `C07` (17 cr), `P09` (17 cr) = **144** credits already kept outside the 67 `soundTest.cues`; `U01` (12 cr) and `U02` (6 cr) = **18** credits are intentionally silent floating-word cues. Net unbought Rows 2–5 total = **10,940** credits (`11,102 - 144 - 18`).
- Row 6 samplers await completion of Rows 2–5 (0 ElevenLabs credits; local mixdown after Rows 2–5).

| Row | Scope (`elevenlabs.order`) | Cues waiting | Files waiting | Waiting credits (Row 1 baseline) | Net waiting credits (after `A07/C07/P09` keeps & `U01/U02` silent) |
|---|---|---:|---:|---:|---:|
| Row 2 | Beds (Group A) remaining files | 20 | 21 | 3,586 | 3,476 |
| Row 3 | Must outside beds remaining files | 84 | 165 | 2,863 | 2,817 |
| Row 4 | Should then Could remaining files | 55 | 120 | 1,589 | 1,583 |
| Row 5 | Remakes of failed takes (after first pass) | all failed takes | budget | 3,064 | 3,064 |
| **Total Rows 2–5** | **Unbought remainder** | **159 cues (first pass) + remakes** | **306 files + remakes** | **11,102** | **10,940** |

## Row 2 — Beds (Group A)

| Cue | Name | Sec | Priority | Planned files | Row 1 bought | Waiting files | Credits each | Waiting credits | Pack status | Notes |
|---|---|---|---|---:|---:|---:|---:|---:|---|---|
| A01 | Desert wind at sunset | A | Must | 2 | 0 | 2 | 330 | 660 | partial (1/2) |  |
| A02 | Canvas | A | Must | 1 | 0 | 1 | 132 | 132 | present (1/1) |  |
| A03 | Canyon | A | Must | 1 | 0 | 1 | 264 | 264 | present (1/1) |  |
| A05 | Camp lamp | A | Should | 1 | 0 | 1 | 88 | 88 | present (1/1) |  |
| A06 | Tomb air | A | Must | 1 | 0 | 1 | 308 | 308 | present (1/1) |  |
| A07 | Torch flame | A | Must | 1 | 0 | 1 | 110 | 110 | present (1/1) | Model-test v3 take kept in LEDGER.csv (net 0 waiting) |
| A08 | Wall torch | A | Must | 2 | 1 | 1 | 99 | 99 | partial (1/2) |  |
| A09 | Brazier | A | Must | 1 | 0 | 1 | 132 | 132 | present (1/1) |  |
| A10 | Oil channel burning | A | Must | 1 | 0 | 1 | 154 | 154 | present (1/1) |  |
| A11 | Fire front | A | Must | 1 | 0 | 1 | 55 | 55 | present (1/1) |  |
| A12 | Tall hall | A | Should | 1 | 0 | 1 | 220 | 220 | missing (0/1) |  |
| A13 | Sand trickle | A | Should | 1 | 0 | 1 | 88 | 88 | present (1/1) |  |
| A14 | The shaft | A | Must | 1 | 0 | 1 | 242 | 242 | present (1/1) |  |
| A15 | Blade machinery | A | Should | 1 | 0 | 1 | 88 | 88 | present (1/1) |  |
| A16 | Gears | A | Must | 1 | 0 | 1 | 66 | 66 | present (1/1) |  |
| A17 | Ceiling coming down | A | Must | 1 | 0 | 1 | 88 | 88 | present (1/1) |  |
| A18 | Collapse rumble | A | Must | 1 | 0 | 1 | 176 | 176 | present (1/1) |  |
| A20 | Sand filling a room | A | Must | 1 | 0 | 1 | 176 | 176 | present (1/1) |  |
| A21 | Sand river | A | Must | 1 | 0 | 1 | 132 | 132 | present (1/1) |  |
| A22 | Night desert | A | Must | 1 | 0 | 1 | 308 | 308 | present (1/1) |  |

## Row 3 — Must outside beds

| Cue | Name | Sec | Priority | Planned files | Row 1 bought | Waiting files | Credits each | Waiting credits | Pack status | Notes |
|---|---|---|---|---:|---:|---:|---:|---:|---|---|
| L01 | Wind gust | L | Must | 3 | 1 | 2 | 33 | 66 | partial (1/3) |  |
| L09 | Sand runs from a crack, then stops | L | Must | 3 | 1 | 2 | 22 | 44 | partial (1/3) |  |
| C01 | Small scorpions scatter | C | Must | 3 | 1 | 2 | 17 | 34 | partial (1/3) |  |
| C04 | Scorpion footfalls | C | Must | 5 | 1 | 4 | 11 | 44 | partial (1/5) |  |
| C05 | Claws snap | C | Must | 4 | 1 | 3 | 9 | 27 | partial (1/4) |  |
| C07 | Scorpion hiss | C | Must | 3 | 0 | 3 | 17 | 51 | partial (1/3) | Model-test v3 take kept in LEDGER.csv |
| C08 | Tail lifts | C | Must | 2 | 0 | 2 | 17 | 34 | partial (1/2) |  |
| C09 | Tail strikes | C | Must | 3 | 1 | 2 | 11 | 22 | partial (1/3) |  |
| C10 | Scorpion hurt | C | Must | 4 | 1 | 3 | 11 | 33 | partial (1/4) |  |
| C11 | Driven back by fire | C | Must | 2 | 0 | 2 | 17 | 34 | partial (1/2) |  |
| F01 | Soft sand | F | Must | 6 | 1 | 5 | 6 | 30 | partial (1/6) |  |
| F02 | Sand over rock | F | Must | 6 | 1 | 5 | 6 | 30 | partial (1/6) |  |
| F04 | Dusty stone floor | F | Must | 6 | 1 | 5 | 6 | 30 | partial (1/6) |  |
| F06 | The stone bridge | F | Must | 5 | 1 | 4 | 7 | 28 | partial (1/5) |  |
| F10 | Pushing up through flowing sand | F | Must | 4 | 1 | 3 | 11 | 33 | partial (1/4) |  |
| H02 | Pry bar into the belt loop | H | Must | 2 | 0 | 2 | 8 | 16 | partial (1/2) |  |
| H03 | Pry bar out of the belt loop | H | Must | 2 | 0 | 2 | 8 | 16 | partial (1/2) |  |
| H04 | Pry bar through air | H | Must | 4 | 1 | 3 | 6 | 18 | partial (1/4) |  |
| H05 | Pry bar on stone | H | Must | 4 | 1 | 3 | 7 | 21 | partial (1/4) |  |
| H06 | Pry bar on wood | H | Must | 3 | 0 | 3 | 7 | 21 | partial (1/3) |  |
| H08 | Pry bar into the scorpion | H | Must | 4 | 1 | 3 | 8 | 24 | partial (1/4) |  |
| H09 | Crate lid levered up | H | Must | 2 | 1 | 1 | 17 | 17 | partial (1/2) |  |
| H11 | Chest lid thrown back | H | Must | 1 | 0 | 1 | 17 | 17 | present (1/1) |  |
| H12 | Pry bar dropped on sand | H | Must | 2 | 0 | 2 | 7 | 14 | partial (1/2) |  |
| H13 | Pry bar dropped on stone | H | Must | 2 | 1 | 1 | 11 | 11 | partial (1/2) |  |
| H15 | Torch catches at the camp lamp | H | Must | 2 | 1 | 1 | 17 | 17 | partial (1/2) |  |
| H16 | Torch moved through air | H | Must | 4 | 1 | 3 | 11 | 33 | partial (1/4) |  |
| H17 | Wall torch lit | H | Must | 3 | 1 | 2 | 17 | 34 | partial (1/3) |  |
| H19 | Torch set into a wall holder | H | Must | 2 | 1 | 1 | 9 | 9 | partial (1/2) |  |
| H20 | Torch taken out of the holder | H | Must | 2 | 0 | 2 | 9 | 18 | partial (1/2) |  |
| H21 | Torch dropped on stone | H | Must | 2 | 0 | 2 | 11 | 22 | partial (1/2) |  |
| H22 | Torch dropped on sand | H | Must | 1 | 0 | 1 | 9 | 9 | present (1/1) |  |
| H24 | Flame thrust at the scorpion | H | Must | 2 | 0 | 2 | 17 | 34 | partial (1/2) |  |
| H26 | Brush on stone | H | Must | 4 | 1 | 3 | 11 | 33 | partial (1/4) |  |
| P01 | Map unrolled and handled | P | Must | 2 | 1 | 1 | 13 | 13 | partial (1/2) |  |
| P07 | Pot picked up | P | Must | 2 | 1 | 1 | 7 | 7 | partial (1/2) |  |
| P09 | Pot smashes on stone | P | Must | 5 | 0 | 5 | 17 | 85 | partial (1/5) | Model-test v3 take kept in LEDGER.csv |
| P10 | Pot broken by the pry bar | P | Must | 3 | 1 | 2 | 13 | 26 | partial (1/3) |  |
| P16 | Handful of coins picked up | P | Must | 2 | 0 | 2 | 9 | 18 | partial (1/2) |  |
| P17 | Coins poured or dropped | P | Must | 3 | 1 | 2 | 11 | 22 | partial (1/3) |  |
| P18 | One coin on stone | P | Must | 3 | 1 | 2 | 13 | 26 | partial (1/3) |  |
| P24 | Key lifted from the pedestal | P | Must | 1 | 0 | 1 | 9 | 9 | present (1/1) |  |
| P29 | Into the satchel | P | Must | 2 | 0 | 2 | 8 | 16 | partial (1/2) |  |
| M02 | Sun disc turning | M | Must | 1 | 0 | 1 | 44 | 44 | present (1/1) |  |
| M03 | Lock lets go | M | Must | 1 | 0 | 1 | 22 | 22 | present (1/1) |  |
| M08 | Trap stone sinks | M | Must | 1 | 0 | 1 | 11 | 11 | present (1/1) |  |
| M09 | Darts fire | M | Must | 2 | 1 | 1 | 17 | 17 | partial (1/2) |  |
| M10 | Darts hit the far wall and fall | M | Must | 2 | 0 | 2 | 11 | 22 | partial (1/2) |  |
| M11 | Bronze mirror turns on its stand | M | Must | 3 | 0 | 3 | 22 | 66 | partial (1/3) |  |
| M12 | Mirror settles into place | M | Must | 2 | 0 | 2 | 9 | 18 | partial (1/2) |  |
| M13 | Door seam cracks open | M | Must | 1 | 0 | 1 | 22 | 22 | present (1/1) |  |
| M14 | Sealed door opens | M | Must | 1 | 0 | 1 | 55 | 55 | present (1/1) |  |
| M15 | Chain hauled | M | Must | 3 | 1 | 2 | 22 | 44 | partial (1/3) |  |
| M16 | Bridge swinging in | M | Must | 1 | 0 | 1 | 55 | 55 | present (1/1) |  |
| M17 | Bridge locks | M | Must | 1 | 0 | 1 | 28 | 28 | present (1/1) |  |
| M18 | Blade swings past | M | Must | 5 | 1 | 4 | 17 | 68 | partial (1/5) |  |
| M21 | Pedestal sinks | M | Must | 1 | 0 | 1 | 11 | 11 | present (1/1) |  |
| M22 | Doors drop | M | Must | 2 | 1 | 1 | 22 | 22 | partial (1/2) |  |
| M23 | Ceiling starts | M | Must | 1 | 0 | 1 | 22 | 22 | present (1/1) |  |
| M25 | Mechanism strains and stops | M | Must | 1 | 0 | 1 | 33 | 33 | present (1/1) |  |
| M26 | Far door lifts | M | Must | 1 | 0 | 1 | 44 | 44 | present (1/1) |  |
| M28 | Oil catches | M | Must | 2 | 1 | 1 | 22 | 22 | partial (1/2) |  |
| M29 | Key into the lock | M | Must | 1 | 0 | 1 | 11 | 11 | present (1/1) |  |
| M30 | Key turns | M | Must | 1 | 0 | 1 | 22 | 22 | present (1/1) |  |
| M31 | Lock opens | M | Must | 1 | 0 | 1 | 17 | 17 | present (1/1) |  |
| M32 | Lid pushed | M | Must | 3 | 1 | 2 | 28 | 56 | partial (1/3) |  |
| M35 | Pry bar pulled free of the gears | M | Must | 1 | 0 | 1 | 11 | 11 | present (1/1) |  |
| M36 | Lid comes to rest | M | Must | 1 | 0 | 1 | 22 | 22 | present (1/1) |  |
| E01 | The chamber answers | E | Must | 1 | 0 | 1 | 33 | 33 | present (1/1) |  |
| E02 | Shudder | E | Must | 3 | 1 | 2 | 33 | 66 | partial (1/3) |  |
| E03 | Sand bursts through a seam | E | Must | 3 | 1 | 2 | 33 | 66 | partial (1/3) |  |
| E04 | Cracks run up the wall | E | Must | 3 | 0 | 3 | 22 | 66 | partial (1/3) |  |
| E05 | Block falls and breaks on the floor | E | Must | 4 | 1 | 3 | 28 | 84 | partial (1/4) |  |
| E06 | Ceiling slab comes down | E | Must | 2 | 0 | 2 | 44 | 88 | partial (1/2) |  |
| E07 | A gold king topples | E | Must | 3 | 1 | 2 | 39 | 78 | partial (1/3) |  |
| E08 | Bridge breaks | E | Must | 1 | 0 | 1 | 55 | 55 | present (1/1) |  |
| E09 | Blades fall | E | Must | 2 | 0 | 2 | 44 | 88 | partial (1/2) |  |
| E10 | Column falls | E | Must | 2 | 1 | 1 | 55 | 55 | partial (1/2) |  |
| E11 | Column drum hits the floor | E | Must | 3 | 0 | 3 | 28 | 84 | partial (1/3) |  |
| E13 | Tomb front collapses | E | Must | 2 | 1 | 1 | 88 | 88 | partial (1/2) |  |
| E14 | Sand slides over the rubble and settles | E | Must | 1 | 0 | 1 | 55 | 55 | present (1/1) |  |
| U01 | Pick-up message appears | U | Must | 2 | 0 | 2 | 6 | 12 | missing (0/2) | Intentionally silent in world (floating words; no sound) |
| U03 | Set-back, struck | U | Must | 2 | 1 | 1 | 17 | 17 | partial (1/2) |  |
| U05 | Set-back, fall | U | Must | 1 | 0 | 1 | 17 | 17 | present (1/1) |  |

## Row 4 — Should then Could

| Cue | Name | Sec | Priority | Planned files | Row 1 bought | Waiting files | Credits each | Waiting credits | Pack status | Notes |
|---|---|---|---|---:|---:|---:|---:|---:|---|---|
| L02 | Sand thrown against canvas or rock | L | Should | 3 | 0 | 3 | 22 | 66 | missing (0/3) |  |
| L03 | Canvas snaps in a gust | L | Should | 3 | 0 | 3 | 11 | 33 | missing (0/3) |  |
| L04 | Tent ropes and poles creak | L | Could | 2 | 0 | 2 | 17 | 34 | missing (0/2) |  |
| L05 | Pebbles and sand run down the canyon wall | L | Should | 3 | 1 | 2 | 17 | 34 | partial (1/3) |  |
| L06 | Bird of prey cries far overhead | L | Could | 2 | 1 | 1 | 22 | 22 | partial (1/2) |  |
| L07 | Flies | L | Could | 2 | 0 | 2 | 17 | 34 | missing (0/2) |  |
| L08 | Flame pops and spits | L | Should | 4 | 1 | 3 | 8 | 24 | partial (1/4) |  |
| L10 | The tomb settles | L | Should | 3 | 1 | 2 | 22 | 44 | partial (1/3) |  |
| L11 | Draught through a crack | L | Could | 2 | 0 | 2 | 33 | 66 | missing (0/2) |  |
| L12 | Grit falls from the ceiling | L | Should | 3 | 0 | 3 | 11 | 33 | missing (0/3) |  |
| L13 | Jackal, far off | L | Could | 1 | 0 | 1 | 44 | 44 | missing (0/1) |  |
| C02 | Scarab beetles scatter | C | Should | 2 | 0 | 2 | 17 | 34 | partial (1/2) |  |
| C06 | Scorpion at rest | C | Should | 3 | 0 | 3 | 22 | 66 | partial (1/3) |  |
| C13 | Last twitches | C | Could | 1 | 0 | 1 | 17 | 17 | present (1/1) |  |
| F03 | Wooden boards | F | Should | 5 | 1 | 4 | 6 | 24 | partial (1/5) |  |
| F05 | Stone with a layer of sand | F | Should | 5 | 0 | 5 | 6 | 30 | partial (1/5) |  |
| F07 | Coins and treasure underfoot | F | Should | 4 | 1 | 3 | 7 | 21 | partial (1/4) |  |
| F08 | Broken pottery underfoot | F | Could | 4 | 0 | 4 | 7 | 28 | missing (0/4) |  |
| F09 | Running on stone | F | Should | 5 | 0 | 5 | 6 | 30 | partial (1/5) |  |
| F11 | Clothes and kit | F | Should | 4 | 0 | 4 | 11 | 44 | missing (0/4) |  |
| H07 | Pry bar on gold or bronze | H | Should | 3 | 1 | 2 | 9 | 18 | partial (1/3) |  |
| H14 | Pry bar picked up | H | Should | 2 | 0 | 2 | 6 | 12 | partial (1/2) |  |
| H23 | Torch picked up | H | Should | 2 | 0 | 2 | 6 | 12 | partial (1/2) |  |
| H25 | Torch snuffed by sand | H | Should | 2 | 0 | 2 | 11 | 22 | missing (0/2) |  |
| H27 | Brush on a painted wall | H | Should | 3 | 0 | 3 | 11 | 33 | missing (0/3) |  |
| H28 | Swept sand runs away | H | Should | 2 | 0 | 2 | 17 | 34 | missing (0/2) |  |
| H29 | Brush taken from the belt and put back | H | Could | 2 | 0 | 2 | 6 | 12 | missing (0/2) |  |
| H30 | Brush dropped on stone | H | Could | 2 | 0 | 2 | 6 | 12 | missing (0/2) |  |
| P02 | Map picked up or put down | P | Should | 2 | 0 | 2 | 9 | 18 | partial (1/2) |  |
| P03 | Packing straw | P | Should | 2 | 0 | 2 | 11 | 22 | missing (0/2) |  |
| P05 | Sun disc knocks | P | Should | 2 | 0 | 2 | 9 | 18 | missing (0/2) |  |
| P06 | Bronze dropped on stone | P | Should | 2 | 0 | 2 | 13 | 26 | missing (0/2) |  |
| P08 | Pot set down | P | Should | 2 | 0 | 2 | 6 | 12 | missing (0/2) |  |
| P11 | Shards scatter and settle | P | Should | 3 | 1 | 2 | 11 | 22 | partial (1/3) |  |
| P12 | Big storage jar breaks | P | Should | 2 | 1 | 1 | 22 | 22 | partial (1/2) |  |
| P13 | Pot tips over and rolls | P | Should | 2 | 0 | 2 | 17 | 34 | missing (0/2) |  |
| P14 | Pot lands on sand | P | Should | 2 | 0 | 2 | 7 | 14 | missing (0/2) |  |
| P15 | Jar lid lifted | P | Could | 2 | 0 | 2 | 7 | 14 | missing (0/2) |  |
| P19 | Gold scorpion jewel lifted from the coins | P | Should | 1 | 0 | 1 | 8 | 8 | present (1/1) |  |
| P20 | Gold cup or ornament picked up | P | Should | 2 | 0 | 2 | 7 | 14 | missing (0/2) |  |
| P21 | Gold object dropped on stone | P | Should | 2 | 0 | 2 | 11 | 22 | missing (0/2) |  |
| P22 | Hand through heaped treasure | P | Should | 3 | 0 | 3 | 11 | 33 | missing (0/3) |  |
| P23 | Treasure pile slides | P | Should | 2 | 0 | 2 | 22 | 44 | missing (0/2) |  |
| P26 | Mask set down on stone | P | Should | 2 | 0 | 2 | 9 | 18 | partial (1/2) |  |
| P27 | Mask dropped on stone | P | Should | 1 | 0 | 1 | 13 | 13 | present (1/1) |  |
| P28 | Metal dropped on sand | P | Should | 2 | 0 | 2 | 7 | 14 | missing (0/2) |  |
| M07 | The tomb breathes out | M | Should | 1 | 0 | 1 | 33 | 33 | present (1/1) |  |
| M19 | Blade chains groan | M | Should | 3 | 0 | 3 | 13 | 39 | partial (1/3) |  |
| M20 | Grit falls into the shaft | M | Should | 2 | 0 | 2 | 33 | 66 | partial (1/2) |  |
| M27 | Ceiling winds back up | M | Should | 1 | 0 | 1 | 44 | 44 | present (1/1) |  |
| M34 | Old air and dust lift out of the sarcophagus | M | Should | 1 | 0 | 1 | 22 | 22 | present (1/1) |  |
| E12 | Small debris patters down | E | Should | 3 | 0 | 3 | 17 | 51 | partial (1/3) |  |
| E15 | Last pebbles | E | Should | 1 | 0 | 1 | 33 | 33 | present (1/1) |  |
| E16 | Sand settles to stillness | E | Should | 1 | 0 | 1 | 44 | 44 | present (1/1) |  |
| U02 | Message clears | U | Should | 1 | 0 | 1 | 6 | 6 | missing (0/1) | Intentionally silent in world (floating words; no sound) |

## Row 5 — Remakes after the whole first pass

- Budget (`sound/cues.json` `totals.retake_credits` / `config/showcase.json` `elevenlabs.list.retakeCredits`): **3,064 credits** reserved for remaking any take from Rows 2–4 that fails a no-ears check (`kit/12-SOUND.md` section 6), run only after the whole first pass is complete.
