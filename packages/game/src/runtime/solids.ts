/**
 * Every thing's body: made, kept where its thing is, read back from the physics, and taken away.
 *
 * **Four layers and a fifth that is nobody's.** Solid things meet solid things. A character is a capsule that
 * moves by looking where it can go, so its body is there to be found, by a touch, a click or somebody's line of
 * sight, and takes part in no collision. A zone is the same. `SEEN` is the bit those two admit and no body has,
 * because a query has to be admitted by the body it finds.
 */
import {
  BODY_DYNAMIC,
  BODY_KINEMATIC,
  BODY_STATIC,
  PhysicsWorld,
  createRayHit,
  sphereShape,
} from '@driftengine/physics';
import type { ConvexShape, RayHit } from '@driftengine/physics';
import { outlineOf } from './outline.ts';
import type { Outline, OutlineSources } from './outline.ts';
import { turned } from './math.ts';
import type { Thing } from './thing.ts';

export const SOLID = 1;
export const CHARACTER = 2;
export const ZONE = 4;
export const SEEN = 256;

const FOUND = new Int32Array(256);
const ANCHOR = sphereShape(0.01);
const offset = new Float64Array(3);
const rotation = new Float32Array(4);

const long = (x: number, y: number, z: number): number => Math.sqrt(x * x + y * y + z * z);

/** The turn of a matrix whose axes may be scaled, as a quaternion. */
function turnOf(m: ArrayLike<number>, out: Float32Array): Float32Array {
  const sx = long(m[0] as number, m[1] as number, m[2] as number) || 1;
  const sy = long(m[4] as number, m[5] as number, m[6] as number) || 1;
  const sz = long(m[8] as number, m[9] as number, m[10] as number) || 1;
  const a = (m[0] as number) / sx;
  const b = (m[1] as number) / sx;
  const c = (m[2] as number) / sx;
  const d = (m[4] as number) / sy;
  const e = (m[5] as number) / sy;
  const f = (m[6] as number) / sy;
  const g = (m[8] as number) / sz;
  const h = (m[9] as number) / sz;
  const i = (m[10] as number) / sz;
  const trace = a + e + i;
  if (trace > 0) {
    const s = 0.5 / Math.sqrt(trace + 1);
    out.set([(f - h) * s, (g - c) * s, (b - d) * s, 0.25 / s]);
  } else if (a > e && a > i) {
    const s = 2 * Math.sqrt(1 + a - e - i);
    out.set([0.25 * s, (d + b) / s, (g + c) / s, (f - h) / s]);
  } else if (e > i) {
    const s = 2 * Math.sqrt(1 + e - a - i);
    out.set([(d + b) / s, 0.25 * s, (h + f) / s, (g - c) / s]);
  } else {
    const s = 2 * Math.sqrt(1 + i - a - e);
    out.set([(g + c) / s, (h + f) / s, 0.25 * s, (b - d) / s]);
  }
  return out;
}

export class Solids {
  readonly world: PhysicsWorld;
  private readonly owners: (Thing | undefined)[] = [];
  private readonly outlines = new Map<Thing, Outline>();
  private readonly hit: RayHit = createRayHit();

  constructor(
    private readonly sources: OutlineSources,
    gravity: number,
    /** Whether a thing is moved here. One that another computer moves is put where it is told, and falls for nobody. */
    private readonly here: (thing: Thing) => boolean = () => true,
  ) {
    this.world = new PhysicsWorld({ substeps: 4, gravityY: -gravity });
  }

  outline(thing: Thing): Outline | undefined {
    return this.outlines.get(thing);
  }

  ownerOf(body: number): Thing | undefined {
    return this.owners[body];
  }

  /**
   * Give a thing the body it asks for. Everything that can be seen gets one, if only a zone, so anything at all can
   * be touched and clicked without a person having to know what a collider is.
   */
  add(thing: Thing): void {
    /* A road is there to be driven on, whether or not anybody said it is solid. */
    const asked = thing.components.has('road')
      ? 'fixed'
      : thing.components.has('body')
        ? thing.text('body', 'kind')
        : 'zone';
    const driven =
      thing.components.has('character') ||
      thing.components.has('mind') ||
      thing.components.has('vehicle');
    if (driven) return;
    const moves = thing.components.has('motion') || asked === 'moved';
    const found = outlineOf(thing, this.sources, asked === 'fixed' && !moves);
    if (found === null) return;
    if (asked === 'loose') {
      const type = this.here(thing) ? BODY_DYNAMIC : BODY_KINEMATIC;
      this.put(thing, found, type, SOLID, SOLID | SEEN, thing.number('body', 'mass'));
      if (type === BODY_KINEMATIC && thing.node.parent !== null) this.loosen(thing);
    } else if (asked === 'zone') {
      this.put(thing, found, moves ? BODY_KINEMATIC : BODY_STATIC, ZONE, SEEN, 0);
    } else {
      this.put(thing, found, moves ? BODY_KINEMATIC : BODY_STATIC, SOLID, SOLID | SEEN, 0);
    }
  }

  /** A body for a thing that moves itself, so that others can find it. */
  addFound(thing: Thing, outline: Outline, dynamicMass: number | null = null): void {
    if (dynamicMass === null) this.put(thing, outline, BODY_KINEMATIC, CHARACTER, SEEN, 0);
    else {
      const type = this.here(thing) ? BODY_DYNAMIC : BODY_KINEMATIC;
      this.put(thing, outline, type, SOLID, SOLID | SEEN, dynamicMass);
    }
  }

  private put(
    thing: Thing,
    outline: Outline,
    type: 0 | 1 | 2,
    layer: number,
    mask: number,
    mass: number,
  ): void {
    turnOf(thing.node.worldMatrix, rotation);
    turned(rotation, outline.offset[0], outline.offset[1], outline.offset[2], offset);
    const placed = outline.placed === true;
    const body = this.world.addBody({
      type,
      shape: outline.shape,
      density: type === BODY_DYNAMIC ? Math.max(0.01, mass) / Math.max(1e-6, outline.volume) : 1,
      x: placed ? 0 : thing.x + (offset[0] as number),
      y: placed ? 0 : thing.y + (offset[1] as number),
      z: placed ? 0 : thing.z + (offset[2] as number),
      qx: placed ? 0 : rotation[0],
      qy: placed ? 0 : rotation[1],
      qz: placed ? 0 : rotation[2],
      qw: placed ? 1 : rotation[3],
      friction: thing.components.has('road')
        ? thing.number('road', 'grip')
        : thing.components.has('body')
          ? thing.number('body', 'friction')
          : 0.6,
      restitution: thing.components.has('body') ? thing.number('body', 'bounce') : 0,
      layer,
      mask,
    });
    this.owners[body] = thing;
    this.outlines.set(thing, outline);
    thing.body = body;
    thing.bodyRevision = thing.node.worldRevision;
    if (type === BODY_DYNAMIC && thing.node.parent !== null) this.loosen(thing);
  }

  /** A falling thing is carried by nobody: its node is taken out of what it hung from, where it stands. */
  private loosen(thing: Thing): void {
    const m = thing.node.worldMatrix.slice();
    const scale = [
      long(m[0] as number, m[1] as number, m[2] as number),
      long(m[4] as number, m[5] as number, m[6] as number),
      long(m[8] as number, m[9] as number, m[10] as number),
    ] as const;
    thing.node.parent?.detachChild(thing.node);
    turnOf(m, thing.node.rotation);
    thing.node.setScale(scale[0], scale[1], scale[2]);
    thing.node.setPosition(m[12] as number, m[13] as number, m[14] as number);
    thing.node.updateWorld();
  }

  remove(thing: Thing): void {
    this.outlines.delete(thing);
    /* The world breaks a joint with its body; the thing's is made again with its next one. See `joints.ts`. */
    thing.memory.delete('joint');
    /* Bodies of its own that are not its body, as a ragdoll's: see `limp.ts`. */
    const release = thing.memory.get('release') as (() => void) | undefined;
    thing.memory.delete('release');
    release?.();
    if (thing.body < 0) return;
    const index = thing.body;
    thing.body = -1;
    this.removeBody(index);
  }

  /** Who follows a body that is nobody's own by its number, for when another's leaving moves it. */
  private readonly trackers = new Map<number, (moved: number) => void>();

  /** Be told where a body that is nobody's own goes when another's leaving moves it: a ragdoll's bones. */
  track(body: number, moved: (index: number) => void): void {
    this.trackers.set(body, moved);
  }

  /** Take a body out of the world, and tell whoever holds the number of the one moved into its place. */
  removeBody(index: number): void {
    this.trackers.delete(index);
    const moved = this.world.removeBody(index);
    const last = this.owners.pop();
    if (moved < 0) return;
    this.owners[index] = last;
    const tracker = this.trackers.get(moved);
    if (tracker !== undefined) {
      this.trackers.delete(moved);
      this.trackers.set(index, tracker);
      tracker(index);
    }
    if (last !== undefined) {
      last.body = index;
      /* A car's wheels hold the number of the body they carry. */
      (last.memory.get('rebind') as ((body: number) => void) | undefined)?.(index);
    }
  }

  /** Make a thing's body again, after its size or its kind changed. */
  renew(thing: Thing): void {
    if (thing.body < 0 && !thing.components.has('body')) return;
    this.remove(thing);
    if (thing.shown) this.add(thing);
  }

  /** A body that belongs to no thing, such as one tree of a wood. It stays as long as the scene does. */
  addNobodys(
    shape: ConvexShape,
    x: number,
    y: number,
    z: number,
    type: 0 | 1 | 2,
    layer: number,
    turn: readonly [number, number, number, number] = [0, 0, 0, 1],
  ): void {
    const body = this.world.addBody({
      type,
      shape,
      x,
      y,
      z,
      qx: turn[0],
      qy: turn[1],
      qz: turn[2],
      qw: turn[3],
      friction: 0.7,
      layer,
      mask: SOLID | SEEN,
    });
    this.owners[body] = undefined;
  }

  /** A fixed point in the world that a joint can hold a thing to: a body nothing meets and nothing finds. */
  anchor(x: number, y: number, z: number): number {
    const body = this.world.addBody({
      type: BODY_STATIC,
      shape: ANCHOR,
      x,
      y,
      z,
      layer: 0,
      mask: 0,
    });
    this.owners[body] = undefined;
    return body;
  }

  /** Whether other things stop at it. */
  isSolid(thing: Thing): boolean {
    return thing.body >= 0 && this.world.bodies.layer[thing.body] === SOLID;
  }

  isLoose(thing: Thing): boolean {
    return thing.body >= 0 && this.world.bodies.type[thing.body] === BODY_DYNAMIC;
  }

  /**
   * Before a step: send every body that is moved by something else to where its thing is now, by the speed that gets
   * it there in one step, so that what stands on it is carried and what it meets is pushed.
   */
  follow(things: Iterable<Thing>, dt: number): void {
    const b = this.world.bodies;
    for (const thing of things) {
      const i = thing.body;
      if (i < 0 || b.type[i] === BODY_DYNAMIC) continue;
      if (b.type[i] === BODY_STATIC) {
        if (thing.node.worldRevision === thing.bodyRevision) continue;
        thing.bodyRevision = thing.node.worldRevision;
        /* A still thing that a rule or a parent began to move: carried from here on, unless it is triangles, which
           only ever stand still and so are put where they are now. */
        if (this.outlines.get(thing)?.still === true) {
          this.place(thing);
          continue;
        }
        b.type[i] = BODY_KINEMATIC;
      }
      const outline = this.outlines.get(thing);
      if (outline === undefined) continue;
      turnOf(thing.node.worldMatrix, rotation);
      turned(rotation, outline.offset[0], outline.offset[1], outline.offset[2], offset);
      const x = thing.x + (offset[0] as number);
      const y = thing.y + (offset[1] as number);
      const z = thing.z + (offset[2] as number);
      const far =
        Math.abs(x - (b.posX[i] as number)) +
        Math.abs(y - (b.posY[i] as number)) +
        Math.abs(z - (b.posZ[i] as number));
      const still =
        far < 1e-6 &&
        Math.abs((b.rotX[i] as number) - (rotation[0] as number)) +
          Math.abs((b.rotY[i] as number) - (rotation[1] as number)) +
          Math.abs((b.rotZ[i] as number) - (rotation[2] as number)) <
          1e-6;
      if (still && b.velX[i] === 0 && b.velY[i] === 0 && b.velZ[i] === 0 && b.angY[i] === 0)
        continue;
      /* Put somewhere at once, it did not sweep through what lies between. */
      const swept = far < 4;
      b.velX[i] = swept ? (x - (b.posX[i] as number)) / dt : 0;
      b.velY[i] = swept ? (y - (b.posY[i] as number)) / dt : 0;
      b.velZ[i] = swept ? (z - (b.posZ[i] as number)) / dt : 0;
      const [ox, oy, oz, ow] = [
        b.rotX[i] as number,
        b.rotY[i] as number,
        b.rotZ[i] as number,
        b.rotW[i] as number,
      ];
      const [nx, ny, nz, nw] = [
        rotation[0] as number,
        rotation[1] as number,
        rotation[2] as number,
        rotation[3] as number,
      ];
      /* The turn since the last step, as a speed about each axis: twice the vector part of new times old undone. */
      const side = nw * ow + nx * ox + ny * oy + nz * oz < 0 ? -1 : 1;
      const spin = swept ? (2 * side) / dt : 0;
      b.angX[i] = (-nw * ox + nx * ow - ny * oz + nz * oy) * spin;
      b.angY[i] = (-nw * oy + nx * oz + ny * ow - nz * ox) * spin;
      b.angZ[i] = (-nw * oz - nx * oy + ny * ox + nz * ow) * spin;
      /* A body moved by somebody else is put where it is going and told how fast it got there: the solver reads the
         speed and never moves it. */
      this.world.setPosition(i, x, y, z);
      b.rotX[i] = rotation[0] as number;
      b.rotY[i] = rotation[1] as number;
      b.rotZ[i] = rotation[2] as number;
      b.rotW[i] = rotation[3] as number;
    }
  }

  /** After a step: put every loose thing where its body went. */
  read(things: Iterable<Thing>): void {
    const b = this.world.bodies;
    for (const thing of things) {
      const i = thing.body;
      if (i < 0 || b.type[i] !== BODY_DYNAMIC || this.world.sleeping(i)) continue;
      const outline = this.outlines.get(thing);
      if (outline === undefined) continue;
      rotation[0] = b.rotX[i] as number;
      rotation[1] = b.rotY[i] as number;
      rotation[2] = b.rotZ[i] as number;
      rotation[3] = b.rotW[i] as number;
      turned(rotation, -outline.offset[0], -outline.offset[1], -outline.offset[2], offset);
      thing.node.rotation.set(rotation);
      thing.node.setPosition(
        (b.posX[i] as number) + (offset[0] as number),
        (b.posY[i] as number) + (offset[1] as number),
        (b.posZ[i] as number) + (offset[2] as number),
      );
    }
  }

  /** Put a body where its thing has been put, at rest. */
  place(thing: Thing): void {
    const outline = this.outlines.get(thing);
    if (thing.body < 0 || outline === undefined || outline.placed === true) return;
    turnOf(thing.node.worldMatrix, rotation);
    turned(rotation, outline.offset[0], outline.offset[1], outline.offset[2], offset);
    const b = this.world.bodies;
    b.rotX[thing.body] = rotation[0] as number;
    b.rotY[thing.body] = rotation[1] as number;
    b.rotZ[thing.body] = rotation[2] as number;
    b.rotW[thing.body] = rotation[3] as number;
    b.angX[thing.body] = 0;
    b.angY[thing.body] = 0;
    b.angZ[thing.body] = 0;
    this.world.setVelocity(thing.body, 0, 0, 0);
    this.world.setPosition(
      thing.body,
      thing.x + (offset[0] as number),
      thing.y + (offset[1] as number),
      thing.z + (offset[2] as number),
    );
  }

  /** Everything that overlaps a shape held at a thing's place, itself left out. */
  overlapping(
    thing: Thing,
    shape: ConvexShape,
    middle: readonly [number, number, number],
    mask: number,
    out: Set<Thing>,
  ): void {
    turnOf(thing.node.worldMatrix, rotation);
    turned(rotation, middle[0], middle[1], middle[2], offset);
    const pose = {
      x: thing.x + (offset[0] as number),
      y: thing.y + (offset[1] as number),
      z: thing.z + (offset[2] as number),
      qx: rotation[0] as number,
      qy: rotation[1] as number,
      qz: rotation[2] as number,
      qw: rotation[3] as number,
    };
    const found = this.world.overlap(
      shape,
      pose,
      FOUND,
      thing.body >= 0 ? { mask, ignore: thing.body } : { mask },
    );
    for (let i = 0; i < Math.min(found, FOUND.length); i += 1) {
      const other = this.owners[FOUND[i] as number];
      if (other !== undefined && other !== thing) out.add(other);
    }
  }

  /** The first thing along a line, or undefined. `at` is how far along it, from 0 to 1. */
  along(
    from: ArrayLike<number>,
    to: ArrayLike<number>,
    mask: number,
    ignore = -1,
  ): { thing: Thing | undefined; at: number } | null {
    const dx = (to[0] as number) - (from[0] as number);
    const dy = (to[1] as number) - (from[1] as number);
    const dz = (to[2] as number) - (from[2] as number);
    const length = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (length < 1e-6) return null;
    const hit = this.world.raycast(
      from[0] as number,
      from[1] as number,
      from[2] as number,
      dx / length,
      dy / length,
      dz / length,
      length,
      this.hit,
      ignore >= 0 ? { mask, ignore } : { mask },
    );
    return hit ? { thing: this.owners[this.hit.body], at: this.hit.fraction } : null;
  }

  dispose(): void {
    this.world.dispose();
  }
}
