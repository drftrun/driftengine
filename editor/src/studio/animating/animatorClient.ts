/**
 * Asks the worker for movements, one worker for as long as the editor is open.
 *
 * The recordings are twelve megabytes over the wire and are fetched when somebody first makes a movement and not before, so
 * whoever never does pays nothing for them.
 */
import people from '@driftengine/animator/recordings/karate.people?url';
import type { MotionAsked, MotionMade } from './animator.ts';
import type { Answer } from './animatorWorker.ts';

let worker: Worker | null = null;
let last = 0;
const waiting = new Map<
  number,
  { done: (made: MotionMade) => void; failed: (error: Error) => void }
>();

function begin(): Worker {
  const made = new Worker(new URL('./animatorWorker.ts', import.meta.url), { type: 'module' });
  made.onmessage = ({ data }: MessageEvent<Answer>) => {
    const one = waiting.get(data.id);
    waiting.delete(data.id);
    if ('made' in data) one?.done(data.made);
    else one?.failed(new Error(data.wrong));
  };
  made.onerror = (event) => {
    for (const one of waiting.values())
      one.failed(new Error(event.message || 'The movement could not be worked out.'));
    waiting.clear();
    worker = null;
  };
  return made;
}

export function askMotion(asked: MotionAsked): Promise<MotionMade> {
  worker ??= begin();
  const id = (last += 1);
  return new Promise((done, failed) => {
    waiting.set(id, { done, failed });
    worker?.postMessage({ id, asked, people: new URL(people, location.href).href });
  });
}
