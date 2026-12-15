import { readFileSync } from 'node:fs';
import { compileShader, loadTranslator, readShader } from '@driftengine/game';
import { expect, it } from 'vitest';
import { SHADER_STARTS } from './starts.ts';

it.each(SHADER_STARTS.map((one) => [one.label, one] as const))(
  '%s IS A SHADER AS IT STANDS, for both backends, and says what it is',
  async (_, { id, kind, label, text }) => {
    const path = `shaders/${id}.glsl`;
    const translate = await loadTranslator(
      readFileSync(
        new URL('../../../../packages/game/src/shading/naga/naga.wasm', import.meta.url),
      ),
    );
    const { shader, problems } = compileShader(path, text, translate);
    expect(problems).toEqual([]);
    expect(shader).toMatchObject({ kind, name: label });
    expect(shader?.wgsl).toBeTruthy();
    const read = readShader(path, text);
    if (!('kind' in read)) throw new Error('it was read a moment ago');
    for (const one of read.settings) {
      expect(one.help, one.name).not.toBe('');
      if (typeof one.value === 'number') {
        expect(one.min, one.name).toBeLessThanOrEqual(one.value);
        expect(one.max, one.name).toBeGreaterThanOrEqual(one.value);
      }
    }
  },
);
