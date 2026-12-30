/**
 * Feet that stay where they stand.
 *
 * A recording's feet creep by a centimetre or two while they carry, since markers do; bringing it to other legs adds some, and closing its seam puts all of what
 * was left over into the two steps next to it. Each of those is a foot that skates. So what a foot goes while it stands is taken out of it, half before the
 * middle and half after, and what that leaves between one step and the next is spread over the swing between them, where nobody sees a foot go two centimetres farther.
 *
 * What stands is the heel, then all of the sole, and then the ball, so it is whichever of the two is lower in a picture that has to stay. A foot that goes farther
 * than a hand's breadth while it is down slides on purpose, and is left.
 */
import type { Joint } from '@driftengine/drft';
import { ankle, ball, bendLeg, foldOf, legOf } from '../alive/legBend.ts';
import type { PersonJoints } from '../alive/standing.ts';
import { places, standIn } from '../alive/standing.ts';
import type { Pose } from '../pose.ts';
import { createPose } from '../pose.ts';
import type { OnGround } from './footfalls.ts';
import { SIDES } from './footfalls.ts';
import type { Frames } from './frames.ts';

const ON_PURPOSE = 0.14;
/** By how much of its length a leg whose foot is moved is bent before it would be straight. */
const EASES = 0.012;

/** The turns of the legs' joints in `frames` so that each foot stays where it stands. `at` is where every joint is, over ground and not on the spot. */
export function planted(
  frames: Frames,
  at: Float32Array,
  { down, floor }: OnGround,
  skeleton: readonly Joint[],
  person: PersonJoints,
  rest: Pose,
): void {
  const { count, joints, rate } = frames;
  standIn(skeleton, rest);
  const legs = SIDES.map((side) => {
    const leg = legOf(skeleton, person[side]);
    return {
      side,
      leg: { ...leg, fold: foldOf(leg.thigh) },
      built: [places[leg.toe * 3 + 1] as number, places[leg.foot * 3 + 1] as number] as const,
      by: new Float32Array(count * 2),
    };
  });
  for (const { side, leg, built, by } of legs) {
    const row = down[side];
    const spans: { readonly from: number; readonly to: number }[] = [];
    for (let f = 0; f < count; f += 1) {
      if (row[f] !== 1) continue;
      let to = f;
      while (to + 1 < count && row[to + 1] === 1) to += 1;
      const goes = [[0], [0]] as [number[], number[]];
      for (let k = f + 1; k <= to; k += 1) {
        const over = [leg.toe, leg.foot].map(
          (j, end) => (at[(k * joints + j) * 3 + 1] as number) - (built[end] as number),
        ) as [number, number];
        const joint = over[0] <= over[1] ? leg.toe : leg.foot;
        [0, 2].forEach((c, i) => {
          const went =
            (at[(k * joints + joint) * 3 + c] as number) -
            (at[((k - 1) * joints + joint) * 3 + c] as number) -
            (floor[i] as number) / rate;
          (goes[i] as number[]).push(((goes[i] as number[]).at(-1) as number) + went);
        });
      }
      const mean = goes.map((line) => line.reduce((a, b) => a + b, 0) / line.length);
      const most = Math.max(
        ...goes[0].map((x, i) =>
          Math.hypot(x - (mean[0] as number), (goes[1][i] as number) - (mean[1] as number)),
        ),
      );
      if (most < ON_PURPOSE)
        for (let k = f; k <= to; k += 1)
          for (let i = 0; i < 2; i += 1)
            by[k * 2 + i] = (mean[i] as number) - ((goes[i] as number[])[k - f] as number);
      spans.push({ from: f, to });
      f = to;
    }
    /* From one step to the next, and to nothing where there is none before or after. */
    const between = (a: number, b: number): void => {
      /* What is over before a step would be stays as it is, and is not hurried home in three pictures. */
      if (b - a < rate * 0.2 && (a < 0 || b >= count)) {
        const from = a < 0 ? b : a;
        if (from >= 0 && from < count)
          for (let k = Math.max(0, a + 1); k < Math.min(count, b); k += 1)
            for (let i = 0; i < 2; i += 1) by[k * 2 + i] = by[from * 2 + i] as number;
        return;
      }
      const [first, last] = [
        a >= 0 ? [by[a * 2] as number, by[a * 2 + 1] as number] : [0, 0],
        b < count ? [by[b * 2] as number, by[b * 2 + 1] as number] : [0, 0],
      ];
      for (let k = a + 1; k < b; k += 1) {
        const t = (k - a) / (b - a);
        const s = t * t * (3 - 2 * t);
        for (let i = 0; i < 2; i += 1)
          by[k * 2 + i] = (first[i] as number) + ((last[i] as number) - (first[i] as number)) * s;
      }
    };
    spans.forEach(({ from }, i) =>
      between(i === 0 ? -1 : (spans[i - 1] as { to: number }).to, from),
    );
    const end = spans.at(-1);
    if (end !== undefined) between(end.to, count);
  }
  const pose = createPose(joints);
  pose.scale.set(rest.scale);
  for (let f = 0; f < count; f += 1) {
    pose.rotation.set(frames.turns.subarray(f * joints * 4, (f + 1) * joints * 4));
    pose.translation.set(frames.moves.subarray(f * joints * 3, (f + 1) * joints * 3));
    let isMoved = false;
    for (const { leg, by } of legs) {
      const [x, z] = [by[f * 2] as number, by[f * 2 + 1] as number];
      if (Math.hypot(x, z) < 2e-4) continue;
      standIn(skeleton, pose);
      for (const [out, j] of [
        [ankle, leg.foot],
        [ball, leg.toe],
      ] as const) {
        out[0] = (places[j * 3] as number) + x;
        out[1] = places[j * 3 + 1] as number;
        out[2] = (places[j * 3 + 2] as number) + z;
      }
      /*
       * A leg that is moved is never quite straight, or its knee snaps; and one that is moved by a hair is as straight as it was. All or nothing, a knee went back and forth by
       * three centimetres in somebody who stands still.
       */
      const far = Math.min(1, Math.hypot(x, z) / 0.012);
      bendLeg(leg, pose, 0, undefined, EASES * far * far * (3 - 2 * far));
      isMoved = true;
    }
    if (isMoved) frames.turns.set(pose.rotation, f * joints * 4);
  }
}
