/**
 * The way round what is in the way: a mind that finds its way walks to the next corner of a path over the ground it can
 * stand on, rather than straight at what it wants and into the wall between.
 *
 * The ground is made once, before the first step of a run that has such a mind in it or a spawner that makes one, from the
 * scene's fixed solid bodies round where those minds live: it takes a phone a third of a second, which is nothing while a
 * scene opens and a frozen game when a guard first sees somebody. Where a rule or a script makes the first of them, nobody
 * knows beforehand where, and it is made when that one asks. It is voxelised for somebody of ordinary size: a metre and
 * eighty tall, forty centimetres across, stepping up forty-five.
 * Made in the run, so it is the same on every computer and in a game played again. What it gives up is change: a wall a
 * rule moves later, or one made after the start, is not in it, and a mind meets it as it met every wall before.
 */
import {
  NavMeshQuery,
  buildContours,
  buildPolyMesh,
  buildRegions,
  voxeliseWalkable,
} from '@driftengine/nav';
import { BODY_STATIC } from '@driftengine/physics';
import type { ConvexShape, PhysicsWorld } from '@driftengine/physics';
import { componentKind } from '../project/componentTable.ts';
import { filled } from '../project/fields.ts';
import type { Kind } from '../project/fields.ts';
import type { ProjectData } from '../project/types.ts';
import type { Play } from './play.ts';
import { SOLID } from './solids.ts';
import type { Thing } from './thing.ts';

/** How far round a mind's home its ground is made. */
const REACH = 60;

/** The ground of a run, made once: null where there was nothing to make it from. */
const grounds = new WeakMap<Play, NavMeshQuery | null>();

/** A mind's path: its corners, how many, where it was going and when it was worked out. */
interface Path {
  readonly corners: Float64Array;
  count: number;
  next: number;
  goalX: number;
  goalZ: number;
  age: number;
}

/**
 * Where a mind should walk to now on its way to a place: the next corner of its path, or the place itself where there is
 * no ground to find a way over. Writes into `out`.
 */
export function wayTo(
  play: Play,
  thing: Thing,
  goalX: number,
  goalZ: number,
  dt: number,
  out: [number, number],
): void {
  out[0] = goalX;
  out[1] = goalZ;
  const ground = groundOf(play);
  if (ground === null) return;
  const path = thing.remember<Path>('path', () => ({
    corners: new Float64Array(256),
    count: 0,
    next: 0,
    goalX: Number.NaN,
    goalZ: Number.NaN,
    age: 0,
  }));
  path.age += dt;
  /* Worked out again when what it wants has moved a metre, or every second for the way being blocked by one of its kind. */
  if (Math.hypot(goalX - path.goalX, goalZ - path.goalZ) > 1 || path.age > 1) {
    path.count = ground.findPath(thing.x, thing.z, goalX, goalZ, 2, path.corners);
    path.next = 1;
    path.goalX = goalX;
    path.goalZ = goalZ;
    path.age = 0;
  }
  /* The first corner it has not reached: half a metre is reached. */
  while (
    path.next < path.count &&
    Math.hypot(
      (path.corners[path.next * 2] as number) - thing.x,
      (path.corners[path.next * 2 + 1] as number) - thing.z,
    ) < 0.5
  )
    path.next += 1;
  if (path.next < path.count) {
    out[0] = path.corners[path.next * 2] as number;
    out[1] = path.corners[path.next * 2 + 1] as number;
  }
}

/**
 * Make the ground of a run now, where it has a mind that finds its way. A run does this at its first step by itself; whoever
 * opens one does it sooner, while something is in front of the picture, and the run goes the same.
 */
export function prepareWays(play: Play): void {
  if (homesOf(play).length > 0) groundOf(play);
}

/** Whether the ground of a run has been made. */
export const groundKnown = (play: Play): boolean => grounds.has(play);

function groundOf(play: Play): NavMeshQuery | null {
  const known = grounds.get(play);
  if (known !== undefined) return known;
  const made = build(play);
  grounds.set(play, made);
  return made;
}

/** A place minds that find their way live about: its middle, and how far it goes to either side. */
type Home = readonly [x: number, z: number, wide: number, deep: number];

/** Where the minds of a run that find their way are, and where those its spawners make will be. */
function homesOf(play: Play): Home[] {
  const homes = play
    .having('mind')
    .filter((one) => one.on('mind', 'findsWay'))
    .map((one): Home => [one.x, one.z, 0, 0]);
  for (const one of play.having('spawner')) {
    if (!findsWayIn(play.project, one.text('spawner', 'prefab'))) continue;
    const [wide, , deep] = one.triple('spawner', 'area');
    homes.push([one.x, one.z, Math.abs(wide) / 2, Math.abs(deep) / 2]);
  }
  return homes;
}

/** Whether a prefab, or one inside it, has a mind that finds its way. */
function findsWayIn(project: ProjectData, prefab: string, seen = new Set<string>()): boolean {
  if (seen.has(prefab)) return false;
  seen.add(prefab);
  return Object.values(project.prefabs[prefab]?.entities ?? {}).some(({ components = {} }) => {
    const mind = components['mind'];
    if (mind !== undefined && filled(componentKind('mind') as Kind, mind)['findsWay'] === true)
      return true;
    const inner = components['prefab']?.['prefab'];
    return typeof inner === 'string' && findsWayIn(project, inner, seen);
  });
}

function build(play: Play): NavMeshQuery | null {
  const homes = homesOf(play);
  if (homes.length === 0) return null;
  let [x0, z0, x1, z1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, z, wide, deep] of homes) {
    x0 = Math.min(x0, x - wide - REACH);
    z0 = Math.min(z0, z - deep - REACH);
    x1 = Math.max(x1, x + wide + REACH);
    z1 = Math.max(z1, z + deep + REACH);
  }
  const positions: number[] = [];
  const indices: number[] = [];
  const { world } = play.solids;
  for (let body = 0; body < world.bodies.count; body += 1) {
    if (world.bodies.type[body] !== BODY_STATIC || world.bodies.layer[body] !== SOLID) continue;
    const parts = world.bodies.shapes[body] ?? [world.bodies.shape[body]];
    for (const shape of parts)
      if (shape !== undefined) triangles(world, body, shape, positions, indices, [x0, z0, x1, z1]);
  }
  if (indices.length === 0) return null;
  try {
    const field = voxeliseWalkable(
      { positions: new Float32Array(positions), indices: new Uint32Array(indices) },
      {
        cellSize: 0.3,
        cellHeight: 0.2,
        maxSlope: 45,
        agentHeight: 1.8,
        agentRadius: 0.4,
        maxStep: 2,
      },
    );
    const regions = buildRegions(field, { minRegionSpans: 20, maxStep: 2 });
    return new NavMeshQuery(buildPolyMesh(buildContours(field, regions, 1.3), 6, field));
  } catch {
    /* Ground that cannot be made into a way is no way: minds walk straight, as they always did. */
    return null;
  }
}

/** A shape's faces, or its triangles, in the world, where they come within the bounds asked for. */
function triangles(
  world: PhysicsWorld,
  body: number,
  shape: ConvexShape,
  positions: number[],
  indices: number[],
  [x0, z0, x1, z1]: readonly number[],
): void {
  const b = world.bodies;
  const place = (x: number, y: number, z: number): [number, number, number] => {
    const qx = b.rotX[body] as number;
    const qy = b.rotY[body] as number;
    const qz = b.rotZ[body] as number;
    const qw = b.rotW[body] as number;
    const cx = qy * z - qz * y;
    const cy = qz * x - qx * z;
    const cz = qx * y - qy * x;
    return [
      (b.posX[body] as number) + x + 2 * (qw * cx + (qy * cz - qz * cy)),
      (b.posY[body] as number) + y + 2 * (qw * cy + (qz * cx - qx * cz)),
      (b.posZ[body] as number) + z + 2 * (qw * cz + (qx * cy - qy * cx)),
    ];
  };
  const add = (a: number[], c: number[], d: number[]): void => {
    const xs = [a[0] as number, c[0] as number, d[0] as number];
    const zs = [a[2] as number, c[2] as number, d[2] as number];
    if (
      Math.max(...xs) < x0 ||
      Math.min(...xs) > x1 ||
      Math.max(...zs) < z0 ||
      Math.min(...zs) > z1
    )
      return;
    const at = positions.length / 3;
    positions.push(...a, ...c, ...d);
    indices.push(at, at + 1, at + 2);
  };
  const mesh = shape.triangles;
  if (mesh !== undefined) {
    const v = mesh.positions;
    for (let t = 0; t < mesh.triangleCount; t += 1) {
      const corner = (k: number): number[] => {
        const i = mesh.indices[t * 3 + k] as number;
        return place(v[i * 3] as number, v[i * 3 + 1] as number, v[i * 3 + 2] as number);
      };
      add(corner(0), corner(1), corner(2));
    }
    return;
  }
  const v = shape.vertices;
  const start = shape.faceVertexStart;
  const loop = shape.faceVertexIndices;
  const point = (i: number): number[] =>
    place(v[i * 3] as number, v[i * 3 + 1] as number, v[i * 3 + 2] as number);
  if (start.length > 1) {
    /* Each face a fan from its first corner. */
    for (let f = 0; f + 1 < start.length; f += 1) {
      const from = start[f] as number;
      const to = start[f + 1] as number;
      const first = point(loop[from] as number);
      for (let k = from + 1; k + 1 < to; k += 1)
        add(first, point(loop[k] as number), point(loop[k + 1] as number));
    }
    return;
  }
  /* A sphere, a capsule or a cylinder: the box round its points and rounding, which is what it blocks. */
  let [lx, ly, lz, hx, hy, hz] = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  for (let i = 0; i < v.length; i += 3) {
    lx = Math.min(lx, v[i] as number);
    ly = Math.min(ly, v[i + 1] as number);
    lz = Math.min(lz, v[i + 2] as number);
    hx = Math.max(hx, v[i] as number);
    hy = Math.max(hy, v[i + 1] as number);
    hz = Math.max(hz, v[i + 2] as number);
  }
  const r = shape.radius + shape.sideRadius;
  const corners = [0, 1, 2, 3, 4, 5, 6, 7].map((c) =>
    place(c & 1 ? hx + r : lx - r, c & 2 ? hy + r : ly - r, c & 4 ? hz + r : lz - r),
  );
  for (const [a, c, d] of BOX)
    add(corners[a] as number[], corners[c] as number[], corners[d] as number[]);
}

/** A box's twelve triangles, by its corners numbered x, then y, then z. */
const BOX: readonly (readonly [number, number, number])[] = [
  [0, 2, 1],
  [1, 2, 3],
  [4, 5, 6],
  [5, 7, 6],
  [0, 1, 4],
  [1, 5, 4],
  [2, 6, 3],
  [3, 6, 7],
  [0, 4, 2],
  [2, 4, 6],
  [1, 3, 5],
  [3, 7, 5],
];
