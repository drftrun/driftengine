import { expect, test } from 'vitest';

import { skinRing, skinSlack } from './skinScatter.ts';

/* Two centimetres and two texels of a millimetre: what a map drawn round one person lets a place be off by (`sunSlack`). */
const SLACK = 0.022;
/** Red, seven millimetres under the skin of a neck of seven centimetres: the light that goes farthest past where it turns from the sun. */
const RED = 0.007 / 0.07;

/** Where the shadow of what is so far off stops, walking from what faces the sun to what does not: by `n·l`, as finely as a picture shows it. */
function stopsAt(away: number): number {
  for (let facing = 1; facing > -1; facing -= 0.001)
    if (skinSlack(facing, SLACK) > away) return facing;
  return -1;
}

test("A CHIN'S SHADOW LIES ON THE NECK UNTIL THE NECK HAS HARDLY ANY LIGHT LEFT, and is not cut off along a line in the middle of it", () => {
  /* How far a jaw is off the neck it shades, toward a sun half way up: from nearly at it to down at the collar. */
  for (const away of [0.025, 0.04, 0.07, 0.11])
    expect(skinRing(stopsAt(away), RED), `${away * 1000} mm off`).toBeLessThan(0.15);
});

test('SKIN THAT HAS LIGHT ON IT IS NEVER IN THE SHADOW OF ITS OWN NECK', () => {
  for (const radius of [0.02, 0.05, 0.07, 0.12])
    for (let facing = -0.5; facing <= 1; facing += 0.01)
      expect(
        skinSlack(facing, SLACK),
        `${radius} m round, facing ${facing.toFixed(2)}`,
      ).toBeGreaterThan(2 * radius * Math.max(-facing, 0));
});

test('what faces the sun is a surface as any other', () => {
  expect(skinSlack(0.5, SLACK)).toBe(SLACK);
  expect(skinSlack(0.2, SLACK)).toBe(SLACK);
});
