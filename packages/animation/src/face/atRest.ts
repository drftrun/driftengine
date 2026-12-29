/**
 * Ways people differ with nothing in them of what a face does.
 *
 * A model made from scans has some of both in every way, since nobody holds quite still for a scanner: a mouth a few millimetres open, brows that are drawn
 * together. Whoever is made of such ways wears it all their life. A mouth that is then shut with the jaw is a grimace, because the chin comes up and the lips
 * are pressed; so it is never opened in the first place: where two lips touch they go to one place, half way between where each was sent, and the skin round
 * them comes along.
 *
 * A frown or a smile is found in a way by telling it, where those shapes are, as so much of each of them and so much of what a face is told by here
 * (`faceWays`), all at once. A broad mouth goes out at its corners as a smile does and is no smile, and that is how it is told apart. Only the moods are
 * taken out.
 *
 * What it gives up is somebody whose brows really are that low at the nose and nowhere else. What would make it wrong is a mood that is nearly one of those
 * ways, brows that go up as one: how much of it there is could be told as either.
 */
import { faceWays } from './faceWays.ts';
import type { FaceFrame, FaceHead, Place } from './head.ts';
import { eased, placeAt, targetOf } from './head.ts';
import { Mixed } from './mixed.ts';

/** Of the eyes' distance: so near to each other two points of two lips touch, and so far round a mouth the skin comes along. */
const [TOUCH, ROUND] = [0.035, 0.35];
/** By so much of what the jaw does at most two points have to differ to be of two lips. */
const APART = 0.25;

/** Those ways, as `onHead` answers them, with the mouth as shut as the head's and with none of its moods, in place. */
export function atRest(head: FaceHead, frame: FaceFrame, ways: readonly Float32Array[]): void {
  const { skin, moods = [], jaw } = head;
  const { morphTargets, morphTargetCount: count = 0 } = skin;
  const shape = (target: number): Float32Array =>
    Float32Array.from(
      { length: skin.positions.length },
      (_, k) => morphTargets?.[(k - (k % 3)) * count + target * 3 + (k % 3)] as number,
    );
  withoutMoods(
    moods.map((mood) => shape(targetOf(skin, mood))),
    faceWays(head).map(({ offsets }) => offsets),
    ways,
  );
  if (jaw === undefined) return;
  const lips = lipsOf(skin.positions, shape(targetOf(skin, jaw)), frame);
  for (const way of ways) keepShut(way, lips);
}

/** Take out of each way what it has of those moods, in place. `others` is what else it may be. */
function withoutMoods(
  moods: readonly Float32Array[],
  others: readonly ArrayLike<number>[],
  ways: readonly Float32Array[],
): void {
  if (moods.length === 0) return;
  const each = [...moods, ...others];
  const size = moods.map((mood) => mood.reduce((most, x) => Math.max(most, Math.abs(x)), 0));
  const told = new Mixed(each.length, ways.length);
  const [gives, wants] = [new Float64Array(each.length), new Float64Array(ways.length)];
  const all = new Float64Array(each.length);
  for (let k = 0; k < (moods[0] as Float32Array).length; k += 1) {
    if (!moods.some((mood, m) => Math.abs(mood[k] as number) > 0.02 * (size[m] as number)))
      continue;
    each.forEach((one, i) => {
      const x = (gives[i] = one[k] as number);
      all[i] = (all[i] as number) + x * x;
    });
    ways.forEach((way, w) => (wants[w] = way[k] as number));
    told.take(gives, wants);
  }
  const much = told.solve(all.map((x) => x * 1e-3 + 1e-30));
  ways.forEach((way, w) =>
    way.forEach((x, k) => {
      let less = 0;
      moods.forEach(
        (mood, m) => (less += (much[m * ways.length + w] as number) * (mood[k] as number)),
      );
      way[k] = x - less;
    }),
  );
}

/** What a mouth is shut by. */
interface Lips {
  /** The points of one lip that touch the other, and which those are. */
  readonly touch: readonly (readonly [point: number, others: readonly number[]])[];
  /** The skin that comes along, with how much, and by which of `touch`, each with how much. */
  readonly round: readonly (readonly [
    point: number,
    much: number,
    by: readonly (readonly [number, number])[],
  ])[];
}

function lipsOf(at: Float32Array, jaw: Float32Array, frame: FaceFrame): Lips {
  const own = Array.from({ length: at.length / 3 }, (_, v) => frame.toOwn(placeAt(at, v)));
  /** How much of what the jaw does each point does: none on the upper lip, most on the lower one. */
  const long = own.map((_, v) => Math.hypot(...placeAt(jaw, v)));
  const most = long.reduce((a, b) => Math.max(a, b), 0) || 1;
  const goes = long.map((x) => x / most);
  const { lips, mouthCorners } = frame.marks;
  const wide = Math.abs(mouthCorners[0][0] - mouthCorners[1][0]) / 2;
  const far = (a: Place, b: Place): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const near = own.flatMap((p, v) => (far(p, lips) < wide * 1.2 ? [v] : []));
  const touch = near.flatMap((v): [number, number[]][] => {
    const others = near.filter(
      (o) =>
        far(own[v] as Place, own[o] as Place) < TOUCH &&
        Math.abs((goes[v] as number) - (goes[o] as number)) > APART,
    );
    return others.length > 0 ? [[v, others]] : [];
  });
  const round = own.flatMap((p, v): Lips['round'][number][] => {
    if (far(p, lips) > wide + ROUND) return [];
    const by = touch
      .map(([o], i) => {
        const d = far(p, own[o] as Place);
        /* The upper lip's skin goes by the upper lip, however near the lower one is. */
        const isSame = Math.exp(-((((goes[v] as number) - (goes[o] as number)) / 0.2) ** 2));
        return [i, d, isSame] as const;
      })
      .filter(([, d]) => d < ROUND);
    const least = by.reduce((a, [, d]) => Math.min(a, d), Infinity);
    const each = by.map(
      ([i, d, isSame]) => [i, Math.exp(-((d / (least + 0.03)) ** 2)) * isSame] as const,
    );
    const sum = each.reduce((a, [, x]) => a + x, 0);
    if (!(sum > 1e-9)) return [];
    const some = each.filter(([, x]) => x > sum * 1e-3).map(([i, x]) => [i, x / sum] as const);
    return [[v, 1 - eased(least / ROUND), some]];
  });
  return { touch, round };
}

function keepShut(way: Float32Array, { touch, round }: Lips): void {
  const by = touch.map(([v, others]) =>
    [0, 1, 2].map((k) => {
      const theirs = others.reduce((sum, o) => sum + (way[o * 3 + k] as number), 0) / others.length;
      return (theirs - (way[v * 3 + k] as number)) / 2;
    }),
  );
  for (const [v, much, from] of round)
    for (let k = 0; k < 3; k += 1) {
      let sum = 0;
      for (const [i, share] of from) sum += share * (by[i]?.[k] as number);
      way[v * 3 + k] = (way[v * 3 + k] as number) + much * sum;
    }
}
