/**
 * Whether somebody made solid is so inside: how many litres of them there are, and how many what they are made of goes round.
 *
 * **A hollow body says nothing of itself.** A hand goes into it and nothing is found wrong, for it is in the air there, and a clip that was checked against it is as wrong as one that was not. So the litres that are inside are held against those that every part's own faces go round, out from its bone, and less than half of them is said, by the names of the parts.
 *
 * What it gives up is a part that is meant to be hollow, a bell of a skirt with nobody in it. What would make it wrong is somebody whose faces look the wrong way, who holds nothing by either count: `checkSkin` is for that.
 */
import type { BodySolid } from '@driftengine/drft';

/** Somebody whose inside is mostly air. */
export interface Hollow {
  /** Litres that are inside, and that their faces go round. */
  readonly litres: number;
  readonly holds: number;
  /** The joints whose parts are hollow, the emptiest first. */
  readonly joints: readonly number[];
  /** The same in a sentence. */
  readonly says: string;
}

/** How many litres of a body are inside of it, or of the parts that go with one joint. Somebody of 70 kilograms has about as many. */
export function litresOf(solid: BodySolid, joint?: number): number {
  const part = joint === undefined ? -1 : solid.joints.indexOf(joint);
  let cells = 0;
  for (let i = 0; i < solid.far.length; i += 1)
    if ((solid.far[i] as number) < 0 && (part < 0 || solid.part[i] === part)) cells += 1;
  return cells * solid.cell ** 3 * 1000;
}

/** Less than this share of what it goes round, and a part is hollow; and one that goes round less than so many litres is not asked. */
const HALF = 0.5;
const LEAST = 0.5;

/** `holds` is how many litres the faces of each joint's part go round. Null for somebody who is as solid as that. */
export function hollowOf(
  solid: BodySolid,
  holds: ReadonlyMap<number, number>,
  names: readonly string[] = [],
): Hollow | null {
  let [litres, all] = [0, 0];
  const empty: (readonly [joint: number, share: number])[] = [];
  for (const [joint, round] of holds) {
    const own = litresOf(solid, joint);
    litres += own;
    all += round;
    if (round >= LEAST && own < round * HALF) empty.push([joint, own / round]);
  }
  if (empty.length === 0) return null;
  const joints = empty.sort(([, a], [, b]) => a - b).map(([joint]) => joint);
  const named = joints.map((joint) => `"${names[joint] ?? `joint ${joint}`}"`).join(', ');
  return {
    litres,
    holds: all,
    joints,
    says: `somebody is hollow: ${litres.toFixed(1)} litres are inside of them where what they are made of goes round ${all.toFixed(1)}, and least in ${named}. Nothing is told as inside of them there. Put the skin under what they wear, or see which way its faces look`,
  };
}
