/** What a hand of a person may be said to rest on, in words, and an animation with one said, changed or taken away. */
import type { AnimationData, RestData } from '@driftengine/game';

export type Hand = RestData['hand'];
export type Place = 'hip' | 'thigh' | 'belly' | 'chest' | 'head' | 'arm';

/** Where a hand rests, as an animator says it, and the bones it may lie on for that, the one it is meant for first. */
export const PLACES: Readonly<
  Record<Place, { readonly label: string; readonly on: (hand: Hand) => string[] }>
> = {
  hip: { label: 'Their hip', on: (hand) => ['hips', `${hand}UpperLeg`, 'spine'] },
  thigh: { label: 'Their thigh', on: (hand) => [`${hand}UpperLeg`, 'hips'] },
  belly: { label: 'Their belly or their back', on: () => ['spine', 'hips', 'chest'] },
  chest: { label: 'Their chest', on: () => ['chest', 'spine'] },
  head: { label: 'Their head', on: () => ['head', 'neck'] },
  arm: {
    label: 'Their other arm',
    on: (hand) => [`${other(hand)}LowerArm`, `${other(hand)}UpperArm`],
  },
};
const other = (hand: Hand): Hand => (hand === 'left' ? 'right' : 'left');

/** How long one comes on and goes, which is still part of it for whoever looks for it there. */
const COMES = 0.26;

/** What a hand rests on at a moment, and which of an animation's that is, or null where it rests on nothing then. */
export function restAt(
  { rests = [] }: AnimationData,
  hand: Hand,
  at: number,
): { readonly rest: RestData; readonly index: number } | null {
  const index = rests.findIndex(
    (one) => one.hand === hand && at > one.from - COMES && at < one.to + COMES,
  );
  const rest = rests[index];
  return rest === undefined ? null : { rest, index };
}

/** Which place a rest is on, by the bone it is meant for, or null for one that somebody wrote otherwise. */
export const placeOf = ({ on, hand }: RestData): Place | null =>
  (Object.keys(PLACES) as Place[]).find((place) => PLACES[place].on(hand).join() === on.join()) ??
  (Object.keys(PLACES) as Place[]).find((place) => PLACES[place].on(hand)[0] === on[0]) ??
  null;

/** An animation in which a hand rests somewhere from a moment on: the one it rested by then moved, or a new one to its end. Null takes it away. */
export function withRest(
  one: AnimationData,
  hand: Hand,
  at: number,
  place: Place | null,
): AnimationData {
  const known = restAt(one, hand, at);
  const rests = [...(one.rests ?? [])];
  if (place === null) {
    if (known !== null) rests.splice(known.index, 1);
  } else {
    const on = PLACES[place].on(hand);
    if (known !== null) rests[known.index] = { ...known.rest, on };
    else rests.push({ hand, on, from: at, to: one.length });
  }
  const { rests: _, ...rest } = one;
  return rests.length === 0 ? rest : { ...rest, rests };
}

/** And with what is said of one changed: from when, to when, or which way its fingers point. */
export const withRestAs = (
  one: AnimationData,
  index: number,
  change: Partial<RestData>,
): AnimationData => ({
  ...one,
  rests: (one.rests ?? []).map((rest, i) => (i === index ? { ...rest, ...change } : rest)),
});
