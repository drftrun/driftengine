/**
 * Arms that bend the way arms bend.
 *
 * A wrist's place leaves one thing open: how far round the elbow is. Here every place it could be is looked at on every
 * frame and marked, by what a shoulder cannot do, by what would be inside the body, the head or the floor, and by how far
 * it is from the way the pose asked for. Then the one line through all the frames is taken that has the fewest marks and
 * the shortest way to go, so an elbow never jumps from one side of an arm to the other. Where no place will do, the hand
 * gives way, as little as it takes and not all at once.
 *
 * A shoulder's own turn is told from an arm that hangs and folds straight ahead: 90 is folded flat across the chest, and
 * less than nothing is folded away from the body. Its limits were measured on recorded people.
 */
import { lineAt, soften } from './evened.ts';
import type { Movement } from './movement.ts';
import { placeOf, placesOf, turnAt } from './movement.ts';
import type { Side } from './person.ts';
import { spanOf } from './person.ts';
import { ARM, ARM_SHUT, reachArm } from './reach.ts';
import type { Girth } from './shape.ts';
import type { Q, V } from './turns.ts';
import {
  DEG,
  across,
  back,
  clamp,
  cross,
  dot,
  long,
  minus,
  plus,
  times,
  turned,
  unit,
  vec,
} from './turns.ts';

/** How many places round the arm are looked at, and how often a hand is asked to give way. */
const ROUND = 72;
const TRIES = 9;
/** Where a hand is easy to have, from its shoulder: a little out, down, and ahead. */
const EASY: V = [0.06, -0.1, 0.3];
/** How thick an arm is along itself: from shoulder to elbow (0 to 1) and on to the wrist (1 to 2). */
export const ALONG = [
  [0.7, 0.04],
  [1, 0.043],
  [1.3, 0.045],
  [1.6, 0.042],
  [1.9, 0.038],
] as const;
const COS = Float64Array.from({ length: ROUND }, (_, i) => Math.cos((2 * Math.PI * i) / ROUND));
const SIN = Float64Array.from({ length: ROUND }, (_, i) => Math.sin((2 * Math.PI * i) / ROUND));

/** The body round an arm on one frame. */
export interface Round {
  readonly hips: V;
  readonly line: V;
  readonly span: number;
  readonly hipsTurn: Q;
  readonly chest: Q;
  readonly skull: V;
}

/** The body an arm goes round on one frame, where its joints are known. */
export function roundOf(m: Movement, p: Float64Array, f: number): Round {
  const { part, girth } = m.rig;
  const hips = placeOf(p, m, f, part.hips);
  const line = minus(placeOf(p, m, f, part.neck), hips);
  const skull = plus(
    placeOf(p, m, f, part.head),
    turned(turnAt(m, f, part.head), [0, girth.skullUp, 0]),
  );
  const [hipsTurn, chest] = [turnAt(m, f, part.hips), turnAt(m, f, part.chest)];
  return { hips, line, span: dot(line, line), hipsTurn, chest, skull };
}

/** One of a trunk's thicknesses, so much of the way up it. */
function wideAt(trunk: Girth['trunk'], which: 1 | 2 | 3, up: number): number {
  let [low, high] = [trunk[0], trunk[0]] as [Girth['trunk'][number], Girth['trunk'][number]];
  for (const row of trunk) {
    [low, high] = [high, row];
    if (row[0] >= up) break;
  }
  const span = high[0] - low[0];
  return span <= 0 ? high[which] : low[which] + ((high[which] - low[which]) * (up - low[0])) / span;
}

/** How far into the trunk a place on an arm so thick is, and the way out of it. */
export function insideTrunk(body: Round, girth: Girth, q: V, thick: number): readonly [number, V] {
  const t = dot(minus(q, body.hips), body.line) / body.span;
  const k = clamp(t, 0, 1);
  const off = minus(q, plus(body.hips, body.line, k));
  const mix = (v: V): V =>
    unit(plus(times(turned(body.hipsTurn, v), 1 - k), turned(body.chest, v), k));
  const [side, ahead] = [mix([1, 0, 0]), mix([0, 0, 1])];
  const [x, y] = [dot(off, side), dot(off, ahead)];
  const w = wideAt(girth.trunk, 1, k) + thick + girth.sleeve;
  const d = wideAt(girth.trunk, y > 0 ? 2 : 3, k) + thick + girth.sleeve;
  const far = Math.sqrt((x / w) ** 2 + (y / d) ** 2);
  const deep = t > -0.12 && t < 1.04 ? Math.max(0, 1 - far) * Math.min(w, d) : 0;
  return [deep, unit(plus(plus(times(side, x / w), ahead, y / d), [1e-6, 1e-6, 1e-6]))];
}

/** A direction as the arm's own shoulder sees it: out to its side, up, and ahead. */
const seenBy = (chest: Q, side: Side, v: V): V => {
  const q = turned(back(chest), v);
  return [side === 'L' ? q[0] : -q[0], q[1], q[2]];
};

/** The turn of an upper arm about itself, in degrees, and which way it points, from the ways its two bones do. */
export function shoulderOf(upper: V, fore: V, chest: Q, side: Side): readonly [number, V] {
  const h = unit(seenBy(chest, side, unit(upper)));
  const f = seenBy(chest, side, unit(fore));
  const fold = unit(across(f, h));
  /* Where an arm that only swung up from hanging would fold. */
  const down: V = [0, -1, 0];
  const k = h[2] / Math.max(1 + dot(h, down), 0.05);
  const plain = unit(minus([0, 0, 1], times(plus(down, h), k)));
  return [DEG * Math.atan2(dot(cross(plain, fold), h), dot(plain, fold)), h];
}

/** What a shoulder cannot do, as a mark that grows with how far past it goes: ten degrees too far is 1. */
export function strainOf(turn: number, [out, up, ahead]: V): number {
  const over = clamp((up - 0.85) / 0.15, 0, 1);
  const wide = clamp(out, 0, 1);
  const low = -35 - 50 * wide - 40 * over;
  const high = 100 + 8 * wide - 25 * clamp(up, 0, 0.85) + 40 * over;
  const behind = lineAt([-1, -0.4, 0.2], [0.8, 0.72, 0.42], up);
  return (
    (Math.max(low - turn, 0) / 10) ** 2 +
    (Math.max(turn - high, 0) / 10) ** 2 +
    (Math.max(-0.5 - out, 0) / 0.1) ** 2 +
    (Math.max(-ahead - behind, 0) / 0.1) ** 2
  );
}

/** A push here and there made one that comes and goes: each frame's is at least what it needs, and its neighbours lead up to it. */
function swell(push: Float64Array): Float64Array {
  const n = push.length / 3;
  const size = Float64Array.from({ length: n }, (_, f) => long(vec(push, f * 3)));
  if (Math.max(...size) < 1e-4) return push;
  const much = new Float64Array(n);
  const way = new Float64Array(n * 3);
  for (let f = 0; f < n; f += 1) {
    let sum: V = [0, 0, 0];
    for (let g = 0; g < n; g += 1) {
      const near = Math.exp(-0.5 * ((f - g) / 3.5) ** 2);
      sum = plus(sum, vec(push, g * 3), near);
      much[f] = Math.max(much[f] as number, near * (size[g] as number));
    }
    way.set(unit(sum), f * 3);
  }
  const even = soften(much, 1.6);
  return way.map((x, i) => x * (even[Math.floor(i / 3)] as number));
}

export interface Bent {
  readonly movement: Movement;
  /** The shoulder's own turn, in degrees a frame: what a palm is told from. */
  readonly shoulder: Float64Array;
}

/**
 * Put a wrist where it is asked, or as near as the body lets it, and the elbow where an elbow would be. `sure`: how much the
 * pose means the way it gave for the elbow, 0 to 1 a frame: a hand that is held somewhere does.
 */
export function bendArm(
  m: Movement,
  side: Side,
  asked: Float64Array,
  pole: Float64Array,
  sure: ArrayLike<number>,
  girth: Girth,
): Bent {
  const { rig, frames } = m;
  const { part } = rig;
  const p = placesOf(m);
  const upper = spanOf(rig, `upperArm.${side}`, `forearm.${side}`);
  const fore = spanOf(rig, `forearm.${side}`, `hand.${side}`);
  const start = (f: number): V => placeOf(p, m, f, part[`upperArm.${side}`]);
  const bodies = Array.from({ length: frames }, (_, f) => roundOf(m, p, f));
  let wrist = asked.slice();
  const wants = (f: number): V => vec(wrist, f * 3);
  /* The hand itself is out of the body first, before anything is asked of the elbow. */
  for (let go = 0; go < 5; go += 1) {
    const push = new Float64Array(frames * 3);
    let most = 0;
    bodies.forEach((body, f) => {
      const [deep, out] = insideTrunk(body, girth, wants(f), 0.042);
      const off = minus(wants(f), body.skull);
      const near = Math.max(girth.skull + 0.045 - long(off), 0);
      const by = plus(times(out, deep), unit(off), near);
      most = Math.max(most, long(by));
      push.set(times(by, 1.05), f * 3);
    });
    if (most < 0.003) break;
    const by = swell(push);
    wrist = wrist.map((x, i) => x + (by[i] as number));
  }

  const marks = new Float64Array(frames * ROUND);
  const deepest = new Float64Array(frames * ROUND);
  const hard = new Float64Array(frames * ROUND);
  const leave = new Float64Array(frames * ROUND * 3);
  /* The way to each place and the elbow there, as the chest sees them: what it costs to go from one to another. */
  const rays = new Float64Array(frames * ROUND * 3);
  const seen = new Float64Array(frames * ROUND * 3);
  const wide = new Float64Array(frames);
  const pick = new Int32Array(frames);
  for (let go = 0; go < TRIES; go += 1) {
    marks.fill(0);
    deepest.fill(0);
    for (let f = 0; f < frames; f += 1) {
      const body = bodies[f] as Round;
      const from = start(f);
      const way = minus(wants(f), from);
      const d = clamp(long(way), (upper + fore) * ARM_SHUT, (upper + fore) * ARM);
      const along = unit(way);
      const x = (upper * upper - fore * fore + d * d) / (2 * d);
      const mid = plus(from, along, x);
      const r = Math.sqrt(Math.max(upper * upper - x * x, 0));
      const end = plus(from, along, d);
      wide[f] = r;
      /* The round is laid out from the chest's own way down, so that it stays put from frame to frame. */
      const u = unit(across(turned(body.chest, [0, -1, -0.35]), along));
      const v = cross(along, u);
      const toward = unit(across(vec(pole, f * 3), along));
      const s = sure[f] as number;
      const open = clamp(r / 0.06, 0.15, 1);
      const inward = back(body.chest);
      for (let i = 0; i < ROUND; i += 1) {
        const o = f * ROUND + i;
        const ray = plus(times(u, COS[i] as number), v, SIN[i] as number);
        const elbow = plus(mid, ray, r);
        let mark = 0;
        for (const [t, thick] of ALONG) {
          const q =
            t <= 1 ? plus(times(from, 1 - t), elbow, t) : plus(times(elbow, 2 - t), end, t - 1);
          const [deep, out] = insideTrunk(body, girth, q, thick);
          const head = Math.max(girth.skull + thick - 0.012 - long(minus(q, body.skull)), 0);
          mark += (deep / 0.01) ** 2 + (head / 0.01) ** 2;
          if (deep > (deepest[o] as number)) {
            deepest[o] = deep;
            leave.set(times(out, Math.min(1, Math.max(t - 0.6, 0.3))), o * 3);
          }
        }
        mark += (Math.max(0.056 - elbow[1], 0) / 0.01) ** 2;
        const [turn, h] = shoulderOf(minus(elbow, from), minus(end, elbow), body.chest, side);
        hard[o] = strainOf(turn, h);
        mark += 1.5 * (hard[o] as number);
        /* What it can do and would not: an elbow lifted over its shoulder, or turned near the end of its way. */
        mark +=
          (1.2 - 0.8 * s) * (Math.max(h[1] - 0.2, 0) / 0.25) ** 2 +
          0.5 * (Math.max(-12 - turn, 0) / 25) ** 2 +
          0.5 * (Math.max(turn - 92, 0) / 20) ** 2;
        /* Nor does a forearm hang off an elbow that is up over the shoulder: that is a broken wing. */
        const drop = seenBy(body.chest, side, unit(minus(end, elbow)))[1];
        mark += 30 * clamp((h[1] - 0.02) / 0.2, 0, 1) * clamp((-0.1 - drop) / 0.25, 0, 1);
        mark += (1.1 + 9 * s) * (1 - dot(ray, toward)) * Math.max(open, 0.8 * s);
        marks[o] = mark;
        rays.set(turned(inward, ray), o * 3);
        seen.set(turned(inward, minus(elbow, from)), o * 3);
      }
    }
    line(marks, seen, rays, frames, pick);
    const push = new Float64Array(frames * 3);
    let [most, sorest] = [0, 0];
    for (let f = 0; f < frames; f += 1) {
      const o = f * ROUND + (pick[f] as number);
      const left = deepest[o] as number;
      const sore =
        clamp(Math.sqrt(hard[o] as number) - 0.8, 0, 4) * clamp((wide[f] as number) / 0.05, 0, 1);
      [most, sorest] = [Math.max(most, left), Math.max(sorest, sore)];
      const easy = turned((bodies[f] as Round).chest, [
        side === 'L' ? EASY[0] : -EASY[0],
        EASY[1],
        EASY[2],
      ]);
      const by = plus(
        left > 0 ? times(vec(leave, o * 3), left * 0.9) : [0, 0, 0],
        minus(plus(start(f), easy), wants(f)),
        sore * 0.09,
      );
      push.set(by, f * 3);
    }
    if ((most < 0.006 && sorest < 0.1) || go === TRIES - 1) break;
    const by = swell(push);
    wrist = wrist.map((x, i) => x + (by[i] as number));
  }

  let chosen = new Float64Array(frames * 3);
  for (let f = 0; f < frames; f += 1)
    chosen.set(vec(rays, (f * ROUND + (pick[f] as number)) * 3), f * 3);
  if (frames > 4) chosen = soften(chosen, 1.3, 3) as Float64Array<ArrayBuffer>;
  const movement = reachArm(m, side, wants, (f) =>
    turned((bodies[f] as Round).chest, unit(vec(chosen, f * 3))),
  );
  return { movement, shoulder: shouldersOf(movement, side) };
}

/** The one line of elbows through all the frames with the fewest marks and the shortest way to go, into `pick`. */
function line(
  marks: Float64Array,
  seen: Float64Array,
  rays: Float64Array,
  frames: number,
  pick: Int32Array,
): void {
  /* A movement begins and ends on a pose others share, so there the elbow is where that pose alone would have it. */
  for (const f of new Set([0, frames - 1])) {
    let least = 0;
    for (let i = 1; i < ROUND; i += 1)
      if ((marks[f * ROUND + i] as number) < (marks[f * ROUND + least] as number)) least = i;
    for (let i = 0; i < ROUND; i += 1) {
      const round = Math.abs(((i - least + ROUND * 1.5) % ROUND) - ROUND / 2);
      marks[f * ROUND + i] = (marks[f * ROUND + i] as number) + 2 * round * round;
    }
  }
  const came = new Uint8Array(frames * ROUND);
  let best = marks.slice(0, ROUND);
  for (let f = 1; f < frames; f += 1) {
    const next = new Float64Array(ROUND);
    for (let i = 0; i < ROUND; i += 1) {
      const a = (f * ROUND + i) * 3;
      let least = Infinity;
      for (let k = 0; k < ROUND; k += 1) {
        const b = ((f - 1) * ROUND + k) * 3;
        let [went, turn] = [0, 0];
        for (let c = 0; c < 3; c += 1) {
          went += ((seen[a + c] as number) - (seen[b + c] as number)) ** 2;
          turn += ((rays[a + c] as number) - (rays[b + c] as number)) ** 2;
        }
        const total = (best[k] as number) + 0.45 * (went / 0.035 ** 2 + (0.6 * turn) / 0.25 ** 2);
        if (total < least) {
          least = total;
          came[f * ROUND + i] = k;
        }
      }
      next[i] = (marks[f * ROUND + i] as number) + least;
    }
    best = next;
  }
  let at = 0;
  for (let i = 1; i < ROUND; i += 1) if ((best[i] as number) < (best[at] as number)) at = i;
  for (let f = frames - 1; f >= 0; f -= 1) {
    pick[f] = at;
    at = came[f * ROUND + at] as number;
  }
}

/** Each frame's own turn of a shoulder, in degrees. */
export function shouldersOf(m: Movement, side: Side): Float64Array {
  const p = placesOf(m);
  const { part } = m.rig;
  return Float64Array.from({ length: m.frames }, (_, f) => {
    const at = (name: 'upperArm' | 'forearm' | 'hand'): V =>
      placeOf(p, m, f, part[`${name}.${side}`]);
    const [a, b, c] = [at('upperArm'), at('forearm'), at('hand')];
    return clamp(shoulderOf(minus(b, a), minus(c, b), turnAt(m, f, part.chest), side)[0], -90, 120);
  });
}
