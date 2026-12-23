/**
 * What of a world is near a garment, as what cloth is kept out of: `SkinnedCloth.setObstacles` takes it once a frame.
 *
 * **A box, a ball and a capsule are what they are, and a post is a capsule that ends where it does.** A mesh has no inside to be put out of, a
 * disc is no ball, and a hull has more sides than a solver on the device is told of, so those are felt for: where lines out from the garment meet one, there is a slab
 * turned as it is there. What that gives up: cloth is kept off a hull or a mesh beside it and under it, and not off a corner that no line met.
 *
 * Allocation-free but for its first use: whoever draws a frame keeps one and fills it again.
 */
import { BODY_SENSOR } from './bodies.ts';
import { placeCollider } from './clothPose.ts';
import { createRayHit } from './query.ts';
import type { QueryFilter } from './query.ts';
import { sphereShape } from './shape.ts';
import type { ConvexShape } from './shape.ts';
import type { ClothCollider, ClothObstacle } from './skinnedClothSetup.ts';
import type { PhysicsWorld } from './world.ts';

/** One place of the list, written over in every frame. */
interface Place {
  id: number;
  far: number;
  radius: number;
  radius2: number;
  length: number;
  box: Float32Array | undefined;
  /** A limb's own, where it was told; what is found in a world has the garment's. */
  friction: number | undefined;
  isAside: boolean;
  readonly halves: Float32Array;
  readonly frame: Float32Array;
}

/** So many bodies are looked at, whatever there is. */
const LOOKED_AT = 64;
/** What one body has room for in names: its parts, and the slabs of a mesh after them. */
const NAMES = 256;
const SLABS = 128;
/** A slab is so wide and high to either side at the most and at the least, by how far off it is, since lines part as they go; and so deep. */
const WIDEST = 0.35;
const NARROWEST = 0.1;
const PARTS = 0.45;
const DEEP = 0.15;
/** Lines out from a garment: so many round its middle, as many round it lower down by this share of the reach, and one down. */
const ROUND = 8;
const LOWER = 0.35;

/** What is near a garment in this frame, found in a world and among people, in the order of how near it is. See the header. */
export class ClothObstacles {
  /** What was found, the nearest first. Only the first `count` are of this frame. */
  readonly list: readonly ClothObstacle[];
  count = 0;
  private readonly places: Place[];
  /** What is being looked at, before it is known to be near enough for a place. */
  private spare: Place = placeOf();
  private readonly ends = new Float32Array(6);
  private readonly turn = new Float32Array(4);
  private readonly scratch = new Float32Array(32);
  private readonly bodies = new Int32Array(LOOKED_AT);
  private readonly hit = createRayHit();
  private readonly pose = { x: 0, y: 0, z: 0, qx: 0, qy: 0, qz: 0, qw: 1 };
  private ball: ConvexShape = sphereShape(1);
  private reach = 1;

  constructor(most: number) {
    this.places = Array.from({ length: most }, placeOf);
    this.list = this.places as unknown as readonly ClothObstacle[];
  }

  /** Forget what was found, for who has other people round them and no world: `gather` begins with it. */
  clear(): void {
    this.count = 0;
    for (const place of this.places) place.far = Infinity;
  }

  /** Find what is within `reach` of a place, the nearest where there is more than there is room for. How many there are. */
  gather(
    world: PhysicsWorld,
    x: number,
    y: number,
    z: number,
    reach: number,
    filter?: QueryFilter,
  ): number {
    this.clear();
    if (reach !== this.reach) {
      this.ball = sphereShape(reach);
      this.reach = reach;
    }
    this.pose.x = x;
    this.pose.y = y;
    this.pose.z = z;
    const found = world.overlap(this.ball, this.pose, this.bodies, filter);
    const { bodies } = world;
    let isFelt = false;
    for (let i = 0; i < found; i++) {
      const body = this.bodies[i] as number;
      if (((bodies.flags[body] as number) & BODY_SENSOR) !== 0) continue;
      const parts = bodies.shapes[body];
      const count = parts?.length ?? 1;
      for (let p = 0; p < count; p++) {
        const shape = parts === undefined ? bodies.shape[body] : parts[p];
        if (shape === undefined || shape === null) continue;
        if (isPlain(shape)) this.take(world, body, p, shape, x, y, z, reach);
        else isFelt = true;
      }
    }
    if (isFelt) this.feel(world, x, y, z, reach, filter);
    return this.count;
  }

  /**
   * Somebody else, by what their own cloth is kept out of or anything like it: capsules and balls on their joints, posed as `setPose` is told. Added
   * to what `gather` found, whatever is within `reach`, each known by `id` and its place in the list from there, with the `friction` and `isAside` it
   * was given. How many there are now.
   */
  addRig(
    colliders: readonly ClothCollider[],
    globals: Float32Array,
    model: Float32Array,
    id: number,
    x: number,
    y: number,
    z: number,
    reach: number,
  ): number {
    const { ends } = this;
    for (let k = 0; k < colliders.length; k++) {
      const one = colliders[k] as ClothCollider;
      if (one.plane === true || one.box !== undefined) continue;
      placeCollider(one, 0, globals, model, this.scratch, ends, this.turn);
      const place = this.spare;
      place.id = id + k;
      place.box = undefined;
      place.radius = one.radius ?? 0;
      place.radius2 = one.radius2 ?? place.radius;
      place.friction = one.friction;
      place.isAside = one.isAside === true;
      this.line(
        place,
        ends[0] as number,
        ends[1] as number,
        ends[2] as number,
        ends[3] as number,
        ends[4] as number,
        ends[5] as number,
      );
      this.keep(fromLine(place, x, y, z), reach);
    }
    return this.count;
  }

  /** Give what is looked at a place in its order, where it is within reach and nearer than the last of those there are. */
  private keep(far: number, reach: number): void {
    const { places } = this;
    const last = places.length - 1;
    if (last < 0 || far > reach || far >= (places[last] as Place).far) return;
    const place = this.spare;
    this.spare = places[last] as Place;
    this.spare.far = Infinity;
    let at = last;
    while (at > 0 && far < (places[at - 1] as Place).far) {
      places[at] = places[at - 1] as Place;
      at--;
    }
    places[at] = place;
    place.far = far;
    this.count = Math.min(places.length, this.count + 1);
  }

  /** From one end to another: a place's middle at the first, facing the second. */
  private line(
    place: Place,
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
  ): void {
    const { frame } = place;
    const x = bx - ax;
    const y = by - ay;
    const z = bz - az;
    const long = Math.sqrt(x * x + y * y + z * z);
    place.length = long;
    frame[8] = long > 0 ? x / long : 0;
    frame[9] = long > 0 ? y / long : 0;
    frame[10] = long > 0 ? z / long : 1;
    frame[12] = ax;
    frame[13] = ay;
    frame[14] = az;
    frame[15] = 1;
  }

  /** A shape of a body, where it is one a solver is told of as it is. */
  private take(
    world: PhysicsWorld,
    body: number,
    part: number,
    shape: ConvexShape,
    x: number,
    y: number,
    z: number,
    reach: number,
  ): void {
    const b = world.bodies;
    const { vertices } = shape;
    const px = b.posX[body] as number;
    const py = b.posY[body] as number;
    const pz = b.posZ[body] as number;
    const place = this.spare;
    const { frame, halves } = place;
    place.id = body * NAMES + part;
    place.friction = undefined;
    place.isAside = false;
    place.radius = shape.radius + shape.sideRadius;
    place.radius2 = place.radius;
    turnedBy(
      b.rotX[body] as number,
      b.rotY[body] as number,
      b.rotZ[body] as number,
      b.rotW[body] as number,
      frame,
    );
    if (vertices.length <= 6) {
      const second = vertices.length - 3;
      const ax = vertices[0] as number;
      const ay = vertices[1] as number;
      const az = vertices[2] as number;
      const ex = (vertices[second] as number) - ax;
      const ey = (vertices[second + 1] as number) - ay;
      const ez = (vertices[second + 2] as number) - az;
      const long = Math.sqrt(ex * ex + ey * ey + ez * ez);
      /* A post ends flat where its line does, so the balls at its ends are drawn in by as much as they are round. */
      const inset = long > 0 ? shape.sideRadius / long : 0;
      const fx = ax + ex * inset;
      const fy = ay + ey * inset;
      const fz = az + ez * inset;
      const gx = ax + ex * (1 - inset);
      const gy = ay + ey * (1 - inset);
      const gz = az + ez * (1 - inset);
      place.box = undefined;
      const sx = px + across(frame, 0, fx, fy, fz);
      const sy = py + across(frame, 1, fx, fy, fz);
      const sz = pz + across(frame, 2, fx, fy, fz);
      this.line(
        place,
        sx,
        sy,
        sz,
        px + across(frame, 0, gx, gy, gz),
        py + across(frame, 1, gx, gy, gz),
        pz + across(frame, 2, gx, gy, gz),
      );
      this.keep(fromLine(place, x, y, z), reach);
      return;
    }
    /* A box: the first of its corners is its lowest and the last its highest, wherever its middle is. */
    let mx = 0;
    let my = 0;
    let mz = 0;
    for (let c = 0; c < 3; c++) {
      const low = lowest(vertices, c);
      const high = -lowest(vertices, c, -1);
      halves[c] = Math.max(0.001, (high - low) / 2);
      const middle = (low + high) / 2;
      if (c === 0) mx = middle;
      else if (c === 1) my = middle;
      else mz = middle;
    }
    place.box = halves;
    place.length = 0;
    frame[12] = px + across(frame, 0, mx, my, mz);
    frame[13] = py + across(frame, 1, mx, my, mz);
    frame[14] = pz + across(frame, 2, mx, my, mz);
    frame[15] = 1;
    let far2 = 0;
    for (let c = 0; c < 3; c++) {
      const along =
        (x - (frame[12] as number)) * (frame[c * 4] as number) +
        (y - (frame[13] as number)) * (frame[c * 4 + 1] as number) +
        (z - (frame[14] as number)) * (frame[c * 4 + 2] as number);
      const past = Math.max(0, Math.abs(along) - (halves[c] as number));
      far2 += past * past;
    }
    this.keep(Math.sqrt(far2) - place.radius, reach);
  }

  /** What is no plain shape and near, felt for along lines out from the garment: a slab where each meets one. */
  private feel(
    world: PhysicsWorld,
    x: number,
    y: number,
    z: number,
    reach: number,
    filter?: QueryFilter,
  ): void {
    const { hit } = this;
    for (let way = 0; way <= ROUND * 2; way++) {
      const isDown = way === ROUND * 2;
      const dx = isDown ? 0 : exactRound(way % ROUND, 0);
      const dy = isDown ? -1 : 0;
      const dz = isDown ? 0 : exactRound(way % ROUND, 1);
      const from = way >= ROUND && !isDown ? y - reach * LOWER : y;
      if (!world.raycast(x, from, z, dx, dy, dz, reach, hit, filter)) continue;
      const far = hit.fraction * reach;
      if (far === 0 || !isFeltFor(world, hit.body)) continue;
      const place = this.spare;
      place.friction = undefined;
      place.isAside = false;
      /* It faces whoever felt it, and a mesh may be wound either way. */
      const side = hit.nx * dx + hit.ny * dy + hit.nz * dz > 0 ? -1 : 1;
      const nx = hit.nx * side;
      const ny = hit.ny * side;
      const nz = hit.nz * side;
      const { frame, halves } = place;
      /* Any line that lies in it, level where it can be. */
      const isFlat = Math.abs(ny) > 0.9;
      const along = isFlat ? nx : 0;
      let ux = isFlat ? 1 - nx * along : nz;
      let uy = isFlat ? -ny * along : 0;
      let uz = isFlat ? -nz * along : -nx;
      const long = Math.sqrt(ux * ux + uy * uy + uz * uz);
      ux /= long;
      uy /= long;
      uz /= long;
      frame[0] = ux;
      frame[1] = uy;
      frame[2] = uz;
      frame[4] = ny * uz - nz * uy;
      frame[5] = nz * ux - nx * uz;
      frame[6] = nx * uy - ny * ux;
      frame[8] = nx;
      frame[9] = ny;
      frame[10] = nz;
      frame[12] = hit.x - nx * DEEP;
      frame[13] = hit.y - ny * DEEP;
      frame[14] = hit.z - nz * DEEP;
      frame[15] = 1;
      halves[0] = Math.min(WIDEST, Math.max(NARROWEST, far * PARTS));
      halves[1] = halves[0] as number;
      halves[2] = DEEP;
      place.box = halves;
      place.radius = 0;
      place.radius2 = 0;
      place.length = 0;
      place.id = hit.body * NAMES + SLABS + way;
      this.keep(far, reach);
    }
  }
}

const placeOf = (): Place => ({
  id: -1,
  far: Infinity,
  radius: 0,
  radius2: 0,
  length: 0,
  box: undefined,
  friction: undefined,
  isAside: false,
  halves: new Float32Array(3),
  frame: new Float32Array(16),
});

/** The lowest of a shape's corners along an axis, or of what is their other way round. */
function lowest(vertices: ArrayLike<number>, axis: number, way = 1): number {
  let low = Infinity;
  for (let v = axis; v < vertices.length; v += 3)
    low = Math.min(low, (vertices[v] as number) * way);
  return low;
}

/** Whether a solver is told of a shape as it is: a ball, a capsule, a post that is longer than it is wide, or a box along its own axes. */
function isPlain({ vertices, triangles, sideRadius }: ConvexShape): boolean {
  if (triangles !== undefined) return false;
  if (vertices.length === 3 || (vertices.length === 6 && sideRadius === 0)) return true;
  if (vertices.length === 6) {
    const x = (vertices[3] as number) - (vertices[0] as number);
    const y = (vertices[4] as number) - (vertices[1] as number);
    const z = (vertices[5] as number) - (vertices[2] as number);
    return x * x + y * y + z * z >= 4 * sideRadius * sideRadius;
  }
  if (vertices.length !== 24) return false;
  for (let c = 0; c < 3; c++) {
    const low = lowest(vertices, c);
    const high = -lowest(vertices, c, -1);
    for (let v = c; v < 24; v += 3) {
      const at = vertices[v] as number;
      if (at - low > 1e-5 && high - at > 1e-5) return false;
    }
  }
  return true;
}

/** Whether something of a body is felt for. */
function isFeltFor({ bodies }: PhysicsWorld, body: number): boolean {
  const parts = bodies.shapes[body];
  if (parts !== undefined) {
    for (let p = 0; p < parts.length; p++) if (!isPlain(parts[p] as ConvexShape)) return true;
    return false;
  }
  const shape = bodies.shape[body];
  return shape !== undefined && shape !== null && !isPlain(shape);
}

/** How far a point is from the surface of a place that is a line and a radius. */
function fromLine(
  { frame, length, radius, radius2 }: Place,
  x: number,
  y: number,
  z: number,
): number {
  const dx = x - (frame[12] as number);
  const dy = y - (frame[13] as number);
  const dz = z - (frame[14] as number);
  const along = dx * (frame[8] as number) + dy * (frame[9] as number) + dz * (frame[10] as number);
  const t = Math.min(length, Math.max(0, along));
  const ex = dx - (frame[8] as number) * t;
  const ey = dy - (frame[9] as number) * t;
  const ez = dz - (frame[10] as number) * t;
  return Math.sqrt(ex * ex + ey * ey + ez * ez) - Math.max(radius, radius2);
}

/** Eight ways round, without a sine: the middle ones are half of two. */
const exactRound = (way: number, axis: 0 | 1): number => {
  const at = (way + (axis === 0 ? 0 : 6)) % 8;
  const share = at % 2 === 0 ? (at % 4 === 0 ? 1 : 0) : Math.SQRT1_2;
  return at > 2 && at < 6 ? -share : share;
};

/** One line of a frame's turn, times a place. */
const across = (m: Float32Array, row: number, x: number, y: number, z: number): number =>
  (m[row] as number) * x + (m[4 + row] as number) * y + (m[8 + row] as number) * z;

/** A quaternion as the first three columns of a frame. */
function turnedBy(x: number, y: number, z: number, w: number, m: Float32Array): void {
  m[0] = 1 - 2 * (y * y + z * z);
  m[1] = 2 * (x * y + w * z);
  m[2] = 2 * (x * z - w * y);
  m[4] = 2 * (x * y - w * z);
  m[5] = 1 - 2 * (x * x + z * z);
  m[6] = 2 * (y * z + w * x);
  m[8] = 2 * (x * z + w * y);
  m[9] = 2 * (y * z - w * x);
  m[10] = 1 - 2 * (x * x + y * y);
  m[15] = 1;
}
