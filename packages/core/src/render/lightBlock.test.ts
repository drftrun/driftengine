import { describe, expect, it } from 'vitest';

import { createAreaLightBuffer } from './areaLights.ts';
import { createResolvedAreaShadows } from './areaShadowSet.ts';
import { createResolvedPointLights } from './lightBudget.ts';
import {
  LIGHT_BLOCK_NAMES,
  LightBlock,
  lightBlockLayout,
  lightsInBlock,
  putAreaLights,
  putAreaShadows,
  putPointLights,
  putPointShadows,
  putWeather,
} from './lightBlock.ts';
import { createEnvironment } from './environment.ts';
import { createShelter } from './falling.ts';
import { createResolvedPointShadows } from './pointShadowImage.ts';
import { recordingGl } from './rendererHarness.ts';
import { flatFrag } from './shaders/flat/index.ts';
import {
  FULL_LIGHT_BUDGET,
  GUARANTEED_FRAGMENT_UNIFORM_VECTORS,
  countUniformVectors,
} from './uniformVectorBudget.ts';

/** The modules that hold a whole program each, for WebGL2 alone. */
const PROGRAMS = import.meta.glob(
  ['./shaders/*.ts', '!./shaders/*.test.ts', '!./shaders/*.wgsl.ts'],
  { eager: true },
) as Record<string, Record<string, unknown>>;

const LIT = { pointShadows: true, directionalShadows: true, environmentProbe: true } as const;

describe('THE LAMPS COST A PHONE NO UNIFORM VECTORS, so it shades as many as anything else does', () => {
  it('leaves the lit stage inside what WebGL2 promises everybody, with every lamp and rectangle there is', () => {
    const loose = flatFrag({ ...LIT, ...FULL_LIGHT_BUDGET } as never);
    expect(countUniformVectors(loose), 'and was far past it').toBeGreaterThan(500);
    expect(countUniformVectors(lightsInBlock(loose))).toBeLessThanOrEqual(
      GUARANTEED_FRAGMENT_UNIFORM_VECTORS,
    );
  });

  it('and every other program this backend draws with is inside it too', () => {
    const over = Object.entries(PROGRAMS).flatMap(([id, module]) =>
      Object.entries(module)
        .filter(([, source]) => typeof source === 'string' && source.startsWith('#version'))
        .map(([name, source]) => [`${id} ${name}`, countUniformVectors(source as string)] as const)
        .filter(([, vectors]) => vectors > GUARANTEED_FRAGMENT_UNIFORM_VECTORS),
    );
    expect(over).toEqual([]);
    expect(Object.keys(PROGRAMS)).toContain('./shaders/water.ts');
  });

  it('moves the declarations and nothing else: every name is there once, and what read it still does', () => {
    const loose = flatFrag({ ...LIT } as never);
    const blocked = lightsInBlock(loose);
    const members = [...lightBlockLayout(blocked).keys()];
    expect(members.length).toBeGreaterThan(20);
    const declared = [
      ...loose.matchAll(/^uniform .*?(\w+)\[(?:MAX_(?:AREA_)?LIGHTS|WEATHER_ROWS)\];/gm),
    ].map(([, name]) => name);
    expect(members).toEqual(declared);
    const uses = (source: string, name: string): number =>
      source.split(new RegExp(`\\b${name}\\b`)).length;
    for (const name of members) expect(uses(blocked, name), name).toBe(uses(loose, name));
    expect(blocked).not.toMatch(/^uniform .*\[(?:MAX_(?:AREA_)?LIGHTS|WEATHER_ROWS)\];/m);
  });

  it('declares them before anything that reads one', () => {
    /* In code: a comment may speak of a name wherever it likes. */
    const blocked = lightsInBlock(flatFrag({ ...LIT } as never)).replace(
      /\/\*[\s\S]*?\*\/|\/\/.*$/gm,
      '',
    );
    const at = blocked.indexOf('uniform LitLights');
    for (const name of lightBlockLayout(blocked).keys())
      expect(blocked.search(new RegExp(`\\b${name}\\b`)), name).toBeGreaterThan(at);
  });

  it('fits a source with no lamps in it by leaving it alone', () => {
    expect(lightsInBlock('void main() {}')).toBe('void main() {}');
    expect(lightBlockLayout('void main() {}').size).toBe(0);
  });
});

describe('the block as it is filled', () => {
  /* std140: every element of an array starts a row of four words, whatever it is. */
  const source = `#define MAX_LIGHTS 2
layout(std140) uniform LitLights {
  highp vec3 uLightPos[MAX_LIGHTS];
  highp float uLightRadius[MAX_LIGHTS];
  highp int uPointShadowLayer[MAX_LIGHTS];
  highp vec4 uLightCone[MAX_LIGHTS];
};
`;
  const filled = () => {
    const { gl, calls } = recordingGl();
    const block = new LightBlock(gl, source);
    block.put('uLightPos', new Float32Array([1, 2, 3, 4, 5, 6]), 3);
    block.put('uLightRadius', new Float32Array([7, 8]), 1);
    block.put('uPointShadowLayer', new Int32Array([-1, 9]), 1);
    block.put('uLightCone', new Float32Array([1, 2, 3, 4, 5, 6, 7, 8]), 4);
    block.put('uNobodyDeclaredThis', new Float32Array(2), 1);
    block.upload();
    const data = calls.filter(({ name }) => name === 'bufferData').at(-1)?.args[1] as ArrayBuffer;
    return { floats: new Float32Array(data), ints: new Int32Array(data) };
  };

  it('puts each element at the head of a row of its own, in the order they are declared', () => {
    const { floats, ints } = filled();
    expect(floats.length).toBe(8 * 4);
    expect([...floats.subarray(0, 8)]).toEqual([1, 2, 3, 0, 4, 5, 6, 0]);
    expect([floats[8], floats[12]]).toEqual([7, 8]);
    expect([...floats.subarray(24, 32)]).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    /* A layer is an int in the shader, and its bits have to be one here. */
    expect([ints[16], ints[20]]).toEqual([-1, 9]);
  });

  it('takes no more lamps than it was declared for, from a buffer that holds more', () => {
    const { gl } = recordingGl();
    const block = new LightBlock(gl, source);
    expect(() => block.put('uLightRadius', new Float32Array(16).fill(3), 1)).not.toThrow();
    block.put('uPointShadowLayer', new Int32Array([5, 6]), 1);
    expect([block.ints[16], block.ints[20]]).toEqual([5, 6]);
  });
});

it('EVERY ARRAY THE LIT STAGE DECLARES FOR A LAMP IS WRITTEN, by its name', () => {
  /* A member nobody writes is nought for ever: a cone that admits nothing, and a world with its lamps off. */
  const layout = lightBlockLayout(lightsInBlock(flatFrag({ ...LIT } as never)));
  expect([...layout.keys()].filter((name) => !LIGHT_BLOCK_NAMES.includes(name))).toEqual([]);
  expect(LIGHT_BLOCK_NAMES.filter((name) => !layout.has(name))).toEqual([]);
  const written: string[] = [];
  const block = { put: (name: string) => void written.push(name) } as unknown as LightBlock;
  putPointLights(block, { ...createResolvedPointLights(), count: 1 });
  putAreaLights(block, { ...createAreaLightBuffer(1), count: 1 });
  putPointShadows(block, createResolvedPointShadows(1));
  putAreaShadows(block, createResolvedAreaShadows());
  putWeather(block, createEnvironment(), createShelter());
  expect([...written].sort()).toEqual([...LIGHT_BLOCK_NAMES].sort());
});
