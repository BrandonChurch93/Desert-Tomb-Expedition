# Hands and torch: round 30 in the shared build

Source: `agent/hands-look` at `e271c3e8`. The unmarked torch-sheet comparison, play view, left-hand close and camp comparison belong to that round. They are builder captures, not a new render of the shared build. The source report is `reports/hands/round30-final.md` at `5a8dd8f9` on that branch. The unit stays a stand-in.

The published build inputs are the two hand meshes and their shared albedo, normal and packed surface maps, and the torch and pry bar meshes, surface maps and manifests. The existing disc mesh is reused. Runtime loading, the hand and tool materials, the flame, wall-holder orientation and the disc's resting pose accompany the assets. The camp crate, the walker's stand and the carried light intensity are unchanged.

To reproduce the exact assembled inputs, read the asset directories and runtime files from the indicated source commit. The builder's MPFB hand generation, sculpt, wrist cleanup and weathering bake are in `pipeline/blender/hands/` at that same revision; torch and pry bar generation is in `pipeline/blender/tools/build_tools.py` there. No Blender script is copied into the shared build. The camp test checks the disc's transformed face normal and crate clearance; this does not establish a match to the concept art.
