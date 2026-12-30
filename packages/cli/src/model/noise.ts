/** Uneven ground and rough stone out of a number: smooth between points of a grid, the same for the same seed on every machine. */
const at = (x: number, y: number, z: number, seed: number): number => {
  let h =
    (Math.imul(x, 374761393) +
      Math.imul(y, 668265263) +
      Math.imul(z, 2147483647) +
      Math.imul(seed, 1274126177)) |
    0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = Math.imul(h ^ (h >>> 16), 2246822519);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967295;
};
const ease = (t: number): number => t * t * t * (t * (t * 6 - 15) + 10);
const between = (a: number, b: number, t: number): number => a + (b - a) * t;

/** From -1 to 1, a hill to a unit. */
export function hills(x: number, y: number, z: number, seed: number): number {
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  const [u, v, w] = [ease(x - i), ease(y - j), ease(z - k)];
  const row = (b: number, c: number): number =>
    between(at(i, j + b, k + c, seed), at(i + 1, j + b, k + c, seed), u);
  return between(between(row(0, 0), row(1, 0), v), between(row(0, 1), row(1, 1), v), w) * 2 - 1;
}

/** Hills with smaller hills on them, `layers` times. */
export function rough(x: number, y: number, z: number, seed: number, layers: number): number {
  let [sum, high, all] = [0, 1, 0];
  for (let n = 0; n < layers; n++) {
    const often = 2 ** n;
    sum += hills(x * often, y * often, z * often, seed + n * 101) * high;
    all += high;
    high /= 2;
  }
  return sum / all;
}
