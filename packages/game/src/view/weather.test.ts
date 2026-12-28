import { expect, it, vi } from 'vitest';
import type { RendererApi } from '@driftengine/core';
import { createEnvironment } from '@driftengine/core';

import { WORLD_GROUPS } from '../project/worldTable.ts';
import { dropsFor } from '../quality.ts';
import { Weather } from './weather.ts';

/** A scene's world as it is unless it says otherwise. */
const usual: Record<string, unknown> = Object.fromEntries(
  WORLD_GROUPS.flatMap(({ fields }) => fields).map((field) => [field.name, field.default]),
);
const world = (said: Record<string, unknown>) => ({ ...usual, ...said });
const renderer = () =>
  ({
    drawPrecipitation: vi.fn(),
    beginShadowPass: () => true,
    drawShadowCasters: vi.fn(),
    endShadowPass: () => {},
    shadowEpoch: 0,
    shadowMapSize: 1024,
  }) as unknown as RendererApi & Record<string, ReturnType<typeof vi.fn>>;

it('A SCENE THAT BEGINS IN THE RAIN IS WET ALREADY, and one that begins in snow is white', () => {
  const weather = new Weather(renderer(), 1);
  weather.update(world({ weather: 'rain', fall: 0.5 }), 1 / 60, 'one');
  expect(weather.amount).toBe(0.5);
  expect(weather.wet).toBeCloseTo(0.8 * 0.7, 6);
  weather.update(world({ weather: 'snow', gathers: 0.9 }), 1 / 60, 'another');
  expect([weather.lying, weather.wet]).toEqual([0.9, 0]);
});

/*
 * A turn of ten seconds: what falls is there in four, the ground wet in ten; it stops in four, and the street is dry thirty
 * after that.
 */
it('A CHANGE OF WEATHER TAKES ITS TIME: it begins, wets, ends and dries, each at its own pace', () => {
  const weather = new Weather(renderer(), 1);
  const clear = world({ weather: 'clear', weatherTurns: 10 });
  const rain = world({ weather: 'rain', fall: 1, weatherTurns: 10 });
  const run = (w: Record<string, unknown>, seconds: number): void => {
    for (let k = 0; k < seconds * 10; k++) weather.update(w, 0.1, 'one');
  };
  run(clear, 1);
  run(rain, 2);
  expect(weather.amount).toBeCloseTo(0.5, 6);
  expect(weather.wet).toBeCloseTo(0.2, 6);
  run(rain, 10);
  expect([weather.amount, weather.wet]).toEqual([1, 0.8]);
  run(clear, 4);
  expect(weather.amount).toBeCloseTo(0, 6);
  expect(weather.wet, 'and the street is wet yet').toBeGreaterThan(0.6);
  run(clear, 24);
  expect(weather.wet).toBeCloseTo(0, 6);
});

it('one kind ends before another begins, and rain grows into a storm without ending', () => {
  const shown = renderer();
  const weather = new Weather(shown, 1);
  const env = createEnvironment();
  weather.update(world({ weather: 'rain', fall: 0.6 }), 0.1, 'one');
  const least: number[] = [];
  for (let k = 0; k < 100; k++) {
    weather.update(world({ weather: 'storm', fall: 0.6, weatherTurns: 5 }), 0.1, 'one');
    least.push(weather.amount);
  }
  expect(Math.min(...least), 'never less than it was').toBeGreaterThanOrEqual(0.6);
  let through = 1;
  for (let k = 0; k < 100; k++) {
    weather.update(world({ weather: 'snow', fall: 0.6, weatherTurns: 5 }), 0.1, 'one');
    weather.ground(env);
    if (weather.amount === 0) through = 0;
    if (through === 1) expect(env.snow, 'nothing is white while it rains').toBeLessThan(0.5);
  }
  expect(through, 'it had stopped raining first').toBe(0);
  expect(env.rain, 'and snow makes no rings').toBe(0);
});

it('SNOW THAT LIES UNDER A CLEAR SKY STILL STAYS OUT FROM UNDER ROOFS, and nothing falls', () => {
  const shown = renderer();
  const weather = new Weather(shown, 1);
  weather.update(world({ snowGround: 0.7 }), 1 / 60, 'one');
  weather.fall(1 / 60, [0, 1, 0], 0, 0);
  weather.shelter(() => {});
  expect(shown['drawShadowCasters']).toHaveBeenCalledTimes(1);
  weather.draw({} as never, createEnvironment());
  expect(shown['drawPrecipitation']).not.toHaveBeenCalled();
  /* And a scene with no weather at all asks for nothing. */
  const dry = renderer();
  const none = new Weather(dry, 1);
  none.update(world({}), 1 / 60, 'one');
  none.fall(1 / 60, [0, 1, 0], 0, 0);
  none.shelter(() => {});
  expect(dry['drawShadowCasters']).not.toHaveBeenCalled();
});

it('a weaker device has fewer drops of the same rain', () => {
  expect([dropsFor('low'), dropsFor('medium'), dropsFor('high'), dropsFor('extra')]).toEqual([
    0.3, 0.6, 1, 1.4,
  ]);
});
