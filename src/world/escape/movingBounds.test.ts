import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import showcase from '../../../config/showcase.json';
import { buildEscapeUnit } from './index';

const moving = ['escape_falling_ceiling_chunks', 'escape_falling_rubble_blocks', 'escape_debris_sparks'] as const;
const numbers = (s: THREE.Sphere) => [...s.center.toArray(), s.radius];
const boxNumbers = (b: THREE.Box3) => [...b.min.toArray(), ...b.max.toArray()];

describe('bounds used for escape culling and transparent draw order', () => {
  for (const name of moving) {
    it(`tracks the actual instance matrices of ${name} after forward, backward and repeated seeks`, () => {
      const unit = buildEscapeUnit({ seed: showcase.seed, tier: 'rough', initialProgress: 0.55 });
      try {
        const mesh = unit.group.getObjectByName(name) as THREE.InstancedMesh;
        const frustum = new THREE.Frustum();
        const firstSphereAt = new Map<number, number[]>();
        const firstBoxAt = new Map<number, number[]>();
        for (const frame of [177, 360, 720, 360, 177, 177]) {
          unit.update(frame / showcase.clock.captureFps);
          // Use the renderer's public frustum path. It trusts an existing object sphere.
          frustum.intersectsObject(mesh);
          const observedSphere = numbers(mesh.boundingSphere!);
          // Independent of the cached value: rebuild from this frame's instance matrices.
          mesh.computeBoundingSphere();
          expect(observedSphere, `stale boundingSphere at frame ${frame}`).toEqual(numbers(mesh.boundingSphere!));
          if (firstSphereAt.has(frame)) expect(observedSphere).toEqual(firstSphereAt.get(frame));
          else firstSphereAt.set(frame, observedSphere);

          // Portal culling and Box3 readers trust a non-null InstancedMesh.boundingBox.
          // finishInstanceUpdate must invalidate boundingBox so it is recomputed from current matrices.
          expect(mesh.boundingBox, `uninvalidated boundingBox at frame ${frame}`).toBeNull();
          mesh.computeBoundingBox();
          const observedBox = boxNumbers(mesh.boundingBox!);
          if (firstBoxAt.has(frame)) expect(observedBox).toEqual(firstBoxAt.get(frame));
          else firstBoxAt.set(frame, observedBox);
        }
        expect(firstSphereAt.get(177)).not.toEqual(firstSphereAt.get(360));
        expect(firstBoxAt.get(177)).not.toEqual(firstBoxAt.get(360));
      } finally { unit.dispose(); }
    });
  }
});
