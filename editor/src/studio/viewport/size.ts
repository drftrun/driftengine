/**
 * How tall to make a model that has just been dropped in.
 *
 * A file does not say what its numbers are: the same car is 5 long from one program, 497 from another and 4,970 from a
 * third, for metres, centimetres and millimetres. Most are in metres and are left alone. One that would be larger than
 * a house or smaller than a hand is taken to be in the first unit that makes it neither.
 */
const LEAST = 0.15;
const MOST = 30;
const UNITS = [
  ['centimetres', 0.01],
  ['millimetres', 0.001],
  ['inches', 0.0254],
  ['hundreds of metres', 100],
] as const;

export interface Sized {
  /** For the component's `height`, in metres. */
  readonly height: number;
  readonly unit: string | null;
  /** Its longest side as the file has it, and as it is now. */
  readonly was: number;
  readonly now: number;
}

/** Another height for a model with these bounds, or null where the size it was made at will do. */
export function sensibleSize(
  bounds: readonly [number, number, number, number, number, number],
): Sized | null {
  const [x0, y0, z0, x1, y1, z1] = bounds;
  const tall = y1 - y0;
  const was = Math.max(x1 - x0, tall, z1 - z0);
  if (!Number.isFinite(was) || was <= 0 || tall <= 0 || (was >= LEAST && was <= MOST)) return null;
  const found = UNITS.find(([, scale]) => was * scale >= LEAST && was * scale <= MOST);
  const scale = found?.[1] ?? 2 / was;
  return { height: tall * scale, unit: found?.[0] ?? null, was, now: was * scale };
}
