/**
 * Whom movements are made for: the skeleton, the limits and the skin of the model that will play them, all from that one file.
 *
 * There is no second file with a body in it, since one that is a hand smaller than the character passes every check for the wrong person.
 */
import {
  BodyTouch,
  JointLimits,
  Skeleton,
  bakeSolid,
  bindPose,
  litresOf,
  personHands,
  personLimits,
} from '@driftengine/animation';
import type { BodySolid, PersonJoints, Pose, RetargetPerson } from '@driftengine/animation';
import type { DrftSkin, MeshData } from '@driftengine/drft';
import { openModel } from '../model/disk.ts';
import type { Model } from '../model/step.ts';
import { personIn } from './who.ts';

export interface Body extends RetargetPerson {
  readonly file: string;
  readonly model: Model;
  readonly skin: DrftSkin;
  readonly rest: Pose;
  readonly person: PersonJoints;
  readonly limits: JointLimits;
  /** What says how deep its hands are in it. Null for a skeleton with nobody on it. */
  readonly touch: BodyTouch | null;
}

/** How large a cell is where only litres are asked, in metres. */
const COARSE = 0.02;
/**
 * They as something solid: as the file has it, or made of what they are drawn with. One that was put in the file before two-sided clothes were understood may be hollow, and then a hand is in nothing however deep it is in them: it is made again, and said.
 */
function solidIn(file: string, { joints, solid }: DrftSkin, worn: readonly MeshData[]): BodySolid {
  const make = (cell?: number): BodySolid =>
    bakeSolid(worn, {
      parents: joints.map(({ parent }) => parent),
      names: joints.map(({ name }) => name),
      ...(cell === undefined ? {} : { cell }),
    });
  if (solid === undefined) return make();
  if (worn.length === 0) return solid;
  /* How much there is of them is told by a grid that is much coarser as well. */
  const whole = litresOf(make(COARSE));
  if (litresOf(solid) >= whole / 2) return solid;
  console.warn(
    `${file}: the body that was baked into it is hollow, ${litresOf(solid).toFixed(0)} litres of ${whole.toFixed(0)}. It is made again for this; bake the file again for the game.`,
  );
  return make();
}

export async function bodyIn(
  file: string,
  root: string,
  told?: PersonJoints,
  solid = true,
): Promise<Body> {
  const { model } = await openModel(file, root);
  const { skin, person } =
    told === undefined
      ? personIn(model, file)
      : { skin: (model.skins ?? [])[0] as DrftSkin, person: told };
  const { joints } = skin;
  const rest = bindPose(joints, skin.inverseBind);
  const limits = new JointLimits(
    joints,
    rest,
    skin.limits ?? personLimits(joints, rest, person),
    'report',
  );
  const worn = model.meshes.filter(
    (mesh): mesh is MeshData => 'joints' in mesh && mesh.joints !== undefined,
  );
  let touch: BodyTouch | null = null;
  if (solid && (skin.solid !== undefined || worn.length > 0))
    touch = new BodyTouch(
      new Skeleton(joints, skin.inverseBind),
      solidIn(file, skin, worn),
      personHands(joints, rest, person),
      {
        limits: new JointLimits(
          joints,
          rest,
          skin.limits ?? personLimits(joints, rest, person),
          'hard',
        ),
      },
    );
  return { file, model, skin, joints, rest, person, limits, touch };
}
