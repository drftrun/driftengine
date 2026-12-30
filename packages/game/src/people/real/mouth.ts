/** What is behind a real person's lips: teeth, gums, a tongue and the dark round them, joined to the lips all the way round. */
import type { MeshData } from '@driftengine/drft';
import { FACE_SHAPES } from './shapes.ts';
import type { PersonFile } from './file.ts';
import { joined, rimsOf } from './lining.ts';
import type { Rim } from './lining.ts';
import type { Stance } from './shape.ts';
import { facing } from './shape.ts';

type Point = readonly [number, number, number];
const minus = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

/** Wet and dark, the gums and the tongue, and teeth: each in light, and how rough. */
const INSIDE = [
  [0.09, 0.012, 0.011, 0.5],
  [0.34, 0.075, 0.07, 0.32],
  [0.5, 0.455, 0.37, 0.22],
] as const;

/** How the inner side of a lip looks, and how rough. */
const LIP = [0.2, 0.045, 0.04, 0.4] as const;

/** The rim of the lips by the shared body's points, and that of the lining by its own: the same for everybody. */
const rims = new WeakMap<PersonFile, { readonly lips: Rim; readonly lining: Rim }>();
function rimsFor(
  face: PersonFile,
  person: PersonFile,
): { readonly lips: Rim; readonly lining: Rim } {
  const known = rims.get(person);
  if (known !== undefined) return known;
  const [at, lips, copies] = [person.real('at'), person.real('lips'), person.whole('copies')];
  /* A point that a picture has two places for is two points of the mesh, and one of the skin. */
  const origin = (i: number): number =>
    i < at.length / 3 ? i : (copies[i - at.length / 3] as number);
  const mostly = (rim: Rim): number =>
    rim.reduce((sum, i) => sum + (lips[i] as number), 0) / rim.length;
  const [own] = rimsOf(Array.from(person.whole('tri'), origin)).sort(
    (a, b) => mostly(b) - mostly(a),
  );
  /* The lining is the dark one, and of its rims the one farthest ahead is its opening. */
  const [kind, tri, deep] = [
    face.whole('mouth.kind'),
    face.whole('mouth.tri'),
    face.real('mouth.at'),
  ];
  const ahead = (rim: Rim): number =>
    rim.reduce((sum, i) => sum + (deep[i * 3 + 2] as number), 0) / rim.length;
  const [opening] = rimsOf(
    Array.from(tri).filter((_, i, all) => kind[all[i - (i % 3)] as number] === 0),
  ).sort((a, b) => ahead(b) - ahead(a));
  const made = { lips: own ?? [], lining: opening ?? [] };
  rims.set(person, made);
  return made;
}

/** Their mouth: it goes with their head, its lower half with their jaw, and its opening with their lips. `points` are theirs, stood, and `moves` how far each goes for each shape. */
export function mouthOf(
  face: PersonFile,
  person: PersonFile,
  points: Float32Array,
  { takes, names }: Stance,
  moves: readonly Float32Array[],
): MeshData {
  const head = names.indexOf('head');
  const m = head * 12;
  const taken = (p: readonly number[], w: number): number[] =>
    [0, 1, 2].map(
      (r) =>
        (takes[m + r * 4] as number) * (p[0] as number) +
        (takes[m + r * 4 + 1] as number) * (p[1] as number) +
        (takes[m + r * 4 + 2] as number) * (p[2] as number) +
        w * (takes[m + r * 4 + 3] as number),
    );
  /* Lips that are shut lie on each other and not on the teeth, or a thread of white shows between them. */
  const BEHIND = 0.0034;
  /* Where their lips are from where those of the shared man would be: what is behind them goes along. */
  const [lips, base] = [person.real('lips'), person.real('at')];
  const off = [0, 0, 0];
  let count = 0;
  for (let i = person.head.head; i < lips.length; i += 1) {
    if ((lips[i] as number) < 0.6) continue;
    const was = taken(
      [base[i * 3] as number, base[i * 3 + 1] as number, base[i * 3 + 2] as number],
      1,
    );
    for (let c = 0; c < 3; c += 1)
      off[c] = (off[c] as number) + (points[i * 3 + c] as number) - (was[c] as number);
    count += 1;
  }
  const [at, jaw, tri, kind] = [
    face.real('mouth.at'),
    face.real('mouth.jaw'),
    face.whole('mouth.tri'),
    face.whole('mouth.kind'),
  ];
  const own = kind.length;
  const { lips: rim, lining } = rimsFor(face, person);
  /* The strip between the two rims has corners of its own on both: what it looks like and how it faces is not theirs. */
  const n = own + rim.length + lining.length;
  const positions = new Float32Array(n * 3);
  const colors = new Float32Array(n * 3);
  const roughness = new Float32Array(n);
  const joints = new Float32Array(n * 4);
  const weights = new Float32Array(n * 4);
  const morphTargets = new Float32Array(n * FACE_SHAPES.length * 3);
  const opens = FACE_SHAPES.indexOf('jaw');
  let front = -Infinity;
  for (let v = 0; v < own; v += 1) {
    const place = [at[v * 3] as number, at[v * 3 + 1] as number, at[v * 3 + 2] as number];
    taken(place, 1).forEach(
      (one, c) =>
        (positions[v * 3 + c] =
          one + (off[c] as number) / Math.max(1, count) - (c === 2 ? BEHIND : 0)),
    );
    taken([jaw[v * 3] as number, jaw[v * 3 + 1] as number, jaw[v * 3 + 2] as number], 0).forEach(
      (one, c) => (morphTargets[(v * FACE_SHAPES.length + opens) * 3 + c] = one),
    );
    front = Math.max(front, positions[v * 3 + 2] as number);
    joints[v * 4] = head;
    weights[v * 4] = 1;
  }
  for (let v = 0; v < own; v += 1) {
    const [r, g, b, rough] = INSIDE[kind[v] as number] ?? INSIDE[0];
    /* The farther in the less light comes to it, and no lamp of a game says so. */
    const deep = Math.max(
      0.12,
      1 - Math.max(0, front - (positions[v * 3 + 2] as number) - 0.006) / 0.035,
    );
    colors.set([r * deep, g * deep, b * deep], v * 3);
    roughness[v] = rough;
  }
  const count3 = FACE_SHAPES.length * 3;
  for (const [i, point] of rim.entries()) {
    const v = own + i;
    positions.set(points.subarray(point * 3, point * 3 + 3), v * 3);
    const from = (point - person.head.head) * 3;
    moves.forEach((by, t) => morphTargets.set(by.subarray(from, from + 3), v * count3 + t * 3));
    colors.set(LIP.slice(0, 3), v * 3);
    roughness[v] = LIP[3];
  }
  const opened = (v: number): readonly [number, number, number] =>
    [0, 1, 2].map(
      (c) =>
        (positions[v * 3 + c] as number) + (morphTargets[v * count3 + opens * 3 + c] as number),
    ) as unknown as Point;
  const strip = joined([...rim.keys()], lining, (i) => opened(own + i), opened);
  for (const [i, at] of strip.second.entries()) {
    const v = own + rim.length + i;
    positions.set(positions.subarray(at * 3, at * 3 + 3), v * 3);
    morphTargets.set(morphTargets.subarray(at * count3, (at + 1) * count3), v * count3);
    colors.set(colors.subarray(at * 3, at * 3 + 3), v * 3);
    roughness[v] = LIP[3];
  }
  for (let v = own; v < n; v += 1) {
    joints[v * 4] = head;
    weights[v * 4] = 1;
  }
  /* It is seen from inside of the mouth, and only once that is open: shut, its two rims lie on each other and it faces nowhere. */
  const middle = [0, 1, 2].map(
    (c) =>
      rim.reduce((sum, _, i) => sum + (opened(own + i)[c] as number), 0) / Math.max(1, rim.length),
  ) as [number, number, number];
  /* The strip has one side all the way round: whichever most of it turns to the middle. */
  let inward = 0;
  for (let t = 0; t < strip.triangles.length; t += 3) {
    const [p, q, r] = [0, 1, 2].map((k) =>
      opened(own + (strip.triangles[t + k] as number)),
    ) as unknown as [Point, Point, Point];
    const [u, w] = [minus(q, p), minus(r, p)];
    const to = minus(middle, p);
    inward +=
      (u[1] * w[2] - u[2] * w[1]) * to[0] +
      (u[2] * w[0] - u[0] * w[2]) * to[1] +
      (u[0] * w[1] - u[1] * w[0]) * to[2];
  }
  const between: number[] = [];
  for (let t = 0; t < strip.triangles.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => own + (strip.triangles[t + k] as number)) as [
      number,
      number,
      number,
    ];
    between.push(a, inward > 0 ? b : c, inward > 0 ? c : b);
  }
  const indices = Uint32Array.from([...tri, ...between]);
  const normals = facing(positions, Uint32Array.from(tri));
  for (let v = own; v < n; v += 1) {
    const p = opened(v);
    /* Towards the middle of the opening, and a little out of it, where whoever looks at it is. */
    const way = [
      middle[0] - p[0],
      middle[1] - p[1],
      0.3 * Math.hypot(middle[0] - p[0], middle[1] - p[1]),
    ];
    const long = Math.hypot(...way) || 1;
    normals.set(
      way.map((x) => x / long),
      v * 3,
    );
  }
  return {
    positions,
    normals,
    colors,
    emissive: new Float32Array(n),
    roughness,
    uvs: new Float32Array(n * 2),
    joints,
    weights,
    indices,
    morphTargets,
    morphTargetCount: FACE_SHAPES.length,
    morphNames: FACE_SHAPES,
  };
}
