/**
 * Everybody who was recorded, put on one body, to be asked which of them was nearest to doing something.
 *
 * What makes a pose that pose is where a person's parts are from their hips, seen the way the hips face: fourteen places and
 * how high the hips are. What makes a movement that movement is how fast all of those go as well. Both are worked out once for
 * a body, and a person's mirror image is not kept: what is asked for is mirrored instead, which is the same question.
 */
import { handOf } from './reach.ts';
import type { Movement } from './movement.ts';
import { placeFrame, placeOf, placesOf, setTurn, still } from './movement.ts';
import type { Part, PersonRig } from './person.ts';
import { SIDES } from './person.ts';
import type { Recordings } from './recordings.ts';
import { RECORDED, unpack } from './recordings.ts';
import type { Q, V } from './turns.ts';
import { about, back, between, joined, plus, turned } from './turns.ts';

export const MARKS = [
  'chest',
  'head',
  'upperArm.L',
  'upperArm.R',
  'forearm.L',
  'hand.L',
  'forearm.R',
  'hand.R',
  'shin.L',
  'foot.L',
  'toe.L',
  'shin.R',
  'foot.R',
  'toe.R',
] as const satisfies readonly Part[];
/** Numbers that say a pose: three a mark, and the height of the hips. */
export const POSE = MARKS.length * 3 + 1;
/** And that say how it goes: the hips, and the marks beside them. */
export const PACE = MARKS.length * 3 + 3;
/** How much a metre of the hips' height counts beside a metre of anything else. */
const HEIGHT = 1.5;

const other = (name: string): string =>
  name.endsWith('.L')
    ? `${name.slice(0, -1)}R`
    : name.endsWith('.R')
      ? `${name.slice(0, -1)}L`
      : name;
const MARK_OF_OTHER = MARKS.map((name) => MARKS.indexOf(other(name) as (typeof MARKS)[number]));
export const JOINT_OF_OTHER = RECORDED.map((name) =>
  RECORDED.indexOf(other(name) as (typeof RECORDED)[number]),
);

/** Which way the hips face over the floor, from the line between the two legs: the turn about up that undoes it. */
export function headingOf(places: Float64Array, at: number, rig: PersonRig): number {
  const l = at + rig.part['thigh.L'] * 3;
  const r = at + rig.part['thigh.R'] * 3;
  return Math.atan2(
    (places[r + 2] as number) - (places[l + 2] as number),
    (places[l] as number) - (places[r] as number),
  );
}

/** A frame's marks seen the way its hips face, into `out`. Answers which way that was. */
function markInto(
  places: Float64Array,
  at: number,
  rig: PersonRig,
  out: Float32Array | Float64Array,
  to: number,
): number {
  const heading = headingOf(places, at, rig);
  const [c, s] = [Math.cos(heading), Math.sin(heading)];
  const h = at + rig.part.hips * 3;
  MARKS.forEach((name, k) => {
    const p = at + rig.part[name] * 3;
    const [x, y, z] = [0, 1, 2].map(
      (i) => (places[p + i] as number) - (places[h + i] as number),
    ) as V;
    out[to + k * 3] = c * x - s * z;
    out[to + k * 3 + 1] = y;
    out[to + k * 3 + 2] = s * x + c * z;
  });
  out[to + POSE - 1] = (places[h + 1] as number) * HEIGHT;
  return heading;
}

/** How fast the hips and the marks beside them go from one frame to another, seen the way the hips face in between. */
function paceInto(
  places: Float64Array,
  from: number,
  until: number,
  over: number,
  heading: number,
  rig: PersonRig,
  out: Float32Array | Float64Array,
  to: number,
): void {
  const [c, s] = [Math.cos(heading), Math.sin(heading)];
  let [hx, hy, hz] = [0, 0, 0];
  (['hips', ...MARKS] as const).forEach((name, k) => {
    const p = rig.part[name] * 3;
    const [dx, dy, dz] = [0, 1, 2].map(
      (i) => ((places[until + p + i] as number) - (places[from + p + i] as number)) / over,
    ) as V;
    const [x, z] = [c * dx - s * dz, s * dx + c * dz];
    if (k === 0) [hx, hy, hz] = [x, dy, z];
    out[to + k * 3] = k === 0 ? x : x - hx;
    out[to + k * 3 + 1] = k === 0 ? dy : dy - hy;
    out[to + k * 3 + 2] = k === 0 ? z : z - hz;
  });
}

/** What a movement is, for asking who was nearest to it: its marks and its pace, a frame after a frame, and its headings. */
export interface Asked {
  readonly pose: Float64Array;
  readonly pace: Float64Array;
  readonly heading: Float64Array;
}
export function askedOf(m: Movement, gap: number): Asked {
  const { rig, frames } = m;
  const each = rig.joints.length * 3;
  const places = placesOf(m);
  const out: Asked = {
    pose: new Float64Array(frames * POSE),
    pace: new Float64Array(frames * PACE),
    heading: new Float64Array(frames),
  };
  for (let f = 0; f < frames; f += 1) {
    out.heading[f] = markInto(places, f * each, rig, out.pose, f * POSE);
    const [a, b] = [Math.max(0, f - gap), Math.min(frames - 1, f + gap)];
    paceInto(
      places,
      a * each,
      b * each,
      Math.max(b - a, 1),
      out.heading[f] as number,
      rig,
      out.pace,
      f * PACE,
    );
  }
  return out;
}

/** The same asked of somebody's mirror image. */
export function mirroredAsk(row: Float64Array, hipsFirst: boolean): Float64Array {
  const out = row.slice();
  const each = hipsFirst ? PACE : POSE;
  const first = hipsFirst ? 3 : 0;
  for (let f = 0; f < row.length; f += each) {
    if (hipsFirst) out[f] = -(row[f] as number);
    MARK_OF_OTHER.forEach((k, i) => {
      const [to, from] = [f + first + i * 3, f + first + k * 3];
      out[to] = -(row[from] as number);
      out[to + 1] = row[from + 1] as number;
      out[to + 2] = row[from + 2] as number;
    });
  }
  return out;
}
/** Weights mirrored: which side they are of changes and nothing else does. */
export const mirroredWeights = (row: Float64Array, each: number): Float64Array => {
  const out = row.slice();
  for (let f = 0; f < row.length; f += each)
    MARK_OF_OTHER.forEach((k, i) => {
      for (let c = 0; c < 3; c += 1) out[f + i * 3 + c] = row[f + k * 3 + c] as number;
    });
  return out;
};

/** The recordings on one body. A frame from `frames` on is the mirror image of the one so many before it. */
export class Crowd {
  readonly frames: number;
  readonly pose: Float32Array;
  readonly pace: Float32Array;
  /** Which stretch each frame is of. */
  readonly run: Uint16Array;
  private readonly bits: Q = [0, 0, 0, 1];
  /** From how a part's segment lies to how this body's joint is turned, by the order of `RECORDED`. */
  private readonly own: readonly Q[];

  constructor(
    readonly recordings: Recordings,
    readonly rig: PersonRig,
  ) {
    const { frames, starts, hips } = recordings;
    this.frames = frames;
    this.own = RECORDED.map((name) =>
      name === 'spine1' || name === 'spine2' || name === 'neck'
        ? [0, 0, 0, 1]
        : back(rig.axes[rig.part[name]] as Q),
    );
    this.pose = new Float32Array(frames * POSE);
    this.pace = new Float32Array(frames * PACE);
    this.run = new Uint16Array(frames);
    const each = rig.joints.length * 3;
    const one = still(rig, 1);
    /* The last two frames, this one and what is after it, so that a pace is never taken across a cut. */
    const places = new Float64Array(each * 3);
    for (let r = 0; r + 1 < starts.length; r += 1) {
      const [from, until] = [starts[r] as number, starts[r + 1] as number];
      this.run.fill(r, from, until);
      for (let i = from; i < until; i += 1) {
        const slot = (i - from) % 3;
        this.bodyInto(i, one);
        for (let c = 0; c < 3; c += 1) one.hips[c] = (hips[i * 3 + c] as number) / 4000;
        placeFrame(one, 0, places, slot * each);
        markInto(places, slot * each, rig, this.pose, i * POSE);
        if (i > from) this.paceOf(places, i - 1, from, until, i, each);
        if (i === until - 1) this.paceOf(places, i, from, until, i, each);
      }
    }
  }

  private paceOf(
    places: Float64Array,
    i: number,
    from: number,
    until: number,
    seen: number,
    each: number,
  ): void {
    const [a, b] = [Math.max(from, i - 1), Math.min(until - 1, Math.min(seen, i + 1))];
    const at = (f: number): number => ((f - from) % 3) * each;
    const heading = headingOf(places, at(i), this.rig);
    paceInto(places, at(a), at(b), Math.max(b - a, 1), heading, this.rig, this.pace, i * PACE);
  }

  /** How a part was turned on a frame, on this body, as the recording has it or as its mirror image. */
  turn(i: number, k: number): Q {
    const { frames, recordings, bits, own } = this;
    if (i < frames) {
      unpack(recordings.turns[k * frames + i] as number, bits);
      return joined(bits, own[k] as Q);
    }
    const j = JOINT_OF_OTHER[k] as number;
    unpack(recordings.turns[j * frames + i - frames] as number, bits);
    const q = joined(bits, own[j] as Q);
    return [q[0], -q[1], -q[2], q[3]];
  }

  /** A whole body on a frame, into the first frame of a movement. Its hips are left where they are. */
  bodyInto(i: number, m: Movement, f = 0): void {
    this.turnsInto((k) => this.turn(i, k), m, f);
  }

  /** Every joint of a body from the parts that are recorded: a spine shares what is between, and the rest go along. */
  turnsInto(of: (k: number) => Q, m: Movement, f: number): void {
    const { rig } = this;
    const { part } = rig;
    const all = RECORDED.map((_, k) => of(k));
    const [hips, one, two, chest] = all as [Q, Q, Q, Q];
    const spine = (share: number): Q =>
      share < 0.3
        ? between(hips, one, share / 0.3)
        : share < 0.63
          ? between(one, two, (share - 0.3) / 0.33)
          : between(two, chest, (share - 0.63) / 0.37);
    const turns = new Map<number, Q>();
    RECORDED.forEach((name, k) => {
      if (name !== 'spine1' && name !== 'spine2') turns.set(part[name], all[k] as Q);
    });
    for (const [j, share] of rig.spine) turns.set(j, spine(share));
    for (const s of SIDES) {
      turns.set(part[`toe.${s}`], turns.get(part[`foot.${s}`]) as Q);
      turns.set(part[`knuckle.${s}`], turns.get(part[`hand.${s}`]) as Q);
    }
    for (let j = 0; j < rig.joints.length; j += 1)
      setTurn(m, f, j, turns.get(j) ?? (turns.get(rig.carrier[j] as number) as Q));
  }
}

export { about, handOf, placeOf, plus, turned };
