/**
 * Keeps a character from where there is nothing at all below: the end of a world, which is no pit.
 *
 * A pit has a floor, and whoever walks into it lands. Past the last piece of ground there is none, and whoever steps there falls for as long as the game runs. Mostly nobody sees it coming, because what is drawn goes on: sand to the horizon, with something
 * solid under the first hundred metres of it.
 *
 * So a step to a place with nothing below, from one with something, is turned along the edge, and where it came straight at the edge it is not taken. And whoever is there all the same, thrown or put there, is back where they last stood before they have fallen
 * further than they are tall.
 *
 * What it gives up is a jump over a gap in the world itself, which is stopped at its edge: a gap that may be jumped needs a floor, however deep. What would make it wrong is a world that is still being loaded, whose ground is not there yet and will be: keep
 * whoever walks there from the edge until it is.
 */
import { BODY_STATIC } from './bodies.ts';
import type { CharacterController, GroundProbe, GroundProbeHit } from './controller.ts';
import { exactCos, exactSin } from './exact.ts';
import type { ShapePose } from './manifold.ts';
import { createRayHit } from './query.ts';
import type { RayHit } from './query.ts';
import type { PhysicsWorld } from './world.ts';

/** How far down there may be something, in metres. Below that it is as good as nothing. */
const DEPTH = 500;
/** How often a place is remembered, in ticks. The one before is given back, so it is never one a step from the edge that was just left. */
const EVERY = 30;
/** How often the turn is halved on its way to the edge's own direction: to about a degree. */
const HALVINGS = 6;
/** And how often the step is, on its way to where the edge is: to a thousandth of it. What is left over is room to turn in for whoever comes straight at the edge, and at a sixty-fourth they still slipped five centimetres along it. */
const STEP_HALVINGS = 10;

/** Keeps a character from where there is no ground below at all: a step that would go there is turned along the edge, or not taken. */
export class Brink {
  /** Whether the last tick's step was turned or not taken, for a figure that looks down, or waves its arms. */
  isKept = false;
  /** How often this character was brought back from over nothing. Anything but nought is a place to look at. */
  broughtBack = 0;

  private readonly stood = new Float64Array(6);
  private kept = 0;
  private ticks = 0;
  /** How high it was, along its own up, where it was last over something. */
  private left = Number.NaN;
  private readonly hit: RayHit = createRayHit();
  private readonly probed: GroundProbeHit = { y: 0, normalX: 0, normalY: 1, normalZ: 0 };
  private readonly step = new Float64Array(3);
  private readonly turned = new Float64Array(3);

  constructor(private readonly probe: GroundProbe | null) {}

  /** After a tick's move from the place given: turn it, take it back, or bring whoever fell back. */
  keep(
    world: PhysicsWorld,
    one: CharacterController,
    pose: ShapePose,
    fromX: number,
    fromY: number,
    fromZ: number,
    wasGrounded: boolean,
  ): void {
    this.isKept = false;
    const { upX, upY, upZ } = one;
    const height = one.x * upX + one.y * upY + one.z * upZ;
    if (this.bears(world, one, one.x, one.y, one.z)) {
      this.left = height;
      if (wasGrounded) this.remember(world, one);
      return;
    }
    if (!this.bears(world, one, fromX, fromY, fromZ)) {
      if (Number.isNaN(this.left)) this.left = height;
      if (this.kept === 0 || this.left - height <= 2 * (one.halfHeight + one.radius)) return;
      const [x, y, z] = this.stood as unknown as [number, number, number];
      one.teleport(x, y, z);
      this.left = Number.NaN;
      this.broughtBack += 1;
      return;
    }
    this.isKept = true;
    const { step, turned } = this;
    step[0] = one.x - fromX;
    step[1] = one.y - fromY;
    step[2] = one.z - fromZ;
    let along = (step[0] as number) * upX + (step[1] as number) * upY + (step[2] as number) * upZ;
    step[0] = (step[0] as number) - upX * along;
    step[1] = (step[1] as number) - upY * along;
    step[2] = (step[2] as number) - upZ * along;
    /* On its feet it is set down again by the next tick, and at a lower place beside this one there may be a slope. */
    if (wasGrounded && along < 0) along = 0;
    let baseX = fromX + upX * along;
    let baseY = fromY + upY * along;
    let baseZ = fromZ + upZ * along;
    /* As far as the edge first, and only the rest is turned: a hand's breadth from it nearly any way is still over ground, and whoever came straight at it slipped sideways. */
    const straight = this.asFarAs(world, one, baseX, baseY, baseZ);
    baseX += (step[0] as number) * straight;
    baseY += (step[1] as number) * straight;
    baseZ += (step[2] as number) * straight;
    if (straight > 0.9) {
      /* It got there with this tick and turns with the next: what is left of the step is too short to say which way the edge goes. */
      one.x = baseX;
      one.y = baseY;
      one.z = baseZ;
      return;
    }
    for (let axis = 0; axis < 3; axis++) step[axis] = (step[axis] as number) * (1 - straight);
    const right = this.leastTurn(world, one, baseX, baseY, baseZ, 1);
    const left = this.leastTurn(world, one, baseX, baseY, baseZ, -1);
    /* Straight at the edge that is a right angle, and a step turned so far is none. */
    this.turn(one, right <= left ? right : -left);
    const share = this.reaches(world, one, pose, baseX, baseY, baseZ);
    one.x = baseX + (turned[0] as number) * share;
    one.y = baseY + (turned[1] as number) * share;
    one.z = baseZ + (turned[2] as number) * share;
    this.steer(one, share);
  }

  /** Whether there is anything below a place, however far. */
  private bears(
    world: PhysicsWorld,
    { upX, upY, upZ, filter }: CharacterController,
    x: number,
    y: number,
    z: number,
  ): boolean {
    if (world.raycast(x, y, z, -upX, -upY, -upZ, DEPTH, this.hit, filter)) return true;
    return this.probe !== null && upY > 0.999 && this.probe.sample(x, z, this.probed, y);
  }

  /** How much of the step there is something under. */
  private asFarAs(
    world: PhysicsWorld,
    one: CharacterController,
    x: number,
    y: number,
    z: number,
  ): number {
    const [sx, sy, sz] = this.step as unknown as [number, number, number];
    let holds = 0;
    let over = 1;
    for (let k = 0; k < STEP_HALVINGS; k++) {
      const half = (holds + over) / 2;
      if (this.bears(world, one, x + sx * half, y + sy * half, z + sz * half)) holds = half;
      else over = half;
    }
    return holds;
  }

  /** How far this step has to turn to one side for there to be something under where it ends, in radians: a right angle where no turn will do. */
  private leastTurn(
    world: PhysicsWorld,
    one: CharacterController,
    x: number,
    y: number,
    z: number,
    side: number,
  ): number {
    const { turned } = this;
    let over = 0;
    let holds = Math.PI / 2;
    for (let k = 0; k < HALVINGS; k++) {
      const half = (over + holds) / 2;
      this.turn(one, side * half);
      const [tx, ty, tz] = turned as unknown as [number, number, number];
      if (this.bears(world, one, x + tx, y + ty, z + tz)) holds = half;
      else over = half;
    }
    return holds;
  }

  /** The step turned about the body's up, and as long as what of it goes that way. */
  private turn({ upX, upY, upZ }: CharacterController, angle: number): void {
    const [x, y, z] = this.step as unknown as [number, number, number];
    const c = exactCos(angle);
    const s = exactSin(angle);
    this.turned[0] = c * (x * c + (upY * z - upZ * y) * s);
    this.turned[1] = c * (y * c + (upZ * x - upX * z) * s);
    this.turned[2] = c * (z * c + (upX * y - upY * x) * s);
  }

  /** How much of the turned step there is room for. */
  private reaches(
    world: PhysicsWorld,
    { shape, filter }: CharacterController,
    pose: ShapePose,
    x: number,
    y: number,
    z: number,
  ): number {
    const [tx, ty, tz] = this.turned as unknown as [number, number, number];
    pose.x = x;
    pose.y = y;
    pose.z = z;
    return world.shapecast(shape, pose, tx, ty, tz, this.hit, filter) ? this.hit.fraction : 1;
  }

  /** What of its speed goes the way it was turned to is left, and nothing of what went over the edge. */
  private steer(one: CharacterController, share: number): void {
    const { upX, upY, upZ } = one;
    const along = one.speedAlongUp;
    const [tx, ty, tz] = this.turned as unknown as [number, number, number];
    const length = Math.sqrt(tx * tx + ty * ty + tz * tz);
    const speed =
      share === 0 || length < 1e-9
        ? 0
        : Math.max(0, one.velX * tx + one.velY * ty + one.velZ * tz) / length;
    const by = length < 1e-9 ? 0 : speed / length;
    one.velX = tx * by + upX * along;
    one.velY = ty * by + upY * along;
    one.velZ = tz * by + upZ * along;
  }

  /** Where it stands, now and then: never on what moves, which may be gone from there. */
  private remember({ bodies }: PhysicsWorld, one: CharacterController): void {
    if (one.groundBody >= 0 && bodies.type[one.groundBody] !== BODY_STATIC) return;
    if (this.kept > 0 && ++this.ticks < EVERY) return;
    this.ticks = 0;
    const { stood } = this;
    stood.copyWithin(0, 3);
    stood[3] = one.x;
    stood[4] = one.y;
    stood[5] = one.z;
    if (this.kept === 0) stood.copyWithin(0, 3);
    this.kept = 1;
  }
}
