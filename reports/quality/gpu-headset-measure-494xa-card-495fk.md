# Job 494xa, order 495fk: the "before" set on a rented card (NOT SUBMITTED, a measurement record)

Written 12:12 AM MST Sat Dec 26, 2026 by gpu_headset_measurer. Measure only: nothing in the game was changed.
This is a software headset session on a rented card, not a physical Quest. Real Quest 3: UNKNOWN.
Labels: MEASURED (I ran it and read the number), STATED (someone else's figure, or my estimate), UNKNOWN.

## The card (STATED by the lead in order 495fk, checked where marked)

- Pod fzf1pjp84h8lnw, one NVIDIA RTX 2000 Ada Generation, 16,380 MiB, driver 595.112.13 (MEASURED with nvidia-smi on the card), Ubuntu 22.04.5, container hostname 8f305029eb82 (MEASURED), listed $0.24 an hour (STATED).
- Host key matched the pinned key SHA256:Ou9W4AHpjEffHuXGn+Ux2WvbqFzh2AHXmiQz17n0U3c on every connection (MEASURED; StrictHostKeyChecking yes).
- Nothing but the job's files went on the card: no git, no key, no token, no provider API call.

## What ran (all MEASURED, Mountain Time)

| step | time | result |
|---|---|---|
| carry (tar file by redirect) | 11:40:10–11:41:37 PM Dec 25 | 20,123 files, 1,180 MB + browser 414 MB, 87 s |
| setup (tools/measure-494xa/card-setup-495fi.sh) | 11:42:15–11:42:52 PM | exit 0, 37 s; Node v20.20.2; Chrome for Testing 159.0.8154.6; libEGL_nvidia present |
| ONE proof frame, Tomb Front tick 3051 | 11:43:32–11:44:12 PM | exit 0, 40.1 s, frame viewed: a real lit picture |
| 14 stills of the 13 areas, two halves side by side | 11:44:32–11:49:33 PM | 14 of 14 exit 0, 301 s |
| motion frames, one row after another | 11:49:34 PM–12:01:43 AM | 4 of 4 exit 0, 660 frames, 729 s |
| gate walk, tracked hands (23 steps, 320x180) | 12:01:44–12:05:52 AM | exit 0, 23 of 23 PASS, completed=true, setBacks 0, 248 s |
| gate walk, controllers (23 steps, 320x180) | 12:05:52–12:07:34 AM | exit 0, 23 of 23 PASS, completed=true, setBacks 0, 100 s |

Source: merge 162, 2189e1751651b7c38acc944dcd3deeae24d67acf, page code 2d9e0678f4967f40b68fb94de0cf562e0615a7e6ab5b3e5aa2d3c32a7899aa60, film detail 1920x1080, 30 frames a second.
Renderer in every record and both walk logs: `ANGLE (NVIDIA Corporation, NVIDIA RTX 2000 Ada Generation/PCIe/SSE2, OpenGL ES 3.2)`.
Walk driver: tools/emulator-full-playthrough-494tc.mjs, sha256 07f1897ed527d91851ededce27bf804393d481e9f7e82e84d801bd480259a47f, run through tools/measure-494xa/run-with-probe.mjs with DTE_DRAW=gl-egl.

## Rows (MEASURED; from each record.json)

| set | row | frames | first frame s | median s after first | min | max | whole run s | page errors | game state at start |
|---|---|---|---|---|---|---|---|---|---|
| stills | S01-0-2 | 1 | 22.811 |  |  |  | 41.807 | 0 | camp_arrival |
| stills | S02-3051-2 | 1 | 12.785 |  |  |  | 23.849 | 0 | front_canyon_entry |
| stills | S03-5584-2 | 1 | 16.427 |  |  |  | 29.618 | 0 | ramp_top |
| stills | S04-7560-2 | 1 | 9.74 |  |  |  | 23.457 | 0 | ramp_past_trap |
| stills | S05-10000-2 | 1 | 12.797 |  |  |  | 28.055 | 0 | treasury_chest_opened |
| stills | S06-14298-2 | 1 | 20.461 |  |  |  | 40.575 | 0 | bridge_lit |
| stills | S07-16200-2 | 1 | 10.252 |  |  |  | 31.821 | 0 | keyroom_trap_active |
| stills | S08-16581-2 | 1 | 18.437 |  |  |  | 44.42 | 0 | gallery_entry |
| stills | S09-18573-2 | 1 | 8.628 |  |  |  | 32.135 | 0 | gallery_approaching |
| stills | S10-19383-2 | 1 | 8.877 |  |  |  | 33.015 | 0 | gallery_scorpion_defeated |
| stills | S11-20510-2 | 1 | 9.164 |  |  |  | 34.628 | 0 | burial_unlocked |
| stills | S12-21216-2 | 1 | 20.954 |  |  |  | 47.294 | 0 | escape_gallery_start |
| stills | S13a-23844-2 | 1 | 15.642 |  |  |  | 50.231 | 0 | escape_ramp_run |
| stills | S13b-24174-2 | 1 | 11.631 |  |  |  | 47.53 | 0 | escape_tomb_front |
| pieces | S02-3051-360 | 180 | 8.691 | 0.856 | 0.73 | 0.984 | 171.313 | 0 | front_canyon_entry |
| pieces | S05-10000-240 | 120 | 10 | 0.863 | 0.724 | 0.965 | 126.301 | 0 | treasury_chest_opened |
| pieces | S13a-23654-360 | 180 | 28.921 | 1.016 | 0.777 | 1.187 | 235.146 | 0 | escape_ramp_run |
| pieces | S13b-24174-360 | 180 | 8.849 | 0.796 | 0.693 | 0.961 | 183.665 | 0 | escape_tomb_front |

All 656 motion frames after each row's first: median 0.849 s, mean 0.870 s, range 0.693–1.187 s.
The T4 on Dec 24 (MEASURED then): 0.98–1.27 s a frame at the same detail, first frame 10–27 s, card memory at most 2,403 MiB.

Walk frame times in the page (MEASURED, 320x180): tracked hands 11,914 frames, median 15.9 ms, 95th 40.5 ms, worst 5,198.2 ms; controllers 4,871 frames, median 16.7 ms, 95th 37.4 ms, worst 623 ms.

## Card memory (MEASURED, nvidia-smi every 2 s, 751 readings 11:42:15 PM–12:07:49 AM)

- Peak 4,555 MiB of 16,380 at 11:47:48 PM, with two still recorders side by side.
- One recorder alone (motion frames): at most 2,845 MiB.
- Gate walks: at most 1,868 MiB.

## Files (on my machine only, git-ignored; nothing published)

`out/work/494xa/fi495/card/`: 736 files, 1,265 MB. proof 4 files, stills 43 (27 MB), pieces 669 (1,236 MB), walks 4, logs 15.
Each stage's sha256 list was made on the card and matched after the copy (0 not matching in all five lists).
The whole list is beside this file: `gpu-headset-measure-494xa-card-495fk.sha256` (736 lines).

## What is mine to flag

- STATED (my assumption): the still ticks for S05 (10000) and S07 (16200). The game state each still started in is in the table, so a wrong tick can be seen.
- Two stills ran side by side, so the still times are not clean per-frame figures. The motion rows ran alone.
- Brightness of every still and of the first, middle and last frame of each motion row was read by number (none blank). Viewed by eye: the proof frame, S10 and S13a only.
- Lesson kept in the tools: send a tar FILE to the card by redirect; piping tar into ssh was slow or broke.
- STATED (my estimate): an "after" set is about 23 minutes after an 87 s carry and a 37 s setup.
