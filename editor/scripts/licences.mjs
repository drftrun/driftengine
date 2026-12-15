/**
 * The licences of everything a build carries, written into it as `LICENSES.txt`.
 *
 * From what the bundler took and not from a list: a package that is added is named the day it is bundled, and one that
 * was shaken out is not. MIT and Apache both ask that their text travel with the work, and a finished game is a copy.
 *
 * Give it to the build and to its workers, which are bundles of their own:
 *
 *     const licences = collectLicences();
 *     build({ plugins: [licences.plugin], worker: { plugins: () => [licences.gather] } });
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

const ROOT = new URL('../../', import.meta.url).pathname;

function textOf(dir) {
  const name = readdirSync(dir).find((file) => /^(licen[cs]e|copying)(\.(md|txt))?$/i.test(file));
  return name === undefined ? null : readFileSync(path.join(dir, name), 'utf8').trim();
}

/** What is in the tree and not in `node_modules`, by a word in the name of the file it is bundled as. */
const HELD = [['naga', 'packages/game/src/shading/naga/LICENSE.txt']];

export function collectLicences() {
  const dirs = new Set();
  const held = new Set();
  const take = (bundle) => {
    for (const name of Object.keys(bundle))
      for (const [word, file] of HELD) if (name.includes(word)) held.add(file);
    for (const chunk of Object.values(bundle))
      for (const id of chunk.moduleIds ?? Object.keys(chunk.modules ?? {})) {
        const at = id.lastIndexOf('/node_modules/');
        if (at === -1) continue;
        const [first, second] = id.slice(at + 14).split('/');
        const dir = `${id.slice(0, at)}/node_modules/${first.startsWith('@') ? `${first}/${second}` : first}`;
        if (existsSync(`${dir}/package.json`)) dirs.add(dir);
      }
  };
  const gather = {
    name: 'licences-of-a-worker',
    generateBundle(_, bundle) {
      take(bundle);
    },
  };
  const plugin = {
    name: 'licences',
    generateBundle(_, bundle) {
      take(bundle);
      const parts = [...dirs]
        .map((dir) => ({ dir, ...JSON.parse(readFileSync(`${dir}/package.json`, 'utf8')) }))
        .filter(({ name }) => !name.startsWith('@driftengine/'))
        .sort((a, b) => a.name.localeCompare(b.name))
        .map(({ dir, name, version, license }) => {
          const text = textOf(dir);
          if (text === null) this.warn(`${name} carries no licence text, only the name ${license}`);
          return `${name} ${version} (${license})\n\n${text ?? ''}`.trim();
        });
      parts.push(...[...held].sort().map((file) => readFileSync(`${ROOT}${file}`, 'utf8').trim()));
      const engine = `DriftEngine (Apache-2.0)\n\n${readFileSync(`${ROOT}NOTICE`, 'utf8').trim()}\n\n${readFileSync(`${ROOT}LICENSE`, 'utf8').trim()}`;
      this.emitFile({
        type: 'asset',
        fileName: 'LICENSES.txt',
        source: `${[engine, ...parts].join(`\n\n${'='.repeat(80)}\n\n`)}\n`,
      });
    },
  };
  return { plugin, gather };
}
