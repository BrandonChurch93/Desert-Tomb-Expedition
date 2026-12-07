// Only the fragment coverage on the entrance banks changes. The installed
// shader still performs its vertex displacement, tint and original alpha.
import { installedFeather } from 'fixture:bank';
export const variants = ['installed', 'large clusters', 'small patches and grains'];
const helpers = `
float bankHash(vec2 p) {
  vec3 q = fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  q += dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z);
}
float bankNoise(vec2 p) {
  vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(bankHash(i),bankHash(i+vec2(1,0)),f.x),
             mix(bankHash(i+vec2(0,1)),bankHash(i+vec2(1,1)),f.x),f.y);
}
`;
const coarse = `
// Status 223's threshold, with the bank's installed alpha as its cover.
// The old test selected one escape mound. Here the mask selects two banks.
float variation=bankNoise(foot*vec2(13.,19.));
float threshold=.22+.51*bankNoise(foot*vec2(27.,48.)+vec2(2.1*variation,-1.3*variation))
                  +.055*(bankHash(floor(foot*220.))-.5);
float result=step(threshold,edgeAlpha);
`;
const fine = `
// Two irregular scales break up the opacity instead of stamping a binary
// coastline. A separate jittered grain in some empty cells trails the toes.
vec2 bent=foot+vec2(bankNoise(foot*9.3),bankNoise(foot*7.7+3.1))*.026;
float bed=.52*bankNoise(bent*vec2(53.,77.))+.48*bankNoise(bent*vec2(92.,66.)+5.4);
float opacity=smoothstep(.22,.80,edgeAlpha+(bed-.5)*.81);
vec2 cells=bent*132., cell=floor(cells), pos=fract(cells)-.5;
vec2 centre=(vec2(bankHash(cell+7.5),bankHash(cell+18.3))-.5)*.52;
float radius=mix(.13,.34,bankHash(cell+39.2));
float aa=clamp(.65*length(fwidth(cells)),.045,.39);
float speck=1.-smoothstep(radius-aa,radius+aa,length((pos-centre)*vec2(.88,1.12)));
float fringe=smoothstep(.015,.23,edgeAlpha)*(1.-smoothstep(.40,.67,edgeAlpha));
float grains=speck*step(.48,bankHash(cell+92.1))*fringe*.78;
float result=max(mix(edgeAlpha,opacity,.78),grains);
`;
export function makeBankMaterial(template, which, probeSide=0) {
  const mat = template.clone();
  installedFeather(mat);
  const old=mat.onBeforeCompile, probe={value:0};
  const key=mat.customProgramCacheKey();mat.customProgramCacheKey=()=>key+'-entrance224-'+which+'-'+probeSide;
  mat.onBeforeCompile=(s,r)=>{
    old.call(mat,s,r);
    const hook='diffuseColor.a *= edgeAlpha;';
    if(s.fragmentShader.split(hook).length!==2)throw Error('Installed feather changed: recheck comparison');
    if(which){
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+helpers);
      s.fragmentShader=s.fragmentShader.replace(hook,`
        vec2 foot=vSandLocalPos.xz+vec2(0.,-87.35);
        float locality=(1.-smoothstep(1.02,1.38,abs(foot.y+75.4)))*
                       smoothstep(.70,1.0,abs(foot.x))*
                       (1.-smoothstep(.039,.046,vSandLocalPos.y));
        ${which===1?coarse:fine}
        diffuseColor.a *= mix(edgeAlpha,result,locality);
      `);
    }
    // A black/white difference measures effective visible coverage AFTER all
    // real opaque depth tests, MSAA, and alpha blending. Never save a probe.
    if(probeSide){
      s.uniforms.probeLevel=probe;s.fragmentShader='uniform float probeLevel;\n'+s.fragmentShader;
      const end='#include <dithering_fragment>';
      s.fragmentShader=s.fragmentShader.replace(end,end+`
        if(vSandLocalPos.x*${Number(probeSide).toFixed(1)} <= .70 ||
           abs(vSandLocalPos.z-11.95)>1.38 || vSandLocalPos.y>=.046) discard;
        gl_FragColor.rgb=vec3(probeLevel);
      `);
    }
  };
  return {mat,probe};
}
