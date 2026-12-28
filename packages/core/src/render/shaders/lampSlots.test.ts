import { expect, test } from 'vitest';
import { PARTICLE_SMOKE_FRAG } from './particle.ts';
import { WATER_FRAG } from './water.ts';

/*
 * A lamp lights a puff of smoke as it lights the ground beside it. The smoke's own loop gave every lamp the smooth falloff
 * all the way round, so a spot lit smoke behind it and a world of inverse-square lamps lit its smoke by another curve.
 */
test('A SPOT LIGHTS SMOKE IN ITS CONE AND BY THE WORLD’S FALLOFF, as it lights the ground and the water', () => {
  for (const [name, source] of [
    ['smoke', PARTICLE_SMOKE_FRAG],
    ['water', WATER_FRAG],
  ] as const) {
    expect(source, `${name}: the cone`).toContain(
      'falloff *= smoothstep(uLightCone[i].y, uLightCone[i].x, dot(-lightDir, uLightDir[i]));',
    );
    expect(source, `${name}: the world's falloff`).toContain(
      '} else if ((uLightFalloff & 1) == 1) {',
    );
    expect(source, `${name}: a light's own exponent`).toContain(
      'falloff = pow(clamp(1.0 - reach * reach, 0.0, 1.0), exponent);',
    );
  }
  /* The smooth falloff squared on smoke as on the ground, and unsquared on water, which says why. */
  expect(PARTICLE_SMOKE_FRAG).toContain('float reach = lampReach(i, vWorldPos, true, toward);');
  expect(WATER_FRAG).toContain('float shaped = lampReach(i, at, false, lightDir);');
});
