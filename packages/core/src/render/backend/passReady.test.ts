import { expect, it, vi } from 'vitest';
import type { PassDefinition } from '../pass.ts';
import { passesReady } from './passReady.ts';

const pass = (label: string, ready?: () => Promise<unknown>): PassDefinition => ({
  label,
  draw: () => undefined,
  ...(ready === undefined ? {} : { ready }),
});

it('A GAME IS READY ONCE WHAT DRAWS WITH ITS RENDERER IS, each counted as it lands', async () => {
  let land: () => void = () => undefined;
  const heard: number[] = [];
  const made = passesReady(
    [
      pass('quick', async () => undefined),
      undefined,
      pass('slow', () => new Promise<void>((done) => (land = done))),
      pass('none'),
    ],
    () => heard.push(made.left()),
  );
  expect(made.left()).toBe(2);
  let isDone = false;
  void made.settled.then(() => (isDone = true));
  await new Promise((done) => setTimeout(done));
  expect([made.left(), isDone]).toEqual([1, false]);
  land();
  await made.settled;
  expect([made.left(), heard]).toEqual([0, [1, 0]]);
});

it('ONE THAT CANNOT BE COMPILED IS SAID BY NAME, and nobody waits for it for ever', async () => {
  const said = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  await passesReady([pass('clouds', () => Promise.reject(new Error('no')))], () => undefined)
    .settled;
  expect(said.mock.calls[0]?.[0]).toContain('clouds');
  said.mockRestore();
});
