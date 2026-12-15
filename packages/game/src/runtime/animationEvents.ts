/**
 * The messages an animation made by hand says as it passes its moments, said by whoever does it: a footstep, the moment a
 * blow lands. Kept in time here, a step at a time, so that a game played again says them at the same steps, whatever is
 * drawn and however fast.
 */
import { handMadeFor } from '../people/handMade.ts';
import type { Play } from './play.ts';
import type { Thing } from './thing.ts';

interface Clock {
  name: string;
  seconds: number;
}

/** The name of what a thing does by hand, where it is one with messages: its motion, or its model's animation. */
function doneBy(thing: Thing): string {
  if (thing.components.has('person')) return thing.text('person', 'motion');
  if (thing.components.has('model')) return thing.text('model', 'animation');
  return '';
}

export function stepAnimationEvents(play: Play, dt: number): void {
  const { animations } = play.project;
  if (Object.keys(animations).length === 0) return;
  for (const kind of ['person', 'model'] as const)
    for (const thing of play.having(kind)) {
      const name = doneBy(thing);
      const made = handMadeFor(play.project, name, () => true);
      if (made === null || made.events === undefined || made.events.length === 0) continue;
      const clock = thing.remember<Clock>('animationClock', () => ({ name, seconds: 0 }));
      if (clock.name !== name) {
        clock.name = name;
        clock.seconds = 0;
      }
      const speed = thing.number(kind, 'speed') || 1;
      const from = clock.seconds;
      const to = from + dt * speed;
      clock.seconds = to;
      const { length } = made;
      for (const { at, message } of made.events) {
        /* Each time round the loop, or once where it does not loop. */
        const rounds = made.loop === true ? Math.floor(to / length) - Math.floor(from / length) : 0;
        const before = made.loop === true ? from % length : Math.min(from, length);
        const after = made.loop === true ? to % length : Math.min(to, length);
        const passed =
          rounds === 0 ? at > before && at <= after : at > before || at <= after || rounds > 1;
        if (passed) play.rules.emit({ type: 'message', message, who: thing });
      }
    }
}
