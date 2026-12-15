/**
 * Finding the others: into a room by its code, and a line to whoever runs the game in it.
 *
 * Two browsers talk straight to each other where their networks let them, which is nearly always, and otherwise through the
 * relay. Straight is quicker and costs nobody anything, and it shows each of them the other's internet address, as it
 * does in every game without a server of its own: `direct` off sends everything through the relay instead.
 */
import { BROADCAST, WebRtcTransport } from '@driftengine/network';
import type { MessageSink, SocketLike, Transport, TransportState } from '@driftengine/network';
import type { Line } from './line.ts';
import { lineOver } from './line.ts';
import type { RelayHello, RelayRefusal, RelaySaid } from './relay.ts';
import { roomCode } from './relay.ts';

export interface Person {
  readonly id: number;
  readonly name: string;
}

export interface MeetOptions {
  /** Where rooms are: `wss://play.driftengine.dev`. */
  readonly relay: string;
  /** The game's id, so that two games never share a room. */
  readonly game: string;
  /** What the game is made of, which has to be the same for all of them: `madeOf`. */
  readonly made: string;
  readonly version: string;
  readonly name: string;
  readonly most: number;
  readonly direct?: boolean;
  /** Opens the way to the rooms: a `WebSocket`, unless somebody has another. */
  readonly socket?: (address: string) => WebSocket;
}

/** What a room tells of itself. */
export interface RoomEvents {
  /** Somebody came, went, or began to run it. */
  changed(): void;
  /** There is a line to somebody. Whoever runs the game has one to each, and the others one to them. */
  line(id: number, line: Line): void;
  gone(id: number): void;
  /** Somebody else runs it now. */
  host(id: number): void;
  /** It is over for this player, and why, in words. */
  closed(why: string): void;
}

/** Why somebody is not in a room. `why` is for a program, and the message for a person. */
export class NotLetIn extends Error {
  constructor(
    readonly why: RelayRefusal | 'away',
    message: string,
  ) {
    super(message);
  }
}

const REASONS: Readonly<Record<RelayRefusal, string>> = {
  none: 'There is no room with that code. Codes last as long as somebody is in the room.',
  taken: 'That code is in use. Try again.',
  full: 'That room is full.',
  shut: 'They have begun, and this game cannot be joined once it has.',
  other: 'They have another version of this game.',
  rude: 'The room did not understand this game.',
};

/** Introduces two networks to each other, and learns nothing but their addresses. */
const STUN = 'stun:stun.cloudflare.com:3478';
/** How long two browsers try to reach each other before everything goes through the relay. */
const PATIENCE = 7000;

type Signal =
  | { readonly offer: RTCSessionDescriptionInit }
  | { readonly answer: RTCSessionDescriptionInit }
  | { readonly ice: RTCIceCandidateInit | null }
  | { readonly through: 'relay' };

/** One of the two kinds of message, carried to one of them by the relay. */
class Carried implements Transport {
  readonly self = -1;
  state: TransportState = 'open';
  private readonly arrived: Uint8Array[] = [];

  constructor(
    private readonly socket: WebSocket,
    private readonly to: number,
    private readonly kind: number,
  ) {}

  take(bytes: Uint8Array): void {
    if (this.arrived.length < 4096) this.arrived.push(bytes);
  }
  send(_: number, message: Uint8Array): void {
    /* Where this is late, what is old is not worth sending after it. */
    if (this.state !== 'open' || this.socket.readyState !== WebSocket.OPEN) return;
    if (this.kind === FAST && this.socket.bufferedAmount > 200_000) return;
    const whole = new Uint8Array(message.length + 2);
    whole[0] = this.to;
    whole[1] = this.kind;
    whole.set(message, 2);
    this.socket.send(whole);
  }
  drain(into: MessageSink): void {
    for (const one of this.arrived.splice(0)) into(BROADCAST, one);
  }
  close(): void {
    this.state = 'closed';
  }
}
const [SURE, FAST] = [1, 2];

interface Meeting {
  connection: RTCPeerConnection | null;
  readonly carried: readonly [Carried, Carried];
  waiting: RTCIceCandidateInit[];
  timer: ReturnType<typeof setTimeout> | undefined;
  done: boolean;
  line: Line | null;
}

export class Room {
  id = 0;
  host = 0;
  readonly people = new Map<number, string>();
  private events: RoomEvents | null = null;
  private readonly early: ((events: RoomEvents) => void)[] = [];
  private readonly meetings = new Map<number, Meeting>();
  private over = false;

  private constructor(
    readonly code: string,
    private readonly socket: WebSocket,
    private readonly options: MeetOptions,
  ) {}

  /** Make a room. Answers once it is there for others to come to. */
  static async make(options: MeetOptions): Promise<Room> {
    for (let i = 0; i < 4; i += 1)
      try {
        return await Room.enter(
          options,
          roomCode(() => (crypto.getRandomValues(new Uint32Array(1))[0] ?? 0) / 2 ** 32),
          true,
        );
      } catch (error) {
        if (!(error instanceof NotLetIn) || error.why !== 'taken') throw error;
      }
    throw new NotLetIn('away', 'No room could be made just now. Try again in a moment.');
  }

  static join(options: MeetOptions, code: string): Promise<Room> {
    return Room.enter(options, code, false);
  }

  private static enter(options: MeetOptions, code: string, making: boolean): Promise<Room> {
    return new Promise((resolve, reject) => {
      const away = (): void =>
        reject(new NotLetIn('away', 'The rooms cannot be reached. Is there a network?'));
      let socket: WebSocket;
      try {
        socket = (options.socket ?? ((address) => new WebSocket(address)))(
          `${options.relay.replace(/^http/, 'ws').replace(/\/+$/, '')}/room/${encodeURIComponent(options.game)}/${code}`,
        );
      } catch {
        away();
        return;
      }
      socket.binaryType = 'arraybuffer';
      const room = new Room(code, socket, options);
      const timer = setTimeout(() => {
        away();
        socket.close();
      }, 10_000);
      socket.addEventListener('open', () => {
        const hello: RelayHello = {
          t: 'hi',
          name: options.name,
          made: options.made,
          version: options.version,
          most: options.most,
          making,
        };
        socket.send(JSON.stringify(hello));
      });
      socket.addEventListener('error', away);
      socket.addEventListener('close', () => {
        clearTimeout(timer);
        away();
        room.end('The line to the room was lost.');
      });
      socket.addEventListener('message', ({ data }) => {
        if (typeof data !== 'string') {
          room.bytes(new Uint8Array(data as ArrayBuffer));
          return;
        }
        const said = JSON.parse(data) as RelaySaid;
        if (said.t === 'no') {
          const theirs =
            said.why === 'other' && said.version !== undefined && said.version !== options.version
              ? `They play version ${said.version} of this game and you have ${options.version}. Load the page again to have the same.`
              : REASONS[said.why];
          reject(new NotLetIn(said.why, theirs));
          return;
        }
        room.hear(said);
        if (said.t === 'you') {
          clearTimeout(timer);
          resolve(room);
        }
      });
    });
  }

  get runs(): boolean {
    return this.id === this.host;
  }

  /** Who is in it, whoever runs it first. */
  list(): Person[] {
    return [...this.people]
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => Number(b.id === this.host) - Number(a.id === this.host) || a.id - b.id);
  }

  /** Be told of what happens in it from now on, and of what did since it was entered. */
  listen(events: RoomEvents): void {
    this.events = events;
    for (const one of this.early.splice(0)) one(events);
    if (!this.runs) this.meet(this.host);
  }

  private tell(act: (events: RoomEvents) => void): void {
    if (this.events === null) this.early.push(act);
    else act(this.events);
  }

  private hear(said: RelaySaid): void {
    switch (said.t) {
      case 'you':
        this.id = said.id;
        this.host = said.host;
        for (const one of said.who) this.people.set(one.id, one.name);
        break;
      case 'in':
        this.people.set(said.id, said.name);
        this.tell((events) => events.changed());
        break;
      case 'out':
        this.people.delete(said.id);
        this.part(said.id);
        this.tell((events) => events.gone(said.id));
        this.tell((events) => events.changed());
        break;
      case 'host':
        this.host = said.id;
        this.tell((events) => events.host(said.id));
        this.tell((events) => events.changed());
        if (!this.runs && this.events !== null) this.meet(said.id);
        break;
      case 'from':
        void this.signal(said.id, said.say as Signal);
        break;
      default:
    }
  }

  private say(id: number, say: Signal): void {
    if (this.socket.readyState === WebSocket.OPEN)
      this.socket.send(JSON.stringify({ t: 'to', id, say }));
  }

  // ---------------------------------------------------------------- one line

  private meetingWith(id: number): Meeting {
    let one = this.meetings.get(id);
    if (one === undefined) {
      one = {
        connection: null,
        carried: [new Carried(this.socket, id, SURE), new Carried(this.socket, id, FAST)],
        waiting: [],
        timer: undefined,
        done: false,
        line: null,
      };
      this.meetings.set(id, one);
    }
    return one;
  }

  /** Reach out to whoever runs the game. They answer. */
  private meet(id: number): void {
    const meeting = this.meetingWith(id);
    if (this.options.direct === false || typeof RTCPeerConnection === 'undefined') {
      this.carry(id);
      return;
    }
    const connection = this.connect(id, meeting);
    const sure = connection.createDataChannel('sure', { ordered: true });
    const fast = connection.createDataChannel('fast', { ordered: false, maxRetransmits: 0 });
    this.when(id, meeting, sure, fast);
    meeting.timer = setTimeout(() => {
      if (!meeting.done) this.carry(id);
    }, PATIENCE);
    void connection
      .createOffer()
      .then((offer) => connection.setLocalDescription(offer))
      .then(() => {
        if (connection.localDescription !== null)
          this.say(id, { offer: connection.localDescription.toJSON() });
      })
      .catch(() => this.carry(id));
  }

  private connect(id: number, meeting: Meeting): RTCPeerConnection {
    const connection = new RTCPeerConnection({ iceServers: [{ urls: STUN }] });
    meeting.connection = connection;
    connection.addEventListener('icecandidate', ({ candidate }) =>
      this.say(id, { ice: candidate === null ? null : candidate.toJSON() }),
    );
    connection.addEventListener('connectionstatechange', () => {
      if (connection.connectionState !== 'failed') return;
      /* Never reached, or lost while playing: the relay is there either way. */
      if (!this.runs) this.carry(id);
    });
    return connection;
  }

  /** Both channels open: that is the line. */
  private when(id: number, meeting: Meeting, sure: RTCDataChannel, fast: RTCDataChannel): void {
    const line = lineOver(
      new WebRtcTransport({ channel: sure as unknown as SocketLike & RTCDataChannel }),
      new WebRtcTransport({ channel: fast as unknown as SocketLike & RTCDataChannel }),
    );
    const open = (): void => {
      if (meeting.done || sure.readyState !== 'open' || fast.readyState !== 'open') return;
      this.have(id, meeting, line);
    };
    sure.addEventListener('open', open);
    fast.addEventListener('open', open);
    open();
  }

  private have(id: number, meeting: Meeting, line: Line): void {
    clearTimeout(meeting.timer);
    meeting.done = true;
    meeting.line = line;
    this.tell((events) => events.line(id, line));
  }

  /** Give up on reaching them straight: from here on the relay carries it. */
  private carry(id: number): void {
    const meeting = this.meetingWith(id);
    const lost = meeting.connection;
    meeting.connection = null;
    lost?.close();
    this.say(id, { through: 'relay' });
    this.have(id, meeting, lineOver(...meeting.carried, true));
  }

  private async signal(id: number, say: Signal | null): Promise<void> {
    if (say === null || typeof say !== 'object' || !this.people.has(id)) return;
    const meeting = this.meetingWith(id);
    try {
      if ('through' in say) {
        meeting.connection?.close();
        meeting.connection = null;
        this.have(id, meeting, lineOver(...meeting.carried, true));
      } else if ('offer' in say) {
        meeting.connection?.close();
        meeting.done = false;
        const connection = this.connect(id, meeting);
        const got: RTCDataChannel[] = [];
        connection.addEventListener('datachannel', ({ channel }) => {
          got.push(channel);
          const sure = got.find((one) => one.label === 'sure');
          const fast = got.find((one) => one.label === 'fast');
          if (sure !== undefined && fast !== undefined) this.when(id, meeting, sure, fast);
        });
        await connection.setRemoteDescription(say.offer);
        await connection.setLocalDescription(await connection.createAnswer());
        if (connection.localDescription !== null)
          this.say(id, { answer: connection.localDescription.toJSON() });
        await this.candidates(meeting);
      } else if ('answer' in say) {
        await meeting.connection?.setRemoteDescription(say.answer);
        await this.candidates(meeting);
      } else if ('ice' in say && say.ice !== null) {
        if (meeting.connection?.remoteDescription == null) meeting.waiting.push(say.ice);
        else await meeting.connection.addIceCandidate(say.ice);
      }
    } catch {
      /* A browser that could not make sense of it: the one who asked waits, and then uses the relay. */
    }
  }

  private async candidates(meeting: Meeting): Promise<void> {
    for (const one of meeting.waiting.splice(0)) await meeting.connection?.addIceCandidate(one);
  }

  private bytes(bytes: Uint8Array): void {
    const [from, kind] = [bytes[0] ?? 0, bytes[1]];
    const meeting = this.meetings.get(from);
    if (meeting === undefined) return;
    meeting.carried[kind === SURE ? 0 : 1].take(bytes.subarray(2));
  }

  private part(id: number): void {
    const meeting = this.meetings.get(id);
    if (meeting === undefined) return;
    this.meetings.delete(id);
    clearTimeout(meeting.timer);
    meeting.line?.close();
    meeting.connection?.close();
  }

  /** Whether the game goes straight to somebody, or through the relay. Null where there is no line. */
  straight(id: number): boolean | null {
    const meeting = this.meetings.get(id);
    return meeting?.line == null ? null : meeting.connection !== null;
  }

  /** Let nobody else in, or let them again. Only whoever runs it can. */
  shut(on: boolean): void {
    if (this.runs && this.socket.readyState === WebSocket.OPEN)
      this.socket.send(JSON.stringify({ t: 'shut', on }));
  }

  private end(why: string): void {
    if (this.over) return;
    this.over = true;
    for (const id of [...this.meetings.keys()]) this.part(id);
    this.tell((events) => events.closed(why));
  }

  leave(): void {
    this.over = true;
    for (const id of [...this.meetings.keys()]) this.part(id);
    this.socket.close();
  }
}

/** What a game is made of, as a number: two with the same play the same game. */
export function madeOf(...parts: readonly unknown[]): string {
  let [a, b] = [2166136261, 5381];
  for (const part of parts) {
    const words = typeof part === 'string' ? part : JSON.stringify(part ?? null);
    for (let i = 0; i < words.length; i += 1) {
      const one = words.charCodeAt(i);
      a = Math.imul(a ^ one, 16777619);
      b = (Math.imul(b, 33) + one) | 0;
    }
  }
  return `${(a >>> 0).toString(36)}.${(b >>> 0).toString(36)}`;
}
