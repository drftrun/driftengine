import { celestialStateAt, createCelestialState } from '@driftengine/core';
import type { SkyStars } from '@driftengine/core';
import { expect, it } from 'vitest';
import { starsOf } from './starsOf.ts';

const SITE = { latitudeDeg: 45, longitudeDeg: 0, utcOffsetHours: 0 };
const DAY = Date.UTC(2026, 5, 21);
const made = (world: Record<string, number>) => {
  const out: SkyStars & { pole: [number, number, number] } = { pole: [0, 1, 0] };
  starsOf(world, 45, 7, out);
  return out;
};
/** A direction turned about an axis by an angle, the right hand's way: Rodrigues' own formula. */
const about = (v: readonly number[], [x, y, z]: readonly number[], by: number): number[] => {
  const [c, s] = [Math.cos(by), Math.sin(by)];
  const axis = [x!, y!, z!];
  const dot = axis.reduce((sum, a, i) => sum + a * v[i]!, 0);
  const cross = [0, 1, 2].map(
    (i) => axis[(i + 1) % 3]! * v[(i + 2) % 3]! - axis[(i + 2) % 3]! * v[(i + 1) % 3]!,
  );
  return v.map((a, i) => a * c + cross[i]! * s + axis[i]! * dot * (1 - c));
};

it('THE STARS GO OVER THE SKY WITH THE SUN: undone by how far they have turned it stands in one place among them all day, wherever north is', () => {
  const state = createCelestialState();
  for (const north of [0, 90, -40]) {
    const among = [5, 8, 12, 17, 23].map((hour) => {
      celestialStateAt(DAY + hour * 3_600_000, -Math.PI / 2 + (north * Math.PI) / 180, state, SITE);
      const { turn, pole } = made({ hour, north });
      return about(state.sunDir, pole, -turn!);
    });
    for (const place of among)
      place.forEach((c, i) => expect(c, `north ${north}`).toBeCloseTo(among[0]![i]!, 2));
  }
});

it('THEY ARE AS MANY, AS BRIGHT AND AS RESTLESS AS THE WORLD SAYS, and as an eye sees them where it says nothing', () => {
  expect(made({ stars: 2.5, starLight: 0.4, starTwinkle: 1, milkyWay: 0.6 })).toMatchObject({
    amount: 2.5,
    brightness: 0.4,
    twinkle: 1,
    milkyWay: 0.6,
    clock: 7,
  });
  expect(made({})).toMatchObject({ amount: 1, brightness: 1, twinkle: 0.5, milkyWay: 0 });
});
