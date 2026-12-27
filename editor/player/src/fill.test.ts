import { expect, it } from 'vitest';
import type { ScreenWay } from '@driftengine/game';
import { fillWhenAsked } from './fill.ts';

/** A page in a frame, as far as this goes: what it was asked to do, in order, and what it said to the page round it. */
function page(options: { readonly fills?: boolean; readonly turns?: boolean } = {}) {
  const did: string[] = [];
  let hear: (data: unknown, fromAround: boolean) => void = () => undefined;
  let know: (way: ScreenWay) => void = () => undefined;
  fillWhenAsked({
    listen: (heard) => (hear = heard),
    way: new Promise((resolve) => (know = resolve)),
    fill: () => {
      did.push('fill');
      return options.fills === false ? Promise.reject(new TypeError('no')) : Promise.resolve();
    },
    turn: (way) => {
      did.push(`turn ${way}`);
      return options.turns === false ? Promise.reject(new Error('a desk')) : Promise.resolve();
    },
    tell: (message) => did.push(JSON.stringify(message)),
  });
  const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
  return { did, hear: (data: unknown, around = true) => hear(data, around), know, settle };
}

it('SAYS THAT IT CAN, AND FILLS THE SCREEN BEFORE IT KNOWS WHICH WAY TO TURN IT', async () => {
  const one = page();
  expect(one.did).toEqual(['{"fills":true}']);
  one.hear({ drift: 'fill' });
  /* The press that was handed on is good for a moment only, and the game's file may still be on its way. */
  expect(one.did.slice(1)).toEqual(['fill']);
  await one.settle();
  one.know('portrait');
  await one.settle();
  expect(one.did.slice(2)).toEqual(['{"screen":"portrait"}', 'turn portrait']);
});

it('leaves a phone as it is held where the game goes either way up', async () => {
  const one = page();
  one.know('any');
  one.hear({ drift: 'fill' });
  await one.settle();
  expect(one.did).not.toContain('turn any');
});

it('says so where the browser does not let it, and is quiet where only the turning is refused', async () => {
  const refused = page({ fills: false });
  refused.know('landscape');
  refused.hear({ drift: 'fill' });
  await refused.settle();
  expect(refused.did.at(-1)).toBe('{"full":false}');
  expect(refused.did).not.toContain('turn landscape');

  const desk = page({ turns: false });
  desk.know('landscape');
  desk.hear({ drift: 'fill' });
  await desk.settle();
  expect(desk.did).not.toContain('{"full":false}');
});

it('hears nobody but the page round it, and nothing but that', async () => {
  const one = page();
  one.hear({ drift: 'fill' }, false);
  for (const data of [null, 'fill', { drift: 'pass' }, {}]) one.hear(data);
  await one.settle();
  expect(one.did).toEqual(['{"fills":true}']);
});
