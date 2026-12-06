# patchA2.py (on the A branch): the heap softened (a lower, rounded crown, no point), its own glow halved; hanging dust a little denser.
p='src/world/gallery/polish.ts'; s=open(p).read()
reps=[
("  const moundH = (r: number): number => 0.64 * Math.exp(-((r / 0.8) ** 1.3)) + 0.014 * (1 - r / moundR);",
 "  // round 37A: no peak. A rounded crown 0.48 m up (the slope is level at the middle), the same long foot; it still\n  // covers the architecture's small cone (0.25 m wide at its foot, 0.3 m up)\n  const moundH = (r: number): number => 0.47 * Math.exp(-((r / 0.95) ** 2)) + 0.014 * (1 - r / moundR);"),
("      const lift = 0.8 + 0.34 * Math.min(1, mp.getY(i) / 0.62);","      const lift = 0.8 + 0.34 * Math.min(1, mp.getY(i) / 0.47);"),
("    moundMat.emissiveIntensity = 0.12 * s;","    moundMat.emissiveIntensity = 0.06 * s; // round 37A: the card of light behind it is gone; half the glow went with it"),
("sandHangDust: 560","sandHangDust: 900"),
("exp( - d * d * 14.0 ) * 0.3, vSoft","exp( - d * d * 14.0 ) * 0.38, vSoft"),
]
for a,b in reps:
    assert s.count(a)==1,a; s=s.replace(a,b)
open(p,'w').write(s)
