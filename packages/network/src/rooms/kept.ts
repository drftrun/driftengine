/**
 * Every room and every line of people looking for a match, for a server that is one program: `serveGame` of
 * `@driftengine/game` on Node, and the one inside a page that a game is tried in. Matches here are for fun: a rank needs
 * somebody who knows who is who.
 */
import { Lobby, readAttend, readSeek } from '../match/lobby.ts';
import type { Crowd } from '../match/lobby.ts';
import { RelayRoom, readCode } from './relay.ts';
import type { RelaySocket } from './relay.ts';

/** What is at the other end of somebody's socket. */
export interface KeptEnd {
  /** Somebody's first words. Answers their number, or 0 where they were not let in, and told why. */
  enter(said: string, socket: RelaySocket): number;
  text(id: number, said: string): void;
  bytes(id: number, said: Uint8Array): void;
  /** They went. `meant` off is a line that broke, and they may be back. */
  leave(id: number, meant: boolean): void;
}

const ROOM = /^\/room\/([\w-]{1,80})\/([\w-]{1,20})$/;
const FIND = /^\/find\/([\w-]{1,80})$/;

/** The rooms and the lines for a match of every game on one server, by the paths a client asks for. */
export class RoomsKept {
  private readonly rooms = new Map<string, RelayRoom>();
  private readonly lobbies = new Map<string, Lobby>();
  private readonly timers = new Map<object, ReturnType<typeof setTimeout>>();

  constructor(
    /** `now` is in milliseconds, of any clock that does not go back. `chance` is between 0 and 1. */
    private readonly given: { readonly now: () => number; readonly chance: () => number },
  ) {}

  /** How many rooms there are. */
  get size(): number {
    return this.rooms.size;
  }

  /** What is at an address: a room, whether it is there yet or not, or the line for a match. Null for anything else. */
  at(path: string): KeptEnd | null {
    const [, game, typed] = ROOM.exec(path) ?? [];
    const code = typed === undefined ? null : readCode(typed);
    if (game !== undefined && code !== null) return this.room(game, code);
    const [, looked] = FIND.exec(path) ?? [];
    return looked === undefined ? null : this.line(looked);
  }

  /** How many look for a match in a game, how many play it and how many are there, by the address that asks, or null for any other. */
  crowd(path: string): Crowd | null {
    const [, game] = FIND.exec(path) ?? [];
    if (game === undefined) return null;
    const playing = this.playing(game);
    return this.lobbies.get(game)?.crowd ?? { waiting: 0, playing, here: playing };
  }

  private playing(game: string): number {
    let all = 0;
    for (const [name, room] of this.rooms)
      if (name.startsWith(`${game}/`)) all += room.players.length;
    return all;
  }

  /** Do this again in a while, and no more than once for the same thing. */
  private later(what: object, ms: number | null, act: () => void): void {
    clearTimeout(this.timers.get(what));
    if (ms === null) this.timers.delete(what);
    else this.timers.set(what, setTimeout(act, ms));
  }

  private room(game: string, code: string): KeptEnd {
    const name = `${game}/${code}`;
    let found = this.rooms.get(name);
    if (found === undefined) this.rooms.set(name, (found = new RelayRoom(this.given.now)));
    const room = found;
    /* Who does not come back loses their place, and a room with nobody in it goes. */
    const tidy = (): void => {
      this.later(room, room.tidy(), tidy);
      this.lobbies.get(game)?.room(code, room.players.length);
      if (room.size === 0 && this.rooms.get(name) === room) this.rooms.delete(name);
    };
    return {
      enter: (said, socket) => {
        const id = room.enter(said, socket)?.id ?? 0;
        tidy();
        return id;
      },
      text: (id, said) => void room.text(id, said),
      bytes: (id, said) => room.bytes(id, said),
      leave: (id, meant) => {
        room.leave(id, meant);
        tidy();
      },
    };
  }

  private line(game: string): KeptEnd {
    let found = this.lobbies.get(game);
    if (found === undefined) {
      this.lobbies.set(game, (found = new Lobby(this.given)));
      for (const [name, room] of this.rooms)
        if (name.startsWith(`${game}/`))
          found.room(name.slice(game.length + 1), room.players.length);
    }
    const lobby = found;
    const tick = (): void => this.later(lobby, lobby.tick().next, tick);
    return {
      enter: (said, socket) => {
        if (readAttend(said)) {
          const id = lobby.attend(socket);
          tick();
          return id;
        }
        const seek = readSeek(said);
        if (seek === null || seek.kind !== 'quick') {
          lobby.refuse(socket, seek === null ? 'rude' : 'off');
          return 0;
        }
        const id = lobby.enter(seek, { who: '', at: null }, socket)?.id ?? 0;
        tick();
        return id;
      },
      text: (id, said) => {
        lobby.text(id, said);
        tick();
      },
      bytes: () => undefined,
      leave: (id) => {
        lobby.leave(id);
        tick();
      },
    };
  }

  /** As if the server had begun again: nothing is known of anybody. */
  forget(): void {
    for (const timer of this.timers.values()) clearTimeout(timer);
    this.timers.clear();
    this.rooms.clear();
    this.lobbies.clear();
  }
}
