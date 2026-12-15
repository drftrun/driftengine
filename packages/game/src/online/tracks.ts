/**
 * Where things are at another computer, kept a moment and shown smoothly.
 *
 * Places arrive a few dozen times a second, unevenly, and some never do. What is shown is a moment behind the newest, so
 * that there is nearly always a place before it and a place after it to be between. That moment is the price, and it
 * grows and shrinks with how uneven the line is.
 */
import { BODY_KINEMATIC, GROUNDED } from '@driftengine/physics';
import { walkerOf } from '../runtime/character.ts';
import type { Walker } from '../runtime/character.ts';
import type { Play } from '../runtime/play.ts';
import type { Thing } from '../runtime/thing.ts';
import { carOf } from '../runtime/vehicle.ts';
import type { Car } from '../runtime/vehicle.ts';
import { Reader, Writer, readTurn, writeTurn } from './bytes.ts';

const WALKS = 1;
const DRIVES = 2;
/** It stands on something that moves, and its place is told from there. */
const RIDES = 4;

/** Place, turn, and what a walker or a car shows besides. */
const SIZE = 13;
const [SPEED, RISE, FLAGS, STEER, SLIDE] = [7, 8, 9, 10, 11];
const RIDE = 12;
const KEPT = 12;

interface Track {
  /** The steps the kept places are of, oldest first. */
  readonly ticks: number[];
  readonly places: Float32Array[];
}

/** Write where a thing is. `numberOf` is what the other side calls things. */
export function writePlace(
  to: Writer,
  play: Play,
  thing: Thing,
  numberOf: (thing: Thing) => number,
): void {
  const walker = thing.memory.get('walker') as Walker | undefined;
  const car = thing.memory.get('car') as Car | undefined;
  const under = walker === undefined ? undefined : ridden(play, walker);
  to.whole(numberOf(thing));
  to.u8(
    (walker === undefined ? 0 : WALKS) |
      (car === undefined ? 0 : DRIVES) |
      (under === undefined ? 0 : RIDES),
  );
  if (under !== undefined) to.whole(numberOf(under));
  const { position: p, rotation } = thing.node;
  to.f32((p[0] as number) - (under?.x ?? 0));
  to.f32((p[1] as number) - (under?.y ?? 0));
  to.f32((p[2] as number) - (under?.z ?? 0));
  writeTurn(to, rotation);
  if (walker !== undefined) {
    to.i16(Math.round(Math.min(300, walker.speed) * 100));
    to.i16(Math.round(Math.max(-300, Math.min(300, walker.controller.velY)) * 100));
    to.u8(walker.grounded ? 1 : 0);
  }
  if (car !== undefined) {
    to.i16(Math.round(Math.max(-300, Math.min(300, car.speed)) * 100));
    to.i8(Math.round(Math.max(-1, Math.min(1, car.pedals.steer)) * 127));
    to.u8(Math.round(car.slide * 255));
    to.u8(car.boosting ? 1 : 0);
  }
}

/** What carries whoever stands on it: a lift or a ferry, and not the ground. */
function ridden(play: Play, walker: Walker): Thing | undefined {
  const ground = walker.controller.groundBody;
  if (ground < 0 || walker.controller.state !== GROUNDED) return undefined;
  if (play.solids.world.bodies.type[ground] !== BODY_KINEMATIC) return undefined;
  const under = play.solids.ownerOf(ground);
  return under === undefined || under.memory.has('walker') || under.node.parent !== null
    ? undefined
    : under;
}

const between = new Float32Array(SIZE);

export class Tracks {
  private readonly tracks = new Map<Thing, Track>();
  /** Which step of the other computer is shown now, and the newest that was heard of. */
  shown = -1;
  newest = -1;
  /** How far behind the newest is shown, in steps, and how uneven the line has been. */
  private behind: number;
  private uneven = 0;
  /** Steps from one message to the next, as they come. */
  private gap: number;
  private since = 0;

  constructor(
    private readonly play: Play,
    private readonly find: (number: number) => Thing | undefined,
    /** Steps from one message to the next. */
    private readonly every: number,
  ) {
    this.behind = every * 2;
    this.gap = every;
  }

  /** A message of places has come, of one step of the other computer. */
  read(tick: number, from: Reader, theirs: (thing: Thing) => boolean): void {
    if (this.newest < 0) this.shown = tick - this.behind;
    if (tick > this.newest) {
      /* Early or late against the ones before it: what is kept in hand is twice that. */
      const off = this.newest < 0 ? 0 : Math.abs(this.since - (tick - this.newest));
      this.uneven += (off - this.uneven) * (off > this.uneven ? 0.3 : 0.02);
      if (this.newest >= 0) this.gap += (Math.min(12, tick - this.newest) - this.gap) * 0.05;
      this.behind = Math.min(30, Math.max(this.every, this.gap) * 1.5 + this.uneven * 2 + 1);
      this.newest = tick;
      this.since = 0;
    }
    const many = from.u16();
    for (let i = 0; i < many && !from.over; i += 1) {
      const number = from.whole();
      const kind = from.u8();
      const under = (kind & RIDES) !== 0 ? from.whole() : -1;
      const place = new Float32Array(SIZE);
      place[0] = from.f32();
      place[1] = from.f32();
      place[2] = from.f32();
      readTurn(from, place, 3);
      place[RIDE] = under;
      if ((kind & WALKS) !== 0) {
        place[SPEED] = from.i16() / 100;
        place[RISE] = from.i16() / 100;
        place[FLAGS] = from.u8();
      }
      if ((kind & DRIVES) !== 0) {
        place[SPEED] = from.i16() / 100;
        place[STEER] = from.i8() / 127;
        place[SLIDE] = from.u8() / 255;
        place[FLAGS] = from.u8();
      }
      const thing = this.find(number);
      if (from.over || thing === undefined || thing.gone || !theirs(thing)) continue;
      this.keep(thing, tick, place);
    }
  }

  private keep(thing: Thing, tick: number, place: Float32Array): void {
    let track = this.tracks.get(thing);
    if (track === undefined) this.tracks.set(thing, (track = { ticks: [], places: [] }));
    let at = track.ticks.length;
    while (at > 0 && (track.ticks[at - 1] as number) >= tick) at -= 1;
    if (track.ticks[at] === tick) return;
    track.ticks.splice(at, 0, tick);
    track.places.splice(at, 0, place);
    if (track.ticks.length > KEPT) {
      track.ticks.shift();
      track.places.shift();
    }
  }

  /** Forget where something was: it has been put somewhere, or is gone. */
  forget(thing: Thing): void {
    this.tracks.delete(thing);
  }

  /** Go on by a step. Answers how many whole steps of the other computer went by in it: one, as a rule. */
  advance(): number {
    if (this.newest < 0) return 0;
    this.since += 1;
    const before = Math.floor(this.shown);
    const wanted = this.newest + this.since - this.behind;
    const off = wanted - this.shown;
    /* A little faster or slower until it is right, and at once where it is far from it. */
    if (Math.abs(off) > 45) this.shown = wanted;
    else this.shown += 1 + Math.max(-0.2, Math.min(0.25, (off - 1) * 0.06));
    this.shown = Math.min(this.shown, this.newest + this.every * 2);
    return Math.max(0, Math.floor(this.shown) - before);
  }

  /** Put everything where it was at the step that is shown. */
  place(): void {
    for (const [thing, track] of this.tracks) {
      if (thing.gone) {
        this.tracks.delete(thing);
        continue;
      }
      const { ticks, places } = track;
      let after = ticks.findIndex((one) => one > this.shown);
      if (after < 0) after = ticks.length;
      const a = places[Math.max(0, after - 1)] as Float32Array;
      const b = places[Math.min(ticks.length - 1, after)] as Float32Array;
      const from = ticks[Math.max(0, after - 1)] as number;
      const to = ticks[Math.min(ticks.length - 1, after)] as number;
      const far = (b[0] as number) - (a[0] as number);
      const high = (b[1] as number) - (a[1] as number);
      const deep = (b[2] as number) - (a[2] as number);
      /* Further than anything goes between two messages: it was put there, and is not seen to fly. */
      const leapt =
        a[RIDE] !== b[RIDE] || far * far + high * high + deep * deep > (2 + (to - from) * 1.4) ** 2;
      const t =
        to === from ? 1 : Math.max(0, Math.min(1, (this.shown - from) / Math.max(1, to - from)));
      mix(a, b, leapt ? (t < 1 ? 0 : 1) : t);
      this.put(thing, leapt && t >= 1);
      /* Standing still, and shown where it stands: nothing more to do until it is heard of again. */
      if (after >= ticks.length && this.shown > (ticks.at(-1) as number) + this.every * 4) {
        this.tracks.delete(thing);
      }
    }
  }

  private put(thing: Thing, leapt: boolean): void {
    const { node } = thing;
    const under = (between[RIDE] as number) < 0 ? undefined : this.find(between[RIDE] as number);
    const p = node.position;
    const x = (between[0] as number) + (under?.x ?? 0);
    const y = (between[1] as number) + (under?.y ?? 0);
    const z = (between[2] as number) + (under?.z ?? 0);
    const far = (x - (p[0] as number)) ** 2 + (z - (p[2] as number)) ** 2;
    node.setPosition(x, y, z);
    node.rotation.set(between.subarray(3, 7));
    node.markMoved();
    if (leapt && far > 4) {
      node.updateWorld();
      thing.jump();
    }
    if (thing.components.has('vehicle')) {
      const car = carOf(this.play, thing);
      car.speed = between[SPEED] as number;
      car.pedals.steer = between[STEER] as number;
      car.slide = between[SLIDE] as number;
      car.boosting = between[FLAGS] === 1;
    } else if (thing.components.has('character') || thing.components.has('mind')) {
      const walker = walkerOf(this.play, thing);
      walker.speed = between[SPEED] as number;
      walker.grounded = between[FLAGS] === 1;
      walker.controller.velY = between[RISE] as number;
      walker.stepped = true;
    }
  }
}

/** Part of the way from one place to another, into `between`. */
function mix(a: Float32Array, b: Float32Array, t: number): void {
  for (let i = 0; i < SIZE; i += 1)
    between[i] = (a[i] as number) + ((b[i] as number) - (a[i] as number)) * t;
  let dot = 0;
  for (let i = 3; i < 7; i += 1) dot += (a[i] as number) * (b[i] as number);
  let length = 0;
  for (let i = 3; i < 7; i += 1) {
    const to = dot < 0 ? -(b[i] as number) : (b[i] as number);
    between[i] = (a[i] as number) + (to - (a[i] as number)) * t;
    length += (between[i] as number) ** 2;
  }
  length = Math.sqrt(length) || 1;
  for (let i = 3; i < 7; i += 1) between[i] = (between[i] as number) / length;
  const nearer = t < 0.5 ? a : b;
  between[FLAGS] = nearer[FLAGS] as number;
  between[RIDE] = nearer[RIDE] as number;
}

/** Whose places changed since they were last written, so that what stands still costs nothing. */
export class Movers {
  private readonly last = new Map<Thing, Float32Array>();
  private readonly rest = new Map<Thing, number>();
  private readonly out = new Writer();
  private next = 0;

  /** Forget them all, so that the next message says where everything is that ever moved. */
  all(): void {
    for (const thing of this.last.keys()) this.rest.set(thing, 0);
  }

  /**
   * A message of every place that changed, with what comes before it written by `head`. One that stopped is said three
   * times more, because any of them may be lost, and one of those at rest is said again each time, in turn.
   */
  write(
    play: Play,
    things: readonly Thing[],
    numberOf: (thing: Thing) => number,
    head: (out: Writer) => void,
  ): Uint8Array<ArrayBuffer> {
    const out = this.out.start();
    head(out);
    const at = out.length;
    out.i16(0);
    let many = 0;
    this.next = (this.next + 1) % Math.max(1, things.length);
    for (let i = 0; i < things.length && many < 4000; i += 1) {
      const thing = things[i] as Thing;
      if (thing.gone) continue;
      const still = this.still(thing);
      const left = this.rest.get(thing);
      if (still && (left === undefined || left >= 3) && !(i === this.next && left !== undefined))
        continue;
      this.rest.set(thing, still ? (left ?? 0) + 1 : 0);
      writePlace(out, play, thing, numberOf);
      many += 1;
    }
    if (this.last.size > things.length + 64)
      for (const thing of this.last.keys())
        if (thing.gone) {
          this.last.delete(thing);
          this.rest.delete(thing);
        }
    out.patch(at, many);
    return out.done();
  }

  private still(thing: Thing): boolean {
    const { position: p, rotation: q } = thing.node;
    let held = this.last.get(thing);
    if (held === undefined) {
      held = new Float32Array(7);
      held.set([p[0] as number, p[1] as number, p[2] as number]);
      held.set(q, 3);
      this.last.set(thing, held);
      /* Where it was made is known to everybody. */
      return true;
    }
    let same = true;
    for (let i = 0; i < 3; i += 1)
      if (Math.abs((held[i] as number) - (p[i] as number)) > 1e-4) same = false;
    for (let i = 0; i < 4; i += 1)
      if (Math.abs((held[3 + i] as number) - (q[i] as number)) > 1e-4) same = false;
    if (same) return true;
    held.set([p[0] as number, p[1] as number, p[2] as number]);
    held.set(q, 3);
    return false;
  }
}
