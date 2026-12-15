/** An animation's keys changed as the panel changes them: each change answers a new animation and leaves the old one. */
import {
  degreesFrom,
  momentIn,
  morphAt,
  noTurns,
  quaternionFrom,
  turnsAt,
} from '@driftengine/game';
import type { AnimationData, BoneKey, Ease, Triple } from '@driftengine/game';

/** Two keys nearer than this are one: a frame at 240 a second. */
export const NEAR = 1 / 240;
export type Side = 'turn' | 'move';

const tenth = (value: number): number => Math.round(value * 10) / 10 || 0;
const hundredth = (value: number): number => Math.round(value * 1000) / 1000 || 0;

/** The keys of a bone with one at `at` put in, or the one already there given this value. */
export function withKey(
  data: AnimationData,
  bone: string,
  side: Side,
  at: number,
  value: Triple,
): AnimationData {
  const track = data.bones[bone] ?? {};
  const keys = [...(track[side] ?? [])];
  const near = keys.findIndex((key) => Math.abs(key.at - at) < NEAR);
  const kept: Triple =
    side === 'turn'
      ? [tenth(value[0]), tenth(value[1]), tenth(value[2])]
      : [hundredth(value[0]), hundredth(value[1]), hundredth(value[2])];
  const key: BoneKey = { ...(near < 0 ? {} : keys[near]), at: hundredth(at), value: kept };
  if (near < 0) keys.push(key);
  else keys[near] = key;
  keys.sort((a, b) => a.at - b.at);
  return { ...data, bones: { ...data.bones, [bone]: { ...track, [side]: keys } } };
}

/** The keys of a bone without the one at `index`; a bone left with none is no longer in the file. */
export function withoutKey(
  data: AnimationData,
  bone: string,
  side: Side,
  index: number,
): AnimationData {
  const track = data.bones[bone] ?? {};
  const keys = (track[side] ?? []).filter((_, i) => i !== index);
  const rest = { ...track, [side]: keys };
  if (keys.length === 0) delete rest[side];
  const bones = { ...data.bones, [bone]: rest };
  if (rest.turn === undefined && rest.move === undefined) delete bones[bone];
  return { ...data, bones };
}

/** How the bone goes on from one key to the next. */
export function withEase(
  data: AnimationData,
  bone: string,
  side: Side,
  index: number,
  ease: Ease,
): AnimationData {
  const track = data.bones[bone] ?? {};
  const keys = (track[side] ?? []).map((key, i) => {
    if (i !== index) return key;
    const { ease: _, ...plain } = key;
    return ease === 'linear' ? plain : { ...key, ease };
  });
  return { ...data, bones: { ...data.bones, [bone]: { ...track, [side]: keys } } };
}

/** Each bone's turn at a moment, in degrees, as the animation has it there. */
export function turnsNow(
  data: AnimationData,
  at: number,
  names: readonly string[],
): Record<string, Triple> {
  const turns = noTurns(names.length);
  const move: Triple = [0, 0, 0];
  turnsAt(data, at, names, turns, move);
  return Object.fromEntries(
    names.map((name, j) => {
      const [x, y, z] = degreesFrom(turns[j] as ArrayLike<number>);
      return [name, [tenth(x), tenth(y), tenth(z)] as Triple];
    }),
  );
}

/** Where the root has moved to at a moment. */
export function moveNow(data: AnimationData, at: number, root: string): Triple {
  const move: Triple = [0, 0, 0];
  turnsAt(data, at, [root], noTurns(1), move);
  return move;
}

/** A whole pose keyed at a moment: every bone it names. */
export function withPose(
  data: AnimationData,
  at: number,
  turns: Readonly<Record<string, Triple>>,
): AnimationData {
  let made = data;
  for (const [bone, value] of Object.entries(turns)) made = withKey(made, bone, 'turn', at, value);
  return made;
}

/**
 * A key moved to another moment, or copied there: the keys kept in order of time, and one already at that moment given way
 * to it. Answers where the key is now among them.
 */
export function movedKey(
  data: AnimationData,
  bone: string,
  side: Side,
  index: number,
  to: number,
  copy = false,
): { readonly data: AnimationData; readonly index: number } {
  const track = data.bones[bone] ?? {};
  const keys = track[side] ?? [];
  const moving = keys[index];
  if (moving === undefined) return { data, index };
  const at = hundredth(Math.max(0, Math.min(data.length, to)));
  const moved: BoneKey = { ...moving, at };
  const rest = keys.filter((key, i) => (copy || i !== index) && Math.abs(key.at - at) >= NEAR);
  const all = [...rest, moved].sort((a, b) => a.at - b.at);
  return {
    data: { ...data, bones: { ...data.bones, [bone]: { ...track, [side]: all } } },
    index: all.indexOf(moved),
  };
}

/** Each bone's keys with a key put at a moment, from what it is there, so that cutting there changes nothing before or after. */
function keyedAt(data: AnimationData, at: number): AnimationData {
  let made = data;
  for (const [bone, track] of Object.entries(data.bones)) {
    if ((track.turn?.length ?? 0) > 0)
      made = withKey(made, bone, 'turn', at, turnsNow(data, at, [bone])[bone] as Triple);
    if ((track.move?.length ?? 0) > 0)
      made = withKey(made, bone, 'move', at, moveNow(data, at, bone));
  }
  return made;
}

/** The keys of every bone kept where `keep` says, and moved back by `by` seconds. */
function kept(
  data: AnimationData,
  keep: (at: number) => boolean,
  by: number,
  length: number,
): AnimationData {
  const bones = Object.fromEntries(
    Object.entries(data.bones).map(([bone, track]) => [
      bone,
      Object.fromEntries(
        Object.entries(track).map(([side, keys]) => [
          side,
          (keys as BoneKey[])
            .filter((key) => keep(key.at))
            .map((key) => ({ ...key, at: hundredth(key.at - by) })),
        ]),
      ),
    ]),
  );
  return { ...data, length: hundredth(length), bones };
}

/** What comes before a moment cut away: it begins there. */
export function cutBefore(data: AnimationData, at: number): AnimationData {
  return at <= 0 || at >= data.length
    ? data
    : kept(keyedAt(data, at), (t) => t >= at - NEAR, at, data.length - at);
}

/** What comes after a moment cut away: it ends there. */
export function cutAfter(data: AnimationData, at: number): AnimationData {
  return at <= 0 || at >= data.length
    ? data
    : kept(keyedAt(data, at), (t) => t <= at + NEAR, 0, at);
}

/** The turn `f` of the way from one quaternion to another, the short way. */
function slerp(a: readonly number[], b: readonly number[], f: number): number[] {
  let dot = a.reduce((sum, v, k) => sum + v * (b[k] as number), 0);
  const sign = dot < 0 ? -1 : 1;
  dot *= sign;
  const angle = Math.acos(Math.min(1, dot));
  const s = Math.sin(angle);
  const [wa, wb] = s < 1e-6 ? [1 - f, f] : [Math.sin((1 - f) * angle) / s, Math.sin(f * angle) / s];
  const out = a.map((v, k) => v * wa + (b[k] as number) * wb * sign);
  const length = Math.hypot(...out) || 1;
  return out.map((v) => v / length);
}

/**
 * Two animations of the same bones as one: `amount` of the second over the first, at every moment either has a key, and as
 * long as the first. A walk with a wave in its arms, a run a little hurt.
 */
export function mixed(
  first: AnimationData,
  second: AnimationData,
  amount: number,
  names: readonly string[],
  name: string,
): AnimationData {
  const times = new Set<number>();
  for (const one of [first, second])
    for (const track of Object.values(one.bones))
      for (const keys of [track.turn ?? [], track.move ?? []])
        for (const key of keys)
          times.add(hundredth(one === first ? key.at : (key.at / second.length) * first.length));
  const moments = [...times].filter((t) => t <= first.length).sort((a, b) => a - b);
  let made: AnimationData = { ...first, name, bones: {} };
  const [a, b] = [noTurns(names.length), noTurns(names.length)];
  const [ma, mb]: [Triple, Triple] = [
    [0, 0, 0],
    [0, 0, 0],
  ];
  for (const t of moments) {
    for (const one of [a, b]) for (const q of one) q.splice(0, 4, 0, 0, 0, 1);
    ma.fill(0);
    mb.fill(0);
    turnsAt(first, t, names, a, ma);
    /* The second at the same part of its own length, so that two walks of two speeds step together. */
    turnsAt(second, momentIn(second, (t / first.length) * second.length), names, b, mb);
    names.forEach((bone, j) => {
      const keyedHere = first.bones[bone] !== undefined || second.bones[bone] !== undefined;
      if (!keyedHere) return;
      const q = slerp(a[j] as number[], b[j] as number[], amount);
      made = withKey(made, bone, 'turn', t, degreesFrom(q));
    });
    const root = names[0] as string;
    if (first.bones[root]?.move !== undefined || second.bones[root]?.move !== undefined)
      made = withKey(
        made,
        root,
        'move',
        t,
        ma.map((v, k) => v + ((mb[k] as number) - v) * amount) as Triple,
      );
  }
  return made;
}

/** A turn in degrees as a quaternion, for whoever compares two of them. */
export const quaternionOf = (value: Triple): Float32Array =>
  quaternionFrom(value, new Float32Array(4));

/** A morph target's key at a moment put in, or the one there given this value. */
export function withMorphKey(
  data: AnimationData,
  name: string,
  at: number,
  value: number,
): AnimationData {
  const keys = [...(data.morphs?.[name] ?? [])];
  const near = keys.findIndex((key) => Math.abs(key.at - at) < NEAR);
  const key = { ...(near < 0 ? {} : keys[near]), at: hundredth(at), value: hundredth(value) };
  if (near < 0) keys.push(key);
  else keys[near] = key;
  keys.sort((a, b) => a.at - b.at);
  return { ...data, morphs: { ...data.morphs, [name]: keys } };
}

/** A morph target's keys without one; a target left with none is no longer in the file. */
export function withoutMorphKey(data: AnimationData, name: string, index: number): AnimationData {
  const keys = (data.morphs?.[name] ?? []).filter((_, i) => i !== index);
  const morphs = { ...data.morphs, [name]: keys };
  if (keys.length === 0) delete morphs[name];
  const { morphs: _, ...rest } = data;
  return Object.keys(morphs).length === 0 ? rest : { ...rest, morphs };
}

/** How far a morph target goes at a moment. */
export const morphNow = (data: AnimationData, name: string, at: number): number =>
  morphAt(data.morphs?.[name] ?? [], at);
