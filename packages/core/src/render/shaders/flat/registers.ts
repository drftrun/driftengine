/**
 * Which lit programs need more registers than an Intel card has, so that its driver keeps some of them in memory, where what is drawn
 * next can read them (`waitAfterLong.ts`, `spillsShow`).
 *
 * **Counted as a purse is**: each thing a program carries takes a share of what there is, in hundredths, and one that comes to a
 * hundred is long. The shares are fitted to what Mesa's own compiler says of it, which runs without the card (`scripts/intel-registers.ts`):
 * of the 1,114 that keep registers in memory out of twelve drawings of 140 programs it names every one, 268 of them in three drawings it had not been fitted to. The shares are the most careful of six fits and not the closest: a fit to ten drawings had missed ten of the next 280. Fitted again on 2026-12-30, once the lit stage of 4.34.0 was done, with what nearly every scene has weighing most.
 *
 * What it gives up is a wait for some that need none, 77 of 558 there, since a wait costs that card a little time and a missed one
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

const LAMPS_TAKE: Readonly<Record<FrameLamps, number>> = { none: 0, bare: 21, all: 92 };

/** What the scene has on, and what a surface has of its own. */
const TAKES: Readonly<Record<LitSwitch | SurfacePart, number>> = {
  CLUSTERED_LIGHTS: 81,
  WEATHER: 66,
  MOVING_SUN: 55,
  GLASS_SHADOWS: 27,
  DRIFT_LIGHT: 21,
  LIGHT_FIXTURES: 0,
  BASE_DECALS: 20,
  PHYSICAL_SPECULAR: 6,
  REFLECTION_MAPS: 1,
  SURFACE_GLASS: 100,
  SURFACE_RELIEF: 100,
  SURFACE_EFFECTS: 42,
  SURFACE_OVERLAY: 75,
  LAYERED: 53,
  WORLD_UVS: 33,
  SURFACE_MIRROR: 52,
  SURFACE_EXTRAS: 20,
  EMISSIVE_FLOW: 0,
  SURFACE_CUTS: 5,
  SURFACE_DETAIL: 0,
  IRIDESCENT_OVERLAY: 0,
  LAYER_LOOKS: 0,
};

/**
 * What some take beside that under lamps that cast, whose loop they are in; and less than nothing where the two are never held at once: the sun's own map near the camera is read and
 * done with before the lamps begin.
 */
const TAKES_MORE: readonly (readonly [LitSwitch | SurfacePart, number])[] = [
  ['LIGHT_FIXTURES', 36],
  ['BASE_DECALS', 36],
  ['DRIFT_LIGHT', 30],
  ['GLASS_SHADOWS', 10],
  ['MOVING_SUN', -56],
  ['SURFACE_CUTS', -1],
];

const MODEL_TAKES: Readonly<Record<string, number>> = {
  finish: 100,
  hair: 81,
  skin: 59,
  anisotropic: 65,
  eye: 10,
  lightmap: 21,
  'lightmap:coat': 100,
};

/**
 * What reading the still shadow of the sun four texels at a time takes beside the rest. Of 124 programs that are not long every one with so much left kept nothing in memory for it, and most of the
 * others some. That of what moves is read by itself after it, so what it takes is not counted beside this, as long as it is read a texel at a time.
 */
const FOURS_TAKE = 67;

/** What a program takes of the purse. */
function takenBy(
  lean: LeanDraw,
  model: ModelKey | null,
  sceneHas: (name: LitSwitch) => boolean,
): number {
  let taken = LAMPS_TAKE[lean.lamps] + (model === null ? 0 : (MODEL_TAKES[model] ?? LIMIT));
  const has = (name: LitSwitch | SurfacePart): boolean => {
    const bit = PART[name as SurfacePart];
    return bit === undefined ? sceneHas(name as LitSwitch) : (lean.parts & bit) !== 0;
  };
  for (const name of Object.keys(TAKES) as (LitSwitch | SurfacePart)[])
    if (has(name)) taken += TAKES[name];
  if (lean.lamps === 'all') for (const [name, more] of TAKES_MORE) if (has(name)) taken += more;
  return taken;
}

/**
 * Whether the program of a lean draw is long, or of a whole one, `lean` being null, which always is. `model` is what shades it, and
 * one a game wrote itself is taken to be long. `sceneHas` says which of the lit stage's switches are on.
 */
export const isLong = (
  lean: LeanDraw | null,
  model: ModelKey | null,
  sceneHas: (name: LitSwitch) => boolean,
): boolean => lean === null || takenBy(lean, model, sceneHas) >= LIMIT;

/**
 * Whether an Intel card has registers left to read the sun's shadow four texels at a time in it, which is a fifth quicker there in a sunlit scene. What it gives up is that speed for whatever carries
 * more than a little, and for what is drawn whole, until its lean program is made.
 */
export const hasRoomForFours = (
  lean: LeanDraw | null,
  model: ModelKey | null,
  sceneHas: (name: LitSwitch) => boolean,
): boolean =>
  lean !== null &&
  !isLong(lean, model, sceneHas) &&
  takenBy(lean, model, (name) => name !== 'MOVING_SUN' && sceneHas(name)) + FOURS_TAKE < LIMIT;
