# King 7: which earlier originals are still missing

The pass V read-only inventory at `7702998d` on `agent/king7-mpfb` supersedes the first estimate. The lead checked that the attached inventory was byte-for-byte identical to `reports/king7/passV-recovery-inventory.md` at that commit (SHA-256 `3a02d5a148837a6308d3f81afc184e34c3866c80f588c30374c7f5bfd2b2e045`).

| Question | Finding |
| --- | --- |
| What does the worker's still log account for? | 158 completed renders, with exact copies located for 105. The remaining 53 original SHA-256 values span 40 trial tags. The first estimate of 43 tags was wrong. |
| Were those stills in the lead's copies? | MEASURED: no match for any of the 53 recorded original SHA-256 values among 1,565 distinct local PNG files (5,455,523,085 bytes). This covers all PNGs in the build's work directory at scan start, plus incoming PNGs whose names identify King 7. Files sharing a device and inode were counted once. The scan was read-only. |
| Did this damage the latest delivered comparison? | MEASURED: all six retained images for the last submitted statue pass (pictures 474–479) still matched their recorded original SHA-256 values. The earlier losses are not these six pictures. |
| Which editable scenes are missing? | The builder recalls deleting 31 but did not record their names. The inventory independently lists 38 scene outputs recorded by completed build chains: 5 present and 33 missing. It does not establish that all 33 disappearances came from that cleanup. |
| Is recovery ruled out? | No. Other machines, other names outside the scanned project material, or offline copies were not exhausted. No original was recovered by this search. A newly generated scene, crop or visually similar frame is not an original recovery. |

Preserve the remaining scenes, stills, source, settings and logs. No pruning, repacking, cleanup or production rendering on the affected worker while space is inadequate. If rebuilding becomes useful, keep reconstructed outputs under separate names with their source inputs and a fresh digest; do not overwrite a survivor.
