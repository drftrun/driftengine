import { expect, test } from 'vitest';
import { reached } from './reached.ts';

test('HOW FAR SOMEBODY IS IS SAID ONCE FOR EACH PLACE, short and within nought and one', () => {
  const heard: unknown[] = [];
  const tell = (message: unknown): void => void heard.push(message);
  reached(' The hall ', 0.25, tell);
  /* Called every frame it is still one message. */
  for (let i = 0; i < 100; i += 1) reached('The hall', 0.25, tell);
  reached('The hall', 0.5, tell);
  reached('The end', 7, tell);
  reached('x'.repeat(200), undefined, tell);
  reached('   ', 1, tell);
  expect(heard).toEqual([
    { driftgame: true, reached: { where: 'The hall', share: 0.25 } },
    { driftgame: true, reached: { where: 'The hall', share: 0.5 } },
    { driftgame: true, reached: { where: 'The end', share: 1 } },
    { driftgame: true, reached: { where: 'x'.repeat(60) } },
  ]);
  /* Where nobody holds the game nothing happens, and nothing is thrown. */
  expect(() => reached('The hall')).not.toThrow();
});
