#!/usr/bin/env node
/**
 * The server a coding agent's configuration names. It speaks on stdin and stdout until stdin closes.
 *
 * JavaScript because npm's `bin` runs under plain Node, and Node refuses to strip types from
 * anything under `node_modules`. The server itself is TypeScript, compiled into `dist/` before the
 * package is packed.
 */
import { main } from '../dist/cli.js';

await main(process.argv.slice(2));
