// Which line of take words the scene draws, as the emulator's runs must pick it.
// The scene draws at most one line of words (src/scenes/blockout.ts, where it syncs the floating messages): a message
// that is not a take message goes first; of the take messages it draws the one whose THING is nearest the walker, by
// the distance in three dimensions from the walker's feet to the thing (walkerDistanceM, src/hands/tools.ts), and only
// within 2.5 m. The words themselves stand beside the thing (CRATE_MESSAGE_OFFSETS), so "the words nearest the walker
// on the ground plan" can be another thing's: measured at the open crate in the headset emulator on Dec 3, where the
// rooms run picked the disc's words and the scene drew the torch's (the lead's follow-up 15).

/** The scene's reach for a take line, in metres: TAKE_PROMPT_REACH_M in src/scenes/blockout.ts. */
export const TAKE_LINE_REACH_M = 2.5;

/**
 * The take message the scene draws, from a session report's messages, tools and walker, with the distance it is picked
 * by; null where the scene draws no take line (no take message within reach, or a message of another kind stands).
 */
export function takeLineTheSceneDraws(messages, tools, walker, reachM = TAKE_LINE_REACH_M) {
  if (messages.some((m) => m.kind !== 'take')) return null;
  let message = null;
  let distanceM = Infinity;
  for (const m of messages) {
    const p = tools[m.thing] && tools[m.thing].position;
    if (!p) continue;
    const d = Math.hypot(p[0] - walker.x, p[1] - walker.y, p[2] - walker.z);
    if (d <= reachM && d < distanceM) { distanceM = d; message = m; }
  }
  return message ? { message, distanceM } : null;
}

/** The take message whose words stand nearest the walker on the ground plan: NOT the scene's rule; kept to show the difference. */
export function takeWordsNearestOnTheGroundPlan(messages, walker) {
  const d = (m) => Math.hypot(m.worldPosition[0] - walker.x, m.worldPosition[2] - walker.z);
  return messages.filter((m) => m.kind === 'take').sort((a, b) => d(a) - d(b))[0] ?? null;
}
