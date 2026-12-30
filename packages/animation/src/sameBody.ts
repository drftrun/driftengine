/**
 * Whether a movement was made for the body that plays it, by how long the bones of both are.
 *
 * **A count of joints says nothing.** A movement for somebody a hand smaller has as many, plays without a word, and every check of it
 * passes for the wrong person: feet that stood on the floor hang over it, a hand that lay on a shoulder is in it. A file with movements
 * has the skeleton they were made for beside them, so the two can be laid against each other before anything is played or judged.
 *
 * What it gives up is a body of the same bones with another skin on them, thicker or thinner, which is what a touch check is for. What
 * would make it wrong is a game that plays one movement on many sizes on purpose and carries what is off over in its own way: it asks and
 * goes on.
 */
import type { DrftSkin } from '@driftengine/drft';
import { invertedMatrix } from './bindPose.ts';

/** A bone may be off by so much of its length, and by so many metres where it is short, before anybody could see it. */
const SHARE = 0.01;
const LEAST = 0.0015;

/** In what somebody a movement was made for is another than who is to play it. */
export interface OtherBody {
  /** How large who it was made for is, as a share of who plays it: 0.86 is fourteen hundredths smaller. */
  readonly size: number;
  /** The bone that is farthest off, by the joint at its end, and its length in metres in both. Null where only joints are missing. */
  readonly worst: { readonly joint: string; readonly made: number; readonly plays: number } | null;
  /** Joints the movement moves and the player has not. */
  readonly missing: readonly string[];
  /** All of it in a sentence. */
  readonly says: string;
}

/** A skeleton as a file has it: its joints, and where each was as the body was built. */
export type BuiltJoints = Pick<DrftSkin, 'joints' | 'inverseBind'>;

/** How far each joint was from the one it hangs from as the body was built. */
function lengthsOf({ joints, inverseBind }: BuiltJoints): readonly number[] {
  const at = joints.map((_, i) => invertedMatrix(inverseBind, i * 16));
  return joints.map(({ parent }, i) =>
    parent < 0
      ? 0
      : Math.hypot(...[12, 13, 14].map((k) => (at[i]![k] as number) - (at[parent]![k] as number))),
  );
}

/** What is different in who a movement was made for and who is to play it, or null where nobody could tell them apart. */
export function otherBody(made: BuiltJoints, plays: BuiltJoints): OtherBody | null {
  const [long, own] = [lengthsOf(made), lengthsOf(plays)];
  const theirs = new Map(plays.joints.map(({ name }, i) => [name, i]));
  const missing: string[] = [];
  let worst: OtherBody['worst'] = null;
  let most = 1;
  let ours = 0;
  let all = 0;
  for (const [i, joint] of made.joints.entries()) {
    const other = theirs.get(joint.name);
    if (other === undefined) {
      missing.push(joint.name);
      continue;
    }
    /* Where the first joint is, is where somebody stands and not how long they are. */
    if (joint.parent < 0) continue;
    const [a, b] = [long[i] as number, own[other] as number];
    ours += a;
    all += b;
    const off = Math.abs(a - b) / Math.max(LEAST, b * SHARE);
    if (off > most) {
      most = off;
      worst = { joint: joint.name, made: a, plays: b };
    }
  }
  if (worst === null && missing.length === 0) return null;
  const size = all > 0 ? ours / all : 1;
  const percent = Math.round(Math.abs(1 - size) * 100);
  const cm = (metres: number): string => `${(metres * 100).toFixed(1)} cm`;
  const parts = [
    ...(worst === null
      ? []
      : [
          percent >= 1
            ? `made for somebody ${percent}% ${size < 1 ? 'smaller' : 'larger'}`
            : 'made for somebody of other proportions',
          `the bone to ${worst.joint} is ${cm(worst.made)} there and ${cm(worst.plays)} here`,
        ]),
    ...(missing.length === 0
      ? []
      : [
          `it moves ${missing.slice(0, 4).join(', ')}${missing.length > 4 ? ` and ${missing.length - 4} more` : ''}, which this body has not`,
        ]),
  ];
  return { size, worst, missing, says: parts.join('; ') };
}
