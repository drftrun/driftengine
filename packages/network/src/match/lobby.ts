/**
 * Who waits for somebody to play with, and who goes with whom.
 *
 * One of these is one game's. It knows nothing of the game but a few words that say whether two can play together: what
 * their game is made of, how good they are, and how far apart they live. Whoever waits gets less particular as time goes by,
 * because somebody a little too good is better than nobody.
 *
 * It gives them a room and a seat each, and is not done until all of them are in it. One who does not come is let go, and
 * the others wait again from where they were.
 *
 * Plain code with no server in it, as `RelayRoom` is. Whoever keeps it calls `tick` after everything that happens and once
 * more when that says: it knows the moment at which two who do not fit yet will, so nobody has to look every second.
 */
import { roomCode } from '../rooms/relay.ts';
import type { RelaySocket } from '../rooms/relay.ts';

/** For fun, or for a place on the board. Nobody who came for the one gets the other. */
export type MatchKind = 'quick' | 'ranked';

/** What somebody who looks for a match says of themselves. */
export interface Seek {
  readonly t: 'find';
  readonly name: string;
  /** What the game is made of. Two that differ are never brought together: their worlds would not be the same. */
  readonly made: string;
  readonly version: string;
  readonly kind: MatchKind;
  /** How many play a match together. */
  readonly most: number;
  /** How good they are, on any scale where 1500 is the middle. */
  readonly rating: number;
  /** What they play as, where the game keeps count of that too. */
  readonly key: string;
  /** Anything the others are to know, such as the words under a name. */
  readonly tags: Readonly<Record<string, string>>;
  /** The longest way there and back they like, in milliseconds. */
  readonly far: number;
  /** How long they have waited already, where the line was lost. In milliseconds. */
  readonly waited: number;
  /** They can play a match of two others again and say who won it. */
  readonly judges: boolean;
  /** Says who they are, where that matters. Only whoever keeps the lobby can read it. */
  readonly pass: string;
}

/** What whoever keeps the lobby knows of somebody and does not take their word for. */
export interface Known {
  /** Who they are, so that nobody plays against themselves. Empty for somebody nobody knows. */
  readonly who: string;
  /** Where they are, as a point on a ball of size one, or null. It is used for as long as they wait. */
  readonly at: readonly [number, number, number] | null;
  /** How good they are, where that is kept. It stands in the place of what they said. */
  readonly rating?: number;
}

/** Somebody who waits, small enough to be kept beside their socket while a server sleeps. */
export interface Seeker extends Omit<Seek, 't' | 'pass' | 'waited'>, Omit<Known, 'rating'> {
  readonly id: number;
  /** When they began to wait. */
  readonly since: number;
  /** The match they are called to, and whether they are in its room. */
  readonly called: string;
  readonly inside: boolean;
}

/** Somebody one plays with, as one is told. */
export interface Opponent {
  readonly seat: number;
  readonly name: string;
  readonly key: string;
  readonly rating: number;
  readonly tags: Readonly<Record<string, string>>;
  /** There and back to them, roughly, or -1 where it is not known. */
  readonly trip: number;
}

/** How many people of one game its service knows of. */
export interface Crowd {
  /** How many look for a match. */
  readonly waiting: number;
  /** How many are in a room, to play. */
  readonly playing: number;
  /**
   * Everybody: those two, and whoever `attend` says is only there. Whoever asks is one of them while they attend, wait or
   * play, so the others are one fewer then.
   */
  readonly here: number;
}

/** What a lobby says to somebody in it. */
export type LobbySaid =
  | ({ readonly t: 'here' } & Crowd)
  | {
      readonly t: 'match';
      readonly match: string;
      readonly code: string;
      readonly seat: number;
      readonly kind: MatchKind;
      readonly rating: number;
      readonly others: readonly Opponent[];
    }
  /** Everybody is in the room. */
  | { readonly t: 'go'; readonly match: string }
  /** Somebody did not come. You are waiting again, from where you were. */
  | { readonly t: 'again'; readonly match: string }
  | { readonly t: 'check'; readonly job: string; readonly log: string; readonly about: unknown }
  | { readonly t: 'no'; readonly why: LobbyRefusal; readonly until?: number };

/** Why somebody cannot look for a match. `rest` is after too many that counted for nobody, for a day. */
export type LobbyRefusal = 'rude' | 'full' | 'late' | 'off' | 'signin' | 'rest';

/** A match that was made. Seats are in the order of `seekers`. */
export interface MadeMatch {
  readonly id: string;
  readonly code: string;
  readonly kind: MatchKind;
  readonly made: string;
  readonly seekers: readonly Seeker[];
}

/** What came of looking through those who wait. */
export interface LobbyNews {
  readonly made: readonly MadeMatch[];
  /** Matches that did not come to be, because somebody did not come. */
  readonly off: readonly string[];
  /** In how many milliseconds to ask again, or null where nothing happens by itself. */
  readonly next: number | null;
}

/** More than this are not looked through at each arrival. */
const MOST_WAITING = 500;
/** Nor are more than this told how many there are: each who comes is news to all of the others. */
const MOST_STANDING = 2000;
/**
 * How long news of who is only there is gathered. Whoever goes from there into line leaves the one before they are in the
 * other, and should not be seen to go. What it costs is that somebody who comes is seen a second later.
 */
const GATHERED = 1000;
const LONGEST = 4096;
/** How far apart two ratings may be at once, and how much further with each second. After the last, anybody will do. */
const BAND = 100;
const BAND_A_SECOND = 25;
const ANYBODY_AFTER = 40;
/** The same for how long the way to the other is. */
const FAR = 120;
const FAR_A_SECOND = 10;
/** How long there is to get into the room. */
const COME_WITHIN = 10_000;
/** A game for more than two begins with those who are there, once somebody has waited this long. */
const ENOUGH_AFTER = 15_000;
const LONGEST_WAIT = 600_000;

const plain = (value: unknown, most: number): string =>
  typeof value === 'string'
    ? value
        .replace(/[\p{Cc}\p{Cf}]/gu, '')
        .trim()
        .slice(0, most)
    : '';
const number = (value: unknown, usual: number, least: number, most: number): number => {
  const said = typeof value === 'number' && Number.isFinite(value) ? value : usual;
  return Math.max(least, Math.min(most, said));
};

/** What somebody said as what they look for, or null for what is none. */
export function readSeek(said: string): Seek | null {
  let one: Partial<Seek> | null = null;
  try {
    one = said.length > LONGEST ? null : (JSON.parse(said) as Partial<Seek>);
  } catch {
    /* Said below. */
  }
  if (one === null || typeof one !== 'object' || one.t !== 'find') return null;
  const made = plain(one.made, 80);
  if (made === '' || (one.kind !== 'quick' && one.kind !== 'ranked')) return null;
  const tags = Object.entries(typeof one.tags === 'object' && one.tags !== null ? one.tags : {})
    .slice(0, 8)
    .map(([name, value]) => [plain(name, 20), plain(value, 40)] as const);
  return {
    t: 'find',
    name: plain(one.name, 20) || 'Somebody',
    made,
    version: plain(one.version, 20),
    kind: one.kind,
    most: Math.trunc(number(one.most, 2, 2, 16)),
    rating: number(one.rating, 1500, 0, 4000),
    key: plain(one.key, 40),
    tags: Object.fromEntries(tags.filter(([name]) => name !== '')),
    far: number(one.far, FAR, 20, 1000),
    waited: number(one.waited, 0, 0, LONGEST_WAIT),
    judges: one.judges === true,
    pass: typeof one.pass === 'string' ? one.pass.slice(0, 1000) : '',
  };
}

/** Whether somebody says that they are only there, and look for nobody yet. */
export function readAttend(said: string): boolean {
  try {
    return said.length <= LONGEST && (JSON.parse(said) as { t?: unknown } | null)?.t === 'attend';
  } catch {
    return false;
  }
}

/** There and back between two places, in milliseconds, as light goes in glass and lines go round corners. Or -1. */
export function tripBetween(a: Known['at'], b: Known['at']): number {
  if (a === null || b === null) return -1;
  const [x, y, z] = [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const chord = Math.min(2, Math.sqrt(x * x + y * y + z * z));
  /* The arc over it, by the first terms of its series: within a twentieth, which is nearer than the rest of this is. */
  const square = chord * chord;
  const arc =
    chord * (1 + square / 24 + (3 * square * square) / 640 + (5 * square * square * square) / 7168);
  return Math.round(10 + arc * 6371 * 0.0135);
}

/** The line of those who look for a match in one game, for whoever keeps a server. */
export class Lobby {
  private readonly seekers = new Map<number, { about: Seeker; readonly socket: RelaySocket }>();
  /** Those who are only there. */
  private readonly standing = new Map<number, RelaySocket>();
  /** Matches whose rooms are being gone into: until when, and how many they are for. */
  private readonly calls = new Map<
    string,
    { readonly until: number; readonly ids: readonly number[] }
  >();
  private readonly rooms = new Map<string, number>();
  private off: string[] = [];
  /** What those in line were last told, and those who are only there, and when there is news for them. */
  private told = '';
  private toldStanding = '';
  private tellAt = Infinity;
  private last = 0;

  constructor(
    /** `now` is in milliseconds, of any clock that does not go back. `chance` is between 0 and 1. */
    private readonly given: { readonly now: () => number; readonly chance: () => number },
  ) {}

  /** Those who wait, whoever has waited longest first. */
  get waiting(): readonly Seeker[] {
    return [...this.seekers.values()]
      .map((one) => one.about)
      .filter((one) => one.called === '')
      .sort((a, b) => a.since - b.since || a.id - b.id);
  }

  /** Somebody here as they are now, to be kept for when the server sleeps, or null where they have gone. */
  about(id: number): Seeker | null {
    return this.seekers.get(id)?.about ?? null;
  }

  get crowd(): Crowd {
    let playing = 0;
    for (const n of this.rooms.values()) playing += n;
    /* Who is on the way to a room is in neither of the two for a moment. */
    let coming = 0;
    for (const { about } of this.seekers.values())
      if (about.called !== '' && !about.inside) coming += 1;
    const waiting = this.waiting.length;
    return { waiting, playing, here: this.standing.size + waiting + coming + playing };
  }

  /** Whether this number is of somebody who is only there. */
  attends(id: number): boolean {
    return this.standing.has(id);
  }

  /** Somebody is there and looks for nobody yet. Answers their number, or 0 where there is no room for more. */
  attend(socket: RelaySocket): number {
    if (this.standing.size >= MOST_STANDING) {
      this.refuse(socket, 'full');
      return 0;
    }
    const id = (this.last += 1);
    this.standing.set(id, socket);
    this.say(id, { t: 'here', ...this.crowd });
    return id;
  }

  /** Put back somebody who was only there before the server slept. */
  restoreStanding(id: number, socket: RelaySocket): void {
    this.standing.set(id, socket);
    this.last = Math.max(this.last, id);
  }

  /** So many play in a room of this game. None is a room that is gone. */
  room(code: string, players: number): void {
    if (players > 0) this.rooms.set(code, players);
    else this.rooms.delete(code);
  }

  /** Put back somebody who was here before the server slept. */
  restore(about: Seeker, socket: RelaySocket): void {
    this.seekers.set(about.id, { about, socket });
    this.last = Math.max(this.last, about.id);
    if (about.called === '') return;
    const call = this.calls.get(about.called);
    this.calls.set(about.called, {
      until: this.given.now() + COME_WITHIN,
      ids: [...(call?.ids ?? []), about.id],
    });
  }

  /** Somebody begins to wait. Answers them as they are kept, or null where there is no room for more. */
  enter(seek: Seek, known: Known, socket: RelaySocket): Seeker | null {
    if (this.seekers.size >= MOST_WAITING) {
      this.refuse(socket, 'full');
      return null;
    }
    const { t: _, pass: __, waited, ...rest } = seek;
    const about: Seeker = {
      ...rest,
      ...known,
      rating: known.rating ?? seek.rating,
      id: (this.last += 1),
      since: this.given.now() - waited,
      called: '',
      inside: false,
    };
    this.seekers.set(about.id, { about, socket });
    this.say(about.id, { t: 'here', ...this.crowd });
    return about;
  }

  /** Not here, and why. */
  refuse(socket: RelaySocket, why: LobbyRefusal, until?: number): void {
    const no: LobbySaid = { t: 'no', why, ...(until === undefined ? {} : { until }) };
    socket.send(JSON.stringify(no));
    socket.close(4000, why);
  }

  /** Say something to somebody here. */
  say(id: number, said: LobbySaid): void {
    this.socketOf(id)?.send(JSON.stringify(said));
  }

  private socketOf(id: number): RelaySocket | undefined {
    return this.seekers.get(id)?.socket ?? this.standing.get(id);
  }

  /** Words from somebody here. Answers them as they are now, where something about them changed. */
  text(id: number, said: string): Seeker | null {
    if (said.length > LONGEST) return null;
    let message: { t?: unknown };
    try {
      message = JSON.parse(said) as typeof message;
    } catch {
      return null;
    }
    if (message?.t === 'ping') this.socketOf(id)?.send('{"t":"pong"}');
    const one = this.seekers.get(id);
    if (message?.t !== 'in' || one === undefined || one.about.called === '') return null;
    return (one.about = { ...one.about, inside: true });
  }

  /** Somebody stopped looking, or is in their match, or is there no more. */
  leave(id: number): void {
    this.standing.delete(id);
    const one = this.seekers.get(id);
    if (one === undefined) return;
    this.seekers.delete(id);
    if (one.about.called !== '') this.callOff(one.about.called, []);
  }

  /** A match does not come to be. Those who were in its room wait on, and those named are let go. */
  private callOff(match: string, late: readonly number[]): void {
    const call = this.calls.get(match);
    if (call === undefined) return;
    this.calls.delete(match);
    this.off.push(match);
    for (const id of call.ids) {
      const one = this.seekers.get(id);
      if (one === undefined) continue;
      if (late.includes(id)) {
        this.seekers.delete(id);
        this.refuse(one.socket, 'late');
        continue;
      }
      one.about = { ...one.about, called: '', inside: false };
      this.say(id, { t: 'again', match });
    }
  }

  // ---------------------------------------------------------------- who goes with whom

  /** When two of them will do for each other, in milliseconds of the clock, or never. */
  private meetAt(a: Seeker, b: Seeker): number {
    if (a.made !== b.made || a.kind !== b.kind || a.most !== b.most) return Infinity;
    if (a.who !== '' && a.who === b.who) return Infinity;
    const apart = Math.abs(a.rating - b.rating);
    const trip = tripBetween(a.at, b.at);
    let at = 0;
    for (const { since, far } of [a, b]) {
      const good = Math.min(ANYBODY_AFTER, Math.max(0, (apart - BAND) / BAND_A_SECOND));
      const near = Math.max(0, (trip - far) / FAR_A_SECOND);
      at = Math.max(at, since + Math.max(good, near) * 1000);
    }
    return at;
  }

  /** What there is to do now. Answers what came of it. */
  tick(): LobbyNews {
    const now = this.given.now();
    const made: MadeMatch[] = [];
    let next = Infinity;

    for (const [match, { until, ids }] of [...this.calls]) {
      const all = ids.map((id) => this.seekers.get(id)?.about);
      if (all.every((one) => one?.inside === true)) {
        this.calls.delete(match);
        for (const id of ids) {
          const one = this.seekers.get(id);
          this.say(id, { t: 'go', match });
          this.seekers.delete(id);
          one?.socket.close(1000, 'go');
        }
      } else if (until <= now)
        this.callOff(
          match,
          ids.filter((id) => this.seekers.get(id)?.about.inside !== true),
        );
      else next = Math.min(next, until);
    }

    const left = [...this.waiting];
    while (left.length > 1) {
      const first = left.shift() as Seeker;
      const group = [first];
      for (const one of left) {
        if (group.length === first.most) break;
        const at = Math.max(...group.map((other) => this.meetAt(other, one)));
        if (at <= now) group.push(one);
        else next = Math.min(next, at);
      }
      if (group.length < 2) continue;
      if (group.length < first.most && now - first.since < ENOUGH_AFTER) {
        next = Math.min(next, first.since + ENOUGH_AFTER);
        continue;
      }
      for (const one of group.slice(1)) left.splice(left.indexOf(one), 1);
      made.push(this.call(group, now));
      next = Math.min(next, now + COME_WITHIN);
    }

    next = Math.min(next, this.tell(now));
    const { off } = this;
    this.off = [];
    return { made, off, next: next === Infinity ? null : Math.max(0, next - now) };
  }

  /**
   * Tell everybody how many there are, where that is news to them. Those in line hear at once of others in line and of who
   * plays. The rest is gathered. Answers when to ask again.
   */
  private tell(now: number): number {
    const { crowd, waiting } = this;
    const match = `${crowd.waiting}/${crowd.playing}/`;
    const words = `${match}${crowd.here}`;
    const said: LobbySaid = { t: 'here', ...crowd };
    const line = (): void => {
      this.told = words;
      for (const { id } of waiting) this.say(id, said);
    };
    if (!this.told.startsWith(match)) line();
    const news =
      (waiting.length > 0 && this.told !== words) ||
      (this.standing.size > 0 && this.toldStanding !== words);
    if (!news) return (this.tellAt = Infinity);
    if (this.tellAt === Infinity) this.tellAt = now + GATHERED;
    if (this.tellAt > now) return this.tellAt;
    if (this.told !== words) line();
    this.toldStanding = words;
    for (const id of this.standing.keys()) this.say(id, said);
    return (this.tellAt = Infinity);
  }

  private call(group: readonly Seeker[], now: number): MadeMatch {
    const { chance } = this.given;
    let code = roomCode(chance);
    while (this.rooms.has(code)) code = roomCode(chance);
    const id = Array.from({ length: 4 }, () =>
      Math.floor(chance() * 0x1_0000_0000)
        .toString(36)
        .padStart(7, '0'),
    ).join('');
    /* Whoever waited longest is not always the first: a seat can be worth something. */
    const seekers = [...group];
    for (let i = seekers.length - 1; i > 0; i -= 1) {
      const j = Math.floor(chance() * (i + 1));
      [seekers[i], seekers[j]] = [seekers[j] as Seeker, seekers[i] as Seeker];
    }
    const { kind, made } = seekers[0] as Seeker;
    this.calls.set(id, { until: now + COME_WITHIN, ids: seekers.map((one) => one.id) });
    for (const [seat, one] of seekers.entries()) {
      const held = this.seekers.get(one.id);
      if (held !== undefined) held.about = { ...one, called: id, inside: false };
      const others = seekers.flatMap((other, at): Opponent[] =>
        at === seat
          ? []
          : [
              {
                seat: at,
                name: other.name,
                key: other.key,
                rating: Math.round(other.rating),
                tags: other.tags,
                trip: tripBetween(one.at, other.at),
              },
            ],
      );
      this.say(one.id, {
        t: 'match',
        match: id,
        code,
        seat,
        kind,
        rating: Math.round(one.rating),
        others,
      });
    }
    return {
      id,
      code,
      kind,
      made,
      seekers: seekers.map((one) => this.seekers.get(one.id)?.about ?? one),
    };
  }
}
