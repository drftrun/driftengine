/**
 * A part something drives: a door, a lift, a piston, a wall that closes in. It goes from one end to the other in so many seconds, pushes what is loose in its way, takes along who stands on it, and knows when what it pushes has
 * nowhere to go: then it waits, goes back, or goes on and says who was between.
 *
 * ```ts
 * const lift = new DrivenPart(world, { body, from: { x: 0, y: 0.1, z: 0 }, to: { x: 0, y: 4.1, z: 0 }, seconds: 3, whenBlocked: 'back' });
 * lift.go(1);
 * // each step, before the world's
 * lift.step(dt);
 * lift.carry(character); // before character.move
 * world.step(dt);
 * ```
 *
 * **The body is a kinematic one and this is what moves it**: its place each step and the speed it moves at, which is what a contact asks. A character is no body and is not pushed by one, so `carry` does that: along with the part
 * where it stands on it, and out of its way where it does not.
 *
 * What it gives up is a drive that is weak: it is as strong as it has to be, whatever is before it. What would make it wrong is a part that something else holds back, a door on a spring, and that is a joint with a motor.
 */
import { exactAcos, exactSin } from './exact.ts';
import { BODY_DYNAMIC } from './bodies.ts';
import type { CharacterController } from './controller.ts';
import type { ShapePose } from './manifold.ts';
import type { QueryFilter } from './query.ts';
import { capsuleShape, hullShape } from './shape.ts';
import type { ConvexShape } from './shape.ts';
import type { PhysicsWorld } from './world.ts';

/** Where the middle of it is at one end, and how it is turned: as it was made, where that is not said. */
export interface DrivenEnd {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly qx?: number;
  readonly qy?: number;
  readonly qz?: number;
  readonly qw?: number;
}
/** Its two ends, how long it takes, and what it does where something is caught. */
export interface DrivenPartOptions {
  /** A kinematic body of the world. */
  readonly body: number;
  readonly from: DrivenEnd;
  readonly to: DrivenEnd;
  /** From one end to the other. */
  readonly seconds: number;
  /** Slow to begin and to end: true where absent. */
  readonly isSoft?: boolean;
  /** What it does when what is before it has nowhere to go: waits there, goes back to where it came from, or goes on. `stop` where absent. */
  readonly whenBlocked?: 'stop' | 'back' | 'crush';
  /** How far something may be pressed into before it is taken for squeezed, in metres: 0.04 where absent, more than a contact ever gives. */
  readonly slack?: number;
  /** Told who is between it and what does not give way, once each time: a body's number, or the character. */
  readonly onSqueezed?: (who: number | CharacterController) => void;
}

/** Steps something has to be pressed for: one that is only being pushed is out of the way in fewer. */
const PRESSED_STEPS = 6;
const WATCHED = 8;
const LEFT = -1_000_000;

/** Half an angle over its sine, out of the two halves of a turn. Near no turn at all the cosine tells nothing any more, and the sine's own series does: past a tenth it is the other way round. */
function perSine(sine: number, cosine: number): number {
  if (sine > 0.1) return exactAcos(Math.min(1, cosine)) / sine;
  const q = sine * sine;
  return 1 + q * (1 / 6 + q * (3 / 40 + q * (15 / 336 + (q * 105) / 3456)));
}

/** A door, a lift or a press: driven between two poses, carrying and pushing what it meets. */
export class DrivenPart {
  readonly body: number;
  /** How far along it is, 0 to 1, and where it is going. */
  private along = 0;
  private target = 0;
  private isHeld = false;
  /** Where it was a step ago. */
  private last = 0;
  private readonly before: ShapePose = pose();
  private readonly now: ShapePose = pose();
  private readonly core: ConvexShape;
  private readonly slack: number;
  private readonly found = new Int32Array(32);
  private readonly pressed = new Int32Array(WATCHED).fill(-1);
  private readonly steps = new Int32Array(WATCHED);
  private readonly filter: QueryFilter;
  private readonly standing: ShapePose = pose();
  /** A character's own shape, less the slack, made once for each. */
  private readonly cores = new WeakMap<CharacterController, ConvexShape>();
  private readonly told = new WeakSet<CharacterController>();
  private readonly place = [0, 0, 0] as [number, number, number];

  constructor(
    private readonly world: PhysicsWorld,
    private readonly options: DrivenPartOptions,
  ) {
    this.body = options.body;
    this.slack = options.slack ?? 0.04;
    const shape = world.bodies.shape[options.body];
    if (shape === undefined)
      throw new Error(
        `DrivenPart: body ${options.body} is not of one shape, and what it is pressed into is told by that`,
      );
    this.core = smaller(shape, this.slack);
    this.filter = { ignore: options.body };
    this.at(0, this.now);
    this.put(this.now, 0, 0);
  }

  get share(): number {
    return this.along;
  }
  /** Whether it is on its way and nothing holds it. */
  get isMoving(): boolean {
    return this.along !== this.target && !this.isHeld;
  }
  /** Whether something that has nowhere to go is before it. */
  get isBlocked(): boolean {
    return this.isHeld;
  }

  /** To so far along: 1 is the other end, 0 back again. */
  go(target: number): void {
    this.target = Math.max(0, Math.min(1, target));
    this.isHeld = false;
  }

  /** One step, before the world's. */
  step(dt: number): void {
    const { before, now, options } = this;
    copy(now, before);
    this.last = this.along;
    const { last } = this;
    if (this.along !== this.target && dt > 0) {
      const by = dt / Math.max(1e-3, options.seconds);
      this.along += Math.max(-by, Math.min(by, this.target - this.along));
      this.at(this.along, now);
    }
    const isHeld = this.along !== last && this.squeezes();
    if (isHeld && options.whenBlocked !== 'crush') {
      this.along = last;
      copy(before, now);
      this.halt(last);
    }
    this.put(now, dt, this.along === last ? 0 : 1);
  }

  /** Somebody standing on it goes along, and somebody in its way is pushed out of it. After `step`, before they move. */
  carry(who: CharacterController): void {
    const { before, now, standing, found, world, options } = this;
    const [x, y, z] = [who.x, who.y, who.z];
    this.moved(x, y, z);
    const [px, py, pz] = this.place;
    const isOn = who.groundBody === this.body;
    if (isOn) [who.x, who.y, who.z] = [px, py, pz];
    this.stand(who);
    /* As far as the part went there and a little more: whatever it ran into it ran into by no more than that. */
    for (let n = 0; n < 5 && this.meets(who.shape); n += 1) {
      const share = n === 0 && !isOn ? 1 : 0.35;
      who.x += (px - x) * share;
      who.y += (py - y) * share;
      who.z += (pz - z) * share;
      this.stand(who);
    }
    if (who.x === x && who.y === y && who.z === z) {
      this.told.delete(who);
      return;
    }
    /* And has it anywhere to go? */
    let core = this.cores.get(who);
    if (core === undefined)
      this.cores.set(
        who,
        (core = capsuleShape(Math.max(0.01, who.radius - this.slack), who.halfHeight)),
      );
    const count = world.overlap(core, standing, found, this.filter);
    let isSqueezed = false;
    for (let i = 0; i < count; i += 1)
      isSqueezed ||= world.bodies.type[found[i] as number] !== BODY_DYNAMIC;
    if (!isSqueezed) {
      this.told.delete(who);
      return;
    }
    if (!this.told.has(who)) options.onSqueezed?.(who);
    this.told.add(who);
    if (options.whenBlocked === 'crush') return;
    [who.x, who.y, who.z] = [x, y, z];
    copy(before, now);
    this.halt(this.last);
    this.along = this.last;
    this.put(now, 0, 0);
  }

  private halt(at: number): void {
    if (this.options.whenBlocked !== 'back') {
      this.isHeld = true;
      return;
    }
    this.target = this.target > at ? 0 : 1;
    /* What sent it back is still against it in the first steps of the way, and counts again when it has been free. */
    this.steps.fill(LEFT);
  }
  /** Held, it tries again: what was in the way may have gone. */
  retry(): void {
    this.isHeld = false;
  }

  private at(share: number, out: ShapePose): void {
    const { from, to, isSoft = true } = this.options;
    const t = isSoft ? share * share * (3 - 2 * share) : share;
    out.x = from.x + (to.x - from.x) * t;
    out.y = from.y + (to.y - from.y) * t;
    out.z = from.z + (to.z - from.z) * t;
    const [ax, ay, az, aw] = [from.qx ?? 0, from.qy ?? 0, from.qz ?? 0, from.qw ?? 1];
    let [bx, by, bz, bw] = [to.qx ?? ax, to.qy ?? ay, to.qz ?? az, to.qw ?? aw];
    let c = ax * bx + ay * by + az * bz + aw * bw;
    if (c < 0) [bx, by, bz, bw, c] = [-bx, -by, -bz, -bw, -c];
    const angle = exactAcos(Math.min(1, c));
    const s = exactSin(angle);
    const [p, q] = s < 1e-5 ? [1 - t, t] : [exactSin((1 - t) * angle) / s, exactSin(t * angle) / s];
    [out.qx, out.qy, out.qz, out.qw] = [
      ax * p + bx * q,
      ay * p + by * q,
      az * p + bz * q,
      aw * p + bw * q,
    ];
    const long =
      Math.sqrt(out.qx * out.qx + out.qy * out.qy + out.qz * out.qz + out.qw * out.qw) || 1;
    out.qx /= long;
    out.qy /= long;
    out.qz /= long;
    out.qw /= long;
  }

  /** Where it is, and how fast it goes there. */
  private put(at: ShapePose, dt: number, going: number): void {
    const { bodies } = this.world;
    const { body, before } = this;
    bodies.rotX[body] = at.qx;
    bodies.rotY[body] = at.qy;
    bodies.rotZ[body] = at.qz;
    bodies.rotW[body] = at.qw;
    this.world.setPosition(body, at.x, at.y, at.z);
    const by = dt > 0 && going > 0 ? 1 / dt : 0;
    /* What turned it from where it was to here, as a way and an angle. */
    const [ax, ay, az, aw] = [-before.qx, -before.qy, -before.qz, before.qw];
    let [x, y, z, w] = [
      at.qw * ax + at.qx * aw + at.qy * az - at.qz * ay,
      at.qw * ay - at.qx * az + at.qy * aw + at.qz * ax,
      at.qw * az + at.qx * ay - at.qy * ax + at.qz * aw,
      at.qw * aw - at.qx * ax - at.qy * ay - at.qz * az,
    ];
    if (w < 0) [x, y, z, w] = [-x, -y, -z, -w];
    const turn = 2 * perSine(Math.sqrt(x * x + y * y + z * z), w) * by;
    bodies.angX[body] = x * turn;
    bodies.angY[body] = y * turn;
    bodies.angZ[body] = z * turn;
    this.world.setVelocity(
      body,
      (at.x - before.x) * by,
      (at.y - before.y) * by,
      (at.z - before.z) * by,
    );
  }

  /** Where a place that was on it before this step is after it. */
  private moved(x: number, y: number, z: number): void {
    const { before: a, now: b, place } = this;
    const [px, py, pz] = turned(-a.qx, -a.qy, -a.qz, a.qw, x - a.x, y - a.y, z - a.z);
    const [qx, qy, qz] = turned(b.qx, b.qy, b.qz, b.qw, px, py, pz);
    place[0] = qx + b.x;
    place[1] = qy + b.y;
    place[2] = qz + b.z;
  }
  private stand(who: CharacterController): void {
    this.standing.x = who.x;
    this.standing.y = who.y;
    this.standing.z = who.z;
  }
  private meets(shape: ConvexShape): boolean {
    const count = this.world.overlap(shape, this.standing, this.found);
    for (let i = 0; i < count; i += 1) if (this.found[i] === this.body) return true;
    return false;
  }

  /** Whether a loose body has been inside it for longer than one that is being pushed ever is. */
  private squeezes(): boolean {
    const { world, core, now, found, pressed, steps, options } = this;
    const count = world.overlap(core, now, found, this.filter);
    for (let k = 0; k < WATCHED; k += 1) {
      if ((pressed[k] as number) < 0) continue;
      let isStill = false;
      for (let i = 0; i < count; i += 1) isStill ||= found[i] === pressed[k];
      if (!isStill) pressed[k] = -1;
    }
    let is = false;
    for (let i = 0; i < count; i += 1) {
      const other = found[i] as number;
      if (world.bodies.type[other] !== BODY_DYNAMIC) continue;
      let at = pressed.indexOf(other);
      if (at < 0) {
        at = pressed.indexOf(-1);
        if (at < 0) continue;
        pressed[at] = other;
        steps[at] = 0;
      }
      steps[at] = (steps[at] as number) + 1;
      if (steps[at] === PRESSED_STEPS) options.onSqueezed?.(other);
      is ||= (steps[at] as number) >= PRESSED_STEPS;
    }
    return is;
  }
}

const pose = (): ShapePose => ({ x: 0, y: 0, z: 0, qx: 0, qy: 0, qz: 0, qw: 1 });
function copy(from: ShapePose, to: ShapePose): void {
  to.x = from.x;
  to.y = from.y;
  to.z = from.z;
  to.qx = from.qx;
  to.qy = from.qy;
  to.qz = from.qz;
  to.qw = from.qw;
}
const SPUN = [0, 0, 0] as [number, number, number];
function turned(
  qx: number,
  qy: number,
  qz: number,
  qw: number,
  x: number,
  y: number,
  z: number,
): [number, number, number] {
  const tx = 2 * (qy * z - qz * y);
  const ty = 2 * (qz * x - qx * z);
  const tz = 2 * (qx * y - qy * x);
  SPUN[0] = x + qw * tx + qy * tz - qz * ty;
  SPUN[1] = y + qw * ty + qz * tx - qx * tz;
  SPUN[2] = z + qw * tz + qx * ty - qy * tx;
  return SPUN;
}
/** The same shape with so much off every side of it. */
function smaller({ vertices, radius }: ConvexShape, by: number): ConvexShape {
  const far = [0, 0, 0];
  for (let i = 0; i < vertices.length; i += 1)
    far[i % 3] = Math.max(far[i % 3] as number, Math.abs(vertices[i] as number));
  if (radius > by) return hullShape(vertices, radius - by);
  return hullShape(
    vertices.map((x, i) => x * Math.max(0.1, 1 - by / Math.max(1e-6, far[i % 3] as number))),
    radius,
  );
}
