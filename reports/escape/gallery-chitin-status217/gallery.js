import * as T from 'three';
import {scorpion, renderer} from '../gallery-contact-status216/gallery.js';

// Reconstruct the previous production material (50a1e36c3) on the actual loaded maps.
// No changes here to the simulation, camera, exposure, rig, lights, or other materials.
const prepared = window.ready.then(async () => {
  const hero = await scorpion.heroReady;
  if (!hero || !hero.swappedMeshes) throw Error('No detailed creature');
  const [albedo, normal, orm] = hero.textures;
  const old = new T.MeshPhysicalMaterial({
    name: 'scorpion_hero_chitin_pbr', map: albedo, normalMap: normal,
    normalScale: new T.Vector2(1.25,1.25), aoMap: orm, aoMapIntensity: 0.6,
    roughnessMap: orm, roughness: 1, metalnessMap: orm, metalness: 1,
    ior: 1.6, clearcoat: 1, clearcoatRoughness: 0.07, sheen: 0.12,
    sheenColor: new T.Color(0xff9a3c), sheenRoughness: 0.30, specularIntensity: 1,
    specularColor: new T.Color(0xffd2a0), emissive: 0, emissiveIntensity: 0,
  });
  const meshes=[];
  scorpion.root.traverse(o => {
    if (o.isMesh && o.userData.heroAsset === 'blender_scorpion_r1') {
      if (o.material !== hero.material) throw Error('Unexpected per-part material: '+o.name);
      meshes.push(o);
    }
  });
  if (meshes.length !== hero.swappedMeshes) throw Error('Incomplete control swap');
  return {old, current:hero.material, meshes};
});

window.shellPair = async (stage) => {
  const {old, current, meshes} = await prepared;
  const gl=renderer.getContext(), w=gl.drawingBufferWidth, h=gl.drawingBufferHeight;
  const plate=document.createElement('canvas'); plate.width=w*2; plate.height=h;
  const ctx=plate.getContext('2d');
  const read=()=>{const px=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,px);return px;};
  let a,b,left,right;
  try {
    for(const mesh of meshes) mesh.material=old;
    left=await window.frame(stage,true,'carried');
    ctx.drawImage(renderer.domElement,0,0); a=read();
    for(const mesh of meshes) mesh.material=current;
    right=await window.frame(stage,true,'carried');
    ctx.drawImage(renderer.domElement,w,0); b=read();
  } finally {for(const mesh of meshes) mesh.material=current;}
  let changed=0, oldHot=0, newHot=0, oldDark=0, newDark=0;
  let oldY=0,newY=0;
  for(let i=0;i<a.length;i+=4) {
    if(a[i]===b[i] && a[i+1]===b[i+1] && a[i+2]===b[i+2]) continue;
    changed++;
    const y=p=>.2126*p[i]+.7152*p[i+1]+.0722*p[i+2];
    oldY+=y(a); newY+=y(b); oldDark+=Number(y(a)<18); newDark+=Number(y(b)<18);
    oldHot+=Number(a[i]>=245); newHot+=Number(b[i]>=245);
  }
  if(changed===0)throw Error('Identical pixel buffers: '+stage);
  return {left,right,plate:plate.toDataURL('image/jpeg',.95),width:2*w,height:h,
    pixelCheck:{total:w*h,changed,oldHot,newHot,oldDark,newDark,oldMeanLuma:oldY/changed,newMeanLuma:newY/changed}};
};
