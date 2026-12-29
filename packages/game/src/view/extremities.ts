/**
 * What a real person's body does that their motion does not say: fingers that close one joint after another, eyes that
 * move and blink, and hair that swings from where it grows.
 *
 * Every motion there is turns the joints everybody has. A real person has more, and each of those is worked out here from the
 * ones that were turned, so no motion has to know of them. **It is drawing only.** Nothing here is asked by the game, and two
 * players of one game may see a blink at different moments.
 */
import { EyeLife, eyeToward } from '@driftengine/animation';
import type { Pose } from '@driftengine/animation';
import { JOINTS, indexOf } from '../people/rig.ts';
import type { JointName } from '../people/rig.ts';

const HEAD = indexOf('head') * 16;
/** How far a motion turns the fingers' joint for a hand that is shut. */
const FULL_FIST = (105 * Math.PI) / 180;
/** How far each knuckle of a shut hand is bent beyond how it was built, in radians: the middle one the farthest. */
const CLOSES = [1.257, 1.676, 1.012] as const;
/** The way an arm hangs as it was built, outwards and up, and how the fingers lie to it when they are side by side. */
const DOWN = [0.588, -0.809] as const;
const SIDE_BY_SIDE = -0.105;
/**
 * The thumb's three joints in a shut left hand, each as an axis and half its turn: found by looking for where its tip lies on the
 * first two fingers, and no part of it inside any of them.
 */
const THUMB = [
  [0.803, -0.547, -0.238, 0.439],
  [-0.065, 0.797, 0.601, 0.069],
  [-0.063, 0.796, 0.602, 0.271],
] as const;

interface Hand {
  readonly up: number;
  readonly knuckles: number;
  /** 1 for the left, -1 for the right. */
  readonly side: number;
  /** Each finger's three joints, from the hand outwards, and the thumb's. */
  readonly fingers: readonly (readonly [number, number, number])[];
  readonly thumb: readonly [number, number, number];
  /** How far each finger turns sideways as the hand closes. */
  readonly gathers: readonly number[];
}

/** `palette[to] = palette[up] * (turn about `at`)`: a joint that turns by `q` about its own place, with what it hangs from. */
function hang(
  palette: Float32Array,
  to: number,
  up: number,
  at: ArrayLike<number>,
  from: number,
  x: number,
  y: number,
  z: number,
  w: number,
): void {
  const [ax, ay, az] = [at[from] as number, at[from + 1] as number, at[from + 2] as number];
  const r0 = 1 - 2 * (y * y + z * z);
  const r1 = 2 * (x * y + w * z);
  const r2 = 2 * (x * z - w * y);
  const r3 = 2 * (x * y - w * z);
  const r4 = 1 - 2 * (x * x + z * z);
  const r5 = 2 * (y * z + w * x);
  const r6 = 2 * (x * z + w * y);
  const r7 = 2 * (y * z - w * x);
  const r8 = 1 - 2 * (x * x + y * y);
  const tx = ax - (r0 * ax + r3 * ay + r6 * az);
  const ty = ay - (r1 * ax + r4 * ay + r7 * az);
  const tz = az - (r2 * ax + r5 * ay + r8 * az);
  for (let k = 0; k < 4; k += 1) {
    const a = palette[up + k] as number;
    const b = palette[up + 4 + k] as number;
    const c = palette[up + 8 + k] as number;
    const d = palette[up + 12 + k] as number;
    palette[to + k] = a * r0 + b * r1 + c * r2;
    palette[to + 4 + k] = a * r3 + b * r4 + c * r5;
    palette[to + 8 + k] = a * r6 + b * r7 + c * r8;
    palette[to + 12 + k] = a * tx + b * ty + c * tz + d;
  }
}

/** A weight on a spring, in the world: where it is and how fast it goes. */
interface Bob {
  readonly at: Float64Array;
  readonly speed: Float64Array;
  set: boolean;
}
const bob = (): Bob => ({ at: new Float64Array(3), speed: new Float64Array(3), set: false });

/** How far under where it grows the weight of hair hangs, in metres, and how quick and how still its spring is. */
const HANGS = 0.2;
const STEP = 1 / 120;
const AIM = { aside: 0, up: 0 };
const FROM = new Float64Array(3);

export class Extremities {
  /** The joints a real person has, the ones every person has first. */
  readonly palette: Float32Array;
  private readonly at: Float32Array;
  private readonly of: (name: string) => number;
  private readonly hands: readonly Hand[];
  private readonly eyes: readonly { readonly eye: number; readonly lid: number }[];
  private readonly hair: number;
  private readonly hairEnd: number;
  private readonly bobs = [bob(), bob()] as const;
  private owed = 0;
  private readonly life: EyeLife;
  private aside = 0;
  private up = 0;

  constructor(
    names: readonly string[],
    inverseBind: Float32Array,
    /** Whose they are, so that two people do not blink together. */
    seed: number,
    private readonly hangs: boolean,
  ) {
    this.palette = new Float32Array(names.length * 16);
    this.at = new Float32Array(names.length * 3);
    for (let j = 0; j < names.length; j += 1)
      for (let k = 0; k < 3; k += 1) this.at[j * 3 + k] = -(inverseBind[j * 16 + 12 + k] as number);
    this.of = (name) => names.indexOf(name);
    this.hands = (['left', 'right'] as const).map((side) => {
      const s = side === 'left' ? 1 : -1;
      const digit = (name: string): readonly [number, number, number] => [
        this.of(`${side}${name}1`),
        this.of(`${side}${name}2`),
        this.of(`${side}${name}3`),
      ];
      const fingers = ['Index', 'Middle', 'Ring', 'Pinky'].map(digit);
      return {
        up: indexOf(`${side}Hand` as JointName),
        knuckles: indexOf(`${side}Fingers` as JointName),
        side: s,
        fingers,
        thumb: digit('Thumb'),
        /* Spread as they were built, and side by side when they close. */
        gathers: fingers.map(([first, second]) => {
          const way = [0, 1, 2].map((k) => this.put(second, k) - this.put(first, k)) as [
            number,
            number,
            number,
          ];
          const down = way[0] * s * DOWN[0] + way[1] * DOWN[1];
          return s * (SIDE_BY_SIDE - Math.atan2(way[2], down));
        }),
      };
    });
    this.eyes = ['left', 'right'].map((side) => ({
      eye: this.of(`${side}Eye`),
      lid: this.of(`${side}Lid`),
    }));
    this.hair = this.of('hair');
    this.hairEnd = this.of('hairEnd');
    this.life = new EyeLife(seed);
  }

  /**
   * The rest of the palette, from `base`, the joints everybody has as they are posed now. `world` is where the body stands, and `sees` what they look at, a place in the world.
   */
  update(
    base: Float32Array,
    pose: Pose,
    world: Float32Array,
    dt: number,
    sees: ArrayLike<number> | null = null,
  ): void {
    const { palette, at } = this;
    palette.set(base.subarray(0, JOINTS.length * 16));
    this.close(pose);
    this.look(dt, world, sees);
    for (const { eye, lid } of this.eyes) {
      const [a, b] = [this.aside / 2, -this.up / 2];
      hang(
        palette,
        eye * 16,
        HEAD,
        at,
        eye * 3,
        Math.sin(b) * Math.cos(a),
        Math.cos(b) * Math.sin(a),
        0,
        Math.cos(b) * Math.cos(a),
      );
      /* A lid goes with the eye under it, and over it when it blinks. */
      const down = (this.life.blink * 0.74 - this.up * 0.55) / 2;
      hang(palette, lid * 16, HEAD, at, lid * 3, Math.sin(down), 0, 0, Math.cos(down));
    }
    if (this.hangs) this.swing(world, dt);
    else {
      palette.copyWithin(this.hair * 16, HEAD, HEAD + 16);
      palette.copyWithin(this.hairEnd * 16, HEAD, HEAD + 16);
    }
  }

  private put(joint: number, k: number): number {
    return this.at[joint * 3 + k] as number;
  }

  /** Every finger about its own knuckles, as far as a motion closes the hand, and the thumb over them. */
  private close(pose: Pose): void {
    const { palette, at } = this;
    for (const { up, knuckles, side, fingers, thumb, gathers } of this.hands) {
      const j = knuckles * 4;
      const angle = 2 * Math.atan2(pose.rotation[j + 2] as number, pose.rotation[j + 3] as number);
      /* A hand told to be seven tenths shut is a fist, and one told three tenths only hangs. */
      const told = Math.abs(angle) / FULL_FIST;
      const shut = Math.min(1, told * (1 + 0.45 * Math.min(1, Math.max(0, (told - 0.3) / 0.35))));
      const way = -side * shut;
      for (let f = 0; f < fingers.length; f += 1) {
        const [first, second, third] = fingers[f] as readonly [number, number, number];
        /* Gathered about the way the palm faces, and then closed about the line of the knuckles. */
        const g = ((gathers[f] as number) * shut) / 2;
        const [gx, gy, gw] = [-side * DOWN[1] * -Math.sin(g), -DOWN[0] * Math.sin(g), Math.cos(g)];
        const [z, w] = [Math.sin((way * CLOSES[0]) / 2), Math.cos((way * CLOSES[0]) / 2)];
        hang(
          palette,
          first * 16,
          up * 16,
          at,
          first * 3,
          w * gx - z * gy,
          w * gy + z * gx,
          z * gw,
          w * gw,
        );
        const two = (way * CLOSES[1]) / 2;
        hang(palette, second * 16, first * 16, at, second * 3, 0, 0, Math.sin(two), Math.cos(two));
        const three = (way * CLOSES[2]) / 2;
        hang(
          palette,
          third * 16,
          second * 16,
          at,
          third * 3,
          0,
          0,
          Math.sin(three),
          Math.cos(three),
        );
      }
      let from = up;
      for (let k = 0; k < 3; k += 1) {
        const [x, y, z, half] = THUMB[k] as readonly [number, number, number, number];
        const joint = thumb[k] as number;
        const s = Math.sin(half * shut);
        hang(
          palette,
          joint * 16,
          from * 16,
          at,
          joint * 3,
          x * s,
          side * y * s,
          side * z * s,
          Math.cos(half * shut),
        );
        from = joint;
      }
    }
  }

  /** Both eyes on what they look at, from between them, and about it as eyes go; or about ahead of them where there is nothing. */
  private look(dt: number, world: Float32Array, sees: ArrayLike<number> | null): void {
    this.life.step(dt, false, sees === null ? 1 : 0.22);
    AIM.aside = AIM.up = 0;
    if (sees !== null) {
      const { palette } = this;
      const mid = (k: number): number =>
        this.eyes.reduce((sum, { eye }) => sum + this.put(eye, k), 0) / this.eyes.length;
      this.through(world, HEAD, mid(0), mid(1), mid(2), FROM);
      const [x, y, z] = [0, 1, 2].map((k) => (sees[k] as number) - (FROM[k] as number)) as [
        number,
        number,
        number,
      ];
      /* As the head has it: turned back by the body and then by the head, whose sizes say nothing of which way. */
      const back = (
        m: Float32Array,
        o: number,
        a: number,
        b: number,
        c: number,
        k: number,
      ): number =>
        (m[o + k * 4] as number) * a +
        (m[o + k * 4 + 1] as number) * b +
        (m[o + k * 4 + 2] as number) * c;
      const [u, v, w] = [0, 1, 2].map((k) => back(world, 0, x, y, z, k)) as [
        number,
        number,
        number,
      ];
      eyeToward(
        back(palette, HEAD, u, v, w, 0),
        back(palette, HEAD, u, v, w, 1),
        back(palette, HEAD, u, v, w, 2),
        AIM,
      );
    }
    const quick = 1 - Math.exp(-dt * 34);
    this.aside += (AIM.aside + this.life.aside - this.aside) * quick;
    this.up += (AIM.up + this.life.up - this.up) * quick;
  }

  /** Two weights on springs under where the hair grows, one after the other, and the hair pointed at them. */
  private swing(world: Float32Array, dt: number): void {
    const { at, bobs } = this;
    const h = this.hair * 3;
    this.owed = Math.min(this.owed + dt, 10 * STEP);
    const steps = Math.floor(this.owed / STEP);
    this.owed -= steps * STEP;
    let up = HEAD;
    for (let k = 0; k < 2; k += 1) {
      const joint = (k === 0 ? this.hair : this.hairEnd) * 16;
      const from = k === 0 ? h : this.hairEnd * 3;
      const weight = bobs[k] as Bob;
      /* Where it would hang if it only went with the head, and straight down, in the world. */
      this.through(
        world,
        up,
        at[from] as number,
        at[from + 1] as number,
        at[from + 2] as number,
        ROOT,
      );
      this.through(
        world,
        up,
        at[from] as number,
        (at[from + 1] as number) - HANGS,
        at[from + 2] as number,
        REST,
      );
      const long =
        Math.hypot(
          (REST[0] as number) - (ROOT[0] as number),
          (REST[1] as number) - (ROOT[1] as number),
          (REST[2] as number) - (ROOT[2] as number),
        ) || HANGS;
      GOAL[0] = (REST[0] as number) * 0.45 + (ROOT[0] as number) * 0.55;
      GOAL[1] = (REST[1] as number) * 0.45 + ((ROOT[1] as number) - long) * 0.55;
      GOAL[2] = (REST[2] as number) * 0.45 + (ROOT[2] as number) * 0.55;
      const far = Math.hypot(
        (weight.at[0] as number) - (GOAL[0] as number),
        (weight.at[1] as number) - (GOAL[1] as number),
        (weight.at[2] as number) - (GOAL[2] as number),
      );
      if (!weight.set || far > 1.2) {
        weight.at.set(GOAL);
        weight.speed.fill(0);
        weight.set = true;
      }
      const [quick, still] = k === 0 ? [15, 0.42] : [11, 0.36];
      for (let s = 0; s < steps; s += 1)
        for (let c = 0; c < 3; c += 1) {
          const push =
            ((GOAL[c] as number) - (weight.at[c] as number)) * quick * quick -
            (weight.speed[c] as number) * 2 * quick * still;
          weight.speed[c] = (weight.speed[c] as number) + push * STEP;
          weight.at[c] = (weight.at[c] as number) + (weight.speed[c] as number) * STEP;
        }
      this.point(world, up, joint, from, weight.at, long);
      up = joint;
    }
  }

  /** A place of the body as it was built, carried by the joint at `up` into the world. */
  private through(
    world: Float32Array,
    up: number,
    x: number,
    y: number,
    z: number,
    out: Float64Array,
  ): void {
    const p = this.palette;
    const a =
      (p[up] as number) * x +
      (p[up + 4] as number) * y +
      (p[up + 8] as number) * z +
      (p[up + 12] as number);
    const b =
      (p[up + 1] as number) * x +
      (p[up + 5] as number) * y +
      (p[up + 9] as number) * z +
      (p[up + 13] as number);
    const c =
      (p[up + 2] as number) * x +
      (p[up + 6] as number) * y +
      (p[up + 10] as number) * z +
      (p[up + 14] as number);
    for (let k = 0; k < 3; k += 1)
      out[k] =
        (world[k] as number) * a +
        (world[4 + k] as number) * b +
        (world[8 + k] as number) * c +
        (world[12 + k] as number);
  }

  /** Turn the joint at `to` so that straight down from it points at `goal`, no farther than hair goes. */
  private point(
    world: Float32Array,
    up: number,
    to: number,
    from: number,
    goal: Float64Array,
    long: number,
  ): void {
    const p = this.palette;
    const [dx, dy, dz] = [
      (goal[0] as number) - (ROOT[0] as number),
      (goal[1] as number) - (ROOT[1] as number),
      (goal[2] as number) - (ROOT[2] as number),
    ];
    /* Back out of the world and out of the head: both only turn, but for a size the world may have. */
    const a = (world[0] as number) * dx + (world[1] as number) * dy + (world[2] as number) * dz;
    const b = (world[4] as number) * dx + (world[5] as number) * dy + (world[6] as number) * dz;
    const c = (world[8] as number) * dx + (world[9] as number) * dy + (world[10] as number) * dz;
    let x = (p[up] as number) * a + (p[up + 1] as number) * b + (p[up + 2] as number) * c;
    let y = (p[up + 4] as number) * a + (p[up + 5] as number) * b + (p[up + 6] as number) * c;
    let z = (p[up + 8] as number) * a + (p[up + 9] as number) * b + (p[up + 10] as number) * c;
    const l = Math.hypot(x, y, z) || long;
    x /= l;
    y /= l;
    z /= l;
    /* Never forward through the face it hangs behind, and never much over itself. */
    const angle = Math.min(1.05, Math.acos(Math.max(-1, Math.min(1, -y))));
    const side = Math.hypot(x, z);
    const s = side < 1e-5 ? 0 : Math.sin(angle / 2) / side;
    /* The least turn from straight down to there: about (down x there), which is (-z, 0, x). */
    hang(p, to, up, this.at, from, -z * s, 0, x * s, Math.cos(angle / 2));
  }
}

const ROOT = new Float64Array(3);
const REST = new Float64Array(3);
const GOAL = new Float64Array(3);
