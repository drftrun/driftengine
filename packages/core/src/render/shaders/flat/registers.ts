/**
 * Which lit programs need more registers than an Intel card has, so that its driver keeps some of them in memory, where what is drawn
 * next can read them (`waitAfterLong.ts`, `spillsShow`).
 *
 * **Counted as a purse is**: each thing a program carries takes a share of what there is, in hundredths, and one that comes to a
 * hundred is long. The shares are fitted to what Mesa's own compiler says of it, which runs without the card (`scripts/intel-registers.ts`):
 * of 136 programs it had not been fitted to and that did keep registers in memory it names 134, and the other two kept one and two. Fitted again
 * on 2026-12-30, when a shadow's reads were spread over what a pixel covers and a highlight was given its fall-off.
 *
 * What it gives up is a wait for some that need none, 5 of 64 there, since a wait costs that card a little time and a missed one
 * shows. Meshes were taken to carry everything a mesh can. From Skylake to Lunar Lake it holds as well; with such a mesh Skylake keeps
 * one register more where the others keep none, and with an ordinary one it does not. What would make it wrong is a lit stage grown since, which the script finds;
 * another driver's compiler; and WebGL2, whose shaders a browser writes again before the driver sees them, and where no more hangs on it
 * than the joints being sent once more.
 */
import type { ModelKey } from '../../surfaceCode.ts';
import {
  PART,
  type FrameLamps,
  type LeanDraw,
  type LitSwitch,
  type SurfacePart,
} from './switches.ts';

const LIMIT = 100;

const LAMPS_TAKE: Readonly<Record<FrameLamps, number>> = { none: 0, bare: 16, all: 66 };

/** What the scene has on, and what a surface has of its own. */
const TAKES: Readonly<Record<LitSwitch | SurfacePart, number>> = {
  CLUSTERED_LIGHTS: 86,
  WEATHER: 70,
  MOVING_SUN: 30,
  GLASS_SHADOWS: 26,
  DRIFT_LIGHT: 6,
  LIGHT_FIXTURES: 0,
  BASE_DECALS: 0,
  PHYSICAL_SPECULAR: 0,
  REFLECTION_MAPS: 0,
  SURFACE_GLASS: 100,
  SURFACE_RELIEF: 100,
  SURFACE_EFFECTS: 72,
  SURFACE_OVERLAY: 74,
  LAYERED: 70,
  WORLD_UVS: 52,
  SURFACE_MIRROR: 36,
  SURFACE_EXTRAS: 27,
  EMISSIVE_FLOW: 16,
  SURFACE_CUTS: 4,
  SURFACE_DETAIL: 3,
  IRIDESCENT_OVERLAY: 3,
  LAYER_LOOKS: 0,
};

/** What some take beside that under a lamp of any kind, whose loop they are in. */
const TAKES_MORE: readonly (readonly [LitSwitch, number])[] = [
  ['LIGHT_FIXTURES', 36],
  ['BASE_DECALS', 36],
  ['DRIFT_LIGHT', 30],
  ['GLASS_SHADOWS', 10],
];

const MODEL_TAKES: Readonly<Record<string, number>> = {
  finish: 100,
  hair: 76,
  skin: 64,
  anisotropic: 70,
  eye: 12,
  lightmap: 0,
};

/**
 * Whether the program of a lean draw is long, or of a whole one, `lean` being null, which always is. `model` is what shades it, and
 * one a game wrote itself is taken to be long. `sceneHas` says which of the lit stage's switches are on.
 */
export function isLong(
  lean: LeanDraw | null,
  model: ModelKey | null,
  sceneHas: (name: LitSwitch) => boolean,
): boolean {
  if (lean === null) return true;
  let taken = LAMPS_TAKE[lean.lamps] + (model === null ? 0 : (MODEL_TAKES[model] ?? LIMIT));
  for (const name of Object.keys(TAKES) as (LitSwitch | SurfacePart)[]) {
    const bit = PART[name as SurfacePart];
    if (bit === undefined ? sceneHas(name as LitSwitch) : (lean.parts & bit) !== 0)
      taken += TAKES[name];
  }
  if (lean.lamps === 'all')
    for (const [name, more] of TAKES_MORE) if (sceneHas(name)) taken += more;
  return taken >= LIMIT;
}
