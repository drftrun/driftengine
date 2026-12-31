import { expect, test } from 'vitest';
import { SunPasses } from './sunPasses';

const sun = (light: number): { directionalColor: [number, number, number] } => ({
  directionalColor: [light, light, light],
});

const draws = (passes: SunPasses, layer: Parameters<SunPasses['asks']>[0]): boolean =>
  passes.asks(layer) === 'drawn';

test('NO MAP IS DRAWN FOR A SUN WITHOUT LIGHT, and one is again in the very frame it has some', () => {
  const passes = new SunPasses();
  const env = sun(0);
  const frame = (): boolean => {
    const drew = draws(passes, 'static');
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
  expect(draws(passes, 'static')).toBe(true);
  for (let i = 0; i < 5; i += 1) passes.began();
  expect(draws(passes, 'static')).toBe(true);
});

test('what keeps rain out is no map of the sun, and each layer is asked for by itself', () => {
  const passes = new SunPasses();
  passes.litWith(sun(0));
  draws(passes, 'shelter');
  draws(passes, 'static');
  passes.began();
  expect(draws(passes, 'shelter')).toBe(true);
  expect(draws(passes, 'near')).toBe(true);
  expect(draws(passes, 'static')).toBe(false);
});

test('THE SUN IS DARK ONLY WHERE NOTHING OF THE FRAME HAD LIGHT FROM IT, whatever was drawn last', () => {
  const passes = new SunPasses();
  const [day, dust] = [sun(3), sun(0)];
  const frame = (...envs: ReturnType<typeof sun>[]): string => {
    const answer = passes.asks('near');
    passes.began();
    for (const env of envs) passes.litWith(env);
    return answer;
  };
  for (let i = 0; i < 4; i += 1) expect(frame(day, dust)).toBe('drawn');
  for (let i = 0; i < 4; i += 1) expect(frame(dust, day)).toBe('drawn');
  /* The sun goes down: the people who move are taken out of their map once, and it is left alone after that. */
  day.directionalColor.fill(0);
  expect([1, 2, 3, 4].map(() => frame(day, dust))).toEqual(['emptied', 'left', 'left', 'left']);
  day.directionalColor.fill(1);
  expect(frame(day, dust)).toBe('drawn');
  /* What does not move stays as it was drawn: nobody may ask for it again. */
  const still = new SunPasses();
  still.litWith(dust);
  still.asks('static');
  still.began();
  still.litWith(dust);
  expect(still.asks('static')).toBe('left');
});
