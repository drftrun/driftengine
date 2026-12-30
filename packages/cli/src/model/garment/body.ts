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
  return { neckAt, thighs, sides, hips: joints[sides[0]]!.parent, hipY, limbs, head, alongArm };
}
export type Measured = ReturnType<typeof measured>;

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
