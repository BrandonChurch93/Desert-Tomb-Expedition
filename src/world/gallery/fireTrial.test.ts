import { describe, expect, it } from 'vitest';
import { galleryFireTrialFlags, galleryFireTrialFor } from './fireTrial';

describe('gallery fire-state trial (capture only)', () => {
  it('stays off in free play, autopilot, the headset and a plain page, even when asked', () => {
    for (const search of ['', '?mode=live', '?mode=live&tier=rough', '?mode=autopilot', '?tier=film', '?mode=probe']) {
      expect(galleryFireTrialFor(search, 'all')).toBe(false);
    }
  });

  it('stays off on a capture page unless a tool asks for it by name', () => {
    for (const asked of [undefined, null, '', true, 1, 'ALL', 'on']) {
      expect(galleryFireTrialFor('?mode=capture&tier=film&scene=blockout', asked)).toBe(false);
    }
  });

  it('is on only for a capture page that was asked', () => {
    expect(galleryFireTrialFor('?mode=capture&tier=film&scene=blockout', 'all')).toBe(true);
  });

  it('hands back the very same flags when off and lights every fire when on, adding none', () => {
    const state = [false, true, false, false];
    expect(galleryFireTrialFlags(state, false)).toBe(state);
    expect(galleryFireTrialFlags(state, true)).toEqual([true, true, true, true]);
    expect(state).toEqual([false, true, false, false]);
  });
});
