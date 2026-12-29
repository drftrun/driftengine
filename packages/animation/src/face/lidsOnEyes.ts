/**
 * An eyeball of its real size, put in a head whose lids were made for another, and those lids laid on it.
 *
 * Eyes a third too large are a doll's, and that is how many heads come: the balls were made large so that no gap shows. With balls of the size people have, the
 * lids stand off them like the edge of a mask or are inside them. So the ball goes where both lids can lie on it, the edges are laid on it with the skin round
 * them, nothing that covers it is left inside, and the blink is put right, so that its two edges meet on the ball.
 *
 * What it gives up is how open an eye is and how it is cut, which stay the head's own. What would make it wrong is an edge that is more than a few
 * millimetres off to begin with: that is drawn on to the ball all the same, and the lid over it is stretched.
 */
import { EyeLids, TEAR } from './eyeLids.ts';
import type { FaceEye, FaceHead, Place } from './head.ts';
import { FaceFrame, placeAt, targetOf } from './head.ts';
import { shutLids, withShut } from './shutLids.ts';
import { turnedAs } from './turnedAs.ts';

/** What may be said of it. */
export interface OnEyesOptions {
  /** The balls stay where they are said to be, and only the lids move. */
  readonly stays?: boolean;
}

/** The lids of both eyes of a head, their left first. Empty for a head that says nothing of its eyes. */
export function lidsOf(head: FaceHead, frame: FaceFrame): EyeLids[] {
  const { eyeInner, eyeOuter } = head.marks;
  const where = (mark: number | Place): Place =>
    typeof mark === 'number' ? placeAt(head.skin.positions, mark) : mark;
  return (head.eyes ?? []).map(
    (eye, i) =>
      new EyeLids(head.skin, frame, eye, [
        where(eyeInner[i as 0 | 1]),
        where(eyeOuter[i as 0 | 1]),
      ]),
  );
}

/** Which shape shuts each eye, or none. */
export function blinksOf({ skin, blink }: FaceHead): readonly number[] {
  if (blink === undefined) return [];
  const each = typeof blink === 'object' ? blink : [blink, blink];
  return each.map((one) => targetOf(skin, one));
}

/** Where all of the skin is with a shape at its full weight. */
export function shapeAt(
  skin: FaceHead['skin'],
  at: ArrayLike<number>,
  target: number,
): Float64Array {
  const { morphTargets, morphTargetCount: count = 0 } = skin;
  return Float64Array.from(
    { length: at.length },
    (_, k) =>
      (at[k] as number) + (morphTargets?.[(k - (k % 3)) * count + target * 3 + (k % 3)] ?? 0),
  );
}

/** The same head with its lids on its eyes. Do it once, before faces are made of it: they keep their lids as this one has them. */
export function lidsOnEyes(head: FaceHead, { stays = false }: OnEyesOptions = {}): FaceHead {
  if (head.eyes === undefined) throw new Error('lidsOnEyes: the head says nothing of its eyes');
  const frame = new FaceFrame(head);
  const lids = lidsOf(head, frame);
  const at = Float64Array.from(head.skin.positions);
  const middles = lids.map((one): Place => {
    const { middle, radius } = one.eye;
    const on = new Float64Array(one.rim.length).fill(radius * (1 + TEAR));
    const seat = stays ? middle : one.seat(at, middle, on, 0.5);
    one.lay(at, seat, on, false);
    one.off.lift(at, seat, () => radius * (1 + TEAR));
    return seat;
  });
  const { skin } = head;
  const ends = new Map<number, Float64Array>();
  blinksOf(head).forEach((target, i) => {
    const one = lids[i] as EyeLids;
    const end = ends.get(target) ?? shapeAt(skin, at, target);
    ends.set(target, end);
    const least = one.eye.radius * (1 + TEAR);
    const on = new Float64Array(one.rim.length).fill(least);
    shutLids(one, at, end, middles[i] as Place, on, () => least);
  });
  const laid = turnedAs(skin, Float32Array.from(at));
  return {
    ...head,
    skin: withShut(laid, ends, middles),
    eyes: lids.map(({ eye, rim }, i) => ({
      ...eye,
      middle: middles[i],
      drawn: eye.drawn ?? { middle: eye.middle, radius: eye.radius },
      rim,
    })) as unknown as [FaceEye, FaceEye],
  };
}
