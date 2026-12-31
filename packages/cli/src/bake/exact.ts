/**
 * What of a model comes back out of its `.drft` to the last bit, and what was rounded and by how much. One responsibility: to say it.
 *
 * Whoever keeps something beside a model that was worked out from its numbers, a hash of them or a list of its faces, has to know: with a point moved by a two hundredth of a millimetre every
 * hash is another one, and nothing looks wrong.
 */
import type { DrftAsset, DrftSource } from '@driftengine/drft';

/** One kind of array, and how far the farthest of its numbers is from what was written. */
export interface Rounded {
  readonly name: string;
  readonly by: number;
}
export interface Exactness {
  /** Names as `MeshData` and a clip have them. */
  readonly exact: readonly string[];
  readonly rounded: readonly Rounded[];
  /** Every triangle is there, at its number and with its three vertices, and some begin at another of them: a freedom that packing takes. */
  readonly turnsTriangles: boolean;
}

const isNumbers = (
  value: unknown,
): value is Float32Array | Uint32Array | Uint8Array | Uint16Array =>
  ArrayBuffer.isView(value) && !(value instanceof DataView);

/** How far two arrays are apart: nought where every bit is the same. What one has and the other has not is told by neither. */
function apart(one: ArrayLike<number>, other: ArrayLike<number>): number {
  let most = 0;
  for (let i = 0; i < one.length; i++) {
    const off = Math.abs((one[i] as number) - (other[i] as number));
    if (off > most) most = off;
  }
  return most;
}

/** `told` is what was written and `back` what a reader has of it. */
export function exactnessOf(told: DrftSource, back: DrftAsset): Exactness {
  const by = new Map<string, number>();
  let turnsTriangles = false;
  const take = (name: string, one: unknown, other: unknown): void => {
    if (!isNumbers(one) || !isNumbers(other) || one.length !== other.length || one.length === 0)
      return;
    by.set(name, Math.max(by.get(name) ?? 0, apart(one, other)));
  };
  told.meshes.forEach((mesh, at) => {
    const read = back.meshes[at] as unknown as Record<string, unknown> | undefined;
    if (read === undefined) return;
    for (const [name, values] of Object.entries(mesh)) {
      const other = read[name];
      if (name === 'indices' && isNumbers(values) && isNumbers(other) && turned(values, other)) {
        turnsTriangles = true;
        by.set(name, by.get(name) ?? 0);
      } else take(name, values, other);
    }
  });
  (told.clips ?? []).forEach((clip, at) => {
    clip.tracks.forEach((track, t) => {
      const read = back.clips[at]?.tracks[t] as unknown as Record<string, unknown> | undefined;
      if (read === undefined) return;
      for (const [name, values] of Object.entries(track))
        take(`movement ${name}`, values, read[name]);
    });
  });
  const all = [...by].sort(([a], [b]) => a.localeCompare(b));
  return {
    exact: all.filter(([, off]) => off === 0).map(([name]) => name),
    rounded: all.filter(([, off]) => off > 0).map(([name, off]) => ({ name, by: off })),
    turnsTriangles,
  };
}

/** Whether two lists have the same triangles in the same places and not all of them begun at the same corner. */
function turned(one: ArrayLike<number>, other: ArrayLike<number>): boolean {
  if (one.length !== other.length) return false;
  let isAny = false;
  for (let i = 0; i < one.length; i += 3) {
    const by = [0, 1, 2].find((k) =>
      [0, 1, 2].every((c) => one[i + ((c + k) % 3)] === other[i + c]),
    );
    if (by === undefined) return false;
    isAny ||= by > 0;
  }
  return isAny;
}

/** A number in one digit and never less than it is. */
function atMost(by: number): string {
  const digit = 10 ** Math.floor(Math.log10(by));
  return (Math.ceil(by / digit - 1e-9) * digit).toPrecision(1);
}

export function tellExactness({ exact, rounded, turnsTriangles }: Exactness): string {
  const corners = turnsTriangles ? '; a triangle may begin at another of its corners' : '';
  if (rounded.length === 0) return `every number of it comes back to the last bit${corners}`;
  const off = rounded.map(({ name, by }) => `${name} ${atMost(by)}`).join(', ');
  return `rounded, by at most: ${off}. To the last bit: ${exact.join(', ') || 'nothing'}${corners}`;
}
