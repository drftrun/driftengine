/**
 * The computer that runs a game for everybody in the room.
 *
 * It plays the whole game as a game for one is played, and the others' hands are in their seats. It tells each of them
 * what happened and where things are. Of what a player moves themselves it takes their word, and of what they hit: what
 * comes of it is said here. A player who lies about that cheats, as in every game between friends that has no server of
 * its own, and nothing they can send does more than that.
 */
import type { Cue } from '../runtime/cues.ts';
import { NO_INPUT } from '../runtime/input.ts';
import type { InputFrame } from '../runtime/input.ts';
import { throwShot } from '../runtime/makers.ts';
import type { Play } from '../runtime/play.ts';
import { seatFor } from '../runtime/seats.ts';
import type { Seat } from '../runtime/seats.ts';
import type { Thing } from '../runtime/thing.ts';
import { Reader, Writer } from './bytes.ts';
import type { Line } from '@driftengine/network';
import { EVERY, HANDS, PLACES, handsOf, readHands } from './talk.ts';
import type { FromGuest, FromHost, Hands } from './talk.ts';
import { Teller, isFor } from './told.ts';
import { Movers, Tracks } from './tracks.ts';

interface Guest {
  /** Theirs for one round: the next one begins with another, and with nothing they had in this. */
  seat: Seat;
  readonly line: Line;
  tracks: Tracks;
  /** How often they were put somewhere, and the last of those they say they know of. */
  put: number;
  knows: number;
  last: number;
  pressed: Set<string>;
  clicked: string[];
  said: string[];
  /** Cues and shots they may still send this second. */
  allowed: number;
}

/** A player fires and is heard at most so many times a second. */
const MOST_SENT = 60;
const HEARD = new Set(['sound', 'burst']);

export class Hosting {
  private play: Play | null = null;
  private teller: Teller | null = null;
  private movers = new Movers();
  private hands: Hands = { sticks: [], buttons: [] };
  private readonly guests = new Map<number, Guest>();
  private readonly byNumber = new Map<number, Thing>();
  private census = -1;
  private waiting: (Cue & { readonly by?: number })[] = [];
  private time = 0;
  private seed = 1;
  /** How the round ended, for whoever comes after that and before the next. */
  private ended: Cue | null = null;

  /** `me` is the number and the name of who sits here. */
  constructor(readonly me: { readonly id: number; name: string }) {}

  /** The seats of everybody in the room, new ones, for a scene that begins. */
  seats(): Seat[] {
    for (const one of this.guests.values()) one.seat = seatFor(one.seat.id, one.seat.name);
    return [seatFor(this.me.id, this.me.name), ...[...this.guests.values()].map((one) => one.seat)];
  }

  /** A scene begins: everybody is told to open it. `play` was made with `seats()`. */
  open(play: Play, seed: number): void {
    this.play = play;
    this.seed = seed;
    this.time += 1;
    this.teller = new Teller(play);
    this.movers = new Movers();
    this.hands = handsOf(play.inputs);
    this.census = -1;
    this.waiting = [];
    this.ended = null;
    this.later.length = 0;
    play.order = (thing, what, x, y, z) => this.order(thing, what, x, y, z);
    for (const guest of this.guests.values()) {
      guest.tracks = this.tracksFor(play);
      guest.last = -1;
      this.tellWhole(guest);
    }
  }

  private tracksFor(play: Play): Tracks {
    return new Tracks(play, (number) => this.numbered().get(number), EVERY);
  }

  private numbered(): ReadonlyMap<number, Thing> {
    const { play } = this;
    if (play !== null && play.census !== this.census) {
      this.census = play.census;
      this.byNumber.clear();
      for (const thing of play.things) this.byNumber.set(thing.serial, thing);
    }
    return this.byNumber;
  }

  private tellWhole(guest: Guest): void {
    const { play, teller } = this;
    if (play === null || teller === null) return;
    /* Where they are put is in what they are told, so whatever was ordered before it is done. */
    guest.put = guest.knows = 0;
    const open: FromHost = {
      k: 'open',
      scene: play.sceneId,
      seed: this.seed,
      you: guest.seat.id,
      whole: teller.whole(),
      time: this.time,
    };
    guest.line.sure(open);
    if (play.over === null || this.ended === null) return;
    const news = { t: play.tick, cues: [this.ended] };
    guest.line.sure({ k: 'news', time: this.time, news } satisfies FromHost);
  }

  /** Somebody has come, and there is a line to them. */
  welcome(id: number, name: string, line: Line): void {
    const { play } = this;
    this.leave(id);
    const seat = seatFor(id, name);
    const guest: Guest = {
      seat,
      line,
      tracks: play === null ? (null as unknown as Tracks) : this.tracksFor(play),
      put: 0,
      knows: 0,
      last: -1,
      pressed: new Set(),
      clicked: [],
      said: [],
      allowed: MOST_SENT,
    };
    this.guests.set(id, guest);
    if (play === null) return;
    play.join(seat);
    /* The others hear of it as news. This one is told everything, and this is in it. */
    const news = this.teller?.news([]);
    if (news !== undefined)
      for (const other of this.guests.values())
        if (other !== guest) other.line.sure({ k: 'news', time: this.time, news });
    this.tellWhole(guest);
  }

  leave(id: number): void {
    const guest = this.guests.get(id);
    if (guest === undefined) return;
    this.guests.delete(id);
    guest.line.close();
    this.play?.quit(id);
  }

  private order(
    thing: Thing,
    what: 'put' | 'shove' | 'face',
    x: number,
    y: number,
    z: number,
  ): void {
    const guest = this.guests.get(thing.seat);
    if (guest === undefined || thing.memory.has('thrower')) return;
    if (what === 'put') {
      guest.put = (guest.put + 1) % 256;
      guest.tracks.forget(thing);
    }
    const said: FromHost = {
      k: 'order',
      time: this.time,
      n: thing.serial,
      what,
      at: [x, y, z],
      turn: [...thing.node.rotation],
      put: guest.put,
    };
    guest.line.sure(said);
  }

  // ---------------------------------------------------------------- what they say

  private hear(guest: Guest, said: unknown): void {
    const { play } = this;
    const did = said as Partial<FromGuest> | null;
    if (play === null || did === null || did.k !== 'did' || did.time !== this.time) return;
    const numbered = this.numbered();
    const words = (list: unknown): string[] =>
      Array.isArray(list)
        ? list.filter((one): one is string => typeof one === 'string').slice(0, 16)
        : [];
    for (const one of words(did.pressed))
      if (this.hands.buttons.includes(one)) guest.pressed.add(one);
    for (const one of words(did.said)) guest.said.push(one.slice(0, 200));
    for (const one of Array.isArray(did.clicked) ? did.clicked.slice(0, 8) : []) {
      const thing = numbered.get(Number(one));
      if (thing !== undefined) guest.clicked.push(thing.id);
    }
    for (const one of Array.isArray(did.shots) ? did.shots : []) this.shot(guest, one);
    for (const one of Array.isArray(did.hits) ? did.hits : []) {
      if (!Array.isArray(one)) continue;
      const shot = play.find(String(one[0]));
      const other = numbered.get(Number(one[1]));
      if (shot === undefined || other === undefined) continue;
      if (shot.seat !== guest.seat.id || !shot.memory.has('thrower')) continue;
      const [x, y, z] = [Number(one[2]), Number(one[3]), Number(one[4])];
      if (![x, y, z].every(Number.isFinite)) continue;
      shot.node.setPosition(x, y, z);
      shot.node.updateWorld();
      play.claim(shot, other);
    }
    for (const cue of Array.isArray(did.cues) ? did.cues.slice(0, 16) : []) {
      if (typeof cue !== 'object' || cue === null || !HEARD.has(cue.kind)) continue;
      if (guest.allowed <= 0) return;
      guest.allowed -= 1;
      this.waiting.push({ ...cue, by: guest.seat.id });
    }
  }

  /** Throw what they threw, if it is theirs to throw. */
  private shot(guest: Guest, said: unknown): void {
    const { play } = this;
    const one = said as { by?: unknown; shot?: unknown } | null;
    const shot = one?.shot as
      { name?: unknown; from?: unknown; speed?: unknown } | null | undefined;
    if (play === null || one === null || shot === null || shot === undefined) return;
    if (guest.allowed <= 0) return;
    guest.allowed -= 1;
    const thrower = this.numbered().get(Number(one.by));
    if (
      thrower === undefined ||
      thrower.seat !== guest.seat.id ||
      !thrower.components.has('launcher') ||
      typeof shot.name !== 'string' ||
      !shot.name.startsWith(`shot~g${guest.seat.id}.`) ||
      shot.name.length > 60 ||
      play.find(shot.name) !== undefined
    )
      return;
    const three = (value: unknown): readonly [number, number, number] | null =>
      Array.isArray(value) && value.length === 3 && value.every((n) => Number.isFinite(n))
        ? (value as unknown as readonly [number, number, number])
        : null;
    const [from, speed] = [three(shot.from), three(shot.speed)];
    if (from === null || speed === null) return;
    const uses = thrower.text('launcher', 'uses');
    if (uses !== '') {
      if (play.number(uses, guest.seat) <= 0) return;
      play.setVariable(uses, play.number(uses, guest.seat) - 1, guest.seat);
    }
    throwShot(play, thrower, { name: shot.name, from, speed });
  }

  private place(guest: Guest, bytes: Uint8Array): void {
    const from = new Reader(bytes);
    if (from.u8() !== HANDS || from.u8() !== this.time % 256) return;
    const tick = from.u32();
    guest.knows = from.u8();
    const hands = readHands(from, this.hands);
    if (from.over) return;
    if (tick > guest.last) {
      guest.last = tick;
      guest.seat.input = hands.input;
      guest.seat.yaw = hands.yaw;
      guest.seat.pitch = hands.pitch;
    }
    /* Told before they knew that they were put somewhere else. */
    if (guest.knows !== guest.put) return;
    guest.tracks.read(
      tick,
      from,
      (thing) => thing.seat === guest.seat.id && !thing.memory.has('thrower'),
    );
  }

  // ---------------------------------------------------------------- a step

  /** A step of the game for everybody. Answers what is to be heard and seen here. */
  step(input: InputFrame): Cue[] {
    const { play, teller } = this;
    if (play === null || teller === null) return [];
    for (const guest of this.guests.values()) {
      guest.line.drain(
        (said) => this.hear(guest, said),
        (bytes) => this.place(guest, bytes),
      );
      guest.seat.input = {
        ...guest.seat.input,
        pressed: new Set(guest.pressed),
        clicked: [...guest.clicked],
        said: [...guest.said],
      };
      guest.pressed.clear();
      guest.clicked.length = guest.said.length = 0;
      if (play.tick % 60 === 0) guest.allowed = MOST_SENT;
    }
    play.step(input, input, () => {
      for (const guest of this.guests.values()) {
        guest.tracks.advance();
        guest.tracks.place();
      }
      play.updateNodes();
    });
    for (const guest of this.guests.values())
      guest.seat.input = { ...guest.seat.input, pressed: NO_INPUT.pressed, clicked: [], said: [] };

    const heard = [...play.takeCues(), ...this.waiting.splice(0)];
    const told = heard.filter((one) => one.kind !== 'log' && one.kind !== 'scene');
    /* With nobody to tell it to it is not kept: whoever comes is told how things are, and not how they came to be. */
    if (this.guests.size > 0) this.later.push(...told);
    this.ended = told.find((one) => one.kind === 'over') ?? this.ended;
    const every = [...this.guests.values()].some((one) => one.line.carried) ? EVERY * 2 : EVERY;
    if (this.guests.size > 0 && (play.tick % every === 0 || play.over !== null)) this.tell(play);
    return heard.filter((one) => isFor(one, play.me));
  }

  private readonly later: (Cue & { readonly by?: number })[] = [];
  private readonly out = new Writer();

  private tell(play: Play): void {
    const news = this.teller?.news(this.later.splice(0));
    if (news !== undefined && Object.keys(news).length > 1)
      for (const guest of this.guests.values())
        guest.line.sure({ k: 'news', time: this.time, news } satisfies FromHost);
    /* What goes by itself goes the same everywhere, and is not told of. */
    const moving = play.things.filter(
      (one) => !(one.components.has('motion') && one.memory.has('travel')),
    );
    const places = this.movers.write(
      play,
      moving,
      (thing) => thing.serial,
      (out) => {
        out.u8(PLACES);
        out.u8(this.time % 256);
        out.u32(play.tick);
      },
    );
    for (const guest of this.guests.values()) guest.line.fast(places);
  }

  /** How many there are besides who sits here. */
  get others(): number {
    return this.guests.size;
  }

  close(): void {
    for (const guest of this.guests.values()) guest.line.close();
    this.guests.clear();
  }
}
