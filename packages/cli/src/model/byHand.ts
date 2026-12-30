/** A mesh worked on by hand, as steps: what a brush did to it, and what was done to points, edges and faces that were chosen. */
import { BRUSHES, BRUSH_NAMES, draw } from './clay/brush.ts';
import type { Brush, Stroke } from './clay/brush.ts';
import { Clay } from './clay/clay.ts';
import {
  beside,
  bevel,
  carry,
  edgeKey,
  fill,
  finer,
  flatRound,
  inset,
  loop,
  merge,
  pull,
} from './clay/edit.ts';
import { onlyUsed } from './changes.ts';
import { meant, withMeshes } from './parts.ts';
import { type Model, type Step, defineStep, meshOf } from './step.ts';
import { Refusal } from '../task.ts';

/** The one part that is worked on. */
function partOf(model: Model, what: string | readonly string[] | undefined): number {
  const parts = meant(model, what);
  if (parts.length !== 1)
    throw new Refusal(
      parts.length === 0
        ? 'There is no such part'
        : `That is ${parts.length} parts, and a hand works on one`,
      { fix: 'Name one of them as "what", or "join" them first' },
    );
  return parts[0]!;
}
const numbers = (said: unknown, name: string, times: number): number[] => {
  if (
    !Array.isArray(said) ||
    said.length === 0 ||
    said.length % times !== 0 ||
    !said.every((x) => typeof x === 'number' && Number.isFinite(x))
  )
    throw new Refusal(`"${name}" is ${JSON.stringify(said)?.slice(0, 60)}`, {
      fix: times === 1 ? 'Numbers in a row' : `Numbers in a row, ${times} to each`,
    });
  return said as number[];
};

const sculpt = defineStep({
  name: 'sculpt',
  group: 'shape',
  title: 'Sculpt',
  about:
    'What a brush does along the way a hand goes: laid on, carved, smoothed, pulled, blown up, pressed flat, creased, drawn together, on one side or on both',
  fields: {
    what: { kind: 'parts', about: 'The part: the only one there is where left out' },
    strokes: {
      kind: 'any',
      needed: true,
      about: `One after another: { "brush": ${BRUSH_NAMES.map((name) => `"${name}"`).join(' | ')}, "at": [x, y, z, x, y, z, …] along the surface, "radius" in metres, "strength": 0 to 1, "mirror": the x of the plane it is done on both sides of, "finer": metres, for a mesh that is split under the brush until no edge is longer }`,
    },
  },
  example: {
    strokes: [
      {
        brush: 'build',
        at: [0, 0.5, 0.5, 0.1, 0.6, 0.45],
        radius: 0.15,
        strength: 0.6,
        mirror: 0,
        finer: 0.02,
      },
    ],
  },
  run(model, { what, strokes }, { note }) {
    const part = partOf(model, what);
    if (!Array.isArray(strokes) || strokes.length === 0)
      throw new Refusal('There is no stroke to draw', {
        fix: `"strokes": ${JSON.stringify(sculpt.example.strokes)}`,
      });
    const clay = new Clay(meshOf(model, part));
    const before = clay.triangles;
    for (const [i, said] of (strokes as Partial<Stroke>[]).entries())
      draw(clay, strokeOf(said, i + 1));
    if (clay.triangles !== before)
      note?.(
        `it has ${clay.triangles.toLocaleString('en')} triangles now, and had ${before.toLocaleString('en')}`,
      );
    return withMeshes(model, new Map([[part, clay.mesh()]]), false);
  },
});

function strokeOf(said: Partial<Stroke>, which: number): Stroke {
  const wrong = (what: string, fix: string): never => {
    throw new Refusal(`Stroke ${which}: ${what}`, { fix });
  };
  const { brush, at, radius, strength = 0.5, mirror, finer: most, pressed } = said;
  if (!BRUSH_NAMES.includes(brush as Brush))
    wrong(
      `there is no brush "${String(brush)}"`,
      Object.entries(BRUSHES)
        .map(([name, about]) => `${name}: ${about.toLowerCase()}`)
        .join('; '),
    );
  const places = numbers(at, 'at', 3);
  if (!(typeof radius === 'number' && radius > 0))
    wrong(
      `its radius is ${JSON.stringify(radius)}`,
      'In metres, as the model has them: 0.02 for a nose',
    );
  if (!(strength >= 0 && strength <= 1)) wrong(`its strength is ${strength}`, 'From 0 to 1');
  if (most !== undefined && !(most >= (radius as number) * 0.02))
    wrong(
      `"finer" is ${most}`,
      `Not less than a fiftieth of its radius, ${(radius as number) * 0.02} here: a brush over a thousand points a way is one nobody waits for`,
    );
  return {
    brush: brush as Brush,
    at: places,
    radius: radius as number,
    strength,
    ...(mirror === undefined ? {} : { mirror }),
    ...(most === undefined ? {} : { finer: most }),
    ...(pressed === undefined ? {} : { pressed: numbers(pressed, 'pressed', 1) }),
  };
}

/** What can be done to points, edges and faces that were chosen, with what each has to be told. */
export const ACTS = {
  move: 'by, in metres',
  turn: 'by, in degrees about x, y and z',
  size: 'by, how many times as large each way',
  pull: 'faces out of the surface by "much" metres, or in with less than nought; with "by" that way',
  inset: 'faces made smaller by "much" metres, with a border',
  bevel: 'edges taken off by "much" metres, round in so many "steps"',
  loop: 'a line cut across every square from the edge on, "much" of the way along it',
  fill: 'the hole they are on closed',
  merge: 'made one point',
  finer: 'each triangle in four',
  delete: 'taken out',
} as const;

const edit = defineStep({
  name: 'edit',
  group: 'shape',
  title: 'Points, edges and faces',
  about:
    'What is done to a chosen piece of a mesh: moved, turned, sized, pulled out, inset, bevelled, cut round, closed, joined, made finer, taken out',
  fields: {
    what: { kind: 'parts', about: 'The part: the only one there is where left out' },
    act: {
      kind: 'choice',
      of: Object.keys(ACTS),
      about: Object.entries(ACTS)
        .map(([name, about]) => `${name}: ${about}`)
        .join('. '),
    },
    where: {
      kind: 'any',
      about:
        'What is chosen, by where it is: { "facing": [0, 1, 0], "within": 20 } for faces that look that way, { "near": [x, y, z], "radius": 0.1 }, { "low": [x, y, z], "high": [x, y, z] }, several of these together, and "flat": [x, y, z] for the whole flat side at a place',
    },
    points: { kind: 'points', each: 1, about: 'Or by number, as the workshop does: which points' },
    edges: { kind: 'points', each: 2, about: 'Edges, two points each' },
    faces: { kind: 'points', each: 1, about: 'Triangles' },
    by: { kind: 'triple', about: 'How far, how many degrees or how many times' },
    much: { kind: 'number', about: 'In metres; for a loop, how far along the edge, from 0 to 1' },
    steps: {
      kind: 'number',
      least: 1,
      most: 24,
      otherwise: 1,
      about: 'In how many steps a bevel is rounded',
    },
    about: {
      kind: 'triple',
      about: 'What it is turned or sized about: the middle of what is chosen where left out',
    },
    acts: {
      kind: 'any',
      about:
        'Or several, one after another on what the one before left, each with the fields of one: how the workshop keeps what a hand did',
    },
    soft: {
      kind: 'number',
      least: 0,
      otherwise: 0,
      unit: 'm',
      about: 'How far along the surface what is near goes along, less the farther it is',
    },
  },
  example: { act: 'pull', where: { facing: [0, 1, 0] }, much: 0.2 },
  run(model, { what, act, acts, ...one }, { note }) {
    const part = partOf(model, what);
    const clay = new Clay(meshOf(model, part));
    if ((act === undefined) === (acts === undefined))
      throw new Refusal('It takes an "act", or "acts", and one of them', {
        fix: JSON.stringify({ do: 'edit', ...edit.example }),
      });
    if (acts !== undefined && (!Array.isArray(acts) || acts.length === 0))
      throw new Refusal('"acts" is a list of what is done one after another');
    const all = acts === undefined ? [{ act: act!, ...one }] : (acts as readonly Act[]);
    all.forEach((said, i) => {
      try {
        doAct(clay, said);
      } catch (error) {
        if (!(error instanceof Refusal) || all.length === 1) throw error;
        throw new Refusal(`Act ${i + 1}, "${said.act}": ${error.sentence}`);
      }
    });
    const made = clay.mesh();
    if (made.indices.length === 0)
      throw new Refusal('Nothing of the part would be left', {
        fix: 'Take the part out with "remove"',
      });
    note?.(`${(made.indices.length / 3).toLocaleString('en')} triangles`);
    return withMeshes(model, new Map([[part, onlyUsed(made, made.indices)]]), false);
  },
});

/** One thing that is done to what is chosen: the fields of the step. */
export interface Act {
  readonly act: string;
  readonly where?: unknown;
  readonly points?: readonly number[] | undefined;
  readonly edges?: readonly number[] | undefined;
  readonly faces?: readonly number[] | undefined;
  readonly by?: readonly [number, number, number] | undefined;
  readonly about?: readonly [number, number, number] | undefined;
  readonly much?: number | undefined;
  readonly steps?: number | undefined;
  readonly soft?: number | undefined;
}
/** Do it, on a mesh that is worked on. Answers which points it left in hand: what was pulled out, a line that was cut. */
export function doAct(
  clay: Clay,
  { act, where, points, edges, faces, by, about, much, steps = 1, soft = 0 }: Act,
): ReadonlySet<number> {
  if (!(act in ACTS))
    throw new Refusal(`There is no "${act}"`, {
      fix: Object.entries(ACTS)
        .map(([name, does]) => `${name}: ${does}`)
        .join('; '),
    });
  const { near, lines, piece } = chosenOf(clay, { where, points, edges, faces });
  const need = <T>(value: T | undefined, name: string): T => {
    if (value === undefined)
      throw new Refusal(`"${act}" needs "${name}"`, { fix: ACTS[act as keyof typeof ACTS] });
    return value;
  };
  const isFaces = (): ReadonlySet<number> => {
    if (piece.size === 0)
      throw new Refusal('No face is chosen', {
        fix: 'Say "faces", or a "where" that has all three corners of some',
      });
    return piece;
  };
  if (act === 'move' || act === 'turn' || act === 'size')
    carry(clay, near, wayOf(clay, near, act, need(by, 'by'), about), soft);
  else if (act === 'pull') return pull(clay, isFaces(), by ?? need(much, 'much'));
  else if (act === 'inset') return inset(clay, isFaces(), need(much, 'much'));
  else if (act === 'finer') return new Set([...near, ...finer(clay, isFaces())]);
  else if (act === 'bevel')
    return bevel(clay, linesIn(clay, lines, piece), need(much, 'much'), Math.round(steps));
  else if (act === 'loop') {
    const [edge] = lines;
    if (edge === undefined) throw new Refusal('No edge is chosen', { fix: '"edges": two points' });
    return loop(clay, edge, Math.max(0.01, Math.min(0.99, much ?? 0.5)));
  } else if (act === 'fill') {
    if (fill(clay, near) === 0) throw new Refusal('There is no hole there');
  } else if (act === 'merge') {
    merge(clay, near);
    return new Set([...near].slice(0, 1));
  } else {
    clay.drop(isFaces());
    return new Set();
  }
  return near;
}

type Triple = readonly [number, number, number];
/** What moving, turning or sizing about their middle does to a place. */
export function wayOf(
  clay: Clay,
  points: ReadonlySet<number>,
  act: 'move' | 'turn' | 'size',
  by: Triple,
  about?: Triple,
): (at: Triple) => Triple {
  if (act === 'move') return ([x, y, z]) => [x + by[0], y + by[1], z + by[2]];
  const middle =
    about ??
    ([0, 1, 2].map(
      (c) =>
        [...points].reduce((sum, p) => sum + clay.at[p * 3 + c]!, 0) / Math.max(1, points.size),
    ) as unknown as Triple);
  if (act === 'size')
    return (at) => at.map((x, c) => middle[c]! + (x - middle[c]!) * by[c]!) as unknown as Triple;
  const [cx, sx, cy, sy, cz, sz] = by.flatMap((d) => [
    Math.cos((d * Math.PI) / 180),
    Math.sin((d * Math.PI) / 180),
  ]) as [number, number, number, number, number, number];
  return (at) => {
    let [x, y, z] = at.map((one, c) => one - middle[c]!) as [number, number, number];
    [y, z] = [y * cx - z * sx, y * sx + z * cx];
    [x, z] = [x * cy + z * sy, z * cy - x * sy];
    [x, y] = [x * cz - y * sz, x * sz + y * cz];
    return [x + middle[0], y + middle[1], z + middle[2]];
  };
}

/** The hard edges round a piece where faces were chosen for a bevel, or the edges that were named. */
function linesIn(
  clay: Clay,
  lines: readonly (readonly [number, number])[],
  piece: ReadonlySet<number>,
): readonly (readonly [number, number])[] {
  if (lines.length > 0) return lines;
  const out = new Map<string, readonly [number, number]>();
  for (const t of piece)
    for (let k = 0; k < 3; k += 1) {
      const [a, b] = [clay.point(t, k), clay.point(t, (k + 1) % 3)];
      if (!beside(clay, a, b).every((other) => piece.has(other))) out.set(edgeKey(a, b), [a, b]);
    }
  if (out.size === 0)
    throw new Refusal('No edge is chosen', {
      fix: 'Say "edges", two points each, or faces to take the edges round them',
    });
  return [...out.values()];
}

interface Chosen {
  readonly near: ReadonlySet<number>;
  readonly lines: readonly (readonly [number, number])[];
  readonly piece: ReadonlySet<number>;
}
function chosenOf(
  clay: Clay,
  {
    where,
    points,
    edges,
    faces,
  }: {
    readonly where?: unknown;
    readonly points?: readonly number[] | undefined;
    readonly edges?: readonly number[] | undefined;
    readonly faces?: readonly number[] | undefined;
  },
): Chosen {
  const near = new Set<number>(points ?? []);
  const piece = new Set<number>(faces ?? []);
  const lines: [number, number][] = [];
  for (let i = 0; i + 1 < (edges?.length ?? 0); i += 2) lines.push([edges![i]!, edges![i + 1]!]);
  for (const p of [...near, ...lines.flat()])
    if (!(Number.isInteger(p) && p >= 0 && p < clay.count))
      throw new Refusal(`There is no point ${p}`, { fix: `They are 0 to ${clay.count - 1}` });
  for (const t of piece)
    if (!(Number.isInteger(t) && t >= 0 && t < clay.triangles))
      throw new Refusal(`There is no triangle ${t}`, {
        fix: `They are 0 to ${clay.triangles - 1}`,
      });
  if (where !== undefined && where !== null) {
    const {
      facing,
      within = 20,
      near: middle,
      radius,
      low,
      high,
      flat,
    } = where as Readonly<Record<string, unknown>>;
    const known = ['facing', 'within', 'near', 'radius', 'low', 'high', 'flat'];
    const other = Object.keys(where as object).find((name) => !known.includes(name));
    if (other !== undefined)
      throw new Refusal(`"where" knows no "${other}"`, { fix: `It knows ${known.join(', ')}` });
    const triple = (said: unknown, name: string): Triple => {
      const all = numbers(said, name, 3);
      return [all[0]!, all[1]!, all[2]!];
    };
    if (flat !== undefined) {
      const [x, y, z] = triple(flat, 'flat');
      const p = clay.nearest(x, y, z);
      /* The face about that place, and not merely one that touches the point nearest to it. */
      const [first] = [...clay.around[p]!].sort(
        (a, b) => offOf(clay, a, [x, y, z]) - offOf(clay, b, [x, y, z]),
      );
      if (first !== undefined) for (const t of flatRound(clay, first)) piece.add(t);
    }
    if (facing !== undefined || middle !== undefined || low !== undefined || high !== undefined) {
      const way = facing === undefined ? null : triple(facing, 'facing');
      const long = way === null ? 1 : Math.hypot(...way) || 1;
      const least = Math.cos((Number(within) * Math.PI) / 180);
      const about = middle === undefined ? null : triple(middle, 'near');
      const [from, to] = [
        low === undefined ? null : triple(low, 'low'),
        high === undefined ? null : triple(high, 'high'),
      ];
      if (about !== null && !(Number(radius) > 0)) throw new Refusal('"near" needs a "radius"');
      const isIn = (p: number): boolean => {
        const at = [clay.at[p * 3]!, clay.at[p * 3 + 1]!, clay.at[p * 3 + 2]!];
        if (about !== null && Math.hypot(...at.map((x, c) => x - about[c]!)) > Number(radius))
          return false;
        return at.every(
          (x, c) => (from === null || x >= from[c]! - 1e-6) && (to === null || x <= to[c]! + 1e-6),
        );
      };
      for (let t = 0; t < clay.triangles; t += 1) {
        const n = clay.normalOf(t);
        const l = Math.hypot(n[0]!, n[1]!, n[2]!) || 1;
        if (way !== null && (n[0]! * way[0] + n[1]! * way[1] + n[2]! * way[2]) / l / long < least)
          continue;
        const own = [0, 1, 2].map((k) => clay.point(t, k));
        if (own.every(isIn)) piece.add(t);
        else if (way === null) for (const p of own) if (isIn(p)) near.add(p);
      }
    }
  }
  for (const t of piece) for (let k = 0; k < 3; k += 1) near.add(clay.point(t, k));
  for (const [a, b] of lines) near.add(a).add(b);
  if (near.size === 0)
    throw new Refusal('Nothing is chosen', {
      fix: `"where": { "facing": [0, 1, 0] }, or "points", "edges" or "faces" by number`,
    });
  return { near, lines, piece };
}
/** How far a triangle's plane is from a place, and its middle after that. */
function offOf(clay: Clay, t: number, [x, y, z]: Triple): number {
  const n = clay.normalOf(t);
  const l = Math.hypot(n[0]!, n[1]!, n[2]!) || 1;
  const p = clay.point(t, 0) * 3;
  const plane =
    Math.abs(
      (x - clay.at[p]!) * n[0]! + (y - clay.at[p + 1]!) * n[1]! + (z - clay.at[p + 2]!) * n[2]!,
    ) / l;
  const middle = [0, 1, 2].map(
    (c) => [0, 1, 2].reduce((sum, k) => sum + clay.at[clay.point(t, k) * 3 + c]!, 0) / 3,
  );
  return plane + Math.hypot(x - middle[0]!, y - middle[1]!, z - middle[2]!) * 0.2;
}

export const HAND_STEPS: readonly Step[] = [sculpt, edit];
