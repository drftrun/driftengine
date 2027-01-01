/**
 * The words a plan of what shines may have in it, and what is said to somebody who wrote another one.
 *
 * A plan is a file written by hand or by an agent, and a word that nobody reads is worse than none: `"sky": { "color": … }` is a sky that is black, a level that is dark, and minutes until anybody sees it. So every word is held against
 * what there is. The lists are the types' own, which the compiler sees to: a field that is added there and not here does not build.
 */
import type { BakeLamp, BakeOpening, BakePanel, BakeSky, BakeSun } from './scene.ts';
import type { BakeBlocker } from './blockers.ts';
import type { LightPlan, MeshSaid } from './levelFile.ts';

/** What may be said of a word: anything, or one of these. */
type Words<T> = Readonly<Record<keyof T & string, true | readonly string[]>>;

const BAKED = ['whole', 'bounce', 'none'] as const;
const SUN = { toward: true, color: true, angle: true, bake: BAKED } satisfies Words<BakeSun>;
const SKY = { above: true, below: true, picture: true } satisfies Words<BakeSky>;
const LAMP = {
  x: true,
  y: true,
  z: true,
  r: true,
  g: true,
  b: true,
  radius: true,
  sourceRadius: true,
  dirX: true,
  dirY: true,
  dirZ: true,
  coneInnerDeg: true,
  coneOuterDeg: true,
  iesProfile: true,
  castsShadow: true,
  inLightField: true,
  inLightmap: true,
  channels: true,
  falloffExponent: true,
  group: true,
  bake: BAKED,
  profile: true,
} satisfies Words<BakeLamp>;
const PANEL = {
  x: true,
  y: true,
  z: true,
  r: true,
  g: true,
  b: true,
  rightX: true,
  rightY: true,
  rightZ: true,
  upX: true,
  upY: true,
  upZ: true,
  halfWidth: true,
  halfHeight: true,
  twoSided: true,
  inLightmap: true,
  castsShadow: true,
  shadowRange: true,
  shadowNear: true,
  range: true,
  barnDoorAngle: true,
  barnDoorLength: true,
  group: true,
  bake: BAKED,
} satisfies Words<BakePanel>;
const OPENING = { middle: true, across: true, along: true } satisfies Words<BakeOpening>;
const BLOCKER = { at: true, size: true, turn: true, color: true } satisfies Words<BakeBlocker>;
const MESH = {
  role: ['lit', 'around', 'only'],
  density: true,
  layout: ['charts', 'metres', 'shared', 'corners'],
  sun: ['whole', 'bounce'],
} satisfies Words<MeshSaid>;
const PLAN = {
  sun: true,
  sky: true,
  lamps: true,
  panels: true,
  openings: true,
  blockers: true,
  falloff: ['smooth', 'inverseSquare'],
  fileLamps: true,
  meshes: true,
  glow: true,
  kits: true,
} satisfies Words<LightPlan>;

/** Throws where a plan has a word in it that nobody reads. `more` is what whoever reads it takes beside: a picture's file for a sky. */
export function checkPlan(
  plan: LightPlan,
  more: { readonly plan?: readonly string[]; readonly sky?: readonly string[] } = {},
): void {
  words('it', plan, PLAN, more.plan);
  if (plan.sun != null) words('sun', plan.sun, SUN);
  if (plan.sky != null) words('sky', plan.sky, SKY, more.sky);
  for (const lamp of plan.lamps ?? []) words('lamps', lamp, LAMP);
  for (const panel of plan.panels ?? []) words('panels', panel, PANEL);
  for (const opening of plan.openings ?? []) words('openings', opening, OPENING);
  for (const blocker of plan.blockers ?? []) words('blockers', blocker, BLOCKER);
  for (const mesh of Object.values(plan.meshes ?? {})) words('meshes', mesh, MESH);
}

function words(
  where: string,
  said: object,
  known: Readonly<Record<string, true | readonly string[]>>,
  more: readonly string[] = [],
): void {
  for (const [word, value] of Object.entries(said)) {
    if (more.includes(word)) continue;
    const may = Object.hasOwn(known, word) ? known[word] : undefined;
    if (may === undefined)
      throw new Error(
        `A light plan has no "${word}" in ${where}. There are ${[...Object.keys(known), ...more].join(', ')}`,
      );
    if (may !== true && !may.includes(value as string))
      throw new Error(
        `"${word}" in ${where} is ${may.map((one) => `"${one}"`).join(' or ')}, and not ${JSON.stringify(value)}`,
      );
  }
}
