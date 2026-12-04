// What a long emulator run says of itself while it goes, on the error stream only, so that a run that is slow can be
// told from a run that hangs. Nothing here reaches a record, a pixel or a decision of the site: a record holds no
// wall-clock time, and these lines are not record lines. The clock is handed in, so the rule is tested without one.

/** Seconds as the stamp at the head of a said line: "[  812 s]". */
export const stamp = (seconds) => `[${String(Math.max(0, Math.floor(seconds))).padStart(5, ' ')} s]`;

/**
 * progress({ now, write, everyS }): `now()` gives seconds, `write(text)` says one line.
 *   say(line)            says the line at once, stamped with the seconds since the run began
 *   beat(what, detail)   inside a long step: says "still going" at most once in `everyS` seconds
 *   longest()            the longest stretch between two said lines so far, and the line it ended at
 */
export function progress({ now, write, everyS = 20 }) {
  const began = now();
  let last = began;
  let gap = { seconds: 0, endedAt: '' };
  const out = (text) => {
    const t = now();
    if (t - last > gap.seconds) gap = { seconds: t - last, endedAt: text };
    last = t;
    write(`${stamp(t - began)} ${text}`);
  };
  return {
    say(line) { out(String(line)); },
    beat(what, detail = '') {
      if (now() - last < everyS) return false;
      out(`still going: ${what}${detail ? `, ${detail}` : ''}`);
      return true;
    },
    longest() { return { seconds: gap.seconds, endedAt: gap.endedAt }; },
    seconds() { return now() - began; },
  };
}

/**
 * within(promise, seconds, what): the promise, or an error once `seconds` have passed without it. A step of the
 * session that never comes back (the page gives no frame) then stops the run with a line that names the step,
 * where before the run stood still until it was cut from outside.
 */
export function within(promise, seconds, what, { setTimer = setTimeout, clearTimer = clearTimeout } = {}) {
  let timer;
  const late = new Promise((_, reject) => {
    timer = setTimer(() => reject(new Error(`${what} did not come back within ${seconds} s: the step hangs, and the run stops itself here`)), seconds * 1000);
  });
  return Promise.race([promise, late]).finally(() => clearTimer(timer));
}
