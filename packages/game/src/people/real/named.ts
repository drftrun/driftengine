/**
 * A real face by what is said of it, "a long nose, a broad jaw", over whoever's it is by number: `Look.features`.
 *
 * The number is one of nobody's faces and says nothing of how it looks, so the only way to a certain face was to try numbers. These are the
 * ways `faceWays` of `@driftengine/animation` makes out of any head, on the shared one: 1 is as much as people mostly differ, 3 is nobody.
 */
import { faceWays } from '@driftengine/animation';
import type { FaceMarks } from '@driftengine/animation';
import type { MeshData } from '@driftengine/drft';
import type { PersonFile } from './file.ts';

/** By name, as somebody would say it. */
export const FEATURES = [
  'jawWide',
  'chinLong',
  'chinAhead',
  'chinWide',
  'noseLong',
  'noseAhead',
  'noseTipUp',
  'noseWide',
  'noseBridge',
  'cheekbones',
  'cheeksFull',
  'browAhead',
  'browHigh',
  'eyesApart',
  'eyesHigh',
  'eyesDeep',
  'eyesSlant',
  'eyesLong',
  'mouthWide',
  'mouthHigh',
  'mouthAhead',
  'lipsFull',
  'skullWide',
  'skullLong',
  'skullHigh',
  'forehead',
  'earsOut',
  'earsLong',
  'chinAside',
  'noseAside',
] as const;
/** A thing that can be said of a face, such as `noseLong` or `jawWide`. */
export type Feature = (typeof FEATURES)[number];
/** What is said of a face, each by how much. */
export type Features = Readonly<Partial<Record<Feature, number>>>;

/** The 68 places people who work with faces mark, by their numbers. The right of somebody is named first there. */
const PAIR = {
  eyeOuter: [45, 36],
  eyeInner: [42, 39],
  noseWings: [35, 31],
  mouthCorners: [54, 48],
  jawCorners: [12, 4],
  brows: [24, 19],
} as const;

const made = new WeakMap<PersonFile, Map<string, ArrayLike<number>>>();

/** How far each point of the head goes for one of each, once a file. */
function waysOn(file: PersonFile): Map<string, ArrayLike<number>> {
  const known = made.get(file);
  if (known !== undefined) return known;
  const { head, marks } = file.head;
  const positions = file.real('at').slice(head * 3);
  const at = (k: number): readonly [number, number, number] => {
    const v = ((marks[k] as number) - head) * 3;
    return [positions[v] as number, positions[v + 1] as number, positions[v + 2] as number];
  };
  const pair = (name: keyof typeof PAIR) => [at(PAIR[name][0]), at(PAIR[name][1])] as const;
  const middle = (a: readonly number[], b: readonly number[], t = 0.5) =>
    [0, 1, 2].map(
      (c) => (a[c] as number) + ((b[c] as number) - (a[c] as number)) * t,
    ) as unknown as readonly [number, number, number];
  let [top, wide] = [at(27), at(16)];
  const [temple] = [at(16)];
  for (let v = 0; v < positions.length; v += 3) {
    const p = [
      positions[v] as number,
      positions[v + 1] as number,
      positions[v + 2] as number,
    ] as const;
    if (p[1] > top[1]) top = p;
    /* An ear is what stands out farthest at the height of the eyes, behind the jaw. */
    if (p[0] > wide[0] && Math.abs(p[1] - temple[1]) < 0.03 && p[2] < temple[2]) wide = p;
  }
  const flipped = ([x, y, z]: readonly [number, number, number]) => [-x, y, z] as const;
  const cheek = middle(middle(at(45), at(35)), at(15), 0.45);
  const said: FaceMarks = {
    eyeOuter: pair('eyeOuter'),
    eyeInner: pair('eyeInner'),
    noseWings: pair('noseWings'),
    mouthCorners: pair('mouthCorners'),
    jawCorners: pair('jawCorners'),
    brows: pair('brows'),
    noseRoot: at(27),
    noseTip: at(30),
    lips: middle(at(62), at(66)),
    chin: at(8),
    cheekbones: [cheek, flipped(cheek)],
    ears: [wide, flipped(wide)],
    crown: top,
  };
  const ways = new Map(
    faceWays({ skin: { positions } as unknown as MeshData, marks: said }).map(
      ({ name, offsets }) => [name as string, offsets],
    ),
  );
  /* Below the chin a head is its neck, and that is sewn to a body: each way is gone a hand's breadth under it. */
  const [chin, neck] = [at(8)[1], at(8)[1] - 0.055];
  for (const offsets of ways.values())
    for (let v = 0; v < positions.length; v += 3) {
      const t = Math.min(1, Math.max(0, ((positions[v + 1] as number) - neck) / (chin - neck)));
      const stays = t * t * (3 - 2 * t);
      if (stays < 1)
        for (let c = 0; c < 3; c += 1)
          (offsets as Float32Array)[v + c] = (offsets[v + c] as number) * stays;
    }
  made.set(file, ways);
  return ways;
}

/** Added to a body's points, in place, as the shared body has them. */
export function featured(file: PersonFile, points: Float32Array, features: Features): void {
  const ways = waysOn(file);
  const first = file.head.head * 3;
  for (const [name, much] of Object.entries(features)) {
    const by = ways.get(name);
    if (by === undefined)
      throw new Error(`people: a face has no "${name}": ${FEATURES.join(', ')}`);
    if (!Number.isFinite(much)) throw new Error(`people: how much ${name} is no number`);
    for (let i = 0; i < by.length; i += 1)
      points[first + i] = (points[first + i] as number) + (by[i] as number) * (much as number);
  }
}

/** How far the middle of each eye goes with that: with its lids. */
export function eyesFeatured(
  file: PersonFile,
  features: Features,
): readonly [left: readonly number[], right: readonly number[]] {
  const ways = waysOn(file);
  const { head, marks } = file.head;
  const round = (from: number): number[] => {
    const out = [0, 0, 0];
    for (let k = from; k < from + 6; k += 1)
      for (const [name, much] of Object.entries(features))
        for (let c = 0; c < 3; c += 1)
          out[c] =
            (out[c] as number) +
            (((ways.get(name)?.[((marks[k] as number) - head) * 3 + c] as number) ?? 0) *
              (much as number)) /
              6;
    return out;
  };
  return [round(42), round(36)];
}
