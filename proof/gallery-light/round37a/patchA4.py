# patchA4.py [file]: fourth commit of change A (round 37A). Found: with additive blending and no premultiplied flag the
# grain's light went as its alpha SQUARED (colour * a in the shader, * a again in the blend), so fine grains and faint
# clouds gave next to nothing and only the coarsest showed, as specks. Now the material is premultiplied: light goes as
# alpha once, i.e. as the grain's area. Sizes are sand's own (1.4 mm to 2.9 mm); the clouds' strength follows.
import sys
p = sys.argv[1] if len(sys.argv) > 1 else 'src/world/gallery/polish.ts'
s = open(p).read()
def rep(a, b, n=1):
    global s
    assert s.count(a) == n, (s.count(a), a)
    s = s.replace(a, b)
rep("      sg[g * 4 + 2] = 0.004 + 0.005 * hash01(seed, g, 137) ** 2; // fine: at the hall's length a grain is a third of a pixel",
    "      sg[g * 4 + 2] = 0.0014 + 0.0015 * hash01(seed, g, 137) ** 2; // sand's own size, 1.4 mm to 2.9 mm")
rep("exp( - d * d * 14.0 ) * 0.05, vSoft );", "exp( - d * d * 14.0 ) * 0.016, vSoft );")
rep("    float a = r * vFade * uShare;\n    if ( a < 0.0015 ) discard;", "    float a = r * vFade * uShare;\n    if ( a < 0.0001 ) discard;")
rep("    transparent: true,\n    depthWrite: false,\n    blending: THREE.AdditiveBlending,\n  });\n  const stream = new THREE.Points(streamGeo, streamMat);",
    "    transparent: true,\n    depthWrite: false,\n    blending: THREE.AdditiveBlending,\n    // the shader gives colour times alpha; without this flag the blend multiplied by alpha a second time, so a\n    // grain's light went as its area squared and only the coarsest showed\n    premultipliedAlpha: true,\n  });\n  const stream = new THREE.Points(streamGeo, streamMat);")
open(p, 'w').write(s)
print('A4 patched', p)
