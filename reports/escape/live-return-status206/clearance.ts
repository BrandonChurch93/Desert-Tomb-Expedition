import { floorHeightAt, resolveHorizontalCollision, type BoxCollider } from '../../../src/scenes/colliders';

type Point = [number, number];
const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function footprint(c: BoxCollider): Point[] {
  // Same local-to-world XZ rotation as the horizontal resolver, not the artwork's rotation.
  const a = c.canyonDrawnYaw ? -c.turnYRad : c.turnYRad, co = Math.cos(a), si = Math.sin(a);
  return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j]) => {
    const x = i * c.size[0] / 2, z = j * c.size[2] / 2;
    return [c.centre[0] + co*x-si*z, c.centre[2] + si*x+co*z];
  });
}
function closest(p: Point, a: Point, b: Point): Point {
  const x = b[0]-a[0], z = b[1]-a[1];
  const t = Math.max(0,Math.min(1,((p[0]-a[0])*x+(p[1]-a[1])*z)/(x*x+z*z)));
  return [a[0]+x*t, a[1]+z*t];
}
export function selectGap(colliders: BoxCollider[], bodyWidthM: number, height: number) {
  function solid(name: RegExp) {
    const c = colliders.find(c => name.test(c.name));
    if (!c?.active || c.category !== 'obstacle') throw Error('Missing active obstacle: '+name);
    return c;
  }
  const scorpion = solid(/^Giant scorpion$/), king = solid(/^Fallen king across the aisle/);
  const a = footprint(scorpion), b = footprint(king);
  // These disjoint convex rectangles have their closest pair on a vertex and an opposite edge.
  let p = a[0], q = b[0], gap = Infinity;
  for (const reverse of [false,true]) {
    const [from,to] = reverse ? [b,a] : [a,b];
    for (const v of from) for (let j=0;j<to.length;j++) {
      const foot = closest(v,to[j],to[(j+1)%to.length]), d=distance(v,foot);
      if (d<gap) { gap=d; [p,q]=reverse ? [foot,v] : [v,foot]; }
    }
  }
  // Select the widest point on the throat using the game's actual resolver, at the floor Y,
  // with ALL walls and props active as in this escape. Probe radii never change the walking radius.
  let bestRadius = -1, centre: Point = p;
  for (let i=0;i<=40;i++) {
    const x=p[0]+(q[0]-p[0])*i/40, z=p[1]+(q[1]-p[1])*i/40, y=floorHeightAt(x,z);
    let lo=0, hi=bodyWidthM;
    for (let k=0;k<24;k++) {
      const r=(lo+hi)/2;
      if (resolveHorizontalCollision(x,y,z,r,height,colliders).collidedWith.length) hi=r; else lo=r;
    }
    if (lo>bestRadius) { bestRadius=lo; centre=[x,z]; }
  }
  const normal: Point=[(q[0]-p[0])/gap,(q[1]-p[1])/gap];
  const along: Point=[-normal[1],normal[0]];
  const at=(t:number):Point=>[centre[0]+t*along[0],centre[1]+t*along[1]];
  const y=floorHeightAt(...centre), radius=bodyWidthM/2;
  const contacts=[scorpion,king].filter(c => resolveHorizontalCollision(...[centre[0],y,centre[1],radius,height,[c]] as const).collidedWith.length).map(c=>c.name);
  if (contacts.length!==2 || Math.abs(2*bestRadius-gap)>0.0001) throw Error('Gap and resolver disagree');
  return {measure:{solids:[scorpion.name,king.name],surfacePointsXZ:[p,q],gapM:gap,bodyWidthM,
    shortfallM:bodyWidthM-gap,selectedXZ:centre,largestClearRadiusAtThroatM:bestRadius,
    ordinaryRadiusIndividualContacts:contacts},approach:at(-0.75),beyond:at(0.85)};
}
