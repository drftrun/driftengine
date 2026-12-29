/**
 * What the two halves of `drift/animation` share: how one of its functions is described, and how a script says where a body stands.
 *
 * `animation.ts` has poses, clips, trees and one body's ragdoll, and `person.ts` a whole person. They are one module to a script, which
 * imports from `drift/animation` whichever it needs, and two files here because each has one thing to do.
 */
import { exactCos, exactSin } from '@driftengine/core';
import { type CapabilityDefinition, defineCapability } from 'driftscript';

export const ANIMATION_MODULE = 'drift/animation';

/** A parameter as it is described: its name, and its type as a script writes it. */
export interface Param {
  readonly name: string;
  readonly type: string;
}

/** Where a body stands, as a script has it: a place and which way it faces, in radians to its left. */
export const AT: readonly Param[] = [
  { name: 'x', type: 'f32' },
  { name: 'y', type: 'f32' },
  { name: 'z', type: 'f32' },
  { name: 'heading', type: 'f32' },
];
/** The same, and how long this picture is. */
export const STANDS: readonly Param[] = [...AT, { name: 'dt', type: 'f32' }];

/** One function of `drift/animation`. `allocates` is for what makes something, which a `@hot` function may not. */
export const define = (
  name: string,
  params: readonly Param[],
  returns: string,
  effects: CapabilityDefinition['effects'],
  deterministic: boolean,
  doc: string,
  allocates = false,
): CapabilityDefinition =>
  defineCapability({
    module: ANIMATION_MODULE,
    name,
    signature: `fn(${params.map((p) => `${p.name}: ${p.type}`).join(', ')}) -> ${returns}`,
    params: [...params],
    returns,
    effects,
    deterministic,
    ...(allocates ? { allocates } : {}),
    doc,
    implementation: `${ANIMATION_MODULE}.${name}`,
  });

/** Where a body stands as the matrix the engine takes, written again for each call: one script runs at a time. */
export function standsAt(): (x: number, y: number, z: number, heading: number) => Float64Array {
  const at = new Float64Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  return (x, y, z, heading) => {
    const c = exactCos(heading);
    const s = exactSin(heading);
    at[0] = at[10] = c;
    at[2] = -s;
    at[8] = s;
    at[12] = x;
    at[13] = y;
    at[14] = z;
    return at;
  };
}
