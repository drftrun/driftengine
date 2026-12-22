/**
 * Finding somebody to play with: say what you are, wait, and be in a room with them.
 *
 * **This goes into the room by itself, the moment a seat is given**, and not when a game's screen gets round to it. The other
 * one is let go after ten seconds, and a menu that waits to be pressed is longer than that: on one computer the two are never
 * apart long enough to show it.
 */
import { whenPageGoes } from '../rooms/page.ts';
import { Room } from '../rooms/room.ts';
import { PING_EVERY, crowdOf } from './attend.ts';
import type { Crowd, LobbyRefusal, LobbySaid, MatchKind, Opponent } from './lobby.ts';
import { asked, socketAt } from './place.ts';
import type { OnlinePlace, PlayerPass } from './place.ts';
import { fromText, reportMatch, unpackLog } from './ranked.ts';
import type { Result, Settled, ToJudge } from './ranked.ts';

/** What somebody who looks for a match is, and whom they would play. */
export interface FindOptions {
  readonly name: string;
  /** What the game is made of: `madeOf` what decides how it plays, and not the number of a build. */
  readonly made: string;
  readonly version: string;
  readonly kind: MatchKind;
  /** How many play a match. Two, where it is not said. */
  readonly most?: number;
  readonly watchers?: number;
  /** How good they are, where the game knows. A ranked match goes by what the service knows instead. */
  readonly rating?: number;
  /** What they play as. A ranked game keeps a board of each. */
  readonly key?: string;
  readonly tags?: Readonly<Record<string, string>>;
  /** The longest way there and back to look for at first, in milliseconds. */
  readonly far?: number;
  /** How many wait, how many play and how many are there, whenever that changes. */
  readonly heard?: (crowd: Crowd) => void;
  /** Stops the search. */
  readonly signal?: AbortSignal;
  /**
   * Play a match of two others again from its log and answer the seat of who won, or null. Asked while this player waits for a
   * ranked match of their own, where two others do not agree. Throw where the log does not come to the end of a match: then
   * whoever left it has lost. Without this they are not asked.
   */
  readonly judge?: (log: Uint8Array, about: ToJudge) => number | null | Promise<number | null>;
}

/** A match with everybody in its room. */
export interface FoundMatch {
  /** Everybody is in it. Leave it when it is over. */
  readonly room: Room;
  readonly seat: number;
  readonly match: string;
  readonly kind: MatchKind;
  /** How good this player is taken to be. */
  readonly rating: number;
  readonly others: readonly Opponent[];
  /** Say how a ranked match went, and hear what came of it. */
  readonly report: (result: Result) => Promise<Settled>;
}

/** Why nobody was found. `why` is for a program, and the message for a person. */
export class NoMatch extends Error {
  constructor(
    readonly why: LobbyRefusal | 'away' | 'stopped',
    message: string,
    /** When they may try again, in milliseconds since 1970, where that is known. */
    readonly until: number | null = null,
  ) {
    super(message);
  }
}

const REASONS: Readonly<Record<LobbyRefusal | 'away' | 'stopped', string>> = {
  rude: 'The service did not understand this game.',
  full: 'Too many are looking for a match just now. Try again in a minute.',
  late: 'The match could not be gone into in time.',
  off: 'This game has no matches of that kind.',
  signin: 'A ranked match needs an account.',
  rest: 'Too many of your last matches counted for nobody. Ranked is open to you again in a day.',
  away: 'The service cannot be reached. Is there a network?',
  stopped: 'The search was stopped.',
};
const no = (why: keyof typeof REASONS, until?: number): NoMatch =>
  new NoMatch(why, REASONS[why], until ?? null);

/** How long to wait before each try to be in line again, after the line was lost. */
const TRIES = [300, 1000, 2500, 5000, 8000];
/** How long the others may take to be seen in the room once the service says that they are. */
const SEEN_WITHIN = 5000;

const after = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

/** Wait in line until there is a match, and answer it with everybody in its room. Throws `NoMatch`. */
export async function findMatch(place: OnlinePlace, options: FindOptions): Promise<FoundMatch> {
  const pass = options.kind === 'ranked' ? await place.pass() : null;
  if (options.kind === 'ranked' && pass === null) throw no('signin');
  const began = performance.now();
  for (let tries = 0; ;) {
    if (options.signal?.aborted === true) throw no('stopped');
    const line = new InLine(place, options, pass, performance.now() - began);
    try {
      return await line.wait();
    } catch (error) {
      if (!(error instanceof NoMatch) || error.why !== 'away') throw error;
      /* A service that began again lost everybody in line, and who comes back says how long it was. */
      if (line.stood) tries = 0;
      const wait = TRIES[tries];
      if (wait === undefined) throw error;
      tries += 1;
      await after(wait);
    }
  }
}

/** One time in line. */
class InLine {
  /** Whether it was in line at all. */
  stood = false;
  private room: Room | null = null;
  private entering = '';

  constructor(
    private readonly place: OnlinePlace,
    private readonly options: FindOptions,
    private readonly pass: PlayerPass | null,
    private readonly waited: number,
  ) {}

  wait(): Promise<FoundMatch> {
    const { place, options } = this;
    return new Promise((resolve, reject) => {
      let socket: WebSocket;
      let clock: ReturnType<typeof setInterval> | undefined;
      let over = false;
      const stop = (): void => end(() => reject(no('stopped')));
      const end = (act: () => void, keep = false): void => {
        if (over) return;
        over = true;
        clearInterval(clock);
        options.signal?.removeEventListener('abort', stop);
        stay();
        socket.close();
        if (!keep) this.room?.leave();
        act();
      };
      try {
        socket = (place.socket ?? ((address) => new WebSocket(address)))(socketAt(place, 'find'));
      } catch {
        reject(no('away'));
        return;
      }
      options.signal?.addEventListener('abort', stop);
      const stay = whenPageGoes(stop);
      const say = (message: object): void => {
        if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message));
      };
      socket.addEventListener('open', () => {
        const { name, made, version, kind, most, rating, key, tags, far, judge } = options;
        say({
          t: 'find',
          name: this.pass?.name ?? name,
          made,
          version,
          kind,
          most: most ?? 2,
          rating,
          key,
          tags,
          far,
          waited: this.waited,
          judges: judge !== undefined,
          pass: this.pass?.token,
        });
        clock = setInterval(() => say({ t: 'ping' }), PING_EVERY);
      });
      const away = (): void => end(() => reject(no('away')));
      socket.addEventListener('error', away);
      socket.addEventListener('close', away);
      let given: Extract<LobbySaid, { t: 'match' }> | null = null;
      socket.addEventListener('message', ({ data }) => {
        if (over || typeof data !== 'string') return;
        const said = JSON.parse(data) as LobbySaid;
        if (said.t === 'here') {
          this.stood = true;
          options.heard?.(crowdOf(said));
        } else if (said.t === 'no') end(() => reject(no(said.why, said.until)));
        else if (said.t === 'match') {
          given = said;
          void this.enter(said).then((inside) => {
            if (inside) say({ t: 'in' });
          });
        } else if (said.t === 'again') {
          given = null;
          this.entering = '';
          this.room?.leave();
          this.room = null;
        } else if (said.t === 'go' && given !== null && this.room !== null) {
          const [match, room] = [given, this.room];
          end(() => void this.found(match, room).then(resolve, reject), true);
        } else if (said.t === 'check') void this.check(said).then((winner) => say(winner));
      });
    });
  }

  /** Into the room of a match. Answers whether this one is in it and it is still the match. */
  private async enter(said: Extract<LobbySaid, { t: 'match' }>): Promise<boolean> {
    const { place, options } = this;
    this.entering = said.match;
    try {
      const room = await Room.enter(
        {
          relay: place.relay,
          game: place.game,
          made: options.made,
          version: options.version,
          name: this.pass?.name ?? options.name,
          most: options.most ?? 2,
          ...(options.watchers === undefined ? {} : { watchers: options.watchers }),
          ...(place.direct === undefined ? {} : { direct: place.direct }),
          ...(place.socket === undefined ? {} : { socket: place.socket }),
        },
        said.code,
        { match: { id: said.match, seat: said.seat } },
      );
      if (this.entering !== said.match) {
        room.leave();
        return false;
      }
      this.room = room;
      return true;
    } catch {
      /* The room could not be reached: the service sees that nobody came. */
      return false;
    }
  }

  private async found(given: Extract<LobbySaid, { t: 'match' }>, room: Room): Promise<FoundMatch> {
    for (let i = 0; room.people.size <= given.others.length && i * 25 < SEEN_WITHIN; i += 1)
      await after(25);
    const { place, pass } = this;
    const { seat, match, kind, rating, others } = given;
    return {
      room,
      seat,
      match,
      kind,
      rating,
      others,
      report: async (result) =>
        kind === 'ranked' && pass !== null
          ? reportMatch(place, pass, match, result)
          : { state: 'void', why: 'This match was for fun.' },
    };
  }

  private async check(said: Extract<LobbySaid, { t: 'check' }>): Promise<object> {
    try {
      const winner = await this.options.judge?.(
        await unpackLog(fromText(said.log)),
        said.about as ToJudge,
      );
      if (winner !== undefined) return { t: 'judged', job: said.job, winner };
    } catch {
      /* A log that cannot be played again says nothing about who won. */
    }
    return { t: 'judged', job: said.job, cannot: true };
  }
}

/** How many look for a match in this game, how many are in a room of it and how many are there, asked once. */
export const crowd = async (place: OnlinePlace): Promise<Crowd> =>
  crowdOf(await asked<Crowd>(place, `find/${encodeURIComponent(place.game)}`));
