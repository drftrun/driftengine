import { expect, test } from 'vitest';
import { FieldPresence } from './presence.ts';

test('A CAMERA THAT CUTS TAKES THE RADIUS THERE AS IT IS, and one that walks eases into a longer one', () => {
  const walks = new FieldPresence(0);
  const cuts = new FieldPresence(0);
  for (const field of [walks, cuts]) field.follow(true, 4, 0, 0, 0, 1 / 60);
  cuts.cut();
  for (const field of [walks, cuts]) field.follow(true, 20, 50, 0, 0, 1 / 60);
  expect(cuts.radius).toBe(20);
  expect(walks.radius).toBeLessThan(5);
  /* Once, and then it eases as before. */
  cuts.follow(true, 30, 50, 0, 0, 1 / 60);
  expect(cuts.radius).toBeLessThan(21);
});
