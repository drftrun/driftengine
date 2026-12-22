/**
 * Being there without looking for anybody yet, on the page where a game is played with others.
 *
 * Two who open that page and see nobody both leave it, because neither is known to anybody before one of them goes into line.
 * This tells the service that somebody is there, and tells them how many are. Nothing is said of who they are, and nobody is
 * brought together with them.
 *
 * Whoever goes into line or into a room is counted there, and is to be stopped here, or they are counted twice. That is left
 * to the game, because it alone knows which of its pages is open. Somebody whose page is open and who looks at another is
 * counted too: a game that wants only those who look stops it while its page is hidden.
 */
import { whenPageGoes } from '../rooms/page.ts';
import type { Crowd, LobbySaid } from './lobby.ts';
import { socketAt } from './place.ts';
import type { OnlinePlace } from './place.ts';

/** What somebody who is only there wants to hear, and until when. */
export interface AttendOptions {
  /** How many wait, play and are there, whenever that changes, or null while the service cannot be reached. */
  readonly heard: (crowd: Crowd | null) => void;
  /** They have left the page, or gone into line or into a room. */
  readonly signal: AbortSignal;
}

export const PING_EVERY = 20_000;
/** How long to wait before each try to be there again, and the last for as long as it takes. */
const AGAIN = [1000, 2500, 5000, 10_000, 30_000];

/** The numbers as a service said them. One of before 4.26.0 does not know who is only there. */
export const crowdOf = ({
  waiting,
  playing,
  here = waiting + playing,
}: Omit<Crowd, 'here'> & Partial<Crowd>): Crowd => ({
  waiting,
  playing,
  here,
});

/** Be counted as somebody who is there, and hear how many are, until the signal says to stop. */
export function attend(place: OnlinePlace, { heard, signal }: AttendOptions): void {
  let tries = 0;
  /** Whether it was said that nothing is known. */
  let dark = false;
  const stand = (): void => {
    let over = false;
    let socket: WebSocket | null = null;
    let clock: ReturnType<typeof setInterval> | undefined;
    const end = (): void => {
      over = true;
      clearInterval(clock);
      stay();
      signal.removeEventListener('abort', end);
      socket?.close();
    };
    const lost = (): void => {
      if (over) return;
      end();
      const again = setTimeout(
        () => {
          signal.removeEventListener('abort', forget);
          stand();
        },
        AGAIN[Math.min(tries, AGAIN.length - 1)],
      );
      const forget = (): void => clearTimeout(again);
      signal.addEventListener('abort', forget, { once: true });
      tries += 1;
      if (!dark) heard(null);
      dark = true;
    };
    /* A page that is put away keeps its clock standing, so who comes back to it is there again by the same way. */
    const stay = whenPageGoes(lost);
    signal.addEventListener('abort', end);
    try {
      socket = (place.socket ?? ((address) => new WebSocket(address)))(socketAt(place, 'find'));
    } catch {
      lost();
      return;
    }
    const say = (t: string): void => {
      if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ t }));
    };
    socket.addEventListener('open', () => {
      say('attend');
      clock = setInterval(() => say('ping'), PING_EVERY);
    });
    socket.addEventListener('error', lost);
    socket.addEventListener('close', lost);
    socket.addEventListener('message', ({ data }) => {
      if (over || typeof data !== 'string') return;
      const said = JSON.parse(data) as LobbySaid;
      if (said.t !== 'here') return;
      tries = 0;
      dark = false;
      heard(crowdOf(said));
    });
  };
  if (!signal.aborted) stand();
}
