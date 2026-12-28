# Sound Stop 2 Cue Plan and Credit Ledger (15,000-Credit Cap)

Prepared on Merge 172 (`6fe817abee4e3d975f14441145fc73731c550904`; private `Desert-Tomb-Expedition-Sound` `origin/main` @ `05dbde8c9ce6534336d1cf9d996cf1fe2f95068c`) under the `user:film-sound` budget gate.

**HARD STOP STATUS:** `0` ElevenLabs calls made in this turn. No ElevenLabs generation may run until `/root/ruling_audit_and_gate_builder` verifies this plan against the `15,000`-credit cap and Lead (`/root`) lifts the Addendum 008 hold directly. `sound/cues.json`, `world/`, `kit/PROGRESS.md`, `config/showcase.json`, and `audio/LEDGER.csv` are untouched.

## 1. Credit Ledger Reconciliation (MEASURED)

| Line | Source | Cues / Files | Credits | Running / Remaining |
|---|---|---:|---:|---:|
| Spent to date | `audio/LEDGER.csv` (87 rows: 86 charged, 1 HTTP 400 at 0 cr) | 86 charged calls | 2,085 | 2,085 spent |
| Project ElevenLabs cap | Settled cap (Dec 28, 2026; STATED) | — | 15,000 | 12,915 remaining headroom |
| Row 2 — Beds (Group A remaining) | `audio/WAITING-ROWS.md` / `sound/cues.json` | 20 cues / 21 files (19 / 20 net) | 3,586 base (3,476 net) | 5,671 base (5,561 net) |
| Row 3 — Must outside beds (M/C/E key events first, then other Must) | `audio/WAITING-ROWS.md` / `sound/cues.json` | 84 cues / 165 files (83 / 161 net) | 2,863 base (2,817 net) | 8,534 base (8,378 net) |
| Row 4 — Should then Could | `audio/WAITING-ROWS.md` / `sound/cues.json` | 55 cues / 120 files (54 / 119 net) | 1,589 base (1,583 net) | 10,123 base (9,961 net) |
| Row 5 — Retakes & remakes (after full first pass) | `sound/cues.json` `totals.retake_credits` | all failed takes (budget) | 3,064 | 13,187 base (13,025 net) |
| **Total Rows 2–5 plan** | **Unbought remainder** | **159 cues / 306 files + remakes (156 / 300 net)** | **11,102 base (10,940 net)** | **13,187 base (13,025 net) cumulative** |
| **Headroom under 15,000 cap** | **`15,000 - cumulative`** | — | — | **1,813 base (1,975 net) unused** |

Net adjustments (MEASURED from `audio/LEDGER.csv` and `audio/WAITING-ROWS.md`):
- `-144` credits already kept from model-test `v3` takes outside `elevenlabs.soundTest.cues`: `A07` (110 cr), `C07` (17 cr), `P09` (17 cr).
- `-18` credits intentionally silent in-world floating-word UI cues: `U01` (12 cr, 2 files) and `U02` (6 cr, 1 file).

## 2. Coverage of the 18 `NEEDS-REMAKE` Cues (`audio/PACK-METRICS.md`)

All 18 `NEEDS-REMAKE` cues identified in Order 495it fit inside the `11,102`-credit Rows 2–5 plan (`0` extra credits beyond `13,187` cumulative):
- **11 length-fail beds** (`A01, A02, A03, A06, A09, A10, A14, A18, A20, A21, A22`): `2,484` credits across `12` files — already included in Row 2 (`3,586` cr).
- **2 ship-WAV clip cues** (`A11` = `55` cr in Row 2; `M03` = `22` cr in Row 3): `77` credits — already included in Rows 2–3.
- **5 Row 1 `>+20 dB` turn-up fails** (`A04` 154, `F01` 6, `H18` 22, `H26` 11, `P25` 17): `210` credits — covered inside Row 5's `3,064`-credit retake budget, leaving `2,854` credits for any Rows 2–4 check or ear remakes.

## 3. Execution Order and Per-Call Guardrails (`user:film-sound`)

Once Judge approval and direct Lead authorization lift the hold:
1. **Priority order (`config/showcase.json` `elevenlabs.order`):**
   - Row 2: One take of every unkept Group A bed file (`20` files net, `3,476` cr).
   - Row 3: One take of every unkept Must file outside beds, key events in groups `M`, `C`, `E` first, then remaining Must rows in `sound/cues.json` order (`161` files net, `2,817` cr).
   - Row 4: One take of every unkept Should file, then Could file (`119` files net, `1,583` cr).
   - Row 5: Remakes of failed takes only after the entire Rows 2–4 first pass completes (`<= 3,064` cr).
   - Row 6: Free local pack rebuild, `audio/pack-digests.json` re-pin, and samplers (`0` credits).
2. **Per-call ledger & cap stop:**
   - Append each call to `audio/LEDGER.csv` (`time_mt,cue_id,file_num,model,seconds,loop,planned_credits,charged_credits,running_total,note`) before making the next call; never judge budget from shared account balance.
   - Stop immediately before any call that would push `running_total > 15,000` credits and report remaining missing cues.
   - Report `credits used / 15,000` in every status message.
3. **Boundaries & listening limits:**
   - Never edit `sound/cues.json`, `world/`, or `kit/PROGRESS.md`.
   - Keep `sfx/source/` originals untouched in `Desert-Tomb-Expedition-Sound`; re-pin `audio/pack-digests.json` in lockstep whenever packs rebuild.
   - A model cannot hear: all listening/mix quality claims stay `UNKNOWN` until Brandon listens.
