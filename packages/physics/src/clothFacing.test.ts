import { afterEach, describe, expect, it, vi } from 'vitest';
import { SkinnedCloth } from './skinnedCloth.ts';
import type { SkinnedClothSetup } from './skinnedClothSetup.ts';

/** A skirt of `round` by `down` points, open at the front by `open` of its way round, whose points face out or in. */
function skirt(facing: 1 | -1, open = 0, stops: 'backstop' | 'frontstop' | null = 'backstop') {
  const [round, down] = [12, 6];
  const positions: number[] = [];
  const normals: number[] = [];
  for (let ring = 0; ring < down; ring += 1)
    for (let i = 0; i < round; i += 1) {
      const turn = 2 * Math.PI * (open / 2 + ((1 - open) * i) / round);
      const [x, z] = [Math.sin(turn), Math.cos(turn)];
      positions.push(x * 0.2, 1 - ring * 0.1, z * 0.2);
      normals.push(x * facing, 0, z * facing);
    }
  const count = positions.length / 3;
  const setup: SkinnedClothSetup = {
    positions: Float32Array.from(positions),
    normals: Float32Array.from(normals),
    inverseMass: new Float32Array(count).fill(1),
    distance: {
      pairs: new Uint32Array(0),
      rest: new Float32Array(0),
      compliance: new Float32Array(0),
    },
    ...(stops === null
      ? {}
      : {
          limits: {
            [stops]: Float32Array.from({ length: count * 2 }, (_, i) => (i % 2 ? 0.6 : 0.01)),
          },
        }),
    parameters: {},
  };
  return setup;
}

describe('which way a garment faces', () => {
  afterEach(() => void vi.restoreAllMocks());
  const said = (setup: SkinnedClothSetup): string[] => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    void new SkinnedCloth(setup);
    const words = warn.mock.calls.map(([word]) => String(word));
    warn.mockRestore();
    return words;
  };

  it('A BACK STOP ON CLOTH THAT FACES THE BODY IS SAID TO PUSH IT IN, where it pushed in without a word', () => {
    for (const open of [0, 0.4]) {
      const words = said(skirt(-1, open));
      expect(words, `open ${open}`).toHaveLength(1);
      expect(words[0]).toMatch(/faces in.*back stop/i);
    }
  });

  it('is said of nothing that faces out, of no flat sheet, and of nobody who has no back stop', () => {
    expect(said(skirt(1))).toEqual([]);
    expect(said(skirt(1, 0.4))).toEqual([]);
    expect(said(skirt(-1, 0, null))).toEqual([]);
    expect(said(skirt(-1, 0, 'frontstop'))).toEqual([]);
    const flat = skirt(1);
    const count = flat.positions.length / 3;
    /* On the back of somebody as well, where the middle of so many like numbers is not quite that number. */
    for (const back of [0, -0.17, -0.48]) {
      for (let v = 0; v < count; v += 1) {
        (flat.positions as Float32Array).set(
          [(v % 12) * 0.05, 1 - Math.floor(v / 12) * 0.1, back],
          v * 3,
        );
        (flat.normals as Float32Array).set([0, 0, back > 0 ? 1 : -1], v * 3);
      }
      expect(said(flat), `at ${back}`).toEqual([]);
    }
  });
});
