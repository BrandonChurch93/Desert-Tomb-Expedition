// An independent ruler for posed surfaces. All geometry is in metres in one translated
// world frame; no candidate collision code or candidate hit point is consulted.
import assert from 'node:assert/strict';
export function worldContact(T,BVH){
  const cache=new WeakMap(),origin=new T.Vector3(0,0,96),id=new T.Matrix4(),v=new T.Vector3();
  function bake(mesh){
    let g=cache.get(mesh);
    if(!g){g=new T.BufferGeometry();g.setAttribute('position',mesh.geometry.attributes.position.clone());
      if(mesh.geometry.index)g.setIndex(mesh.geometry.index.clone());g.boundsTree=new BVH(g);cache.set(mesh,g);}
    const src=mesh.geometry.attributes.position,dst=g.attributes.position;
    for(let i=0;i<dst.count;i++){v.fromBufferAttribute(src,i).applyMatrix4(mesh.matrixWorld).add(origin);dst.setXYZ(i,v.x,v.y,v.z);}
    g.computeBoundingBox();g.boundsTree.refit();return g;
  }
  const gapBox=(a,b)=>Math.hypot(...['x','y','z'].map(k=>Math.max(0,b.min[k]-a.max[k],a.min[k]-b.max[k])));
  const rv=x=>+x.toFixed(7),coords=v=>v.toArray().map(rv);
  return function measure(bar,parts,cam){
    const g=bake(bar),body=parts.map(o=>{const geom=bake(o);return {geom,name:o.name,lb:gapBox(g.boundingBox,geom.boundingBox)}}).sort((a,b)=>a.lb-b.lb);
    let gap=Infinity,nearest=null;const contacts=[];
    for(const {geom,name,lb} of body){
      if(lb>gap+1e-6)break;
      const a={},b={};const hit=g.boundsTree.closestPointToGeometry(geom,id,a,b,1e-9);
      assert(hit&&Math.abs(hit.distance-a.point.distanceTo(b.point))<3e-5);
      if(hit.distance<gap){gap=hit.distance;nearest=name}
      if(!g.boundsTree.intersectsGeometry(geom,id))continue;
      const seg=new T.Line3(),center=new T.Vector3(),check=new T.Vector3();
      g.boundsTree.bvhcast(geom.boundsTree,id,{intersectsTriangles:(a,b,barFace,bodyFace)=>{
        if(!a.intersectsTriangle(b,seg))return false;
        seg.getCenter(center);
        // Coplanar or degenerate cases must not produce an invented point.
        if(a.closestPointToPoint(center,check).distanceTo(center)>2e-5||b.closestPointToPoint(center,check).distanceTo(center)>2e-5)return false;
        const w=center.clone().sub(origin),q=w.clone().project(cam);
        contacts.push({part:name,barFace,bodyFace,world:coords(w),ndc:coords(q),screen:[rv((1+q.x)/2),rv((1-q.y)/2)],inFrame:Math.max(Math.abs(q.x),Math.abs(q.y),Math.abs(q.z))<=1});
        return false;
      }});
    }
    return {gapM:rv(gap),nearest,contacts};
  };
}
