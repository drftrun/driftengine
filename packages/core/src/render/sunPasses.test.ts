import { expect, test } from 'vitest';
import { SunPasses } from './sunPasses';

const sun = (light: number): { directionalColor: [number, number, number] } => ({
  directionalColor: [light, light, light],
});

test('NO MAP IS DRAWN FOR A SUN WITHOUT LIGHT, and one is again in the very frame it has some', () => {
  const passes = new SunPasses();
  const env = sun(0);
  const frame = (): boolean => {
    const drew = passes.wants('static');
    passes.began();
    passes.litWith(env);
    return drew;
  };
  expect([frame(), frame(), frame()]).toEqual([true, false, false]);
  env.directionalColor[2] = 0.01;
  expect(frame()).toBe(true);
});

test('A MAP THAT IS DRAWN ONCE IS DRAWN, whatever the sun does then: nobody would draw it again in the morning', () => {
  const passes = new SunPasses();
  passes.litWith(sun(0));
  passes.began();
  expect(passes.wants('static')).toBe(true);
  for (let i = 0; i < 5; i += 1) passes.began();
  expect(passes.wants('static')).toBe(true);
});

test('what keeps rain out is no map of the sun, and each layer is asked for by itself', () => {
  const passes = new SunPasses();
  passes.litWith(sun(0));
  passes.wants('shelter');
  passes.wants('static');
  passes.began();
  expect(passes.wants('shelter')).toBe(true);
  expect(passes.wants('near')).toBe(true);
  expect(passes.wants('static')).toBe(false);
});
