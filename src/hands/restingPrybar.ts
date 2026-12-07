import { Matrix4, Mesh, Vector3, type Object3D } from 'three';

const surfaces = new WeakMap<Object3D, { asset: Object3D | undefined; low: number }>();

/** The long local Y axis lies along the stone; local X becomes the height.
 * Measure the actual visible model only once, and again when the hero replaces the fallback. */
export function restPrybarOnFloor(bar: Object3D, floorY: number) {
  const asset = bar.children.find(c => c.name === 'hero_tool_prybar');
  let contact = surfaces.get(bar);
  if (!contact || contact.asset !== asset) {
    bar.updateWorldMatrix(true, true);
    const inv = bar.matrixWorld.clone().invert(), relative = new Matrix4(), v = new Vector3();
    let low = Infinity;
    for (const c of bar.children) c.traverseVisible(o => {
      if (!(o instanceof Mesh)) return;
      const p = o.geometry.getAttribute('position');
      relative.multiplyMatrices(inv, o.matrixWorld);
      for (let i = 0; i < p.count; i++) low = Math.min(low, v.fromBufferAttribute(p,i).applyMatrix4(relative).x);
    });
    contact = { asset, low: Number.isFinite(low) ? low : 0 };
    surfaces.set(bar,contact);
  }
  bar.rotation.set(0, .46, Math.PI / 2, 'YXZ');
  bar.position.y = floorY - contact.low * bar.scale.x;
}
