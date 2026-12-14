import { describe, it, expect } from 'vitest';
import {
  checkPartsZeroStandins,
  evaluatePreviewProbe,
  findFreezeRecord,
} from './gates/phase-6.mjs';

describe('tools/gates/phase-6.mjs helpers', () => {
  it('checks zero stand-ins across all config.units', () => {
    const config = { units: { camp: {}, keyroom: {} } };
    const clean = {
      units: {
        camp: { parts: [{ id: 'camp.tent', state: 'built' }] },
        keyroom: { parts: [{ id: 'keyroom.slab', state: 'built' }] },
      },
    };
    expect(checkPartsZeroStandins(clean, config).ok).toBe(true);

    const dirty = {
      units: {
        camp: { parts: [{ id: 'camp.tent', state: 'stand-in' }] },
        keyroom: { parts: [{ id: 'keyroom.slab', state: 'built' }] },
      },
    };
    const res = checkPartsZeroStandins(dirty, config);
    expect(res.ok).toBe(false);
    expect(res.standIns).toEqual(['camp.tent']);
  });

  it('evaluates whole-film ffprobe output against config.film.maxSeconds and config.film.fps', () => {
    const config = { film: { maxSeconds: 180, fps: 30 } };
    expect(
      evaluatePreviewProbe({ streams: [{ codec_type: 'video', duration: '165.0', nb_frames: '4950' }] }, config).ok,
    ).toBe(true);
    expect(
      evaluatePreviewProbe({ streams: [{ codec_type: 'video', duration: '185.0', nb_frames: '5550' }] }, config).ok,
    ).toBe(false);
    expect(
      evaluatePreviewProbe({ streams: [{ codec_type: 'video', duration: '165.0', nb_frames: '4000' }] }, config).ok,
    ).toBe(false);
  });

  it('detects freeze commit SHA in kit/PROGRESS.md', () => {
    expect(findFreezeRecord('- Freeze: frozen on commit 0cd69f7a9ded').found).toBe(true);
    expect(findFreezeRecord('- Freeze: not reached').found).toBe(false);
    expect(findFreezeRecord('- Keep uninstalled bronze a1df7c91. no retry on frozen host.').found).toBe(false);
  });
});
