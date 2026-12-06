# Treasury Round 1 — Baseline & Shipped GLB Proof

- **Baseline source:** `origin/main` at `48221df37a9532f72aaa4e15593c137f922986a2`
- **Branch:** `agent/treasury-r1`
- **Approved S05 key:** `references/approved/Desert Tomb Expedition - SR2 05 Treasury - 2720x1530.png` (`sha256: 12e265ee3aa920b6f2beb6c162be66a9c7701579450b0d3688117ed499661ef6`)
- **Fixed camera (`treasury.s05`, layout P05):** `p=[6.0, -2.124, -38.004]`, `lookAt=[13.868, -2.733, -44.146]`, `vfov=50.0°`
- **Walker-height camera (read-only capture, no repo camera edits):** `p=[6.1, -1.83, -39.55]`, `lookAt=[10.4, -2.62, -40.15]`, `vfov=55.0°` (eye height `-3.5 + 1.67 = -1.83 m`)

## Proof 1 — Shipped `treasury.glb` Geometry Measurement

Direct binary vertex inspection of `public/assets/pillars_treasury/treasury.glb` (`sha256: f5d2fee354f3093aaabd0fcc4b3daa12f023c304237b714f36bc5ad61968de6a`):

- Total vertices: `6,579` (`6,938` triangles, 1 merged primitive)
- GLB bounding box: `min=[4.860, -3.500, -42.250]`, `max=[11.600, -0.900, -37.250]`
- Vertices inside fallen-figure volume (`x ∈ [8.7, 9.8]`, `y ∈ (-3.48, -1.0)`, `z ∈ (-42.22, -41.30)`): **`0`**
- Hero chest (`x ∈ [10.55, 11.15]`, `y ∈ [-3.08, -2.40]`, `z ∈ [-40.50, -39.40]`): `90` vertices, `x ∈ [10.600, 11.146]`, **`y ∈ [-3.058, -2.670]`**, `z ∈ [-40.499, -39.434]`
  - Existing code-built `treasury_chest_lining_cloth` sits at `y = -2.905` (`top = -2.880`, 21 cm below the `treasury.glb` rim `-2.670`).
  - Existing code-built `treasury_gold_scorpion_jewel` sits at `y = -2.860` (`top = -2.820`, 15 cm below the `treasury.glb` rim `-2.670`).

## Proof 2 — Same-Camera Stand-In Visible vs. Hidden Trial

Comparing `reports/treasury-r1/baseline_s05.png` (as shipped, `treasury_toppled_statue` hidden by `TREASURY_ASSET.replaces`) against `reports/treasury-r1/trial_s05_standin_visible.png` (exact same `treasury.s05` camera with only `treasury_toppled_statue` left visible in a temporary trial, reverted immediately afterward) confirms visually that `treasury.glb` contains no geometry in the fallen-figure space, and that the existing `treasury_toppled_statue` is a primitive cylinder/box/sphere stand-in that must remain clearly labelled and be replaced only via a separately reviewable CC0 MPFB-derived figure (`kit/addenda/007`, Part B).

## Committed Unmarked Baseline Proofs

| File | Description | SHA-256 |
| --- | --- | --- |
| `reports/treasury-r1/baseline_s05.png` | Fixed `treasury.s05` (`1280x720`, preview, stand-in hidden as shipped) | `99b1f47166f6094120492077a3354c0927ee432c55f27d6e74b849f87fd54ec3` |
| `reports/treasury-r1/baseline_s05_clay.png` | Fixed `treasury.s05.clay` (`1280x720`, preview clay pass) | `8695c76beb7df2b869821161d830adbe691e8cb5d5a13ca0c2e6be02ec8244d5` |
| `reports/treasury-r1/baseline_walker.png` | Walker-height baseline (`1280x720`, preview, `y=-1.83 m`) | `7f88277998ffbe49818dac94b75b86532adf1c10a22b481670ed6fdc66e5e7cc` |
| `reports/treasury-r1/trial_s05_standin_visible.png` | Same `treasury.s05` camera with existing `treasury_toppled_statue` stand-in visible | `565de5c46b36398475a2d533db57eb7d742e35b819e161e7d6224bf755f77470` |
