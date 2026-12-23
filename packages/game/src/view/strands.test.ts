import { createEnvironment } from '@driftengine/core';
import { describe, expect, it } from 'vitest';

import type { Comb } from '../people/figure.ts';
import { JOINTS, indexOf } from '../people/rig.ts';
import { Strands } from './strands.ts';
import type { Combed } from './strands.ts';

const IDENTITY = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

/** Somebody that far away, standing as they were made, their head 1.6 m up. */
function somebody(far: number): Combed {
  const all = new Float32Array(JOINTS.flatMap(() => IDENTITY));
  const joints = all.slice();
  joints[indexOf('head') * 16 + 13] = 1.6;
  const at = new Float32Array(IDENTITY);
  at[14] = -far;
  const comb = { locks: {}, brows: {}, skull: [0, 1.7, 0, 0.09], color: [0.1, 0.1, 0.1] };
  return {
    who: {},
    comb: comb as unknown as Comb,
    at,
    joints,
    palette: all,
    tips: 0,
    swing: 0,
    color: '#332211',
  };
}
const EYE = { view: IDENTITY, projection: IDENTITY, position: [0, 1.6, 0] };

/** Hair that says what it was told. */
function made(backend = 'webgpu', isFine = true) {
  const said: string[] = [];
  let made = 0;
  class Told {
    most = 1;
    readonly pass = {};
    readonly ready = Promise.resolve();
    solids: number[] = [];
    move(_head: unknown, _dt: number, solids: Float32Array): void {
      this.solids = [...solids];
      told.push(this);
    }
    see(): void {}
    reset(): void {
      said.push('reset');
    }
  }
  const told: Told[] = [];
  const renderer = {
    backend,
    registerPass: () => (made += 1),
    unregisterPass: (n: number) => said.push(`gone ${n}`),
    drawPass: (n: number) => said.push(`drawn ${n}`),
    createMesh: () => 'brows',
    disposeMesh: () => undefined,
  };
  const strands = new Strands(renderer as never, isFine, () =>
    Promise.resolve({ Hair: Told as never }),
  );
  const run = async (who: readonly Combed[], seconds: number): Promise<void> => {
    for (let i = 0; i < Math.round(seconds * 20); i += 1) {
      strands.update(who, EYE, createEnvironment(), 1000, 0.05, [0, 0]);
      await new Promise((done) => setTimeout(done, 0));
    }
  };
  return { strands, said, told, run };
}

describe('hair by hair, for who is near', () => {
  it('GROWS OVER THE CARDS OF WHO COMES NEAR, and gives way to them again as they go', async () => {
    const { strands, said, run } = made();
    const one = somebody(6);
    await run([one], 0.5);
    expect(strands.of(one.who)).toBe(0);
    one.at[14] = -2;
    await run([one], 0.2);
    const half = strands.of(one.who);
    expect(half).toBeGreaterThan(0);
    expect(half).toBeLessThan(1);
    await run([one], 0.5);
    expect(strands.of(one.who)).toBe(1);
    strands.draw(one.who);
    expect(said).toEqual(['drawn 1']);
    /* Between the two lines it stays what it is. */
    one.at[14] = -3.3;
    await run([one], 0.5);
    expect(strands.of(one.who)).toBe(1);
    one.at[14] = -5;
    await run([one], 1);
    expect(strands.of(one.who)).toBe(0);
    /* And what it took is given back once nobody has come for it in a while. */
    await run([one], 13);
    expect(said).toContain('gone 1');
  });

  it('ONLY FOR THE NEAREST THREE', async () => {
    const { strands, run } = made();
    const all = [2.5, 1, 2, 1.5, 2.2].map(somebody);
    await run(all, 1);
    expect(all.map(({ who }) => strands.of(who))).toEqual([0, 1, 1, 1, 0]);
  });

  it('keeps it out of the head, the neck and the shoulders, where they are in the world', async () => {
    const { told, run } = made();
    await run([somebody(2)], 0.3);
    const solids = told.at(-1)?.solids as number[];
    /* The skull was modelled 1.7 m up, and they stand two metres off. */
    expect(solids.slice(0, 3).map((v) => Math.round(v * 100) / 100)).toEqual([0, 1.7, -2]);
    expect(solids[6]).toBeCloseTo(0.09, 5);
    expect(solids).toHaveLength(21);
  });

  it('NOBODY’S WHERE IT CANNOT BE DRAWN, or where little is to be spared', async () => {
    for (const { strands, run, told } of [made('webgl2'), made('webgpu', false)]) {
      const one = somebody(1);
      await run([one], 0.5);
      expect([strands.can, strands.of(one.who), told.length]).toEqual([false, 0, 0]);
    }
  });
});
