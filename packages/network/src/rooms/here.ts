/**
 * Rooms inside one page, for whoever makes a game and wants to play it as two: nothing leaves the computer, and the line
 * between the two can be made as bad as somebody's far away. Matches are found here too, for fun and not for a rank.
 */
import { RoomsKept } from './kept.ts';
import type { KeptEnd } from './kept.ts';
import type { RelaySocket } from './relay.ts';

/** How bad the line is: how long a message takes one way, how uneven that is, and how much of what can be lost is. */
export interface BadLine {
  readonly delay: number;
  readonly jitter: number;
  readonly loss: number;
}

const FAST = 2;

/** What of a `WebSocket` a room uses, with no network under it. */
class HereSocket extends EventTarget {
  binaryType = 'arraybuffer';
  readyState: number = WebSocket.CONNECTING;
  readonly bufferedAmount = 0;
  private id = 0;
  private last = 0;

  constructor(
    private readonly server: KeptEnd,
    private readonly line: () => BadLine,
    private readonly left: () => void,
  ) {
    super();
    setTimeout(() => {
      if (this.readyState !== WebSocket.CONNECTING) return;
      this.readyState = WebSocket.OPEN;
      this.dispatchEvent(new Event('open'));
    }, 0);
  }

  private readonly theirs: RelaySocket = {
    send: (data) => {
      /* What is lost and what is late is as it would be on the way. The first two bytes say who from and which kind. */
      const { delay, jitter, loss } = this.line();
      const fast = typeof data !== 'string' && data[1] === FAST;
      // determinism: build-time — a line that is bad on purpose, for trying a game out
      const [lost, uneven] = [Math.random(), Math.random() * jitter];
      if (fast && lost < loss) return;
      const now = performance.now();
      const at = now + delay + (fast ? uneven : 0);
      /* Everything but places arrives in the order it was sent. */
      const due = fast ? at : Math.max(at, this.last);
      if (!fast) this.last = due;
      const message = typeof data === 'string' ? data : data.slice().buffer;
      setTimeout(() => {
        if (this.readyState === WebSocket.OPEN)
          this.dispatchEvent(new MessageEvent('message', { data: message }));
      }, due - now);
    },
    /* After what was said before it, or why somebody is shown out would never be heard. */
    close: (code) => {
      setTimeout(() => this.over(code), Math.max(this.line().delay, this.last - performance.now()));
    },
  };

  send(data: string | Uint8Array): void {
    if (this.readyState !== WebSocket.OPEN) return;
    if (typeof data !== 'string') this.server.bytes(this.id, data);
    else if (this.id > 0) this.server.text(this.id, data);
    else this.id = this.server.enter(data, this.theirs);
  }

  private over(code = 1000): void {
    if (this.readyState === WebSocket.CLOSED) return;
    this.readyState = WebSocket.CLOSED;
    if (this.id > 0) this.server.leave(this.id, true);
    this.gone(code);
  }

  private gone(code: number): void {
    this.left();
    this.dispatchEvent(Object.assign(new Event('close'), { code }));
  }
  close(): void {
    this.over();
  }

  /** The line breaks, and the room may have been forgotten with it. */
  cut(forgotten: boolean): void {
    if (this.readyState === WebSocket.CLOSED) return;
    this.readyState = WebSocket.CLOSED;
    if (this.id > 0 && !forgotten) this.server.leave(this.id, false);
    this.gone(1006);
  }
}

/** The rooms of one page. `socket` is given to whoever enters one, in the place of a real one. */
export class RoomsHere {
  line: BadLine = { delay: 0, jitter: 0, loss: 0 };
  private readonly kept = new RoomsKept({
    now: () => performance.now(),
    // determinism: build-time — codes of rooms, which no tick reads
    chance: () => Math.random(),
  });
  private readonly sockets = new Set<HereSocket>();

  readonly socket = (address: string): WebSocket => {
    const end = this.kept.at(new URL(address, 'ws://here').pathname);
    if (end === null) throw new Error(`There is no room at ${address}`);
    const socket: HereSocket = new HereSocket(
      end,
      () => this.line,
      () => this.sockets.delete(socket),
    );
    this.sockets.add(socket);
    return socket as unknown as WebSocket;
  };

  /** Every line breaks at once, to see what a game makes of it. `forgotten` is a server that began again. */
  cut(forgotten = false): void {
    if (forgotten) this.kept.forget();
    for (const socket of [...this.sockets]) socket.cut(forgotten);
  }
}
