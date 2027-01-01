/**
 * Two surfaces in one plane that look the same way, which flicker where they are drawn: which is before the other is decided anew in every
 * pixel. One responsibility: to find them in a level, with how much of them does and where.
 *
 * Triangles are put together by the plane they lie in, and in each plane those that lie on each other are cut against each other. **Two
 * that only touch are a wall**, so it goes by area and not by whether they meet. What it gives up is a curved surface on another one, whose triangles
 * lie in no plane twice, and a pair whose planes lean by a hundredth from each other.
 */
import type { BakeMesh, Colour } from './scene.ts';

/** Two of the level's meshes, or one and itself, that lie on each other. */
export interface OnePlane {
  readonly one: number;
  readonly two: number;
  /** Square metres of them, and the middle of the largest piece. */
  readonly area: number;
  readonly at: Colour;
}

/** Nearer than this they are in one plane, in metres. */
const HAIR = 0.001;
/** Less of two meshes than this is a corner where walls meet, in square metres. */
const LEAST = 1e-3;
/** How finely a plane's way is told. */
const WAYS = 100;

type Point = readonly [number, number];
type Flat = readonly Point[];
/** A triangle as it lies in its plane, and how far it goes there. */
interface Lying {
  readonly id: number;
  readonly mesh: number;
  readonly flat: Flat;
  readonly from: number;
  readonly to: number;
  readonly low: number;
  readonly high: number;
}
/** Everything in one plane: which way it looks, how far that is from the middle of the level, and two ways along it. */
interface Plane {
  readonly normal: Colour;
  readonly far: number;
  readonly along: Colour;
  readonly across: Colour;
  readonly all: Lying[];
}

/** Every pair, the largest first. */
export function samePlane(meshes: readonly BakeMesh[]): OnePlane[] {
  /* Counted from two starts, so that two planes with a hair between them are together in one of the two; a pair that is in both counts once. */
  const planes = [new Map<string, Plane>(), new Map<string, Plane>()] as const;
  let id = 0;
  meshes.forEach((mesh, i) => {
    for (const corners of trianglesOf(mesh)) lay(planes, i, id++, corners);
  });
  const pairs = new Map<
    string,
    { one: number; two: number; area: number; at: Colour; most: number }
  >();
  const seen = new Set<string>();
  for (const all of planes)
    for (const plane of all.values())
      for (const [a, b, piece] of lyingOn(plane.all)) {
        const both = a.id < b.id ? `${a.id} ${b.id}` : `${b.id} ${a.id}`;
        if (seen.has(both)) continue;
        seen.add(both);
        const area = areaOf(piece);
        const [one, two] = a.mesh < b.mesh ? [a.mesh, b.mesh] : [b.mesh, a.mesh];
        const at = inRoom(plane, middleOf(piece));
        const pair = pairs.get(`${one} ${two}`) ?? { one, two, area: 0, at, most: 0 };
        pair.area += area;
        if (area > pair.most) [pair.most, pair.at] = [area, at];
        pairs.set(`${one} ${two}`, pair);
      }
  return [...pairs.values()]
    .filter(({ area }) => area > LEAST)
    .sort((a, b) => b.area - a.area)
    .map(({ one, two, area, at }) => ({ one, two, area, at }));
}

/** So many of them are told by name. */
const TOLD = 5;

/** What to say of them. Two meshes flicker; one that lies on itself is drawn twice, and nobody sees it where both have one colour. */
export function tellsPlanes(all: readonly OnePlane[], names: readonly string[]): string[] {
  const name = (i: number): string => (names[i] ? `"${names[i]}"` : `mesh ${i}`);
  const said = (some: readonly OnePlane[]): string =>
    some
      .slice(0, TOLD)
      .map(({ one, two, area, at: [x, y, z] }) => {
        const who = one === two ? name(one) : `${name(one)} and ${name(two)}`;
        const where = [x, y, z].map((v) => Number(v.toFixed(2))).join(', ');
        return `${who}, ${area.toFixed(2)} m² round ${where}`;
      })
      .join('; ') + (some.length > TOLD ? `; and ${some.length - TOLD} more` : '');
  const sum = (some: readonly OnePlane[]): string =>
    `${some.reduce((most, { area }) => most + area, 0).toFixed(2)} m²`;
  const two = all.filter((pair) => pair.one !== pair.two);
  const self = all.filter((pair) => pair.one === pair.two);
  return [
    ...(two.length === 0
      ? []
      : [
          `${two.length} ${two.length === 1 ? 'pair of meshes has surfaces' : 'pairs of meshes have surfaces'} in one plane that look the same way, ${sum(two)} in all, ` +
            `and they flicker as they are drawn. Take away what lies under the other, or move it by five millimetres: ${said(two)}`,
        ]),
    ...(self.length === 0
      ? []
      : [
          `${self.length} ${self.length === 1 ? 'mesh lies on itself' : 'meshes lie on themselves'}, ${sum(self)} in all that are drawn twice and flicker where the two are not of one colour: ${said(self)}`,
        ]),
  ];
}

type Corners = readonly [Colour, Colour, Colour];

function* trianglesOf({ mesh: { positions, indices }, copies }: BakeMesh): Generator<Corners> {
  for (const at of copies ?? [null])
    for (let i = 0; i < indices.length; i += 3)
      yield [0, 1, 2].map((k) => {
        const o = indices[i + k]! * 3;
        const [x, y, z] = [positions[o]!, positions[o + 1]!, positions[o + 2]!];
        if (at === null) return [x, y, z];
        return [0, 1, 2].map((c) => at[c]! * x + at[4 + c]! * y + at[8 + c]! * z + at[12 + c]!);
      }) as unknown as Corners;
}

const dot = (a: Colour, b: Colour): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Colour, b: Colour): Colour => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const less = (a: Colour, b: Colour): Colour => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const long = (a: Colour, by: number): Colour => [a[0] * by, a[1] * by, a[2] * by];

/** A triangle put with the others of its plane, in both ways of counting. */
function lay(
  planes: readonly Map<string, Plane>[],
  mesh: number,
  id: number,
  [a, b, c]: Corners,
): void {
  const up = cross(less(b, a), less(c, a));
  const twice = Math.hypot(...up);
  if (twice < 1e-9) return;
  const normal = long(up, 1 / twice);
  const far = dot(normal, a);
  const way = normal.map((v) => Math.round(v * WAYS)).join(' ');
  planes.forEach((all, k) => {
    const key = `${way} ${Math.floor(far / (2 * HAIR) + k / 2)}`;
    let plane = all.get(key);
    if (plane === undefined) {
      const least = normal.map(Math.abs).indexOf(Math.min(...normal.map(Math.abs)));
      const side = cross(normal, [0, 1, 2].map((i) => (i === least ? 1 : 0)) as unknown as Colour);
      const along = long(side, 1 / Math.hypot(...side));
      plane = { normal, far, along, across: cross(normal, along), all: [] };
      all.set(key, plane);
    }
    const { along, across } = plane;
    const flat = [a, b, c].map((p): Point => [dot(p, along), dot(p, across)]);
    const [us, vs] = [flat.map(([u]) => u), flat.map(([, v]) => v)];
    plane.all.push({
      id,
      mesh,
      flat,
      from: Math.min(...us),
      to: Math.max(...us),
      low: Math.min(...vs),
      high: Math.max(...vs),
    });
  });
}

/** What lies on what in a plane, and the piece they share. */
function* lyingOn(all: Lying[]): Generator<readonly [Lying, Lying, Flat]> {
  all.sort((a, b) => a.from - b.from);
  /* Those that begin before this one ends: they are all there is to meet. */
  let open: Lying[] = [];
  for (const one of all) {
    open = open.filter(({ to }) => to > one.from);
    for (const other of open) {
      if (other.low >= one.high || one.low >= other.high) continue;
      const piece = shared(one.flat, other.flat);
      if (piece.length > 2 && areaOf(piece) > LEAST / 100) yield [other, one, piece];
    }
    open.push(one);
  }
}

/** What two triangles that are turned the same way have of each other: the one cut along each side of the other. */
function shared(one: Flat, other: Flat): Flat {
  let left: Point[] = [...one];
  for (let i = 0; i < 3 && left.length > 0; i++) {
    const [a, b] = [other[i]!, other[(i + 1) % 3]!];
    const inside = ([u, v]: Point): number =>
      (b[0] - a[0]) * (v - a[1]) - (b[1] - a[1]) * (u - a[0]);
    const next: Point[] = [];
    left.forEach((p, k) => {
      const q = left[(k + 1) % left.length]!;
      const [is, will] = [inside(p), inside(q)];
      if (is >= 0) next.push(p);
      if (is * will < 0) {
        const t = is / (is - will);
        next.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
      }
    });
    left = next;
  }
  return left;
}

function areaOf(flat: Flat): number {
  let sum = 0;
  flat.forEach(([u, v], i) => {
    const [x, y] = flat[(i + 1) % flat.length]!;
    sum += u * y - x * v;
  });
  return Math.abs(sum) / 2;
}

const middleOf = (flat: Flat): Point =>
  [0, 1].map((c) => flat.reduce((sum, p) => sum + p[c]!, 0) / flat.length) as unknown as Point;

const inRoom = ({ normal, far, along, across }: Plane, [u, v]: Point): Colour =>
  [0, 1, 2].map((c) => normal[c]! * far + along[c]! * u + across[c]! * v) as unknown as Colour;
