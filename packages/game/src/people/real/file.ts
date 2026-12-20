/**
 * The one person a real body is made from, unpacked: their shape, how it goes over into others, their hair and what they
 * wear, as plain arrays by name. `tools/people/pack.py` writes it and says what each is.
 * Where it comes from is `bytes.ts`.
 */

type Kind = 'i8' | 'u8' | 'i16' | 'u16';

interface Head {
  /** Each array's kind, where it begins, how many it has, and what one of its steps is worth. */
  readonly arrays: Readonly<Record<string, readonly [Kind, number, number, number]>>;
  readonly joints: readonly string[];
  /** The first point that is the head's, which the ways faces differ are told from. */
  readonly head: number;
  readonly ways: number;
  /** How many pieces a lock's line is in. */
  readonly steps: number;
  readonly cuts: readonly string[];
  readonly clothes: Readonly<Record<string, { readonly points: number }>>;
  /** Places on the face that have names: the corners of the eyes, the brows, the lips. */
  readonly marks: readonly number[];
  /** Where each joint is, in the man and in the woman. */
  readonly bound: Readonly<
    Record<'male' | 'female', readonly (readonly [number, number, number])[]>
  >;
  readonly ball: Readonly<Record<'male' | 'female', number>>;
}

export interface PersonFile {
  readonly head: Head;
  /** An array as it is stored, for numbers that are counted: corners, joints, bits. */
  whole(name: string): Int8Array | Uint8Array | Int16Array | Uint16Array;
  /** An array in metres, or in whatever it is measured in. Kept once asked for. */
  real(name: string): Float32Array;
  has(name: string): boolean;
}

const KINDS = { i8: Int8Array, u8: Uint8Array, i16: Int16Array, u16: Uint16Array } as const;

export function readPerson(bytes: Uint8Array<ArrayBuffer>): PersonFile {
  const length = new DataView(bytes.buffer, bytes.byteOffset).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(bytes.subarray(4, 4 + length))) as Head;
  const from = bytes.byteOffset + 4 + length;
  const kept = new Map<string, Float32Array>();
  const whole: PersonFile['whole'] = (name) => {
    const entry = head.arrays[name];
    if (entry === undefined) throw new Error(`people: there is no ${name} in the person file`);
    const [kind, at, count] = entry;
    return new KINDS[kind](bytes.buffer, from + at, count);
  };
  return {
    head,
    whole,
    has: (name) => head.arrays[name] !== undefined,
    real(name) {
      let made = kept.get(name);
      if (made === undefined) {
        const scale = head.arrays[name]?.[3] ?? 1;
        made = Float32Array.from(whole(name), (one) => one * scale);
        kept.set(name, made);
      }
      return made;
    },
  };
}
