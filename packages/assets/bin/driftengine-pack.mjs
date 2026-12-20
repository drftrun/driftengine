#!/usr/bin/env node
/**
 * `npx driftengine-pack <model.glb>`: a model file made small, by `packModel`. `packCommand.mjs` is the
 * command; this gives it the built package, since npm's `bin` runs under plain Node, which reads no
 * TypeScript under `node_modules`.
 */
import * as assets from '../dist/index.js';
import { main } from './packCommand.mjs';

process.exitCode = await main(process.argv.slice(2), assets);
