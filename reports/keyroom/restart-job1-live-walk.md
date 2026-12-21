# Job 1 finished: live walk from Dig Camp through the key room

Proof: Node walks with the visitor's inputs only (move, look, press, drop), no seeded state. The scene is not drawn; no browser run. Proofs: `agent/keyroom-play-proofs-r34` `0d9b8b9c`. No source edits.

Works (all MEASURED):
- Dig Camp to the far ledge: 9912 ticks, 0 set-backs.
- Take key: both slabs shut in 1.0 s and stop the walker. Jam: slabs up in 3.0 s, pry bar back in hand. Out to the gallery, and back.
- No jam: ceiling set-back at 20.0 s to [0, -3.5, -65]; room reset, key on the pedestal; second try passes.
- On to the mask, then the escape: through the key room in 2.85 s, 0 set-backs. Standing there: sand set-back at 18.6 s.

Not working: 2.
1. The two wall torches cannot be lit (as reported).
2. Small scorpions scattering in the key room: no code found.

Defects: 1, not play-blocking. The key can be taken from outside the room (reach 3.2 m; taken at z -64.99, the set-back point). The slabs shut the visitor out, the ceiling sets him back to the same spot, and a press there repeats it.

Correction: bridge far bowls do light, with the basin.

Outside my area: the ramp dart stone never fires in live play; ramp brazier, ramp torches and gallery torches have no press.

Next: job 2, with the key taken only from inside. Both touch shared `src/walk/live-step.ts`.
