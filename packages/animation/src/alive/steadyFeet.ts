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
 * Whoever stands and turns, or stops, steps from standing still to standing still (`StillStep`), and the knee over any foot that is picked up goes as evenly as the foot (`EvenKnee`). A foot that is in the air as another movement begins keeps the speed it has.
 *
 * **It has to be told what it cannot see, by whoever mixes the movements** (`PersonBody` does): `begin` in the picture another movement begins, and until that is all there is, how much of the last is `left` in the pose and the pose the new one has by itself, `told`. Without those a foot of the last movement is taken for one of the new:
 * of somebody who sets off to a run it was off its way more than twice as often. And **a run that is played faster than the body goes** slides under them, which is held to the ground here and seen as feet that are let go of early: whoever plays it has it go as fast as the body really does, from the first step on. What is in a stride's way is asked of `wall`, where a game says it: a foot stops before that and stands there. An edge it would come down on is for `UnevenGround`.
 *
 * **Whatever comes after it moves them again**: an ankle kept to how far it goes takes its foot along, and so does a body that is
 * drawn aside or a leg kept out of somebody else's. `putBack` is for the end of all that.
 */
import type { Joint } from '@driftengine/drft';

import { sizeOf } from '../ikMath.ts';
import type { JointLimits } from '../limits.ts';
import { Settling } from '../settling.ts';
import type { Pose } from '../pose.ts';
import { asBody, body, centre, inBody, inWorld, size, spot, standAt } from './bodyPlace.ts';
import { smooth } from './footing.ts';
import { EvenKnee } from './evenKnee.ts';
import type { FootTold } from './evenKnee.ts';
import type { LegJoints } from './legBend.ts';
import { ankle, ball, bendLeg, foldOf } from './legBend.ts';
import type { PersonJoints, SideJoints } from './standing.ts';
import { StillStep } from './stillStep.ts';
import type { BodyWent } from './stillStep.ts';
import { WallBefore } from './wallBefore.ts';
import type { WallAt } from './wallBefore.ts';
import { jointOf, ontoInto, places, standIn, turnInto, within, wrapped } from './standing.ts';

/** How far a body goes from a standing foot before the foot comes too, in metres for legs of 0.8, and how far round, in radians. */
const FAR = 0.1;
const ROUND = 0.55;
/** And from a pose that says where its feet are. */
const OWN = 0.025;
const OWN_ROUND = 0.12;
/** How much farther than that while the other one is off the ground: feet step one at a time, or it would be a hop. */
const WAITS = 1.8;
/** And round, where the other one will not be down before this one is at the end of what an ankle goes: to wait then is to be dragged along by it. */
const HURRIES = 1.25;
/** How much sooner a foot goes for a body that goes on turning, in seconds, and at the most, in radians. */
const SOON = 1 / 30;
const SOONEST = 0.12;
/** How long one that is picked up waits for its stride to come ahead to it, in seconds, and how much farther before that it is at most. */
const WAITS_FOR = 0.4;
const MOST = 0.12;
/** How much of its stride's own way it is ahead by at the most as it is picked up, in metres. */
const FIRST = 0.02;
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
/** Drawn faster than this over the ground as one begins, in metres a second, a foot is on its way however low it is. */
const FLIES = 1;
/** Lower than this over where it stands, in metres, one that comes down has a leg so straight that its knee has to be asked after. */
const NEARLY = 0.02;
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
/** Nearer than this to its place, in metres, a foot is there. No more than what is lost in working it out: let by a tenth of a millimetre it came and went with every breath, and a knee that is nearly straight, or goes down from there, makes twenty times as much of it. */
const THERE = 1e-6;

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
  /**
   * How much the pose is one that says where its feet are, 0 to 1: on one knee, sitting on their heels, at a machine. Nought unless said, and to be brought up as the pose comes in.
   *
   * **Whoever stands is let by a hand's breadth before a foot steps**, or they would step all the time. A pose that is only right with its feet where it has them is not: held by that, both feet stayed where they were as somebody went down on a knee, and they squatted with both knees in the air. At 1 it is two and a half centimetres, and each foot takes a small step, one after the other.
   */
  readonly ownPlaces?: number | undefined;
  /** What stands in a foot's way, in the world: a foot stops before it. Nothing unless said. */
  readonly wall?: WallAt | undefined;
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
const ASIDE = 26;
const NOTHING: PutBack = {};
/** What the body did in this picture, and what a knee is told of its foot. */
const WENT: BodyWent = { x: 0, z: 0, round: 0, far: 0 };
const hangs = new Float64Array(3);
const WHOLE = new Float64Array(3);
const tilt = new Float64Array(4);
/** How soon a heel is up for an ankle that goes no farther, and down again, by the second. */
const [RISES, SINKS] = [75, 26];
const FOOT: FootTold = { x: 0, y: 0, z: 0, up: 0, steps: false, held: false, flies: false };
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
  readonly gives: Settling;
  /** How high its ankle was as `step` left it, from the body, and how far over that it is because it goes no farther. */
  drawn: number;
  readonly up: Settling;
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
  /** How fast it was drawn to go, how much of that is carried on into the movement that began, in metres a second, and how long ago that was. */
  readonly speed: Float64Array;
  readonly carry: Float64Array;
  begunFor: number;
  carries: boolean;
  /** How high it was over where it stands, before it was picked up for anything. */
  over: number;
  /** How much of that is made up by its place, and not by the turns of its leg. */
  by: number;
  /** Where the movement itself has its ball, from the body and in the world, and how high its ankle. */
  readonly said: Float64Array;
  readonly was: Float64Array;
  saidAnkle: number;
  /** For how long it has been still from the body, in seconds, and how high it is picked up for how fast it goes. */
  quiet: number;
  /** On its way after the body, from where it stood. */
  readonly still: StillStep;
  picked: number;
  /** How far from where the movement has it something pushed it before it came down there, in the world: it has not strayed for being so. */
  readonly given: Float64Array;
  /** How far it was off that in this frame, from the body, while it stood. */
  offX: number;
  offZ: number;
  offRound: number;
  /** How its knee comes after it. */
  readonly knee: EvenKnee;
  /** What keeps it out of a wall. */
  readonly before: WallBefore;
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
  /** Which way the body faced, and how far it went over the ground in this picture. */
  private facing = 0;
  private went = 0;
  private wasKnown = false;
  /** How long the picture is, in seconds. */
  private lasted = 0;
  private wall: WallAt | undefined = undefined;
  /** How far a standing foot may be off, and how far round, in this picture. */
  private far = FAR;
  private turned = ROUND;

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
      f.gives.put(0);
      f.still.moves(x, z, (this.leg / 0.8) * size);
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
      f.restTurn = f.by = f.quiet = f.picked = f.firm = 0;
      f.rest.fill(0);
      f.since = AGAIN;
      f.knee.forget();
      f.before.forget();
      f.up.put(0);
      f.still.stop();
    }
  }

  /**
   * Put the feet of a pose where they stand. `at` is where the body is, in the world or in whatever carries it, as a matrix of one
   * size every way. Answers whether it changed the pose, which it leaves as it was to the last bit where it does not.
   */
  step(
    pose: Pose,
    at: ArrayLike<number>,
    dtSec: number,
    { on, left, told, wall, ownPlaces = 0 }: FeetNow,
  ): boolean {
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
    this.went = this.known ? went : 0;
    this.wasKnown = this.known;
    this.at.set(centre);
    this.known = true;
    this.begun = false;
    this.isOn = on;

    if (told !== null) standIn(joints, pose);
    const share = on && told !== null ? within(left, 0, 1) : 0;
    this.goes(k);
    this.wall = on ? wall : undefined;
    const own = within(ownPlaces, 0, 1);
    this.far = FAR + (OWN - FAR) * own;
    this.turned = ROUND + (OWN_ROUND - ROUND) * own;
    const one = this.put(feet[0], feet[1], pose, k, dtSec, on, share);
    const other = this.put(feet[1], feet[0], pose, k, dtSec, on, share);
    this.lasted = dtSec;
    if (one || other) standIn(joints, pose);
    for (const f of feet) f.drawn = places[f.foot * 3 + 1] as number;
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
    for (const f of feet) if (this.rises(f, pose)) isAny = true;
    this.see(feet[0]);
    this.see(feet[1]);
    return isAny;
  }

  /**
   * How far a heel is up because its ankle goes no farther, on its way there and back and never there at once. An ankle that comes to its end is there in one picture and off it in another, and what makes up for that was as sudden: a heel by six centimetres. For those few pictures the ankle is past its end by what is left.
   */
  private rises(f: Foot, pose: Pose): boolean {
    const o = f.foot * 3;
    const b = f.toe * 3;
    const is = f.held ? ((places[o + 1] as number) - f.drawn) * size : 0;
    f.up.comes(is, is > f.up.one ? RISES : SINKS, this.lasted);
    const off = (f.up.one - is) / size;
    if (!f.held || Math.abs(off) < THERE) return false;
    for (let c = 0; c < 3; c += 1) ball[c] = places[b + c] as number;
    const [x, y, z] = [0, 1, 2].map((c) => (places[o + c] as number) - (ball[c] as number)) as [
      number,
      number,
      number,
    ];
    /* Round the ball of its foot, as a heel goes. */
    const [flat, long] = [sizeOf(x, 0, z), sizeOf(x, y, z)];
    if (flat < 1e-6) return false;
    const high = within(y + off, -0.98 * long, 0.98 * long);
    const k = Math.sqrt(long * long - high * high) / flat;
    ankle[0] = (ball[0] as number) + x * k;
    ankle[1] = (ball[1] as number) + high;
    ankle[2] = (ball[2] as number) + z * k;
    ontoInto(tilt, 0, x, y, z, x * k, high, z * k);
    bendLeg(f, pose, 0, tilt);
    standIn(this.joints, pose);
    return true;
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
      f.quiet = low ? STILL : 0;
      f.stands = low;
      if (this.known) {
        /* What was drawn last was drawn a picture ago, and it was going somewhere. */
        for (let c = 0; c < 3; c += 1)
          f.off[c] = (f.last[c] as number) + (f.speed[c] as number) * dtSec - (spot[c] as number);
        f.begunFor = 0;
        if (!f.held) {
          /* All of what was left of its step is in that. */
          if (f.still.isGoing) f.restTurn = f.still.round;
          f.still.stop();
          f.rest.fill(0);
          f.ahead = Number.NaN;
          f.more = f.picked = 0;
        }
        f.carries = !f.held || !f.stands;
        if (f.carries) f.carry.set(f.speed);
        else f.carry.fill(0);
        const far = sizeOf(f.off[0] as number, f.off[1] as number, f.off[2] as number) / k;
        const u = within((far - NEAR) / (OFF - NEAR), 0, 1);
        f.by = 1 - u * u * (3 - 2 * u);
        f.comes =
          (f.off[1] as number) > DOWN * k ||
          sizeOf(f.speed[0] as number, 0, f.speed[2] as number) > FLIES * k;
      }
    } else if (dtSec > 1e-5) {
      /* How fast it goes in the movement that began is known a picture after, and only what it had beyond that is carried on. */
      if (f.begunFor === 0 && f.carries)
        for (let c = 0; c < 3; c += 1)
          f.carry[c] =
            (f.carry[c] as number) - ((spot[c] as number) - (f.was[c] as number)) / dtSec;
      f.begunFor += dtSec;
      const own = (sizeOf(x - (f.said[0] as number), 0, z - (f.said[2] as number)) * size) / dtSec;
      const over =
        sizeOf(
          (spot[0] as number) - (f.was[0] as number),
          (y - (f.said[1] as number)) * size,
          (spot[2] as number) - (f.was[2] as number),
        ) / dtSec;
      f.quiet = own < SLOW * k ? f.quiet + dtSec : 0;
      const slips = (went * SLIPS) / dtSec;
      f.stands = low && (f.quiet >= STILL || over < DRAGS * k + slips);
      /* One that goes along the floor fast goes over it, and is down again sooner than it was up. */
      const goes = f.comes ? sizeOf(f.speed[0] as number, 0, f.speed[2] as number) : over - slips;
      const fast =
        low && (f.comes || !f.stands) ? within((goes - PACE * k) * PICKS, 0, PICKED * k) : 0;
      const wants = Math.max(0, fast - (f.comes ? f.over : (y - f.ball) * size));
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
    f.gives.comes(lacks, ASIDE, dtSec);
    f.aside = f.gives.one;
    return f.aside * side;
  }

  /** What the body did since the last picture, for a foot that comes after it. */
  private goes(k: number): void {
    const facing = Math.atan2(
      2 * ((body[0] as number) * (body[2] as number) + (body[1] as number) * (body[3] as number)),
      1 - 2 * ((body[0] as number) ** 2 + (body[1] as number) ** 2),
    );
    WENT.x = ((way[0] as number) * this.went) / k;
    WENT.z = ((way[1] as number) * this.went) / k;
    WENT.round = this.wasKnown ? wrapped(facing - this.facing) : 0;
    this.facing = facing;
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
      const on2 = f.begunFor * carried(share);
      asBody(
        (f.off[0] as number) * share + (f.carry[0] as number) * on2,
        (f.off[1] as number) * share + (f.carry[1] as number) * on2,
        (f.off[2] as number) * share + (f.carry[2] as number) * on2,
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
    let x = ball[0] as number;
    let z = ball[2] as number;
    const turn = Math.atan2(x - (ankle[0] as number), z - (ankle[2] as number));

    /* It is there when it is near, and no faster than a foot is that comes down: held as it flew by, it stopped from five metres a second. */
    f.comes &&=
      (share > 0 &&
        sizeOf(x - (f.said[0] as number), 0, z - (f.said[2] as number)) * size > FAR * k * 0.3) ||
      sizeOf(f.speed[0] as number, 0, f.speed[2] as number) > DRAGS * k;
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
      const strayed =
        sizeOf(gx, 0, gz) * size > this.far * k * far ||
        turnsOff(f, round, dtSec) > this.turned * (far > 1 ? waitsRound(round, other, dtSec) : 1);
      f.offX = dx;
      f.offZ = dz;
      f.offRound = round;
      if (!stands || strayed) {
        this.letGo(f, dx, dz, round, stands);
        if (stands && f.quiet >= STILL) {
          /* To where the movement that began has it, and not to where it is on its way there. */
          const toX = (f.said[0] as number) - x;
          const toZ = (f.said[2] as number) - z;
          f.off[0] = f.off[2] = f.carry[0] = f.carry[2] = 0;
          f.by = 1;
          x += toX;
          z += toZ;
          dx -= toX;
          dz -= toZ;
          ball[0] = x;
          ball[2] = z;
          ankle[0] = (ankle[0] as number) + toX;
          ankle[2] = (ankle[2] as number) + toZ;
          this.stepsStill(f, x, z, dx, dz, round, k);
        }
      }
    }
    /* From here on it comes down in this picture, where it does. */
    const stood = f.held;
    const { still } = f;
    /* One that its movement lifts or takes along itself after all goes on from there as any other does. */
    if (still.isGoing && (!stands || !on || f.isPushed)) {
      this.hangs(f, x, z, k);
      dx = spot[0] as number;
      dz = spot[2] as number;
      f.picked = Math.max(f.picked, still.high * k);
      this.letGo(f, dx, dz, still.round, false);
      still.stop();
    }
    if (still.isGoing) {
      WENT.far = (sizeOf(x, 0, z) * size) / k;
      f.since += dtSec;
      const isDown = still.step(WENT, dtSec);
      this.hangs(f, x, z, k);
      dx = spot[0] as number;
      dz = spot[2] as number;
      round = still.round;
      up = (still.high * k) / size;
      if (isDown) {
        still.stop();
        this.lands(f, x, z, dx, dz, turn, round);
      }
    } else if (!f.held) {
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
        /*
         * In the picture it is let go of that has what its stride went in it already, so it is ahead by that much: a centimetre at a walk, which then has less to wait for and goes back less. Taken off, a leg that is left behind was out straight for longer. And no more than that: of a run that is played at its full pace over somebody who only just sets off it was nine, ahead in one picture and back in the next.
         */
        const isFirst = Number.isNaN(f.ahead);
        const was = isFirst ? before : f.ahead;
        const went = isFirst ? Math.max(f.along, -FIRST * k) : f.along;
        const there = Math.min(before + MOST * k, was - went);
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
        if (f.isAside) {
          inBody(f.last);
          dx = (spot[0] as number) - x;
          dz = (spot[2] as number) - z;
        }
        const isAside = f.isAside;
        this.lands(f, x, z, dx, dz, turn, round);
        if (isAside) turnInto(f.given, 0, body, 0, dx * size, 0, dz * size);
      }
    }
    /* Of one that was let by on its way. Whoever stands with their feet together stands so. */
    const lands = f.held && !stood && f.aside !== 0;
    if (on && (!f.held || lands)) {
      const by = this.round(f, other, x + dx, z + dz, k, dtSec);
      dx += by;
      /*
       * In the picture it comes down as well. What is done to a foot in the air was not done to one that stands, and it stands by then: so it was put where its stride alone had it, and sprang back by all of that as it touched the ground. It stands where it came down, and has not strayed for being there.
       */
      if (lands) {
        turnInto(WHOLE, 0, body, 0, by * size, 0, 0);
        for (const one of [f.place, f.given])
          for (let c = 0; c < 3; c += 1) one[c] = (one[c] as number) + (WHOLE[c] as number);
        f.offX = dx;
        f.gives.put((f.aside = 0));
      }
    } else f.gives.put((f.aside = 0));
    if (this.wall !== undefined) {
      this.stops(f, this.wall, x + dx, z + dz, turn + round, k, dtSec);
      dx += spot[0] as number;
      dz += spot[2] as number;
    } else f.before.forget();
    const y = (ball[1] as number) + up;
    inWorld(x + dx, y, z + dz);
    if (dtSec > 0)
      for (let c = 0; c < 3; c += 1)
        f.speed[c] = this.wasKnown ? ((spot[c] as number) - (f.last[c] as number)) / dtSec : 0;
    f.last.set(spot);
    f.over = Math.max(0, (ball[1] as number) - f.ball) * size;
    f.isAside = false;
    /* On its way to where it will stand, a foot goes there. The same foot of a kick was let go of too, and that is no step. */
    const goes = f.held || (f.lifts && stands && f.since < AGAIN && !f.isPushed);
    f.firm = goes ? 1 : Math.max(0, f.firm - dtSec / AGAIN);
    f.knee.takes(f, f.quiet >= STILL);

    /* The ankle carried round the ball of the foot, and the ball where it belongs. */
    const c = Math.cos(round);
    const s = Math.sin(round);
    const rx = (ankle[0] as number) - x;
    const rz = (ankle[2] as number) - z;
    ankle[0] = x + dx + c * rx + s * rz;
    ankle[2] = z + dz - s * rx + c * rz;
    if (on) {
      FOOT.x = x + dx;
      FOOT.y = y;
      FOOT.z = z + dz;
      FOOT.up = up;
      FOOT.held = f.held;
      FOOT.flies = !f.held && !f.stands;
      FOOT.steps = (f.lifts && f.stands) || (f.comes && f.over < NEARLY * k);
      f.knee.carry(f, FOOT, dtSec);
    } else f.knee.forget();
    const isLeft = (moved + Math.abs(dx) + Math.abs(dz) + up) * size + Math.abs(round) < THERE;
    if (isLeft && !f.knee.isBusy) return false;
    const told = fromHip(f, places[f.toe * 3], places[f.toe * 3 + 1], places[f.toe * 3 + 2]);
    const wanted = fromHip(f, x + dx, y, z + dz);
    ball[0] = x + dx;
    ball[1] = y;
    ball[2] = z + dz;
    if (!bendLeg(f, pose, round, f.knee.tilt) && f.held && (wanted - told) * size > SHORT * k)
      this.letGo(f, dx, dz, round, true);
    return true;
  }

  /** How far a foot that would be there is from it for what stands in its way, as the body has it, into `spot`. One that stands is there from now on. */
  private stops(
    f: Foot,
    wall: WallAt,
    x: number,
    z: number,
    turn: number,
    k: number,
    dtSec: number,
  ): void {
    turnInto(hangs, 0, body, 0, Math.sin(turn), 0, Math.cos(turn));
    const alongX = hangs[0] as number;
    const alongZ = hangs[2] as number;
    inWorld(places[f.thigh * 3] as number, 0, places[f.thigh * 3 + 2] as number);
    const [fromX, y, fromZ] = [spot[0] as number, spot[1] as number, spot[2] as number];
    inWorld(x, 0, z);
    f.before.keeps(
      wall,
      fromX,
      y,
      fromZ,
      spot[0] as number,
      spot[2] as number,
      alongX,
      alongZ,
      k,
      dtSec,
      f.held,
    );
    const offX = f.before.x;
    const offZ = f.before.z;
    if (f.held) {
      for (const one of [f.place, f.given]) {
        one[0] = (one[0] as number) + offX;
        one[2] = (one[2] as number) + offZ;
      }
      f.before.forget();
    }
    asBody(offX, 0, offZ);
  }

  /** It stands here from now on. */
  private lands(
    f: Foot,
    x: number,
    z: number,
    dx: number,
    dz: number,
    turn: number,
    round: number,
  ): void {
    f.held = true;
    f.lifts = f.isPushed = false;
    f.given.fill(0);
    f.offX = dx;
    f.offZ = dz;
    f.offRound = round;
    inWorld(x + dx, ball[1] as number, z + dz);
    f.place.set(spot);
    turnInto(f.toward, 0, body, 0, Math.sin(turn + round), 0, Math.cos(turn + round));
  }

  /** One whose movement stands is picked up and goes after the body, from where it stood. */
  private stepsStill(
    f: Foot,
    x: number,
    z: number,
    dx: number,
    dz: number,
    round: number,
    k: number,
  ): void {
    const c = Math.cos(round);
    const s = Math.sin(round);
    turnInto(hangs, 0, body, 0, x + dx - (c * x + s * z), 0, z + dz - (c * z - s * x));
    /* As it was a picture ago, since what the body did in this one is yet to be taken off it. */
    f.still.begin(
      ((hangs[0] as number) * size) / k + WENT.x,
      ((hangs[2] as number) * size) / k + WENT.z,
      round + WENT.round,
    );
  }
  /** How far a foot that goes after the body is from where that has it, as the body has it, into `spot`. */
  private hangs({ still }: Foot, x: number, z: number, k: number): void {
    const c = Math.cos(still.round);
    const s = Math.sin(still.round);
    asBody(still.x * k, 0, still.z * k);
    spot[0] = (spot[0] as number) + c * x + s * z - x;
    spot[2] = (spot[2] as number) + c * z - s * x - z;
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

/** How far round a foot is from where its body has it; and a moment sooner than it is, of somebody who stands and goes on turning away from it. */
const turnsOff = (f: Foot, round: number, dtSec: number): number =>
  Math.abs(round) +
  (f.quiet >= STILL && round * WENT.round < 0 && dtSec > 0
    ? Math.min(SOONEST, (Math.abs(WENT.round) / dtSec) * SOON)
    : 0);
/** How much farther round a foot stands while the other one is off the ground. */
const waitsRound = (round: number, { still }: Foot, dtSec: number): number =>
  still.isGoing && Math.abs(round) + (Math.abs(WENT.round) / dtSec) * still.lasts > ROUND * WAITS
    ? HURRIES
    : WAITS;

/** How much of a speed is left where so much of a difference is: that goes from 1 to 0 without a corner at either end, and a speed that is let go of on the way has to be gone before it. */
const carried = (left: number): number => {
  const gone = 0.5 - Math.sin(Math.asin(within(2 * left - 1, -1, 1)) / 3);
  return (1 - gone) * (1 - gone);
};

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
    fold: foldOf(thigh),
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
    gives: new Settling(),
    drawn: 0,
    up: new Settling(),
    along: 0,
    ahead: Number.NaN,
    more: 0,
    last: new Float64Array(3),
    off: new Float64Array(3),
    speed: new Float64Array(3),
    carry: new Float64Array(3),
    begunFor: 0,
    over: 0,
    carries: false,
    by: 0,
    said: new Float64Array(3),
    was: new Float64Array(3),
    saidAnkle: 0,
    quiet: 0,
    still: new StillStep(),
    picked: 0,
    isAside: false,
    knee: new EvenKnee(),
    before: new WallBefore(),
    firm: 0,
    given: new Float64Array(3),
    offX: 0,
    offZ: 0,
    offRound: 0,
    isPushed: false,
  };
}
