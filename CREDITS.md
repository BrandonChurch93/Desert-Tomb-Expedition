# Credits

Project: Desert Tomb Expedition.

## Build-time human base mesh (MakeHuman / MPFB, CC0 1.0 Universal assets)

- MPFB (MakeHuman Plugin For Blender) v2.0.18 by the MakeHuman Team (https://github.com/makehumancommunity/mpfb2/releases/tag/v2.0.18; terms: https://github.com/makehumancommunity/mpfb2/blob/master/LICENSE.md) — bundled human base mesh, targets, and rigs released under CC0 1.0 Universal (source code GPLv3, build-time only, never shipped; external MakeHuman asset packs used: none). Installed locally via `pipeline/install_mpfb.sh` (pinned sha256 `2909fdf3de140d7ba13b024f3316e8c9862b312d80b39469dfeaba25af30d1c8`).

## Outside surface sets (Poly Haven, CC0)

- Large Sandstone Blocks 01 by Rob Tuytel — Poly Haven (https://polyhaven.com/a/large_sandstone_blocks_01), CC0.
- Old Sandstone 02 by Dimitrios Savva — Poly Haven (https://polyhaven.com/a/old_sandstone_02), CC0.
- Blue Plaster Weathered by Amal Kumar — Poly Haven (https://polyhaven.com/a/blue_plaster_weathered), CC0.
- Coast Sand 01 by Rob Tuytel — Poly Haven (https://polyhaven.com/a/coast_sand_01), CC0.
- Metal Plate 02 by Rob Tuytel — Poly Haven (https://polyhaven.com/a/metal_plate_02), CC0.
- Green Metal Rust by Rob Tuytel — Poly Haven (https://polyhaven.com/a/green_metal_rust), CC0.

## Generated surface sheets (AI-generated, `generate_image`)

- `pipeline/blender/look/generated/king_left1_chevron_inlay_gen.png` — AI-generated via Perplexity Computer `generate_image` (model `nano_banana_pro`, Google), Dec 3, 2026.
- `pipeline/blender/look/generated/pillar_left2_painted_bands_gen.png` — AI-generated via Perplexity Computer `generate_image` (model `nano_banana_pro`, Google), Dec 3, 2026.
- `pipeline/blender/look/generated/wall_left_bay1_painting_gen.png` — AI-generated via Perplexity Computer `generate_image` (model `nano_banana_pro`, Google), Dec 3, 2026.

## Sound effects (ElevenLabs)

- ElevenLabs Sound Effects (`eleven_text_to_sound_v3`, plus model-test clips on `eleven_text_to_sound_v2` and a bracket check on `eleven_v4`) — ElevenLabs (https://elevenlabs.io/; terms: https://elevenlabs.io/creative-terms, Exhibit 4 Sound Effects).
- Row 1 Sound Test & model test (Dec 2–3, 2026): 87 ledger rows (86 charged, 1 failed HTTP 400 at 0 credits) totalling 2,085 of 3,000 first-cap credits spent (`audio/LEDGER.csv`), covering 70 unique cues (67 `elevenlabs.soundTest.cues` + 3 `elevenlabs.modelTest` cues `A07`, `C07`, `P09`). Source WAV takes and grouped MP3 packs (`audio/packs.json`: 147 cues across 4 multi-sound packs, 5,892,176 B) live in the private sound repository (`Desert-Tomb-Expedition-Sound`).
- Sound buying paused per Addendum 008 (Dec 3, 2026, 2:46 PM MT); Rows 2–5 remain unbought (11,102 credits on the Row 1 baseline; 10,940 net crediting the 3 `v3` model-test keeps and excluding intentionally silent `U01`/`U02`; see `audio/WAITING-ROWS.md`), and Row 6 samplers await Rows 2–5 completion. No music generated (`musicGenerated: false`); no voice shipped (`voice: none`).

