/** Places out of boxes: rooms with their walls laid in stone, brick or board, and what lies loose on a floor. */
import { buildLevel, floorOf, looseGround, looseStone, solidToMesh } from '@driftengine/core';
import type { LevelDressing, LevelVolume, Solid } from '@driftengine/core';
import { MAX_COLLIDER_HULLS } from '@driftengine/drft';
import type { MeshData } from '@driftengine/drft';
import { Refusal } from '../task.ts';
import { PLAIN, meant, withParts } from './parts.ts';
import type { NewPart } from './parts.ts';
import { boxOf, placedMesh } from './place.ts';
import { freeName } from './shapes.ts';
import { type Fields, type Step, type Triple, defineStep, meshOf } from './step.ts';

const LAID = ['blocks', 'tiles', 'boards', 'plain'] as const;
const boxes = (about: string) => ({ kind: 'points', each: 3, about }) as const;
const size = (about: string) => ({ kind: 'points', each: 2, about }) as const;

/** Six numbers to a box: a corner and the one across from it, whichever is which. */
function volumes(
  said: readonly number[] | undefined,
  as: LevelVolume['as'],
  isOpen = false,
): LevelVolume[] {
  if (said === undefined) return [];
  if (said.length % 6 !== 0)
    throw new Refusal(
      `${as === 'room' ? 'A room' : as === 'block' ? 'A block' : 'An opening'} is six numbers: one corner and the one across from it`,
    );
  return Array.from({ length: said.length / 6 }, (_, i) => {
    const [a, b] = [said.slice(i * 6, i * 6 + 3), said.slice(i * 6 + 3, i * 6 + 6)];
    const of = (pick: (...of: number[]) => number): Triple =>
      [0, 1, 2].map((c) => pick(a[c]!, b[c]!)) as unknown as Triple;
    return { as, min: of(Math.min), max: of(Math.max), ...(isOpen ? { isOpen } : {}) };
  });
}

const ROOMS = {
  rooms: {
    ...boxes(
      'Each room as two corners, x, y and z of the one and of the other: what is open in it, without its walls',
    ),
    needed: true,
  },
  openings: boxes('Doors and windows as two corners each, through whatever stands there'),
  blocks: boxes('What stands in a room as two corners each: a pillar, a step, a counter'),
  walls: { kind: 'choice', of: LAID, otherwise: 'blocks', about: 'What the walls are laid in' },
  floors: { kind: 'choice', of: LAID, otherwise: 'tiles', about: 'What the floors are laid in' },
  ceilings: {
    kind: 'choice',
    of: LAID,
    otherwise: 'plain',
    about: 'What the ceilings are laid in',
  },
  'wall-size': size('How long and how high one stone of a wall is, in metres'),
  'floor-size': size('How long and how wide one tile or board of a floor is, in metres'),
  'wall-colour': { kind: 'colour', otherwise: '#a5a097', about: 'The colour of the walls' },
  'floor-colour': { kind: 'colour', otherwise: '#918d87', about: 'The colour of the floors' },
  'ceiling-colour': { kind: 'colour', otherwise: '#b9b5af', about: 'The colour of the ceilings' },
  worn: {
    kind: 'number',
    least: 0,
    most: 1,
    otherwise: 0.4,
    about: '0 is new, 1 a hundred years old',
  },
  thick: {
    kind: 'number',
    least: 0.02,
    most: 10,
    unit: 'm',
    otherwise: 0.3,
    about: 'How thick a wall, a floor and a ceiling are',
  },
  open: { kind: 'flag', about: 'No ceiling over any of them: a yard' },
  outside: {
    kind: 'choice',
    of: ['plain', 'dressed', 'none'],
    otherwise: 'plain',
    about: 'What is seen of it from outside',
  },
  seed: { kind: 'number', otherwise: 1, about: 'Another number is another one of its kind' },
} as const satisfies Fields;

const rooms = defineStep({
  name: 'rooms',
  group: 'add',
  title: 'Rooms out of boxes',
  about:
    'Rooms, doors and pillars said as boxes, with walls, floors and ceilings laid in stone, tile or board, and simple bodies to bump into',
  fields: ROOMS,
  example: {
    rooms: [0, 0, 0, 6, 3, 5],
    openings: [2, 0, -0.4, 3.1, 2.2, 0.1],
    blocks: [4, 0, 2, 4.5, 3, 2.5],
  },
  run(model, given, { note }) {
    const { walls, floors, ceilings, worn, thick, outside, seed, open = false } = given;
    const said = [
      ...volumes(given.rooms, 'room', open),
      ...volumes(given.openings, 'opening'),
      ...volumes(given.blocks, 'block'),
    ];
    const dress = (
      laid: (typeof LAID)[number],
      colour: Triple,
      of: readonly number[] | undefined,
      uneven: number,
    ): LevelDressing => ({
      laid,
      colour,
      worn,
      uneven: uneven * (0.2 + worn),
      ...(of === undefined ? {} : { size: [of[0]!, of[1]!] as const }),
    });
    const level = buildLevel(
      said,
      {
        walls: dress(walls, given['wall-colour'], given['wall-size'], 0.012),
        floors: dress(floors, given['floor-colour'], given['floor-size'], 0.004),
        ceilings: dress(ceilings, given['ceiling-colour'], undefined, 0),
      },
      { thickness: thick, outside, seed },
    );
    let next = model;
    for (const { part, style, mesh } of level.meshes) {
      const name = freeName(next, style === 'outside' ? `${part} outside` : part);
      const roughness = part === 'floors' ? 0.75 : 0.9;
      next = withParts(next, [
        {
          name,
          mesh: { ...mesh, roughness: new Float32Array(mesh.positions.length / 3).fill(roughness) },
          material: { ...PLAIN, name, roughness },
          node: { props: { role: part === 'floors' ? 'ground' : 'solid' } },
        },
      ]);
    }
    const triangles = level.meshes.reduce((sum, { mesh }) => sum + mesh.indices.length / 3, 0);
    note?.(
      `${level.meshes.length} parts, ${triangles.toLocaleString('en')} triangles, and ${level.boxes.length} boxes to bump into`,
    );
    const bodies = [...(model.colliders ?? []), ...level.boxes.map((box) => cornersOf(box))];
    if (bodies.length <= MAX_COLLIDER_HULLS) return { ...next, colliders: bodies };
    note?.(
      `a file holds ${MAX_COLLIDER_HULLS} simple bodies: "solids" keeps what is solid of a level this large`,
    );
    return next;
  },
});
const cornersOf = (box: readonly number[]): Float32Array =>
  Float32Array.from(
    [0, 1, 2, 3, 4, 5, 6, 7].flatMap((k) => [0, 1, 2].map((c) => box[(k >> c) & 1 ? c + 3 : c]!)),
  );

const KINDS = {
  sand: { colour: '#b49b70', uneven: 0.5, depth: 0.06, edge: 0.35, wall: 0.6, each: 0 },
  snow: { colour: '#eef1f5', uneven: 0.4, depth: 0.12, edge: 0.25, wall: 0.5, each: 0 },
  rubble: { colour: '#8d857c', uneven: 0.9, depth: 0.08, edge: 0.4, wall: 0.5, each: 30 },
  dust: { colour: '#8f887c', uneven: 0.8, depth: 0.012, edge: 0.5, wall: 0.3, each: 0 },
} as const;
const loose = defineStep({
  name: 'loose',
  group: 'surface',
  title: 'Loose ground on a floor',
  about:
    'Sand, snow, dust or rubble on the floor of a place: it stops where the floor stops and thins out against a wall',
  fields: {
    what: {
      kind: 'parts',
      about: 'Which parts make the place, walls as well as floors: all of them where left out',
    },
    of: {
      kind: 'choice',
      of: ['sand', 'snow', 'rubble', 'dust'],
      otherwise: 'sand',
      about: 'What lies there',
    },
    deep: {
      kind: 'number',
      least: 0.002,
      most: 5,
      unit: 'm',
      about: 'How deep it lies where nothing is near',
    },
    from: {
      kind: 'number',
      unit: 'm',
      otherwise: 1,
      about: 'The height it is looked for from: under a ceiling and over the floor',
    },
    step: {
      kind: 'number',
      least: 0.02,
      most: 10,
      unit: 'm',
      otherwise: 0.12,
      about: 'From one of its points to the next',
    },
    stones: { kind: 'number', least: 0, most: 1000, about: 'How many stones to a square metre' },
    colour: { kind: 'colour', about: 'Its colour, where not that of its kind' },
    seed: { kind: 'number', otherwise: 1, about: 'Another number is another one of its kind' },
  },
  example: { of: 'sand', deep: 0.05 },
  run(model, { what, of, deep, from, step, stones, colour, seed }, { note }) {
    const parts = meant(model, what);
    const box = boxOf(model, parts);
    if (box === null) throw new Refusal('There is nothing here for it to lie on');
    const kind = KINDS[of as keyof typeof KINDS];
    const made = looseGround({
      min: [box.low[0]!, box.low[2]!],
      max: [box.high[0]!, box.high[2]!],
      floorAt: floorOf(
        parts.map((part) => meshOf(model, part)),
        from,
      ),
      depth: deep ?? kind.depth,
      edge: kind.edge,
      wall: kind.wall,
      uneven: kind.uneven,
      step,
      seed,
      colour: colour ?? lightOf(kind.colour),
      ...((stones ?? kind.each) > 0
        ? { stones: { each: stones ?? kind.each, size: [0.03, 0.24] as const } }
        : {}),
    });
    if (made.mesh.indices.length === 0)
      throw new Refusal(`No floor was found under ${from} m`, {
        fix: 'Say "from" as a height between the floor and the ceiling',
      });
    const roughness = 0.95;
    const rough = (mesh: MeshData): MeshData => ({
      ...mesh,
      roughness: new Float32Array(mesh.positions.length / 3).fill(roughness),
    });
    const name = freeName(model, of as string);
    const out: NewPart[] = [
      {
        name,
        mesh: rough(made.mesh),
        material: { ...PLAIN, name, roughness },
        node: { props: { role: 'ground' } },
      },
    ];
    const count = made.stones.length / 16;
    if (count > 0) {
      const named = freeName(model, 'stones');
      out.push({
        name: named,
        mesh: rough(scattered(looseStone(seed), made.stones, colour ?? lightOf('#77716a'))),
        material: { ...PLAIN, name: named, roughness },
        node: { props: { role: 'none' } },
      });
    }
    note?.(
      `${(made.mesh.indices.length / 3).toLocaleString('en')} triangles${count > 0 ? ` and ${count} stones` : ''}`,
    );
    return withParts(model, out);
  },
});
const lightOf = (hex: string): Triple =>
  [1, 3, 5].map(
    (at) => (Number.parseInt(hex.slice(at, at + 2), 16) / 255) ** 2.2,
  ) as unknown as Triple;

/** One stone wherever they lie, as one mesh. */
function scattered(stone: Solid, places: Float32Array, colour: Triple): MeshData {
  const one = solidToMesh(stone, [...colour]);
  const count = places.length / 16;
  const each = one.positions.length / 3;
  const grow = (list: Float32Array): Float32Array => new Float32Array(list.length * count);
  const out = {
    positions: grow(one.positions),
    normals: grow(one.normals),
    colors: grow(one.colors),
    emissive: grow(one.emissive),
    uvs: grow(stone.uvs),
    indices: new Uint32Array(one.indices.length * count),
  };
  for (let n = 0; n < count; n += 1) {
    const put = placedMesh(one, [...places.subarray(n * 16, n * 16 + 16)]);
    out.positions.set(put.positions, n * each * 3);
    out.normals.set(put.normals, n * each * 3);
    out.colors.set(one.colors, n * each * 3);
    out.uvs.set(stone.uvs, n * each * 2);
    out.indices.set(
      one.indices.map((i) => i + n * each),
      n * one.indices.length,
    );
  }
  return out;
}

export const ROOM_STEPS: readonly Step[] = [rooms, loose];
