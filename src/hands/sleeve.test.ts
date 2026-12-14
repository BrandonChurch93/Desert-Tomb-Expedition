import { describe, expect, it } from 'vitest';
import { BufferGeometry, Float32BufferAttribute, Mesh, Uint16BufferAttribute } from 'three';
import { desktopSleevePanel, fitExplorerSleeve, tuckForearmSkinUnderSleeve } from './sleeve';

function panel() {
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute([0,0,.08, 0,.02,.15, .04,0,.185, .05,.01,.22],3));
  g.setAttribute('normal', new Float32BufferAttribute(Array.from({length:4},()=>[.6,0,.8]).flat(),3));
  g.setAttribute('uv', new Float32BufferAttribute([0,0, 1,.54, .5,.75, 0,1],2));
  g.setIndex([0,1,2, 1,3,2]);
  g.setAttribute('skinIndex',new Uint16BufferAttribute(new Uint16Array(16),4));
  g.setAttribute('skinWeight',new Float32BufferAttribute([1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0],4));
  return g;
}

describe('loaded explorer canvas', () => {
  it('borrows a cached desktop-only rear panel without altering the fitted original or skinning', () => {
    const g=panel();fitExplorerSleeve(g);
    const mesh=new Mesh(g), draw=desktopSleevePanel(mesh);
    expect(draw).toBe(desktopSleevePanel(mesh)); expect(mesh.geometry).toBe(g);
    const a=g.getAttribute('position'), b=draw.getAttribute('position');
    expect(b.array.slice(0,6)).toEqual(a.array.slice(0,6)); expect(b.getZ(3)).toBeGreaterThan(.8);
    expect(a.getZ(3)).toBeCloseTo(.38,6);
    for(const key of ['skinWeight','skinIndex'])expect(draw.getAttribute(key).array).toEqual(g.getAttribute(key).array);
    expect(draw.index!.array).toEqual(g.index!.array);
  });
  it('locks the wrist and creases; extends only the rear with a gradual change of slope', () => {
    const g=panel(), p=g.getAttribute('position'), uv=g.getAttribute('uv');
    const old=p.array.slice(), oldUV=uv.array.slice(), oldNormals=g.getAttribute('normal').array.slice();
    fitExplorerSleeve(g);
    expect(p.array.slice(0,6)).toEqual(old.slice(0,6));
    expect(uv.array.slice(0,4)).toEqual(oldUV.slice(0,4));
    expect(g.getAttribute('normal').array.slice(0,6)).toEqual(oldNormals.slice(0,6));
    expect(p.getZ(2)).toBeCloseTo(.225,5);
    expect(p.getZ(3)).toBeCloseTo(.38,5);
    for(let i=2;i<4;i++){
      expect(p.getX(i)).toBe(old[3*i]);expect(p.getY(i)).toBe(old[3*i+1]);
      expect(uv.getX(i)).toBe(oldUV[2*i]);
      expect((uv.getY(i)-oldUV[2*i+1])*.14).toBeCloseTo(p.getZ(i)-old[3*i+2],6);
    }
    expect(g.boundingBox!.max.z).toBeCloseTo(.38,5);
  });
  it('preserves skinning and topology and transforms normals with the panel', () => {
    const g=panel(), index=g.index, joints=g.getAttribute('skinIndex'), weights=g.getAttribute('skinWeight');
    fitExplorerSleeve(g);
    expect(g.index).toBe(index);expect(g.getAttribute('skinIndex')).toBe(joints);expect(g.getAttribute('skinWeight')).toBe(weights);
    const n=g.getAttribute('normal');
    expect(Math.hypot(n.getX(3),n.getY(3),n.getZ(3))).toBeCloseTo(1,6);
    expect(n.getZ(3)/n.getX(3)).toBeCloseTo((.8/.6)/(1+2*.16/.07),5);
  });
  it('does not extend a second time when a geometry is shared', () => {
    const g=panel();fitExplorerSleeve(g);
    const first=g.getAttribute('position').array.slice();fitExplorerSleeve(g);
    expect(g.getAttribute('position').array).toEqual(first);
  });
  it('tucks forearm skin strictly behind the wrist cuff (z > 0.115 m) without moving wrist or hand vertices', () => {
    const g = new BufferGeometry();
    g.setAttribute(
      'position',
      new Float32BufferAttribute(
        [
          0.02, 0.01, -0.05, // palm/finger
          0.03, 0.02, 0.10,  // wrist inside cuff opening
          0.05, 0.01, 0.18,  // forearm under sleeve (+X)
          -0.05, -0.01, 0.22, // forearm under sleeve (-X)
        ],
        3,
      ),
    );
    const before = g.getAttribute('position').array.slice();
    tuckForearmSkinUnderSleeve(g);
    const pos = g.getAttribute('position');
    // Vertices at z <= 0.115 are untouched
    expect(pos.array.slice(0, 6)).toEqual(before.slice(0, 6));
    // Forearm vertices at z >= 0.16 are tucked to 55% radial distance from centerline (0, 0)
    expect(pos.getX(2)).toBeCloseTo(0.05 * 0.55, 6);
    expect(pos.getY(2)).toBeCloseTo(0.01 * 0.55, 6);
    expect(pos.getZ(2)).toBeCloseTo(0.18, 6);
    expect(pos.getX(3)).toBeCloseTo(-0.05 * 0.55, 6);
    expect(pos.getY(3)).toBeCloseTo(-0.01 * 0.55, 6);
    // Idempotent on second call
    const afterFirst = pos.array.slice();
    tuckForearmSkinUnderSleeve(g);
    expect(pos.array).toEqual(afterFirst);
  });
});
