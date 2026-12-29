/**
 * The two shapes a mouth needs to speak and many heads are without: lips drawn together and out, for an O, and a lower lip under the teeth, for an F.
 *
 * Both are made out of what the head has. Where its lips are is where it presses them, how wide its mouth is where it smiles, and what belongs to the
 * lower lip is what goes down with the jaw. All else is measured in half a mouth, so a head may be of any size and look any way.
 *
 * What it gives up is a sculptor: these two are what any mouth does, and a head that comes with its own is better off with them. What would make it
 * wrong is a mesh with teeth or a tongue in it, which are near the lips and go along: those are a mesh of their own, that is given neither.
 */
import type { MeshData } from '@driftengine/drft';

type V = readonly [x: number, y: number, z: number];

/** Where a mouth is on a mesh, in what the mesh is measured in: found by `lipsOf`, or said by whoever knows better, all or a part of it. */
export interface Lips {
  /** The number of the shape that opens the jaw. */
  readonly jaw: number;
  /** The middle of the lips, where they meet. */
  readonly middle: V;
  /** Half as wide as the mouth is, from the middle to a corner. */
  readonly half: number;
  /** How far that shape takes the lower lip down. */
  readonly drops: number;
  /** Which way the face looks and which way is up for it. */
  readonly front: V;
  readonly up: V;
}

/** Which shapes of a head to go by, each by its name or number: one that opens its jaw, one that draws the corners back, one that presses the lips together. */
export interface LipsBy {
  readonly jaw: string | number;
  readonly smile: string | number;
  readonly press: string | number;
  /** Which way the face looks and which way is up for it, of length one and square to each other. Along +z with +y up unless said. */
  readonly front?: V;
  readonly up?: V;
}

/** Where the lips of a head are, by what three of its shapes do. Once, as a head is made; what it finds is worth a look, since every head has other shapes. */
export function lipsOf(
  mesh: MeshData,
  { jaw, smile, press, front = [0, 0, 1], up = [0, 1, 0] }: LipsBy,
): Lips {
  const { positions, morphTargets, morphTargetCount: count = 0 } = mesh;
  const [opens, smiles, presses] = [jaw, smile, press].map((one) => targetOf(mesh, one)) as [
    number,
    number,
    number,
  ];
  const targets = morphTargets as Float32Array;
  const side = across(up, front);
  const points = positions.length / 3;
  const goes = (v: number, target: number, way: V): number =>
    along(targets, (v * count + target) * 3, way);
  const pressed = Float64Array.from({ length: points }, (_, v) => {
    const o = (v * count + presses) * 3;
    return Math.hypot(...targets.subarray(o, o + 3));
  });
  const most = pressed.reduce((a, b) => Math.max(a, b), 0);
  if (!(most > 0))
    throw new Error(`lipsOf: ${JSON.stringify(press)} presses no lips: it moves nothing`);
  /* The lips are what is pressed the most, and not the chin and cheeks that go a little way with them. */
  const lip = pressed.map((each) => Math.max(0, each / most - 0.45) ** 2);
  const mean = (way: V, much: (v: number) => number): number => {
    let [all, sum] = [0, 0];
    for (let v = 0; v < points; v += 1) {
      const by = much(v);
      all += by;
      sum += by * along(positions, v * 3, way);
    }
    return sum / all;
  };
  const x = mean(side, (v) => lip[v] as number);
  const off = (v: number): number => along(positions, v * 3, side) - x;
  let [wide, all] = [0, 0];
  for (let v = 0; v < points; v += 1) {
    wide += (lip[v] as number) * off(v) ** 2;
    all += lip[v] as number;
  }
  wide = Math.sqrt(wide / all);
  /* How high and how far out, by the middle of them alone: a face goes round, and its corners are farther back. */
  const inMiddle = (v: number): number => (Math.abs(off(v)) < wide ? (lip[v] as number) : 0);
  const [y, z] = [mean(up, inMiddle), mean(front, inMiddle)];
  const high = (v: number): number => along(positions, v * 3, up) - y;
  /* A corner is where a smile draws outward most, at the height of the lips. */
  let [pull, at] = [0, 0];
  for (let v = 0; v < points; v += 1) {
    if (Math.abs(high(v)) > wide || Math.abs(off(v)) > 4 * wide) continue;
    const by = Math.max(0, goes(v, smiles, side) * Math.sign(off(v))) ** 4;
    pull += by;
    at += by * Math.abs(off(v));
  }
  if (!(pull > 0))
    throw new Error(`lipsOf: ${JSON.stringify(smile)} draws no corners of these lips outward`);
  const half = at / pull;
  let drops = 0;
  for (let v = 0; v < points; v += 1)
    if (Math.abs(high(v)) < 0.6 * half && Math.abs(off(v)) < half)
      drops = Math.max(drops, -goes(v, opens, up));
  if (!(drops > 0)) throw new Error(`lipsOf: ${JSON.stringify(jaw)} takes no lower lip down`);
  const middle = [0, 1, 2].map(
    (c) => x * (side[c] as number) + y * (up[c] as number) + z * (front[c] as number),
  );
  return { jaw: opens, middle: middle as unknown as V, half, drops, front, up };
}

/**
 * Those two for one mesh, each how far it takes every point at its full weight: what `addMorphTarget` of `@driftengine/core` puts on it. For a head in
 * several pieces the lips are found on the one that has them, and every piece is given its own.
 */
export function speechShapes(
  mesh: MeshData,
  { jaw, middle, half, drops, front, up }: Lips,
): { readonly round: Float32Array<ArrayBuffer>; readonly bite: Float32Array<ArrayBuffer> } {
  const { positions, morphTargets, morphTargetCount: count = 0 } = mesh;
  targetOf(mesh, jaw);
  const side = across(up, front);
  const round = new Float32Array(positions.length);
  const bite = new Float32Array(positions.length);
  const from = [0, 0, 0];
  for (let o = 0; o < positions.length; o += 3) {
    for (let c = 0; c < 3; c += 1)
      from[c] = ((positions[o + c] as number) - (middle[c] as number)) / half;
    const [x, y, z] = [along(from, 0, side), along(from, 0, up), along(from, 0, front)];
    /* From a mouth and three quarters behind the lips on nothing goes along: the back of a head is at the height of its lips too. */
    const ahead = eased((z + 1.8) / 1.2);
    if (ahead === 0) continue;
    const down = -along(morphTargets as Float32Array, ((o / 3) * count + jaw) * 3, up);
    const lower = eased(down / (0.72 * drops) - 0.12);
    /* All of the mouth is drawn together alike, or its lips come to a point, and the cheeks beside it less and less. */
    const beside = Math.max(0, Math.abs(x) - 1);
    const aside = -0.45 * x * bell(beside, 0.9) * bell(y, 0.96) * ahead;
    const out = 0.42 * bell(x, 1.75) * bell(y, 0.96) * ahead * (1 - 0.25 * Math.min(1.3, x * x));
    /* Between the corners the lips go apart as well, most in the middle: a mouth that is only made narrower is a slit. */
    const between = Math.max(0, 1 - x * x);
    const lips = bell(y, 0.48) * ahead * between;
    const parts = 0.15 * lips * (1 - 2 * lower);
    put(round, o, aside, parts, out);
    /* In under the teeth and a little up, and the upper lip off them, so that they are seen on it. */
    const under = lower * bell(y + 0.24, 0.48) * ahead * between * Math.sqrt(between);
    put(bite, o, 0, 0.14 * under + 0.1 * lips * (1 - lower), -0.28 * under);
  }
  return { round, bite };

  function put(into: Float32Array, o: number, x: number, y: number, z: number): void {
    for (let c = 0; c < 3; c += 1)
      into[o + c] =
        (x * (side[c] as number) + y * (up[c] as number) + z * (front[c] as number)) * half;
  }
}

function targetOf(
  { morphTargets, morphTargetCount: count = 0, morphNames = [], morphArcs = [] }: MeshData,
  one: string | number,
): number {
  const i = typeof one === 'number' ? one : morphNames.indexOf(one);
  if (morphTargets !== undefined && i >= 0 && i < count - morphArcs.length) return i;
  throw new Error(
    `lipsOf: no shape ${JSON.stringify(one)}; there are ${count - morphArcs.length}: ${morphNames.join(', ') || 'none with a name'}`,
  );
}

const bell = (x: number, wide: number): number => Math.exp(-((x / wide) ** 2));
const eased = (x: number): number => {
  const u = Math.min(1, Math.max(0, x));
  return u * u * (3 - 2 * u);
};
const along = (all: ArrayLike<number>, o: number, [x, y, z]: V): number =>
  (all[o] as number) * x + (all[o + 1] as number) * y + (all[o + 2] as number) * z;
const across = ([ax, ay, az]: V, [bx, by, bz]: V): V => [
  ay * bz - az * by,
  az * bx - ax * bz,
  ax * by - ay * bx,
];
