/**
 * Eyes that shut: the shape of a blink put right, so that both lids meet on the ball and in one line.
 *
 * The movement stays its maker's. Where it has the two edges of an eye go is taken as where they ought to meet; both are brought there, turned round the
 * middle of the ball as a visor turns, and the skin over them turns along the less the farther it is from the edge. Sent there in straight lines instead,
 * a lid is crumpled, and it goes through the ball on its way: for that the shape goes round it (`withMorphArc`).
 */
import { morphNormals, withMorphArc } from '@driftengine/core';
import type { MeshData } from '@driftengine/drft';

import type { EyeLids, EyeLine } from './eyeLids.ts';
import { onBall } from './eyeLids.ts';
import type { Place } from './head.ts';
import { cross, dot, eased, less, placeAt, solve3, unit } from './head.ts';

/** So far past the line each edge goes, of the ball's radius, or a sliver of the eye is left between them. */
const PAST = 0.012;

/**
 * Where all of the skin is with one eye shut, in place: `at` as the shape had it, `open` as it is with the eye open. `radii` is how far from the middle the
 * edge lies as it is shut, and `least` how near any skin over the ball may come.
 */
export function shutLids(
  lids: EyeLids,
  open: ArrayLike<number>,
  at: Float64Array,
  middle: Place,
  radii: ArrayLike<number>,
  least: (triangle: number) => number,
): void {
  const line = lids.line(open);
  const along = lids.along(open, line);
  const { ways, inner } = line;
  const own = (p: Place): Place => {
    const d = less(p, inner);
    return [dot(d, ways[0]), dot(d, ways[1]), dot(d, ways[2])];
  };
  const high = Array.from(lids.rim, (v) => own(placeAt(open, v))[1]);
  const shut = Array.from(lids.rim, (v) => own(placeAt(at, v)));
  const isUpper = sides(high, along, line);
  const upper = waves(along, high, (i) => isUpper[i] === 1);
  const lower = waves(along, high, (i) => isUpper[i] !== 1);
  const meets = waves(
    along,
    shut.map((p) => p[1]),
    () => true,
  );
  const c = own(middle);
  const turns = new Float64Array(lids.rim.length * 4);
  lids.rim.forEach((_, i) => {
    const t = along[i] as number;
    const p = shut[i] as Place;
    /* Never past where either of them is as the eye is open. */
    const y = Math.max(waveAt(lower, t), Math.min(waveAt(upper, t), waveAt(meets, t)));
    const past = (isUpper[i] === 1 ? -PAST : PAST) * lids.eye.radius * onBall(t);
    const x = t * line.long;
    const r = radii[i] as number;
    const deep = r * r - (x - c[0]) ** 2 - (y + past - c[1]) ** 2;
    const lies: Place = [x, y + past, c[2] + Math.sqrt(Math.max(deep, 0.02 * r * r))];
    const on = onBall(t);
    const goal: Place = [
      p[0] + (lies[0] - p[0]) * on,
      p[1] + (lies[1] - p[1]) * eased(Math.min(t, 1 - t) / 0.06),
      p[2] + (lies[2] - p[2]) * on,
    ];
    const [from, to] = [less(p, c), less(goal, c)];
    const [a, b] = [unit(from), unit(to)];
    const axis = cross(a, b);
    const sine = Math.hypot(...axis);
    const angle = Math.atan2(sine, dot(a, b));
    const much = sine > 1e-12 ? angle / sine : 0;
    for (let k = 0; k < 3; k += 1)
      turns[i * 4 + k] =
        (axis[0] * ways[0][k as 0] + axis[1] * ways[1][k as 0] + axis[2] * ways[2][k as 0]) * much;
    turns[i * 4 + 3] = Math.hypot(...to) / Math.hypot(...from) - 1;
  });
  /* The axes of an eye told along, up and ahead may be the other hand's, which turns a cross product round. */
  const hand = Math.sign(dot(cross(ways[0], ways[1]), ways[2]));
  lids.handOn(turns, 4, (v, by) => {
    const d = less(placeAt(at, v), middle);
    const w: Place = [by[0] as number, by[1] as number, by[2] as number].map(
      (x) => x * hand,
    ) as unknown as Place;
    const angle = Math.hypot(...w);
    const k = unit(w);
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    const round = cross(k, d);
    const stays = dot(k, d) * (1 - cos);
    for (let n = 0; n < 3; n += 1)
      at[v * 3 + n] =
        (middle[n] as number) +
        ((d[n] as number) * cos + (round[n] as number) * sin + (k[n] as number) * stays) *
          (1 + (by[3] as number));
  });
  lids.off.lift(at, middle, least);
}

/** Which points of the edge are the upper lid's. Near the corners, where the two are one, it makes no difference. */
function sides(high: readonly number[], along: Float64Array, { long }: EyeLine): Uint8Array {
  return Uint8Array.from(high, (_, i) => {
    let [over, all] = [0, 0];
    /* Over the middle between the two edges, and not over the corners: an eye may slant or be nearly all upper lid. */
    high.forEach((h, j) => {
      const near = Math.exp(-((((along[j] as number) - (along[i] as number)) / 0.08) ** 2));
      over += near * h;
      all += near;
    });
    return (high[i] as number) > over / all - 1e-9 * long ? 1 : 0;
  });
}

/** Some heights along an eye as the three slowest waves there are between its corners. */
function waves(
  along: Float64Array,
  high: readonly number[],
  counts: (i: number) => boolean,
): Place {
  const A = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  const b = [0, 0, 0];
  along.forEach((t, i) => {
    if (!counts(i)) return;
    const s = [1, 2, 3].map((k) => Math.sin(k * Math.PI * t));
    for (let r = 0; r < 3; r += 1) {
      b[r] = (b[r] as number) + (s[r] as number) * (high[i] as number);
      for (let q = 0; q < 3; q += 1)
        A[r * 3 + q] = (A[r * 3 + q] as number) + (s[r] as number) * (s[q] as number);
    }
  });
  /* The quicker a wave the more it takes to have it: a lid is one arc that leans a little. */
  for (const [k, stiff] of [0.001, 0.02, 0.6].entries()) A[k * 4] = (A[k * 4] as number) + stiff;
  return solve3(A, b);
}
const waveAt = (of: Place, t: number): number =>
  of[0] * Math.sin(Math.PI * t) +
  of[1] * Math.sin(2 * Math.PI * t) +
  of[2] * Math.sin(3 * Math.PI * t);

/**
 * The skin with those shapes changed, each to where `ends` has it at its full weight, going round the balls on their way and turning the surface as
 * they do now.
 */
export function withShut(
  skin: MeshData,
  ends: ReadonlyMap<number, Float64Array>,
  middles: readonly Place[],
): MeshData {
  let made: MeshData = skin;
  for (const [target, end] of ends) {
    made = withoutArc(made, target);
    const { positions, morphTargets, morphTargetCount: count = 0 } = made;
    const targets = Float32Array.from(morphTargets ?? []);
    for (let v = 0; v < positions.length / 3; v += 1)
      for (let k = 0; k < 3; k += 1)
        targets[(v * count + target) * 3 + k] =
          (end[v * 3 + k] as number) - (positions[v * 3 + k] as number);
    made = { ...made, morphTargets: targets };
    if (made.morphNormals != null) made = { ...made, morphNormals: turnedAgain(made, target) };
    made = withMorphArc(made, { target, about: middles });
  }
  return made;
}

/** The turns a skin was given for its shapes, with those of one worked out from what it does now. */
function turnedAgain(skin: MeshData, target: number): Float32Array {
  const { positions, normals, indices, morphTargetCount: count = 0 } = skin;
  const out = Float32Array.from(skin.morphNormals ?? []);
  const one = new Float32Array(positions.length);
  for (let k = 0; k < one.length; k += 1)
    one[k] = skin.morphTargets?.[(k - (k % 3)) * count + target * 3 + (k % 3)] as number;
  const alone = { positions, normals, indices, morphTargets: one, morphTargetCount: 1 };
  const [turns] = morphNormals([alone]);
  for (let k = 0; k < one.length; k += 1)
    out[(k - (k % 3)) * count + target * 3 + (k % 3)] = turns?.[k] ?? 0;
  return out;
}

/** The skin without the way round one of its shapes had, which was one round where that went before. */
function withoutArc(skin: MeshData, target: number): MeshData {
  const { morphArcs = [], morphTargetCount: count = 0, morphTargets, morphNormals: turns } = skin;
  const which = morphArcs.indexOf(target);
  if (which < 0 || morphTargets === undefined) return skin;
  const gone = count - morphArcs.length + which;
  const points = skin.positions.length / 3;
  const rest = (each: Float32Array): Float32Array => {
    const out = new Float32Array(points * (count - 1) * 3);
    for (let v = 0; v < points; v += 1) {
      const [from, to] = [v * count * 3, v * (count - 1) * 3];
      out.set(each.subarray(from, from + gone * 3), to);
      out.set(each.subarray(from + gone * 3 + 3, from + count * 3), to + gone * 3);
    }
    return out;
  };
  return {
    ...skin,
    morphTargets: rest(morphTargets),
    morphTargetCount: count - 1,
    morphArcs: morphArcs.filter((_, i) => i !== which),
    ...(turns == null ? {} : { morphNormals: rest(turns) }),
  };
}
