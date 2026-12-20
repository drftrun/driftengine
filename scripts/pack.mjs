/**
 * `npm run pack:model -- model.glb -o small.glb`: the command `@driftengine/assets` installs as
 * `driftengine-pack`, over this repository's source rather than a build.
 */
import * as assets from '@driftengine/assets';
import { main } from '../packages/assets/bin/packCommand.mjs';

process.exitCode = await main(process.argv.slice(2), assets);
