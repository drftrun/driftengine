/**
 * A way to somebody else's computer, whatever it is made of.
 *
 * Two kinds of message go along it. What happened has to arrive, once and in order: a door opened, a shot was fired. Where
 * something is has to arrive at once or not at all, because the next one says it better.
 */
import type { Transport } from '../transport.ts';

/** A line to somebody: what it carries for certain, and what it carries at once or not at all. */
export interface Line {
  readonly open: boolean;
  /** Carried by a server that counts every message: half as many are sent along it. */
  readonly carried: boolean;
  /** Arrives, once and in the order it was sent. */
  sure(message: unknown): void;
  /** Arrives soon, or never. */
  fast(message: Uint8Array): void;
  /** Hand over what has come since the last time. */
  drain(sure: (message: unknown) => void, fast: (message: Uint8Array) => void): void;
  close(): void;
}

const writing = new TextEncoder();
const reading = new TextDecoder();
/** No message between two players is longer. A scene of a thousand things that all changed is a tenth of it. */
const LONGEST = 4 * 1024 * 1024;

/** A line made of two of the engine's transports, such as two channels of one connection. */
export function lineOver(sure: Transport, fast: Transport, carried = false): Line {
  return {
    carried,
    get open() {
      return sure.state === 'open' && fast.state === 'open';
    },
    sure: (message) => sure.send(-1, writing.encode(JSON.stringify(message))),
    fast: (message) => fast.send(-1, message),
    drain(heard, placed) {
      sure.drain((_, bytes) => {
        if (bytes.length > LONGEST) return;
        let said: unknown;
        try {
          said = JSON.parse(reading.decode(bytes));
        } catch {
          return;
        }
        heard(said);
      });
      fast.drain((_, bytes) => placed(bytes));
    },
    close() {
      sure.close();
      fast.close();
    },
  };
}
