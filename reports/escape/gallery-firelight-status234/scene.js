// Two player-height inspections. Neither a played escape nor an inspection-light rig.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {buildGalleryLookSample} from '../../../src/world/gallery/index';
import {GALLERY_TORCHES} from '../../../src/world/gallery/spec';
import {buildEscapeUnit} from '../../../src/world/escape/index';
import {ESCAPE_FALLEN_KING} from '../../../src/world/escape/spec';
import {buildLayoutColliders, floorHeightAt, resolveHorizontalCollision} from '../../../src/scenes/colliders';
import {Sampler, jitterTable} from '../../../src/core/sampler';
import config from '../../../config/showcase.json';
import glb from '../gallery-grain-status233/fractured-king.glb';

const check=(condition,message)=>{if(!condition)throw Error(message);};
const same=(a,b)=>a.length===b.length && a.every((v,i)=>Math.abs(v-b[i])<1e-8);
const seed=config.seed, ids=[6,7,14,15], tick=180, w=960, h=540;
const bodyR=config.walk.bodyWidthM/2, eyeH=config.walk.eyeHeightM, round=n=>+n.toFixed(7);
function probe(){
  const all=buildLayoutColliders(),found=all.filter(o=>/Fallen king across the aisle/.test(o.name));
  check(found.length===1 && found[0].escapeOnly && found[0].drawnYaw && !found[0].active,'Missing mapped fallen obstacle');
  const obstacle=found[0];
  const p=[[.30,-104.10],[.30,-102.3],[-1.60,-102.3],[-1.60,-99.50],[.30,-99.50]], straight=[p[0],p.at(-1)];
  function trace(points){
    let rows=0, contacts=0, maxPush=0,length=0,firstKing=null;const names=new Set();
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],len=Math.hypot(b[0]-a[0],b[1]-a[1]);
      length+=len;const steps=Math.ceil(len/.025);
      for(let j=i===1?0:1;j<=steps;j++){
        const x=a[0]+(b[0]-a[0])*j/steps,z=a[1]+(b[1]-a[1])*j/steps,y=floorHeightAt(x,z);
        const r=resolveHorizontalCollision(x,y,z,bodyR,eyeH,all);
        const push=Math.hypot(r.x-x,r.z-z);
        rows++;if(r.collidedWith.length){contacts++;r.collidedWith.forEach(n=>names.add(n));}
        if(!firstKing&&r.collidedWith.includes(obstacle.name))firstKing={x:round(x),z:round(z),push:round(push)};
        maxPush=Math.max(maxPush,push);
      }
    }
    return {points,samples:rows,lengthMetres:round(length),maxStepMetres:.025,contacts,colliders:[...names],maxPush:round(maxPush),firstKing};
  }
  const inactive=trace(straight);obstacle.active=true;
  const around=trace(p),direct=trace(straight);
  check(around.contacts===0&&around.maxPush===0,'Detour not clear: '+JSON.stringify(around));
  check(direct.firstKing&&direct.maxPush>.05&&!inactive.firstKing,'Direct obstruction not conditional');
  return {around,direct,inactive,name:obstacle.name,centre:obstacle.centre,yawRadians:obstacle.turnYRad,bodyRadius:bodyR,bodyHeight:eyeH};
}

window.ready=(async()=>{
  const route=probe();
  await window.saveRoute(route);
  const scene=new T.Scene(), off=Array(16).fill(false), lit=off.map((_,i)=>ids.includes(i));
  const renderer=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true,powerPreference:'low-power'});
  renderer.setPixelRatio(1);renderer.setSize(w,h);document.body.appendChild(renderer.domElement);
  renderer.toneMapping=T.NoToneMapping;renderer.shadowMap.enabled=false;
  renderer.debug.onShaderError=(gl,p,vs,fs)=>{throw Error([gl.getProgramInfoLog(p),gl.getShaderInfoLog(vs),gl.getShaderInfoLog(fs)].join('\n'));};
  scene.background=new T.Color(0x020203);scene.fog=new T.FogExp2(0x020203,.05);
  const sampler=new Sampler(renderer);sampler.setSize(w,h);sampler.exposure=1.12;
  const hFov=config.formats.captureFovDegrees,vFov=2*Math.atan(Math.tan(hFov*Math.PI/360)/(w/h))*180/Math.PI;
  const camera=new T.PerspectiveCamera(vFov,w/h,.05,160);
  const gallery=buildGalleryLookSample({seed,initialTorchesLit:off});
  gallery.setTier('rough');scene.add(gallery.group);
  const escape=buildEscapeUnit({tier:'rough',initialProgress:.35,initialActive:true});
  const [bay,escapeAssets,candidate]=await Promise.all([gallery.bay1Ready,escape.escapeReady,new GLTFLoader().parseAsync(glb.buffer,'')]);
  check(bay&&escapeAssets.length===7,'Incomplete gallery or escape load');
  await gallery.preloadAllLightLayers();
  const groups=['gallery_architecture','gallery_bay_left_1_built','gallery_in_work_kings','gallery_true_torch_fires'];
  groups.forEach(n=>check(gallery.group.getObjectByName(n)?.children.length,'Missing '+n));
  gallery.setLitTorches(lit,0);gallery.setLitTorches(lit,tick/60);
  const fireGroup=gallery.group.getObjectByName('gallery_true_torch_fires');
  const fireRoots=GALLERY_TORCHES.flatMap((t,i)=>{
    const node=fireGroup.getObjectByName('gallery_fire_'+t.side+'_'+t.pillarNumber);
    check(node,'Missing fire position '+i);
    return node.visible&&node.children.some(m=>m.isMesh&&m.visible)?[i]:[];
  });
  check(same(fireRoots,ids),'Wrong four flame roots: '+fireRoots);
  const lights=gallery.lights.flatMap((o,i)=>o.visible&&o.intensity>0?[{index:i,position:o.position.toArray(),intensity:o.intensity,firePoint:GALLERY_TORCHES[i].firePoint}]:[]);
  check(same(lights.map(l=>l.index),ids),'Wrong four wall lights: '+JSON.stringify(lights));
  const place=ESCAPE_FALLEN_KING,laid=escape.group.getObjectByName(place.id);
  escape.group.updateMatrixWorld(true);
  check(laid?.isMesh&&laid.visible&&laid.userData.heroAsset==='toppling_column','Wrong installed prop');
  const original=laid.matrixWorld.toArray(),pos=laid.getWorldPosition(new T.Vector3()).toArray();
  check(same(pos,place.centre)&&Math.abs(laid.rotation.y*180/Math.PI-place.turnYDeg)<.00001,'Incorrect anchor');
  // Carry only the laid mesh into the gallery, keeping its exact world matrix.
  // The moon, rescue lights, sand and rubble from the escape unit are not in this inspection.
  const prop=laid.clone(false); prop.matrixAutoUpdate=false;prop.matrix.fromArray(original);scene.add(prop);
  const trial=candidate.scene.getObjectByProperty('isMesh',true);
  check(trial&&!trial.geometry.index&&trial.geometry.attributes.position.count===5802*3,'Wrong trial sculpture');
  const variants=[[laid.geometry,laid.material],[trial.geometry,trial.material]];
  const views=[
    {name:'aisle approach',xz:[.30,-104.10],target:[.25,-2.99,-100.45]},
    {name:'beside the open route',xz:[-1.60,-102.30],target:[.09,-2.94,-100.25]}
  ];
  const captureCanvas=document.createElement('canvas');captureCanvas.width=w;captureCanvas.height=h;
  const ctx=captureCanvas.getContext('2d');
  window.takeFirelight=([view,version])=>{
    const station=views[view],floor=floorHeightAt(...station.xz);check(Math.abs(floor+3.5)<.0001,'Unexpected floor');
    prop.geometry=variants[version][0];prop.material=variants[version][1];
    camera.position.set(station.xz[0],floor+eyeH,station.xz[1]);camera.lookAt(...station.target);camera.updateMatrixWorld(true);
    scene.updateMatrixWorld(true);check(same(prop.matrixWorld.toArray(),original),'Moved prop');
    const pixels=sampler.draw(jitterTable(seed,1),(_j,target)=>{
      gallery.prepareEnvCapture(renderer,scene,camera);renderer.setRenderTarget(target);renderer.render(scene,camera);
    },true,true);
    check(!renderer.getContext().isContextLost(),'WebGL context lost');
    ctx.putImageData(new ImageData(new Uint8ClampedArray(pixels),w,h),0,0);
    return {image:captureCanvas.toDataURL('image/jpeg',.94),variant:version?'broken king':'installed column',
      view:station.name,eye:camera.position.toArray(),target:station.target,eyeHeight:eyeH,floor,
      matrix:prop.matrixWorld.toArray(),material:prop.material.name,fire:lights.map(l=>gallery.lights[l.index].intensity)};
  };
  return {seed,groups,fireRoots,tick,lights,exposure:sampler.exposure,background:'#020203',fogDensity:scene.fog.density,
    horizontalFov:hFov,width:w,height:h,anchor:pos,yaw:place.turnYDeg,installed:laid.userData.heroAsset,
    escapeMeshesLoaded:escapeAssets.length,trialTriangles:trial.geometry.attributes.position.count/3,route,
    carriedLight:false,inspectionLight:false,escapeLighting:false,scope:'Mounted gallery inspection and sampled layout collisions; not a played route.'};
})();
