/**
 * A body that stands is still. Recorded people carry a tremor, theirs and the cameras', that nobody sees in a kick and everybody
 * sees in somebody standing: here it goes, as much as a limb is slow, and not at all where it is fast.
 *
 * Before the feet are put on the floor and not after: the other way round, the evening takes them off it again.
 */
import type { Landing } from './embody.ts';
import { ofLeg } from './embody.ts';
import { lineAt, soften, widest } from './evened.ts';
import type { Movement } from './movement.ts';
import { RATE, fromOwn, ownTurns } from './movement.ts';
import type { PersonRig } from './person.ts';
import { SIDES } from './person.ts';
import { clamp } from './turns.ts';

/** How wide each of the evened copies is, and how fast a limb turns, in radians a second, when it is left as it is. */
const WIDE = [0, 0.8, 1.6, 2.5, 3.4];
const MOST = 3.4;
const [SLOW, FAST] = [1.4, 4.5];
/** What even the fastest is evened over where nothing lands: enough for a jolt of a single frame. */
const LEAST = 0.8;
/** And an arm that has nothing to do with what lands: one that snaps about beside a kick is nobody's. */
const SPARE = 1.5;

/** Each arm, each leg and the trunk: what is fast in one part of a limb is fast in all of it. */
function limbsOf(
  rig: PersonRig,
): { readonly name: 'arm' | 'leg' | 'trunk'; readonly side: string; readonly joints: number[] }[] {
  const of = new Map<number, string>();
  for (const s of SIDES) {
    for (const one of ['clavicle', 'upperArm', 'forearm', 'hand', 'knuckle'] as const)
      of.set(rig.part[`${one}.${s}`], `arm.${s}`);
    for (const one of ['thigh', 'shin', 'foot', 'toe'] as const)
      of.set(rig.part[`${one}.${s}`], `leg.${s}`);
  }
  const out = new Map<string, number[]>();
  rig.joints.forEach((_, j) => {
    const key = of.get(j) ?? of.get(rig.carrier[j] as number) ?? 'trunk';
    out.set(key, [...(out.get(key) ?? []), j]);
  });
  return [...out].map(([key, joints]) => ({
    name: key.split('.')[0] as 'arm' | 'leg' | 'trunk',
    side: key.split('.')[1] ?? '',
    joints,
  }));
}

export function calmed(m: Movement, loop = false, landing?: Landing): Movement {
  const { rig, frames } = m;
  if (frames < 8) return m;
  const own = ownTurns(m);
  const n = rig.joints.length;
  const each = n * 4;
  /* A loop comes round where its last frame is its first again, or nearly, the same way round in every joint. */
  let shut = loop;
  for (let j = 0; j < n && shut; j += 1) {
    let d = 0;
    for (let c = 0; c < 4; c += 1)
      d += (own[j * 4 + c] as number) * (own[(frames - 1) * each + j * 4 + c] as number);
    shut = d > 0.97;
  }
  const levels = WIDE.map((wide) => soften(own, wide, each, shut));
  const base = levels[2] as Float64Array;
  /* How fast each joint turns, a frame, in radians a second. */
  const speed = (f: number, j: number): number => {
    const g = f + 1 < frames ? f + 1 : shut ? 0 : f;
    let sum = 0;
    for (let c = 0; c < 4; c += 1)
      sum += ((base[g * each + j * 4 + c] as number) - (base[f * each + j * 4 + c] as number)) ** 2;
    return Math.sqrt(sum) * 2 * RATE;
  };
  const out = new Float64Array(own.length);
  const ends = (f: number, over: number): number => clamp(Math.min(f, frames - 1 - f) / over, 0, 1);
  const calmest = new Float64Array(frames).fill(MOST);
  for (const { name, side, joints } of limbsOf(rig)) {
    const fast = widest(
      Float64Array.from({ length: frames }, (_, f) => Math.max(...joints.map((j) => speed(f, j)))),
      5,
      shut,
    );
    const even = soften(fast, 2);
    const least = landing === undefined ? LEAST : 0;
    for (let f = 0; f < frames; f += 1) {
      let want =
        least + (MOST - least) * (1 - clamp(((even[f] as number) - SLOW) / (FAST - SLOW), 0, 1));
      /* Its ends are somebody else's beginnings. */
      if (!loop) want *= ends(f, 6);
      if (landing !== undefined) {
        want *= clamp((Math.abs(f - landing.frame) - 7) / 8, 0, 1);
        if (name === 'arm' && (ofLeg(landing) || landing.side !== side))
          want = Math.max(want, SPARE * ends(f, 4));
      }
      if (name !== 'arm') calmest[f] = Math.min(calmest[f] as number, want);
      for (const j of joints) pick(levels, want, f * each + j * 4, 4, out);
    }
  }
  let round = shut;
  for (let c = 0; c < 3; c += 1)
    round &&= Math.abs((m.hips[c] as number) - (m.hips[(frames - 1) * 3 + c] as number)) < 0.02;
  const places = WIDE.map((wide) => soften(m.hips, wide, 3, round));
  const hips = new Float64Array(frames * 3);
  for (let f = 0; f < frames; f += 1) pick(places, calmest[f] as number, f * 3, 3, hips);
  return fromOwn(rig, out, hips);
}

const STEPS = WIDE.map((_, i) => i);
/** Of the copies evened more and more, what is wanted, between the two nearest. */
function pick(
  levels: readonly Float64Array[],
  want: number,
  at: number,
  many: number,
  out: Float64Array,
): void {
  const k = lineAt(WIDE, STEPS, want);
  const i = Math.min(Math.floor(k), WIDE.length - 2);
  const t = k - i;
  const [a, b] = [levels[i] as Float64Array, levels[i + 1] as Float64Array];
  for (let c = at; c < at + many; c += 1)
    out[c] = (a[c] as number) * (1 - t) + (b[c] as number) * t;
}
