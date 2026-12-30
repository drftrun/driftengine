/** Pictures kept under a name, to hold others against later: each with what the project was made of when it was taken. */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { decodePng, rgbaOf } from '@driftengine/core/scripts/png.mjs';
import type { Texels } from '../pictures.ts';
import { writeWhole } from '../cache.ts';
import { Refusal } from '../task.ts';
import { encoded } from './sheet.ts';
import { type Shot, nameOf } from './shots.ts';

export interface Frozen {
  readonly build: string;
  readonly backend: string;
  readonly gpu: string;
  readonly size: string;
  readonly shots: readonly { readonly shot: Shot; readonly files: readonly string[] }[];
}

const folderOf = (root: string, name: string): string =>
  path.join(root, '.driftengine', 'frozen', name);
const plain = (text: string): string => text.replace(/[^\w.-]+/g, '-');

export async function freeze(
  root: string,
  name: string,
  about: Omit<Frozen, 'shots'>,
  shots: readonly { shot: Shot; pictures: readonly Texels[] }[],
): Promise<void> {
  const folder = folderOf(root, name);
  const kept: { shot: Shot; files: string[] }[] = [];
  for (const { shot, pictures } of shots) {
    const files: string[] = [];
    for (const [i, picture] of pictures.entries()) {
      const file = `${plain(nameOf(shot))}${pictures.length > 1 ? `-${i}` : ''}.png`;
      writeWhole(path.join(folder, file), await encoded(picture, file));
      files.push(file);
    }
    kept.push({ shot, files });
  }
  writeWhole(
    path.join(folder, 'frozen.json'),
    `${JSON.stringify({ ...about, shots: kept }, null, 2)}\n`,
  );
}

export function frozenAs(
  root: string,
  name: string,
): { about: Frozen; pictures(files: readonly string[]): Texels[] } {
  const folder = folderOf(root, name);
  const file = path.join(folder, 'frozen.json');
  if (!existsSync(file))
    throw new Refusal(`Nothing is kept as "${name}"`, {
      fix: `driftengine freeze ${name} --shots shots.json`,
    });
  return {
    about: JSON.parse(readFileSync(file, 'utf8')) as Frozen,
    pictures: (files) =>
      files.map((one) => {
        const { rgba, width, height } = rgbaOf(decodePng(readFileSync(path.join(folder, one))));
        return { rgba, width, height };
      }),
  };
}

/** What two pictures differ by: how much of them, and where, as rectangles that hold together. */
export function apart(
  a: Texels,
  b: Texels,
  tolerance = 3,
): { share: number; places: [number, number, number, number][] } {
  if (a.width !== b.width || a.height !== b.height)
    return { share: 1, places: [[0, 0, b.width - 1, b.height - 1]] };
  const cell = 16;
  const wide = Math.ceil(a.width / cell);
  const high = Math.ceil(a.height / cell);
  const held = new Uint32Array(wide * high);
  let many = 0;
  for (let i = 0; i < a.rgba.length; i += 4) {
    if (
      Math.abs(a.rgba[i]! - b.rgba[i]!) <= tolerance &&
      Math.abs(a.rgba[i + 1]! - b.rgba[i + 1]!) <= tolerance &&
      Math.abs(a.rgba[i + 2]! - b.rgba[i + 2]!) <= tolerance
    )
      continue;
    many += 1;
    const p = i / 4;
    const at = Math.floor(Math.floor(p / a.width) / cell) * wide + Math.floor((p % a.width) / cell);
    held[at] = held[at]! + 1;
  }
  const places: [number, number, number, number][] = [];
  const seen = new Uint8Array(wide * high);
  for (let start = 0; start < held.length; start++) {
    if (seen[start] === 1 || held[start]! < 3) continue;
    const box: [number, number, number, number] = [wide, high, 0, 0];
    const list = [start];
    seen[start] = 1;
    for (let k = 0; k < list.length; k++) {
      const x = list[k]! % wide;
      const y = Math.floor(list[k]! / wide);
      box[0] = Math.min(box[0], x);
      box[1] = Math.min(box[1], y);
      box[2] = Math.max(box[2], x);
      box[3] = Math.max(box[3], y);
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          if (x + dx < 0 || y + dy < 0 || x + dx >= wide || y + dy >= high) continue;
          const next = (y + dy) * wide + x + dx;
          if (seen[next] === 1 || held[next]! < 3) continue;
          seen[next] = 1;
          list.push(next);
        }
    }
    places.push([
      box[0] * cell,
      box[1] * cell,
      Math.min(a.width, (box[2] + 1) * cell) - 1,
      Math.min(a.height, (box[3] + 1) * cell) - 1,
    ]);
  }
  const size = ([x0, y0, x1, y1]: [number, number, number, number]): number =>
    (x1 - x0) * (y1 - y0);
  return {
    share: many / (a.width * a.height),
    places: places.sort((p, q) => size(q) - size(p)).slice(0, 12),
  };
}
