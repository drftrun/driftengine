/**
 * A level out of plain boxes: say where the rooms are, what stands in them and what goes through, and in what they are dressed, and get walls, floors and ceilings of laid stone, brick, tile or board with their edges broken and their
 * corners closed, together with the few boxes that are bumped into and the plain solid that throws the shadow. All three come from the same boxes, so a wall is never where it is not seen.
 *
 * ```ts
 * const level = buildLevel(
 *   [
 *     { as: 'room', min: [0, 0, 0], max: [8, 3, 6] },
 *     { as: 'opening', min: [3, 0, -0.5], max: [4.2, 2.2, 0.1] },
 *   ],
 *   { walls: { laid: 'blocks', size: [0.6, 0.3] }, floors: { laid: 'tiles', size: [0.5, 0.5] } },
 * );
 * ```
 *
 * **What it gives up is triangles**: ten to a stone, some thirty thousand for the walls of a large room in small brick. A wall nobody comes near is `laid: 'plain'` with a pattern of `surfacePattern` on it, which looks the same from ten
 * metres. What would make it wrong is a wall that stands at an angle: this is for places built on a grid.
 *
 * Coordinates for a picture are in metres. Made at load or bake time, never in a frame.
 */
import type { MeshData } from '../../render/mesh.ts';
import { solidBoxBoolean } from '../boxCsg.ts';
import type { BoxOperation } from '../boxCsg.ts';
import type { Solid } from '../solid.ts';
import { layBlocks, plainFace } from './laidBlocks.ts';
import type { Face, LaidStyle } from './laidBlocks.ts';
import { levelBoxes, levelCells } from './levelCells.ts';
import type { LevelCells, LevelVolume } from './levelCells.ts';
import { LevelSurface } from './levelSurface.ts';

/** What a wall, a floor or a ceiling is made of. All of it has a usual value. */
export interface LevelDressing {
  /** `blocks` in courses, each moved half along; `tiles` in a grid; `boards` as they came; or nothing laid. */
  readonly laid?: 'blocks' | 'tiles' | 'boards' | 'plain';
  readonly size?: readonly [length: number, height: number];
  /** Metres between two of them, and how much lower it is there. */
  readonly joint?: number;
  readonly depth?: number;
  /** Metres of the edge that are broken off. */
  readonly edge?: number;
  /** Metres one stands before or behind the next. */
  readonly uneven?: number;
  /** 0 is new, 1 a hundred years old. */
  readonly worn?: number;
  readonly colour?: readonly [number, number, number];
  readonly jointColour?: readonly [number, number, number];
  /** How far one's colour is from the next: 0.12 where absent. */
  readonly vary?: number;
  /** Courses run along z, for a floor or a ceiling. */
  readonly isTurned?: boolean;
}
/** What the walls, the floors and the ceilings of a room are laid in. */
export interface LevelStyle {
  readonly walls?: LevelDressing;
  readonly floors?: LevelDressing;
  readonly ceilings?: LevelDressing;
}
/** How its walls, floors and ceilings are dressed. */
export interface LevelOptions {
  /** Other styles, by the name a volume says. */
  readonly styles?: Readonly<Record<string, LevelStyle>>;
  /** How thick a wall, a floor and a ceiling round a room are, in metres: 0.3 where absent. */
  readonly thickness?: number;
  /** What is seen from outside: dressed as the rest, `plain` where absent, or not there at all for a level nobody leaves. */
  readonly outside?: 'dressed' | 'plain' | 'none';
  readonly seed?: number;
}

/** What a mesh of a level is a part of. */
export type LevelPart = 'walls' | 'floors' | 'ceilings';
/** One of its meshes, and what it is a part of. */
export interface LevelMesh {
  readonly part: LevelPart;
  /** The style it is in, or an empty name for the one every volume has that says none. */
  readonly style: string;
  readonly mesh: MeshData;
}
/** A level made: what is seen, what is bumped into and what throws the shadow. */
export interface Level {
  /** What is seen: a mesh for each material it needs. */
  readonly meshes: readonly LevelMesh[];
  /** What is bumped into: boxes, `[x0, y0, z0, x1, y1, z1]`. */
  readonly boxes: readonly BoxOperation['box'][];
  /** What throws the shadow, and what light is baked against: the same without its stones. */
  readonly solid: Solid;
  /** How high the floor is that somebody would come down on from a height; null where there is none, and `Infinity` where that height is inside something solid. */
  floorAt(x: number, z: number, from?: number): number | null;
}

const PARTS: readonly LevelPart[] = ['walls', 'floors', 'ceilings'];
const USUAL: Readonly<Record<LevelPart, readonly [number, number, number]>> = {
  walls: [0.42, 0.39, 0.35],
  floors: [0.3, 0.28, 0.26],
  ceilings: [0.5, 0.48, 0.45],
};

/** One dressing with everything said, or null for a face with nothing laid on it. */
function dressed(
  part: LevelPart,
  given: LevelDressing | undefined,
  leastGap: number,
): { readonly laid: LaidStyle | null; readonly colour: LaidStyle['colour'] } {
  const {
    laid = 'plain',
    colour = USUAL[part],
    worn = 0,
    vary = 0.12,
    uneven = 0,
    isTurned = false,
  } = given ?? {};
  if (laid === 'plain') return { laid: null, colour };
  const { size = laid === 'boards' ? [1.8, 0.14] : laid === 'tiles' ? [0.4, 0.4] : [0.4, 0.2] } =
    given ?? {};
  const small = Math.min(size[0], size[1]);
  /* No wider than the thinnest thing in the level can bear on both its sides. */
  const edge = Math.min(given?.edge ?? small * (0.03 + worn * 0.06), small * 0.2, leastGap / 3);
  const joint = Math.min(given?.joint ?? small * 0.04, small * 0.3, leastGap / 4);
  const depth = Math.max(given?.depth ?? edge * 1.2, edge * 0.6);
  const jointColour =
    given?.jointColour ?? (colour.map((c) => c * 0.4) as unknown as LaidStyle['colour']);
  return {
    colour,
    laid: {
      size,
      joint,
      depth,
      edge,
      uneven,
      worn,
      colour,
      jointColour,
      vary,
      isTurned,
      bond: laid === 'blocks' ? 0.5 : laid === 'tiles' ? 0 : 'random',
    },
  };
}

/** Make a level out of boxes. */
export function buildLevel(
  volumes: readonly LevelVolume[],
  style: LevelStyle = {},
  { styles = {}, thickness = 0.3, outside = 'plain', seed = 1 }: LevelOptions = {},
): Level {
  const cells = levelCells(volumes, thickness);
  const names = ['', ...Object.keys(styles)];
  for (const { style: said } of volumes)
    if (said !== undefined && !names.includes(said))
      throw new Error(
        `buildLevel: a volume is in the style "${said}", and there are ${names.slice(1).join(', ') || 'none'}`,
      );
  let leastGap = Infinity;
  for (const axis of cells.axes)
    for (let i = 1; i < axis.length; i += 1)
      leastGap = Math.min(leastGap, (axis[i] as number) - (axis[i - 1] as number));
  /* By three to a style, walls then floors then ceilings; and the last three are what is outside and plain. */
  const all = [
    ...names.map((name) => (name === '' ? style : (styles[name] as LevelStyle))),
    {} as LevelStyle,
  ].flatMap((one) => PARTS.map((part) => dressed(part, one[part], leastGap)));
  const PLAIN = names.length * 3;
  const behind = Math.max(0.01, ...all.map(({ laid }) => (laid?.depth ?? 0) * 1.05));

  const [nx, ny] = cells.counts;
  const cell = (at: readonly number[]): number =>
    at.some((one, a) => one < 0 || one >= (cells.counts[a] as number))
      ? -1
      : ((at[2] as number) * ny + (at[1] as number)) * nx + (at[0] as number);
  /** Which dressing the face of a solid cell has that looks along an axis, or -1 where there is none to see. */
  const faceOf = (at: readonly number[], axis: number, sign: number): number => {
    const own = cell(at);
    if (own < 0 || cells.solid[own] !== 1) return -1;
    const before = [...at];
    before[axis] = (before[axis] as number) + sign;
    const front = cell(before);
    if (front >= 0 && cells.solid[front] === 1) return -1;
    const part = axis !== 1 ? 0 : sign > 0 ? 1 : 2;
    const ownStyle = volumes[cells.of[own] as number]?.style;
    if (ownStyle !== undefined) return names.indexOf(ownStyle) * 3 + part;
    const room = front < 0 ? undefined : volumes[cells.of[front] as number];
    if (room === undefined && outside !== 'dressed') return outside === 'none' ? -1 : PLAIN + part;
    return names.indexOf(room?.style ?? '') * 3 + part;
  };

  const surfaces = all.map(() => new LevelSurface());
  for (const axis of [0, 1, 2] as const)
    for (const sign of [1, -1] as const)
      for (let plane = 0; plane < (cells.axes[axis] as readonly number[]).length; plane += 1) {
        const along = sign > 0 ? plane - 1 : plane;
        for (let mine = 0; mine < all.length; mine += 1) {
          const { laid, colour } = all[mine] as (typeof all)[number];
          const [u, v] =
            axis !== 1
              ? ([axis === 0 ? 2 : 0, 1] as const)
              : laid?.isTurned === true
                ? ([2, 0] as const)
                : ([0, 2] as const);
          const place = (iu: number, iv: number): number[] => {
            const at = [0, 0, 0];
            at[axis] = along;
            at[u] = iu;
            at[v] = iv;
            return at;
          };
          const face: Face = {
            cells,
            axis,
            sign,
            plane,
            u,
            v,
            mine,
            behind,
            style: styles2d(cells, u, v, (iu, iv) => faceOf(place(iu, iv), axis, sign)),
            round: (iu, iv, du, dv) => faceOf(place(iu, iv), du === 0 ? v : u, du + dv),
          };
          const into = surfaces[mine] as LevelSurface;
          if (laid === null) plainFace(face, colour, into);
          else layBlocks(face, laid, seed, into);
        }
      }
  const meshes = surfaces.flatMap((surface, i): LevelMesh[] =>
    surface.count === 0
      ? []
      : [
          {
            part: PARTS[i % 3] as LevelPart,
            style: names[Math.floor(i / 3)] ?? 'outside',
            mesh: surface.finish(),
          },
        ],
  );
  const boxes = levelBoxes(cells);
  const floorAt = (x: number, z: number, from = Infinity): number | null => {
    let high = -Infinity;
    for (const [x0, y0, z0, x1, y1, z1] of boxes) {
      if (x < x0 || x > x1 || z < z0 || z > z1) continue;
      if (from > y0 && from < y1) return Infinity;
      if (y1 > high && y1 <= from) high = y1;
    }
    return high === -Infinity ? null : high;
  };
  return { meshes, boxes, solid: solidBoxBoolean(cells.operations), floorAt };
}

/** The styles of a plane's cells, worked out once: a stone asks its neighbours a few times each. */
function styles2d(
  { counts }: LevelCells,
  u: number,
  v: number,
  of: (iu: number, iv: number) => number,
): Face['style'] {
  const [wide, high] = [counts[u] as number, counts[v] as number];
  const known = new Int16Array(wide * high);
  for (let b = 0; b < high; b += 1)
    for (let a = 0; a < wide; a += 1) known[b * wide + a] = of(a, b);
  return (a, b) =>
    a < 0 || b < 0 || a >= wide || b >= high ? -1 : (known[b * wide + a] as number);
}
