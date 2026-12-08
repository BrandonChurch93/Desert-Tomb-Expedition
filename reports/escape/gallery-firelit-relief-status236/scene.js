// Isolate the end gallery at two actual player-height coordinates. This is not a played escape.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {loadGalleryArchitecture} from '../../../src/world/gallery/architecture/loader';
import {loadSingleKing,buildFarBayKingClone,IN_WORK_KINGS,FAR_BAY_KING_CLONES,KINGS_BASE_URL} from '../../../src/world/gallery/kings/loader';
import {buildScorpionMesh} from '../../../src/world/gallery/index';
import {createGalleryTorchFires} from '../../../src/world/gallery/fire/torchFire';
import {GALLERY_TORCHES} from '../../../src/world/gallery/spec';
import {ESCAPE_FALLEN_KING} from '../../../src/world/escape/spec';
import {Sampler,jitterTable} from '../../../src/core/sampler';
import config from '../../../config/showcase.json';
const ids=[6,7,14,15], tick=180, seed=config.seed, w=960,h=540, deg=Math.PI/180;
const lit=GALLERY_TORCHES.map(t=>ids.includes(t.index)),check=(v,m)=>{if(!v)throw Error(m);};
const flush=[];
// The scope explicitly excludes dynamic reflection probes. Preserve the game's baked-light flushes.
const env={registerMaterial(){},registerGoldTarget(){},markDirty(){},update(){},isCapturing(){return false;},registerFlush:f=>flush.push(f)};
const views=[{name:'aisle approach',eye:[.30,-1.85,-104.10],target:[.25,-2.99,-100.45]},
  {name:'side route',eye:[-1.60,-1.85,-102.30],target:[.09,-2.94,-100.25]}];
window.ready=(async()=>{
  const scene=new T.Scene(),loader=new GLTFLoader(),textures=new T.TextureLoader();
  const renderer=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:false,powerPreference:'low-power'});
  renderer.setPixelRatio(1);renderer.setSize(w,h);renderer.toneMapping=T.NoToneMapping;
  renderer.shadowMap.enabled=false;renderer.debug.onShaderError=(gl,p,vs,fs)=>{throw Error([gl.getProgramInfoLog(p),gl.getShaderInfoLog(vs),gl.getShaderInfoLog(fs)].join('\n'));};
  scene.background=new T.Color(0x020203);scene.fog=new T.FogExp2(0x020203,.05);
  const sampler=new Sampler(renderer);sampler.setSize(w,h);sampler.exposure=1.12;
  const camera=new T.PerspectiveCamera(config.formats.captureFovDegrees,w/h,.05,160);
  const arch=await loadGalleryArchitecture({lit,envCapture:env});
  arch.setLitTorches(lit,tick/60);
  // Only architecture meshes: no ceiling shaft, air cards or foreground fill light.
  for(const mesh of arch.meshes)scene.add(mesh);
  const places=arch.placement.placements;
  for(const z of [-98.35,-101.85])check(places.filter(p=>p.part==='pillar'&&p.position[2]===z).length===2,'Missing pillar pair');
  check(places.filter(p=>p.part==='plinth'&&p.position[2]===-99.9).length===2,'Missing nearest plinths');
  check(['wall_side','floor','sand','end_wall'].every(k=>places.some(p=>p.part===k)),'Missing enclosure');
  console.log('architecture ready',places.length);
  const kings=[];
  // Keep the four closest full statue meshes with their production placement and fire-sheet remap.
  for(const id of ['king3','king4','king8']){
    const spec=IN_WORK_KINGS.find(k=>k.id===id);
    const src=await loadSingleKing(spec,KINGS_BASE_URL,loader,textures,env);
    for(const c of FAR_BAY_KING_CLONES.filter(c=>c.sourceId===id && /_[78]$/.test(c.slot))){
      const king=buildFarBayKingClone(c,src,env);king.setLitTorches(lit,tick/60);scene.add(king.root);kings.push(king.spec.slot);
    }
  }
  check(kings.length===4,'Missing surrounding statues');console.log('end-bay kings ready');
  const scorpion=buildScorpionMesh(new T.MeshStandardMaterial({color:0x3b2c20,roughness:.48,metalness:.22})).mesh;
  scene.add(scorpion);
  const lights=GALLERY_TORCHES.map(t=>{const l=new T.PointLight(0xff8c34,0,14.5,1.65);l.position.fromArray(t.firePoint);return l;});
  const fires=createGalleryTorchFires(seed,lights);fires.update(lit,tick);
  for(const i of ids)scene.add(lights[i]);scene.add(fires.group);
  const activeFires=GALLERY_TORCHES.filter(t=>fires.group.getObjectByName('gallery_fire_'+t.side+'_'+t.pillarNumber)?.visible).map(t=>t.index);
  const activeLights=[];scene.traverse(o=>{if(o.isLight&&o.visible&&o.intensity>0)activeLights.push(o);});
  check(activeLights.length===4&&ids.every(i=>activeLights.includes(lights[i])),'Unexpected extra light');
  const before=(await loader.loadAsync('/before.glb')).scene.getObjectByProperty('isMesh',true);
  const test=(await loader.loadAsync('/trial.glb')).scene.getObjectByProperty('isMesh',true);
  const place=ESCAPE_FALLEN_KING,prop=new T.Mesh(before.geometry,before.material);
  prop.position.fromArray(place.centre);prop.rotation.order='YXZ';prop.rotation.y=place.turnYDeg*deg;scene.add(prop);
  const variants=[[before.geometry,before.material],[test.geometry,test.material]];
  const out=document.createElement('canvas');out.width=2*w;out.height=h;const ctx=out.getContext('2d');
  let previous=null;
  const floor=-3.5;
  for(const fn of flush)fn(renderer);
  const readFire=()=>ids.map(i=>({index:i,position:lights[i].position.toArray(),intensity:lights[i].intensity,color:lights[i].color.toArray()}));
  window.takeFirelight=([view,version])=>{
    const station=views[view];check(Math.abs(station.eye[1]-floor-config.walk.eyeHeightM)<1e-8,'Eye height');
    [prop.geometry,prop.material]=variants[version];
    camera.position.fromArray(station.eye);camera.lookAt(...station.target);camera.updateMatrixWorld(true);scene.updateMatrixWorld(true);
    const pixels=sampler.draw(jitterTable(seed,1),(_j,target)=>{renderer.setRenderTarget(target);renderer.render(scene,camera);},true,true);
    check(!renderer.getContext().isContextLost(),'Context lost');
    ctx.putImageData(new ImageData(new Uint8ClampedArray(pixels),w,h),version*w,0);
    let change=null;
    if(version===0){previous={view,pixels:pixels.slice()};}else{
      check(previous?.view===view,'Unpaired comparison');
      let any=0,strong=0,box=[w,h,-1,-1],sum=0;
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const k=(y*w+x)*4;let d=0;
        for(let c=0;c<3;c++)d=Math.max(d,Math.abs(pixels[k+c]-previous.pixels[k+c]));
        if(!d)continue;any++;if(d>=8)strong++;sum+=d;
        box=[Math.min(box[0],x),Math.min(box[1],y),Math.max(box[2],x),Math.max(box[3],y)];
      }
      check(any>0&&strong>0,'No material response in this view');
      // Check locality against the projected bounds of the geometry edited, not a JPEG diff.
      const v=new T.Vector3(),a=prop.geometry.getAttribute('position'),limit=[w,h,-1,-1];
      for(const [lo,hi] of [[5493,11808],[16272,16854]])for(let i=lo;i<hi;i++){
        v.fromBufferAttribute(a,i).applyMatrix4(prop.matrixWorld).project(camera);
        const x=(v.x+1)*w/2,y=(1-v.y)*h/2;
        limit[0]=Math.min(x,limit[0]);limit[1]=Math.min(y,limit[1]);limit[2]=Math.max(x,limit[2]);limit[3]=Math.max(y,limit[3]);
      }
      check(box[0]>=Math.floor(limit[0])-2&&box[1]>=Math.floor(limit[1])-2&&box[2]<=Math.ceil(limit[2])+2&&box[3]<=Math.ceil(limit[3])+2,'Nonlocal frame difference: '+JSON.stringify({box,limit}));
      change={changedPixels:any,atLeastEight:strong,boundsInclusive:box,projectedBounds:limit,meanMaximumChannelChange:sum/any};
      previous=null;
    }
    return {image:version?out.toDataURL('image/jpeg',.94):null,change,variant:version?'worn gilding and pale break':'grain baseline',view:station.name,
      eye:camera.position.toArray(),target:station.target,cameraMatrix:camera.matrixWorld.toArray(),projection:camera.projectionMatrix.toArray(),
      worldMatrix:prop.matrixWorld.toArray(),fire:readFire(),exposure:sampler.exposure,floor};
  };
  return {seed,tick,activeFires,lights:readFire(),anchor:place.centre,yaw:place.turnYDeg,eyeHeight:config.walk.eyeHeightM,
    verticalFov:camera.fov,exposure:sampler.exposure,grade:'project Sampler, filmic curve then sRGB',width:w,height:h,
    trialTriangles:(test.geometry.index?.count||test.geometry.attributes.position.count)/3,
    architecture:places.map(p=>p.id),kings,stagingScorpion:scorpion.position.toArray(),carriedLight:false,inspectionLight:false,
    omissions:['far statues','reflection probes','ceiling air and fill','moving escape sand, dust, debris, rescue lights','player hands and held gear'],
    scope:'Unmarked native-size panels, earlier finish on left, local material trial on right. Matched static end bay, not an uninterrupted walk or collision test.'};
})();
