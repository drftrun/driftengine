/**
 * A level looked over from everywhere somebody can stand: what a player would find on the first evening, found before.
 *
 * It asks what an eye asks. From each place a full turn of lines of sight goes out, and what they meet is judged: nothing at all is a hole
 * to the sky, the back of a one-sided face is a wall that is not there. Then what is stood on is held against what is seen, every loose
 * piece against what it should rest on, and every edge of the ground against what lies past it. Each finding has its place, where to stand
 * to see it, and how much of the turn it takes up, so the worst comes first.
 *
 * What it cannot know is what is meant: the rim of a pit is an edge, and a bird floats. Those are named, and left out from then on.
 */
import type { SolidPart } from '@driftengine/assets';
import { type Rays, buildTree, createRays } from '@driftengine/light';
import type { Triple } from '../model/step.ts';

/** A level as triangles, from wherever it comes: a file, or a game that builds its own. */
export interface LevelTriangles {
  readonly positions: Float32Array;
  readonly indices: Uint32Array;
  readonly parts: readonly (Pick<SolidPart, 'name' | 'material'> & {
    readonly bothSides?: boolean;
  })[];
  /** Which part each triangle is of. */
  readonly partOf: Uint16Array;
}
export interface CheckOptions {
  /** Where somebody can stand, their feet. Found over the ground where absent. */
  readonly stand?: readonly Triple[];
  /** How high the eyes are. */
  readonly eyes?: number;
  /** How far behind their head the camera is, in metres: then it is looked from there as well, eight ways, as near as what is solid lets it. */
  readonly camera?: number;
  /** A room all round: a line that goes up and meets nothing is a hole as well. */
  readonly closed?: boolean;
  /** What is bumped into, where that is another mesh than what is seen. */
  readonly solids?: LevelTriangles;
  /** Meshes that throw a shadow and are not drawn. */
  readonly shadows?: readonly { readonly positions: Float32Array }[];
  /** Parts nothing is said of, by name or material, `*` for any letters. */
  readonly leave?: readonly string[];
  /** Lines of sight to a turn: 96 across and as many rows as keep them even. */
  readonly across?: number;
}
export type FoundKind =
  | 'under the ground'
  | 'hole'
  | 'back'
  | 'not solid'
  | 'solid and not there'
  | 'floats'
  | 'edge'
  | 'shadow of nothing'
  | 'another sun';
export interface Found {
  readonly kind: FoundKind;
  /** Whether a player would call it broken, or it is worth a look. */
  readonly isWrong: boolean;
  readonly at: Triple;
  /** Where to stand and see it, eyes and all. */
  readonly from?: Triple;
  readonly part?: string;
  /** How much of what is seen from there, in degrees squared; or how large it is. */
  readonly size: number;
  readonly says: string;
}

const fits = (pattern: string, name: string): boolean =>
  new RegExp(`^${pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replaceAll('*', '.*')}$`, 'i').test(
    name,
  );
const round = (at: readonly number[]): Triple =>
  at.map((x) => Math.round(x * 100) / 100 + 0) as unknown as Triple;

interface Met {
  readonly far: number;
  readonly triangle: number;
  /** Whether it was met from behind. */
  readonly isBack: boolean;
}

/** Lines of sight through triangles: the nearest, and from which side. By the tree light is traced with, since a city has ten million. */
export class Sight {
  private readonly rays: Rays;
  constructor(readonly level: LevelTriangles) {
    this.rays = createRays(buildTree(level.positions, level.indices));
  }

  private once(
    ox: number,
    oy: number,
    oz: number,
    dx: number,
    dy: number,
    dz: number,
    max: number,
  ): Met | null {
    const triangle = this.rays.closest(ox, oy, oz, dx, dy, dz, max);
    return triangle < 0
      ? null
      : { far: this.rays.t, triangle, isBack: this.leans(triangle, dx, dy, dz) > 0 };
  }

  /** How much a triangle looks the way a line goes: more than nought where the line comes from behind it. */
  leans(t: number, dx: number, dy: number, dz: number): number {
    const { positions: p, indices } = this.level;
    const [a, b, c] = [indices[t * 3]! * 3, indices[t * 3 + 1]! * 3, indices[t * 3 + 2]! * 3];
    const [ux, uy, uz] = [p[b]! - p[a]!, p[b + 1]! - p[a + 1]!, p[b + 2]! - p[a + 2]!];
    const [vx, vy, vz] = [p[c]! - p[a]!, p[c + 1]! - p[a + 1]!, p[c + 2]! - p[a + 2]!];
    const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx] as const;
    return (n[0] * dx + n[1] * dy + n[2] * dz) / (Math.hypot(...n) || 1);
  }

  look(
    ox: number,
    oy: number,
    oz: number,
    dx: number,
    dy: number,
    dz: number,
    max: number,
    skip?: (triangle: number) => boolean,
  ): Met | null {
    let gone = 0;
    for (let tries = 0; tries < 24; tries++) {
      const met = this.once(ox + dx * gone, oy + dy * gone, oz + dz * gone, dx, dy, dz, max - gone);
      if (met === null) return null;
      if (skip?.(met.triangle) === true) {
        gone += met.far + 1e-4;
        if (gone >= max) return null;
        continue;
      }
      /* A line that goes into a corner meets what ends there from behind and what stands there from the front, at one distance: the front is
         what is seen. A hair beside it there is only the one. */
      if (met.isBack) {
        const [sx, sy, sz] = Math.abs(dy) < 0.9 ? [dz, 0, -dx] : [1, 0, 0];
        for (const by of [0.0015, -0.0015]) {
          const beside = this.once(
            ox + dx * gone + sx * by,
            oy + dy * gone + sy * by,
            oz + dz * gone + sz * by,
            dx,
            dy,
            dz,
            max - gone,
          );
          if (beside !== null && !beside.isBack && Math.abs(beside.far - met.far) < 0.02)
            return { ...beside, far: beside.far + gone };
        }
      }
      return { ...met, far: met.far + gone };
    }
    return null;
  }

  partAt(triangle: number): LevelTriangles['parts'][number] {
    return this.level.parts[this.level.partOf[triangle]!]!;
  }

  /** Every height somebody could stand at over a place, from the highest down. */
  floorsAt(x: number, z: number, top: number, low: number): number[] {
    const out: number[] = [];
    for (let y = top + 1; out.length < 40;) {
      const met = this.once(x, y, z, 0, -1, 0, y - low + 1);
      if (met === null) break;
      y -= met.far;
      if (
        !met.isBack &&
        this.leans(met.triangle, 0, -1, 0) < -0.6 &&
        (out.length === 0 || out.at(-1)! - y > 0.01)
      )
        out.push(y);
      y -= 1e-3;
    }
    return out;
  }
}

/** Places over the ground a step apart, with room for somebody to stand, and no more than `most` of them. */
export function placesToStand(sight: Sight, most = 300, high = 1.7): Triple[] {
  const { positions } = sight.level;
  const [low, top] = [
    [Infinity, Infinity, Infinity],
    [-Infinity, -Infinity, -Infinity],
  ] as [number[], number[]];
  for (let i = 0; i < positions.length; i++) {
    low[i % 3] = Math.min(low[i % 3]!, positions[i]!);
    top[i % 3] = Math.max(top[i % 3]!, positions[i]!);
  }
  const [wide, deep] = [top[0]! - low[0]!, top[2]! - low[2]!];
  let apart = Math.max(1, Math.sqrt((wide * deep) / (most * 3)));
  for (;;) {
    const out: Triple[] = [];
    for (let x = low[0]! + apart / 2; x < top[0]!; x += apart)
      for (let z = low[2]! + apart / 2; z < top[2]!; z += apart)
        for (const y of sight.floorsAt(x, z, top[1]!, low[1]!)) {
          const over = sight.look(x, y + 0.05, z, 0, 1, 0, high + 0.2);
          /* Under a stone that lies on the ground is no place, and nor is a ledge a hand wide. */
          const isWide = [
            [0.25, 0],
            [-0.25, 0],
            [0, 0.25],
            [0, -0.25],
          ].every(([a, b]) => {
            const below = sight.look(x + a!, y + 0.4, z + b!, 0, -1, 0, 0.8);
            return below !== null && !below.isBack;
          });
          if (over === null && isWide) out.push([x, y, z]);
        }
    if (out.length <= most) return out;
    apart *= 1.25;
  }
}

/** Findings that are one, told once: within so far of each other, of the same kind and the same part. */
function gathered(found: readonly Found[], near: number): Found[] {
  const out: (Found & { count: number })[] = [];
  for (const one of [...found].sort((a, b) => b.size - a.size)) {
    const other = out.find(
      (each) =>
        each.kind === one.kind &&
        each.part === one.part &&
        Math.hypot(...each.at.map((x, c) => x - one.at[c]!)) < near,
    );
    if (other === undefined) out.push({ ...one, count: 1 });
    else {
      other.count += 1;
      (other as { size: number }).size = Math.max(other.size, one.size);
    }
  }
  return out.map(({ count: _count, ...one }) => one);
}

/** More triangles than this are not taken apart into loose pieces and edges, which takes minutes: a city is checked a part at a time for those. */
export const MOST_PIECED = 3_000_000;

export function checkLevel(
  level: LevelTriangles,
  options: CheckOptions = {},
): { readonly found: Found[]; readonly places: number; readonly rays: number } {
  const {
    eyes = 1.6,
    closed = false,
    leave = [],
    across = 96,
    solids,
    shadows = [],
    camera,
  } = options;
  const sight = new Sight(level);
  const solid = solids === undefined ? sight : new Sight(solids);
  const isLeft = ({
    name,
    material,
  }: {
    readonly name: string;
    readonly material: string;
  }): boolean => leave.some((one) => fits(one, name) || fits(one, material));
  const places = options.stand ?? placesToStand(sight);
  const found: Found[] = [];
  let rays = 0;
  const standing: Triple[] = [];
  for (const [x, y, z] of places) {
    const below = sight.look(x, y + 0.5, z, 0, -1, 0, 2.5);
    const above = sight.look(x, y + 0.5, z, 0, 1, 0, 1e5);
    if (below === null || (above !== null && above.isBack && !isTwoSided(sight, above))) {
      found.push({
        kind: 'under the ground',
        isWrong: true,
        at: round([x, y, z]),
        size: 1000,
        says:
          below === null
            ? 'somebody is to stand here and there is nothing under them for two metres'
            : 'somebody is to stand here, and it is inside or under what is drawn',
      });
      continue;
    }
    standing.push([x, y, z]);
  }
  /* A full turn from each, in rows from straight down to the horizon, or to straight up in a room. */
  const step = 360 / across;
  const rows: { readonly pitch: number; readonly count: number }[] = [];
  for (let pitch = -86; pitch < (closed ? 88 : -0.6); pitch += step)
    rows.push({
      pitch,
      count: Math.max(4, Math.round(across * Math.cos((pitch * Math.PI) / 180))),
    });
  const holes: Found[] = [];
  const backs: Found[] = [];
  /** What an eye is met by, all round or only where it looks: `ahead` is that way, in degrees round. */
  const lookFrom = (eye: Triple, ahead: number | null): void => {
    const open: Line[] = [];
    const who = ahead === null ? '' : ' by the camera behind them';
    /* How far each line went, a row after a row: 0 where it met nothing. */
    const fars = rows.map(({ count }) => new Float32Array(count));
    const behind = new Map<string, { count: number; at: Triple; part: string }>();
    for (const [row, { pitch, count }] of rows.entries()) {
      if (ahead !== null && pitch < -CAMERA.down) continue;
      const [flat, dy] = [Math.cos((pitch * Math.PI) / 180), Math.sin((pitch * Math.PI) / 180)];
      for (let i = 0; i < count; i++) {
        const turn = ((i + 0.5) / count) * Math.PI * 2;
        if (
          ahead !== null &&
          Math.abs((((turn * 180) / Math.PI - ahead + 540) % 360) - 180) > CAMERA.wide
        )
          continue;
        const [dx, dz] = [Math.sin(turn) * flat, Math.cos(turn) * flat];
        rays += 1;
        const met = sight.look(eye[0], eye[1], eye[2], dx, dy, dz, 1e5);
        if (met === null) {
          open.push({ round: (turn * 180) / Math.PI, pitch, row, i });
          continue;
        }
        fars[row]![i] = met.far;
        if (!met.isBack || isTwoSided(sight, met)) continue;
        const part = sight.partAt(met.triangle);
        if (isLeft(part)) continue;
        const at: Triple = [eye[0] + dx * met.far, eye[1] + dy * met.far, eye[2] + dz * met.far];
        const key = `${part.name}|${at.map((v) => Math.round(v / 2)).join()}`;
        const known = behind.get(key);
        if (known === undefined) behind.set(key, { count: 1, at, part: part.name });
        else known.count += 1;
      }
    }
    for (const { count, at, part } of behind.values())
      backs.push({
        kind: 'back',
        isWrong: count > 2,
        at: round(at),
        from: round(eye),
        part,
        size: count * step * step,
        says: `the back of "${part}" is what is seen${who}, so there is a hole in it from this side`,
      });
    for (const one of clusters(open, step * 1.8)) {
      /* The opening is where the lines beside it still meet something: its rim, the posts of a door, and not where the sight goes on to. */
      const rim = one.all
        .flatMap(({ row, i }) => [
          ...[-1, 1].map((by) => fars[row]![(i + by + fars[row]!.length) % fars[row]!.length]!),
          ...[-1, 1].flatMap((by) => {
            const other = fars[row + by];
            return other === undefined
              ? []
              : [
                  other[
                    Math.min(
                      other.length - 1,
                      Math.floor(((i + 0.5) / fars[row]!.length) * other.length),
                    )
                  ]!,
                ];
          }),
        ])
        .filter((far) => far > 0)
        .sort((a, b) => a - b);
      const [turn, pitch] = [(one.round * Math.PI) / 180, (one.pitch * Math.PI) / 180];
      const far = rim[Math.floor(rim.length * 0.75)] ?? 30;
      holes.push({
        kind: 'hole',
        isWrong: true,
        at: round([
          eye[0] + Math.sin(turn) * Math.cos(pitch) * far,
          eye[1] + Math.sin(pitch) * far,
          eye[2] + Math.cos(turn) * Math.cos(pitch) * far,
        ]),
        from: round(eye),
        size: one.count * step * step,
        says: `nothing is there ${Math.round(one.round)}° round and ${Math.abs(Math.round(one.pitch))}° ${one.pitch < 0 ? 'down' : 'up'}${ahead === null ? '' : ', seen by the camera behind them'}: the sky comes through`,
      });
    }
  };
  for (const [x, y, z] of standing) {
    const head: Triple = [x, y + eyes, z];
    lookFrom(head, null);
    if (camera === undefined) continue;
    for (let way = 0; way < 8; way++) {
      const eye = behind(solid, head, (way * Math.PI) / 4, camera);
      if (eye !== null) lookFrom(eye, way * 45);
    }
  }
  found.push(...gathered(holes, 2.5), ...gathered(backs, 3));
  if (solids !== undefined) found.push(...differs(sight, solid, standing, isLeft));
  const isSmall = level.indices.length / 3 <= MOST_PIECED;
  if (isSmall) found.push(...loose(sight, isLeft));
  if (isSmall) found.push(...gathered(edges(sight, standing, eyes, isLeft), 2.5));
  found.push(...gathered(shadowsOfNothing(sight, shadows), 2));
  const order: readonly FoundKind[] = [
    'under the ground',
    'not solid',
    'solid and not there',
    'hole',
    'back',
    'floats',
    'edge',
    'shadow of nothing',
  ];
  return {
    found: found.sort(
      (a, b) =>
        Number(b.isWrong) - Number(a.isWrong) ||
        order.indexOf(a.kind) - order.indexOf(b.kind) ||
        b.size - a.size,
    ),
    places: standing.length,
    rays,
  };
}

/** A camera behind somebody: how far over their head it is for each metre behind it, how much it takes in to either side and downward in degrees, and how near it comes to what is solid, in metres. */
const CAMERA = { over: 0.2, wide: 38, down: 45, off: 0.2 };

/** Where the camera is of somebody who looks a way: so far behind their head, or as far as nothing solid is. Nothing where that is in their neck. */
function behind(solid: Sight, head: Triple, turn: number, far: number): Triple | null {
  const long = Math.hypot(1, CAMERA.over);
  const way: Triple = [-Math.sin(turn) / long, CAMERA.over / long, -Math.cos(turn) / long];
  const met = solid.look(...head, ...way, far + CAMERA.off);
  const goes = met === null ? far : met.far - CAMERA.off;
  return goes < 0.3 ? null : (head.map((x, c) => x + way[c]! * goes) as unknown as Triple);
}

const isTwoSided = (sight: Sight, { triangle }: Met): boolean =>
  sight.partAt(triangle).bothSides === true;

interface Line {
  readonly round: number;
  readonly pitch: number;
  readonly row: number;
  readonly i: number;
}
/** Directions that lie beside each other, as one with its middle and all of them. */
function clusters(
  list: readonly Line[],
  near: number,
): {
  readonly round: number;
  readonly pitch: number;
  readonly count: number;
  readonly all: readonly Line[];
}[] {
  const left = new Set(list.map((_, i) => i));
  const out: { round: number; pitch: number; count: number; all: Line[] }[] = [];
  for (const first of left) {
    left.delete(first);
    const group = [first];
    for (let k = 0; k < group.length; k++) {
      const a = list[group[k]!]!;
      for (const other of left) {
        const b = list[other]!;
        const across =
          Math.abs(((a.round - b.round + 540) % 360) - 180) * Math.cos((a.pitch * Math.PI) / 180);
        if (across > near || Math.abs(a.pitch - b.pitch) > near) continue;
        left.delete(other);
        group.push(other);
      }
    }
    /* The one in the middle of them and not the mean, which for a ring is where nothing is wrong. */
    const middle = list[group[Math.floor(group.length / 2)]!]!;
    out.push({
      round: middle.round,
      pitch: middle.pitch,
      count: group.length,
      all: group.map((at) => list[at]!),
    });
  }
  return out;
}

/** Where what is stood on is not what is seen: feet in the ground, or in the air. */
function differs(
  drawn: Sight,
  solid: Sight,
  standing: readonly Triple[],
  isLeft: (part: { readonly name: string; readonly material: string }) => boolean,
): Found[] {
  const out: Found[] = [];
  const look = (x: number, y: number, z: number): void => {
    const [seen, felt] = [drawn, solid].map((sight) => sight.look(x, y + 0.6, z, 0, -1, 0, 3)) as [
      Met | null,
      Met | null,
    ];
    const [a, b] = [seen, felt].map((met) => (met === null ? null : y + 0.6 - met.far)) as [
      number | null,
      number | null,
    ];
    if (a === null && b === null) return;
    if (seen !== null && isLeft(drawn.partAt(seen.triangle))) return;
    if (a !== null && (b === null || a - b > 0.06))
      out.push({
        kind: 'not solid',
        isWrong: true,
        at: round([x, a, z]),
        part: drawn.partAt(seen!.triangle).name,
        size: b === null ? 3 : a - b,
        says:
          b === null
            ? 'ground is drawn here and nothing holds anybody: they fall'
            : `what is stood on lies ${Math.round((a - b) * 100)} cm under what is drawn: feet sink in`,
      });
    else if (b !== null && (a === null || b - a > 0.06))
      out.push({
        kind: 'solid and not there',
        isWrong: true,
        at: round([x, b, z]),
        part: solid.partAt(felt!.triangle).name,
        size: a === null ? 3 : b - a,
        says:
          a === null
            ? 'something holds here that nobody sees'
            : `what is stood on lies ${Math.round((b - a) * 100)} cm over what is drawn: feet are in the air`,
      });
  };
  for (const [x, y, z] of standing)
    for (const [dx, dz] of [
      [0, 0],
      [0.5, 0.2],
      [-0.3, 0.5],
      [0.1, -0.6],
    ] as const)
      look(x + dx, y, z + dz);
  return gathered(out, 1.5);
}

/** Loose pieces that nothing holds: no other piece within three centimetres of any of their corners, and nothing under them. */
function loose(
  sight: Sight,
  isLeft: (part: { readonly name: string; readonly material: string }) => boolean,
): Found[] {
  const { positions: p, indices, partOf } = sight.level;
  const triangles = indices.length / 3;
  const root = Int32Array.from({ length: triangles }, (_, i) => i);
  const find = (i: number): number => {
    let at = i;
    while (root[at] !== at) at = root[at] = root[root[at]!]!;
    return at;
  };
  const seen = new Map<string, number>();
  for (let t = 0; t < triangles; t++)
    for (let k = 0; k < 3; k++) {
      const v = indices[t * 3 + k]! * 3;
      const key = `${partOf[t]}|${Math.round(p[v]! * 1000)},${Math.round(p[v + 1]! * 1000)},${Math.round(p[v + 2]! * 1000)}`;
      const other = seen.get(key);
      if (other === undefined) seen.set(key, t);
      else root[find(t)] = find(other);
    }
  const groups = new Map<number, number[]>();
  for (let t = 0; t < triangles; t++)
    (groups.get(find(t)) ?? groups.set(find(t), []).get(find(t))!).push(t);
  if (groups.size < 2) return [];
  const out: Found[] = [];
  const ways: readonly Triple[] = [
    [0, -1, 0],
    [1, 0, 0],
    [-1, 0, 0],
    [0, 0, 1],
    [0, 0, -1],
    [0, 1, 0],
  ];
  for (const [own, list] of groups) {
    const part = sight.level.parts[partOf[own]!]!;
    if (isLeft(part)) continue;
    const corners = [
      ...new Set(list.flatMap((t) => [indices[t * 3]!, indices[t * 3 + 1]!, indices[t * 3 + 2]!])),
    ];
    const [low, high] = [
      [Infinity, Infinity, Infinity],
      [-Infinity, -Infinity, -Infinity],
    ] as [number[], number[]];
    for (const v of corners)
      for (let c = 0; c < 3; c++) {
        low[c] = Math.min(low[c]!, p[v * 3 + c]!);
        high[c] = Math.max(high[c]!, p[v * 3 + c]!);
      }
    const size = Math.hypot(...high.map((x, c) => x - low[c]!));
    if (size < 0.03) continue;
    const isOther = (t: number): boolean => find(t) === own;
    /* From a hand's breadth inside it outwards, so that one which goes into another touches it as well. */
    const held = (v: number): boolean =>
      ways.some(
        ([dx, dy, dz]) =>
          sight.look(
            p[v * 3]! - dx * 0.02,
            p[v * 3 + 1]! - dy * 0.02,
            p[v * 3 + 2]! - dz * 0.02,
            dx,
            dy,
            dz,
            0.05,
            isOther,
          ) !== null,
      );
    const lowest = [...corners].sort((a, b) => p[a * 3 + 1]! - p[b * 3 + 1]!);
    const tried = [
      ...lowest.slice(0, 40),
      ...corners.filter((_, i) => i % Math.max(1, Math.floor(corners.length / 80)) === 0),
    ];
    if (tried.some(held)) continue;
    const middle = low.map((x, c) => (x + high[c]!) / 2) as unknown as Triple;
    const under = sight.look(middle[0], low[1]!, middle[2], 0, -1, 0, 1e4, isOther);
    out.push({
      kind: 'floats',
      isWrong: under !== null && under.far < 1.5,
      at: round([middle[0], low[1]!, middle[2]]),
      part: part.name,
      size,
      says: `a piece of "${part.name}" ${size.toFixed(2)} m large touches nothing${under === null ? '' : `, and hangs ${under.far < 1 ? `${Math.round(under.far * 100)} cm` : `${under.far.toFixed(1)} m`} over what is under it`}`,
    });
  }
  return gathered(out, 0.5);
}

/** Edges where a sheet ends and nothing goes on past it, that somebody can see from above. */
function edges(
  sight: Sight,
  standing: readonly Triple[],
  eyes: number,
  isLeft: (part: { readonly name: string; readonly material: string }) => boolean,
): Found[] {
  const { positions: p, indices, partOf } = sight.level;
  const open = new Map<
    string,
    { readonly a: number; readonly b: number; readonly c: number; readonly t: number }
  >();
  const key = (v: number): string =>
    `${Math.round(p[v * 3]! * 1000)},${Math.round(p[v * 3 + 1]! * 1000)},${Math.round(p[v * 3 + 2]! * 1000)}`;
  for (let t = 0; t < indices.length / 3; t++)
    for (let k = 0; k < 3; k++) {
      const [a, b, c] = [
        indices[t * 3 + k]!,
        indices[t * 3 + ((k + 1) % 3)]!,
        indices[t * 3 + ((k + 2) % 3)]!,
      ];
      const [from, to] = [key(a), key(b)];
      if (from === to) continue;
      const name = from < to ? `${from}|${to}` : `${to}|${from}`;
      if (open.has(name)) open.delete(name);
      else open.set(name, { a, b, c, t });
    }
  const out: Found[] = [];
  for (const { a, b, c, t } of open.values()) {
    const part = sight.level.parts[partOf[t]!]!;
    if (isLeft(part)) continue;
    const [A, B, C] = [a, b, c].map((v) => [p[v * 3]!, p[v * 3 + 1]!, p[v * 3 + 2]!] as const) as [
      Triple,
      Triple,
      Triple,
    ];
    const n = [
      (B[1] - A[1]) * (C[2] - A[2]) - (B[2] - A[2]) * (C[1] - A[1]),
      (B[2] - A[2]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[2] - A[2]),
      (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]),
    ];
    const area = Math.hypot(...n);
    /* What is stood on, and what lies nearly so: the open foot of a wall stands in the ground and nobody sees it. */
    if (area === 0 || n[1]! / area < 0.5) continue;
    const middle = A.map((x, k) => (x + B[k]!) / 2) as unknown as Triple;
    const long = Math.hypot(B[0] - A[0], B[2] - A[2]);
    if (long < 0.02) continue;
    let [ox, oz] = [(B[2] - A[2]) / long, -(B[0] - A[0]) / long];
    if (ox * (C[0] - middle[0]) + oz * (C[2] - middle[2]) > 0) [ox, oz] = [-ox, -oz];
    /* Another sheet or a stone goes on here: a seam, and no edge. */
    const past = sight.look(
      middle[0] + ox * 0.1,
      middle[1] + 0.45,
      middle[2] + oz * 0.1,
      0,
      -1,
      0,
      1.45,
    );
    if (past !== null) continue;
    const near = standing.find(
      ([x, y, z]) =>
        Math.hypot(x - middle[0], z - middle[2]) < 25 &&
        Math.abs(y - middle[1]) < 6 &&
        sees(sight, [x, y + eyes, z], [middle[0], middle[1] + 0.02, middle[2]]),
    );
    if (near === undefined) continue;
    /* Whoever looks just past it sees what goes on there: the back of a groove between two stones, a step down. Only where that is far, or nothing, does it end. */
    const eye: Triple = [near[0], near[1] + eyes, near[2]];
    const toward = [middle[0] + ox * 0.015, middle[1], middle[2] + oz * 0.015].map(
      (x, c) => x - eye[c]!,
    ) as unknown as Triple;
    const far = Math.hypot(...toward);
    const beyond = sight.look(...eye, toward[0] / far, toward[1] / far, toward[2] / far, far + 0.5);
    if (beyond !== null) continue;
    out.push({
      kind: 'edge',
      isWrong: false,
      at: round(middle),
      from: round([near[0], near[1] + eyes, near[2]]),
      part: part.name,
      size: long,
      says: `"${part.name}" ends here and nothing goes on past it: the end of the world, or the rim of a pit`,
    });
  }
  return out;
}
function sees(sight: Sight, eye: Triple, at: Triple): boolean {
  const d = at.map((x, c) => x - eye[c]!) as unknown as Triple;
  const far = Math.hypot(...d);
  const met = sight.look(...eye, d[0] / far, d[1] / far, d[2] / far, far);
  /* It is looked at from 2 cm over it, so nothing of its own is in the way: what is met before is before it, were it a centimetre, as a stone's face is before the back of its rounded edge. */
  return met === null || met.far > far - 0.005;
}

function shadowsOfNothing(
  sight: Sight,
  shadows: readonly { readonly positions: Float32Array }[],
): Found[] {
  const out: Found[] = [];
  const ways: readonly Triple[] = [
    [1, 0, 0],
    [-1, 0, 0],
    [0, 1, 0],
    [0, -1, 0],
    [0, 0, 1],
    [0, 0, -1],
  ];
  shadows.forEach(({ positions: p }, i) => {
    const step = Math.max(1, Math.floor(p.length / 3 / 600));
    for (let v = 0; v < p.length / 3; v += step) {
      const at = [p[v * 3]!, p[v * 3 + 1]!, p[v * 3 + 2]!] as const;
      const near = Math.min(...ways.map((way) => sight.look(...at, ...way, 1)?.far ?? Infinity));
      if (near > 0.6)
        out.push({
          kind: 'shadow of nothing',
          isWrong: false,
          at: round(at),
          part: `shadow ${i}`,
          size: near === Infinity ? 1 : near,
          says: 'something throws a shadow here that is not drawn, and nothing drawn is near it',
        });
    }
  });
  return out;
}
