/**
 * Boxes whose faces lie in one plane where they meet, which flicker against each other as the camera moves.
 *
 * It is the fault most made by whoever places things by numbers, and no still picture shows it: a door as high as its
 * wall, a plate let into a floor. Rounding decides which of the two is seen, and it decides again every frame.
 *
 * **What it looks at and what it lets go.** Boxes that stand still and are square to each other, because those are the
 * ones numbers put exactly together. Two that look the same are left alone: nobody can see which is in front. A
 * face turned down is too. `surfaces.mjs` reads the drawn frame and finds the rest, where there is a browser to ask.
 */
import { componentKind } from './componentTable.ts';
import { filled } from './fields.ts';
import type { EntityData, Triple } from './types.ts';
import type { Problem } from './validate.ts';

interface Face {
  readonly id: string;
  readonly look: string;
  /** The rectangle, on the two axes the face lies along. */
  readonly low: readonly [number, number];
  readonly high: readonly [number, number];
}

/** Less than this across and nobody sees it. */
const THIN = 0.01;
const MOVERS = ['character', 'vehicle', 'motion', 'mind', 'pickup'];

interface Stand {
  /** What it is square to: the world, or the nearest thing above it that is turned some other way. */
  readonly frame: string;
  readonly centre: Triple;
  /** Quarter turns from there. */
  readonly turns: number;
  readonly scale: Triple;
}

const square = ([x, y, z]: Triple): boolean => x === 0 && z === 0 && y % 90 === 0;

/** Where a thing stands, measured from the nearest thing it is square to. */
function standing(entities: Readonly<Record<string, EntityData>>, id: string): Stand {
  let [x, y, z]: Triple = [0, 0, 0];
  let turns = 0;
  const scale: [number, number, number] = [1, 1, 1];
  let at: string | undefined = id;
  for (let guard = 0; at !== undefined && guard < 64; guard += 1) {
    const one: EntityData | undefined = entities[at];
    if (one === undefined) break;
    const [sx, sy, sz] = one.scale ?? [1, 1, 1];
    [x, y, z] = [x * sx, y * sy, z * sz];
    /* A scale on something turned under it lies across the other way round. */
    scale[0] *= turns % 2 === 0 ? sx : sz;
    scale[1] *= sy;
    scale[2] *= turns % 2 === 0 ? sz : sx;
    const turn = one.rotation ?? [0, 0, 0];
    /* What is in a hand is wherever the hand is, so only what is in it with it can share a plane. */
    if (!square(turn) || one.components?.['held'] !== undefined)
      return { frame: at, centre: [x, y, z], turns, scale };
    const quarter = (((turn[1] / 90) % 4) + 4) % 4;
    for (let k = 0; k < quarter; k += 1) [x, z] = [z, -x];
    turns += quarter;
    const [px, py, pz] = one.position ?? [0, 0, 0];
    [x, y, z] = [x + px, y + py, z + pz];
    at = one.parent;
  }
  return { frame: '', centre: [x, y, z], turns, scale };
}

const AXES = ['x', 'y', 'z'] as const;

/** Pairs of boxes that share a plane where they meet, each said once. `path` is where the things are in the project. */
export function sharedPlanes(
  entities: Readonly<Record<string, EntityData>>,
  path: readonly (string | number)[],
): Problem[] {
  const kind = componentKind('shape');
  if (kind === undefined) return [];
  const planes = new Map<string, Face[]>();
  for (const [id, one] of Object.entries(entities)) {
    const shape = one.components?.['shape'];
    if (shape === undefined || MOVERS.some((name) => one.components?.[name] !== undefined))
      continue;
    const data = filled(kind, shape);
    if (data['kind'] !== 'box') continue;
    const { frame, centre, turns, scale } = standing(entities, id);
    const size = data['size'] as readonly number[];
    const half = size.map((across, i) => Math.abs((across * (scale[i] ?? 1)) / 2));
    if (turns % 2 !== 0) [half[0], half[2]] = [half[2] ?? 0, half[0] ?? 0];
    const look = JSON.stringify(
      ['color', 'texture', 'tiling', 'roughness', 'metalness', 'glow', 'opacity'].map(
        (name) => data[name],
      ),
    );
    for (const axis of [0, 1, 2])
      for (const side of [1, -1]) {
        if (axis === 1 && side === -1) continue;
        const [a, b] = [(axis + 1) % 3, (axis + 2) % 3];
        const at = (centre[axis] ?? 0) + side * (half[axis] ?? 0);
        const key = `${AXES[axis]} ${side} ${Math.round(at * 2000)} ${frame}`;
        const face: Face = {
          id,
          look,
          low: [(centre[a] ?? 0) - (half[a] ?? 0), (centre[b] ?? 0) - (half[b] ?? 0)],
          high: [(centre[a] ?? 0) + (half[a] ?? 0), (centre[b] ?? 0) + (half[b] ?? 0)],
        };
        const held = planes.get(key);
        if (held === undefined) planes.set(key, [face]);
        else held.push(face);
      }
  }

  const found = new Map<string, Problem>();
  for (const [key, faces] of planes) {
    const [axis, , at, frame] = key.split(' ');
    for (const [i, one] of faces.entries())
      for (const other of faces.slice(i + 1)) {
        const pair = `${one.id} ${other.id}`;
        if (one.look === other.look || found.has(pair)) continue;
        const across = [0, 1].map(
          (k) =>
            Math.min(one.high[k] ?? 0, other.high[k] ?? 0) -
            Math.max(one.low[k] ?? 0, other.low[k] ?? 0),
        );
        if (across.some((much) => much < THIN)) continue;
        const name = (id: string): string => entities[id]?.name ?? id;
        found.set(pair, {
          severity: 'warning',
          message: `${name(other.id)} and ${name(one.id)} (${one.id}) have faces in one plane where they meet, at ${axis} ${Number(at) / 2000}${frame === '' ? '' : ` from ${name(frame ?? '')}`}, and flicker against each other. Move or size one of them by a centimetre or two.`,
          path: [...path, other.id],
        });
      }
  }
  return [...found.values()];
}
