import { describe, expect, it } from 'vitest';
import { progress, stamp, within } from './progress.mjs';

/** A clock the test moves by hand, and the lines said. */
function bench(everyS = 20) {
  let t = 100;
  const said = [];
  const p = progress({ now: () => t, write: (text) => said.push(text), everyS });
  return { p, said, pass: (s) => { t += s; } };
}

describe('what a long emulator run says of itself while it goes', () => {
  it('stamps each said line with the whole seconds since the run began', () => {
    const b = bench();
    b.p.say('first');
    b.pass(812.9);
    b.p.say('second');
    expect(b.said).toEqual(['[    0 s] first', '[  812 s] second']);
    expect(stamp(-3)).toBe('[    0 s]');
  });

  it('says "still going" inside a long step, at most once in the given seconds', () => {
    const b = bench(20);
    b.p.say('the walk begins');
    b.pass(5);
    expect(b.p.beat('the walk to the door seal', '240 ticks')).toBe(false);
    b.pass(15);
    expect(b.p.beat('the walk to the door seal', '480 ticks')).toBe(true);
    b.pass(19);
    expect(b.p.beat('the walk to the door seal', '720 ticks')).toBe(false);
    b.pass(1);
    expect(b.p.beat('the walk to the door seal')).toBe(true);
    expect(b.said).toEqual([
      '[    0 s] the walk begins',
      '[   20 s] still going: the walk to the door seal, 480 ticks',
      '[   40 s] still going: the walk to the door seal',
    ]);
  });

  it('keeps the longest stretch between two said lines and the line that ended it', () => {
    const b = bench();
    b.p.say('a');
    b.pass(7);
    b.p.say('b');
    b.pass(450);
    b.p.say('the walk check');
    b.pass(3);
    b.p.say('c');
    expect(b.p.longest()).toEqual({ seconds: 450, endedAt: 'the walk check' });
    expect(b.p.seconds()).toBe(460);
  });

  it('lets a step through that comes back in time, and clears its timer', async () => {
    const timers = [];
    const cleared = [];
    const got = await within(Promise.resolve('stepped'), 300, 'a step of 240 ticks', {
      setTimer: (fn, ms) => { timers.push(ms); return 7; },
      clearTimer: (id) => cleared.push(id),
    });
    expect(got).toBe('stepped');
    expect(timers).toEqual([300000]);
    expect(cleared).toEqual([7]);
  });

  it('stops a step that never comes back, with a line that names it', async () => {
    let fire;
    const never = new Promise(() => {});
    const waiting = within(never, 300, 'a step of 240 ticks', { setTimer: (fn) => { fire = fn; return 1; }, clearTimer: () => {} });
    fire();
    await expect(waiting).rejects.toThrow('a step of 240 ticks did not come back within 300 s: the step hangs, and the run stops itself here');
  });
});
