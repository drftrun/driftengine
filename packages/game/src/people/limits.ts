/**
 * How far a made person's joints go: one set of limits for whoever draws them, lets them fall, or makes a movement for them.
 *
 * Told from where the joints of a body are, so somebody with long arms has the same shoulders as somebody with short ones.
 */
import { JointLimits, createPose, personLimits } from '@driftengine/animation';
import type {
  GripJoint,
  Joint,
  JointLimit,
  JointRef,
  LimitMode,
  PersonJoints,
  Pose,
  SideJoints,
} from '@driftengine/animation';
import type { Human } from './retarget.ts';
import { JOINTS, PARENT, SKELETON_JOINTS, indexOf } from './rig.ts';
import type { JointName, Point, Rig } from './rig.ts';

const sideOf = (side: 'left' | 'right') => ({
  upperArm: `${side}UpperArm`,
  forearm: `${side}LowerArm`,
  hand: `${side}Hand`,
  thigh: `${side}UpperLeg`,
  shin: `${side}LowerLeg`,
  foot: `${side}Foot`,
  toe: `${side}Toe`,
});
/** Which joint of a made person is which part, as the engine's animation asks for them. */
export const PERSON_PARTS: PersonJoints = {
  neck: 'neck',
  head: 'head',
  left: sideOf('left'),
  right: sideOf('right'),
};

/** What their fingers go round as a hand shuts: ahead, each its own way. */
export const PERSON_GRIP: readonly GripJoint[] = [
  { joint: 'leftFingers', about: [0, 0, -1] },
  { joint: 'rightFingers', about: [0, 0, 1] },
];

/** A made person's own skeleton as it was built: no joint turned, and each where it hangs from the one above it. */
export function restOfRig(rig: Rig): Pose {
  const rest = createPose(JOINTS.length);
  rig.at.forEach((mine, j) => {
    const up = rig.at[PARENT[j] as number] ?? ([0, 0, 0] as Point);
    for (let c = 0; c < 3; c += 1)
      rest.translation[j * 3 + c] = (mine[c] as number) - (up[c] as number);
  });
  return rest;
}

/** The limits of a body as data: for a ragdoll, or for a game that wants other numbers in some of them. */
export const limitsOfRig = (rig: Rig): JointLimit[] =>
  personLimits(SKELETON_JOINTS, restOfRig(rig), PERSON_PARTS);

/**
 * How far the joints of a model go: as its file says, or as a person's do where its skeleton is one, or null where nobody knows.
 */
export function limitsOfModel(
  joints: readonly Joint[],
  rest: Pose,
  said: readonly JointLimit[] | undefined,
  human: Pick<Human, 'ours'> | null,
): JointLimits | null {
  if (said !== undefined) return new JointLimits(joints, rest, said);
  if (human === null) return null;
  const at = (ref: JointRef): number => human.ours.indexOf(indexOf(ref as JointName));
  const side = (one: SideJoints): SideJoints =>
    Object.fromEntries(
      Object.entries(one).map(([part, ref]) => [part, at(ref)]),
    ) as unknown as SideJoints;
  const parts: PersonJoints = {
    neck: at(PERSON_PARTS.neck),
    head: at(PERSON_PARTS.head),
    left: side(PERSON_PARTS.left),
    right: side(PERSON_PARTS.right),
  };
  const all = [parts.neck, parts.head, ...Object.values(parts.left), ...Object.values(parts.right)];
  /* A skeleton without toes is a person's all the same, and is kept to nothing rather than to half of it. */
  return all.includes(-1) ? null : new JointLimits(joints, rest, personLimits(joints, rest, parts));
}

/** How a thing's joints are kept, as its component says it: null where they go anywhere. */
export const jointsGo = (said: string): LimitMode | null =>
  said === 'soft' || said === 'hard' ? said : null;

/** Tell limits how they are kept, and which joints are let go farther for now. Costs nothing where neither has changed. */
export function keepBut(
  limits: JointLimits,
  mode: LimitMode,
  free: readonly string[] | undefined,
): void {
  const was = told.get(limits);
  if (was !== undefined && was.mode === mode && was.free === free) return;
  told.set(limits, { mode, free });
  limits.setMode(mode);
  for (const bone of free ?? [])
    if (limits.joints.some(({ name }) => name === bone)) limits.setMode('off', bone);
}
const told = new WeakMap<
  JointLimits,
  { readonly mode: LimitMode; readonly free: readonly string[] | undefined }
>();

/** And as what keeps a pose to them. */
export const bodyLimits = (rig: Rig, mode: LimitMode = 'soft'): JointLimits =>
  new JointLimits(SKELETON_JOINTS, restOfRig(rig), limitsOfRig(rig), mode);
