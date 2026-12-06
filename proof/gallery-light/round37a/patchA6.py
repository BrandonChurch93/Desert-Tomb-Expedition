# patchA6.py [file]: sixth commit of change A (round 37A). The column's light at the LOOK eye was the hanging clouds,
# thick on the fall's axis (cutting the grains from 9,000 to 2,000 left it as it was). The clouds now lie flatter over
# the disc round the fall and lower over the heap, a little fainter.
import sys
p = sys.argv[1] if len(sys.argv) > 1 else 'src/world/gallery/polish.ts'
s = open(p).read()
def rep(a, b, n=1):
    global s
    assert s.count(a) == n, (s.count(a), a)
    s = s.replace(a, b)
rep("      const r = 0.1 + P.sandHangReachM * hash01(seed, g, 141) ** 1.5;", "      const r = 0.15 + P.sandHangReachM * hash01(seed, g, 141) ** 0.75;")
rep("      const up = 0.55 + 4.2 * hash01(seed, g, 142) ** 1.8;", "      const up = 0.5 + 3.6 * hash01(seed, g, 142) ** 2.6;")
rep("( 1.0 - smoothstep( 0.34, 0.5, d ) ) * 0.005, vSoft );", "( 1.0 - smoothstep( 0.34, 0.5, d ) ) * 0.004, vSoft );")
rep("      // hanging dust: thick near the fall and low over the heap, thinning outward and upward", "      // hanging dust: spread over the disc round the fall (a little thicker inward), low over the heap, thinning upward")
open(p, 'w').write(s)
print('A6 patched', p)
