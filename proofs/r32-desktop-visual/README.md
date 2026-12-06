# Hands R32 Desktop Visual Capture Originals (Unchanged)

- Source code branch/commit: `agent/hands-r29-desktop-torch-wiring` @ `aaf7bd03465cce61b535439a440bd41868fffab6`
- Capture mode: live desktop (`?mode=live&scene=blockout`, 1280x720, SwiftShader WebGL via `vite` dev server; one render process only; zero custom camera, forced hand state, or render overrides; ordinary keyboard input only).
- Original filenames preserved unchanged.

## Original Files, Sizes, SHA-256, and Actual Contents

1. `proofs/r32-desktop-visual/r32-both-lit-carry.png`
   - Size: `585360` bytes
   - SHA-256: `c6a137bf0e28b1d6f9ae718022ee192d0e384741a91cf2b2dc9c25f0b9f3f030`
   - Actual rendered contents: unlit left torch held in left explorer hand (olive sleeve cuff, wrist, thumb, curled fingers, leather grip, wooden shaft, brass riveted collar, oil-linen head, riveted iron cage visible in lower-left foreground); right pry bar still resting on straw inside the open wooden crate at bottom-center; right hand hidden; map-table corner at lower-right edge.

2. `proofs/r32-desktop-visual/r32-right-dropped-left-lit.png`
   - Size: `584882` bytes
   - SHA-256: `39dc179455a2f3f384afee759208771f801cf624b84119b32251905bc0d0efa2`
   - Actual rendered contents: unlit left torch held in left explorer hand; right pry bar still resting on straw inside the open wooden crate at bottom-center; right hand hidden.

## Why Both Show Unlit Left Torch and Right Bar in Crate

Under SwiftShader (~2-3 FPS), fixed wall-clock key holds (`KeyW`, `ArrowRight`, `KeyE`, `KeyQ`) stepped too few simulation ticks for the walker to pick up the pry bar from the crate or reach the camp oil lamp to light the torch. Per the R32 one-render-process rule, the run was not repeated or renamed.

- Confirmed in visible pixels: unlit left-hand torch carry in live desktop camp view; pry bar resting in the open crate.
- Not confirmed in visible pixels (projected coordinates only): lit torch flame, held right-hand pry bar and right fingers, and the right-drop-while-left-lit visual transition.
