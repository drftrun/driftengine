/** Pictures of a surface as files, made from a name, a seed and the years it has stood. */
import path from 'node:path';
import { PATTERNS, type Pattern, type PatternName, surfacePattern } from '@driftengine/assets';
import { encodePng } from '@driftengine/core/scripts/png.mjs';
import { writeWhole } from '../cache.ts';
import type { Triple } from '../model/step.ts';
import { Refusal } from '../task.ts';

const png = (size: number, rgba: Uint8Array | Uint8ClampedArray): Uint8Array =>
  encodePng(size, size, new Uint8Array(rgba.buffer, rgba.byteOffset, rgba.length)) as Uint8Array;
const shown = (x: number): number => (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055);

/** A pattern is a share of a colour: that colour put on it, as a picture that is looked at has it. */
export function coloured({ color }: Pattern, colour: Triple): Uint8Array {
  const out = new Uint8Array(color.length);
  const own = colour.map(shown);
  for (let i = 0; i < color.length; i += 4) {
    for (let c = 0; c < 3; c++)
      out[i + c] = Math.min(255, Math.round((color[i + c] as number) * (own[c] as number)));
    out[i + 3] = 255;
  }
  return out;
}

export interface MadeTexture {
  readonly name: string;
  readonly size: number;
  readonly metres: readonly [number, number];
  readonly files: Readonly<Record<string, string>>;
}

export function makeTexture(
  named: string,
  {
    out,
    size = 1024,
    seed = 0,
    wear = 0,
    colour,
  }: {
    readonly out: string;
    readonly size?: number;
    readonly seed?: number;
    readonly wear?: number;
    readonly colour: Triple;
  },
  root: string,
): MadeTexture {
  if (!(named in PATTERNS))
    throw new Refusal(`There is no surface "${named}"`, {
      fix: `There are ${Object.keys(PATTERNS).join(', ')}. To fetch one somebody photographed: driftengine texture "${named}" --from polyhaven`,
    });
  const made = surfacePattern(named as PatternName, { size, seed, wear });
  const height = new Uint8Array(size * size * 4);
  for (let i = 0; i < height.length; i += 4)
    height.set([made.normal[i + 3]!, made.normal[i + 3]!, made.normal[i + 3]!, 255], i);
  const flat = new Uint8Array(made.normal);
  for (let i = 3; i < flat.length; i += 4) flat[i] = 255;
  const files: Record<string, string> = {};
  const put = (what: string, bytes: Uint8Array): void => {
    const file = path.join(out, `${named}-${what}.png`);
    writeWhole(path.resolve(root, file), bytes);
    files[what] = file;
  };
  put('colour', png(size, coloured(made, colour)));
  put('normal', png(size, flat));
  put('orm', png(size, made.orm));
  put('height', png(size, height));
  if (made.light !== null) put('glow', png(size, made.light));
  return { name: named, size, metres: made.metres, files };
}
