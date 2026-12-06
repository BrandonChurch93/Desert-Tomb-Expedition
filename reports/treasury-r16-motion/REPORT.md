# Treasury R16 — Playable Moving Entry, Turn Around Nearer Vessel, and Cloth-to-Vessel Fit Check

**Status:** Checkpoint 1 (in progress — unmodified `rough` complete; unmodified `film` rendering).
**Branch:** `agent/treasury-r16-motion` (branched from `origin/main` `a13227165459a3e187de5f51d02cf708880aa9ed`).
**Preserved R15 branches:** `agent/treasury-r15-jars-code` (`11690b1a`) and `agent/treasury-r15-jars-proofs` (`cd64d6f2`) untouched.

## Playable Moving Path (Identical Across All Captures)
- 192 continuous frames at native speed (`24 fps`, `8.0 s` silent H.264 MP4, `1280x720`, `2.5` 60 Hz simulation ticks/frame) starting from actual Area 4a doorway entry (`tick 9246`, `[5.386, -1.90, -39.758]`) under the live carried torch and current room sconce.
- Smoothly approaches and turns around the nearer earthenware vessel (`amphora_fg` at `[8.894, -3.05, -38.575]`, radius `0.275`, height `0.90`, floor `-3.50`, rim `-2.60`) along the real walkable floor before turning back toward the room center and hero chest.
- Matched unmarked stills extracted from exact frames (`0` entry, `56` approach, `96` turn_west, `136` turn_near_rim, `184` turn_away) plus `s05`, `chest_empty` (return control after jewel pickup), and `hall_control` (`pillars.s04`).

## Checkpoint 1 Deliverables
- `media/base_rough/`: unmodified `origin/main` (`a1322716`) `rough` uncut silent 24 fps MP4 (`r16_base_rough_motion_24fps_silent.mp4`), 8 unmarked stills, and `r16_base_rough_manifest.json`.
- Next: finish unmodified `film`, apply R15 combined (`11690b1a`), capture R15 combined motion + stills at `rough` and `film`, run code + visual cloth-to-vessel contact audit, and fix only the cloth-to-vessel fit if floating or cut-through occurs (retaining a rejected example).
