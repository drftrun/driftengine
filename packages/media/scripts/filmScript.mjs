/**
 * What is pressed while a page is filmed, and at which picture: a list of moments in seconds, turned into what the browser is told before each picture.
 *
 * By the film's clock and by no other, so that a key held for a second is held for sixty pictures at sixty a second and for twenty-four at twenty-four,
 * and the same game is played at both. Seconds count from the first picture that is kept, and one that is less than nothing is while the film is getting
 * under way.
 */
import { keyOf } from '@driftengine/core/scripts/play.mjs';

/** How long a tap of a key or a click is held, in seconds: as short as a person does it, and long enough for a step of any game to see it. */
const TAP = 0.05;

const isAt = (at) => Array.isArray(at) && at.length === 2 && at.every(Number.isFinite);

/** What each word of a moment asks for: `now` at its picture, and `later` when it is let go of. */
const WORDS = {
  hold: (codes) => {
    codes.forEach(keyOf);
    return { now: { hold: codes } };
  },
  tap: (code) => {
    keyOf(code);
    return { now: { press: code }, later: { release: code } };
  },
  move: (at) => ({ now: { mouse: 'mouseMoved', at } }),
  down: (at) => ({ now: { mouse: 'mousePressed', at } }),
  up: (at) => ({ now: { mouse: 'mouseReleased', at } }),
  click: (at) => ({
    now: { mouse: 'mousePressed', at },
    later: { mouse: 'mouseReleased', at },
  }),
  touch: (points) => ({ now: { touch: points } }),
  run: (what) => ({
    now: { run: typeof what === 'function' ? `(${what})()` : String(what) },
  }),
};

/**
 * The script by pictures: a map from a picture to what is done before it, in the order it was written. Picture 0 is the first that is kept, and none is
 * before `-before`.
 */
export function planScript(script, fps, before = 0) {
  const plan = new Map();
  const put = (at, what) => {
    /* The first picture that is not before it, but for what a sum of tenths is off by. */
    const picture = Math.max(-before, Math.ceil(at * fps - 1e-6));
    if (!plan.has(picture)) plan.set(picture, []);
    plan.get(picture).push(what);
  };
  for (const moment of script) {
    const { at, ...asked } = moment;
    const told = JSON.stringify(moment);
    if (!Number.isFinite(at))
      throw new Error(`film: ${told} has no \`at\`, which is when it happens, in seconds`);
    const words = Object.keys(asked);
    if (words.length === 0) throw new Error(`film: ${told} does nothing`);
    for (const word of words) {
      const does = WORDS[word];
      if (does === undefined)
        throw new Error(
          `film: ${told} has "${word}", which is none of ${Object.keys(WORDS).join(', ')}`,
        );
      if (['move', 'down', 'up', 'click'].includes(word) && !isAt(asked[word]))
        throw new Error(`film: ${told} wants a place, as [x, y] in pixels from the top left`);
      const { now, later } = does(asked[word]);
      put(at, now);
      if (later !== undefined) put(at + TAP, later);
    }
  }
  return new Map([...plan].sort(([a], [b]) => a - b));
}
