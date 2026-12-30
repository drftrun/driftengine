/**
 * The engine's part of a game's build, as `vite.config.ts` has it.
 *
 * A snippet, typechecked with the examples and quoted by the manual's page about the command.
 */
// #region plugin
import { driftEngine } from '@driftengine/cli/vite';

/** As `vite.config.ts` exports it. A model is then asked for as `import hall from './models/hall.glb?url'`. */
export const config = { plugins: [driftEngine({ bake: { 'max-texture': 2048 } })] };
// #endregion

// #region seal
/** What lies in `chapter2/` ships sealed. A function that answers null leaves a file as it is. */
export const sealing = {
  plugins: [
    driftEngine({ seal: (file) => (file.startsWith('src/chapter2/') ? 'chapter-2' : null) }),
  ],
};
// #endregion
