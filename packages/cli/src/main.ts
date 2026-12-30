/** The command run from this repository's source: `npm run driftengine -- <task>`. The package's own is `bin/driftengine.mjs`. */
import { main } from './cli.ts';

await main(process.argv.slice(2));
