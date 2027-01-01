/**
 * Pages out of a bake's parts: how strong each is and in which colour, a limit that nothing goes past suddenly, and the least light
 * there is anywhere. A bake takes minutes and this takes seconds, so that is where a level's look is found.
 */
import type { DrftLightPage, DrftLightSamples, LightKind } from '@driftengine/drft';
import { packRgb9e5 } from '@driftengine/core';
import { type Cells, KEPT, lay } from './clean.ts';
import type { CornersOn } from './corners.ts';
import type { LaidPage } from './layout.ts';
import type { Colour } from './scene.ts';
import { TILT } from './traceData.ts';

/** How strong each part of the light is and in which colour, for looking for the look of a level without tracing it again. */
export interface Grade {
  /** By part, `sun`, `bounce`, `sky`, `glow` or a group of lamps: how strong it is, 1 where it is not named, 0 to leave it out. */
  readonly strength?: Readonly<Record<string, number>>;
  readonly tint?: Readonly<Record<string, Colour>>;
  /** What light comes closer and closer to and never passes; it begins to bend at half of it. */
  readonly limit?: number;
  /** What the darkest place still has. */
  readonly least?: number | Colour;
}

/** The light of a level part by part, clean and in full precision, before anything was made of it. */
export interface LightParts {
  /** `sun`, `bounce`, `sky`, every group of lamps, `glow`. */
  readonly names: readonly string[];
  readonly pages: readonly LaidPage[];
  /** Where on them the corners are of what has its light there: `takeCorners` reads them off once a page is made. */
  readonly corners?: readonly CornersOn[];
  /** Where each cell is and how the surface faces there. */
  readonly cells: Pick<Cells, 'page' | 'at' | 'normals'>;
  /** `KEPT` numbers a cell, a list for each part. */
  readonly light: readonly Float32Array[];
  /** Places in the air and 27 numbers each, a list for each part; none where none were asked for. */
  readonly air?: { readonly positions: Float32Array; readonly light: readonly Float32Array[] };
}

/** How many times what a surface has its page may say, for what lies on it and faces the light. A direction is a byte, from -1 to 1. */
const TOO_MUCH = 8;

/** New pages out of what was traced, in about a second. */
export function grade(
  raw: LightParts,
  { strength = {}, tint = {}, limit = Infinity, least = 0 }: Grade = {},
): DrftLightPage[] {
  for (const name of [...Object.keys(strength), ...Object.keys(tint)])
    if (!raw.names.includes(name))
      throw new Error(
        `grade: there is no part "${name}" in this light, which has ${raw.names.join(', ')}`,
      );
  const { cells, pages } = raw;
  const count = cells.at.length;
  const sum = new Float32Array(count * KEPT);
  const kinds = pages.map(() => new Set<LightKind>());
  raw.names.forEach((name, part) => {
    const by = strength[name] ?? 1;
    const colour = tint[name] ?? [1, 1, 1];
    const one = raw.light[part]!;
    if (by === 0) return;
    let any = false;
    for (let i = 0; i < one.length && !any; i += KEPT)
      any = one[i]! > 0 || one[i + 1]! > 0 || one[i + 2]! > 0;
    /* A sky that is on nowhere is still in the page: whoever draws would add his own to it otherwise. */
    const isOut = pages.map(({ without = [] }) => without.includes(name));
    if (any || name === 'sky' || name === 'bounce')
      kinds.forEach((held, page) => {
        if (!isOut[page])
          held.add(
            name === 'sun' || name === 'bounce' || name === 'sky' || name === 'glow'
              ? name
              : 'lamps',
          );
      });
    if (!any) return;
    for (let i = 0; i < count; i++) {
      if (isOut[cells.page[i]!]) continue;
      const at = i * KEPT;
      const was = luma(one[at]!, one[at + 1]!, one[at + 2]!);
      const [r, g, b] = [0, 1, 2].map((c) => one[at + c]! * colour[c]! * by) as [
        number,
        number,
        number,
      ];
      const now = was > 0 ? luma(r, g, b) / was : 0;
      sum[at] = sum[at]! + r;
      sum[at + 1] = sum[at + 1]! + g;
      sum[at + 2] = sum[at + 2]! + b;
      for (let k = 3; k < KEPT; k++) sum[at + k] = sum[at + k]! + one[at + k]! * now;
    }
  });
  const floor = typeof least === 'number' ? [least, least, least] : least;
  const out = pages.map(({ width, height }, page) => ({
    width,
    height,
    irradiance: new Uint32Array(width * height),
    direction: new Uint8Array(width * height * 4).fill(128),
    holds: [...kinds[page]!],
  }));
  /* As it is from `clean`, and as light that was traced before 4.35.0 is not. */
  lay(cells.normals, sum);
  for (const { direction } of out) for (let i = 3; i < direction.length; i += 4) direction[i] = 255;
  const cosTilt = Math.cos(TILT);
  for (let i = 0; i < count; i++) {
    const at = i * KEPT;
    const page = out[cells.page[i]!]!;
    const texel = cells.at[i]!;
    let [r, g, b] = [sum[at]!, sum[at + 1]!, sum[at + 2]!];
    const bright = luma(r, g, b);
    /* Where it comes from is told as if there were nothing else, and light that is added has no direction. */
    const top = Math.max(r, g, b);
    const bent =
      top > limit / 2
        ? (limit / 2 + (limit / 2) * (1 - Math.exp(-(top - limit / 2) / (limit / 2)))) / top
        : 1;
    r *= bent;
    g *= bent;
    b *= bent;
    const added = [r, g, b].map((x, c) =>
      floor[c]! > 0 ? floor[c]! * Math.exp(-x / floor[c]!) : 0,
    );
    const share =
      bright > 0 ? (bright * bent) / (bright * bent + luma(added[0]!, added[1]!, added[2]!)) : 0;
    r += added[0]!;
    g += added[1]!;
    b += added[2]!;
    let [dx, dy, dz, w] = [0, 0, 0, 1];
    if (bright > 0 && share > 0) {
      const slope = share / bright;
      /* How much of it is lost by leaning away tells how much of it has a direction at all. */
      const lean = Math.min(1, Math.max(0, ((1 - sum[at + 3]! / bright) / (1 - cosTilt)) * share));
      dx = sum[at + 4]! * slope;
      dy = sum[at + 5]! * slope;
      dz = sum[at + 6]! * slope;
      const n = facing(i);
      dx += n[0] * lean;
      dy += n[1] * lean;
      dz += n[2] * lean;
      w = 1 - lean;
      /*
       * A lamp that only grazes a wall is brighter by many times on a stone that faces it. Told by a brighter page and a smaller number,
       * and by so much brighter and no more: what goes over that is light with no direction. Cut off number by number instead, a slanted
       * face kept two that nearly undid each other, its page said a hundred times what it has, and whatever small face shared the texel
       * and looked elsewhere was a bright dot.
       */
      const most = Math.max(1, Math.abs(dx), Math.abs(dy), Math.abs(dz));
      dx /= most;
      dy /= most;
      dz /= most;
      w = w / most + Math.max(0, 1 / TOO_MUCH - 1 / most);
    }
    const d = page.direction;
    const bytes = [dx, dy, dz, w].map((x) => Math.round((x * 0.5 + 0.5) * 255)) as [
      number,
      number,
      number,
      number,
    ];
    d.set(bytes, texel * 4);
    /* What the bytes really say for the surface as it lies, so that rounding and what was cut off darken nothing. */
    const n = facing(i);
    const said =
      (bytes[0] / 127.5 - 1) * n[0] +
      (bytes[1] / 127.5 - 1) * n[1] +
      (bytes[2] / 127.5 - 1) * n[2] +
      bytes[3] / 127.5 -
      1;
    const by = said > 1e-3 ? 1 / said : 0;
    page.irradiance[texel] = packRgb9e5(r * by, g * by, b * by);
  }
  return out;

  function facing(i: number): readonly [number, number, number] {
    const at = i * 3;
    return [cells.normals[at]!, cells.normals[at + 1]!, cells.normals[at + 2]!];
  }
}

/** What any of the pages holds, which is what the air has: a page may leave out what it is not to have. */
export const heldBy = (pages: readonly DrftLightPage[]): readonly LightKind[] => [
  ...new Set(pages.flatMap(({ holds }) => holds ?? [])),
];

/** The light in the air by the same strengths and tints; what is on the pages is what is in it. */
export function gradeSamples(
  { names, air }: LightParts,
  { strength = {}, tint = {} }: Grade,
  holds: readonly LightKind[],
): DrftLightSamples | null {
  if (air === undefined) return null;
  const light = new Float32Array(air.positions.length * 9);
  names.forEach((name, part) => {
    const by = strength[name] ?? 1;
    const colour = tint[name] ?? [1, 1, 1];
    air.light[part]!.forEach((x, i) => (light[i] = light[i]! + x * by * colour[i % 3]!));
  });
  return { positions: air.positions, light, holds };
}

const luma = (r: number, g: number, b: number): number => 0.2126 * r + 0.7152 * g + 0.0722 * b;
