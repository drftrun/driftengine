/**
 * Parts out of nothing: a box, what a lathe turns, what is pushed along a line, stairs, a wall with its windows, a stone, some ground.
 *
 * Every one of them is closed, stands on y = 0 with its middle over the origin, and is in metres, with coordinates for a picture in
 * metres as well. So a step says where a thing stands and never where its middle is.
 */
import {
  buildFontMesh,
  mergeSolids,
  mulberry32,
  readFont,
  smoothSolidNormals,
  solidBox,
  solidBoxBoolean,
  solidCapsule,
  solidExtrude,
  solidFrustum,
  solidIcosphere,
  solidLathe,
  solidQuad,
  solidRoundedBox,
  solidSphere,
  solidSweep,
  solidToMesh,
  solidTorus,
  solidTube,
  transformSolid,
} from '@driftengine/core';
import type { BoxOperation, Solid } from '@driftengine/core';
import type { MeshData } from '@driftengine/drft';
import { Refusal } from '../task.ts';
import { sheetOf } from './garment/cut.ts';
import { bonesOf } from './garment/sew.ts';
import { moving, times, turning } from './matrix.ts';
import { rough } from './noise.ts';
import { PLAIN, namesOf, withParts } from './parts.ts';
import { placedMesh } from './place.ts';
import {
  type Fields,
  type Given,
  type Model,
  type ModelHands,
  type Step,
  type Triple,
  defineStep,
} from './step.ts';
import { LOOKS, looking } from './surface.ts';

const STANDS = {
  name: { kind: 'text', about: 'What to call it' },
  at: {
    kind: 'triple',
    unit: 'm',
    otherwise: [0, 0, 0],
    about: 'Where the middle of its foot stands',
  },
  turn: {
    kind: 'triple',
    unit: '°',
    otherwise: [0, 0, 0],
    about: 'Degrees about x, then y, then z',
  },
  ...LOOKS,
  colour: { ...LOOKS.colour, otherwise: '#b9bec8' },
  roughness: { ...LOOKS.roughness, otherwise: 0.7 },
  metal: { ...LOOKS.metal, otherwise: 0 },
} as const satisfies Fields;
const round = <const N extends number>(otherwise: N) =>
  ({ kind: 'number', least: 3, most: 256, otherwise, about: 'Sides round it' }) as const;
const SEED = {
  kind: 'number',
  otherwise: 1,
  about: 'Another number is another one of its kind',
} as const;
function metres<const N extends number>(
  about: string,
  otherwise: N,
): {
  readonly kind: 'number';
  readonly least: number;
  readonly most: number;
  readonly unit: 'm';
  readonly about: string;
  readonly otherwise: N;
};
function metres(about: string): {
  readonly kind: 'number';
  readonly least: number;
  readonly most: number;
  readonly unit: 'm';
  readonly about: string;
};
function metres(about: string, otherwise?: number): object {
  return {
    kind: 'number',
    least: 0.0001,
    most: 100_000,
    unit: 'm',
    about,
    ...(otherwise === undefined ? {} : { otherwise }),
  };
}

/** On its foot, wherever the shape was made round. */
function onFoot(solid: Solid): Solid {
  let low = Infinity;
  for (let i = 1; i < solid.positions.length; i += 3) low = Math.min(low, solid.positions[i]!);
  return low === 0 || !Number.isFinite(low) ? solid : transformSolid(solid, moving([0, -low, 0]));
}

function shape<const F extends Fields>(
  name: string,
  title: string,
  about: string,
  fields: F,
  example: Readonly<Record<string, unknown>>,
  make: (given: Given<F>, hands: ModelHands) => Solid | MeshData | Promise<Solid | MeshData>,
): Step {
  return defineStep({
    name,
    group: 'add',
    title,
    about,
    fields: { ...fields, ...STANDS },
    example,
    async run(model, given, hands) {
      const {
        name: called,
        at = [0, 0, 0],
        turn = [0, 0, 0],
        ...rest
      } = given as Given<typeof STANDS>;
      const made = await make(given as Given<F>, hands);
      const plain = 'colors' in made ? made : solidToMesh(onFoot(made), [1, 1, 1]);
      const own = freeName(model, called ?? name);
      const { mesh, material } = looking(
        plain,
        { ...PLAIN, name: own, emissiveColor: [-1, -1, -1] },
        rest,
      );
      const m = times(moving(at), turning(turn));
      /* It turns about where it stands and not about the middle of the world, for whoever turns it afterwards. */
      return withParts(model, [
        {
          name: own,
          mesh: placedMesh(mesh, m),
          material,
          node: { translation: [at[0], at[1], at[2]] },
        },
      ]);
    },
  });
}

export function freeName(model: Model, wanted: string): string {
  const taken = new Set(namesOf(model));
  if (!taken.has(wanted)) return wanted;
  let n = 2;
  while (taken.has(`${wanted} ${n}`)) n += 1;
  return `${wanted} ${n}`;
}

const box = shape(
  'box',
  'Box',
  'A box, with its edges rounded where asked',
  {
    size: { kind: 'triple', unit: 'm', otherwise: [1, 1, 1], about: 'Wide, high and deep' },
    round: {
      kind: 'number',
      least: 0,
      unit: 'm',
      otherwise: 0,
      about: 'How far its edges are rounded',
    },
  },
  { size: [1.2, 0.05, 0.8], at: [0, 0.7, 0], round: 0.01, colour: '#7a5230' },
  ({ size: [x, y, z], round: soft }) =>
    soft > 0 ? solidRoundedBox(x, y, z, soft, 4) : solidBox(x, y, z),
);
const ball = shape(
  'ball',
  'Ball',
  'A ball',
  { radius: metres('Half of how wide it is', 0.5), sides: round(32) },
  { radius: 0.3, at: [0, 1, 0] },
  ({ radius, sides }) => solidSphere(radius, sides, true),
);
const cylinder = shape(
  'cylinder',
  'Cylinder or cone',
  'A cylinder, or a cone or what is between them where its top is of another width',
  {
    radius: metres('At its foot', 0.5),
    top: {
      kind: 'number',
      least: 0,
      unit: 'm',
      about: 'At its top, where that is not as at its foot: 0 for a point',
    },
    height: metres('How high', 1),
    sides: round(24),
    smooth: {
      kind: 'flag',
      otherwise: true,
      about: 'Round to the eye, and not a pillar of so many sides',
    },
  },
  { radius: 0.05, height: 0.7, at: [0.5, 0, 0.3] },
  ({ radius, top = radius, height, sides, smooth }) =>
    solidFrustum(radius, top, height, sides, smooth),
);
const tube = shape(
  'tube',
  'Tube',
  'A pipe, a ring of a well, a round frame',
  {
    radius: metres('To its outside', 0.5),
    wall: metres('How thick it is', 0.05),
    height: metres('How high', 1),
    sides: round(32),
  },
  { radius: 0.6, wall: 0.1, height: 0.8 },
  ({ radius, wall, height, sides }) => {
    if (wall >= radius)
      throw new Refusal('The wall is thicker than the tube', {
        fix: 'Take a cylinder, or a thinner wall',
      });
    return solidTube(radius, wall, height, sides, true);
  },
);
const ring = shape(
  'ring',
  'Ring',
  'A ring as round as a doughnut, lying flat',
  {
    radius: metres('To the middle of what goes round', 0.5),
    thick: metres('Half of how thick that is', 0.1),
    sides: round(48),
  },
  { radius: 0.4, thick: 0.03 },
  ({ radius, thick, sides }) =>
    solidTorus(radius, thick, sides, Math.max(8, Math.round(sides / 3)), true),
);
const capsule = shape(
  'capsule',
  'Capsule',
  'A cylinder with round ends',
  {
    radius: metres('Half of how wide it is', 0.25),
    height: metres('With its ends', 1),
    sides: round(24),
  },
  { radius: 0.2, height: 1.2 },
  ({ radius, height, sides }) =>
    solidCapsule(radius, Math.max(0, height - radius * 2), sides, true),
);
const sheet = shape(
  'sheet',
  'Sheet',
  'One flat face, seen from its front: a picture on a wall, a floor nobody sees from below',
  {
    size: { kind: 'points', each: 2, otherwise: [1, 1], about: 'Wide and high' },
    lies: { kind: 'flag', about: 'It lies on the ground and is seen from above' },
  },
  { size: [2, 1], at: [0, 1, -2] },
  ({ size: [x = 1, y = 1], lies = false }) => {
    const upright = solidQuad(x, y);
    return lies ? transformSolid(upright, turning([-90, 0, 0])) : upright;
  },
);
const lathe = shape(
  'lathe',
  'Turned on a lathe',
  'What a line makes that is turned about the upright: a vase, a column, a chess piece, a lamp',
  {
    line: {
      kind: 'points',
      each: 2,
      needed: true,
      about: 'Points from its foot up, each as how far from the middle and how high',
    },
    sides: round(32),
    smooth: { kind: 'flag', otherwise: true, about: 'Round to the eye' },
  },
  { line: [0.12, 0, 0.14, 0.02, 0.06, 0.1, 0.11, 0.3, 0.05, 0.42, 0.07, 0.45], colour: '#c9b89a' },
  ({ line, sides, smooth }) => {
    if (line.length < 4) throw new Refusal('A line has two points at least');
    const turned = solidLathe(line, sides, smooth);
    return smooth ? smoothSolidNormals(turned, 40) : turned;
  },
);
const push = shape(
  'extrude',
  'Outline with a height',
  'An outline seen from above that is given a height: a floor of any shape, a sign, a plank with a curve in it',
  {
    outline: {
      kind: 'points',
      each: 2,
      needed: true,
      about: 'Its corners in turn, each as x and z',
    },
    height: metres('How high', 0.1),
    standing: {
      kind: 'flag',
      about:
        'The outline is seen from the front instead, as x and y, and what it is given is a depth',
    },
  },
  { outline: [0, 0, 2, 0, 2, 1, 1, 1.6, 0, 1], height: 0.2 },
  ({ outline, height, standing = false }) => {
    if (outline.length < 6) throw new Refusal('An outline has three corners at least');
    const made = solidExtrude(outline, height, standing);
    return standing ? transformSolid(made, turning([-90, 0, 0])) : made;
  },
);
const sweep = shape(
  'sweep',
  'Pushed along a line',
  'An outline that is pushed along a line: a rail, a pipe, a cable, a moulding, a road',
  {
    along: {
      kind: 'points',
      each: 3,
      needed: true,
      about: 'The points it goes through, each as x, y and z',
    },
    outline: {
      kind: 'points',
      each: 2,
      about: 'What is pushed, where it is no circle: its corners as across and up',
    },
    radius: metres('Of that circle', 0.05),
    smooth: {
      kind: 'flag',
      about: 'The line bends through its points, and has no corners',
    },
  },
  { along: [0, 1, 0, 1, 1.2, 0, 2, 1, 0.5], radius: 0.03, metal: 1, roughness: 0.3 },
  ({ along, outline, radius, smooth }) => {
    if (along.length < 6) throw new Refusal('A line has two points at least');
    const profile =
      outline ??
      Array.from({ length: 12 }, (_, i) => [
        Math.cos((i / 6) * Math.PI) * radius,
        Math.sin((i / 6) * Math.PI) * radius,
      ]).flat();
    const made = solidSweep(profile, smooth && along.length > 6 ? bent(along) : along, true);
    /* It goes where its points are, foot or not. */
    return solidToMesh(outline === undefined ? smoothSolidNormals(made, 50) : made, [1, 1, 1]);
  },
);
/** The point of a line that is nearest to a place, by its number. */
function nearestOn(line: readonly number[], [x, y, z]: Triple): number {
  let [best, at] = [Infinity, 0];
  for (let i = 0; i + 2 < line.length; i += 3) {
    const far = Math.hypot(line[i]! - x, line[i + 1]! - y, line[i + 2]! - z);
    if (far < best) [best, at] = [far, i / 3];
  }
  return at;
}
/** A line that goes through its points without a corner, eight steps from one to the next. */
function bent(along: readonly number[]): number[] {
  const count = along.length / 3;
  const point = (i: number): Triple => {
    const at = Math.max(0, Math.min(count - 1, i)) * 3;
    return [along[at]!, along[at + 1]!, along[at + 2]!];
  };
  const out: number[] = [];
  for (let i = 0; i < count - 1; i++) {
    const [a, b, c, d] = [point(i - 1), point(i), point(i + 1), point(i + 2)];
    for (let k = 0; k < 8; k++) {
      const t = k / 8;
      for (let x = 0; x < 3; x++)
        out.push(
          0.5 *
            (2 * b[x]! +
              (c[x]! - a[x]!) * t +
              (2 * a[x]! - 5 * b[x]! + 4 * c[x]! - d[x]!) * t * t +
              (3 * b[x]! - a[x]! - 3 * c[x]! + d[x]!) * t * t * t),
        );
    }
  }
  return [...out, ...point(count - 1)];
}
const stairs = shape(
  'stairs',
  'Stairs',
  'A flight of steps that goes up and away from you',
  {
    steps: { kind: 'number', least: 1, most: 500, otherwise: 10, about: 'How many' },
    wide: metres('How wide', 1.2),
    rise: metres('How high a step is', 0.17),
    tread: metres('How deep a step is', 0.28),
    open: { kind: 'flag', about: 'Only the treads, with nothing under them' },
  },
  { steps: 12, wide: 1.4 },
  ({ steps, wide, rise, tread, open = false }) =>
    open
      ? mergeSolids(
          Array.from({ length: steps }, (_, i) =>
            transformSolid(
              solidBox(wide, 0.05, tread + 0.02),
              moving([0, (i + 1) * rise - 0.025, -(i + 0.5) * tread]),
            ),
          ),
        )
      : solidBoxBoolean(
          Array.from({ length: steps }, (_, i): BoxOperation => ({
            box: [-wide / 2, 0, -steps * tread, wide / 2, (i + 1) * rise, -i * tread],
            op: 'union',
          })),
        ),
);
const wall = shape(
  'wall',
  'Wall with openings',
  'A straight wall, with doors and windows cut out of it where they are said',
  {
    long: metres('How long', 4),
    height: metres('How high', 3),
    thick: metres('How thick', 0.2),
    openings: {
      kind: 'points',
      each: 1,
      about:
        'Four numbers for each: how far from its left end, how high from the floor, how wide and how high',
    },
  },
  { long: 5, height: 2.8, openings: [0.6, 0, 0.9, 2.1, 2.6, 0.9, 1.4, 1.2] },
  ({ long, height, thick, openings = [] }) => {
    if (openings.length % 4 !== 0)
      throw new Refusal('An opening is four numbers', {
        fix: 'From the left, from the floor, wide, high',
      });
    const cuts: BoxOperation[] = [];
    for (let i = 0; i < openings.length; i += 4) {
      const [left, foot, wide, high] = openings.slice(i, i + 4) as [number, number, number, number];
      if (left < 0 || left + wide > long || foot < 0 || foot + high > height)
        throw new Refusal(`Opening ${i / 4 + 1} goes past the wall`, {
          fix: `The wall is ${long} m long and ${height} m high`,
        });
      cuts.push({
        box: [left - long / 2, foot, -thick, left - long / 2 + wide, foot + high, thick],
        op: 'subtract',
      });
    }
    return solidBoxBoolean([
      { box: [-long / 2, 0, -thick / 2, long / 2, height, thick / 2], op: 'union' },
      ...cuts,
    ]);
  },
);
const arch = shape(
  'arch',
  'Arch',
  'Two posts and a round top between them, to walk through',
  {
    wide: metres('Between its posts', 1.2),
    height: metres('To the top of the opening', 2.4),
    post: metres('How wide its posts are', 0.3),
    deep: metres('How deep', 0.4),
    sides: round(24),
  },
  { wide: 1.6, height: 2.6 },
  ({ wide, height, post, deep, sides }) => {
    const r = wide / 2;
    const spring = height - r;
    if (spring < 0)
      throw new Refusal('It is wider than twice its height, and the top would be under the floor', {
        fix: `A height of ${r.toFixed(2)} m at least`,
      });
    const bow = (radius: number): number[][] =>
      Array.from({ length: sides + 1 }, (_, i) => [
        radius * Math.cos((i / sides) * Math.PI),
        spring + radius * Math.sin((i / sides) * Math.PI),
      ]);
    const outline = [
      [r + post, 0],
      ...bow(r + post),
      [-r - post, 0],
      [-r, 0],
      ...bow(r).reverse(),
      [r, 0],
    ].flat();
    return smoothSolidNormals(
      transformSolid(solidExtrude(outline, deep, true), turning([-90, 0, 0])),
      25,
    );
  },
);
const rock = shape(
  'rock',
  'Rock',
  'A stone, another one for every seed',
  {
    size: { kind: 'triple', unit: 'm', otherwise: [1, 1, 1], about: 'Wide, high and deep' },
    rough: {
      kind: 'number',
      least: 0,
      most: 1,
      otherwise: 0.5,
      about: '0 is a pebble, 1 is broken',
    },
    seed: SEED,
    fine: {
      kind: 'number',
      least: 1,
      most: 5,
      otherwise: 3,
      about: 'How many triangles it is of',
    },
  },
  { size: [1.4, 0.9, 1.1], seed: 7, colour: '#77736b' },
  ({ size: [x, y, z], rough: how, seed, fine }) => {
    const unit = solidIcosphere(0.5, Math.round(fine), true);
    const positions = unit.positions.slice();
    for (let i = 0; i < positions.length; i += 3) {
      const at = [positions[i]!, positions[i + 1]!, positions[i + 2]!] as const;
      const by = 1 + how * 0.5 * rough(at[0] * 3 + 11, at[1] * 3 + 5, at[2] * 3 + 7, seed, 4);
      /* Flat where the noise is highest, as stone that broke there: what tells one from a potato. */
      const face =
        1 - how * 0.25 * Math.max(0, rough(at[0] * 1.3, at[1] * 1.3, at[2] * 1.3, seed + 31, 1));
      positions.set([at[0] * by * face * x, at[1] * by * face * y, at[2] * by * face * z], i);
    }
    return smoothSolidNormals({ ...unit, positions }, 20 + 40 * (1 - how));
  },
);
const ground = shape(
  'ground',
  'Uneven ground',
  'A piece of land with hills in it, seen from above',
  {
    size: { kind: 'points', each: 2, otherwise: [40, 40], about: 'Wide and deep' },
    height: {
      kind: 'number',
      least: 0,
      unit: 'm',
      otherwise: 3,
      about: 'From its lowest to its highest',
    },
    hill: metres('How far from one hill to the next', 15),
    cells: {
      kind: 'number',
      least: 2,
      most: 512,
      otherwise: 80,
      about: 'How many squares along its longer side',
    },
    seed: SEED,
    flat: {
      kind: 'number',
      least: 0,
      unit: 'm',
      about: 'How far from its middle it is level, to build on',
    },
  },
  { size: [60, 60], height: 4, seed: 3, colour: '#54633a' },
  ({ size: [wide = 40, deep = 40], height, hill, cells, seed, flat = 0 }) => {
    const nx = Math.max(1, Math.round((cells * wide) / Math.max(wide, deep)));
    const nz = Math.max(1, Math.round((cells * deep) / Math.max(wide, deep)));
    const high = (x: number, z: number): number => {
      const far = Math.hypot(x, z);
      const share =
        flat <= 0 ? 1 : Math.min(1, Math.max(0, (far - flat) / Math.max(1, flat * 0.75)));
      return (
        rough(x / hill + 100, 0.5, z / hill + 100, seed, 5) *
        height *
        share *
        share *
        (3 - 2 * share)
      );
    };
    const [positions, normals, uvs, indices]: [number[], number[], number[], number[]] = [
      [],
      [],
      [],
      [],
    ];
    for (let j = 0; j <= nz; j++)
      for (let i = 0; i <= nx; i++) {
        const [x, z] = [(i / nx - 0.5) * wide, (j / nz - 0.5) * deep];
        const e = 0.05;
        const [dx, dz] = [
          (high(x + e, z) - high(x - e, z)) / (2 * e),
          (high(x, z + e) - high(x, z - e)) / (2 * e),
        ];
        const long = Math.hypot(dx, 1, dz);
        positions.push(x, high(x, z), z);
        normals.push(-dx / long, 1 / long, -dz / long);
        uvs.push(x, z);
        if (i < nx && j < nz) {
          const at = j * (nx + 1) + i;
          indices.push(at, at + nx + 1, at + 1, at + 1, at + nx + 1, at + nx + 2);
        }
      }
    /* Land stands where it is said to, with its hills over and under that: it has no foot. */
    return solidToMesh(
      {
        positions: new Float32Array(positions),
        normals: new Float32Array(normals),
        uvs: new Float32Array(uvs),
        indices: new Uint32Array(indices),
      },
      [1, 1, 1],
    );
  },
);
const tree = shape(
  'tree',
  'Tree',
  'A tree with a round crown on a few limbs, another one for every seed',
  {
    height: metres('How high', 5),
    crown: metres('Half of how wide its crown is', 1.4),
    trunk: metres('Half of how thick its trunk is', 0.14),
    leaves: { kind: 'colour', otherwise: '#5f8143', about: 'The colour of its leaves' },
    bark: { kind: 'colour', otherwise: '#6f5a45', about: 'The colour of its trunk' },
    seed: SEED,
  },
  { height: 6, seed: 4 },
  ({ height, crown, trunk, leaves, bark, seed }) => {
    const rand = mulberry32(seed);
    const lean = (much: number): number => (rand() - 0.5) * 2 * much;
    const top = height - crown * 0.7;
    /* It grows up and a little to one side, and what holds the crown grows out of it. */
    const line = [
      0,
      0,
      0,
      lean(0.02) * height,
      top * 0.45,
      lean(0.02) * height,
      lean(0.04) * height,
      top,
      lean(0.04) * height,
    ];
    const limb = (along: readonly number[], thick: number): MeshData => {
      const path = bent(along);
      const rings = path.length / 3;
      const made = solidSweep(
        Array.from({ length: 8 }, (_, i) => [
          Math.cos((i / 4) * Math.PI),
          Math.sin((i / 4) * Math.PI),
        ]).flat(),
        path,
        true,
      );
      /* As thick at its foot as it was told, and less and less. */
      const positions = made.positions.slice();
      for (let v = 0; v < positions.length / 3; v++) {
        const y = positions[v * 3 + 1]!;
        const at = nearestOn(path, [positions[v * 3]!, y, positions[v * 3 + 2]!]);
        const share = at / Math.max(1, rings - 1);
        for (let c = 0; c < 3; c++)
          positions[v * 3 + c] =
            path[at * 3 + c]! +
            (positions[v * 3 + c]! - path[at * 3 + c]!) * thick * (1 - 0.65 * share);
        /* Flat on the ground, whichever way it leans from there. */
        positions[v * 3 + 1] = Math.max(0, positions[v * 3 + 1]!);
      }
      return solidToMesh(smoothSolidNormals({ ...made, positions }, 60), [...bark]);
    };
    const meshes = [limb(line, trunk)];
    const [mx, my, mz] = [line[6]!, top, line[8]!];
    const blobs = 5 + Math.floor(rand() * 3);
    for (let i = 0; i < blobs; i++) {
      const round = (i / blobs) * Math.PI * 2 + lean(0.5);
      const out = i === 0 ? 0 : crown * (0.45 + rand() * 0.25);
      const [x, y, z] = [
        mx + Math.cos(round) * out,
        my + (i === 0 ? crown * 0.35 : lean(0.3) * crown),
        mz + Math.sin(round) * out,
      ];
      if (i > 0 && i % 2 === 1)
        meshes.push(
          limb(
            [
              mx * 0.6,
              top * 0.72,
              mz * 0.6,
              (mx + x) / 2,
              (top * 0.8 + y) / 2,
              (mz + z) / 2,
              x,
              y,
              z,
            ],
            trunk * 0.45,
          ),
        );
      const size = crown * (i === 0 ? 0.78 : 0.5 + rand() * 0.18);
      const ball = solidIcosphere(size, 2, true);
      const positions = ball.positions.slice();
      for (let k = 0; k < positions.length; k += 3) {
        const [a, b, c] = [
          positions[k]! / size,
          positions[k + 1]! / size,
          positions[k + 2]! / size,
        ];
        const by = 1 + 0.32 * rough(a * 1.8 + i * 7, b * 1.8, c * 1.8, seed + i, 3);
        positions.set([x + a * size * by, y + b * size * by * 0.82, z + c * size * by], k);
      }
      meshes.push(solidToMesh(smoothSolidNormals({ ...ball, positions }, 50), [...leaves]));
    }
    return joined(meshes);
  },
);
const letters = shape(
  'letters',
  'Letters',
  'Words in solid letters out of a font file',
  {
    text: { kind: 'text', needed: true, about: 'The words; \\n begins another line' },
    font: { kind: 'file', needed: true, about: 'A .ttf or .otf you may use for this' },
    size: metres('How large the letters are', 0.5),
    depth: {
      kind: 'number',
      least: 0.01,
      most: 4,
      otherwise: 0.2,
      about: 'How thick, of that size',
    },
    bevel: {
      kind: 'number',
      least: 0,
      most: 0.2,
      otherwise: 0.02,
      about: 'How far their edges are cut, of that size',
    },
  },
  { text: 'OPEN', font: 'Sign.ttf', size: 0.4, glow: 3, colour: '#ff4422' },
  async ({ text, font, size, depth, bevel }, { read }) => {
    if (read === undefined) throw new Refusal('There is nowhere to read a font from');
    return buildFontMesh(readFont(await read(font)), text.replaceAll('\\n', '\n'), {
      size,
      depth,
      bevel,
      color: [1, 1, 1],
    });
  },
);

/** Several meshes as one, with only what all of them have. */
export function joined(meshes: readonly MeshData[]): MeshData {
  const [first] = meshes;
  if (first === undefined) throw new Refusal('There is nothing to join');
  if (meshes.length === 1) return first;
  const count = meshes.map(({ positions }) => positions.length / 3);
  const all = (
    name:
      | 'positions'
      | 'normals'
      | 'colors'
      | 'emissive'
      | 'specular'
      | 'roughness'
      | 'emissiveColor'
      | 'grain'
      | 'relief'
      | 'tangents'
      | 'uvs'
      | 'layers'
      | 'channel',
    each: number,
    otherwise: number | null,
  ): Float32Array | undefined => {
    if (
      otherwise === null
        ? meshes.some((mesh) => mesh[name] === undefined)
        : meshes.every((mesh) => mesh[name] === undefined)
    )
      return undefined;
    const out = new Float32Array(count.reduce((sum, n) => sum + n, 0) * each);
    let at = 0;
    meshes.forEach((mesh, i) => {
      const from = mesh[name];
      if (from === undefined) out.fill(otherwise!, at, at + count[i]! * each);
      else out.set(from, at);
      at += count[i]! * each;
    });
    return out;
  };
  const indices = new Uint32Array(meshes.reduce((sum, mesh) => sum + mesh.indices.length, 0));
  let [at, base] = [0, 0];
  meshes.forEach((mesh, i) => {
    for (const index of mesh.indices) indices[at++] = index + base;
    base += count[i]!;
  });
  const optional = {
    specular: all('specular', 1, 0),
    roughness: all('roughness', 1, 0.8),
    emissiveColor: all('emissiveColor', 3, -1),
    grain: all('grain', 1, 0),
    relief: all('relief', 1, 0),
    uvs: all('uvs', 2, null),
    tangents: all('tangents', 4, null),
  };
  return {
    positions: all('positions', 3, 0)!,
    normals: all('normals', 3, 0)!,
    colors: all('colors', 3, 1)!,
    emissive: all('emissive', 1, 0)!,
    ...Object.fromEntries(Object.entries(optional).filter(([, value]) => value !== undefined)),
    ...(meshes.every(({ joints }) => joints !== undefined)
      ? bonesOf(meshes.flatMap((mesh) => sheetOf(mesh, false).held))
      : {}),
    indices,
  };
}

export const SHAPE_STEPS: readonly Step[] = [
  box,
  ball,
  cylinder,
  tube,
  ring,
  capsule,
  sheet,
  lathe,
  push,
  sweep,
  wall,
  arch,
  stairs,
  rock,
  ground,
  tree,
  letters,
];
