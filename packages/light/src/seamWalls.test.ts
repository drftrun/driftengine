import { cornerLightOf, readDrft, writeDrft } from '@driftengine/drft';
import { expect, it } from 'vitest';
import { bakeLight } from './bake.ts';
import { levelOf, litLevel } from './levelFile.ts';
import type { LightPlan } from './levelFile.ts';

/** A floor two metres deep from one place along x to another. */
const floor = (from: number, to: number) => ({
  positions: new Float32Array([from, 0, 1, to, 0, 1, to, 0, -1, from, 0, -1]),
  normals: new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]),
  colors: new Float32Array(12).fill(0.5),
  emissive: new Float32Array(4),
  indices: new Uint32Array([0, 1, 2, 0, 2, 3]),
});
/** Out of doors, a lamp over the floor beside the wall. */
const LAMP = { x: 0.8, y: 1, z: 0, r: 4, g: 4, b: 4, radius: 60, sourceRadius: 0.01 };

/** What the floor indoors has at its two corners by the wall and at the two away from it, as shares of what the one outside has by the wall. */
async function indoors(blockers: NonNullable<LightPlan['blockers']>): Promise<[number, number]> {
  const file = readDrft(writeDrft({ meshes: [floor(-3, 0), floor(0, 3)] }));
  const plan = { lamps: [LAMP], blockers, meshes: { '*': { layout: 'corners' } } } as const;
  const { scene } = levelOf(file, plan, () => null);
  const baked = await bakeLight(scene, { threads: 0, density: 2.4, rays: 64, bounces: 0 });
  const lit = readDrft(writeDrft(litLevel(file, baked)));
  const [inside, outside] = [cornerLightOf(lit, 0)!, cornerLightOf(lit, 1)!];
  const by = outside[0]!;
  return [inside[3]! / by, inside[0]! / by];
}

it('LIGHT DOES NOT GO FROM ONE FLOOR TO THE NEXT UNDER A WALL THAT STANDS WHERE THEY MEET', async () => {
  /* With nothing between them the two are one floor, and as bright on both sides of the line. */
  const [open] = await indoors([]);
  expect(open).toBeGreaterThan(0.8);
  /* A wall three centimetres thick and as high as it takes, on the line itself. */
  const [near, far] = await indoors([{ at: [0, 1.5, 0], size: [0.03, 3, 6] }]);
  expect(near).toBeLessThan(0.02);
  expect(far).toBeLessThan(0.02);
});
