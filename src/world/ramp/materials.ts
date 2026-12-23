// The material of the one mesh the Entry Ramp still makes in code: its hanging dust (kit/04-LOOK.md).

import * as THREE from 'three';
import { softenMoteMaterial } from '../shared/softMotes';

export interface RampMaterials {
  readonly dustMote: THREE.MeshBasicMaterial;
  readonly dispose: () => void;
}

/**
 * The floor, wall, ceiling, frieze, sand, trap-stone, dart-hole, bronze, iron, rubble and ember materials went with
 * their meshes (Ruling 538rp, 494rz): the made ramp brings its own. The foot wall's stone, the two cone-flame
 * materials and the web's went with theirs (Ruling 538rz), and so did the gold, the clay and the shaft's sheet of
 * the three of Ruling 538ro part B item 3. No texture is made in code for the ramp any more.
 */
export function createRampMaterials(): RampMaterials {
  const dustMote = softenMoteMaterial(
    new THREE.MeshBasicMaterial({
      name: 'ramp_dust_mote',
      color: 0xe4b668,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
    }),
  );

  return {
    dustMote,
    dispose: () => {
      dustMote.dispose();
    },
  };
}
