/**
 * What of a recording is how its skeleton was built and not what somebody did.
 *
 * A marker on a cap and one on a shoe say where a head and toes are and not how they are held, so the skeletons that come out of a studio have
 * heads that look at the floor all day and toes that never lie flat, by the same dozen degrees in every picture. Put on another body that is a person
 * with a bad neck. So over the whole of a recording, and not only what is taken of it, a head looks level on the whole, and toes lie as the sole does while the foot
 * stands: where one of them is off by more than a few degrees all along, its skeleton is taken to have been built so.
 *
 * What would make it wrong is a recording of somebody who does look down all of the time: `"settles": false` leaves it.
 */
import { createPose, sampleHeld } from '@driftengine/animation';
import type { RetargetPerson } from '@driftengine/animation';
import type { AnimationClip, Joint } from '@driftengine/drft';

type Q = readonly [number, number, number, number];
const times = ([ax, ay, az, aw]: Q, [bx, by, bz, bw]: Q): Q => [
  aw * bx + ax * bw + ay * bz - az * by,
  aw * by - ax * bz + ay * bw + az * bx,
  aw * bz + ax * by - ay * bx + az * bw,
  aw * bw - ax * bx - ay * by - az * bz,
];
const back = ([x, y, z, w]: Q): Q => [-x, -y, -z, w];
const turned = (q: Q, v: readonly [number, number, number]): readonly [number, number, number] => {
  const [x, y, z] = times(times(q, [...v, 0]), back(q));
  return [x, y, z];
};
const median = (all: number[]): number => all.sort((a, b) => a - b)[all.length >> 1] ?? 0;
const DEG = 180 / Math.PI;
/** Less than this is how somebody holds themselves. */
const LEAST = 6;
const MOST = 45;

export function settled(
  of: RetargetPerson,
  clip: AnimationClip,
): { readonly of: RetargetPerson; readonly says: readonly string[] } {
  const { joints, rest, person } = of;
  const at = (ref: string | number): number =>
    typeof ref === 'number' ? ref : joints.findIndex(({ name }) => name === ref);
  const local = (pose: { readonly rotation: ArrayLike<number> }, j: number): Q =>
    [0, 1, 2, 3].map((c) => pose.rotation[j * 4 + c] as number) as unknown as Q;
  const world = (pose: { readonly rotation: ArrayLike<number> }, j: number): Q => {
    let q = local(pose, j);
    for (let up = (joints[j] as Joint).parent; up >= 0; up = (joints[up] as Joint).parent)
      q = times(local(pose, up), q);
    return q;
  };
  const place = (
    pose: { readonly rotation: ArrayLike<number>; readonly translation: ArrayLike<number> },
    j: number,
  ): readonly number[] => {
    let v: readonly [number, number, number] = [0, 0, 0];
    for (let k = j; k >= 0; k = (joints[k] as Joint).parent) {
      const [x, y, z] = turned(local(pose, k), v);
      v = [
        x + (pose.translation[k * 3] as number),
        y + (pose.translation[k * 3 + 1] as number),
        z + (pose.translation[k * 3 + 2] as number),
      ];
    }
    return v;
  };
  const head = at(person.head);
  const sides = [person.left, person.right].map(({ foot, toe, thigh }) => ({
    foot: at(foot),
    toe: at(toe),
    thigh: at(thigh),
  }));
  /* Which way they look as they were built: square to the line between their legs. */
  const [l, r] = sides.map(({ thigh }) => place(rest, thigh)) as [
    readonly number[],
    readonly number[],
  ];
  const aside = [l[0]! - r[0]!, l[2]! - r[2]!] as const;
  const wide = Math.hypot(...aside) || 1;
  const ahead = [-aside[1] / wide, 0, aside[0] / wide] as const;
  const side = [aside[0] / wide, 0, aside[1] / wide] as const;
  /** How far up or down of ahead a joint is held, from how it was built: in degrees. */
  const held = (pose: { readonly rotation: ArrayLike<number> }, j: number, built: Q): number =>
    Math.asin(Math.max(-1, Math.min(1, turned(times(world(pose, j), built), ahead)[1]))) * DEG;
  const looks: number[] = [];
  const headBuilt = back(world(rest, head));
  const pose = createPose(joints.length);
  const count = Math.min(600, Math.max(2, Math.round(clip.durationSec * 20)));
  const feet = sides.map(({ foot, toe }) => ({
    foot,
    toe,
    built: [back(world(rest, foot)), back(world(rest, toe))] as const,
    seen: [] as {
      readonly low: number;
      readonly toeLow: number;
      readonly foot: number;
      readonly toe: number;
    }[],
  }));
  for (let f = 0; f < count; f += 1) {
    pose.translation.set(rest.translation);
    pose.rotation.set(rest.rotation);
    pose.scale.set(rest.scale);
    sampleHeld(clip, (clip.durationSec * f) / (count - 1), pose);
    looks.push(held(pose, head, headBuilt));
    for (const { foot, toe, built, seen } of feet)
      seen.push({
        low: place(pose, foot)[1]!,
        toeLow: place(pose, toe)[1]!,
        foot: held(pose, foot, built[0]),
        toe: held(pose, toe, built[1]),
      });
  }
  const says: string[] = [];
  const rotation = rest.rotation.slice();
  const about = (j: number, axis: readonly [number, number, number], degrees: number): void => {
    /* As it is held in the world, brought into what it hangs from. */
    const up = (joints[j] as Joint).parent;
    const over = up < 0 ? ([0, 0, 0, 1] as Q) : world(rest, up);
    const [x, y, z] = turned(back(over), axis);
    const half = degrees / DEG / 2;
    rotation.set(
      times(
        [x * Math.sin(half), y * Math.sin(half), z * Math.sin(half), Math.cos(half)],
        local(rest, j),
      ),
      j * 4,
    );
  };
  const down = median(looks);
  if (Math.abs(down) > LEAST && Math.abs(down) < MOST) {
    about(head, side, -down);
    says.push(
      `its head is held ${Math.round(Math.abs(down))} degrees ${down < 0 ? 'down' : 'up'} all along, which is taken for how its skeleton was built`,
    );
  }
  feet.forEach(({ foot, toe, seen }, s) => {
    /* On the whole of its sole: ankle and ball as low as either comes. */
    const [low, toeLow] = [
      Math.min(...seen.map((one) => one.low)),
      Math.min(...seen.map((one) => one.toeLow)),
    ];
    const flat = seen.filter((one) => one.low < low + 0.025 && one.toeLow < toeLow + 0.02);
    if (flat.length < 3) return;
    const isOff = (by: number): boolean => Math.abs(by) > LEAST && Math.abs(by) < MOST;
    const sole = median(flat.map((one) => one.foot));
    const lifted = isOff(sole) ? sole : 0;
    if (lifted !== 0) about(foot, side, -lifted);
    const toes = median(flat.map((one) => one.toe)) - lifted;
    if (toe !== foot && isOff(toes)) about(toe, side, -toes);
    const which = s === 0 ? 'left' : 'right';
    if (lifted !== 0)
      says.push(
        `its ${which} sole is ${Math.round(Math.abs(lifted))} degrees off the floor it stands on, and is taken to lie flat`,
      );
    if (toe !== foot && isOff(toes))
      says.push(
        `its ${which} toes are bent ${Math.round(Math.abs(toes))} degrees while they stand, and are taken to lie flat`,
      );
  });
  /* The floor they stand on is where their ankles are as high as they were built, whatever the file counts from. */
  const over = Math.min(
    ...feet.map(
      ({ foot, seen }) => Math.min(...seen.map((one) => one.low)) - place(rest, foot)[1]!,
    ),
  );
  const translation = rest.translation.slice();
  if (Math.abs(over) > 0.02) {
    const root = joints.findIndex(({ parent }) => parent < 0);
    translation[root * 3 + 1]! += over;
    if (Math.abs(over) > 0.1)
      says.push(
        `its floor is ${Math.round(Math.abs(over) * 100)} cm ${over > 0 ? 'over' : 'under'} where it counts from`,
      );
  }
  return { of: { ...of, rest: { ...rest, rotation, translation } }, says };
}
