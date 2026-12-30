/**
 * How high a foot is carried over ground that is not flat, from where it is picked up to where it comes down.
 *
 * Whoever climbs a stair knows where a foot will be before they lift it. So a foot remembers where on the body it came down last and how long it was in the air, and from the picture it leaves the ground it is on its way to what is there: up early, for the edge
 * is in between, and down late, for the other edge is. It goes there as a thing that has weight, and never at another speed from one picture to the next. Looked for by how fast the foot goes at the moment, the next step was seen a tenth of a second before it
 * was there and the one after it as well: a leg that was out straight had to bend for it at once, and its knee was a hand's breadth ahead in the next picture.
 *
 * **Down it goes along the edges**, as a string does that is pulled tight over them from where the foot was to where it lands: close over each, and on from it to the next. Held up for as long as the edges were still to come it was half a metre over the step it was about to stand on, with its heel at the hip.
 *
 * What it gives up is somebody who changes their mind in the middle of a step: they come down where they were going to and are put right on the ground. What would make it wrong is ground that is not there yet as a foot is lifted, a lift that comes.
 */
import { asBody, inWorld, spot } from './bodyPlace.ts';
import { smooth } from './footing.ts';
import { settle } from '../settling.ts';

/** How long a step is and how far ahead of the body it ends, in seconds, for a foot that has not taken one yet. */
const [LONG, AHEAD] = [0.4, 0.28];
/** So many seconds a foot in the air takes to stop. */
const STOPS = 0.07;
/** From so much of its way on a foot that is still fast is not where it lands. */
const LATE = 0.6;
/** By so many seconds one that goes up sets out sooner than the string does. */
const SOONER = 0.04;
/** No step is shorter or longer than these. */
const [LEAST, MOST] = [0.18, 1.1];
/** From so much of its way on, one that is down goes by what is under it, and not by what it was going to. */
const COMES = 0.8;
/** By how much of its way a foot that goes up is up. */
const EARLY = 0.62;
/** How soon a foot in the air is where it is to be, and one that carries somebody: a spring that never goes past it, in radians a second. */
const [CARRIES, LANDS] = [26, 45];
/** How much room it leaves over an edge, for legs of 0.8 metres. */
const CLEAR = 0.02;
/** How far the tip of a shoe is ahead of the ball in it, in what lies between its heel and its ball. **Its ball was over the edge of a step and its tip in it**, and was thrown up by a hand's breadth in one picture for that. */
const TIP = 0.75;
/** Where between here and there it is asked what is in the way. */
const BETWEEN = [0, 0.15, 0.3, 0.45, 0.6, 0.8];
/** So long after it was picked up all of a foot hangs from its shin, in seconds. */
const PICKED = 0.14;
/** Less far up or down than this is no stair and no slope, for legs of 0.8 metres. */
const FALLS = 0.02;
/** As steep as a foot is led along the edges: height for each metre. */
const STEEPEST = 0.6;
/** At so many places from where a foot was to where it lands the string is held up. */
const PINS = 9;

/** What is known of a foot in one picture. Heights are over the body's own place, in the world. */
export interface FootNow {
  /** Its ball from the body, and in the world, and which way over the ground it points. */
  readonly ofX: number;
  readonly ofZ: number;
  readonly x: number;
  readonly z: number;
  readonly towardX: number;
  readonly towardZ: number;
  /** How far its heel is behind its ball. */
  readonly long: number;
  /** On its way over the ground, and not standing. */
  readonly swings: boolean;
  /** How high the movement has it, and how much of it is down. */
  readonly high: number;
  readonly down: number;
  /** What it would stand on where it is. */
  readonly under: number;
  /** How fast the body goes, and how much it is standing still. */
  readonly goesX: number;
  readonly goesZ: number;
  readonly still: number;
}

export class SwingFoot {
  private swings = false;
  private since = 0;
  private lasted = LONG;
  /** Where it came down last, from the body. Not a number until it did. */
  private landsX = Number.NaN;
  private landsZ = Number.NaN;
  private from = 0;
  /** Where in the world it was picked up. */
  private fromX = 0;
  private fromZ = 0;
  private readonly speed = new Float64Array(1);
  /** How fast the string it goes along falls, in metres a second, and where its ball was a picture ago. */
  private falls = 0;
  private slants = 0;
  private wasX = Number.NaN;
  private wasZ = Number.NaN;
  /** How near it is to coming down, from nought in the middle of its way to 1 a little before the end of it, and all the while it stands. */
  get lands(): number {
    return this.swings ? smooth((this.since / this.lasted - 0.5) / 0.35) : 1;
  }

  /** How much of it hangs from its shin for being in the air: all of it from a moment after it was picked up until it comes to land. */
  get hangs(): number {
    return this.swings ? smooth(this.since / PICKED) * (1 - this.lands) : 0;
  }

  /** Nothing is known of where it was. */
  forget(): void {
    this.swings = false;
    this.since = this.falls = this.speed[0] = 0;
    this.landsX = this.landsZ = this.wasX = this.wasZ = Number.NaN;
    this.lasted = LONG;
  }

  /** How high it is carried now, from how high it was: `is` and what is answered are over the body's own place. `k` is how large they are beside legs of 0.8 metres, and `under` says what a sole would stand on there. */
  carry(
    is: number,
    now: FootNow,
    k: number,
    dtSec: number,
    under: (x: number, z: number, towardX: number, towardZ: number, long: number) => number,
  ): number {
    if (now.swings && !this.swings) {
      this.since = 0;
      this.from = is;
      this.fromX = now.x;
      this.fromZ = now.z;
    } else if (!now.swings && this.swings) {
      /* One that was off for a moment, or for longer than anybody steps, slipped or stood on one leg: neither says anything of the next step. */
      if (this.since > LEAST && this.since < MOST) {
        this.landsX = now.ofX;
        this.landsZ = now.ofZ;
        this.lasted = this.since;
      }
    }
    this.swings = now.swings;
    this.falls = 0;
    let to = now.under;
    if (now.swings) {
      this.since += dtSec;
      const ahead = this.aims(now, k, dtSec, under);
      const there = smooth((this.since / this.lasted - COMES) / (1 - COMES));
      const share = (1 - now.still) * (1 - now.down * there);
      to += (ahead - to) * share;
      this.falls *= share;
    }
    this.wasX = now.x;
    this.wasZ = now.z;
    return this.springs(is, to, CARRIES + (LANDS - CARRIES) * (now.swings ? 0 : 1), dtSec);
  }

  /** The body went up so far since the last picture, and heights are told from it. */
  rose(by: number): void {
    this.from -= by;
  }

  /** How high it is to be at this moment for where it is going, and for what is in between. */
  private aims(
    now: FootNow,
    k: number,
    dtSec: number,
    under: (x: number, z: number, towardX: number, towardZ: number, long: number) => number,
  ): number {
    const { goesX, goesZ, towardX, towardZ, long } = now;
    const left = Math.max(0, this.lasted - this.since);
    if (Number.isNaN(this.landsX)) {
      asBody(goesX * AHEAD, 0, goesZ * AHEAD);
      inWorld(now.ofX * 0.3 + (spot[0] as number), 0, spot[2] as number);
    } else inWorld(this.landsX, 0, this.landsZ);
    let x = (spot[0] as number) + goesX * left;
    let z = (spot[2] as number) + goesZ * left;
    if (this.since > this.lasted * LATE && dtSec > 1e-5 && !Number.isNaN(this.wasX)) {
      /* And one that is still fast does not come down where it is: as far ahead of that as it takes to stop. */
      const [vx, vz] = [(now.x - this.wasX) / dtSec, (now.z - this.wasZ) / dtSec];
      const [dx, dz] = [vx * STOPS, vz * STOPS];
      if ((x - now.x) * dx + (z - now.z) * dz < dx * dx + dz * dz) {
        x = now.x + dx;
        z = now.z + dz;
      }
    }
    const there = under(x, z, towardX, towardZ, long);
    if (Number.isNaN(there)) return now.under;
    const rises = there - this.from;
    if (Math.abs(rises) > FALLS * k) return this.alongEdges(now, x, z, there, k, dtSec, under);
    const part = this.since / Math.max(this.since + left, 1e-3);
    const way = (p: number): number => this.from + rises * smooth(p / EARLY);
    let to = way(part);
    let more = 0;
    /* No edge it passes is higher than where it comes from and where it goes, and what is higher ahead of that is the step after. */
    const highest = Math.max(this.from, there);
    for (const q of BETWEEN) {
      const px = now.x + (x - now.x) * q;
      const pz = now.z + (z - now.z) * q;
      const own = under(px, pz, towardX, towardZ, long);
      if (Number.isNaN(own)) continue;
      const tip = under(
        px + towardX * TIP * long,
        pz + towardZ * TIP * long,
        towardX,
        towardZ,
        long,
      );
      const over = Math.max(own, Math.min(tip, highest));
      const has = way(part + (1 - part) * q) + now.high * (1 - q);
      more = Math.max(more, over + CLEAR * k - has);
    }
    to += more;
    return to;
  }

  /** How high a string is here that is pulled tight over every edge from where the foot was picked up to where it lands. */
  private alongEdges(
    now: FootNow,
    x: number,
    z: number,
    there: number,
    k: number,
    dtSec: number,
    under: (x: number, z: number, towardX: number, towardZ: number, long: number) => number,
  ): number {
    const { fromX, fromZ, from } = this;
    const { towardX, towardZ, long } = now;
    const [gx, gz] = [x - fromX, z - fromZ];
    const far = gx * gx + gz * gz;
    const at =
      far < 1e-6
        ? 1
        : Math.max(0, Math.min(1, ((now.x - fromX) * gx + (now.z - fromZ) * gz) / far));
    /* What the movement does not lift it by itself. */
    const more = Math.max(0, CLEAR * k - now.high);
    PIN[0] = from;
    PIN[PINS - 1] = there;
    for (let i = 1; i < PINS - 1; i += 1) {
      const q = i / (PINS - 1);
      const own = under(fromX + gx * q, fromZ + gz * q, towardX, towardZ, long);
      /* Its heel is on the way as well as its ball, and is over an edge for as much longer. */
      PIN[i] = Number.isNaN(own) ? Math.min(from, there) : own + more;
    }
    const length = Math.sqrt(far);
    const pace =
      far < 1e-6 || dtSec < 1e-5 || Number.isNaN(this.wasX)
        ? 0
        : Math.max(0, ((now.x - this.wasX) * gx + (now.z - this.wasZ) * gz) / length / dtSec);
    let high = this.string(at, now.under);
    const falls = this.slants;
    /* Up it is sooner than the string is: something with weight that sets out for it as it gets there is in the face of the step by then. */
    if (pace > 0)
      high = Math.max(high, this.string(Math.min(1, at + (pace * SOONER) / length), high));
    if (pace <= 0) return high;
    /* No steeper than a stair is on the whole: where it lands close behind an edge the last of the string goes straight down the face of the step, and a leg led down that was out straight and stopped dead. */
    const steep = Math.max(-STEEPEST, Math.min(STEEPEST, falls / length));
    this.falls = steep * pace;
    return high;
  }

  /** How high the string is at that part of the way, and never under `least`. Leaves how it slants there, height for all of the way. */
  private string(at: number, least: number): number {
    let high = least;
    this.slants = 0;
    for (let i = 0; i < PINS - 1; i += 1) {
      const a = i / (PINS - 1);
      if (a > at) break;
      for (let j = i + 1; j < PINS; j += 1) {
        const b = j / (PINS - 1);
        if (b < at) continue;
        const slant = ((PIN[j] as number) - (PIN[i] as number)) / (b - a);
        const one = (PIN[i] as number) + slant * (at - a);
        if (one > high) {
          high = one;
          this.slants = slant;
        }
      }
    }
    return high;
  }

  private springs(is: number, to: number, rate: number, dtSec: number): number {
    /* Beside where it is to be, which goes down itself while the foot does: held against a place alone it was a third of a metre behind it at a run. */
    WHERE[0] = is;
    settle(WHERE, this.speed, 0, to, rate, dtSec, this.falls);
    return WHERE[0] as number;
  }
}
const PIN = new Float64Array(PINS);
const WHERE = new Float64Array(1);
