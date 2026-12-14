/**
 * The version of a game: three numbers, as `1.4.0`, that only go up.
 *
 * It is the maker's and not the format's. A player reads it on the first screen and can say which game they have; a place
 * that serves games takes a new one only where it is higher; and two machines that play together can refuse each other where
 * theirs differ, because the same inputs are the same run in one version of a game and not across two.
 */

const SHAPE = /^(\d{1,5})\.(\d{1,5})\.(\d{1,5})$/;

export const isVersion = (said: string): boolean => SHAPE.test(said);

const numbers = (said: string): readonly [number, number, number] => {
  const found = SHAPE.exec(said);
  return found === null ? [0, 0, 0] : [Number(found[1]), Number(found[2]), Number(found[3])];
};

/** Above nought where the first is the newer, below where the second is, and nought where they are one. */
export function compareVersions(a: string, b: string): number {
  const [x, y] = [numbers(a), numbers(b)];
  return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
}

/** The next one after it, for a small change: `1.4.0` and then `1.4.1`. */
export function nextVersion(said: string): string {
  const [major, minor, patch] = numbers(said);
  return `${major}.${minor}.${patch + 1}`;
}
