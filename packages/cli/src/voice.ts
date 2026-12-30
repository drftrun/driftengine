/**
 * Where a task's lines go: whoever runs it listens, and whatever it calls just speaks.
 *
 * A tool's parts are functions a game or a test calls by themselves, and most say a line or two on the way. Handing each a
 * logger put one in forty signatures. So the listener is the run's own, found through the call it was started by, and two
 * tasks an agent runs at once are never told apart wrongly. With nobody listening the lines are the console's.
 */
import { AsyncLocalStorage } from 'node:async_hooks';

export interface Voice {
  say(line: string): void;
  warn(line: string): void;
}

const CONSOLE: Voice = {
  say: (line) => console.log(line),
  warn: (line) => console.warn(line),
};
const heard = new AsyncLocalStorage<Voice>();

/** One line of what is going on. */
export const say = (line: string): void => (heard.getStore() ?? CONSOLE).say(line);
/** One line about something that will be wrong with the result, though there is one. */
export const warn = (line: string): void => (heard.getStore() ?? CONSOLE).warn(line);
/**
 * `work`, with everything said in it told to `voice`. What `voice` says of it in turn goes to whoever was listening before, so that a part which only wants
 * less said hands the rest on by `say` and `warn` themselves.
 */
export function heardBy<T>(voice: Voice, work: () => T): T {
  const before = heard.getStore() ?? CONSOLE;
  const on = (told: (line: string) => void) => (line: string) =>
    heard.run(before, () => told(line));
  return heard.run(
    { say: on((line) => voice.say(line)), warn: on((line) => voice.warn(line)) },
    work,
  );
}
