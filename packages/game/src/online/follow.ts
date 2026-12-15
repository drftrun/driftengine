/**
 * A game that another computer runs, kept here as it is told: the other half of `told.ts`.
 *
 * The run here has the same files and no rules of its own. What is said of it is done when the step it happened in is
 * shown, so a door is heard when it is seen to open. What this player moves is moved here, and shown as it is now.
 */
import { stepMotion } from '../runtime/motion.ts';
import type { Cue } from '../runtime/cues.ts';
import { STEP } from '../runtime/play.ts';
import type { Play } from '../runtime/play.ts';
import { seatFor } from '../runtime/seats.ts';
import type { Thing } from '../runtime/thing.ts';
import type { Reader } from './bytes.ts';
import { isFor } from './told.ts';
import type { News, Sitting, Whole } from './told.ts';
import { Tracks } from './tracks.ts';

export class Follower {
  readonly tracks: Tracks;
  private readonly byNumber = new Map<number, Thing>();
  private readonly numbers = new Map<Thing, number>();
  private readonly waiting: News[] = [];
  /** Shots thrown here, which the other computer tells of as if they were news. */
  private readonly thrown = new Set<string>();

  constructor(
    private readonly play: Play,
    whole: Whole,
    private readonly heard: (cue: Cue) => void,
    every: number,
  ) {
    for (const thing of play.things) this.call(thing, thing.serial);
    this.tracks = new Tracks(play, (number) => this.byNumber.get(number), every);
    this.sit(whole.seats ?? []);
    this.tell(whole);
    for (const [number, ...place] of whole.at) {
      const thing = this.byNumber.get(number as number);
      if (thing === undefined) continue;
      thing.node.setPosition(place[0] as number, place[1] as number, place[2] as number);
      thing.node.rotation.set(place.slice(3, 7));
      thing.node.markMoved();
    }
    play.updateNodes();
    for (const [number, ...place] of whole.at) {
      const thing = this.byNumber.get(number as number);
      if (thing === undefined) continue;
      thing.jump();
      play.solids.place(thing);
      (thing.memory.get('moveTo') as ((x: number, y: number, z: number) => void) | undefined)?.(
        place[0] as number,
        place[1] as number,
        place[2] as number,
      );
    }
    stepMotion(play, 0);
    for (const [number, travel] of whole.going) {
      const held = this.byNumber.get(number)?.memory.get('travel') as
        Record<string, unknown> | undefined;
      if (held === undefined) continue;
      for (const [name, value] of Object.entries(travel)) {
        const before = held[name];
        if (before instanceof Float32Array) before.set(value as readonly number[]);
        else held[name] = value;
      }
    }
    stepMotion(play, 0);
    play.updateNodes();
    play.camera.chosen = whole.camera === null ? null : (play.find(whole.camera) ?? null);
  }

  numberOf(thing: Thing): number {
    return this.numbers.get(thing) ?? -1;
  }
  find(number: number): Thing | undefined {
    return this.byNumber.get(number);
  }

  /** A shot that left from here: when the other computer tells of it, it is this one, or was. */
  threw(name: string): void {
    this.thrown.add(name);
  }

  private call(thing: Thing, number: number): void {
    this.byNumber.set(number, thing);
    this.numbers.set(thing, number);
  }

  /** Give a thing and all that was made with it their numbers, which follow one another in the order they were made. */
  private callAll(top: Thing, number: number): void {
    const branch = [top];
    for (let i = 0; i < branch.length; i += 1) {
      const one = branch[i] as Thing;
      this.call(one, number + one.serial - top.serial);
      branch.push(...one.children);
    }
  }

  hear(news: News): void {
    this.waiting.push(news);
  }

  places(tick: number, from: Reader): void {
    this.tracks.read(tick, from, (thing) => !this.play.moves(thing));
  }

  /** A step: everything that is to be shown now is put there, done and heard. */
  step(): void {
    const { play, tracks } = this;
    const steps = Math.min(8, tracks.advance());
    while (this.waiting.length > 0 && (this.waiting[0] as News).t <= tracks.shown)
      this.tell(this.waiting.shift() as News);
    tracks.place();
    /* What goes by itself is not told of: it goes the same here, a step for each of theirs. */
    for (let i = 0; i < steps; i += 1) stepMotion(play, STEP);
  }

  private sit(sitting: readonly Sitting[]): void {
    const { play } = this;
    for (const seat of [...play.seats])
      if (!sitting.some((one) => one.id === seat.id)) play.quit(seat.id);
    for (const { id, name, n } of sitting) {
      const known = play.seats.find((one) => one.id === id);
      if (known !== undefined) {
        known.name = name;
        continue;
      }
      const seat = seatFor(id, name);
      play.join(seat);
      if (seat.thing !== null && n >= 0) this.callAll(seat.thing, n);
    }
  }

  private tell(news: News): void {
    const { play } = this;
    const each = <T extends readonly [number, ...unknown[]]>(
      list: readonly T[] | undefined,
      act: (thing: Thing, one: T) => void,
    ): void => {
      for (const one of list ?? []) {
        const thing = this.byNumber.get(one[0]);
        if (thing !== undefined && !thing.gone) act(thing, one);
      }
    };
    if (news.seats !== undefined) this.sit(news.seats);
    for (const one of news.born ?? []) {
      if (this.byNumber.has(one.n)) continue;
      const mine = play.find(one.id);
      if (mine === undefined && this.thrown.has(one.id)) continue;
      const thing = mine ?? play.remake(one.id, one.of, one.seat);
      if (thing !== undefined) this.callAll(thing, one.n);
    }
    for (const [number, type, data] of news.set ?? []) {
      const thing = this.byNumber.get(number);
      if (thing === undefined || thing.gone) continue;
      const held = thing.components.get(type);
      if (held === undefined) {
        thing.components.set(type, { ...data });
        play.adopt(thing, type);
        thing.look += 1;
      } else
        for (const [field, value] of Object.entries(data))
          if (Object.hasOwn(held, field)) play.write(thing, `${type}.${field}`, value);
          else held[field] = value;
    }
    each(news.hid, (thing, [, hidden]) => play.setHidden(thing, hidden));
    each(news.tags, (thing, [, tags]) => {
      thing.tags.clear();
      for (const tag of tags) thing.tags.add(tag);
    });
    each(news.size, (thing, [, x, y, z]) => thing.node.setScale(x, y, z));
    for (const number of news.gone ?? []) {
      const thing = this.byNumber.get(number);
      if (thing === undefined) continue;
      this.byNumber.delete(number);
      if (!thing.gone) play.destroy(thing);
    }
    for (const [name, value] of Object.entries(news.vars ?? {})) play.variables.set(name, value);
    for (const [id, own] of news.own ?? []) {
      const seat = play.seats.find((one) => one.id === id);
      if (seat !== undefined)
        for (const [name, value] of Object.entries(own)) seat.own.set(name, value);
    }
    for (const [name, value] of Object.entries(news.world ?? {})) play.setWorld(name, value);
    for (const [id, hint] of news.hints ?? []) if (id === play.me?.id) play.rules.hint = hint;
    if (news.pace !== undefined) play.pace = news.pace;
    for (const cue of news.cues ?? []) if (isFor(cue, play.me)) this.heard(cue);
  }
}
