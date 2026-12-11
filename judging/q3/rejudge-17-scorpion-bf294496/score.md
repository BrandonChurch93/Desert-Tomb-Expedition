# Re-Judge 17 — Scorpion (`quality3/scorpion`)

- **Date (MT):** Dec 11, 2026, 1:34 AM MT
- **Branch:** `quality3/scorpion`
- **Commit (MEASURED):** `bf29449609c4e67851b0d1e6d4a4b2780469990b`
- **Baseline (`242c116b`):** `3.5 / 10`
- **Previous re-judge (`1dd1011d`):** `5.2 / 10`
- **New score:** `6.0 / 10` (`+2.5` vs baseline, `+0.8` vs previous)
- **Console errors (MEASURED):** `0`
- **Stand-ins count (MEASURED):** `0`
- **Scope check (MEASURED):** Clean — `src/creatures/scorpion*` and `public/assets/creatures/scorpion/*` only.

## Draw Calls & Triangles (MEASURED; -24 tris vs prior `1dd1011d`, baseline `242c116b` UNKNOWN)
- `scorpion-ref-rough` (rough): `169` draw calls, `408,056` triangles
- `scorpion-fwd-rough` (rough): `158` draw calls, `408,034` triangles
- `scorpion-side-rough` (rough): `116` draw calls, `288,830` triangles
- `scorpion-ref-film` (film): `169` draw calls, `408,056` triangles
*(Counts include full Gallery Hall + 8 Kings + Scorpion in view.)*

## Baseline Gaps Status
1. Crushed pure-black silhouette with zero dusty chitin specular detail, zero warm rim lighting, and zero ground shadow: **PARTLY FIXED** (readable bronze-brown chitin and ground contact shadow present; in `scorpion-ref-film` the front body and claws still read dark muddy brown rather than S09's dusty charcoal-obsidian armored plates with crisp pale crevice grit and bright rim highlights).
2. Floating low-poly black oval segments on claws, spindly legs, and missing kicked-up sand dust clouds: **PARTLY FIXED** (floating claw ovals completely removed, legs widened into a strong ~35–38° outward diagonal arachnid stance, and pincers sharpened into forked blades; however, the right-side foot tips still show pale beige/white triangular tips rather than wide billowing floor sand-dust clouds).
3. Towering stinger silhouette (Scorpion scope): **FIXED** (arched metasoma tail and venomous telson now tower prominently above the far doorway lintel; Gallery Hall's bright blue end wall and torch halos remain outside Scorpion scope).

## Three Most Visible Gaps Now
1. Dark muddy brown front chitin in `scorpion-ref-film` lacking S09's crisp dusty charcoal-obsidian armored plate contrast, fine dusty crevice grit, and bright grazing rim highlights across the carapace, pincers, and arched tail.
2. Pale beige/white triangular shading on the right-side foot tips (`scorpion-fwd-rough`, `scorpion-ref-film`) while the billowing kicked-up floor sand-dust clouds barely read against the bright tile floor.
3. Shiny, slightly smooth plastic-brown highlight patch and visible low-poly faceting on the close foreground claw in `scorpion-side-rough` (plus Gallery Hall's bright blue end wall and torch halos, which are outside Scorpion scope).

## Regressions
- None observed.
