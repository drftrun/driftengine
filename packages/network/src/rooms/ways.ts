/**
 * The two ways to somebody in a room: through the room, which is there from the beginning, and straight, if it can be had.
 *
 * Straight is quicker and costs nobody anything, and it shows each of them the other's internet address.
 */
import { BROADCAST } from '../transport.ts';
import type { MessageSink, Transport, TransportState } from '../transport.ts';
import { sendable } from '../transport.ts';
import { Direct, canBeDirect } from './direct.ts';
import type { Signal } from './direct.ts';

/** What a part of the game is, as its second byte on the way through the room. */
export const SURE = 1;
export const FAST = 2;
/** A message of a `RoomTransport`, to one of the players or to all of them. */
export const GAME = 3;
/** Several of those in one, for whoever watches. */
export const WATCHED = 4;

/** Puts bytes on the way through the room, or does nothing while there is no way. `late` is how many still wait to go. */
export interface Post {
  readonly open: boolean;
  readonly late: number;
  send(bytes: Uint8Array<ArrayBuffer>): void;
}

/** A part of the game with who it is for and what it is written before it. */
export function addressed(to: number, kind: number, message: Uint8Array): Uint8Array<ArrayBuffer> {
  const whole = new Uint8Array(message.length + 2);
  whole[0] = to;
  whole[1] = kind;
  whole.set(message, 2);
  return sendable(whole);
}

/** Where what is sent is late by this much, what is old is not worth sending after it. */
const TOO_LATE = 200_000;

/** One of the kinds of message, carried to one of them by the room. */
export class Carried implements Transport {
  readonly self = -1;
  state: TransportState = 'open';
  private readonly arrived: Uint8Array[] = [];

  constructor(
    private readonly post: Post,
    private readonly to: number,
    private readonly kind: number,
  ) {}

  take(bytes: Uint8Array): void {
    if (this.arrived.length < 4096) this.arrived.push(bytes);
  }
  send(_: number, message: Uint8Array): void {
    if (this.state !== 'open' || !this.post.open) return;
    if (this.kind !== SURE && this.post.late > TOO_LATE) return;
    this.post.send(addressed(this.to, this.kind, message));
  }
  drain(into: MessageSink): void {
    for (const one of this.arrived.splice(0)) into(BROADCAST, one);
  }
  close(): void {
    this.state = 'closed';
  }
}

export interface WaysEvents {
  readonly say: (signal: Signal) => void;
  /** The straight way is there. */
  readonly straight: () => void;
  /** It is not to be had, or it was and is lost. From here on the room carries everything. */
  readonly lost: () => void;
}

/** Everything there is to one other in the room. */
export class Ways {
  readonly carried: { readonly sure: Carried; readonly fast: Carried; readonly game: Carried };
  /** The straight way, or null where there is none. */
  straight: { readonly sure: Transport; readonly fast: Transport } | null = null;
  private direct: Direct | null = null;
  /** One try is all there is: a line that comes and goes is worse than the slower one. */
  private given = false;

  constructor(
    post: Post,
    id: number,
    private readonly events: WaysEvents,
  ) {
    this.carried = {
      sure: new Carried(post, id, SURE),
      fast: new Carried(post, id, FAST),
      game: new Carried(post, id, GAME),
    };
  }

  /** Try for a straight way, where nobody has yet. Answers whether there is one, or a try at it. */
  reach(): boolean {
    if (this.given || !canBeDirect()) return false;
    if (this.direct === null) this.begin().offer();
    return true;
  }

  private begin(): Direct {
    this.direct?.close();
    const one: Direct = new Direct({
      say: this.events.say,
      open: (sure, fast) => {
        this.straight = { sure, fast };
        this.events.straight();
      },
      lost: () => {
        if (this.direct === one) this.giveUp();
      },
    });
    return (this.direct = one);
  }

  /** What they said about the straight way. */
  hear(signal: Signal): void {
    if (this.given || !canBeDirect()) return;
    if ('offer' in signal) void this.begin().hear(signal);
    else void this.direct?.hear(signal);
  }

  /** No straight way, from here on. */
  giveUp(): void {
    if (this.given) return;
    this.given = true;
    this.drop();
    this.events.lost();
  }

  private drop(): void {
    const { direct } = this;
    this.direct = null;
    this.straight = null;
    direct?.close();
  }

  /** They have gone. */
  close(): void {
    this.given = true;
    this.drop();
    for (const one of Object.values(this.carried)) one.close();
  }
}
