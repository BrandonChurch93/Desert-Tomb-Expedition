final

Round 20 final delivery for the hero giant scorpion on branch `agent/scorpion-look` (asset/code commit `f26ef043`; this report saved verbatim at `reports/scorpion/round20-final.md` and pushed in the immediately following commit on `agent/scorpion-look`).

Summary of Round 20 work (incorporating Round 20 brief, Note 1, and Note 2):
1. Tail: slender 5-segment 8-keeled angular metasoma (`TAIL_LENGTHS=[0.80,0.84,0.86,0.82,0.76,0.56]`, `TAIL_RADII=[0.185,0.172,0.160,0.148,0.136,0.25]`) rising steeply behind the body as an open hook with clear air between the stem and hanging teardrop bulb, and a short stout curved sting pointing down toward the head (preserved untouched after verifying the film render beside S09).
2. Legs: lowered hips (`SCORPION_HIP_HEIGHT_M=0.44`, `BODY_PITCH_RAD=0.06`) with long jointed bent legs (`FEMUR_LENGTH_M=1.62`, `TIBIA_LENGTH_M=2.24`, `hipZ=[0.56,0.06,-0.44,-0.94]`, `restFootZ=[1.65,0.72,-0.18,-0.95]`, `restFootXMag=[2.10,3.05,3.78,4.22]`) producing distinct outer knees and spaced feet with clear air between all four pairs, front legs separating cleanly below the arms, staying clear of the plinths.
3. Body: broad low domed carapace at the middle of the frame with stepped overlapping back plates, sculpted head shield, eye cluster, and chelicerae/mandibles reading clearly between the arms.
4. Arms and pincers: pedipalp arms run low and nearly level from the body with one forward bend at body height; heavy deep armored palms held clear above the plinths with shorter, cleanly tapered, serrated opposing lower fingers (`movableFingerGroup` at `(s*1.04,-0.26,0.14)`, angle `-s*0.48`) leaving a clear open bite gap between the tips.
5. Surface, rim light, and foot dust: baked 1280x1280 PBR maps (`scorpion_albedo.png`, `scorpion_normal.png`, `scorpion_orm.png`) with glossy dark obsidian-black chitin, warm brown-red/mahogany bevel edges (`(0.068,0.018,0.008)`), restrained upward dust (`0.10` on carapace) so warm gallery torchlight rakes across the head shield, mandibles, and overlapping back plates, plus billowing floor dust clouds synchronized to the eight spaced foot positions in `src/creatures/scorpionLoader.ts`.

Budgets and gates:
- `public/assets/creatures/scorpion/scorpion.glb`: `427.4 KB`, `instanced_tris=18,576` (`< 25,000`), `drawCalls <= 35`, textures `2.03 MB` (`< 4.0 MB`), zero emissive.
- `npm run typecheck`: PASS.
- `npm run build`: PASS.
- `npm run dist-check`: PASS.
- `npx vitest run src/creatures/scorpion.test.ts src/creatures/scorpionLoader.test.ts`: 7/7 PASS (`tools/still-fresh.test.mjs` untouched; all `parts/PARTS.json` rows remain `stand-in`).

Attached unmarked `2720x1530` film-tier stills copied into `out/work/scorpion_r20/attach/` (fitted lens 54 deg on fit):
- `scorpion_r20_final_fit.png` (`2720x1530`, `sha256: 59abe97165b23a36424077dad66648b016c2d99bcc63d1ebc831569d5ad0a997`)
- `scorpion_r20_final_fit_beside_s09.png` (`2720x1530`, `sha256: 8763c223ad1f84fad93afc46c7f78d543456c95f73deda9918d17c83bd79abf4`)
- `scorpion_r20_final_test.png` (`2720x1530`, `sha256: 1ece0d50f39e00f92626e61d068ea36e4612f2627a2714a4791e8dc8aee772b6`)
- `scorpion_r20_final_side.png` (`2720x1530`, `sha256: 2e4fbb50de1badb408c5d7be0ef201d4d0fab6b98ad836bc8ca461d22eb89103`)
