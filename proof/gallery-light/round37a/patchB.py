# patchB.py: change B (round 37A): the ceiling answers the burning torches one by one, not a band down the hall.
p='src/world/gallery/polish.ts'; s=open(p).read()
a=s.index("function wrapWorldPos("); 
old_sig="  uniforms?: Record<string, { value: unknown }>,\n): void {\n"
assert s.count(old_sig)==1
s=s.replace(old_sig,"  uniforms?: Record<string, { value: unknown }>,\n  declare = '',\n): void {\n")
old_c="`#include <common>\\nvarying vec3 ${varying};\\nuniform float uBounce;`)\n      .replace('#include <opaque_fragment>'"
assert s.count(old_c)==1
s=s.replace(old_c,"`#include <common>\\nvarying vec3 ${varying};\\nuniform float uBounce;\\n${declare}`)\n      .replace('#include <opaque_fragment>'")
a=s.index("/** The torches' warm light thrown up onto the starry ceiling"); b=s.index("/** Presses bright light down on a king's surface",a)
new=r'''/**
 * The torches' warm light thrown up onto the starry ceiling (round 37A, change B): each burning torch warms the vault
 * above itself and no other part of it. The share from one torch falls with the distance along the ceiling from the
 * point over its flame, as light from a small fire under a flat vault does (steeper, since capitals and beams stand in
 * the way). No torch burning: nothing. Away from the burning torches the vault and its stars go down into the dark.
 */
export function applyGalleryCeilingBounce(material: THREE.MeshStandardMaterial, uniforms: GalleryPolishUniforms): void {
  const P = GALLERY_POLISH;
  wrapWorldPos(
    material,
    'ceillocal',
    'vGalleryCeil',
    `{
      float gcNear = 0.0;
      for ( int i = 0; i < 16; i ++ ) {
        vec2 gcd = vGalleryCeil.xz - uUpTorch[ i ].xy;
        gcNear += uUpTorch[ i ].z * pow( 1.0 + dot( gcd, gcd ) / ${(P.ceilingLocalRiseM * P.ceilingLocalRiseM).toFixed(3)}, -2.5 );
      }
      outgoingLight += diffuseColor.rgb * vec3( 0.9, 0.84, 0.76 ) * ( ${P.ceilingLocalGain.toFixed(3)} * gcNear );
    }`,
    { uBounce: uniforms.uBounce, uUpTorch: uniforms.uPoolTorch },
    'uniform vec3 uUpTorch[ 16 ];',
  );
}

'''
s=s[:a]+new+s[b:]
old="  ceilingBounceSpreadM: 5.4,\n"; assert s.count(old)==1
s=s.replace(old,old+"  /** Round 37A, change B: the vault's answer to one burning torch: its gain, and the rise from flame to vault (m). */\n  ceilingLocalGain: 0.36,\n  ceilingLocalRiseM: 4.0,\n")
open(p,'w').write(s)
