/** A game with code of its own, which is handed the parts of the engine it asks for. */
import { loadCode, sayError } from '@driftengine/game';
import { ENGINE } from '../../src/studio/code/engine.ts';
import { play } from './play.ts';

play(async (bundle) => ({
  code: await loadCode(bundle, ENGINE),
  explain: (error) => sayError(bundle, error),
}));
