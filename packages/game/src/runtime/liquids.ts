/**
 * What a game's water is made of: the engine's liquid by the name its component gives, and each setting of it that nobody has
 * changed, which is then the liquid's own and not water's.
 *
 * A setting left at what a water has is taken for one that was not touched. What it gives up: tar cannot be given exactly the
 * colour every water starts with.
 */
import { LIQUIDS } from '@driftengine/core';
import type { Liquid, LiquidBody, LiquidName } from '@driftengine/core';
import { COMPONENTS } from '../project/componentTable.ts';
import type { Thing } from './thing.ts';

const untouched = new Map(
  (COMPONENTS.find((one) => one.type === 'water')?.fields ?? []).map((one) => [
    one.name,
    one.default,
  ]),
);

/** The whole of what a body is made of, or null for water. */
export function madeOf(lake: Thing): LiquidBody | null {
  const name = lake.text('water', 'liquid');
  return name === 'water' || !Object.hasOwn(LIQUIDS, name) ? null : LIQUIDS[name as LiquidName];
}

export const liquidOf = (lake: Thing): Liquid | undefined => madeOf(lake)?.liquid;

/** Whether a setting is still what every water starts with. */
export const isUntouched = (lake: Thing, field: string, value: unknown): boolean =>
  lake.text('water', 'liquid') !== 'water' && untouched.get(field) === value;
