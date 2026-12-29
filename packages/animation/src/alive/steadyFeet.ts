/**
 * Feet that stay where they stand.
 *
 * A movement says where a foot is from the body. Once it stands there it is held to its place on the ground, whatever the hips do
 * over it, and the leg is bent to fit. When the body has gone too far from it, by a push or a turn, the foot is picked up and put
 * down again, and it never slides there.
 *
 * From one movement into the next it is the foot's place that goes over and not the turns of the leg above it. Turns that fade
 * while the hips are already on their way drag a standing foot along and take a stepping one through the floor.
 *
 * A foot is taken to stand where its ball is as low as it was built and it does not go over the ground faster than anybody drags
 * one, or has gone nowhere from the body for a moment, as in a stance that somebody is thrown back in. Nobody has to say which
 * frames those are, so it works for a clip nobody looked at, and a movement that drags its feet is seen to step instead. A foot
 * that is fast and low is picked up as it goes. What that costs is somebody who is meant to slide, on ice or on their knees, who
 * says they are not `on` their feet.
 *
 * **Whatever comes after it moves them again**: an ankle kept to how far it goes takes its foot along, and so does a body that is
 * drawn aside or a leg kept out of somebody else's. `putBack` is for the end of all that.
 */
import type { Joint } from '@driftengine/drft';

import { sizeOf } from '../ikMath.ts';
import type { JointLimits } from '../limits.ts';
import type { Pose } from '../pose.ts';
import { asBody, body, centre, inBody, inWorld, size, spot, standAt } from './bodyPlace.ts';
import { smooth } from './footing.ts';
import type { LegJoints } from './legBend.ts';
import { ankle, ball, bendLeg } from './legBend.ts';
import type { PersonJoints, SideJoints } from './standing.ts';
import { jointOf, places, standIn, turnInto, within, wrapped } from './standing.ts';

/** How far a body goes from a standing foot before the foot comes too, in metres for legs of 0.8, and how far round, in radians. */
const FAR = 0.1;
const ROUND = 0.55;
/** How much farther than that while the other one is off the ground: feet step one at a time, or it would be a hop. */
const WAITS = 1.8;
/** How long one that is picked up waits for its stride to come ahead to it, in seconds, and how much farther before that it is at most. */
const WAITS_FOR = 0.4;
const MOST = 0.12;
const EASES = 0.4;
/** A foot whose stride has it farther behind than this, in metres for legs of 0.8, is kicked back, and goes. */
const KICKED = 0.22;
/** How long a foot takes to be put right, in seconds, and how high it is picked up for it. */
const AGAIN = 7 / 60;
const LIFT = 0.035;
/** A foot this far off when a movement begins, in metres, is in the air and swings down on its leg. One nearer goes by its place. */
const NEAR = 0.32;
const OFF = 0.62;
/**
 * How much farther out than its movement has it a leg may be wanted that cannot go there, in metres, before its foot is let go. Nobody is
 * pulled off the ground by a leg that is out straight because they stand so: let go for that, set down and let go again, their feet marched
 * on the spot eight times a second. Less than this and the foot is short of its place by that, along its leg.
 */
const SHORT = 0.01;
/** How much higher than it was built a ball may be and still stand. */
const LOW = 0.014;
/** Drawn this much higher than that as a movement begins, it has yet to come down before it stands anywhere. */
const DOWN = 0.053;
/** Slower than this from the body, in metres a second, a foot is still; and faster than this over the ground nobody drags one. */
const SLOW = 0.42;
const DRAGS = 2.4;
/** And so much of the body's own pace beside that: no gait goes back over the ground quite as evenly as the ground does. */
const SLIPS = 0.35;
/** A foot that goes faster than this, in metres a second, is picked up for it: so much for each more, and so much at the most. */
const PACE = 1.32;
const PICKS = 0.0125;
const PICKED = 0.06;
/** How long a foot is still from the body before it is taken to stand there, in seconds: longer than a step takes to turn about. */
const STILL = 0.08;
/** Farther than this in a frame, in metres, nobody walked: they were put there. */
const PUT = 1.5;
/**
 * How often a foot is put back and its joints kept again, where they are kept: each time the leg over it leans a little otherwise, and the
 * ankle is that little past its end. After three it is a tenth of a degree.
 */
const ROUNDS = 3;
/** Nearer than this to its place, in metres, a foot is there. */
const THERE = 1e-4;

/** What is known of the body on a frame. One object may be kept and written to again. */
export interface FeetNow {
  /** On its feet: not in the air, lying, held by somebody or sitting on something. Off, the feet go where the movement has them. */
  readonly on: boolean;
  /**
   * How much of the movement before is still in the pose, from 1 as a new one begins to 0, and the pose the new one has by itself.
   * Without one before it, 0 and null.
   */
  readonly left: number;
  readonly told: Pose | null;
}

/** What was done to a body since its feet were put where they stand. One object may be kept and written to again. */
export interface PutBack {
  /** What its joints were kept to, and are again: where an ankle goes no farther round, the foot turns on its ball. */
  readonly limits?: JointLimits | undefined;
  /**
   * How far something may have pushed a standing foot before that foot steps out of its way, in metres for legs of 0.8, and stands where it was
   * pushed to: somebody else's leg. Left out, it stands whatever is done to it.
   */
  readonly gives?: number | undefined;
}
/** How much farther than `FAR` a foot may be ahead of its stride, in metres for legs of 0.8. */
const AHEAD = 0.12;
/**
 * A foot in the air goes round the one that stands: this far beside it while it is within `BY` of it the way they face, and less from there to `PAST`. How fast it is taken aside for that, in metres
 * a second. **A foot that is held makes the other one late**, which then passes when its stride has it back in the middle, and one leg goes through the other.
 */
const BESIDE = 0.135;
const BY = 0.18;
const PAST = 0.5;
const PASSES = 0.05;
const ASIDE = 3;
const NOTHING: PutBack = {};
/** Which way the body goes over the ground, of length one or nought. */
const way = new Float64Array(2);

interface Foot extends LegJoints {
  /** How high its ball is, standing as it was built, and its ankle. */
  readonly ball: number;
  readonly ankle: number;
  held: boolean;
  lifts: boolean;
  stands: boolean;
  /** On its way down out of the air as a movement began, and not there yet: it stands where that puts it and not before. */
  comes: boolean;
  /** Where its ball is held and the way the foot points, both in the world. */
  readonly place: Float64Array;
  readonly toward: Float64Array;
  /** How far the movement's own foot went over the ground in this frame, and how much of that the way the body goes. */
  readonly went: Float64Array;
  along: number;
  /** How far it is taken to its own side, round the one that stands. */
  aside: number;
  /** How far it is before its stride yet, since it was picked up. Not a number until that is known. */
  ahead: number;
  more: number;
  /** What was left of the difference when it was let go, in the world and as a turn, and how long ago that was. */
  readonly rest: Float64Array;
  restTurn: number;
  since: number;
  /** Where its ball was drawn last, in the world, and how far that was from where the movement that then began has it. */
  readonly last: Float64Array;
  readonly off: Float64Array;
  /** How much of that is made up by its place, and not by the turns of its leg. */
  by: number;
  /** Where the movement itself has its ball, from the body and in the world, and how high its ankle. */
  readonly said: Float64Array;
  readonly was: Float64Array;
  saidAnkle: number;
  /** For how long it has been still from the body, in seconds, and how high it is picked up for how fast it goes. */
  still: number;
  picked: number;
  /** How far from where the movement has it something pushed it before it came down there, in the world: it has not strayed for being so. */
  readonly given: Float64Array;
  /** How far it was off that in this frame, from the body, while it stood. */
  offX: number;
  offZ: number;
  offRound: number;
  /** It was let go of because something pushed it, and goes where that has it. */
  isPushed: boolean;
  /** How much of its place is its own, from 1 where it stands or steps down to 0 where it goes with whatever else is done to its leg. */
  firm: number;
  /** Something else had it somewhere else than it was to be, and `last` is there: see `putBack`. */
  isAside: boolean;
}

/** The feet of one body, held to where they stand while it turns or is pushed over them, and stepping when it has gone too far. */
export class SteadyFeet {
  private readonly feet: readonly [Foot, Foot];
  /** The legs of whoever this is, in their own metres. */
  private readonly leg: number;
  private begun = false;
  private known = false;
  private isOn = false;
  private readonly at = new Float64Array(3);

  /** `rest` is the skeleton standing as it was built, its soles on the ground at nought. */
  constructor(
    private readonly joints: readonly Joint[],
    { left, right }: Pick<PersonJoints, 'left' | 'right'>,
    rest: Pose,
  ) {
    standIn(joints, rest);
    this.feet = [footOf(joints, left), footOf(joints, right)];
    const [{ thigh, shin, foot }] = this.feet;
    this.leg = between(thigh, shin) + between(shin, foot);
  }

  /** Another movement begins with the next frame, and the feet are still where the last one left them. */
  begin(): void {
    this.begun = true;
  }

  /**
   * A foot was taken so far over the ground by something of the game's own, in the world, and is there from now on: a belt it stands on, ice, somebody who shoves it. A foot that stands goes on standing there, and one in the air comes
   * down from there.
   *
   * **All that is remembered of it goes along.** Moved in the pose alone it is back in the next picture, and what was a hand's breadth aside is a foot that shakes. What does it in every picture anew, after this and before the
   * pose is drawn, needs `putBack` and not this.
   */
  moves(side: 'left' | 'right', x: number, z: number): void {
    const f = this.feet[side === 'left' ? 0 : 1];
    if (!this.known) return;
    if (f.held)
      for (const one of [f.place, f.given]) {
        one[0] = (one[0] as number) + x;
        one[2] = (one[2] as number) + z;
      }
    else {
      /* Off where its movement has it by what it is now and this, and that is put right as after any step. */
      f.rest[0] = (f.last[0] as number) - (f.was[0] as number) + x;
      f.rest[1] = 0;
      f.rest[2] = (f.last[2] as number) - (f.was[2] as number) + z;
      f.since = 0;
      f.ahead = Number.NaN;
      f.more = f.aside = 0;
    }
    f.last[0] = (f.last[0] as number) + x;
    f.last[2] = (f.last[2] as number) + z;
  }

  /** The body was put somewhere else: nothing of where its feet were is left. */
  settle(): void {
    this.known = this.begun = false;
    for (const f of this.feet) {
      f.held = f.lifts = f.stands = f.comes = f.isAside = f.isPushed = false;
      f.given.fill(0);
      f.restTurn = f.by = f.still = f.picked = f.firm = 0;
      f.rest.fill(0);
      f.since = AGAIN;
    }
  }

  /**
   * Put the feet of a pose where they stand. `at` is where the body is, in the world or in whatever carries it, as a matrix of one
   * size every way. Answers whether it changed the pose, which it leaves as it was to the last bit where it does not.
   */
  step(pose: Pose, at: ArrayLike<number>, dtSec: number, { on, left, told }: FeetNow): boolean {
    const { joints, feet } = this;
    standAt(at);
    const k = (this.leg / 0.8) * size;
    const rose = (centre[1] as number) - (this.at[1] as number);
    /*
     * Over the ground, and not up: whoever climbs a step is lifted by it, and their feet with them. Counted as a pace of its own, a foot that stood was let go of on every stair, a hand's breadth back in one picture.
     */
    const went = sizeOf(
      (centre[0] as number) - (this.at[0] as number),
      0,
      (centre[2] as number) - (this.at[2] as number),
    );
    if (this.known && sizeOf(went, rose, 0) > PUT * k) this.settle();

    /* What the movement itself has each foot do, before anything of the last one is mixed into it. */
    standIn(joints, told ?? pose);
    this.look(feet[0], k, dtSec, went);
    this.look(feet[1], k, dtSec, went);
    this.ahead(went);
    this.at.set(centre);
    this.known = true;
    this.begun = false;
    this.isOn = on;

    if (told !== null) standIn(joints, pose);
    const share = on && told !== null ? within(left, 0, 1) : 0;
    const one = this.put(feet[0], feet[1], pose, k, dtSec, on, share);
    const other = this.put(feet[1], feet[0], pose, k, dtSec, on, share);
    return one || other;
  }

  /**
   * Put the feet back that `step` had stand, or on their way to where they will, once something else has been at the pose or has moved the
   * body: in the same frame, after all of that and before it is drawn. The ball goes to its place, the sole stays turned as it was left, and the leg
   * is bent to fit. A foot in the air is left where it is, but for one that was taken through the floor. `at` is as for `step`.
   *
   * Answers whether it changed the pose, which it leaves as it was to the last bit where nothing was done to them.
   */
  putBack(pose: Pose, at: ArrayLike<number>, { limits, gives }: PutBack = NOTHING): boolean {
    if (!this.known || !this.isOn) return false;
    const { joints, feet } = this;
    standAt(at);
    const rounds = limits === undefined ? 1 : ROUNDS;
    let isAny = false;
    for (let round = 1; round <= rounds; round += 1) {
      standIn(joints, pose);
      if (round === 1 && gives !== undefined) {
        const most = (gives * this.leg * size) / 0.8;
        this.giveWay(feet[0], feet[1], most);
        this.giveWay(feet[1], feet[0], most);
      }
      const keeps = round < rounds ? limits : undefined;
      const one = this.back(feet[0], pose, keeps);
      const other = this.back(feet[1], pose, keeps);
      if (!one && !other) break;
      isAny = true;
    }
    if (isAny) standIn(joints, pose);
    this.see(feet[0]);
    this.see(feet[1]);
    return isAny;
  }

  /** A foot that was pushed too far for it to stand there any longer let go: it goes with what pushes it, picked up, and comes down where that leaves it. */
  private giveWay(f: Foot, other: Foot, most: number): void {
    if (!f.held || (other.lifts && !other.held)) return;
    inBody(f.place);
    const x = (places[f.toe * 3] as number) - (spot[0] as number);
    const z = (places[f.toe * 3 + 2] as number) - (spot[2] as number);
    if (sizeOf(x, 0, z) * size <= most) return;
    f.isPushed = true;
    this.letGo(f, f.offX, f.offZ, f.offRound, true);
  }

  /** Where a foot that stands nowhere is drawn after all, so that it comes down from there and not from where it was to be. */
  private see(f: Foot): void {
    if (f.held) return;
    inWorld(
      places[f.toe * 3] as number,
      places[f.toe * 3 + 1] as number,
      places[f.toe * 3 + 2] as number,
    );
    f.isAside =
      Math.abs((spot[0] as number) - (f.last[0] as number)) +
        Math.abs((spot[2] as number) - (f.last[2] as number)) >
      THERE;
    if (f.isAside) f.last.set(spot);
  }

  /** One foot to where it was drawn, by as much as its ball is off, and its leg after it. */
  private back(f: Foot, pose: Pose, limits: JointLimits | undefined): boolean {
    inBody(f.last);
    const u = f.firm * f.firm * (3 - 2 * f.firm);
    const y = places[f.toe * 3 + 1] as number;
    const dx = u * ((spot[0] as number) - (places[f.toe * 3] as number));
    const dz = u * ((spot[2] as number) - (places[f.toe * 3 + 2] as number));
    const low = Math.min(f.ball, spot[1] as number);
    let dy = Math.max(u * ((spot[1] as number) - y), low - y);
    /* A sole that was tipped back by its ankle stands on its heel. */
    const heel = (places[f.foot * 3 + 1] as number) + dy;
    dy += Math.max(0, Math.min(f.ankle * 0.8, f.saidAnkle) - heel);
    if ((Math.abs(dx) + Math.abs(dy) + Math.abs(dz)) * size < THERE) return false;
    spot[0] = dx;
    spot[1] = dy;
    spot[2] = dz;
    for (let c = 0; c < 3; c += 1) {
      ball[c] = (places[f.toe * 3 + c] as number) + (spot[c] as number);
      ankle[c] = (places[f.foot * 3 + c] as number) + (spot[c] as number);
    }
    bendLeg(f, pose, 0);
    if (limits !== undefined) {
      limits.hold(f.thigh, pose.rotation, f.thigh * 4);
      limits.hold(f.shin, pose.rotation, f.shin * 4);
      limits.hold(f.foot, pose.rotation, f.foot * 4);
      limits.hold(f.toe, pose.rotation, f.toe * 4);
    }
    return true;
  }

  /** Whether a movement has a foot stand, and as one begins, how far that is from where the foot was drawn. */
  private look(f: Foot, k: number, dtSec: number, went: number): void {
    const x = places[f.toe * 3] as number;
    const y = places[f.toe * 3 + 1] as number;
    const z = places[f.toe * 3 + 2] as number;
    inWorld(x, y, z);
    const low = (y - f.ball) * size < LOW * k;
    if (!this.known || this.begun) {
      /* How fast it goes is not known yet. One that is down is believed to stand. */
      f.still = low ? STILL : 0;
      f.stands = low;
      if (this.known) {
        for (let c = 0; c < 3; c += 1) f.off[c] = (f.last[c] as number) - (spot[c] as number);
        const far = sizeOf(f.off[0] as number, f.off[1] as number, f.off[2] as number) / k;
        const u = within((far - NEAR) / (OFF - NEAR), 0, 1);
        f.by = 1 - u * u * (3 - 2 * u);
        f.comes = (f.off[1] as number) > DOWN * k;
      }
    } else if (dtSec > 1e-5) {
      const own = (sizeOf(x - (f.said[0] as number), 0, z - (f.said[2] as number)) * size) / dtSec;
      const over =
        sizeOf(
          (spot[0] as number) - (f.was[0] as number),
          (y - (f.said[1] as number)) * size,
          (spot[2] as number) - (f.was[2] as number),
        ) / dtSec;
      f.still = own < SLOW * k ? f.still + dtSec : 0;
      const slips = (went * SLIPS) / dtSec;
      f.stands = low && (f.still >= STILL || over < DRAGS * k + slips);
      /* One that goes along the floor fast goes over it, and is down again sooner than it was up. */
      const fast = low && !f.stands ? within((over - PACE * k - slips) * PICKS, 0, PICKED * k) : 0;
      const wants = Math.max(0, fast - (y - f.ball) * size);
      f.picked += (wants - f.picked) * (1 - Math.exp(-dtSec * (wants > f.picked ? 25 : 45)));
    }
    f.said[0] = x;
    f.said[1] = y;
    f.said[2] = z;
    f.saidAnkle = places[f.foot * 3 + 1] as number;
    f.went[0] = this.known && !this.begun ? (spot[0] as number) - (f.was[0] as number) : 0;
    f.went[1] = this.known && !this.begun ? (spot[2] as number) - (f.was[2] as number) : 0;
    f.was.set(spot);
  }

  /** How far to its own side a foot in the air is taken so that it does not go through the leg that stands, from the body. */
  private round(f: Foot, other: Foot, x: number, z: number, k: number, dtSec: number): number {
    let lacks = 0;
    const side = f === this.feet[0] ? 1 : -1;
    if (other.held) {
      inBody(other.place);
      const past = (Math.abs(z - (spot[2] as number)) * size) / k;
      const u = within((past - BY) / (PAST - BY), 0, 1);
      const wide = ((BESIDE + (PASSES - BESIDE) * u * u * (3 - 2 * u)) * k) / size;
      lacks = past < PAST ? Math.max(0, wide - (x - (spot[0] as number)) * side) : 0;
    }
    const most = (ASIDE * k * dtSec) / size;
    f.aside += within(lacks - f.aside, -most, most);
    return f.aside * side;
  }

  /** Which way the body goes over the ground, and how far each foot of the movement goes that way with it. */
  private ahead(went: number): void {
    const x = (centre[0] as number) - (this.at[0] as number);
    const z = (centre[2] as number) - (this.at[2] as number);
    const goes = went > 1e-5 && went < PUT;
    way[0] = goes ? x / went : 0;
    way[1] = goes ? z / went : 0;
    for (const f of this.feet)
      f.along =
        (f.went[0] as number) * (way[0] as number) + (f.went[1] as number) * (way[1] as number);
  }

  /** One foot where it belongs on this frame, its leg after it. */
  private put(
    f: Foot,
    other: Foot,
    pose: Pose,
    k: number,
    dtSec: number,
    on: boolean,
    share: number,
  ): boolean {
    for (let c = 0; c < 3; c += 1) {
      ball[c] = places[f.toe * 3 + c] as number;
      ankle[c] = places[f.foot * 3 + c] as number;
    }
    /* By its place from the movement before, as much of it as there is left of that, and not through the floor on the way. */
    let moved = 0;
    if (share > 0 && f.by > 0) {
      asBody(
        (f.off[0] as number) * share,
        (f.off[1] as number) * share,
        (f.off[2] as number) * share,
      );
      for (let c = 0; c < 3; c += 1) {
        const by = f.by * ((f.said[c] as number) + (spot[c] as number) - (ball[c] as number));
        moved += Math.abs(by);
        ball[c] = (ball[c] as number) + by;
        ankle[c] = (ankle[c] as number) + by;
      }
    }
    if (share > 0) {
      const under = Math.max(
        0,
        Math.min(f.ball - (0.004 * k) / size, f.said[1] as number) - (ball[1] as number),
        Math.min(f.ankle * 0.8, f.saidAnkle) - (ankle[1] as number),
      );
      moved += under;
      ball[1] = (ball[1] as number) + under;
      ankle[1] = (ankle[1] as number) + under;
    }
    const x = ball[0] as number;
    const z = ball[2] as number;
    const turn = Math.atan2(x - (ankle[0] as number), z - (ankle[2] as number));

    f.comes &&=
      share > 0 &&
      sizeOf(x - (f.said[0] as number), 0, z - (f.said[2] as number)) * size > FAR * k * 0.3;
    const stands = on && f.stands && !f.comes;
    let dx = 0;
    let dz = 0;
    let round = 0;
    let up = 0;
    if (f.held) {
      inBody(f.place);
      dx = (spot[0] as number) - x;
      dz = (spot[2] as number) - z;
      asBody(f.toward[0] as number, f.toward[1] as number, f.toward[2] as number);
      round = wrapped(Math.atan2(spot[0] as number, spot[2] as number) - turn);
      const far = other.lifts && !other.held ? WAITS : 1;
      asBody(f.given[0] as number, f.given[1] as number, f.given[2] as number);
      let gx = dx - (spot[0] as number);
      let gz = dz - (spot[2] as number);
      /* One that is ahead of its stride has not strayed: they are on their way over it. Picked up for that it was set down farther back. */
      asBody(way[0] as number, 0, way[1] as number);
      const before = gx * (spot[0] as number) + gz * (spot[2] as number);
      if (before > 0) {
        const spared = Math.min(before, (AHEAD * k) / size);
        gx -= spared * (spot[0] as number);
        gz -= spared * (spot[2] as number);
      }
      const strayed = sizeOf(gx, 0, gz) * size > FAR * k * far || Math.abs(round) > ROUND * far;
      f.offX = dx;
      f.offZ = dz;
      f.offRound = round;
      if (!stands || strayed) this.letGo(f, dx, dz, round, stands);
    }
    if (!f.held) {
      f.since += dtSec;
      const u = within((f.since + 1e-6) / AGAIN, 0, 1);
      const left = (1 - u) * (1 - u) * (1 + 2 * u);
      /*
       * One that is picked up is where it stood and the stride has gone on without it, back under the body. It waits for that to come ahead again: taken to it at once, it went
       * back over the ground as it rose, a hand's breadth or two at every step.
       */
      const before =
        (f.rest[0] as number) * (way[0] as number) + (f.rest[2] as number) * (way[1] as number);
      let more = 0;
      if (!f.lifts && before > 1e-4 && f.since < WAITS_FOR) {
        /* Not one whose leg is thrown back far behind them, as a run begins: that is where it goes. */
        const waits = 1 - smooth((before - KICKED * k) / (KICKED * k));
        const was = Number.isNaN(f.ahead) ? before : f.ahead;
        const there = Math.min(before + MOST * k, was - f.along);
        more = Math.max(0, there - before * left) * waits;
        f.ahead = before * left + more;
      }
      /* And what is left of that is let go of slowly, however it ends. */
      more = f.more = Math.max(more, f.more - EASES * k * dtSec);
      asBody(
        (f.rest[0] as number) * left + (way[0] as number) * more,
        (f.rest[1] as number) * left,
        (f.rest[2] as number) * left + (way[1] as number) * more,
      );
      dx = spot[0] as number;
      dz = spot[2] as number;
      round = f.restTurn * left;
      if (f.lifts && u < 1) up = (Math.sin(Math.PI * u) * LIFT * k) / size;
      up = Math.max(up, f.picked / size);
      if (!on) {
        dx = dz = round = up = 0;
        f.rest.fill(0);
        f.restTurn = 0;
      } else if (stands && (u >= 1 || !f.lifts)) {
        /* Down, and nothing left to put right: this is its place. */
        f.held = true;
        f.lifts = f.isPushed = false;
        f.given.fill(0);
        if (f.isAside) {
          inBody(f.last);
          dx = (spot[0] as number) - x;
          dz = (spot[2] as number) - z;
          turnInto(f.given, 0, body, 0, dx * size, 0, dz * size);
        }
        f.offX = dx;
        f.offZ = dz;
        f.offRound = round;
        inWorld(x + dx, ball[1] as number, z + dz);
        f.place.set(spot);
        turnInto(f.toward, 0, body, 0, Math.sin(turn + round), 0, Math.cos(turn + round));
      }
    }
    if (on && !f.held) dx += this.round(f, other, x + dx, z + dz, k, dtSec);
    else f.aside = 0;
    const y = (ball[1] as number) + up;
    inWorld(x + dx, y, z + dz);
    f.last.set(spot);
    f.isAside = false;
    /* On its way to where it will stand, a foot goes there. The same foot of a kick was let go of too, and that is no step. */
    const goes = f.held || (f.lifts && stands && f.since < AGAIN && !f.isPushed);
    f.firm = goes ? 1 : Math.max(0, f.firm - dtSec / AGAIN);
    if ((moved + Math.abs(dx) + Math.abs(dz) + up) * size + Math.abs(round) < 1e-4) return false;

    /* The ankle carried round the ball of the foot, and the ball where it belongs. */
    const c = Math.cos(round);
    const s = Math.sin(round);
    const rx = (ankle[0] as number) - x;
    const rz = (ankle[2] as number) - z;
    ankle[0] = x + dx + c * rx + s * rz;
    ankle[1] = (ankle[1] as number) + up;
    ankle[2] = z + dz - s * rx + c * rz;
    const told = fromHip(f, places[f.toe * 3], places[f.toe * 3 + 1], places[f.toe * 3 + 2]);
    const wanted = fromHip(f, x + dx, y, z + dz);
    ball[0] = x + dx;
    ball[1] = y;
    ball[2] = z + dz;
    if (!bendLeg(f, pose, round) && f.held && (wanted - told) * size > SHORT * k)
      this.letGo(f, dx, dz, round, true);
    return true;
  }

  /** Let a foot go, with what it was off by to be put right, picked up for it if the movement still has it stand. */
  private letGo(f: Foot, dx: number, dz: number, round: number, lifts: boolean): void {
    f.held = false;
    f.since = 0;
    f.ahead = Number.NaN;
    f.more = 0;
    f.lifts = lifts;
    turnInto(f.rest, 0, body, 0, dx * size, 0, dz * size);
    f.restTurn = round;
  }
}

/** How far a place of the body is from where a leg hangs. */
const fromHip = (f: Foot, x = 0, y = 0, z = 0): number =>
  sizeOf(
    x - (places[f.thigh * 3] as number),
    y - (places[f.thigh * 3 + 1] as number),
    z - (places[f.thigh * 3 + 2] as number),
  );

const between = (a: number, b: number): number =>
  sizeOf(
    (places[a * 3] as number) - (places[b * 3] as number),
    (places[a * 3 + 1] as number) - (places[b * 3 + 1] as number),
    (places[a * 3 + 2] as number) - (places[b * 3 + 2] as number),
  );

/** One leg of a skeleton that stands as it was built, which is what `places` holds. */
function footOf(joints: readonly Joint[], side: SideJoints): Foot {
  const thigh = jointOf(joints, side.thigh);
  const shin = jointOf(joints, side.shin);
  const foot = jointOf(joints, side.foot);
  const toe = jointOf(joints, side.toe);
  const chain = [thigh, shin, foot, toe];
  chain.forEach((j, i) => {
    if (i > 0 && (joints[j] as Joint).parent !== chain[i - 1])
      throw new Error(
        `SteadyFeet: ${(joints[j] as Joint).name} does not hang from ${(joints[chain[i - 1] as number] as Joint).name}, and a leg is bent as a thigh, a shin and a foot`,
      );
  });
  return {
    thigh,
    shin,
    foot,
    toe,
    above: (joints[thigh] as Joint).parent,
    ball: places[toe * 3 + 1] as number,
    ankle: places[foot * 3 + 1] as number,
    held: false,
    lifts: false,
    stands: false,
    comes: false,
    place: new Float64Array(3),
    toward: new Float64Array(3),
    rest: new Float64Array(3),
    restTurn: 0,
    since: AGAIN,
    went: new Float64Array(2),
    aside: 0,
    along: 0,
    ahead: Number.NaN,
    more: 0,
    last: new Float64Array(3),
    off: new Float64Array(3),
    by: 0,
    said: new Float64Array(3),
    was: new Float64Array(3),
    saidAnkle: 0,
    still: 0,
    picked: 0,
    isAside: false,
    firm: 0,
    given: new Float64Array(3),
    offX: 0,
    offZ: 0,
    offRound: 0,
    isPushed: false,
  };
}
