/**
 * A room: who is in it, and passing on what they say to one another.
 *
 * It introduces players to each other and knows nothing of the game. Where two of them can talk directly they do, and all it
 * carries is a few messages at the start. Where a network does not let them, it carries the game's too, and reads none.
 *
 * Plain code with no server in it, so it runs on whichever there is: `relayServer.ts` is the one for Node.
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
}

/** What a room says to somebody in it. */
export type RelaySaid =
  | {
      readonly t: 'you';
      readonly id: number;
      readonly host: number;
      readonly who: readonly { readonly id: number; readonly name: string }[];
    }
  | { readonly t: 'no'; readonly why: RelayRefusal; readonly version?: string }
  | { readonly t: 'in'; readonly id: number; readonly name: string }
  | { readonly t: 'out'; readonly id: number }
  | { readonly t: 'host'; readonly id: number }
  | { readonly t: 'from'; readonly id: number; readonly say: unknown };

/** Why somebody is not let in. */
export type RelayRefusal = 'none' | 'taken' | 'full' | 'shut' | 'other' | 'rude';

const EVERYBODY = 255;
const MOST = 16;
const LONGEST_TEXT = 64 * 1024;
const LONGEST_BYTES = 1024 * 1024;
/** Messages a second from one of them, and bytes a second, before they are shown out. */
const MOST_A_SECOND = 400;
const MOST_BYTES_A_SECOND = 2 * 1024 * 1024;

interface Inside {
  member: RelayMember;
  readonly socket: RelaySocket;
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

/** One room, whatever its messages come by: who is in it, who runs it, and what one says to another. */
export class RelayRoom {
  private readonly inside = new Map<number, Inside>();

  /** `now` is in milliseconds, of any clock that does not go back. */
  constructor(private readonly now: () => number) {}

  get size(): number {
    return this.inside.size;
  }

  /** Put back somebody who was in it before the server slept. */
  restore(member: RelayMember, socket: RelaySocket): void {
    this.inside.set(member.id, { member, socket, second: 0, many: 0, bytes: 0 });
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
    const [first] = this.inside.values();
    if (hello.making === true && first !== undefined) return refuse('taken');
    if (hello.making !== true && first === undefined) return refuse('none');
    const made = plain(hello.made, 80);
    if (first !== undefined && first.member.made !== made)
      return refuse('other', first.member.version);
    const most =
      first?.member.most ?? Math.max(2, Math.min(MOST, Math.trunc(Number(hello.most)) || 2));
    if (this.inside.size >= most) return refuse('full');
    if ([...this.inside.values()].some((one) => one.member.host && one.member.shut))
      return refuse('shut');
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
    };
    this.tell({ t: 'in', id, name: member.name });
    this.restore(member, socket);
    const you: RelaySaid = {
      t: 'you',
      id,
      host: this.host?.id ?? id,
      who: [...this.inside.values()].map((one) => ({ id: one.member.id, name: one.member.name })),
    };
    socket.send(JSON.stringify(you));
    return member;
  }

  get host(): RelayMember | null {
    for (const one of this.inside.values()) if (one.member.host) return one.member;
    return null;
  }

  private tell(said: RelaySaid): void {
    const words = JSON.stringify(said);
    for (const one of this.inside.values()) one.socket.send(words);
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
    one.socket.close(4001, 'rude');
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
    if (message.t === 'to') {
      const from: RelaySaid = { t: 'from', id, say: message.say };
      this.inside.get(Number(message.id))?.socket.send(JSON.stringify(from));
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
    if (!this.may(one, said.length)) return;
    const to = said[0] as number;
    const passed = said.slice();
    passed[0] = id;
    for (const other of this.inside.values())
      if (other.member.id !== id && (to === EVERYBODY || to === other.member.id))
        other.socket.send(passed);
  }

  /** Somebody went. Where it was who ran the room, the one who has been in it longest does now: answers them. */
  leave(id: number): RelayMember | null {
    const one = this.inside.get(id);
    if (one === undefined) return null;
    this.inside.delete(id);
    this.tell({ t: 'out', id });
    if (!one.member.host) return null;
    const next = [...this.inside.values()].sort((a, b) => a.member.id - b.member.id)[0];
    if (next === undefined) return null;
    next.member = { ...next.member, host: true, shut: one.member.shut };
    this.tell({ t: 'host', id: next.member.id });
    return next.member;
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
