/** The worker of `DrftAside`: reads one `.drft` after another and hands each over with its memory. No top-level await, for the reason `bcWorker.ts` gives. */
import { answerDrft } from './drftAside.ts';
import type { AsideRequest } from './drftAside.ts';

const scope = globalThis as unknown as {
  onmessage: ((event: { data: AsideRequest }) => void) | null;
  postMessage(reply: unknown, transfer: ArrayBuffer[]): void;
};

scope.onmessage = (event): void => {
  const { reply, gives } = answerDrft(event.data);
  scope.postMessage(reply, gives);
};
