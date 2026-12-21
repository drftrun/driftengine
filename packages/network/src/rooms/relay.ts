/**
 * A room: who is in it, and passing on what they say to one another.
 *
 * It introduces players to each other and knows nothing of the game. Where two of them can talk directly they do, and all it
 * carries is a few messages at the start. Where a network does not let them, it carries the game's too, and reads none.
 *
 * Some in it may only watch. They hear what the players send them and nobody hears anything of theirs: that is held here and
 * not left to the game, which would have to trust whoever it is shown to.
 *
 * Plain code with no server in it, so it runs on whichever there is. `keepRooms` of `@driftengine/game` is the one for Node.
 */

/** Somebody's end, whatever it is made of. */
export interface RelaySocket {
  send(data: string | Uint8Array): void;
  close(code: number, reason: string): void;
}

/** What is known of somebody in a room, small enough to be kept beside their socket while a server sleeps. */
export interface RelayMember {
  readonly id: number;
  readonly name: string;
  readonly made: string;
  readonly version: string;
  readonly most: number;
  readonly shut: boolean;
  readonly host: boolean;
  /** Which of the players they are, from 0, or -1 for somebody who watches. */
  readonly seat: number;
  readonly watch: boolean;
  /** How many may watch. */
  readonly watchers: number;
  /** The match this room was made for, or nothing. */
  readonly match: string;
  /** What only they know, to come back by. It is told to nobody. */
  readonly key: string;
}

/** Who somebody was, for coming back after the line was lost. */
export interface RelayBack {
  readonly id: number;
  readonly seat: number;
  /** Who ran the room, for a server that has forgotten. */
  readonly host: number;
}

/** What somebody says first. */
export interface RelayHello {
  readonly t: 'hi';
  readonly name: string;
  /** What the game is made of, as a number: two with the same have the same game. */
  readonly made: string;
  readonly version: string;
  /** The most players, as the game says. */
  readonly most: number;
  /** Whether they come to make the room, which then has to be empty, or to one that is there. */
  readonly making: boolean;
  /** How many may watch. Nobody, where it is not said. */
  readonly watchers?: number;
  /** They come to watch. */
  readonly watch?: boolean;
  /** The match they were given, which makes the room if it is not there yet, and the seat they have in it. */
  readonly match?: string;
  readonly seat?: number;
  /** A word of theirs that nobody is told, and who they were, to come back by it. */
  readonly key?: string;
  readonly back?: RelayBack;
}

/** Somebody in a room, as the others are told. */
export interface RelayPerson {
  readonly id: number;
  readonly name: string;
  readonly seat: number;
  readonly watch?: true;
}

/** What a room says to somebody in it. */
export type RelaySaid =
  | {
      readonly t: 'you';
      readonly id: number;
      readonly host: number;
      readonly seat: number;
      readonly who: readonly RelayPerson[];
    }
  | { readonly t: 'no'; readonly why: RelayRefusal; readonly version?: string }
  | ({ readonly t: 'in'; readonly back?: true } & RelayPerson)
  /** The line to somebody was lost, and they may be back in a moment. */
  | { readonly t: 'away'; readonly id: number }
  | { readonly t: 'out'; readonly id: number }
  | { readonly t: 'host'; readonly id: number }
  | { readonly t: 'from'; readonly id: number; readonly say: unknown }
  | { readonly t: 'pong' };

/** Why somebody is not let in. */
export type RelayRefusal = 'none' | 'taken' | 'full' | 'shut' | 'other' | 'rude';

/** Who a part of the game is for, where it is not for one of them: its first byte. */
export const FOR_EVERYBODY = 255;
/** The same, for those who only watch. */
export const FOR_WATCHERS = 254;
/** The same, for those who play. */
export const FOR_PLAYERS = 253;

const MOST = 16;
const MOST_WATCHERS = 16;
/** The longest words the room takes from one of them, envelope and all. More is not passed on. */
export const LONGEST_TEXT = 64 * 1024;
const LONGEST_BYTES = 1024 * 1024;
/** Messages a second from one of them, and bytes a second, before they are shown out. */
const MOST_A_SECOND = 400;
const MOST_BYTES_A_SECOND = 2 * 1024 * 1024;
/** How long somebody whose line was lost may take to come back. */
export const AWAY_FOR = 15_000;

interface Inside {
  member: RelayMember;
  /** Null while their line is lost. */
  socket: RelaySocket | null;
  /** When they have been gone for too long, where their line is lost. */
  until: number;
  second: number;
  many: number;
  bytes: number;
}

const plain = (value: unknown, most: number): string =>
  typeof value === 'string'
    ? value
        .replace(/[\p{Cc}\p{Cf}]/gu, '')
        .trim()
        .slice(0, most)
    : '';
const whole = (value: unknown, least: number, most: number): number =>
  Math.max(least, Math.min(most, Math.trunc(Number(value)) || 0));
const personOf = ({ id, name, seat, watch }: RelayMember): RelayPerson => ({
  id,
  name,
  seat,
  ...(watch ? { watch } : {}),
});

/** One room, whatever its messages come by: who is in it, who runs it, and what one says to another. */
export class RelayRoom {
  private readonly inside = new Map<number, Inside>();
  /** Nobody has come here for the first time: this may be a room that its server forgot. */
  private forgotten = true;

  /** `now` is in milliseconds, of any clock that does not go back. */
  constructor(private readonly now: () => number) {}

  /** How many are in it, with those whose line is lost and who may still come back. */
  get size(): number {
    return this.inside.size;
  }

  /** Who plays in it, with a line or on the way back to one. */
  get players(): readonly RelayMember[] {
    return [...this.inside.values()].map((one) => one.member).filter((one) => !one.watch);
  }

  /**
   * Put back somebody who was in it before the server slept. No socket is somebody who may still come back to it, `until` the
   * time that `awayUntil` said then: one that is given a new while at each waking never goes.
   */
  restore(member: RelayMember, socket: RelaySocket | null, until?: number): void {
    this.forgotten = false;
    this.sit(member, socket, until);
  }

  /** Until when somebody whose line is lost may come back, or null for anybody else. */
  awayUntil(id: number): number | null {
    const one = this.inside.get(id);
    return one === undefined || one.socket !== null ? null : one.until;
  }

  private sit(
    member: RelayMember,
    socket: RelaySocket | null,
    until = socket === null ? this.now() + AWAY_FOR : 0,
  ): void {
    this.inside.set(member.id, { member, socket, until, second: 0, many: 0, bytes: 0 });
  }

  private freeSeat(most: number, wish: number): number {
    const taken = new Set(this.players.map((one) => one.seat));
    if (Number.isInteger(wish) && wish >= 0 && wish < most && !taken.has(wish)) return wish;
    let seat = 0;
    while (taken.has(seat)) seat += 1;
    return seat;
  }

  /** Somebody's first words. Answers who they are from now on, or null where they were not let in, and told why. */
  enter(said: string, socket: RelaySocket): RelayMember | null {
    const refuse = (why: RelayRefusal, version?: string): null => {
      const no: RelaySaid = { t: 'no', why, ...(version === undefined ? {} : { version }) };
      socket.send(JSON.stringify(no));
      socket.close(4000, why);
      return null;
    };
    let hello: Partial<RelayHello> | null = null;
    try {
      hello = said.length > LONGEST_TEXT ? null : (JSON.parse(said) as Partial<RelayHello>);
    } catch {
      /* Said below. */
    }
    if (hello === null || typeof hello !== 'object' || hello.t !== 'hi') return refuse('rude');
    const made = plain(hello.made, 80);
    const key = plain(hello.key, 64);
    const { back } = hello;
    const first = this.players[0];
    if (typeof back === 'object' && back !== null)
      return this.comeBack(hello, back, key, made, socket) ?? refuse('none');

    const match = plain(hello.match, 64);
    const watch = hello.watch === true;
    if (hello.making === true && first !== undefined) return refuse('taken');
    if (hello.making !== true && first === undefined && (match === '' || watch))
      return refuse('none');
    if (first !== undefined && first.made !== made) return refuse('other', first.version);
    const most = first?.most ?? whole(hello.most, 2, MOST);
    const watchers = first?.watchers ?? whole(hello.watchers, 0, MOST_WATCHERS);
    if (watch) {
      if (this.inside.size - this.players.length >= watchers) return refuse('full');
    } else {
      if (first !== undefined && match !== '' && first.match !== match) return refuse('taken');
      if (this.players.length >= most) return refuse('full');
      if (first !== undefined && first.match !== '' && match === '') return refuse('shut');
      if (this.host?.shut === true) return refuse('shut');
    }
    let id = 1;
    while (this.inside.has(id)) id += 1;
    const member: RelayMember = {
      id,
      name: plain(hello.name, 20) || `Player ${id}`,
      made,
      version: plain(hello.version, 20),
      most,
      shut: false,
      host: first === undefined,
      seat: watch ? -1 : this.freeSeat(most, match === '' ? -1 : Number(hello.seat)),
      watch,
      watchers,
      match: first?.match ?? match,
      key,
    };
    this.forgotten = false;
    this.tell({ t: 'in', ...personOf(member) });
    this.sit(member, socket);
    this.welcome(member, socket);
    return member;
  }

  private welcome(member: RelayMember, socket: RelaySocket): void {
    const you: RelaySaid = {
      t: 'you',
      id: member.id,
      host: this.host?.id ?? member.id,
      seat: member.seat,
      who: [...this.inside.values()]
        .filter((one) => one.socket !== null)
        .map((one) => personOf(one.member)),
    };
    socket.send(JSON.stringify(you));
  }

  /**
   * Somebody whose line was lost is here again. Where this server knows them it is by the word only they have. Where it knows
   * nobody, because it began again itself, they are believed: the first of them to come back says who ran the room, and a
   * place is kept for that one.
   */
  private comeBack(
    hello: Partial<RelayHello>,
    back: Partial<RelayBack>,
    key: string,
    made: string,
    socket: RelaySocket,
  ): RelayMember | null {
    const id = Math.trunc(Number(back.id));
    if (key === '' || !(id >= 1 && id <= MOST + MOST_WATCHERS)) return null;
    const known = this.inside.get(id);
    const first = this.players.find((one) => one.made !== '');
    if (first !== undefined && first.made !== made) return null;
    let member: RelayMember;
    if (known !== undefined && known.member.key !== '') {
      if (known.member.key !== key) return null;
      /* The old line may not know yet that it is lost. */
      known.socket?.close(4003, 'again');
      member = known.member;
    } else {
      /* A room that knows who was in it takes nobody's word for it. */
      if (known === undefined && !this.forgotten) return null;
      const watch = hello.watch === true;
      const most = first?.most ?? whole(hello.most, 2, MOST);
      const seat = Math.trunc(Number(back.seat));
      if (!watch && this.players.some((one) => one.seat === seat && one.id !== id)) return null;
      if (!watch && !(seat >= 0 && seat < most)) return null;
      member = {
        id,
        name: plain(hello.name, 20) || `Player ${id}`,
        made,
        version: plain(hello.version, 20),
        most,
        shut: first?.shut ?? false,
        host: known?.member.host ?? (this.host === null && Number(back.host) === id),
        seat: watch ? -1 : seat,
        watch,
        watchers: first?.watchers ?? whole(hello.watchers, 0, MOST_WATCHERS),
        match: first?.match ?? plain(hello.match, 64),
        key,
      };
      const ran = Math.trunc(Number(back.host));
      if (!member.host && this.host === null && ran >= 1 && ran <= MOST + MOST_WATCHERS)
        this.sit(
          { ...member, id: ran, name: '', key: '', made: '', host: true, watch: false, seat: -1 },
          null,
        );
    }
    this.sit(member, null);
    this.tell({ t: 'in', ...personOf(member), back: true });
    this.sit(member, socket);
    this.welcome(member, socket);
    return member;
  }

  get host(): RelayMember | null {
    for (const one of this.inside.values()) if (one.member.host) return one.member;
    return null;
  }

  private tell(said: RelaySaid): void {
    const words = JSON.stringify(said);
    for (const one of this.inside.values()) one.socket?.send(words);
  }

  /** Whether they may still speak, with this much more. Somebody who says too much is shown out. */
  private may(one: Inside, size: number): boolean {
    const second = Math.floor(this.now() / 1000);
    if (one.second !== second) {
      one.second = second;
      one.many = one.bytes = 0;
    }
    one.many += 1;
    one.bytes += size;
    if (one.many <= MOST_A_SECOND && one.bytes <= MOST_BYTES_A_SECOND) return true;
    one.socket?.close(4001, 'rude');
    this.leave(one.member.id);
    return false;
  }

  /** Words from somebody inside. Answers them as they are now, where something about them changed. */
  text(id: number, said: string): RelayMember | null {
    const one = this.inside.get(id);
    if (one === undefined || !this.may(one, said.length) || said.length > LONGEST_TEXT) return null;
    let message: { t?: unknown; id?: unknown; say?: unknown; on?: unknown };
    try {
      message = JSON.parse(said) as typeof message;
    } catch {
      return null;
    }
    if (message === null || typeof message !== 'object') return null;
    if (message.t === 'ping') {
      one.socket?.send(JSON.stringify({ t: 'pong' } satisfies RelaySaid));
      return null;
    }
    if (one.member.watch) return null;
    if (message.t === 'to') {
      const from = JSON.stringify({ t: 'from', id, say: message.say } satisfies RelaySaid);
      const to = Number(message.id);
      for (const other of this.inside.values())
        if (other !== one && (to === 0 || to === other.member.id)) other.socket?.send(from);
      return null;
    }
    if (message.t === 'shut' && one.member.host) {
      one.member = { ...one.member, shut: message.on === true };
      return one.member;
    }
    return null;
  }

  /** A part of the game, from somebody to somebody: the first byte says who, and then who it is from. */
  bytes(id: number, said: Uint8Array): void {
    const one = this.inside.get(id);
    if (one === undefined || said.length < 2 || said.length > LONGEST_BYTES) return;
    if (!this.may(one, said.length) || one.member.watch) return;
    const to = said[0] as number;
    const passed = said.slice();
    passed[0] = id;
    for (const { member, socket } of this.inside.values())
      if (
        member.id !== id &&
        (to === FOR_EVERYBODY ||
          to === member.id ||
          to === (member.watch ? FOR_WATCHERS : FOR_PLAYERS))
      )
        socket?.send(passed);
  }

  /**
   * Somebody went. Where it was who ran the room, the one who has been in it longest does now: answers them.
   *
   * `meant` off is a line that broke: they keep their place for a while, and `tidy` takes it back.
   */
  leave(id: number, meant = true): RelayMember | null {
    const one = this.inside.get(id);
    if (one === undefined) return null;
    if (!meant && one.member.key !== '') {
      one.socket = null;
      one.until = this.now() + AWAY_FOR;
      this.tell({ t: 'away', id });
      return null;
    }
    this.inside.delete(id);
    this.tell({ t: 'out', id });
    if (!one.member.host) return null;
    const next = [...this.inside.values()]
      .filter((other) => !other.member.watch)
      .sort((a, b) => a.member.id - b.member.id)[0];
    if (next === undefined) return null;
    next.member = { ...next.member, host: true, shut: one.member.shut };
    this.tell({ t: 'host', id: next.member.id });
    return next.member;
  }

  /**
   * Take back the places of those who did not come back in time. Answers in how many milliseconds to ask again, or null where
   * nobody is away. Whoever keeps the room calls it after each `leave` that was not meant, and then when it says.
   */
  tidy(): number | null {
    const now = this.now();
    let next: number | null = null;
    for (const { member, socket, until } of [...this.inside.values()]) {
      if (socket !== null) continue;
      if (until <= now) this.leave(member.id);
      else next = Math.min(next ?? until - now, until - now);
    }
    return next;
  }
}

const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ';

/** A name for a room that can be read out loud: five letters, with none that is taken for another. */
export function roomCode(chance: () => number): string {
  return Array.from({ length: 5 }, () => LETTERS[Math.floor(chance() * LETTERS.length)]).join('');
}

/** A room's code as somebody typed it, or null for what is none. */
export function readCode(typed: string): string | null {
  const code = typed.toUpperCase().replace(/[^A-Z]/g, '');
  return code.length === 5 && [...code].every((one) => LETTERS.includes(one)) ? code : null;
}
