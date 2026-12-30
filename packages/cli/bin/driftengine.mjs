#!/usr/bin/env node
/**
 * `npx driftengine <task>`: everything the engine does for a game while it is being made.
 *
 * JavaScript because npm's `bin` runs under plain Node, and Node refuses to strip types from anything under `node_modules`.
 * The tasks are TypeScript, compiled into `dist/` before the package is packed.
 */
import { main } from '../dist/cli.js';

await main(process.argv.slice(2));
