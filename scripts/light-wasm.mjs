#!/usr/bin/env node
/**
 * The ray walk of `packages/light/native/rays.c`, compiled into `packages/light/src/rays.wasm.ts`.
 *
 * The result is committed, as the generated shaders are, so that nobody needs a compiler to install or to build. `--check` says
 * whether it was made from the source as it is now, by a hash kept beside it, and asks for no compiler either.
 *
 * It takes clang with its WebAssembly target and a linker for it: `wasm-ld`, or the one that comes with Rust.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import path from 'node:path';

const HERE = path.resolve(import.meta.dirname, '../packages/light');
const SOURCE = path.join(HERE, 'native/rays.c');
const TARGET = path.join(HERE, 'src/rays.wasm.ts');

export const hashOf = (source) => createHash('sha256').update(source).digest('hex').slice(0, 16);

function linker() {
  try {
    execFileSync('wasm-ld', ['--version'], { stdio: 'ignore' });
    return ['wasm-ld'];
  } catch {
    const chains = path.join(homedir(), '.rustup/toolchains');
    for (const chain of existsSync(chains) ? readdirSync(chains) : []) {
      const lib = path.join(chains, chain, 'lib/rustlib');
      for (const host of existsSync(lib) ? readdirSync(lib) : []) {
        const file = path.join(lib, host, 'bin/rust-lld');
        if (existsSync(file)) return [file, '-flavor', 'wasm'];
      }
    }
    throw new Error('there is no wasm-ld here, and no Rust that brings one');
  }
}

export function isFresh() {
  return (
    existsSync(TARGET) &&
    readFileSync(TARGET, 'utf8').includes(`source ${hashOf(readFileSync(SOURCE))}`)
  );
}

function build() {
  const work = mkdtempSync(path.join(tmpdir(), 'light-wasm-'));
  try {
    const object = path.join(work, 'rays.o');
    /* No fast arithmetic: that two triangles agree on their edge depends on sums being taken as they are written. */
    const flags = ['-O3', '-ffp-contract=off', '-msimd128', '-matomics', '-mbulk-memory'];
    execFileSync(
      'clang',
      ['--target=wasm32', '-nostdlib', '-ffreestanding', ...flags, '-c', SOURCE, '-o', object],
      { stdio: 'inherit' },
    );
    const out = path.join(work, 'rays.wasm');
    const [command, ...first] = linker();
    execFileSync(
      command,
      [
        ...first,
        '--no-entry',
        '--import-memory',
        '--shared-memory',
        '--max-memory=4294967296',
        '--strip-all',
        '--gc-sections',
        '-o',
        out,
        object,
      ],
      { stdio: 'inherit' },
    );
    const bytes = readFileSync(out);
    writeFileSync(
      TARGET,
      `/** Made by \`npm run light:wasm\` from \`native/rays.c\`, source ${hashOf(readFileSync(SOURCE))}. Not to be edited by hand. */\n` +
        `export const RAYS_WASM =\n  '${bytes.toString('base64')}';\n`,
    );
    console.log(`${bytes.length} bytes of WebAssembly`);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

if (process.argv[1] === import.meta.filename) {
  if (process.argv.includes('--check')) {
    if (isFresh()) console.log('the ray walk is compiled from the source as it is');
    else {
      console.error(
        'packages/light/src/rays.wasm.ts was made from another rays.c: npm run light:wasm',
      );
      process.exit(1);
    }
  } else build();
}
