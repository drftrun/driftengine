/**
 * Recorded people as they are kept: every unbroken stretch of movement at thirty frames a second, each joint as how its segment
 * lies and not how any one body's joint turned, so that whoever comes next can take it up. Written by
 * `tools/motion-recordings/pack.py`, which says the form.
 */
import type { Part } from './person.ts';
import type { Q } from './turns.ts';

/** What is recorded of a person, in the order it is written. The two spines are told as turns, as are the neck's. */
export const RECORDED = [
  'hips',
  'spine1',
  'spine2',
  'chest',
  'neck',
  'head',
  'clavicle.L',
  'upperArm.L',
  'forearm.L',
  'hand.L',
  'thigh.L',
  'shin.L',
  'foot.L',
  'clavicle.R',
  'upperArm.R',
  'forearm.R',
  'hand.R',
  'thigh.R',
  'shin.R',
  'foot.R',
] as const satisfies readonly (Part | 'spine1' | 'spine2')[];
export const RECORDED_RATE = 30;

/** A file of recorded people, as it is in memory. */
export interface Recordings {
  readonly frames: number;
  /** Where each unbroken stretch begins, and after the last of them where it ends. */
  readonly starts: Uint32Array;
  /** The hips, three numbers a frame, in 1/4000 of a metre. */
  readonly hips: Int16Array;
  /** Each joint's frames after the last one's. */
  readonly turns: Uint32Array;
}

const MAGIC = 0x4c505044;

/** Read a file of them. Throws where it is something else or stops short. */
export function readRecordings(bytes: ArrayBuffer): Recordings {
  const head = bytes.byteLength >= 20 ? new Uint32Array(bytes, 0, 5) : new Uint32Array(5);
  const [magic, version, frames, runs, joints] = head as unknown as [
    number,
    number,
    number,
    number,
    number,
  ];
  if (magic !== MAGIC) throw new Error('readRecordings: this is not a file of recorded people');
  if (version !== 1 || joints !== RECORDED.length)
    throw new Error(
      `readRecordings: version ${version} with ${joints} joints is not one this reads`,
    );
  const hipsAt = 20 + runs * 4;
  const turnsAt = hipsAt + frames * 6 + (frames % 2) * 2;
  if (bytes.byteLength !== turnsAt + frames * joints * 4)
    throw new Error('readRecordings: the file stops short');
  const starts = new Uint32Array(runs + 1);
  new Uint32Array(bytes, 20, runs).forEach((long, i) => {
    starts[i + 1] = (starts[i] as number) + long;
  });
  return {
    frames,
    starts,
    hips: new Int16Array(bytes, hipsAt, frames * 3),
    turns: new Uint32Array(bytes, turnsAt, frames * joints),
  };
}

/**
 * The same of a file as it comes over a wire, packed with gzip or not. Packed, the file is two thirds of itself, whatever the
 * server that sends it does or does not do of its own.
 */
export async function openRecordings(bytes: ArrayBuffer): Promise<Recordings> {
  const [a, b] = new Uint8Array(bytes, 0, Math.min(2, bytes.byteLength));
  if (a !== 0x1f || b !== 0x8b) return readRecordings(bytes);
  const open = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return readRecordings(await new Response(open).arrayBuffer());
}

const HALF = 1023 / 2;
/** One turn out of its thirty-two bits, into `out`. */
export function unpack(bits: number, out: Q): Q {
  const left = bits >>> 30;
  let [sum, at] = [0, 0];
  for (let c = 0; c < 4; c += 1) {
    if (c === left) continue;
    const v = (((bits >>> (at * 10)) & 1023) / HALF - 1) * Math.SQRT1_2;
    out[c] = v;
    sum += v * v;
    at += 1;
  }
  out[left] = Math.sqrt(Math.max(0, 1 - sum));
  return out;
}
