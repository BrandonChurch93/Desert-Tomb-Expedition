import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { BlockoutScene } from './blockout';
import { MESSAGE_VISUAL_STYLE, type WorldMessagePlacement } from '../hands';

function makeTorchPrompt(text: string, x: number, z: number): WorldMessagePlacement {
  return {
    thing: 'torch',
    kind: 'take',
    text,
    worldPosition: [x, -1.0, z],
    atReadingDistance: true,
    strongShadow: true,
    style: MESSAGE_VISUAL_STYLE,
    walkerDistanceM: 1.5,
    opacity: 1,
  };
}

describe('BlockoutScene prompt sprite reuse (Ruling 538mw)', () => {
  it('reuses the exact same Sprite and SpriteMaterial across Gallery torch prompt enter/leave cycles without disposing while the scene lives', () => {
    const scene = new BlockoutScene(1922, 'rough');
    try {
      const sync = (scene as unknown as { syncWorldMessages: (m: readonly WorldMessagePlacement[]) => void })
        .syncWorldMessages.bind(scene);

      // 1. Prompt enters at pillar 2 torch
      sync([makeTorchPrompt('E: Light wall torch', -3.4, -77.35)]);
      expect(scene.messagesGroup.children.length).toBe(1);
      const firstSprite = scene.messagesGroup.children[0] as THREE.Sprite;
      expect(firstSprite.name).toBe('msg_torch_take');
      expect(firstSprite.visible).toBe(true);
      const firstMaterial = firstSprite.material as THREE.SpriteMaterial;
      const disposeSpy = vi.spyOn(firstMaterial, 'dispose');

      // 2. Prompt leaves between pillars -> hidden & detached, NEVER disposed
      sync([]);
      expect(scene.messagesGroup.children.length).toBe(0);
      expect(firstSprite.visible).toBe(false);
      expect(disposeSpy).not.toHaveBeenCalled();

      // 3. Prompt re-enters at pillar 3 torch -> exact same Sprite & SpriteMaterial reused at new position
      sync([makeTorchPrompt('E: Light wall torch', 3.4, -80.85)]);
      expect(scene.messagesGroup.children.length).toBe(1);
      const secondSprite = scene.messagesGroup.children[0] as THREE.Sprite;
      expect(secondSprite).toBe(firstSprite);
      expect(secondSprite.material).toBe(firstMaterial);
      expect(secondSprite.visible).toBe(true);
      expect(secondSprite.position.x).toBeCloseTo(3.4, 5);
      expect(secondSprite.position.z).toBeCloseTo(-80.85, 5);
      expect(disposeSpy).not.toHaveBeenCalled();

      // 4. Headset-session text variant also reuses its own SpriteMaterial across enter/leave
      sync([makeTorchPrompt('Light wall torch', -3.4, -84.35)]);
      expect(scene.messagesGroup.children.length).toBe(1);
      const xrSprite = scene.messagesGroup.children[0] as THREE.Sprite;
      const xrMaterial = xrSprite.material as THREE.SpriteMaterial;
      const xrDisposeSpy = vi.spyOn(xrMaterial, 'dispose');
      expect(xrSprite).not.toBe(firstSprite);
      expect(disposeSpy).not.toHaveBeenCalled();

      sync([]);
      expect(scene.messagesGroup.children.length).toBe(0);
      expect(xrDisposeSpy).not.toHaveBeenCalled();

      sync([makeTorchPrompt('Light wall torch', 3.4, -87.85)]);
      expect(scene.messagesGroup.children[0]).toBe(xrSprite);
      expect((scene.messagesGroup.children[0] as THREE.Sprite).material).toBe(xrMaterial);
      expect(xrDisposeSpy).not.toHaveBeenCalled();

      // 5. Scene teardown disposes each cached SpriteMaterial cleanly once
      scene.dispose();
      expect(disposeSpy).toHaveBeenCalledTimes(1);
      expect(xrDisposeSpy).toHaveBeenCalledTimes(1);
    } finally {
      scene.dispose();
    }
  });
});
