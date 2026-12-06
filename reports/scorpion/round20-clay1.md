SCORPION, ROUND 20 — Clay 1 checkpoint (pushed to `origin/agent/scorpion-look`; moving straight into surface, dust, and trial/test/side renders without waiting).

Attached (2720x1530, unmarked, copied into `out/work/scorpion_r20/attach/`):
- `scorpion_r20_clay1_fit.png` — sha256 `ba1ec36d112e0c4ddb796bbef651f8df0f0004cedabc12b5dcadb807aa64a0f1`
- `scorpion_r20_clay1_beside_s09.png` — sha256 `4cb4979a8b05318f6582cf3be1381563f66669be62bc568b22bb47807d05bca7`

Five form changes in Clay 1:
1. Tail: rebuilt with fatter 8-keeled armored barrels (`TAIL_RADII = [0.48..0.36, 0.46]`) leaning viewer-right at base and sweeping up and over toward the frame's left (`telson_tip_x = -0.84 m`) so the fit camera shows S09's C-hook partly from the side, topped by a large teardrop vesicle and curved thorn sting (`tailTopV = 0.111` vs S09 `~0.130`, `tail/shield = 0.322` vs S09 `~0.33`).
2. Claws: replaced flat blades with heavy, deep, tall, swollen armored pincers (`palm ~1.30 m long x 1.08 m tall x 1.03 m deep`, `494x331 px` at fit) and two stout curved toothed fingers shorter than the palm, held open toward the eye, lifted clear of the 0.70 m plinths (`claw_min_y = 0.999 m`, `+0.41 m` clearance above plinth tops, `0` plinth penetrations), with both tips cleanly inside the frame (`clawLeftU = 0.023`, `clawRightU = 0.977`).
3. Legs: thickened proximally at the body (`r_femur = 0.25 m`) tapering to pointed feet (`y ≈ 0.00 m`), fanned wide around the body (`feet_spread_x = 7.67 m = 2.28x` body breadth, `knee_max_y = 2.89 m = +0.36 m` above back), with all four pairs reading from the fit camera (`L0 73.8%, L1 53.2%, L2 27.4%, L3 15.4%`).
4. Body: broader, higher-domed shell (`body_width = 3.36 m`, `body_y = [0.612, 2.523] m`) with a sculpted prosoma head shield, median eye mound + twin 4-eye lateral clusters, seven deeply stepped overlapping keeled tergite plates stepping back to the tail, and compact tucked scorpion chelicerae replacing the protruding jaws.
5. Arms: replaced plain blocks with swollen, 6-keeled muscular pedipalp upper-arm and forearm segments with pinched joints, distal condyle cuffs, and serrated leading edges.

Budget: `12,960` unique / `19,120` instanced tris (well under `< 25,000` cap). Proceeding immediately to export `scorpion.glb`, sync `src/creatures/scorpion.ts`, build the glossy dark chitin surface with brown-red edges and warm fire rim light + tan foot dust, and render the 2720x1530 trial fit, test, and side stills.
