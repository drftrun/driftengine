import { describe, expect, it } from 'vitest';

import type { GltfDocument } from './gltf.ts';
import { readGltfSkins } from './gltfSkin.ts';

/**
 * A rig as most characters arrive: modelled in centimetres on its back, under a node that scales it and stands it up.
 *
 * Hips a metre up in the world, a spine twenty centimetres over them. The vertices were bound where the world has them, so
 * the bind matrices are in metres and the tracks are in centimetres.
 */
function standing(
  animated: boolean,
  interpolation?: string,
): { doc: GltfDocument; buffers: Uint8Array[] } {
  const half = Math.SQRT1_2;
  const floats: number[][] = [
    /* The inverse of "a hundredth, a quarter turn about x, a metre up", and the same for the spine. */
    [
      100, 0, 0, 0, 0, 0, -100, 0, 0, 100, 0, 0, 0, 0, 100, 1, 100, 0, 0, 0, 0, 0, -100, 0, 0, 100,
      0, 0, 0, 0, 120, 1,
    ],
    [0, 1],
    interpolation === undefined
      ? [0, 0, -100, 0, 0, -150]
      : [9, 9, 9, 0, 0, -100, 9, 9, 9, 9, 9, 9, 0, 0, -150, 9, 9, 9],
  ];
  const parts = floats.map((one) => new Uint8Array(new Float32Array(one).buffer));
  const blob = new Uint8Array(parts.reduce((sum, one) => sum + one.length, 0));
  let at = 0;
  const bufferViews = parts.map((part) => {
    blob.set(part, at);
    at += part.length;
    return { buffer: 0, byteOffset: at - part.length, byteLength: part.length };
  });
  return {
    buffers: [blob],
    doc: {
      asset: { version: '2.0' },
      nodes: [
        {
          name: 'Armature',
          rotation: [half, 0, 0, half],
          scale: [0.01, 0.01, 0.01],
          children: [1],
        },
        { name: 'Hips', translation: [0, 0, -100], children: [2] },
        { name: 'Spine', translation: [0, 0, -20] },
      ],
      skins: [{ joints: [1, 2], inverseBindMatrices: 0 }],
      accessors: [
        { bufferView: 0, componentType: 5126, count: 2, type: 'MAT4' },
        { bufferView: 1, componentType: 5126, count: 2, type: 'SCALAR' },
        {
          bufferView: 2,
          componentType: 5126,
          count: interpolation === undefined ? 2 : 6,
          type: 'VEC3',
        },
      ],
      bufferViews,
      buffers: [{ byteLength: blob.length }],
      animations: animated
        ? [
            {
              name: 'rise',
              samplers: [{ input: 1, output: 2, interpolation }],
              channels: [{ sampler: 0, target: { node: 1, path: 'translation' } }],
            },
          ]
        : [],
    } as unknown as GltfDocument,
  };
}

describe('a skeleton under a node that moves it', () => {
  it('PLAYS WHERE ITS BODY IS: what the skin left out is in the tracks of the joint that hung from it', () => {
    const { doc, buffers } = standing(true);
    const { clips, skins } = readGltfSkins(doc, buffers);
    expect(skins[0]?.joints.map((one) => one.name)).toEqual(['Hips', 'Spine']);
    const tracks = clips[0]?.tracks ?? [];
    const of = (path: string): number[] => [
      ...(tracks.find((one) => one.joint === 0 && one.path === path)?.values ?? []),
    ];
    /* A hundred centimetres along its own -z is a metre up, and a hundred and fifty a metre and a half. */
    for (const [i, value] of [0, 1, 0, 0, 1.5, 0].entries())
      expect(of('translation')[i]).toBeCloseTo(value, 5);
    for (const [i, value] of [Math.SQRT1_2, 0, 0, Math.SQRT1_2].entries())
      expect(of('rotation')[i]).toBeCloseTo(value, 5);
    expect(of('scale')[0]).toBeCloseTo(0.01, 6);
    expect(tracks.filter((one) => one.joint === 1)).toEqual([]);
  });

  it('moves the clip to where the vertices are, where a file holds them somewhere else', () => {
    const { doc, buffers } = standing(true);
    /* The same body bound a metre lower, around its middle: both hips and spine say so. */
    const binds = new Float32Array(buffers[0]?.buffer as ArrayBuffer, 0, 32);
    binds[14] = 0;
    binds[30] = 20;
    const values =
      readGltfSkins(doc, buffers).clips[0]?.tracks.find((one) => one.path === 'translation')
        ?.values ?? [];
    expect(values[1]).toBeCloseTo(0, 5);
    expect(values[4]).toBeCloseTo(0.5, 5);
  });

  it('reads the keys of a spline and not the slopes beside them', () => {
    const { doc, buffers } = standing(true, 'CUBICSPLINE');
    const values =
      readGltfSkins(doc, buffers).clips[0]?.tracks.find((one) => one.path === 'translation')
        ?.values ?? [];
    expect(values.length).toBe(6);
    expect(values[4]).toBeCloseTo(1.5, 5);
  });

  it('leaves a skeleton with nothing above it exactly as it was', () => {
    const { doc, buffers } = standing(true);
    const [armature] = (doc as { nodes: Record<string, unknown>[] }).nodes;
    delete armature?.['rotation'];
    delete armature?.['scale'];
    const tracks = readGltfSkins(doc, buffers).clips[0]?.tracks ?? [];
    expect(tracks).toHaveLength(1);
    expect([...(tracks[0]?.values ?? [])]).toEqual([0, 0, -100, 0, 0, -150]);
  });
});
