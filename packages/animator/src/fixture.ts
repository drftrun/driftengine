/** Somebody for the tests of a movement: a person of a metre and seventy. */
import type { Part, PersonRig } from './person.ts';
import { PARTS, personRig } from './person.ts';
import type { V } from './turns.ts';

/** Somebody standing, their arms a little out. */
export function somebody(): PersonRig {
  const middle: readonly (readonly [string, string | null, V])[] = [
    ['hips', null, [0, 0.905, 0]],
    ['spine', 'hips', [0, 1.02, -0.01]],
    ['chest', 'spine', [0, 1.19, -0.018]],
    ['neck', 'chest', [0, 1.395, -0.026]],
    ['head', 'neck', [0, 1.5, 0.012]],
  ];
  const side: readonly (readonly [string, string, V])[] = [
    ['clavicle', 'chest', [0.022, 1.365, 0.02]],
    ['upperArm', 'clavicle', [0.183, 1.335, -0.018]],
    ['forearm', 'upperArm', [0.288, 1.105, -0.012]],
    ['hand', 'forearm', [0.378, 0.878, 0.055]],
    ['knuckle', 'hand', [0.41, 0.802, 0.111]],
    ['thigh', 'hips', [0.092, 0.865, 0.008]],
    ['shin', 'thigh', [0.138, 0.455, -0.006]],
    ['foot', 'shin', [0.172, 0.085, -0.062]],
    ['toe', 'foot', [0.213, 0.022, 0.06]],
  ];
  const rows: [string, string | null, V][] = middle.map(([n, up, at]) => [n, up, at]);
  for (const [s, k] of [
    ['L', 1],
    ['R', -1],
  ] as const)
    for (const [n, up, [x, y, z]] of side)
      rows.push([`${n}.${s}`, up === 'chest' || up === 'hips' ? up : `${up}.${s}`, [x * k, y, z]]);
  const names = rows.map(([n]) => n);
  return personRig({
    joints: rows.map(([name, up]) => ({ name, parent: up === null ? -1 : names.indexOf(up) })),
    at: rows.flatMap(([, , at]) => at),
    part: Object.fromEntries(PARTS.map((one) => [one, names.indexOf(one)])) as Record<Part, number>,
  });
}
