/**
 * A body on ground that is not flat: stairs, slopes, stones, and the edge of a roof.
 *
 * A movement is made on a floor at nought, and `SteadyFeet` holds its feet on that. This is the last thing before the body is drawn, and
 * takes it from there to the ground as it is: each foot up or down to what is under it, its sole laid on a slope, the hips down to
 * the lower of the two and farther where a leg would not reach, and the legs bent to fit.
 *
 * **A step is no slope.** Between two heights that lie farther apart than any slope one walks up, a sole is laid flat on the higher one. Taken for
 * a slope, a foot at the edge of a stair stood on its end. **And nobody stands with half a foot in the air**: while the body stands
 * still a sole that has an edge under it is moved off that, by a hand's breadth or so.
 *
 * A foot that swings is lifted for the ground it is coming to and not for the ground it is over, or its toes are in the edge of every step: `swingFoot.ts`.
 *
 * What it gives up is the ground between where it asks: eight places a foot, a few times a picture. What would make it wrong is a body that
 * does not stand upright, on a ship that rolls: its up is taken to be the world's.
 */
import type { Joint } from '@driftengine/drft';

import { sizeOf } from '../ikMath.ts';
import type { JointLimits } from '../limits.ts';
import type { Pose } from '../pose.ts';
import { overBy, settle } from '../settling.ts';
import { asBody, centre, inWorld, size, spot, standAt } from './bodyPlace.ts';
import { smooth } from './footing.ts';
import type { LegJoints } from './legBend.ts';
import { ankle, ball, bendLeg, foldOf, legOf } from './legBend.ts';
import { SwingFoot } from './swingFoot.ts';
import type { PersonJoints } from './standing.ts';
import {
  aboutInto,
  joinInto,
  moveInto,
  ontoInto,
  places,
  standIn,
  trunkOf,
  turnInto,
  turns,
  within,
} from './standing.ts';

/** How high the ground is at `x`, `z` in the world, looked for downwards from `y`. Not a number where there is none. */
export type GroundAt = (x: number, z: number, y: number) => number;

/** What is known of the body on a frame. One object may be kept and written to again. */
export interface UnevenNow {
  /** On its feet. Off, what was done for the ground is let go of. */
  readonly on: boolean;
  readonly ground: GroundAt;
  /** How far their joints go: an ankle is turned no farther than that to lay its sole flat. */
  readonly limits?: JointLimits | undefined;
}

/* All of these for legs of 0.8 metres. */
/** The ground is looked for from so far over the body's own, and nothing farther off than `FAR` is ground to it. */
const OVER = 0.5;
const FAR = 0.7;
/** A foot is down at the first of these over where it was built to stand, and in the air at both together. */
const [DOWN, UP] = [0.012, 0.05];
/** From so high over where it stands hips go down for a foot that is on its way there. */
const NEARS = 0.2;
/** From so high it follows the ground less, down to a quarter over so much more. */
const [LEAVES, LEFT] = [0.1, 0.2];
/** Two places this far apart in height and more, and so much for each metre between them, are two steps and no slope. */
const [EDGE, STEEP] = [0.035, 0.45];
/** Over what is under it by more than the first a foot begins to hang from its shin, and by both together it does. */
const [ROOM, HANGS] = [0.035, 0.08];
/** A foot this high is on its way, and so is one that goes over the ground by so much and that share of the body's own pace. */
const RAISED = 0.03;
const [SWINGS, OUTGOES] = [0.12, 0.35];
/** Half as wide as the ground is asked across a foot. */
const WIDE = 0.05;
/** How far a body stoops for a foot it cannot reach, and how much of its length a leg gives for that. */
const STOOPS = 0.2;
const STRAIGHT = 0.985;
/**
 * And over how much of it a leg comes to being straight, of somebody who walks. Behind whoever climbs it is told a place it does not reach, picture after picture, and is then taken up a whole step: over half as much of its length
 * it was out straight by then, and its knee leapt by a hand's breadth.
 */
const EASES = 0.08;
/** How soon each comes and goes: so many times a second. How fast the ground rises is told by the steps that go by, so whoever is faster knows it sooner, `paces` for each metre a second. */
const RATE = {
  down: 16,
  tilt: 26,
  roll: 30,
  hips: 16,
  walks: 12,
  stoops: 9,
  stands: 5,
  aside: 13,
  hangs: 13,
  goes: 10,
  climbs: 3.5,
  paces: 2,
  keeps: 1,
  steep: 5,
  eases: 6,
};
/**
 * Where the ground is asked for the line that hips go along, ahead of the body, for legs of 0.8 metres; how much each place counts; and how much of each is how steep it is. They count least at both ends, so that the edge of a step comes in by and by: of five that counted alike two went up a step at once on treads of
 * 30 centimetres, and an even stair was read as steep and flat by turns.
 */
const LINE = Array.from({ length: 9 }, (_, i) => -0.35 + 0.1125 * i);
const COUNTS = LINE.map((_, i) => (2 / 9) * Math.sin((Math.PI * (i + 0.5)) / 9) ** 2);
const LEANS = LINE.map((_, i) => -Math.sin((2 * Math.PI * (i + 0.5)) / 9));
const LEANING = LEANS.reduce((sum, c, i) => sum + c * (LINE[i] as number), 0);
/** From how steep it is a stair and is gone up as one, height for each metre. */
const STAIR = 0.3;
/** And higher than this is no step. */
const STEPS = 0.45;
/** How far a heel comes up for a foot that is left behind. */
const HEELS = 0.08;
/** A sole is moved this much at a time, so many times, to be off an edge. */
const [SHIFT, SHIFTS] = [0.026, 9];
/** Faster than this over the ground, in metres a second, nobody stands. */
const WALKS = 0.8;
/** No nearer than this share of its length a leg brings its ankle to its hip: a knee that is bent by a hundred and twenty-five degrees. */
const FOLDS = 0.46;
/** Over how much of its length it comes to that. */
const SOFTLY = 0.25;
/** A sole on its edge by more than this is meant to be, and one is not turned farther than an ankle goes. */
const EDGED = 0.7;
const TIPS = 0.6;
/** So many degrees past where it goes an ankle may be: a foot that stands is bent by who stands on it. */
const SLACK = 2;
/** Less than this altogether, and the pose is left as it was. */
const NOTHING = 1e-5;

interface Sole extends LegJoints {
  /** How high its ball and its ankle are, standing as it was built, and how far one is ahead of the other. */
  readonly ball: number;
  readonly ankle: number;
  readonly long: number;
  /** Which way is up from the sole, told in the foot. */
  readonly up: Float64Array;
  /** Where it was told to be on this frame, from the body: the ball, and the ankle. */
  readonly at: Float64Array;
  /** Where its ball was in the world a frame ago. */
  readonly was: Float64Array;
  /** What it is up by; how the ground leans under it, as far as that goes; how far it is rolled flat; and how far it is moved aside. All in the world. */
  lift: number;
  leanX: number;
  leanZ: number;
  roll: number;
  asideX: number;
  asideZ: number;
  /** How high it is over where it stands, for legs of 0.8 metres, and how much of it is on the ground. */
  high: number;
  down: number;
  /** How near it is to being down, while it is on its way there. */
  nears: number;
  /** How much room there is under it, over what is really there: 1 for one that hangs. */
  free: number;
}

const tilt = new Float64Array(4);
const rolled = new Float64Array(4);
const sole = new Float64Array(3);
const hung = new Float64Array(4);
const over = new Float64Array(4);

/** Both feet of one body, on whatever is under them. */
export class UnevenGround {
  private readonly soles: readonly [Sole, Sole];
  private readonly swings = [new SwingFoot(), new SwingFoot()] as const;
  /** How fast the body goes over the ground, in metres a second, evened out over a tenth of one. */
  private readonly goes = new Float64Array(2);
  private readonly hips: number;
  private readonly leg: number;
  private readonly sunk = new Float64Array(1);
  private stoops = 0;
  private known = false;
  /** How far the body went up since the last picture. */
  private rose = 0;
  /** Over how much of its length a leg comes to being straight: none of somebody who stands. */
  private eases = 0;
  /** How fast it goes up on the whole, and how fast its hips do, in metres a second. */
  private climbs = 0;
  /** How high the ground was on the whole in the picture before, in the world. */
  private level = 0;
  private readonly sinking = new Float64Array(1);
  /** How steep the ground is by what it was asked for in this picture, and that evened out. */
  private leans = 0;
  private steep = 0;
  private readonly at = new Float64Array(3);
  /** What it was given on this frame, and how large it is beside legs of 0.8 metres. */
  private ground: GroundAt = () => Number.NaN;
  private k = 1;

  /** `rest` is the skeleton standing as it was built, its soles on the ground at nought. */
  constructor(
    private readonly joints: readonly Joint[],
    person: PersonJoints,
    rest: Pose,
  ) {
    this.hips = trunkOf(joints, person).hips;
    standIn(joints, rest);
    this.soles = [soleOf(legOf(joints, person.left)), soleOf(legOf(joints, person.right))];
    const [{ thigh, shin, foot }] = this.soles;
    this.leg = between(thigh, shin) + between(shin, foot);
  }

  /** The body was put somewhere else, or was not seen for a while: it stands on what is there at once. */
  settle(): void {
    this.known = false;
    this.climbs = this.steep = this.eases = 0;
    this.sinking[0] = 0;
    for (const one of this.swings) one.forget();
  }

  /**
   * Lays a pose on the ground, after everything else that is done to it and before it is drawn. `at` is where the body is, as a matrix of
   * one size every way, its own ground at its place. Answers whether it changed the pose, which it leaves as it was to the last bit where
   * the ground is as flat as the floor it was made on.
   */
  lay(pose: Pose, at: ArrayLike<number>, dtSec: number, now: UnevenNow): boolean {
    const { joints, soles, hips } = this;
    standAt(at);
    const k = (this.leg / 0.8) * size;
    this.k = k;
    this.ground = now.ground;
    standIn(joints, pose);
    const went = sizeOf(
      (centre[0] as number) - (this.at[0] as number),
      0,
      (centre[2] as number) - (this.at[2] as number),
    );
    const still = this.known && dtSec > 1e-5 ? 1 - smooth(went / dtSec / (WALKS * k)) : 1;
    /*
     * What is under a foot stays where it is while the body goes up: held from the body's own place, a foot was as far over every step as that had come up since.
     * And a body is put up a stair step by step, while the hips of whoever climbs it go up as evenly as they go ahead: they are left where they were and come after, at the pace it goes up on the whole.
     */
    const rose = this.known && now.on ? (centre[1] as number) - (this.at[1] as number) : 0;
    this.rose = Math.abs(rose) < FAR * k ? rose : 0;
    this.sunk[0] = (this.sunk[0] as number) - this.rose;
    if (this.known && dtSec > 1e-5 && went < FAR * k)
      for (const c of [0, 1] as const) {
        const by = ((centre[c * 2] as number) - (this.at[c * 2] as number)) / dtSec;
        this.goes[c] = toward(this.goes[c] as number, by, RATE.goes, dtSec);
      }
    else this.goes.fill(0);
    for (const one of this.swings) one.rose(this.rose);
    this.at.set(centre);
    /*
     * How fast all of it goes up is told by the ground, over what lies from a little behind them to a stride ahead, and not by the body: that is put up step by step, or goes down at once where a stair begins, and somebody who runs off the top of one was a
     * quarter of a metre over it until they had learned that it goes down.
     */
    this.leans = 0;
    const line = still < 1 ? this.line() : 0;
    this.steep = toward(this.steep, now.on ? this.leans * (1 - still) : 0, RATE.steep, dtSec);
    const level = (centre[1] as number) + line * (1 - still);
    this.climbs =
      this.known && now.on && dtSec > 1e-5 && Math.abs(level - this.level) < FAR * k
        ? toward(
            this.climbs,
            (level - this.level) / dtSec,
            RATE.climbs +
              (RATE.paces * sizeOf(this.goes[0] as number, 0, this.goes[1] as number)) / k,
            dtSec,
          )
        : 0;
    this.level = level;
    /* That comes as they set out and not in one picture. */
    this.eases = toward(this.eases, EASES * (1 - still), RATE.eases, dtSec);
    const left = soles[0];
    const right = soles[1];
    this.find(left, this.swings[0], dtSec, now.on, still);
    this.find(right, this.swings[1], dtSec, now.on, still);
    this.known = true;

    /* The hips go with the lower of the feet that carry it, and one in the air has no say. */
    const low = Math.min(
      left.lift * left.down + right.lift * (1 - left.down),
      right.lift * right.down + left.lift * (1 - right.down),
    );
    /*
     * That is of somebody who stands. Who walks is carried up a stair along the line of its edges: they begin to rise before they are over the next step, the heel behind comes up, and the knee ahead takes the rest. Down to the
     * lower foot and up with the higher one at every step, they went half a metre up and down on a stair; and after each step only once they were on it, they sat a hand's breadth low.
     */
    const goes = low * still + line * (1 - still);
    const rate = RATE.hips * still + RATE.walks * (1 - still);
    this.sinks(now.on ? goes : 0, rate, dtSec);
    const heels = HEELS * k * (1 - still);
    const short = now.on ? Math.max(this.lacks(left, heels), this.lacks(right, heels)) : 0;
    const stoop = Math.min(short, STOOPS * k);
    this.stoops = toward(
      this.stoops,
      stoop,
      /*
       * Whoever walks up a stair is low enough for all of a stride, and not down and up again in each. That is of a stair: kept on the flat as well they went over a landing with their hips twelve centimetres low, as if
       * they were about to sit down, and were metres on before they stood up.
       */
      stoop > this.stoops
        ? RATE.stoops
        : RATE.stands +
            (RATE.keeps - RATE.stands) * (1 - still) * Math.min(1, Math.abs(this.steep) / STAIR),
      dtSec,
    );

    const sinks = (this.sunk[0] as number) - this.stoops;
    const isAny = Math.abs(sinks) > NOTHING || isMoved(left) || isMoved(right);
    if (!isAny) return false;
    moveInto(pose, joints, hips, 0, sinks / size, 0);
    standIn(joints, pose);
    const isSunk = Math.abs(sinks) > NOTHING;
    this.bends(left, pose, isSunk, -sinks / size, now.limits);
    this.bends(right, pose, isSunk, -sinks / size, now.limits);
    return true;
  }

  /**
   * How steep the ground is on the whole along the way they go: height for each metre, more than nought up. A stair of 17 centimetres to 34 is half, whatever one step of it does. It is what a gait for stairs is mixed in by; of somebody who stands it is nought, since they go no way.
   */
  get slope(): number {
    return this.steep;
  }

  /** How high the ground is on the whole, from a little behind the body to a stride ahead of it the way it goes. What is no step and no slope is not walked on. */
  private line(): number {
    const [x, z] = this.goes as unknown as [number, number];
    const pace = sizeOf(x, 0, z);
    this.leans = 0;
    if (pace < 1e-6) return 0;
    let sum = 0;
    let leans = 0;
    for (let i = 0; i < LINE.length; i += 1) {
      const by = ((LINE[i] as number) * this.k) / pace;
      const y = this.up((centre[0] as number) + x * by, (centre[2] as number) + z * by);
      if (!(Math.abs(y) < STEPS * this.k)) continue;
      sum += y * (COUNTS[i] as number);
      leans += y * (LEANS[i] as number);
    }
    this.leans = leans / (LEANING * this.k);
    return sum;
  }

  /** Hips come to where they are to be as something heavy does, as fast as all of them goes up, and never at another speed from one picture to the next. */
  private sinks(to: number, rate: number, dtSec: number): void {
    /* Told from the body, which has gone up by as much since: where they were to be a picture ago was so much lower, and counted once as a place and once as a speed they came to rest a hand's breadth low on a stair and high going down one. */
    settle(this.sunk, this.sinking, 0, to, rate, dtSec, this.climbs);
  }

  /** How high the ground is there, from the body's own, or not a number where there is none within reach. */
  private up(x: number, z: number): number {
    const own = centre[1] as number;
    const y = this.ground(x, z, own + OVER * this.k) - own;
    return y > -FAR * this.k && y < FAR * this.k ? y : Number.NaN;
  }

  /** What a sole stands on there: the higher of what is under its ball and its heel, where those are two steps. */
  private readonly under = (x: number, z: number, fx: number, fz: number, long: number): number =>
    this.bears(x, z, fx, fz, long, 0);
  /** What is under its ball, or its heel, of a sole that has its ball there. */
  private bears(x: number, z: number, fx: number, fz: number, long: number, which: 0 | 1): number {
    let toe = this.up(x, z);
    let heel = this.up(x - fx * long, z - fz * long);
    if (Number.isNaN(toe)) toe = Number.isNaN(heel) ? 0 : heel;
    if (Number.isNaN(heel)) heel = toe;
    if (Math.abs(toe - heel) > EDGE * this.k + STEEP * long) return Math.max(toe, heel);
    return which === 0 ? toe : heel;
  }

  /** What is under one foot, and how far it has yet to go there. */
  private find(s: Sole, swing: SwingFoot, dtSec: number, on: boolean, still: number): void {
    const { k } = this;
    for (let c = 0; c < 3; c += 1) {
      s.at[c] = places[s.toe * 3 + c] as number;
      s.at[c + 3] = places[s.foot * 3 + c] as number;
    }
    const by = s.at[1] as number;
    const ay = s.at[4] as number;
    inWorld(s.at[3] as number, ay, s.at[5] as number);
    const heelX = spot[0] as number;
    const heelZ = spot[2] as number;
    inWorld(s.at[0] as number, by, s.at[2] as number);
    const x = spot[0] as number;
    const z = spot[2] as number;
    const long = Math.max(sizeOf(x - heelX, 0, z - heelZ), 1e-4);
    const fx = (x - heelX) / long;
    const fz = (z - heelZ) / long;
    const speedX = this.known && dtSec > 1e-5 ? (x - (s.was[0] as number)) / dtSec : 0;
    const speedZ = this.known && dtSec > 1e-5 ? (z - (s.was[2] as number)) / dtSec : 0;
    s.was.set(spot);
    const high = Math.min(by - s.ball, ay - s.ankle) * size;
    const comes = this.known && high / k < s.high - 1e-5;
    s.high = high / k;
    s.nears = on && comes ? 1 - smooth((high - DOWN * k) / (NEARS * k)) : 0;
    s.down = on ? 1 - smooth((high - DOWN * k) / (UP * k)) : 0;

    /* Off the edges, while it stands. */
    const stands = s.down * still;
    sole[0] = sole[2] = 0;
    if (stands > 0.02) this.edgesOff(heelX, heelZ, fx, fz, s.long * size);
    const rate = this.known ? dtSec : Number.POSITIVE_INFINITY;
    s.asideX = toward(s.asideX, (sole[0] as number) * stands, RATE.aside, rate);
    s.asideZ = toward(s.asideZ, (sole[2] as number) * stands, RATE.aside, rate);

    let under = 0;
    let leanX = 0;
    let leanZ = 0;
    if (on) {
      const tx = x + s.asideX;
      const tz = z + s.asideZ;
      /* By where its heel was, too, once that has come up: a foot whose heel stands on the upper step was let down to the lower one as it pushed off. */
      const flat = Math.max(long, s.long * size);
      const toe = this.bears(tx, tz, fx, fz, flat, 0);
      const heel = this.bears(tx, tz, fx, fz, flat, 1);
      under = toe;
      const rise = (toe - heel) / flat;
      const wide = WIDE * k;
      const across =
        (this.up(tx + fz * wide, tz - fx * wide) - this.up(tx - fz * wide, tz + fx * wide)) /
        (2 * wide);
      const side = Math.abs(across) < STEEP ? across : 0;
      const lies = Math.max(s.down, s.nears * (1 - still));
      leanX = -(rise * fx + side * fz) * lies;
      leanZ = -(rise * fz - side * fx) * lies;
    }
    const was = s.lift - this.rose;
    if (!on) {
      swing.forget();
      s.lift = toward(was, 0, RATE.down, rate);
    } else if (!this.known) s.lift = under;
    else {
      /* Kicked up by somebody who stands it goes along with the ground only a little. */
      const kicked = 1 - 0.75 * still * smooth((high - LEAVES * k) / (LEFT * k));
      const [goesX, goesZ] = this.goes as unknown as [number, number];
      const pace = sizeOf(goesX, 0, goesZ);
      s.lift = swing.carry(
        was,
        {
          ofX: s.at[0] as number,
          ofZ: s.at[2] as number,
          x,
          z,
          towardX: fx,
          towardZ: fz,
          long: Math.max(long, s.long * size),
          swings: high > RAISED * k || sizeOf(speedX, 0, speedZ) > SWINGS * k + pace * OUTGOES,
          high: Math.max(0, high),
          down: s.down,
          under: under * kicked,
          goesX,
          goesZ,
          still,
        },
        k,
        dtSec,
        this.under,
      );
    }
    /* By and by, and for being in the air at all: over the edge of a step the ground is a whole step nearer from one picture to the next, and there is little under a foot that goes close over it. Held as it left the ground until there was, its ankle let go by forty degrees at once. */
    const room = on ? smooth((high + s.lift - under - ROOM * k) / (HANGS * k)) : 0;
    s.free = toward(
      s.free,
      Math.max(room * (1 - swing.lands), swing.hangs * (1 - still)),
      RATE.hangs,
      rate,
    );
    s.leanX = toward(s.leanX, leanX, RATE.tilt, rate);
    s.leanZ = toward(s.leanZ, leanZ, RATE.tilt, rate);

    /* Across, a sole that carries somebody lies flat, whatever the movement had it on. */
    turnInto(sole, 0, turns, s.foot * 4, s.up[0] as number, s.up[1] as number, s.up[2] as number);
    const way = headingOf(s);
    const rolls = Math.atan2(
      (sole[0] as number) * (way[1] as number) - (sole[2] as number) * (way[0] as number),
      sole[1] as number,
    );
    s.roll = toward(s.roll, Math.abs(rolls) < EDGED ? rolls * s.down : 0, RATE.roll, rate);
  }

  /** How far a sole is to be moved to have ground under all of it that carries, and no next step in its side: into `sole`, over the world. */
  private edgesOff(x: number, z: number, fx: number, fz: number, long: number): void {
    const { k } = this;
    let ax = 0;
    let az = 0;
    for (let n = 0; n < SHIFTS; n += 1) {
      const here = this.up(x + ax, z + az);
      if (Number.isNaN(here)) break;
      let px = 0;
      let pz = 0;
      for (let i = 0; i < ROUND.length; i += 3) {
        const ahead = (ROUND[i] as number) * long;
        const side = (ROUND[i + 1] as number) * long;
        const dx = fx * ahead + fz * side;
        const dz = fz * ahead - fx * side;
        const far = sizeOf(dx, 0, dz);
        const off = this.up(x + ax + dx, z + az + dz) - here;
        const most = EDGE * k + STEEP * far;
        if (off > most || (ROUND[i + 2] === 1 && !(off >= -most))) {
          px -= dx / far;
          pz -= dz / far;
        }
      }
      const by = sizeOf(px, 0, pz);
      if (by < 1e-3) break;
      ax += (px / by) * SHIFT * k;
      az += (pz / by) * SHIFT * k;
    }
    sole[0] = ax;
    sole[2] = az;
  }

  /**
   * One leg bent for where its foot goes. One that is up goes along with the hips, the more the higher it is, and one there is nothing to do for is left as it was: bent anew for the place it is in already, a leg
   * that is out straight over the hips points its knee somewhere else from picture to picture.
   */
  private bends(
    s: Sole,
    pose: Pose,
    isSunk: boolean,
    sunk: number,
    limits: JointLimits | undefined,
  ): void {
    if (!isSunk && !isMoved(s)) return;
    const own = smooth((s.high - (LEAVES + LEFT)) / LEFT);
    if (own >= 1) return;
    for (let c = 0; c < 4; c += 1) hung[c] = pose.rotation[s.foot * 4 + c] as number;
    const share = this.laid(s, pose, own, sunk, limits);
    this.hangs(s, pose, own, sunk, share);
  }

  /**
   * A foot in the air hangs from its shin as the movement had it, and is laid flat as it comes down. Kept as flat as the floor all the way, its toes were pulled up by thirty degrees over every step, going down as well.
   * It goes about its ball, whose way over the edge of the step was found already. `share` is how much of the ground it was laid along: from there it hangs, and not from all of it, or it tipped by thirty degrees in the picture its ankle came to its end.
   */
  private hangs(s: Sole, pose: Pose, own: number, sunk: number, share: number): void {
    const { free } = s;
    if (free <= 0) return;
    const { rotation } = pose;
    for (let c = 0; c < 4; c += 1)
      over[c] = s.above < 0 ? (c === 3 ? 1 : 0) : (turns[s.above * 4 + c] as number);
    joinInto(over, 0, over, 0, rotation, s.thigh * 4);
    joinInto(over, 0, over, 0, rotation, s.shin * 4);
    joinInto(hung, 0, over, 0, hung, 0);
    joinInto(over, 0, over, 0, rotation, s.foot * 4);
    /* From how it is laid to how it would hang, and so much of that. */
    for (let c = 0; c < 3; c += 1) over[c] = -(over[c] as number);
    joinInto(over, 0, hung, 0, over, 0);
    const sign = (over[3] as number) < 0 ? -1 : 1;
    for (let c = 0; c < 3; c += 1) over[c] = (over[c] as number) * sign * free;
    over[3] = 1 - free + (over[3] as number) * sign * free;
    const long = Math.hypot(
      over[0] as number,
      over[1] as number,
      over[2] as number,
      over[3] as number,
    );
    for (let c = 0; c < 4; c += 1) over[c] = (over[c] as number) / long;
    this.bent(s, pose, own, sunk, share, over);
  }

  private laid(
    s: Sole,
    pose: Pose,
    own: number,
    sunk: number,
    limits: JointLimits | undefined,
  ): number {
    this.bent(s, pose, own, sunk, 1);
    if (limits === undefined || !limits.has(s.foot)) return 1;
    /* As much of the ground as its ankle has room for: laid so far and no farther, it is on its ball where it was to be, and only its sole is not flat. */
    const { rotation } = pose;
    const at = s.foot * 4;
    if (limits.pastOf(s.foot, rotation, at) <= SLACK) return 1;
    let little = 0;
    let much = 1;
    for (let half = 0; half < 5; half += 1) {
      const share = (little + much) / 2;
      this.bent(s, pose, own, sunk, share);
      if (limits.pastOf(s.foot, rotation, at) <= SLACK) little = share;
      else much = share;
    }
    this.bent(s, pose, own, sunk, little);
    return little;
  }

  /** The same with so much of its sole laid over, from the pose that was read last. */
  private bent(
    s: Sole,
    pose: Pose,
    own: number,
    sunk: number,
    share: number,
    more: Float64Array | null = null,
  ): void {
    aimed(s, share);
    if (more !== null) {
      joinInto(tilt, 0, more, 0, tilt, 0);
      turnInto(
        ankle,
        0,
        more,
        0,
        (ankle[0] as number) - (ball[0] as number),
        (ankle[1] as number) - (ball[1] as number),
        (ankle[2] as number) - (ball[2] as number),
      );
      for (let c = 0; c < 3; c += 1) ankle[c] = (ankle[c] as number) + (ball[c] as number);
    }
    for (let c = 0; c < 3; c += 1) {
      const goes = c === 1 ? sunk : 0;
      ball[c] = (ball[c] as number) + ((s.at[c] as number) - goes - (ball[c] as number)) * own;
      ankle[c] =
        (ankle[c] as number) + ((s.at[c + 3] as number) - goes - (ankle[c] as number)) * own;
    }
    this.folds(s, sunk);
    bendLeg(s, pose, 0, tilt, this.eases);
  }

  /**
   * Down with a foot whose ankle would be nearer to the hip than a leg folds, where the movement did not have it as near itself. A heel that a run kicks up behind, lifted by the next step as well, met the hip, and there a thigh has no way it points: it spun about in one picture.
   */
  private folds(s: Sole, sunk: number): void {
    const o = s.thigh * 3;
    const [hx, hy, hz] = [places[o] as number, places[o + 1] as number, places[o + 2] as number];
    const x = (ankle[0] as number) - hx;
    const z = (ankle[2] as number) - hz;
    const least = FOLDS * this.leg;
    /* As high as a leg folds to right there, come to less and less from a hand's breadth before it, since a foot that is carried forward comes under there within three pictures. */
    const is = (ankle[1] as number) - hy;
    const off = is + Math.sqrt(Math.max(0, least * least - x * x - z * z));
    /* And never lower than the movement itself has it: who draws a knee up on a floor does. */
    const own = is - ((s.at[4] as number) - sunk - hy);
    const over = Math.min(overBy(off, SOFTLY * this.leg), own);
    if (over <= 0) return;
    ankle[1] = (ankle[1] as number) - over;
    ball[1] = (ball[1] as number) - over;
  }

  /** How much farther down than they are the hips would have to be for a leg to come to its foot, `more` of which its heel does. */
  private lacks(s: Sole, more: number): number {
    /* Of one that is coming down as well, or the hips are late for it. */
    const counts = Math.max(smooth(2 * s.down - 1), s.nears);
    if (counts <= 0) return 0;
    aimed(s);
    const h = s.thigh * 3;
    const x = ((ankle[0] as number) - (places[h] as number)) * size;
    const z = ((ankle[2] as number) - (places[h + 2] as number)) * size;
    const y = ((places[h + 1] as number) - (ankle[1] as number)) * size + (this.sunk[0] as number);
    const long = (between(s.thigh, s.shin) + between(s.shin, s.foot)) * size * STRAIGHT;
    /* One that is posed straighter than that is not pulled out by the ground. */
    const posed = ((places[h + 1] as number) - (s.at[4] as number)) * size;
    const reach = Math.max(Math.sqrt(Math.max(0, long * long - x * x - z * z)), posed) + more;
    return Math.max(0, y - reach) * counts;
  }
}

/** Where a foot goes, from the body, into `ball` and `ankle`, and how its sole is laid over, into `tilt`. */
function aimed(s: Sole, share = 1): void {
  const way = headingOf(s);
  aboutInto(rolled, 0, way[0] as number, 0, way[1] as number, s.roll * share);
  const lean = Math.min(1, TIPS / Math.max(sizeOf(s.leanX, 0, s.leanZ), 1e-9)) * share;
  asBody(s.leanX * lean, 1, s.leanZ * lean);
  ontoInto(tilt, 0, 0, 1, 0, spot[0] as number, spot[1] as number, spot[2] as number);
  joinInto(tilt, 0, tilt, 0, rolled, 0);
  asBody(s.asideX, s.lift, s.asideZ);
  for (let c = 0; c < 3; c += 1) ball[c] = (s.at[c] as number) + (spot[c] as number);
  turnInto(
    ankle,
    0,
    tilt,
    0,
    (s.at[3] as number) - (s.at[0] as number),
    (s.at[4] as number) - (s.at[1] as number),
    (s.at[5] as number) - (s.at[2] as number),
  );
  for (let c = 0; c < 3; c += 1) ankle[c] = (ankle[c] as number) + (ball[c] as number);
}

/** Which way a foot points over the ground, from the body. */
const heading = new Float64Array(2);
function headingOf({ at }: Sole): Float64Array {
  const x = (at[0] as number) - (at[3] as number);
  const z = (at[2] as number) - (at[5] as number);
  const long = sizeOf(x, 0, z);
  heading[0] = long < 1e-6 ? 0 : x / long;
  heading[1] = long < 1e-6 ? 1 : z / long;
  return heading;
}

/** Round a sole: how far ahead of the ankle, in feet, how far aside, and 1 where it carries somebody. */
const ROUND = [
  ...[-0.45, 0, 1],
  ...[-0.35, 0.28, 1],
  ...[-0.35, -0.28, 1],
  ...[1, 0.35, 1],
  ...[1, -0.35, 1],
  ...[1, 0, 1],
  ...[1.5, 0, 0],
];

/** Nearer to where it is to be, as near as so long brings it. */
const toward = (is: number, to: number, rate: number, dtSec: number): number =>
  is + (to - is) * (1 - Math.exp(-rate * dtSec));

const isMoved = (s: Sole): boolean =>
  Math.abs(s.lift) > NOTHING ||
  Math.abs(s.leanX) + Math.abs(s.leanZ) > NOTHING ||
  Math.abs(s.roll) > NOTHING ||
  Math.abs(s.asideX) + Math.abs(s.asideZ) > NOTHING;

const between = (a: number, b: number): number =>
  sizeOf(
    (places[a * 3] as number) - (places[b * 3] as number),
    (places[a * 3 + 1] as number) - (places[b * 3 + 1] as number),
    (places[a * 3 + 2] as number) - (places[b * 3 + 2] as number),
  );

/** One foot of a skeleton that stands as it was built, which is what `places` and `turns` hold. */
function soleOf(leg: LegJoints): Sole {
  const up = new Float64Array(3);
  const [x, y, z, w] = [0, 1, 2, 3].map((c) => turns[leg.foot * 4 + c] as number) as [
    number,
    number,
    number,
    number,
  ];
  turnInto(up, 0, [-x, -y, -z, w], 0, 0, 1, 0);
  const across = (c: number): number =>
    (places[leg.toe * 3 + c] as number) - (places[leg.foot * 3 + c] as number);
  return {
    ...leg,
    fold: foldOf(leg.thigh),
    ball: places[leg.toe * 3 + 1] as number,
    ankle: places[leg.foot * 3 + 1] as number,
    long: within(sizeOf(across(0), 0, across(2)), 0.02, 10),
    up,
    at: new Float64Array(6),
    was: new Float64Array(3),
    lift: 0,
    leanX: 0,
    leanZ: 0,
    roll: 0,
    asideX: 0,
    asideZ: 0,
    nears: 0,
    free: 0,
    high: 0,
    down: 0,
  };
}
