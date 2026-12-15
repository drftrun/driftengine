/**
 * naga in WebAssembly, for `@driftengine/game`: a shader that somebody writes in a game is GLSL, which WebGL2 takes as it is,
 * and this makes the WGSL of it for WebGPU, in their browser.
 *
 *     node scripts/naga.mjs
 *
 * Needs `rustup target add wasm32-unknown-unknown`, `cargo install wasm-bindgen-cli --version 0.2.129` and binaryen's
 * `wasm-opt`. What it writes to `packages/game/src/shading/naga/` is committed, so nobody needs Rust to build the engine, and
 * whoever changes `tools/naga` runs this in the same commit.
 */
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const root = fileURLToPath(new URL('..', import.meta.url));
const crate = join(root, 'tools/naga');
const out = join(root, 'packages/game/src/shading/naga');
const work = mkdtempSync(join(tmpdir(), 'naga-'));
const run = (command, given, cwd = root, env = process.env) =>
  execFileSync(command, given, { cwd, env, stdio: ['ignore', 'inherit', 'inherit'] });

/*
 * The paths of whoever builds it are taken out: Rust writes a source file's path into every place a panic can name, and a
 * build kept the builder's home folder seventy-two times in a file every game page fetches. `~` and `crate` stand in.
 */
const remapped = [`--remap-path-prefix=${homedir()}=~`, `--remap-path-prefix=${crate}=crate`].join(
  ' ',
);
run('cargo', ['build', '--release', '--target', 'wasm32-unknown-unknown'], crate, {
  ...process.env,
  RUSTFLAGS: `${process.env['RUSTFLAGS'] ?? ''} ${remapped}`.trim(),
});
const built = join(crate, 'target/wasm32-unknown-unknown/release/naga_wasm.wasm');
run('wasm-bindgen', ['--target', 'web', '--out-dir', work, built]);
const features = ['--enable-bulk-memory', '--enable-nontrapping-float-to-int', '--enable-sign-ext'];
run('wasm-opt', [
  '-Oz',
  ...features,
  join(work, 'naga_wasm_bg.wasm'),
  '-o',
  join(out, 'naga.wasm'),
]);
/* The glue under our names, as a module Node knows for one whatever package it is read from. */
writeFileSync(
  join(out, 'naga.mjs'),
  readFileSync(join(work, 'naga_wasm.js'), 'utf8')
    .replaceAll('naga_wasm_bg.wasm', './naga.wasm')
    .replace('./naga_wasm.d.ts', './naga.d.mts'),
);
copyFileSync(join(work, 'naga_wasm.d.ts'), join(out, 'naga.d.mts'));
/* Formatted as it is committed, past the ignore list that keeps everybody else's formatting off it. */
run('npx', [
  'prettier',
  '--ignore-path',
  '/dev/null',
  '--write',
  join(out, 'naga.mjs'),
  join(out, 'naga.d.mts'),
]);
rmSync(work, { recursive: true, force: true });
/* Cargo's folder holds the builder's paths in every file it keeps, which the gate on names finds: a rebuild is twenty seconds. */
rmSync(join(crate, 'target'), { recursive: true, force: true });
const size = gzipSync(readFileSync(join(out, 'naga.wasm'))).length;
console.log(`naga: ${Math.round(size / 1024)} KB gzipped, in packages/game/src/shading/naga`);
