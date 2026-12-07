// The actual drawn object (including the Blender geometry replacement), not a screen measurement.
import { readFileSync } from 'node:fs';
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { buildEscapeUnit } from '../../../src/world/escape';
import { applyEscapeHeroAsset, ESCAPE_HERO_SPECS, stripStretchedTriangles, type EscapeHeroTargets } from '../../../src/world/escape/heroLoader';
import { buildLayoutColliders, resolveHorizontalCollision } from '../../../src/scenes/colliders';
import config from '../../../config/showcase.json';

const unit=buildEscapeUnit({seed:config.seed,tier:'rough'}),group=unit.group;
const fallen=group.getObjectByName('escape_fallen_king') as T.Mesh<T.BufferGeometry>;
const c=buildLayoutColliders().find(a=>a.name.startsWith('Fallen king across'))!;c.active=true;
const spec=ESCAPE_HERO_SPECS.find(s=>s.id==='toppling_column')!;
const b=readFileSync(process.argv[2]??'public/assets/escape/toppling_column.glb');
const gltf=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
let geo:T.BufferGeometry|undefined;
gltf.scene.traverse(o=>{if(!geo && o instanceof T.Mesh)geo=o.geometry;});
if(!geo)throw Error('No geometry'); stripStretchedTriangles(geo,12);
const localAxis=(v:number)=>fallen.localToWorld(new T.Vector3(v,0,0));
const toXZ=(v:T.Vector3)=>[v.x,v.z];
const worldEnds=()=>[-1,1].map(sign=>toXZ(localAxis(sign*c.size[0]/2)));
group.updateMatrixWorld(true);
const before=worldEnds();
const targets={group,fallenKingMesh:fallen,fallingKingMesh:unit.fallingKingMesh} as EscapeHeroTargets;
const material=new T.MeshStandardMaterial();
applyEscapeHeroAsset(targets,{spec,material,geometry:geo,dispose:()=>{}});
group.updateMatrixWorld(true);
const geom=fallen.geometry; geom.computeBoundingBox();
const box=geom.boundingBox!,p=geom.getAttribute('position');
const original={...c,drawnYaw:false,turnYRad:fallen.rotation.y};
const aligned=c;
// These are the named points on the local centreline of the layout solid, not anatomical vertices.
const originalEnds=[-1,1].map(sign=>[c.centre[0]+sign*c.size[0]/2*Math.cos(original.turnYRad),c.centre[2]+sign*c.size[0]/2*Math.sin(original.turnYRad)]);
const ends=worldEnds(),test=(x:number,z:number,col:typeof c)=>resolveHorizontalCollision(x,-3.5,z,0.2,1.65,[col]).collidedWith.length>0;
const probe=(label:string,x:number,z:number)=>({label,x,z,old:test(x,z,original),aligned:test(x,z,aligned)});
const probes=[...ends.map(([x,z],i)=>probe('drawn axis end '+i,x,z)),...originalEnds.map(([x,z],i)=>probe('old collision axis end '+i,x,z))];
const trace=JSON.parse(readFileSync(process.argv[3]??'reports/escape/gallery-return-status207/outside-before.json','utf8'));
const stop=trace.final, stride=trace.walkSpeedMps/trace.tickHz;
probes.push(probe('forward input at recorded stop',stop.xyz[0]-stride*Math.sin(stop.yaw),stop.xyz[2]-stride*Math.cos(stop.yaw)));
const actualTips=[box.min.x,box.max.x].map(end=>{
  const v=new T.Vector3();let cnt=0;
  for(let i=0;i<p.count;i++)if(Math.abs(p.getX(i)-end)<0.08){v.add(new T.Vector3().fromBufferAttribute(p,i));cnt++;}
  v.divideScalar(cnt); fallen.localToWorld(v);return {...probe('mean of actual outermost eight centimetres',v.x,v.z),vertices:cnt};
});
const errorsM=ends.map(([x,z],i)=>Math.hypot(x-originalEnds[i][0],z-originalEnds[i][1]));
console.log(JSON.stringify({mesh:fallen.name,asset:spec.glb,primitiveVertices:p.count,yawDegrees:T.MathUtils.radToDeg(fallen.rotation.y),
  centre:c.centre,localMeshBounds:[box.min.toArray(),box.max.toArray()],worldLayoutAxisBeforeReplacement:before,
  worldLayoutAxisAfterReplacement:ends,oldCollisionAxis:originalEnds,endpointErrorsM:errorsM,probes,actualTips},null,2));
unit.dispose();material.dispose();
