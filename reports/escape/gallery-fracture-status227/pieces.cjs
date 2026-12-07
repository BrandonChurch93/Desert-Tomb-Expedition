// Connected pieces in a triangulated GLB. Weld coordinates for adjacency only;
// every output triangle still indexes the original normal, UV and colour seams.
function pieces(indices,positions){
  const count=positions.length/3,parents=Uint32Array.from({length:count},(_,i)=>i),byPoint=new Map();
  function root(i){while(i!==parents[i]){parents[i]=parents[parents[i]];i=parents[i];}return i;}
  function join(a,b){a=root(a);b=root(b);if(a!==b)parents[b]=a;}
  for(let i=0;i<count;i++){
    const key=[0,1,2].map(k=>Math.round(positions[3*i+k]*1e5)).join(',');
    if(byPoint.has(key))join(i,byPoint.get(key));else byPoint.set(key,i);
  }
  for(let i=0;i<indices.length;i+=3){join(indices[i],indices[i+1]);join(indices[i],indices[i+2]);}
  const groups=new Map();
  for(let i=0;i<indices.length;i+=3){const id=root(indices[i]);
    if(!groups.has(id))groups.set(id,{ids:[],lo:[Infinity,Infinity,Infinity],hi:[-Infinity,-Infinity,-Infinity]});
    const group=groups.get(id);
    for(let j=0;j<3;j++){const v=indices[i+j];group.ids.push(v);for(let k=0;k<3;k++){
      const x=positions[3*v+k];group.lo[k]=Math.min(group.lo[k],x);group.hi[k]=Math.max(group.hi[k],x);}}
  }
  return [...groups.values()].sort((a,b)=>b.ids.length-a.ids.length);
}
module.exports={pieces};
