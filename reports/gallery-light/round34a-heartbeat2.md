Round 34A heartbeat 2 (22:00 Boise) — in work; rows stay stand-in.

Heads: recipe `57078fe4` (branch `agent/gallery-lighting-r34a`) = main `a4281dcf` + one commit; camera `da291807`. Escape join is local only (main `a4281dcf` + `agent/still-fresh` `bde4524f`), not pushed.

Escape note, reproduced before any change:
- MEASURED (`escape.s12.fit`, 1360x765 film, join): top quarter L* 0.13 (99.7% under 20; audit 0.20), second 6.29, third 25.98, bottom 54.62, whole 21.8. S12 key top quarter 31.6.
- MEASURED: by eye and by number all the gallery's stone is black there (walls, shafts, beams, ceiling), even beside burning fires.
- MEASURED (state read by code): the gallery's light state in that view equals `gallery.look`'s — 16 sheets present, sum clean, bounce 1, gain 1.728.
- MEASURED (switch probe, 320x180, top-quarter luma): as is 0.07; six fires 0.07; no haze 0.07; no carried light 0.07; escape unit off 54.98.
- So the black follows the escape unit being active, not the ceiling bounce near z=-77 or the upper shade alone. Which part of that unit (its two lights or its meshes): UNKNOWN, probe running.
- STATED: nothing changed for it yet; the decision follows that probe.

Recipe: unchanged since heartbeat 1. 2720 before, after and unmarked pair are drawn (sha256 in heartbeat 1's files); proof branch for 34A not yet pushed; gates not yet run.

Corner mark: note sent to `/root/gallery_bay1_blender_builder`; UNKNOWN whether that is the floor owner's path.

The far end stays black; the sand fall stays thin.

No paid call. No blocked-turn notice. Nothing published.
