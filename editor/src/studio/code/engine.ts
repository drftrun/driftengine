/**
 * The packages a game's own code may import where there is no bundler: in the editor, and in a game delivered from it.
 *
 * Each is fetched when a game's code first asks for it, so a game without code downloads none of this. **Through a file of
 * its own in `engine/`**, and not by the package's name: what is fetched whole would otherwise be tied to what the studio
 * and the player use a part of, and every game would begin by loading both renderers. What is not here is
 * not refused for good: a game that was downloaded as a project installs whatever it likes. `scripts/types.mjs` reads this
 * list too, for the declarations the code editor completes from.
 */
import type { EngineModules } from '@driftengine/game';

export const ENGINE: EngineModules = {
  '@driftengine/core': () => import('./engine/core.ts'),
  '@driftengine/game': () => import('./engine/game.ts'),
  '@driftengine/game/player': () => import('./engine/game-player.ts'),
  '@driftengine/physics': () => import('./engine/physics.ts'),
  '@driftengine/entities': () => import('./engine/entities.ts'),
  '@driftengine/animation': () => import('./engine/animation.ts'),
  '@driftengine/assets': () => import('./engine/assets.ts'),
  '@driftengine/audio': () => import('./engine/audio.ts'),
  '@driftengine/terrain': () => import('./engine/terrain.ts'),
  '@driftengine/nav': () => import('./engine/nav.ts'),
  '@driftengine/network': () => import('./engine/network.ts'),
  '@driftengine/chemistry': () => import('./engine/chemistry.ts'),
  '@driftengine/ai': () => import('./engine/ai.ts'),
  '@driftengine/splats': () => import('./engine/splats.ts'),
  '@driftengine/texture': () => import('./engine/texture.ts'),
  '@driftengine/ui2d': () => import('./engine/ui2d.ts'),
  '@driftengine/ui2d/interface': () => import('./engine/ui2d-interface.ts'),
  '@driftengine/media': () => import('./engine/media.ts'),
  '@driftengine/drft': () => import('./engine/drft.ts'),
  '@driftengine/xr': () => import('./engine/xr.ts'),
  'gl-matrix': () => import('./engine/gl-matrix.ts'),
};
