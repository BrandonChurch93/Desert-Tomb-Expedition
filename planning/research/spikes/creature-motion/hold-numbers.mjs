// hold-numbers.mjs: how much the creature moves while it holds a pose (a frozen hold reads as a puppet).
// For a span of frames: largest distance any part moves from its place at the start of the span, and mean speed of the fastest part.
import { perform } from './perform.js';
const span = (P, a, b, skip = [], only = null) => { const n = P.sim.partNames; let far = 0, farName = '', pathMax = 0;
  for (let i = 0; i < n.length; i++) { if (skip.some(s => n[i].startsWith(s))) continue; if (only && !only.some(s => n[i].startsWith(s))) continue; let path = 0;
    for (let f = a; f <= b; f++) { const p = P.sim.frames[f].parts, q = P.sim.frames[a].parts, r = P.sim.frames[Math.max(a, f - 1)].parts;
      const d = Math.hypot(p[i * 7] - q[i * 7], p[i * 7 + 1] - q[i * 7 + 1], p[i * 7 + 2] - q[i * 7 + 2]); if (d > far) { far = d; farName = n[i]; }
      path += Math.hypot(p[i * 7] - r[i * 7], p[i * 7 + 1] - r[i * 7 + 1], p[i * 7 + 2] - r[i * 7 + 2]); }
    pathMax = Math.max(pathMax, path); }
  return `frames ${a}-${b} (${((b - a) / 30).toFixed(2)} s): farthest any part pivot gets from its start ${(far * 1000).toFixed(0)} mm (${farName}); longest path of any pivot ${(pathMax * 1000).toFixed(0)} mm`; };
let P = perform('scorpion'); 
console.log('scorpion threat hold  ', span(P, 360, 398));
console.log('scorpion threat hold, claws, tail and body only', span(P, 360, 398, [], ['claw', 'tail', 'sting', 'body']));
console.log('scorpion threat hold, body only', span(P, 360, 398, [], ['body']));
P = perform('spider');
console.log('spider rear 1 hold    ', span(P, 200, 240));
console.log('spider rear 2 hold    ', span(P, 515, 545));
console.log('spider rear 1 hold, body only', span(P, 200, 240, [], ['body', 'ceph', 'prosoma']));
console.log('spider after strike 1 ', span(P, 258, 290));
console.log('spider dead           ', span(P, 660, 799));
