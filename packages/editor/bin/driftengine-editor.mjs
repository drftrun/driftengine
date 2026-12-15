#!/usr/bin/env node
/**
 * The `driftengine-editor` executable: the DriftEngine editor on this computer, working in a folder of games.
 *
 * JavaScript because npm's `bin` runs under plain Node, which refuses to strip types under `node_modules`. The command
 * itself is TypeScript, compiled into `dist/` before the package is packed, beside the editor's pages in `app/`.
 */
import { main } from '../dist/serve/cli.js';

process.exitCode = await main(process.argv.slice(2), process.cwd());
