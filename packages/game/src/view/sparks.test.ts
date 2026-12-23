import { describe, expect, it } from 'vitest';
import type { ParticleBatchOptions, RendererApi } from '@driftengine/core';
import { Camera, createEnvironment } from '@driftengine/core';
import { Sparks } from './sparks.ts';

/** A renderer that says what it was asked to make, to draw and to let go of. */
function asked(screenEffects: boolean) {
  const made: ParticleBatchOptions[] = [];
  const quality = { screenEffects };
  const drawn: number[] = [];
  const gone: number[] = [];
  const renderer = {
    quality,
    createParticles: (_capacity: number, options: ParticleBatchOptions) => made.push(options) - 1,
    drawParticles: (batch: number) => drawn.push(batch),
    disposeParticles: (batch: number) => gone.push(batch),
  } as unknown as RendererApi;
  return { renderer, made, quality, drawn, gone };
}

describe('puffs and sparks', () => {
  it('SMOKE, DUST AND FIRE MEET THE GROUND SOFTLY, and what is too small to be seen cutting it does not ask', () => {
    const { renderer, made } = asked(true);
    const sparks = new Sparks(renderer);
    for (const kind of ['smoke', 'dust', 'fire', 'sparks', 'confetti'])
      sparks.burst(kind, [0, 0, 0], 0.1);
    const soft = made.map((one) => [one.material, (one.softDepth ?? 0) > 0]);
    expect(soft.filter(([material]) => material === 'smoke')).toEqual([
      ['smoke', true],
      ['smoke', true],
      ['smoke', true],
    ]);
    expect(soft.filter(([material, is]) => material !== 'smoke' && is)).toEqual([]);
  });

  it('asks for none where the frame keeps no depth, and follows whoever switches that while playing', () => {
    const { renderer, made, quality, drawn, gone } = asked(false);
    const sparks = new Sparks(renderer);
    const draw = () => sparks.draw(new Camera(), createEnvironment(), 0);
    sparks.burst('dust', [0, 0, 0], 1);
    sparks.burst('sparks', [0, 0, 0], 1);
    draw();
    expect(made.map((one) => one.softDepth)).toEqual([undefined, undefined]);
    quality.screenEffects = true;
    draw();
    draw();
    /* The dust's batch was made again, once, and what is in the air stays there. */
    expect(gone).toEqual([0]);
    expect(made).toHaveLength(3);
    expect(made[2]?.softDepth).toBeGreaterThan(0);
    expect(drawn).toEqual([0, 1, 2, 1, 2, 1]);
  });
});
