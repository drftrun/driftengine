/** Somebody who stands with their arms at their sides, out of how their bones were built, whichever way those were held. */
import { Skeleton, bindPose, turnOfMatrix } from '@driftengine/animation';
import type { PersonJoints, Pose } from '@driftengine/animation';
import type { DrftSkin } from '@driftengine/drft';

/** Down and a little out, and from the elbow a little ahead: outwards, up, ahead. */
const UPPER = [0.2, -1, -0.03] as const;
const FORE = [0.12, -1, 0.3] as const;

export function standing(skin: DrftSkin, person: PersonJoints): Pose {
  const { joints, inverseBind } = skin;
  const at = (ref: string | number): number =>
    typeof ref === 'number' ? ref : joints.findIndex(({ name }) => name === ref);
  const pose = bindPose(joints, inverseBind);
  const skeleton = new Skeleton(joints, inverseBind);
  for (const side of [person.left, person.right])
    for (const [from, to, way] of [
      [at(side.upperArm), at(side.forearm), UPPER],
      [at(side.forearm), at(side.hand), FORE],
    ] as const) {
      skeleton.applyPose(pose);
      const place = (j: number): number[] => [...skeleton.world.subarray(j * 16 + 12, j * 16 + 15)];
      const [a, b] = [place(from), place(to)];
      const goes = unit(b.map((x, c) => x - a[c]!));
      const out = Math.sign(place(at(side.upperArm))[0]! - place(at(person.neck))[0]!) || 1;
      const wants = unit([way[0] * out, way[1], way[2]]);
      const turn = times(between(goes, wants), turnOf(skeleton, from));
      const { parent } = joints[from]!;
      const own = parent < 0 ? turn : times(back(turnOf(skeleton, parent)), turn);
      pose.rotation.set(own, from * 4);
    }
  return pose;
}

const turnOf = ({ world }: Skeleton, j: number): number[] => [
  ...turnOfMatrix(world.subarray(j * 16, j * 16 + 16)),
];
const unit = (v: readonly number[]): number[] => {
  const long = Math.hypot(...v) || 1;
  return v.map((x) => x / long);
};
const back = ([x, y, z, w]: readonly number[]): number[] => [-x!, -y!, -z!, w!];
const times = (
  [ax, ay, az, aw]: readonly number[],
  [bx, by, bz, bw]: readonly number[],
): number[] => [
  aw! * bx! + ax! * bw! + ay! * bz! - az! * by!,
  aw! * by! - ax! * bz! + ay! * bw! + az! * bx!,
  aw! * bz! + ax! * by! - ay! * bx! + az! * bw!,
  aw! * bw! - ax! * bx! - ay! * by! - az! * bz!,
];
/** The shortest turn from one way to another. */
const between = ([ax, ay, az]: readonly number[], [bx, by, bz]: readonly number[]): number[] =>
  unit([
    ay! * bz! - az! * by!,
    az! * bx! - ax! * bz!,
    ax! * by! - ay! * bx!,
    1 + ax! * bx! + ay! * by! + az! * bz!,
  ]);
