/**
 * Everybody who plays in a room, as one `Transport`: for a `LockstepSession`, or whatever a game sends many times a second.
 *
 * It is there at once. What is sent goes through the room until there is a straight way to somebody, and from then on by
 * that, once and for each of them by themselves. Whatever comes by either is handed over, because what was on the slower way
 * when they changed is still worth having: it was sent before, and nothing may be missing between the two.
 *
 * A way that has died says so only after many seconds. So where nothing was heard by the straight one for a second, while this
 * end still speaks, the room carries a copy. **What that gives up** is that a message may come twice, which whoever sends by
 * tick does not mind and a game that counts messages has to.
 *
 * Peers are known by their seat, which is what a session counts its participants by.
 */
import { BROADCAST } from '../transport.ts';
import type { MessageSink, PeerId, Transport, TransportState } from '../transport.ts';
import { AWAY_FOR, FOR_PLAYERS, FOR_WATCHERS } from './relay.ts';
import { GAME, WATCHED, addressed } from './ways.ts';
import type { Post, Ways } from './ways.ts';

/** What a message is, as its first byte. */
const [SAID, PING, PONG] = [0, 1, 2];
/** How often somebody is asked how far away they are, and how long a straight way may say nothing. In milliseconds. */
const ASK_EVERY = 500;
const SILENT = 1000;
/** How long what is for the watchers is gathered, and how much of it. They are behind by this, and it costs a tenth. */
const GATHER = 100;
const GATHERED = 16 * 1024;
/**
 * Somebody who begins to watch, or who comes back to it, is sent what was said this long before: see `recent`. In milliseconds,
 * and longer than somebody may be away. It is some thirty kilobytes of what a fight says.
 */
const BEFORE = AWAY_FOR + 5000;

/** Somebody who plays here too. */
export interface Peer {
  readonly seat: number;
  readonly ways: Ways;
  /** Something they said that came by the straight way, because there is no room any more. */
  readonly said: (words: Uint8Array) => void;
}

/** What of a room this needs. */
export interface Seats {
  readonly seat: () => number;
  readonly over: () => boolean;
  /** How many watch, and how often anybody came to it or came back. */
  readonly watchers: () => { readonly many: number; readonly arrivals: number };
  readonly post: Post;
  /** Those who play, without oneself. */
  readonly peers: () => Iterable<Peer>;
}

interface About {
  heard: number;
  asked: number;
  trip: number;
}

/** Everybody who plays in a room, as a `Transport` whose peers are the seats. `Room.transport` makes it. */
export class RoomTransport implements Transport {
  private readonly about = new WeakMap<Ways, About>();
  private readonly watched: { readonly from: PeerId; readonly message: Uint8Array }[] = [];
  /**
   * What was last said to everybody. Whoever comes to watch learns from one player where the game stands, and the players hear
   * of them at different moments: what one of them sent in between would reach nobody who watches, and a world that is built
   * from every input stands still for good where one is missing. The same is so of what was said while the room was away.
   */
  private recent: { readonly at: number; readonly message: Uint8Array }[] = [];
  private arrivals = 0;
  private gathered: Uint8Array[] = [];
  private size = 0;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private closed = false;
  private readonly asking = new Uint8Array(9);

  constructor(
    private readonly room: Seats,
    /** In milliseconds, of a clock that does not go back. */
    private readonly now: () => number = () => performance.now(),
  ) {}

  get self(): PeerId {
    return this.room.seat();
  }
  get state(): TransportState {
    return this.closed || this.room.over() ? 'closed' : 'open';
  }

  private of(ways: Ways): About {
    let about = this.about.get(ways);
    if (about === undefined)
      this.about.set(ways, (about = { heard: this.now(), asked: -Infinity, trip: -1 }));
    return about;
  }

  /** To whoever has that seat, or to all who play and watch. Somebody who watches is not heard. */
  send(to: PeerId, message: Uint8Array): void {
    if (this.state !== 'open' || this.room.seat() < 0) return;
    const whole = new Uint8Array(message.length + 1);
    whole[0] = SAID;
    whole.set(message, 1);
    const through: Peer[] = [];
    for (const peer of this.room.peers())
      if ((to === BROADCAST || to === peer.seat) && this.put(peer.ways, whole)) through.push(peer);
    /* One message to the room for all of them, where it is for more than one. */
    if (through.length > 1) this.room.post.send(addressed(FOR_PLAYERS, GAME, whole));
    else through[0]?.ways.carried.game.send(BROADCAST, whole);
    if (to === BROADCAST) this.show(message.slice());
  }

  /** By the straight way, where there is one. Answers whether the room has to carry it, or a copy. */
  private put(ways: Ways, whole: Uint8Array): boolean {
    if (ways.straight === null) return true;
    ways.straight.fast.send(BROADCAST, whole);
    return this.now() - this.of(ways).heard > SILENT;
  }

  drain(into: MessageSink): void {
    for (const { from, message } of this.watched.splice(0)) into(from, message);
    const now = this.now();
    for (const { seat, ways, said } of this.room.peers()) {
      const about = this.of(ways);
      const hear = (message: Uint8Array): void => {
        if (message[0] === SAID) into(seat, message.subarray(1));
        else if (message[0] === PING && message.length === 9) {
          const back = message.slice();
          back[0] = PONG;
          if (this.put(ways, back)) ways.carried.game.send(BROADCAST, back);
        } else if (message[0] === PONG && message.length === 9) {
          const trip = now - new DataView(message.buffer, message.byteOffset).getFloat64(1);
          if (trip >= 0) about.trip = about.trip < 0 ? trip : about.trip * 0.8 + trip * 0.2;
        }
      };
      /* What came through the room first: it is the older of the two where somebody changes over. */
      ways.carried.game.drain((_, message) => hear(message));
      ways.straight?.fast.drain((_, message) => {
        about.heard = now;
        hear(message);
      });
      ways.straight?.sure.drain((_, message) => said(message));
      if (this.room.seat() < 0 || now - about.asked < ASK_EVERY) continue;
      about.asked = now;
      this.asking[0] = PING;
      new DataView(this.asking.buffer).setFloat64(1, now);
      if (this.put(ways, this.asking)) ways.carried.game.send(BROADCAST, this.asking);
    }
  }

  /** There and back to whoever has that seat, in milliseconds, or -1 before it is known. */
  trip(seat: PeerId): number {
    for (const peer of this.room.peers()) if (peer.seat === seat) return this.of(peer.ways).trip;
    return -1;
  }

  // ---------------------------------------------------------------- for those who watch

  private show(message: Uint8Array): void {
    const now = this.now();
    const { many, arrivals } = this.room.watchers();
    if (many > 0 && this.room.post.open) {
      if (arrivals !== this.arrivals) for (const one of this.recent) this.gather(one.message);
      this.arrivals = arrivals;
      this.gather(message);
    }
    this.recent.push({ at: now, message });
    let old = 0;
    while ((this.recent[old]?.at ?? now) < now - BEFORE) old += 1;
    if (old > 300) this.recent = this.recent.slice(old);
  }

  private gather(message: Uint8Array): void {
    this.gathered.push(message);
    this.size += message.length + 4;
    if (this.size > GATHERED) this.flush();
    else this.timer ??= setTimeout(() => this.flush(), GATHER);
  }

  private flush(): void {
    clearTimeout(this.timer);
    this.timer = undefined;
    const all = new Uint8Array(this.size);
    const lengths = new DataView(all.buffer);
    let at = 0;
    for (const one of this.gathered) {
      lengths.setUint32(at, one.length);
      all.set(one, at + 4);
      at += one.length + 4;
    }
    this.gathered = [];
    this.size = 0;
    if (at > 0 && this.room.post.open) this.room.post.send(addressed(FOR_WATCHERS, WATCHED, all));
  }

  /** What was gathered by whoever has that seat. The room hands it over to somebody who watches. */
  take(seat: PeerId, all: Uint8Array): void {
    const lengths = new DataView(all.buffer, all.byteOffset, all.byteLength);
    for (let at = 0; at + 4 <= all.length;) {
      const length = lengths.getUint32(at);
      at += 4;
      if (at + length > all.length) return;
      if (this.watched.length < 16384)
        this.watched.push({ from: seat, message: all.subarray(at, at + length) });
      at += length;
    }
  }

  close(): void {
    this.closed = true;
    clearTimeout(this.timer);
  }
}
