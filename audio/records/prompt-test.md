# Prompt Test — Blind Key (Review Stop 2)

Withheld from Brandon until after Review Stop 2 (or sooner if he asks).

For each of the five cues below, Clip A is the first-pass long prompt (`prompt_influence: 0.3`, `audio/private/sfx/ship/<id>.1.wav`) and Clip B is the cause-test Stage 1 short prompt (`prompt_influence: 0.7`, `audio/private/sfx/b4-cause-test/stage1_<id>.wav`, after the free 2-channel header mend):

| Cue | Name | Clip A | Clip B |
| --- | --- | --- | --- |
| F04 | Dusty stone floor | `audio/private/sfx/ship/F04.1.wav` | `audio/private/sfx/b4-cause-test/stage1_F04.wav` |
| H05 | Pry bar on stone | `audio/private/sfx/ship/H05.1.wav` | `audio/private/sfx/b4-cause-test/stage1_H05.wav` |
| M01 | Sun disc set into the seal | `audio/private/sfx/ship/M01.1.wav` | `audio/private/sfx/b4-cause-test/stage1_M01.wav` |
| P10 | Pot broken by the pry bar | `audio/private/sfx/ship/P10.1.wav` | `audio/private/sfx/b4-cause-test/stage1_P10.wav` |
| M32 | Lid pushed | `audio/private/sfx/ship/M32.1.wav` | `audio/private/sfx/b4-cause-test/stage1_M32.wav` |

Notes:
- On screen and in the Time List, takes are labeled only `A` and `B` with no prompt details or model names; the subtitle `"The same sound, asked for in two ways."` appears once under the `Prompt Test` heading.
- Source WAVs under `audio/private/sfx/` are never modified; review-only peak normalization (`-3 dBFS`) is applied only when rendering the review videos and compilation MP3.
