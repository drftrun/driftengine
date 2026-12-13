/** Every plume this engine ships, as WebGL2 compiles it. See `plumeMaterial.ts`. */
import type { PlumeMaterial } from '../plumeMaterial.ts';
import { ARCANE_FRAG } from './arcane.ts';
import { FIRE_FRAG, PLUME_VERT } from './fire.ts';
import { SMOKE_FRAG } from './smoke.ts';

export const PLUME_GLSL: Readonly<
  Record<PlumeMaterial, { label: string; vertexSource: string; fragmentSource: string }>
> = {
  fire: { label: 'plume:fire', vertexSource: PLUME_VERT, fragmentSource: FIRE_FRAG },
  smoke: { label: 'plume:smoke', vertexSource: PLUME_VERT, fragmentSource: SMOKE_FRAG },
  /*
   * A radial counter-rotating swirl rather than a rising column, so it reads as a spell
   * containing a thing rather than as a fire underneath it.
   *
   * **Added because a consumer already drew with it.** The shader has existed here since
   * before the second backend and a consumer passed it as `ARCANE_FRAG`, which the move to
   * named materials took away with nothing to replace it — the one effect in either consumer
   * that the material table did not already cover. It is the only material that reads
   * `uTint`, and that is why: an aura takes the day's glow colour, so relics shift with the
   * palette exactly as the lamps do.
   */
  arcane: { label: 'plume:arcane', vertexSource: PLUME_VERT, fragmentSource: ARCANE_FRAG },
};
