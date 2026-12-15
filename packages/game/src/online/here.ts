/**
 * Rooms inside one page, for whoever makes a game and wants to play it as two: nothing leaves the computer, and the line
 * between the two can be made as bad as somebody's far away.
 */
import { RelayRoom } from './relay.ts';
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
    private readonly room: RelayRoom,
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
      if (fast && Math.random() < loss) return;
      const now = performance.now();
      const at = now + delay + (fast ? Math.random() * jitter : 0);
      /* Everything but places arrives in the order it was sent. */
      const due = fast ? at : Math.max(at, this.last);
      if (!fast) this.last = due;
      const message = typeof data === 'string' ? data : data.slice().buffer;
      setTimeout(() => {
        if (this.readyState === WebSocket.OPEN)
          this.dispatchEvent(new MessageEvent('message', { data: message }));
      }, due - now);
    },
    close: () => this.over(),
  };

  send(data: string | Uint8Array): void {
    if (this.readyState !== WebSocket.OPEN) return;
    if (typeof data !== 'string') this.room.bytes(this.id, data);
    else if (this.id > 0) this.room.text(this.id, data);
    else this.id = this.room.enter(data, this.theirs)?.id ?? 0;
  }

  private over(): void {
    if (this.readyState === WebSocket.CLOSED) return;
    this.readyState = WebSocket.CLOSED;
    if (this.id > 0) this.room.leave(this.id);
    this.left();
    this.dispatchEvent(new Event('close'));
  }
  close(): void {
    this.over();
  }
}

/** The rooms of one page. `socket` is given to whoever enters one, in the place of a real one. */
export class RoomsHere {
  line: BadLine = { delay: 0, jitter: 0, loss: 0 };
  private readonly rooms = new Map<string, RelayRoom>();

  readonly socket = (address: string): WebSocket => {
    const name = new URL(address, 'ws://here').pathname;
    let room = this.rooms.get(name);
    if (room === undefined) this.rooms.set(name, (room = new RelayRoom(() => performance.now())));
    const here = room;
    return new HereSocket(
      here,
      () => this.line,
      () => {
        if (here.size === 0) this.rooms.delete(name);
      },
    ) as unknown as WebSocket;
  };
}
