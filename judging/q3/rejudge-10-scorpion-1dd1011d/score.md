# Re-Judge 10 — Scorpion (`quality3/scorpion`)

- **Date (MT):** Dec 11, 2026, 1:09 AM MT
- **Branch:** `quality3/scorpion`
- **Commit (MEASURED):** `1dd1011dcf6fd9bfdc0bfea1ab0a3c2800811b77`
- **Baseline (`242c116b`):** `3.5 / 10`
- **New score:** `5.2 / 10` (`+1.7` vs baseline)
- **Console errors (MEASURED):** `0`
- **Stand-ins count (MEASURED):** `0`
- **Scope check (MEASURED):** Clean — all changes in `src/creatures/scorpion*` and `public/assets/creatures/scorpion/*` only.

## Draw Calls & Triangles (MEASURED; baseline `242c116b` UNKNOWN)
- `scorpion-ref-rough` (rough): `169` draw calls, `408,080` triangles
- `scorpion-fwd-rough` (rough): `158` draw calls, `408,058` triangles
- `scorpion-side-rough` (rough): `116` draw calls, `288,854` triangles
- `scorpion-ref-film` (film): `169` draw calls, `408,080` triangles
*(Counts include full Gallery Hall + 8 Kings + Scorpion in view.)*

## Baseline Gaps Status
1. Crushed pure-black silhouette with zero dusty chitin specular detail, zero warm rim lighting, and zero ground shadow (`scorpion-fwd-rough`, `scorpion-ref-film` vs `S09`/`DS S1`): **PARTLY FIXED** (pure-black silhouette lifted to readable bronze-brown chitin with specular highlights and a soft belly contact shadow; still reads slightly dark/smooth brown in `scorpion-ref-film` rather than S09's dusty charcoal-obsidian armored chitin with bright rim highlights and sandy crevice contrast).
2. Severely floating/disconnected low-poly black oval segments on claws up close (`scorpion-side-rough`) and spindly needle-legs hovering without grounded weight or kicked-up sand dust clouds: **PARTLY FIXED** (all floating black claw ovals completely removed and legs thickened; however, the legs still drop straight down with pale frosted-looking foot tips rather than billowing sandy dust clouds on the floor, and claws still read slightly blunt/mitten-like).
3. Bright blotchy electric-blue end wall / yellow doorway / white-halo torches (Gallery Hall scope) and low/short stinger silhouette (Scorpion scope): **NOT FIXED** (stinger still barely rises above the doorway lintel vs S09's towering arched tail).

## Three Most Visible Gaps Now
1. Short, modest stinger/tail silhouette that barely clears the far doorway lintel (`scorpion-ref-film`) instead of S09's huge towering arched tail and venom bulb dominating the upper center frame.
2. Stiff downward-pointing legs with pale frosted-white foot tips (reading as pale-tipped pegs rather than organic outward-splayed arachnid legs kicking up wide billowing floor sand-dust clouds) and blunt, lumpy pincer claws (`scorpion-fwd-rough`, `scorpion-ref-film`).
3. Slightly dark, smooth bronze-brown carapace finish in `scorpion-ref-film` lacking S09's crisp dusty charcoal-obsidian chitin plate contrast, fine surface grit, and strong bright rim lighting (alongside the Gallery Hall background's bright blue end wall and torch halos, which are outside Scorpion scope).

## Regressions
- None observed.
