/**
 * When a storm's lightning strikes and where, from the clock alone: the bolts are drawn by it and the thunder is heard by
 * it, and the two agree because neither keeps a schedule of its own.
 *
 * Strike n comes at n intervals give or take four tenths of one, so they are never closer than a fifth of an interval and
 * a minute holds about as many as were asked for. Each lands somewhere round whoever looks, far enough off that it is
 * weather rather than a weapon. What it gives up is aiming: a game that wants a strike on a tower wants a rule, and this
 * says nothing about where anything stands.
 */

/** How fast thunder comes, in metres a second. */
export const SOUND_SPEED = 343;

const hash = (n: number): number => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/** When strike n comes, in seconds of the clock. */
export function strikeTime(n: number, perMinute: number): number {
  const every = 60 / perMinute;
  return (n + 0.8 * (hash(n) - 0.5)) * every;
}

/** The last strike at or before a moment, or -1 for none yet. */
export function lastStrike(seconds: number, perMinute: number): number {
  if (perMinute <= 0 || seconds < 0) return -1;
  let n = Math.floor(seconds / (60 / perMinute)) + 1;
  while (n >= 0 && strikeTime(n, perMinute) > seconds) n -= 1;
  return n;
}

/** Where strike n lands from whoever looks: which way, in radians about the up axis, and how far, in metres. */
export function strikePlace(n: number): { readonly bearing: number; readonly distance: number } {
  return { bearing: hash(n + 17) * Math.PI * 2, distance: 45 + hash(n + 41) * 70 };
}
