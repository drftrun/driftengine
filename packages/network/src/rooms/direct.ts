/**
 * Two browsers talking straight to each other: making it happen, and noticing that it is over.
 *
 * Somebody has to carry the first messages between them, which is what `say` is given for. It learns nothing but their
 * addresses, and each of the two learns the other's, as in every game without a server of its own.
 */
import type { Transport } from '../transport.ts';
import { WebRtcTransport } from '../webrtc.ts';

/** Introduces two networks to each other. */
const STUN = 'stun:stun.cloudflare.com:3478';

/** What two browsers tell each other before there is a line. */
export type Signal =
  | { readonly offer: RTCSessionDescriptionInit }
  | { readonly answer: RTCSessionDescriptionInit }
  | { readonly ice: RTCIceCandidateInit | null };

/** A message of somebody's, as a signal, or null for what is none. */
export const signalIn = (said: unknown): Signal | null =>
  typeof said === 'object' &&
  said !== null &&
  ('offer' in said || 'answer' in said || 'ice' in said)
    ? (said as Signal)
    : null;

/** Whether this is a place where browsers can talk straight to each other. */
export const canBeDirect = (): boolean => typeof RTCPeerConnection !== 'undefined';

export interface DirectEvents {
  readonly say: (signal: Signal) => void;
  /** There is a line: what has to arrive goes by the first, and what is soon old by the second. */
  readonly open: (sure: Transport, fast: Transport) => void;
  /** It was never made, or it is lost. Told once. */
  readonly lost: () => void;
}

/** A line to one other, or the try at one. */
export class Direct {
  private readonly connection: RTCPeerConnection;
  private readonly waiting: RTCIceCandidateInit[] = [];
  private opened = false;
  private over = false;

  constructor(private readonly events: DirectEvents) {
    this.connection = new RTCPeerConnection({ iceServers: [{ urls: STUN }] });
    this.connection.addEventListener('icecandidate', ({ candidate }) => {
      if (!this.over) events.say({ ice: candidate === null ? null : candidate.toJSON() });
    });
    this.connection.addEventListener('connectionstatechange', () => {
      const { connectionState } = this.connection;
      if (connectionState === 'failed' || connectionState === 'closed') this.lose();
    });
  }

  /** Reach out. The other one answers. */
  offer(): void {
    const { connection } = this;
    this.when(
      connection.createDataChannel('sure', { ordered: true }),
      connection.createDataChannel('fast', { ordered: false, maxRetransmits: 0 }),
    );
    void this.describe(
      () => connection.createOffer(),
      (offer) => ({ offer }),
    );
  }

  private async describe(
    make: () => Promise<RTCSessionDescriptionInit>,
    say: (description: RTCSessionDescriptionInit) => Signal,
  ): Promise<void> {
    try {
      await this.connection.setLocalDescription(await make());
      const { localDescription } = this.connection;
      if (localDescription !== null && !this.over) this.events.say(say(localDescription.toJSON()));
    } catch {
      this.lose();
    }
  }

  /** What the other one said about the line. */
  async hear(signal: Signal): Promise<void> {
    const { connection } = this;
    try {
      if ('offer' in signal) {
        const got: RTCDataChannel[] = [];
        connection.addEventListener('datachannel', ({ channel }) => {
          got.push(channel);
          const sure = got.find((one) => one.label === 'sure');
          const fast = got.find((one) => one.label === 'fast');
          if (sure !== undefined && fast !== undefined) this.when(sure, fast);
        });
        await connection.setRemoteDescription(signal.offer);
        await this.describe(
          () => connection.createAnswer(),
          (answer) => ({ answer }),
        );
        await this.candidates();
      } else if ('answer' in signal) {
        await connection.setRemoteDescription(signal.answer);
        await this.candidates();
      } else if (signal.ice !== null) {
        if (connection.remoteDescription === null) this.waiting.push(signal.ice);
        else await connection.addIceCandidate(signal.ice);
      }
    } catch {
      /* One browser could not make sense of the other: whoever waits for a line goes on without. */
    }
  }

  private async candidates(): Promise<void> {
    for (const one of this.waiting.splice(0)) await this.connection.addIceCandidate(one);
  }

  /** Both channels open: that is the line. Either of them closed: that was it. */
  private when(sure: RTCDataChannel, fast: RTCDataChannel): void {
    const transports = [sure, fast].map((channel) => new WebRtcTransport({ channel }));
    const open = (): void => {
      if (this.opened || this.over) return;
      if (sure.readyState !== 'open' || fast.readyState !== 'open') return;
      this.opened = true;
      this.events.open(transports[0] as Transport, transports[1] as Transport);
    };
    for (const channel of [sure, fast]) {
      channel.addEventListener('open', open);
      channel.addEventListener('close', () => this.lose());
    }
    open();
  }

  private lose(): void {
    if (this.over) return;
    this.close();
    this.events.lost();
  }

  /** The end of it, with nobody told. */
  close(): void {
    if (this.over) return;
    this.over = true;
    this.connection.close();
  }
}
