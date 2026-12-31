/** Where of somebody everything is that a garment is measured from: their neck, their hips, how far along an arm a place is. */
import type { DrftSkin } from '@driftengine/drft';
import type { PersonJoints } from '@driftengine/animation';
import type { V } from './lift.ts';

export function measured(skin: DrftSkin, person: PersonJoints) {
  const { joints } = skin;
  const places = joints.map((_, j): V => placeOf(skin, j));
  const at = (ref: string | number): number =>
    typeof ref === 'number' ? ref : joints.findIndex(({ name }) => name === ref);
  const under = (top: number): boolean[] => {
    const own: boolean[] = [];
    joints.forEach(({ parent }, j) => own.push(j === top || (parent >= 0 && own[parent] === true)));
    return own;
  };
  const neckAt = places[at(person.neck)]!;
  const thighs = [places[at(person.left.thigh)]!, places[at(person.right.thigh)]!] as const;
  const hipY = (thighs[0][1] + thighs[1][1]) / 2;
  const limbs = [person.left, person.right].map((side) => {
    const line = [side.upperArm, side.forearm, side.hand].map((ref) => places[at(ref)]!) as [
      V,
      V,
      V,
    ];
    return {
      line,
      own: under(at(side.upperArm)),
      leg: under(at(side.thigh)),
      hand: under(at(side.hand)),
      foot: under(at(side.foot)),
    };
  });
  const head = under(at(person.head));
  const headAt = places[at(person.head)]!;
  /** How far along an arm a place is, from the shoulder. */
  const alongArm = ([a, b, c]: readonly [V, V, V], q: V): number => {
    const on = (from: V, to: V): readonly [far: number, along: number, long: number] => {
      const e = to.map((x, k) => x - from[k]!) as unknown as V;
      const l = Math.hypot(...e) || 1;
      const t = Math.max(
        0,
        Math.min(
          1,
          ((q[0] - from[0]) * e[0] + (q[1] - from[1]) * e[1] + (q[2] - from[2]) * e[2]) / (l * l),
        ),
      );
      return [Math.hypot(...q.map((x, k) => x - from[k]! - e[k]! * t)), t * l, l];
    };
    const [upper, lower] = [on(a, b), on(b, c)];
    return upper[0] <= lower[0] ? upper[1] : upper[2] + lower[1];
  };
  const sides = [at(person.left.thigh), at(person.right.thigh)] as const;
  return {
    neckAt,
    headAt,
    thighs,
    sides,
    hips: joints[sides[0]]!.parent,
    hipY,
    limbs,
    head,
    alongArm,
  };
}
export type Measured = ReturnType<typeof measured>;

/** How far from its bone the skin of a neck is at the most, and how far to a side of the middle it is looked at behind and before, in metres. */
const [NEAR, BESIDE] = [0.16, 0.03];

interface Mesh {
  readonly positions: ArrayLike<number>;
  readonly indices: ArrayLike<number>;
}

/** How far the skin round a place goes at its height: behind, before and to both sides. Infinite where there is none. */
function round(
  { positions, indices }: Mesh,
  [x, y, z]: V,
): readonly [behind: number, before: number, left: number, right: number] {
  let [behind, before, left, right] = [Infinity, -Infinity, Infinity, -Infinity];
  const at = (v: number, c: number): number => positions[v * 3 + c]!;
  for (let i = 0; i < indices.length; i += 1) {
    const [a, b] = [indices[i]!, indices[i % 3 === 2 ? i - 2 : i + 1]!];
    if (at(a, 1) > y === at(b, 1) > y) continue;
    /* Where this edge goes through that height. */
    const t = (y - at(a, 1)) / (at(b, 1) - at(a, 1));
    const [across, ahead] = [0, 2].map((c) => at(a, c) + (at(b, c) - at(a, c)) * t) as [
      number,
      number,
    ];
    if (Math.abs(across - x) > NEAR || Math.abs(ahead - z) > NEAR) continue;
    [left, right] = [Math.min(left, across), Math.max(right, across)];
    if (Math.abs(across - x) > BESIDE) continue;
    [behind, before] = [Math.min(behind, ahead), Math.max(before, ahead)];
  }
  return [behind, before, left, right];
}

/**
 * How far something is from a neck, in metres: to its side, and down from where it begins. An edge that is as far from it all round is what a
 * neck of a sweater is. **From the skin of it and not from its bone**, which on many bodies lies in the spine, four centimetres
 * from the skin behind it and ten from the one before; and not in a ball either, which goes into a back that is flat to a point.
 *
 * `middle` is how far ahead the middle of it is, half way between the skin behind and before.
 *
 * It is an oval at the height of its joint and another half way up to the head, since a neck leans ahead as it goes up.
 */
export function fromNeck(
  mesh: Mesh,
  neckAt: V,
  headAt: V,
): { readonly far: (x: number, y: number, z: number) => number; readonly middle: number } {
  const upAt = neckAt.map((from, c) => from + (headAt[c]! - from) / 2) as unknown as V;
  const [behind, before] = round(mesh, neckAt);
  const up = round(mesh, upAt);
  const isThere = before > behind && up[1] > up[0] && up[3] > up[2];
  /* A body that ends below its neck has a joint and no skin there: as thick as a neck is. */
  const middle = isThere ? [(behind + before) / 2, (up[0] + up[1]) / 2] : [neckAt[2], upAt[2]];
  const deep = isThere ? [(before - behind) / 2, (up[1] - up[0]) / 2] : [0.062, 0.062];
  const wide = isThere ? (up[3] - up[2]) / 2 : 0.062;
  const tall = Math.max(0.01, upAt[1] - neckAt[1]);
  const far = (x: number, y: number, z: number): number => {
    const t = Math.max(0, Math.min(1, (y - neckAt[1]) / tall));
    const [across, ahead] = [
      x - neckAt[0] - (upAt[0] - neckAt[0]) * t,
      z - middle[0]! - (middle[1]! - middle[0]!) * t,
    ];
    const depth = deep[0]! + (deep[1]! - deep[0]!) * t;
    const share = Math.hypot(across / wide, ahead / depth);
    const aside = share <= 1 ? 0 : Math.hypot(across, ahead) * (1 - 1 / share);
    return Math.hypot(aside, Math.max(0, neckAt[1] - y));
  };
  return { far, middle: middle[0]! };
}

/** Where the back of a neck is no longer that: so far to a side of the middle an edge is looked for, and by no more than this it is lower in the middle, in metres. */
const [FROM_SIDE, TO_SIDE, DIPS] = [0.045, 0.07, 0.015];
/** Skin that is no farther from a neck than this is that neck's. */
const SHUT = 0.002;
/** Over so much from the middle of a neck to behind it that comes in, in metres. */
const COMES = 0.03;

/**
 * How far under the line across a nape a place is, in metres: an edge goes across there and does not go down to where a neck has its joint. **In the middle of a back there is nothing beside a neck to be away from**, so an edge that
 * is as far from it all round was five centimetres lower there than on the muscles to either side, which stand up beside it. `far` is how far a place is from the neck, and `open` how far that is to be open behind.
 */
export function napeOf(
  { positions }: Pick<Mesh, 'positions'>,
  neckAt: V,
  headAt: V,
  middle: number,
  far: (x: number, y: number, z: number) => number,
  open: number,
): (x: number, y: number, z: number) => number {
  /* Where the edge is beside the middle, and where it would be if it were not open at all. */
  const [beside, shut] = [
    [-Infinity, -Infinity],
    [-Infinity, -Infinity],
  ];
  for (let i = 0; i < positions.length; i += 3) {
    const [x, y, z] = [positions[i]!, positions[i + 1]!, positions[i + 2]!];
    const aside = Math.abs(x - neckAt[0]);
    if (aside < FROM_SIDE || aside > TO_SIDE || z > middle || y > headAt[1] || y < neckAt[1] - NEAR)
      continue;
    const s = x < neckAt[0] ? 0 : 1;
    const is = y > beside[s]! || y > shut[s]! ? far(x, y, z) : 0;
    if (is >= open) beside[s] = Math.max(beside[s]!, y);
    if (is >= SHUT) shut[s] = Math.max(shut[s]!, y);
  }
  /* The lower of the two, or it is over a muscle that only one side has. */
  const high = Math.min(...beside, ...shut.map((y) => y - open));
  return (x, y, z) => {
    const aside = (x - neckAt[0]) / TO_SIDE;
    if (high === -Infinity || Math.abs(aside) >= 1 || z > middle) return -Infinity;
    /* Not all at once beside a neck: where that begins the line is far under what it is behind. */
    const there = Math.min(1, (middle - z) / COMES);
    return high - DIPS * (1 - aside * aside) - 0.1 * (1 - there) - y;
  };
}

/** Where a joint is as the skeleton was built. */
function placeOf({ inverseBind }: DrftSkin, j: number): V {
  const m = inverseBind.subarray(j * 16, j * 16 + 16);
  /* The place that comes to nought: the turn undone on what it is moved by, whatever it is scaled by. */
  const [a, b, c, d, e, f, g, h, i] = [
    m[0]!,
    m[4]!,
    m[8]!,
    m[1]!,
    m[5]!,
    m[9]!,
    m[2]!,
    m[6]!,
    m[10]!,
  ];
  const det = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g) || 1;
  const [x, y, z] = [-m[12]!, -m[13]!, -m[14]!];
  return [
    ((e * i - f * h) * x + (c * h - b * i) * y + (b * f - c * e) * z) / det,
    ((f * g - d * i) * x + (a * i - c * g) * y + (c * d - a * f) * z) / det,
    ((d * h - e * g) * x + (b * g - a * h) * y + (a * e - b * d) * z) / det,
  ];
}
