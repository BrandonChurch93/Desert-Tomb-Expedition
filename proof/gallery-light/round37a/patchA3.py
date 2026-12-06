# patchA3.py [file]: third commit of change A (round 37A). The fall as a soft veil of fine grains instead of bright
# single specks: nearly four times the grains, each a third the size (so each gives up light as its area), sifting from
# the gap's own width; the hanging dust as fewer, wider, fainter clouds.
import sys
p = sys.argv[1] if len(sys.argv) > 1 else 'src/world/gallery/polish.ts'
s = open(p).read()
def rep(a, b, n=1):
    global s
    assert s.count(a) == n, (s.count(a), a)
    s = s.replace(a, b)
rep("  sandFallGrains: 2400,\n  sandFallSourceM: 0.035,", "  sandFallGrains: 9000,\n  sandFallSourceM: 0.11,")
rep("  sandHangDust: 900,", "  sandHangDust: 420,")
rep("      sg[g * 4 + 2] = 0.01 + 0.012 * hash01(seed, g, 137) ** 2;",
    "      sg[g * 4 + 2] = 0.004 + 0.005 * hash01(seed, g, 137) ** 2; // fine: at the hall's length a grain is a third of a pixel")
rep("      const up = 0.25 + 4.2 * hash01(seed, g, 142) ** 1.8;", "      const up = 0.4 + 4.2 * hash01(seed, g, 142) ** 1.8;")
rep("      sg[g * 4 + 2] = 0.05 + 0.09 * hash01(seed, g, 145);", "      sg[g * 4 + 2] = 0.25 + 0.35 * hash01(seed, g, 145); // a cloud, not a speck")
rep("    gl_PointSize = clamp( px, 1.0, 40.0 );", "    gl_PointSize = clamp( px, 1.0, 64.0 );")
rep("exp( - d * d * 14.0 ) * 0.38, vSoft );", "exp( - d * d * 14.0 ) * 0.05, vSoft );")
rep("    float a = r * vFade * uShare;\n    if ( a < 0.004 ) discard;", "    float a = r * vFade * uShare;\n    if ( a < 0.0015 ) discard;")
open(p, 'w').write(s)
print('A3 patched', p)
