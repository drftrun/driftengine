/**
 * How people come to play together: a room by a code, a match with somebody who is looking too, whoever
 * only watches, and a match that counts.
 *
 * A snippet, typechecked with the examples and quoted by the manual's chapter on playing online.
 */
import {
  InputLog,
  LockstepSession,
  NoMatch,
  NotLetIn,
  RewindLoop,
  Room,
  attend,
  board,
  crowd,
  findMatch,
  madeOf,
} from '@driftengine/network';
import type { FoundMatch, OnlinePlace, Snapshotter, ToJudge } from '@driftengine/network';

/** What a fight of your own has. */
interface Fight {
  readonly inputs: InputLog;
  readonly loop: RewindLoop<Uint8Array>;
  readonly snapshotter: Snapshotter<Uint8Array>;
  /** The seat of whoever won, or null. */
  winner(): number | null;
  ended(): boolean;
  /** Every confirmed input from the first tick, both seats after each other. */
  log(): Uint8Array;
}
declare function makeFight(): Fight;
declare function show(words: string): void;

// #region place
/** Where this game is played with others. The Studio hands one to `run(page)` as `page.online`. */
export const place: OnlinePlace = {
  relay: 'wss://play.driftengine.dev',
  game: 'my-game',
  code: new URL(location.href).searchParams.get('room'),
  watch: false,
  link: (code) => `https://my-game.example/?room=${code}`,
  /* Who is playing is known on the Studio alone, so nothing that counts is played anywhere else. */
  pass: () => Promise.resolve(null),
};

/** What decides how the game plays, and nothing that does not: not the number of a build. */
export const made = madeOf('rules 7', { rounds: 3, gravity: 9.81 });
// #endregion

// #region room
export async function withAFriend(name: string, code: string | null): Promise<Room | null> {
  const options = { ...place, made, version: '1.4.0', name, most: 2, watchers: 8 };
  try {
    const room = code === null ? await Room.make(options) : await Room.join(options, code);
    show(`Send this to whoever should come: ${place.link(room.code)}`);
    room.listen({
      changed: () =>
        show(
          room
            .list()
            .map((one) => one.name)
            .join(' against '),
        ),
      said: (id, message) => show(`${room.people.get(id)?.name ?? ''}: ${String(message)}`),
      closed: show,
    });
    return room;
  } catch (error) {
    if (!(error instanceof NotLetIn)) throw error;
    /* `why` is for the program: 'full' is a room to watch instead. */
    if (error.why === 'full' && code !== null) return Room.watch(options, code);
    show(error.message);
    return null;
  }
}
// #endregion

// #region session
export function begin(room: Room, hands: () => Uint8Array): (dt: number) => void {
  const fight = makeFight();
  const session = new LockstepSession({
    transport: room.transport(),
    loop: fight.loop,
    inputs: fight.inputs,
    self: room.seat,
    participants: 2,
    inputDelay: 2,
  });
  let tick = 0;
  return (dt) => {
    session.poll();
    /* The line stands still, and one more guess could not be taken back. Nothing is said for a tick that does not run. */
    if (session.waits(tick)) return;
    session.submit(tick, hands());
    session.advance(dt, tick);
    tick += 1;
  };
}
// #endregion

// #region watch
/** Whoever plays in the first seat tells somebody who comes to watch where the game stands. */
export function tellWatchers(room: Room, session: LockstepSession<Uint8Array>): void {
  room.listen({
    watched: (id) => {
      const { certain } = session;
      if (room.seat === 0 && certain !== null)
        room.say(id, { tick: certain.tick, state: [...certain.state] });
    },
  });
}

/** And whoever watches goes on from there. */
export function watchFrom(room: Room, from: { tick: number; state: number[] }) {
  const fight = makeFight();
  fight.snapshotter.restore(Uint8Array.from(from.state));
  fight.inputs.retain(from.tick);
  const session = new LockstepSession({
    transport: room.transport(),
    loop: fight.loop,
    inputs: fight.inputs,
    self: -1,
    participants: 2,
    inputDelay: 2,
    watching: true,
  });
  let { tick } = from;
  return (dt: number): void => {
    session.poll();
    /* Twice as fast while it is behind the players. */
    for (let i = 0; i < 2 && !session.waits(tick); i += 1) {
      session.advance(dt, tick);
      tick += 1;
    }
  };
}
// #endregion

// #region find
export async function quickMatch(name: string, stop: AbortSignal): Promise<FoundMatch | null> {
  try {
    const found = await findMatch(place, {
      name,
      made,
      version: '1.4.0',
      kind: 'quick',
      tags: { from: 'Milan' },
      heard: ({ waiting, playing }) => show(`${waiting} looking, ${playing} playing`),
      signal: stop,
    });
    const [other] = found.others;
    show(`You play ${other?.name ?? 'somebody'}, ${other?.trip ?? 0} ms away`);
    return found;
  } catch (error) {
    if (!(error instanceof NoMatch)) throw error;
    if (error.why !== 'stopped') show(error.message);
    return null;
  }
}

/** The same numbers asked once, with nobody in line for them. */
export const crowdNow = (): ReturnType<typeof crowd> => crowd(place);
// #endregion

// #region attend
/** Call it when your page for playing with others opens, and what it answers when they leave it. */
export function lobbyOpens(): () => void {
  const left = new AbortController();
  attend(place, {
    heard: (now) => {
      if (now === null) show('The service cannot be reached.');
      else show(`${now.here - 1} others here, ${now.waiting} looking, ${now.playing} playing`);
    },
    signal: left.signal,
  });
  return () => left.abort();
}
// #endregion

// #region ranked
export async function rankedMatch(name: string, fighter: string): Promise<FoundMatch> {
  return findMatch(place, { name, made, version: '1.4.0', kind: 'ranked', key: fighter, judge });
}

/** Two others do not agree on who won. Play their match again, without a picture, and say. */
function judge(log: Uint8Array, about: ToJudge): number | null {
  const fight = makeFight();
  show(`Looking at ${about.keys.join(' against ')}`);
  for (let tick = 0; tick * 2 < log.length; tick += 1) {
    for (const seat of [0, 1])
      fight.inputs.set(seat, tick, log.subarray(tick * 2 + seat, tick * 2 + seat + 1));
    fight.loop.advance(1 / 60, tick);
    fight.inputs.retain(tick - 8);
  }
  if (!fight.ended()) throw new Error('this match was never finished');
  return fight.winner();
}

export async function over(found: FoundMatch, fight: Fight, digest: string): Promise<void> {
  const said = await found.report({ winner: fight.winner(), log: fight.log(), digest });
  if (said.state === 'counted') show(`${said.before.rating} → ${said.after.rating}`);
  else show(said.state === 'checking' ? 'Others look at who won.' : said.why);
  found.room.leave();
}
// #endregion

// #region board
export async function showBoard(fighter: string): Promise<void> {
  const { rows, season, pages } = await board(place, { key: fighter, page: 1 });
  show(`Season ${season}, page 1 of ${pages}`);
  for (const one of rows) show(`${one.place ?? ''}. ${one.name} ${one.rating}`);
}
// #endregion
