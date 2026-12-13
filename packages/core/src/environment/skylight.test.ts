/**
 * The sky of real air against a path tracer, and the light it lays on a scene.
 *
 * The expected numbers are not this module's. A separate program followed sixty thousand paths of light for each,
 * backward from the eye through a round planet's air of the same make-up, every order of scattering and every
 * bounce off the ground counted, the sun a point that lays one on what faces it. Its own noise is about a percent.
 */
import { beforeAll, describe, expect, it } from 'vitest';

import type { Vec3 } from '../math/color.ts';
import { buildAirTable, type AirTable } from './airTable.ts';
import { createSkylight, resolveSkylight, skyRadiance, type SkyAir } from './skylight.ts';

const DEGREE = Math.PI / 180;
/** A direction `up` degrees high and `round` degrees from the sun's bearing, which is +x. */
const along = (up: number, round = 0): Vec3 => [
  Math.cos(up * DEGREE) * Math.cos(round * DEGREE),
  Math.sin(up * DEGREE),
  Math.cos(up * DEGREE) * Math.sin(round * DEGREE),
];

let table: AirTable;
/** A sun that lays one on what faces it, which is a light of one over pi here. */
let air: SkyAir;
beforeAll(() => {
  table = buildAirTable();
  air = { table, sunlight: [1 / Math.PI, 1 / Math.PI, 1 / Math.PI] };
});

describe('the sky itself', () => {
  it.each([
    /* The sun's height, how far off it may be, what falls on level ground, and the sky in five directions:
       overhead, thirty degrees up toward the sun and away from it, five up toward it and to the side. */
    {
      sun: 60,
      within: 0.11,
      ground: [3.43e-2, 7.09e-2, 1.54e-1],
      seen: [
        [90, 0, 7.09e-3, 1.52e-2, 3.52e-2],
        [30, 0, 1.42e-2, 2.91e-2, 6.29e-2],
        [30, 180, 8.8e-3, 1.99e-2, 4.65e-2],
        [5, 0, 4.44e-2, 7.8e-2, 1.2e-1],
        [5, 90, 3.69e-2, 6.68e-2, 1.05e-1],
      ],
    },
    {
      sun: 10,
      within: 0.1,
      ground: [2.2e-2, 3.77e-2, 6.95e-2],
      seen: [
        [90, 0, 2.82e-3, 5.5e-3, 1.21e-2],
        [30, 0, 1.31e-2, 1.94e-2, 3.33e-2],
        [30, 180, 8.04e-3, 1.48e-2, 2.85e-2],
        [5, 0, 1.41e-1, 1.19e-1, 9.05e-2],
        [5, 90, 2.22e-2, 3.31e-2, 4.1e-2],
      ],
    },
    {
      sun: 0,
      within: 0.12,
      ground: [9.15e-3, 7.88e-3, 1.12e-2],
      seen: [
        [90, 0, 1.2e-3, 1.19e-3, 2.08e-3],
        [30, 0, 4.35e-3, 3.83e-3, 5.53e-3],
        [30, 180, 3.89e-3, 3.34e-3, 4.77e-3],
        [5, 0, 4.17e-2, 1.58e-2, 7.81e-3],
        [5, 90, 8.82e-3, 5.6e-3, 4.25e-3],
      ],
    },
    {
      sun: -3,
      within: 0.2,
      ground: [1.71e-3, 1.08e-3, 1.92e-3],
      seen: [
        [90, 0, 2.25e-4, 1.66e-4, 3.65e-4],
        [30, 0, 8.86e-4, 6.02e-4, 1.08e-3],
        [30, 180, 6.4e-4, 3.51e-4, 6.59e-4],
        [5, 0, 5.24e-3, 2.69e-3, 1.83e-3],
        [5, 90, 1.36e-3, 5.58e-4, 6.49e-4],
      ],
    },
  ])('WITH THE SUN $sun DEGREES UP IS WHAT A PATH TRACER SEES', ({ sun, within, ground, seen }) => {
    const light = resolveSkylight(air, along(sun), null, createSkylight());
    for (let c = 0; c < 3; c++) {
      /* What falls, over pi, is the ambient a lit surface is given. */
      const off = ((light.ambient[c] as number) * Math.PI) / (ground[c] as number) - 1;
      expect(Math.abs(off), `on the ground, colour ${c}`).toBeLessThan(within);
    }
    for (const [up, round, ...wanted] of seen as [number, number, ...number[]][]) {
      const rgb = skyRadiance(air, along(up, round), along(sun), null, [0, 0, 0]);
      for (let c = 0; c < 3; c++) {
        const off = (rgb[c] as number) / (wanted[c] as number) - 1;
        expect(Math.abs(off), `${up} up, ${round} round, colour ${c}`).toBeLessThan(within);
      }
    }
  });

  it('IS THE SAME WHICHEVER WAY THE COMPASS POINTS, and has no seam overhead', () => {
    const here = skyRadiance(air, along(20, 40), along(8), null, [0, 0, 0]);
    const turned = skyRadiance(air, along(20, 130), along(8, 90), null, [0, 0, 0]);
    for (let c = 0; c < 3; c++) expect(turned[c]).toBeCloseTo(here[c] as number, 10);
    const [a, b] = [along(89.9, 0), along(89.9, 180)].map((dir) =>
      skyRadiance(air, dir, along(30), null, [0, 0, 0]),
    ) as [Vec3, Vec3];
    for (let c = 0; c < 3; c++) {
      expect(Math.abs((a[c] as number) / (b[c] as number) - 1)).toBeLessThan(0.02);
    }
  });

  it('HAS THE GROUND BELOW IT, its own colour under that light, and paler toward the edge', () => {
    for (const sun of [50, 8, -2]) {
      const light = resolveSkylight(air, along(sun), null, createSkylight());
      for (let c = 0; c < 3; c++) {
        /* Two hundred metres of air is all there is between, and what it takes it nearly gives back. */
        const off = (light.skyDeep[c] as number) / (light.ambientGround[c] as number) - 1;
        expect(Math.abs(off), `sun ${sun}, colour ${c}`).toBeLessThan(0.08);
      }
    }
    const far = skyRadiance(air, along(-0.8, 90), along(50), null, [0, 0, 0]);
    const below = skyRadiance(air, along(-60, 90), along(50), null, [0, 0, 0]);
    expect(far[2] / far[0]).toBeGreaterThan((below[2] / below[0]) * 1.1);
  });

  it('is lit by the moon as by the sun, and by the two of them together', () => {
    const both: SkyAir = { table, sunlight: [1, 1, 1], moonlight: [0.5, 0.5, 0.5] };
    const alone: SkyAir = { table, sunlight: [1, 1, 1] };
    const [sun, moon, look] = [along(5), along(50, 120), along(35, 70)];
    const together = skyRadiance(both, look, sun, moon, [0, 0, 0]);
    const first = skyRadiance(alone, look, sun, null, [0, 0, 0]);
    const second = skyRadiance(alone, look, moon, null, [0, 0, 0]);
    for (let c = 0; c < 3; c++) {
      expect(together[c]).toBeCloseTo((first[c] as number) + (second[c] as number) / 2, 10);
    }
  });
});

describe('the light of a day', () => {
  const lit = (sun: number, of: SkyAir = air) =>
    resolveSkylight(of, along(sun), null, createSkylight());

  it('WARMS AND FAILS AS THE SUN SINKS, and a cloud keeps it after the ground has lost it', () => {
    const warmth = [60, 30, 10, 4, 1].map((sun) => {
      const { sunColor } = lit(sun);
      return sunColor[0] / sunColor[2];
    });
    for (let i = 1; i < warmth.length; i++) {
      expect(warmth[i]).toBeGreaterThan((warmth[i - 1] as number) * 1.05);
    }
    const levels = [60, 30, 10, 1, -2, -6, -12].map((sun) => lit(sun).level);
    for (let i = 1; i < levels.length; i++) {
      expect(levels[i]).toBeLessThan((levels[i - 1] as number) * 0.7);
    }
    const set = lit(-1);
    expect(Math.max(...set.sunColor)).toBe(0);
    expect(set.cloudSun[0]).toBeGreaterThan(set.ambient[0] * 3);
  });

  it('IS NEVER DARKER THAN THE STARS MAKE IT, above and, by its own colour, below', () => {
    const starry: SkyAir = { table, sunlight: [1, 1, 1], starlight: [0.01, 0.02, 0.04] };
    const night = lit(-60, starry);
    expect(night.ambient[2]).toBeCloseTo(0.04, 5);
    /* The ground gives back three tenths of every colour unless told otherwise. */
    expect(night.ambientGround[2]).toBeCloseTo(0.012, 5);
    const below = skyRadiance(starry, along(-40), along(-60), null, [0, 0, 0]);
    expect(below[1]).toBeCloseTo(0.006, 5);
    expect(skyRadiance(starry, along(40), along(-60), null, [0, 0, 0])[1]).toBeCloseTo(0.02, 5);
  });

  it('has a horizon brighter toward the sun, and no light at all with the sun straight down', () => {
    const low = lit(5);
    expect(low.fogGlow[0]).toBeGreaterThan(low.fogColor[0]);
    const none = lit(-90);
    expect(none.level).toBeLessThan(1e-5);
    expect(Math.max(...none.sunColor)).toBe(0);
    expect(Math.max(...none.fogGlow)).toBeLessThan(1e-5);
  });

  it('ANSWERS WHAT THE AIR IS MADE OF: haze whitens, height darkens, and no ozone yellows a dusk', () => {
    const made = (options: Parameters<typeof buildAirTable>[0]): SkyAir => ({
      table: buildAirTable(options),
      sunlight: air.sunlight,
    });
    const blueness = (of: SkyAir): number => {
      const rgb = skyRadiance(of, along(40, 60), along(40), null, [0, 0, 0]);
      return rgb[2] / rgb[0];
    };
    expect(blueness(made({ haze: 6 }))).toBeLessThan(blueness(air) * 0.85);
    const high = made({ altitude: 9000 });
    expect(lit(40, high).skyTop[2]).toBeLessThan(lit(40).skyTop[2] * 0.6);
    const overhead = (of: SkyAir): number => {
      const { skyTop } = lit(-3, of);
      return skyTop[2] / skyTop[1];
    };
    expect(overhead(made({ ozone: 0 }))).toBeLessThan(overhead(air) * 0.8);
  });
});
