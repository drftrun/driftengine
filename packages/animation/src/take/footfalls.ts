/**
 * When the feet of a recording are on the ground, and where they come down.
 *
 * A foot is down where it is as low as it comes and stays where it is. **How low that is comes from the recording itself**, since every
 * one of them has its floor somewhere else, and a body it was brought onto has soles of its own. Whether it stays is asked against the
 * floor's own speed: somebody recorded on a treadmill, or a movement that was made on the spot, has feet that go back at a walk's pace
 * while they carry, and it is the floor that moves there.
 */
import type { Joint } from '@driftengine/drft';
import type { PersonJoints, SideJoints } from '../alive/standing.ts';
import { jointOf, trunkOf } from '../alive/standing.ts';
import type { Frames } from './frames.ts';

/** Which foot. */
export type Side = 'left' | 'right';
export const SIDES: readonly Side[] = ['left', 'right'];

/** A foot that stands: when it comes down, when it goes, and where. */
export interface Footfall {
  readonly side: Side;
  /** When it comes down and when it leaves the ground again, in seconds. */
  readonly at: number;
  readonly until: number;
  /** Where its ball is while it stands, from where the movement begins: to the left, and ahead. */
  readonly x: number;
  readonly z: number;
}

export interface OnGround {
  /** For every picture and side, whether that foot carries. */
  readonly down: Readonly<Record<Side, Uint8Array>>;
  /** How fast the floor goes under them, in metres a second along x and z: nought where they went over ground. */
  readonly floor: readonly [number, number];
}

const LOW = 0.035;
const STILL = 0.45;

/** `slack` is how much faster than nobody's a foot that stands may go, in metres a second: of a movement that was made on the spot, whose floor never went evenly. */
export function onGround(
  frames: Frames,
  at: Float32Array,
  skeleton: readonly Joint[],
  person: PersonJoints,
  slack = 0,
): OnGround {
  const { count, joints, rate } = frames;
  const y = (f: number, j: number): number => at[(f * joints + j) * 3 + 1] as number;
  const ends = (side: SideJoints): readonly number[] => [
    jointOf(skeleton, side.toe),
    jointOf(skeleton, side.foot),
  ];
  const both = SIDES.map((side) => ends(person[side]));
  /*
   * A toe and an ankle each have their own lowest, the same for both feet, or a limp has one foot in the air. It is that of the steps round about and not of all of it: the floor of a room
   * people were recorded in may rise by a hand's breadth from one end to the other.
   */
  const ROUND = Math.round(rate * 0.45);
  const lowest = [0, 1].map((end) => {
    const line = Array.from({ length: count }, (_, f) =>
      Math.min(...both.map((feet) => y(f, feet[end] as number))),
    );
    const least = [...line].sort((a, b) => a - b)[Math.floor(count * 0.04)] as number;
    return line.map((_, f) => {
      let low = Infinity;
      for (let k = Math.max(0, f - ROUND); k <= Math.min(count - 1, f + ROUND); k += 1)
        low = Math.min(low, line[k] as number);
      return Math.min(Math.max(low, least), least + 0.14);
    });
  }) as [number[], number[]];
  const isLow = (f: number, foot: readonly number[], low = LOW): number => {
    const over = foot.map((j, end) => y(f, j) - ((lowest[end as 0 | 1] as number[])[f] as number));
    return Math.min(...over) < low ? ((over[0] as number) <= (over[1] as number) ? 0 : 1) : -1;
  };
  const speedOf = (f: number, j: number): [number, number] => {
    const [a, b] = [Math.max(0, f - 1), Math.min(count - 1, f + 1)];
    const by = rate / (b - a);
    return [0, 2].map(
      (c) =>
        ((at[(b * joints + j) * 3 + c] as number) - (at[(a * joints + j) * 3 + c] as number)) * by,
    ) as [number, number];
  };
  /*
   * What the lower of the two feet goes at in the middle of all of it: nought over ground, and the belt's own on a belt. The lower one and not every low one, since a runner's foot skims the ground for as long before
   * it is down as it stands, and goes the other way.
   */
  const all: [number, number][] = [];
  for (let f = 0; f < count; f += 1) {
    const over = both.map((foot) =>
      Math.min(
        ...foot.map((j, end) => y(f, j) - ((lowest[end as 0 | 1] as number[])[f] as number)),
      ),
    );
    const lower = (over[0] as number) <= (over[1] as number) ? 0 : 1;
    if ((over[lower] as number) > LOW * 2) continue;
    const foot = both[lower] as readonly number[];
    const end = Math.max(0, isLow(f, foot, LOW * 2));
    all.push(speedOf(f, foot[end] as number));
  }
  const middle = (c: 0 | 1): number =>
    all.map((one) => one[c]).sort((a, b) => a - b)[Math.floor(all.length / 2)] ?? 0;
  const floor: [number, number] = [middle(0), middle(1)];
  /* On a belt nobody comes anywhere: who does was on the ground, however fast their feet are. */
  const { hips } = trunkOf(skeleton, person);
  const came = Math.hypot(
    ...[0, 2].map(
      (c) => (at[((count - 1) * joints + hips) * 3 + c] as number) - (at[hips * 3 + c] as number),
    ),
  );
  if (Math.hypot(...floor) < 0.25 || came / ((count - 1) / rate) > Math.hypot(...floor) * 0.35)
    floor.fill(0);
  const down = Object.fromEntries(
    SIDES.map((side, s) => {
      const row = new Uint8Array(count);
      for (let f = 0; f < count; f += 1) {
        const foot = both[s] as readonly number[];
        const end = isLow(f, foot);
        if (end < 0) continue;
        const [x, z] = speedOf(f, foot[end] as number);
        row[f] =
          Math.hypot(x - floor[0], z - floor[1]) < STILL + slack + 0.5 * Math.hypot(...floor)
            ? 1
            : 0;
      }
      return [side, settled(row, Math.max(1, Math.round(rate * 0.05)))];
    }),
  ) as Record<Side, Uint8Array>;
  return { down, floor };
}

/** Without what is over in less than `least` pictures, either way: a foot that is told to lift for a thirtieth of a second did not. */
function settled(row: Uint8Array, least: number): Uint8Array {
  const out = row.slice();
  for (const of of [0, 1])
    for (let f = 0; f < out.length;) {
      let end = f;
      while (end < out.length && out[end] === out[f]) end += 1;
      if (out[f] === of && end - f <= least && f > 0 && end < out.length) out.fill(1 - of, f, end);
      f = end;
    }
  return out;
}

/** Each time a foot comes down. One that is down as it begins came down before, and is told at nought. */
export function footfallsOf(
  frames: Frames,
  at: Float32Array,
  { down }: OnGround,
  skeleton: readonly Joint[],
  person: PersonJoints,
): Footfall[] {
  const { count, joints, rate } = frames;
  const out: Footfall[] = [];
  for (const side of SIDES) {
    const row = down[side];
    const toe = jointOf(skeleton, person[side].toe);
    for (let f = 0; f < count; f += 1) {
      if (row[f] !== 1 || (f > 0 && row[f - 1] === 1)) continue;
      let end = f;
      while (end < count && row[end] === 1) end += 1;
      const mid = Math.min(count - 1, (f + end) >> 1);
      out.push({
        side,
        at: f / rate,
        until: end / rate,
        x: at[(mid * joints + toe) * 3] as number,
        z: at[(mid * joints + toe) * 3 + 2] as number,
      });
    }
  }
  return out.sort((a, b) => a.at - b.at);
}

/**
 * How far over the floor each picture stands, by the feet that carry in it and evenly from one of them to the next: what a floor that was not level does to a
 * recording of somebody who walked over it. Null where it is steps and no floor, two of them more than a hand's breadth apart.
 */
export function overFloor(
  frames: Frames,
  at: Float32Array,
  { down }: OnGround,
  skeleton: readonly Joint[],
  person: PersonJoints,
  built: Float32Array,
): number[] | null {
  const { count, joints } = frames;
  const stands: { readonly f: number; readonly over: number }[] = [];
  for (const side of SIDES) {
    const ends = [jointOf(skeleton, person[side].toe), jointOf(skeleton, person[side].foot)];
    for (let f = 0; f < count; f += 1) {
      if (down[side][f] !== 1) continue;
      let end = f;
      const overs: number[] = [];
      while (end < count && down[side][end] === 1) {
        /* A foot stands on its heel, on all of it and on its ball: whichever is lower is what it stands on. */
        overs.push(
          Math.min(
            ...ends.map(
              (j) => (at[(end * joints + j) * 3 + 1] as number) - (built[j * 3 + 1] as number),
            ),
          ),
        );
        end += 1;
      }
      overs.sort((a, b) => a - b);
      stands.push({ f: (f + end - 1) / 2, over: overs[overs.length >> 1] as number });
      f = end;
    }
  }
  stands.sort((a, b) => a.f - b.f);
  if (
    stands.length === 0 ||
    stands.some(
      ({ over }, i) =>
        Math.abs(over) > 0.16 ||
        (i > 0 && Math.abs(over - (stands[i - 1] as { over: number }).over) > 0.05),
    )
  )
    return null;
  return Array.from({ length: count }, (_, f) => {
    const next = stands.findIndex((one) => one.f >= f);
    if (next === 0) return (stands[0] as { over: number }).over;
    if (next < 0) return (stands.at(-1) as { over: number }).over;
    const [a, b] = [
      stands[next - 1] as { f: number; over: number },
      stands[next] as { f: number; over: number },
    ];
    const t = b.f > a.f ? (f - a.f) / (b.f - a.f) : 1;
    return a.over + (b.over - a.over) * t * t * (3 - 2 * t);
  });
}
