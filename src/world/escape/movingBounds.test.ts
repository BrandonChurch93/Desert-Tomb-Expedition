import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import showcase from '../../../config/showcase.json';
import { buildEscapeUnit } from './index';

const moving = ['escape_falling_ceiling_chunks', 'escape_falling_rubble_blocks', 'escape_debris_sparks'] as const;
const numbers = (s: THREE.Sphere) => [...s.center.toArray(), s.radius];

describe('bounds used for escape culling and transparent draw order', () => {
  for (const name of moving) {
    it(`tracks the actual instance matrices of ${name} after forward, backward and repeated seeks`, () => {
      const unit = buildEscapeUnit({ seed: showcase.seed, tier: 'rough', initialProgress: 0.55 });
      try {
        const mesh = unit.group.getObjectByName(name) as THREE.InstancedMesh;
        const frustum = new THREE.Frustum();
        const firstAt = new Map<number, number[]>();
        for (const frame of [177, 360, 720, 360, 177, 177]) {
          unit.update(frame / showcase.clock.captureFps);
          // Use the renderer's public frustum path. It trusts an existing object sphere.
          frustum.intersectsObject(mesh);
          const observed = numbers(mesh.boundingSphere!);
          // Box3.setFromObject() is a real consumer of the instance-level box.
          // An old non-null box is otherwise reused on the next animation frame.
          const cachedBox = new THREE.Box3().setFromObject(mesh);
          const actualBox = new THREE.Box3();
          const transform = new THREE.Matrix4();
          mesh.geometry.computeBoundingBox();
          for (let i = 0; i < mesh.count; i++) {
            mesh.getMatrixAt(i, transform);
            actualBox.union(mesh.geometry.boundingBox!.clone().applyMatrix4(transform));
          }
          actualBox.applyMatrix4(mesh.matrixWorld);
          expect(cachedBox.min.toArray(), `stale minimum at frame ${frame}`).toEqual(actualBox.min.toArray());
          expect(cachedBox.max.toArray(), `stale maximum at frame ${frame}`).toEqual(actualBox.max.toArray());
          // Independent of the cached value: rebuild from this frame's instance matrices.
          mesh.computeBoundingSphere();
          expect(observed, `stale bound at frame ${frame}`).toEqual(numbers(mesh.boundingSphere!));
          if (firstAt.has(frame)) expect(observed).toEqual(firstAt.get(frame));
          else firstAt.set(frame, observed);
        }
        expect(firstAt.get(177)).not.toEqual(firstAt.get(360));
      } finally { unit.dispose(); }
    });
  }
});
