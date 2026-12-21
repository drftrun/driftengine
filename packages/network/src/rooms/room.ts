/**
 * Finding the others: into a room by its code, and ways to whoever else is in it.
 *
 * Two browsers talk straight to each other where their networks let them, which is nearly always, and otherwise through the
 * room. Straight is quicker and costs nobody anything, and it shows each of them the other's internet address, as it
 * does in every game without a server of its own: `direct` off sends everything through the room instead.
 *
 * A room is used in one of two ways. With `line` in what it is listened to with, everybody has one line to whoever runs the
 * game: that is a game one computer runs. `transport()` is everybody to everybody, for a game they all run in step.
 *
 * **The line to the room itself may break and the room goes on.** Servers are restarted and telephones change networks. Who
 * did not mean to leave comes back as who they were, and where there are straight ways the game does not notice.
 */
import { BROADCAST } from '../transport.ts';
import type { Transport } from '../transport.ts';
import { signalIn } from './direct.ts';
import type { Line } from './line.ts';
import { lineOver } from './line.ts';
import { whenPageGoes } from './page.ts';
import { AWAY_FOR, LONGEST_TEXT, roomCode } from './relay.ts';
import type { RelayHello, RelayPerson, RelayRefusal, RelaySaid } from './relay.ts';
import { RoomTransport } from './roomTransport.ts';
import type { Peer } from './roomTransport.ts';
import { SURE, WATCHED, Ways, GAME } from './ways.ts';
import type { Post } from './ways.ts';

/** Somebody who plays in a room. */
export interface Person {
  readonly id: number;
  readonly name: string;
  /** Which of the players they are, from 0. It is theirs while they are in the room. */
  readonly seat: number;
}

/** Which game a room is of, who comes to it, and where rooms are. */
export interface MeetOptions {
  /** Where rooms are: `wss://play.driftengine.dev`. */
  readonly relay: string;
  /** The game's id, so that two games never share a room. */
  readonly game: string;
  /** What the game is made of, which has to be the same for all of them: `madeOf`. */
  readonly made: string;
  readonly version: string;
  readonly name: string;
  readonly most: number;
  /** How many may watch, where the one who makes the room says so. Nobody, unless it is said. */
  readonly watchers?: number;
  readonly direct?: boolean;
  /** Opens the way to the rooms: a `WebSocket`, unless somebody has another. */
  readonly socket?: (address: string) => WebSocket;
}

/** What a room tells of itself. */
export interface RoomEvents {
  /** Somebody came, went, watches, or began to run it. */
  readonly changed?: () => void;
  /** There is a line to somebody. Whoever runs the game has one to each, and the others one to them. */
  readonly line?: (id: number, line: Line) => void;
  readonly gone?: (id: number) => void;
  /** Somebody else runs it now. */
  readonly host?: (id: number) => void;
  /**
   * Somebody began to watch, by their number. Whoever plays tells them with `say` where the game stands; what the players
   * send reaches them from a little before this on.
   */
  readonly watched?: (id: number) => void;
  /** What somebody said with `say`. */
  readonly said?: (id: number, message: unknown) => void;
  /** It is over for this player, and why, in words. */
  readonly closed?: (why: string) => void;
}

/** Why somebody is not in a room. `why` is for a program, and the message for a person. */
export class NotLetIn extends Error {
  constructor(
    readonly why: RelayRefusal | 'away',
    message: string,
  ) {
    super(message);
  }
}

const REASONS: Readonly<Record<RelayRefusal, string>> = {
  none: 'There is no room with that code. Codes last as long as somebody is in the room.',
  taken: 'That code is in use. Try again.',
  full: 'That room is full.',
  shut: 'They have begun, and this game cannot be joined once it has.',
  other: 'They have another version of this game.',
  rude: 'The room did not understand this game.',
};

/** How long two browsers try to reach each other before everything goes through the room, where one line is waited for. */
const PATIENCE = 7000;
/** A room is spoken to this often, or whatever is between may take the line for a dead one. */
const PING_EVERY = 15_000;
/**
 * Nothing was heard for this long, though it was asked: the line is dead, whatever it says of itself. Only of a server that
 * has answered once, since one of an engine before 4.23 does not know the question.
 */
const DEAD_AFTER = 40_000;
/** How long to wait before each try to come back. Together as long as the place is kept. */
const TRIES = [200, 800, 1500, 2500, 4000, 5000];
/** Sentences for somebody who is away for a moment, kept until they can go. */
const MOST_WAITING = 200;

const drawn = (): number => crypto.getRandomValues(new Uint32Array(1))[0] ?? 0;
const chance = (): number => drawn() / 0x1_0000_0000;
const secret = (): string => Array.from({ length: 4 }, () => drawn().toString(36)).join('');

interface Meeting {
  readonly ways: Ways;
  line: Line | null;
  timer: ReturnType<typeof setTimeout> | undefined;
}

/** How somebody comes: to make a room, to one that is there, to watch, or to the match they were given. */
export interface Coming {
  readonly making?: boolean;
  readonly watch?: boolean;
  readonly match?: { readonly id: string; readonly seat: number };
}

/**
 * The most a message to the room may be, as JSON: what the room's server passes on, less the envelope it travels in. The
 * server drops anything longer without telling anybody, so `say` refuses it where it is said instead, and the same holds
 * when two computers talk straight to each other, so that a message does not work on one line and fail on the other.
 */
export const LONGEST_SAID = LONGEST_TEXT - 64;

/** A room with whoever else is in it: `make` one, `join` one by its code or `watch` it, and play through `transport`. */
export class Room {
  id = 0;
  host = 0;
  /** Which of the players this one is, from 0, or -1 for somebody who watches. */
  seat = -1;
  /** Who plays, by their number. */
  readonly people = new Map<number, Person>();
  private readonly watching = new Set<number>();
  /** How often somebody came to watch, or may have missed something of it because a line was lost. */
  private arrivals = 0;
  private readonly events: RoomEvents[] = [];
  private readonly early: ((events: RoomEvents) => void)[] = [];
  private readonly meetings = new Map<number, Meeting>();
  private readonly waiting: string[] = [];
  private readonly key = secret();
  private socket: WebSocket | null = null;
  private heard = 0;
  private answers = false;
  private clock: ReturnType<typeof setInterval> | undefined;
  private whole: RoomTransport | null = null;
  private readonly stay: () => void;
  private over = false;
  /** There is no room any more, and everybody is reached without it. */
  private without = false;
  /** Those whose line to the room is lost, for now or for good. */
  private readonly astray = new Set<number>();
  /** Who was told of since this one last came in. */
  private seen = new Set<number>();
  private readonly post: Post;

  private constructor(
    readonly code: string,
    private readonly options: MeetOptions,
    private readonly coming: Coming,
  ) {
    this.stay = whenPageGoes(() => {
      const { socket } = this;
      this.end('You left the page.');
      socket?.close(1000, 'left');
    });
    const open = (): WebSocket | null =>
      this.socket?.readyState === WebSocket.OPEN ? this.socket : null;
    this.post = {
      get open() {
        return open() !== null;
      },
      get late() {
        return open()?.bufferedAmount ?? 0;
      },
      send: (bytes) => open()?.send(bytes),
    };
  }

  /** Make a room. Answers once it is there for others to come to. */
  static async make(options: MeetOptions): Promise<Room> {
    for (let i = 0; i < 4; i += 1)
      try {
        return await Room.enter(options, roomCode(chance), { making: true });
      } catch (error) {
        if (!(error instanceof NotLetIn) || error.why !== 'taken') throw error;
      }
    throw new NotLetIn('away', 'No room could be made just now. Try again in a moment.');
  }

  static join(options: MeetOptions, code: string): Promise<Room> {
    return Room.enter(options, code, {});
  }

  /** Into a room to watch it. What the players send is heard there, and nothing of one's own. */
  static watch(options: MeetOptions, code: string): Promise<Room> {
    return Room.enter(options, code, { watch: true });
  }

  static async enter(options: MeetOptions, code: string, coming: Coming): Promise<Room> {
    const room = new Room(code, options, coming);
    try {
      await room.open(false);
    } catch (error) {
      room.stay();
      throw error;
    }
    return room;
  }

  // ---------------------------------------------------------------- the line to the room

  private hello(back: boolean): string {
    const { options, coming } = this;
    const hello: RelayHello = {
      t: 'hi',
      name: options.name,
      made: options.made,
      version: options.version,
      most: options.most,
      making: coming.making === true && !back,
      key: this.key,
      ...(options.watchers === undefined ? {} : { watchers: options.watchers }),
      ...(coming.watch === true ? { watch: true } : {}),
      ...(coming.match === undefined ? {} : { match: coming.match.id, seat: coming.match.seat }),
      ...(back ? { back: { id: this.id, seat: this.seat, host: this.host } } : {}),
    };
    return JSON.stringify(hello);
  }

  private open(back: boolean): Promise<void> {
    const { options } = this;
    return new Promise((resolve, reject) => {
      const away = (): void =>
        reject(new NotLetIn('away', 'The rooms cannot be reached. Is there a network?'));
      let socket: WebSocket;
      try {
        socket = (options.socket ?? ((address) => new WebSocket(address)))(
          `${options.relay.replace(/^http/, 'ws').replace(/\/+$/, '')}/room/${encodeURIComponent(options.game)}/${this.code}`,
        );
      } catch {
        away();
        return;
      }
      socket.binaryType = 'arraybuffer';
      this.socket = socket;
      let inside = false;
      const timer = setTimeout(() => {
        away();
        socket.close();
      }, 10_000);
      socket.addEventListener('open', () => socket.send(this.hello(back)));
      socket.addEventListener('error', away);
      socket.addEventListener('close', ({ code }) => {
        clearTimeout(timer);
        away();
        if (!inside || this.socket !== socket || this.over) return;
        this.socket = null;
        /* Shown out, and not lost. */
        if (code >= 4000) this.end('The room closed the line.');
        else void this.back();
      });
      socket.addEventListener('message', ({ data }) => {
        if (this.socket !== socket || this.over) return;
        this.heard = performance.now();
        if (typeof data !== 'string') {
          this.bytes(new Uint8Array(data as ArrayBuffer));
          return;
        }
        const said = JSON.parse(data) as RelaySaid;
        if (said.t === 'no') {
          const theirs =
            said.why === 'other' && said.version !== undefined && said.version !== options.version
              ? `They play version ${said.version} of this game and you have ${options.version}. Load the page again to have the same.`
              : REASONS[said.why];
          reject(new NotLetIn(said.why, theirs));
          return;
        }
        /* A server of an engine before 4.23 takes whoever comes back for somebody new. */
        if (back && said.t === 'you' && said.id !== this.id) {
          this.end('The line to the room was lost.');
          socket.close();
          reject(new NotLetIn('none', REASONS.none));
          return;
        }
        this.hear(said, back);
        if (said.t !== 'you') return;
        clearTimeout(timer);
        inside = true;
        for (const one of this.waiting.splice(0)) socket.send(one);
        this.clock ??= setInterval(() => this.ping(), PING_EVERY);
        resolve();
      });
    });
  }

  private ping(): void {
    const { socket } = this;
    if (socket === null || socket.readyState !== WebSocket.OPEN) return;
    if (this.answers && performance.now() - this.heard > DEAD_AFTER) {
      this.socket = null;
      socket.close();
      void this.back();
    } else socket.send('{"t":"ping"}');
  }

  /** The line broke. Come back to the same place, or go on without a room where everybody is reached without it. */
  private async back(): Promise<void> {
    for (const wait of TRIES) {
      await new Promise((resolve) => setTimeout(resolve, wait));
      if (this.over) return;
      try {
        await this.open(true);
        return;
      } catch (error) {
        if (this.over) return;
        if (error instanceof NotLetIn && error.why !== 'away') break;
      }
    }
    this.socket = null;
    if (this.reached) this.without = true;
    else this.end('The line to the room was lost.');
  }

  /** Whether there is a straight way to everybody who plays here. */
  private get reached(): boolean {
    const others = [...this.meetings.values()];
    return others.length > 0 && others.every((one) => one.ways.straight !== null);
  }

  // ---------------------------------------------------------------- who is here

  get runs(): boolean {
    return this.id === this.host;
  }

  /** How many watch. */
  get watchers(): number {
    return this.watching.size;
  }

  /** Who plays in it, whoever runs it first. */
  list(): Person[] {
    return [...this.people.values()].sort(
      (a, b) => Number(b.id === this.host) - Number(a.id === this.host) || a.id - b.id,
    );
  }

  /**
   * Be told of what happens in it from now on. The first to listen is told of what did since it was entered as well. Whoever
   * listened before goes on doing so. Answers how to stop.
   */
  listen(events: RoomEvents): () => void {
    this.events.push(events);
    for (const one of this.early.splice(0)) one(events);
    if (events.line !== undefined && !this.runs) this.meet(this.host);
    return () => {
      const at = this.events.indexOf(events);
      if (at >= 0) this.events.splice(at, 1);
    };
  }

  private tell(act: (events: RoomEvents) => void): void {
    if (this.events.length === 0) this.early.push(act);
    else for (const one of [...this.events]) act(one);
  }

  /** Whether anybody here has a line to whoever runs the game, rather than a way to everybody. */
  private get lined(): boolean {
    return this.events.some((one) => one.line !== undefined);
  }

  /** Somebody is here. Answers whether they were not before. */
  private came(one: RelayPerson): boolean {
    const id = Number(one.id);
    if (one.watch === true) {
      const fresh = !this.watching.has(id);
      this.watching.add(id);
      this.arrivals += 1;
      if (fresh && id !== this.id) this.tell((events) => events.watched?.(id));
      return fresh;
    }
    const fresh = !this.people.has(id);
    /* A server of an older engine tells of no seats, and gives numbers from 1. */
    this.people.set(id, { id, name: one.name, seat: one.seat ?? id - 1 });
    this.settle();
    if (this.whole !== null) this.reach(id);
    return fresh;
  }

  private went(id: number): void {
    if (this.watching.delete(id)) {
      this.tell((events) => events.changed?.());
      return;
    }
    if (!this.people.delete(id)) return;
    this.astray.delete(id);
    this.part(id);
    this.settle();
    this.tell((events) => events.gone?.(id));
    this.tell((events) => events.changed?.());
  }

  private moved(host: number): void {
    if (host === this.host) return;
    this.host = host;
    this.tell((events) => events.host?.(host));
    this.tell((events) => events.changed?.());
    if (!this.runs && this.lined) this.meet(host);
  }

  private hear(said: RelaySaid, back: boolean): void {
    switch (said.t) {
      case 'you': {
        this.id = said.id;
        this.seat = said.seat ?? (this.coming.watch === true ? -1 : said.id - 1);
        const fresh = said.who.filter((one) => this.came(one)).length > 0;
        if (!back) {
          this.host = said.host;
          break;
        }
        this.moved(said.host);
        this.arrivals += 1;
        /* Who was here and is not now went meanwhile, or is on the way back like this one was. */
        const here = new Set(said.who.map((one) => one.id));
        const missing = [...this.people.keys(), ...this.watching].filter((id) => !here.has(id));
        if (missing.length > 0)
          setTimeout(() => {
            for (const id of missing) if (!this.over && !this.seen.has(id)) this.went(id);
          }, AWAY_FOR);
        this.seen = here;
        if (fresh) this.tell((events) => events.changed?.());
        break;
      }
      case 'in':
        this.seen.add(said.id);
        this.astray.delete(said.id);
        if (this.came(said)) this.tell((events) => events.changed?.());
        break;
      case 'pong':
        this.answers = true;
        break;
      case 'away':
        this.astray.add(said.id);
        break;
      case 'out':
        this.seen.delete(said.id);
        /* It is only the room that lost them. They have gone when the straight way says so. */
        if (this.astray.has(said.id) && this.meetings.get(said.id)?.ways.straight != null) break;
        this.went(said.id);
        break;
      case 'host':
        this.moved(said.id);
        break;
      case 'from':
        this.from(said.id, said.say);
        break;
      default:
    }
  }

  // ---------------------------------------------------------------- what is said

  private write(message: object): void {
    const words = JSON.stringify(message);
    if (this.socket?.readyState === WebSocket.OPEN) this.socket.send(words);
    else if (this.waiting.length < MOST_WAITING) this.waiting.push(words);
  }

  /**
   * Say something to somebody by their number, or to everybody with 0. It arrives, once and in order, and is for what
   * happens now and then: who is ready, what they chose, where a game stands for somebody who came to watch.
   */
  say(to: number, message: unknown): void {
    if (this.over) return;
    const said = JSON.stringify(message) ?? 'null';
    if (said.length > LONGEST_SAID)
      throw new RangeError(
        `A message to a room is at most 64 KB as JSON, and this one is ${Math.ceil(said.length / 1024)} KB. Send what makes it in parts, or what it is made from: the inputs of a game since its start are usually far smaller than its state.`,
      );
    if (!this.without) {
      this.write({ t: 'to', id: to, say: { said: message } });
      return;
    }
    const words = new TextEncoder().encode(said);
    for (const [id, { ways }] of this.meetings)
      if (to === 0 || to === id) ways.straight?.sure.send(BROADCAST, words);
  }

  private from(id: number, say: unknown): void {
    if (!this.people.has(id) || typeof say !== 'object' || say === null) return;
    if ('said' in say) {
      this.tell((events) => events.said?.(id, say.said));
      return;
    }
    if (this.seat < 0) return;
    if ('through' in say) {
      const meeting = this.meetingWith(id);
      meeting.ways.giveUp();
      this.have(id, meeting);
      return;
    }
    const signal = signalIn(say);
    if (signal !== null && this.options.direct !== false) this.meetingWith(id).ways.hear(signal);
  }

  private bytes(bytes: Uint8Array): void {
    const [from, kind] = [bytes[0] ?? 0, bytes[1]];
    const person = this.people.get(from);
    if (person === undefined) return;
    const part = bytes.subarray(2);
    if (kind === WATCHED) {
      this.whole?.take(person.seat, part);
      return;
    }
    const { carried } = this.meetingWith(from).ways;
    carried[kind === SURE ? 'sure' : kind === GAME ? 'game' : 'fast'].take(part);
  }

  // ---------------------------------------------------------------- the ways to them

  private meetingWith(id: number): Meeting {
    let one = this.meetings.get(id);
    if (one === undefined) {
      const meeting: Meeting = {
        ways: new Ways(this.post, id, {
          say: (signal) => this.write({ t: 'to', id, say: signal }),
          straight: () => this.have(id, meeting),
          lost: () => {
            if (this.over) return;
            if (this.astray.has(id) && !this.seen.has(id)) this.went(id);
            else if (meeting.line !== null || meeting.timer !== undefined) this.carry(id, meeting);
            /* The room was lost before, and this was the last way to them. */
            if (this.without) this.end('The line to the others was lost.');
          },
        }),
        line: null,
        timer: undefined,
      };
      this.meetings.set(id, (one = meeting));
    }
    return one;
  }

  /** Reach out to whoever runs the game, for the one line there is to them. They answer. */
  private meet(id: number): void {
    const meeting = this.meetingWith(id);
    if (this.options.direct === false || !meeting.ways.reach()) {
      this.carry(id, meeting);
      return;
    }
    if (meeting.line !== null || meeting.ways.straight !== null) {
      this.have(id, meeting);
      return;
    }
    meeting.timer = setTimeout(() => {
      if (meeting.line === null) meeting.ways.giveUp();
    }, PATIENCE);
  }

  /** Give up on reaching them straight: from here on the room carries it, and they are told. */
  private carry(id: number, meeting: Meeting): void {
    this.write({ t: 'to', id, say: { through: 'relay' } });
    this.have(id, meeting);
  }

  /** There is a line, for whoever has lines. */
  private have(id: number, meeting: Meeting): void {
    clearTimeout(meeting.timer);
    meeting.timer = undefined;
    const { straight, carried } = meeting.ways;
    const line =
      straight === null
        ? lineOver(carried.sure, carried.fast, true)
        : lineOver(straight.sure, straight.fast);
    meeting.line = line;
    this.tell((events) => events.line?.(id, line));
  }

  /** Try for a straight way to somebody, where everybody has one to everybody. Whoever came later reaches out. */
  private reach(id: number): void {
    if (id < this.id && this.seat >= 0 && this.options.direct !== false)
      this.meetingWith(id).ways.reach();
  }

  /**
   * Everybody who plays here, as a transport whose peers are the seats. It is there at once, through the room, and goes over to
   * a straight way to each of them by itself.
   */
  transport(): RoomTransport & Transport {
    if (this.whole !== null) return this.whole;
    this.whole = new RoomTransport({
      seat: () => this.seat,
      over: () => this.over,
      watchers: () => ({ many: this.watching.size, arrivals: this.arrivals }),
      post: this.post,
      peers: () => this.others,
    });
    for (const id of this.people.keys()) this.reach(id);
    return this.whole;
  }

  /** The others who play, as the transport knows them. Made again when somebody comes or goes, and not for every message. */
  private others: Peer[] = [];
  private settle(): void {
    this.others = [...this.people.values()]
      .filter((one) => one.id !== this.id)
      .map(({ id, seat }) => ({
        seat,
        ways: this.meetingWith(id).ways,
        said: (words) => {
          try {
            const message: unknown = JSON.parse(new TextDecoder().decode(words));
            this.tell((events) => events.said?.(id, message));
          } catch {
            /* Nothing that can be read was said. */
          }
        },
      }));
  }

  private part(id: number): void {
    const meeting = this.meetings.get(id);
    if (meeting === undefined) return;
    this.meetings.delete(id);
    clearTimeout(meeting.timer);
    meeting.line?.close();
    meeting.ways.close();
  }

  /** Whether the game goes straight to somebody, or through the room. Null where there is no way yet. */
  straight(id: number): boolean | null {
    const meeting = this.meetings.get(id);
    if (meeting === undefined || (this.whole === null && meeting.line === null)) return null;
    return meeting.ways.straight !== null;
  }

  // ---------------------------------------------------------------- the end

  /** Let nobody else in, or let them again. Only whoever runs it can. */
  shut(on: boolean): void {
    if (this.runs) this.write({ t: 'shut', on });
  }

  private finish(): void {
    this.over = true;
    this.stay();
    clearInterval(this.clock);
    for (const id of [...this.meetings.keys()]) this.part(id);
    this.whole?.close();
  }

  private end(why: string): void {
    if (this.over) return;
    this.finish();
    this.tell((events) => events.closed?.(why));
  }

  leave(): void {
    if (this.over) return;
    this.finish();
    this.socket?.close(1000, 'left');
  }
}

/** What a game is made of, as a number: two with the same play the same game. */
export function madeOf(...parts: readonly unknown[]): string {
  let [a, b] = [2166136261, 5381];
  for (const part of parts) {
    const words = typeof part === 'string' ? part : JSON.stringify(part ?? null);
    for (let i = 0; i < words.length; i += 1) {
      const one = words.charCodeAt(i);
      a = Math.imul(a ^ one, 16777619);
      b = (Math.imul(b, 33) + one) | 0;
    }
  }
  return `${(a >>> 0).toString(36)}.${(b >>> 0).toString(36)}`;
}
