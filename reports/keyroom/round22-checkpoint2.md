# Key room look, round 22, checkpoint 2 (03:55 MT, Dec 6)

**Cause found (MEASURED): state-dependent, in the gallery, not in the doorway material.**

Each gold king near the view mirrors a picture of the room taken where it stands, with the other kings in it. Those pictures are taken in the order the kings' files arrived: `goldTargets` in `src/world/gallery/lighting.ts`, filled by `registerGoldTarget` as each `loadSingleKing` (`src/world/gallery/kings/loader.ts`) finishes. Under suite load that order changes, then stays for the engine's life.

Proof, one engine alone, baseline code:
- usual order king7, king6, king2, king3, king8, king_left1: frame `6fca6cff`;
- king7's eight files held back 6 s: king7 taken last; frame differs in 122 pixels, one step each; a second still equals the first;
- king2's held back: 53 pixels.

Pixels named by code (ray from the `gallery.look` camera, nothing drawn):
- trial suite run 2 (FAIL, 35 pixels, x 110 to 122): on `king7`, 5.3 to 5.9 m;
- baseline's pixel 91,21: `arch_pillar`, 10.75 m;
- trial against baseline, 9 pixels: `king7`, `king_left1`, `king6`. The kings mirror the doorway wall behind the camera; that is the material itself, not a fault.

**Question, no wait**: the fix (take the pictures in a fixed order) lies in `src/world/gallery/`, outside my folder. I change no line there on any branch unless you say so; I test it uncommitted and will give the lines in the closing report.

**Not reached yet**: wall read on against off; fixed order tested; return trip, carried torch.

