# patchA5.py [file]: fifth commit of change A (round 37A). With light going as area once (fourth commit) the fall stood
# as bright as the old line, only broad, and the hanging dust showed as separate puffs. Less sand falls (2,000 grains),
# the clouds are wider, fainter and more (600), and a cloud's sprite ends softly inside its square.
import sys
p = sys.argv[1] if len(sys.argv) > 1 else 'src/world/gallery/polish.ts'
s = open(p).read()
def rep(a, b, n=1):
    global s
    assert s.count(a) == n, (s.count(a), a)
    s = s.replace(a, b)
rep("  sandFallGrains: 9000,", "  sandFallGrains: 2000,")
rep("  sandHangDust: 420,", "  sandHangDust: 600,")
rep("      sg[g * 4 + 2] = 0.25 + 0.35 * hash01(seed, g, 145); // a cloud, not a speck", "      sg[g * 4 + 2] = 0.4 + 0.5 * hash01(seed, g, 145); // a cloud, not a speck")
rep("      const up = 0.4 + 4.2 * hash01(seed, g, 142) ** 1.8;", "      const up = 0.55 + 4.2 * hash01(seed, g, 142) ** 1.8;")
rep("exp( - d * d * 14.0 ) * 0.016, vSoft );", "exp( - d * d * 14.0 ) * ( 1.0 - smoothstep( 0.34, 0.5, d ) ) * 0.005, vSoft );")
rep("    if ( a < 0.0001 ) discard;", "    if ( a < 0.00003 ) discard;")
open(p, 'w').write(s)
print('A5 patched', p)
