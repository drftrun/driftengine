import { expect, it } from 'vitest';
import { Doing } from './doing.ts';

it('SAYS WHAT IS ON ITS WAY UNTIL IT IS THERE, OR UNTIL IT CANNOT COME', async () => {
  const told: (readonly string[])[] = [];
  const doing: Doing = new Doing(() => told.push(doing.said));
  let come = (): void => undefined;
  let fail: (why: Error) => void = () => undefined;
  const one = doing.during('Making a person', new Promise<void>((done) => (come = done)));
  const two = doing.during('Reading car.glb', new Promise<void>((_, no) => (fail = no)));
  void doing.during('Making a person', Promise.resolve());
  expect(doing.said).toEqual(['Making a person', 'Reading car.glb']);
  come();
  await one;
  expect(doing.said).toEqual(['Reading car.glb']);
  fail(new Error('it is not a model'));
  await expect(two).rejects.toThrow('it is not a model');
  expect(doing.said).toEqual([]);
  expect(told.at(-1)).toEqual([]);
});
