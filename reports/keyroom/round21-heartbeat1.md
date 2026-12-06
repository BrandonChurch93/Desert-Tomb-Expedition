# Key room look, round 21, heartbeat 1 (01:52 MT, Dec 6)

R20 closed first (final mailed 01:36 MT, `4c6f2e88`).

**Branches (pushed, ls-remote equal)**
- `agent/keyroom-look` code = `8a8b75cd62b307a0da5f62acf77792a8be7728b3` (this report is the commit after)
- `agent/keyroom-integ-r21` = `fd455a75dd852c4fbf672a28aac89ef8d637a163` (look + main `7d39eb28`; `keyroom/index.ts` is the look's)
- `agent/keyroom-look-proofs-r21` = `f1a913f4cedd82bdf45c1aade61750ff07cb757a`

**Baseline, two fixes in my folder (each its own commit)**
- `ab81608c`: the look hid main's installed carved exit and drew its own slab 0.098 m before it (MEASURED by code). Now the installed exit is the door seen.
- `8a8b75cd`: the installed exit then drew white at the shut door (far torch 0.6 m off, no room shade on its stone). It now takes the room's stone shade; `exitSlab.ts` and the loader untouched. Proof: `merge-as-it-stood-7ced0e1b/` (2720x1530) against `working-half-size-fd455a75/`.

**The washout's cause (MEASURED by reading, corrects R20)**
The white doorway side is not `keyroom_walls_sandstone` (hidden in the built scene; my R20 ray ran without the model). It is my own `keyroom_far_wall_gallery_face`: its doorway reveals carry the pale gallery block stone, unshaded, and the far wall torch lights the right reveal through solid wall.

**Next**: full-size baseline walk both directions (return pass found at ticks 22012 to 22050), then the bounded reveal trial.

**Not reached**: trial, gates. Main moved to `b0327d11`; comparison stays on `7d39eb28` as briefed.

Typecheck 0, build 0. Carried torch: engine's `setHandsMounted`, torch untouched. Deleted 77 old attachment copies in `out/work/send/` (313 MB, list kept) for disk.
