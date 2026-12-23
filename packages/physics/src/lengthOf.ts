/** How long three numbers are together, by a square root: `Math.hypot` is rounded as each browser likes, and a set-up is to be the same in all. */
export const lengthOf = (x: number, y: number, z: number): number =>
  Math.sqrt(x * x + y * y + z * z);
