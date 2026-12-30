/** Types as a drawing has them, and what a pin of a game's function is chosen from. */
import type { Callable, NamesOf, PinType } from './types.ts';

const NUMBERS = /^(f32|f64|i8|i16|i32|i64|u8|u16|u32|u64|float|int|number)$/;

/** A type of the language as a pin's. What it has no colour for is `any`, which joins to everything and is judged by the compiler. */
export function pinType(type: string): PinType {
  const plain = type.replace(/\?$/, '');
  if (NUMBERS.test(plain)) return 'number';
  if (plain === 'bool') return 'flag';
  if (plain === 'String' || plain === 'string') return 'text';
  if (plain === 'Entity') return 'thing';
  return 'any';
}

/** Whether a wire may go from one to the other. */
export const joins = (from: PinType, to: PinType): boolean =>
  from === to || (from !== 'flow' && to !== 'flow' && (from === 'any' || to === 'any'));

/** What a pin of a type holds before anybody writes in it. */
export function emptyOf(type: PinType): string {
  if (type === 'number') return '0';
  if (type === 'flag') return 'false';
  if (type === 'text') return '""';
  return '0';
}

/** By the name of a parameter, what a game has a list of. A thing by its id, a variable, an input: nobody should have to remember how it was spelt. */
const NAMES: Readonly<Record<string, NamesOf>> = {
  action: 'action',
  variable: 'variable',
  tag: 'tag',
  message: 'message',
  prefab: 'prefab',
  timeline: 'timeline',
  scene: 'scene',
  property: 'property',
};
export function namesOf(call: Callable, param: string): NamesOf | undefined {
  if (call.module !== 'drift/game') return undefined;
  if (param === 'id') return 'thing';
  if (param === 'kind' && call.name === 'burst') return 'burst';
  if (param === 'name')
    return /screen/i.test(call.name) ? 'screen' : call.name === 'sound' ? 'sound' : undefined;
  return NAMES[param];
}

/** `setNumber` as somebody says it: "Set number". */
export function said(name: string): string {
  const words = name
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/_/g, ' ')
    .toLowerCase();
  return words.slice(0, 1).toUpperCase() + words.slice(1);
}

/** What a module's functions are called through: `game` for `drift/game`. */
export const throughOf = (module: string): string => module.split('/').at(-1) as string;
