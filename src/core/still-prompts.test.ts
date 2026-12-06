import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { shouldHidePromptsForStill, withStillPromptsHidden } from './engine.js';

describe('Task 95: still views hide world-space prompts and restore them after', () => {
  it('hides prompts for non-message still views (including camp.walk.crate and clay views)', () => {
    expect(shouldHidePromptsForStill('camp.walk.crate')).toBe(true);
    expect(shouldHidePromptsForStill('camp.fit')).toBe(true);
    expect(shouldHidePromptsForStill('camp.test')).toBe(true);
    expect(shouldHidePromptsForStill('camp.walk.crate.clay')).toBe(true);
    expect(shouldHidePromptsForStill('gallery.look')).toBe(true);
  });

  it('keeps prompts visible for message-reading test views', () => {
    expect(shouldHidePromptsForStill('msg-bright')).toBe(false);
    expect(shouldHidePromptsForStill('msg-dark')).toBe(false);
  });

  it('hides a messages group (holding msg_prybar_take) during still draw and restores it after', () => {
    const messagesGroup = new THREE.Group();
    messagesGroup.name = 'world-messages';
    const prompt = new THREE.Sprite();
    prompt.name = 'msg_prybar_take';
    messagesGroup.add(prompt);
    messagesGroup.visible = true;

    let visibleDuringStill: boolean | null = null;
    const result = withStillPromptsHidden(messagesGroup, true, () => {
      visibleDuringStill = messagesGroup.visible;
      return 'drawn';
    });

    expect(result).toBe('drawn');
    expect(visibleDuringStill).toBe(false);
    expect(messagesGroup.visible).toBe(true);
  });

  it('restores messages group visibility even if the draw throws', () => {
    const messagesGroup = new THREE.Group();
    messagesGroup.visible = true;

    expect(() =>
      withStillPromptsHidden(messagesGroup, true, () => {
        expect(messagesGroup.visible).toBe(false);
        throw new Error('draw failed');
      }),
    ).toThrow('draw failed');
    expect(messagesGroup.visible).toBe(true);
  });

  it('leaves prompts untouched during live walk draws (hide=false)', () => {
    const messagesGroup = new THREE.Group();
    messagesGroup.visible = true;

    let visibleDuringWalk: boolean | null = null;
    withStillPromptsHidden(messagesGroup, false, () => {
      visibleDuringWalk = messagesGroup.visible;
    });

    expect(visibleDuringWalk).toBe(true);
    expect(messagesGroup.visible).toBe(true);
  });
});
