/** Movements made off the page's thread, with everybody who was recorded kept in hand between one and the next. */
import { Crowd, openRecordings } from '@driftengine/animator';
import { makeMotion, needsPeople, person } from './animator.ts';
import type { MotionAsked, MotionMade } from './animator.ts';

interface Ask {
  readonly id: number;
  readonly asked: MotionAsked;
  /** Where the recordings are. */
  readonly people: string;
}
export type Answer =
  | { readonly id: number; readonly made: MotionMade }
  | { readonly id: number; readonly wrong: string };

const scope = self as unknown as {
  onmessage: ((event: MessageEvent<Ask>) => void) | null;
  postMessage(answer: Answer): void;
};

let crowd: Promise<Crowd> | null = null;
async function everybody(address: string): Promise<Crowd> {
  const answer = await fetch(address);
  if (!answer.ok)
    throw new Error(`The recordings of people could not be fetched (${answer.status}).`);
  return new Crowd(await openRecordings(await answer.arrayBuffer()), person());
}

scope.onmessage = async ({ data: { id, asked, people } }) => {
  try {
    if (needsPeople(asked)) {
      crowd ??= everybody(people);
      /* Somebody whose line dropped asks again and is not told of the first time for good. */
      crowd.catch(() => (crowd = null));
    }
    const made = makeMotion(
      asked,
      needsPeople(asked) ? await (crowd as Promise<Crowd>) : undefined,
    );
    scope.postMessage({ id, made });
  } catch (error) {
    scope.postMessage({ id, wrong: error instanceof Error ? error.message : String(error) });
  }
};
