/**
 * Dawn's binding, `@kmamal/gpu`, loaded so that it keeps to its own copy of whatever Node has a copy of too.
 *
 * **On Linux a library is given what the program that loads it has under the same name.** Node and Dawn were each built with Abseil, each with a
 * version of its own, and Node shows its own to whatever it loads. Dawn then ran partly on Node's hash tables: on Node 22, 23, 25 and 26 that
 * went well by luck, and on every Node 24 Dawn ended the process as it was created, `Instance.cpp:703, index == featureCount`. A packaged
 * game ships the Node that built it, so one built there died on every machine (measured 2026-12-24; 0 of 12 starts, and all of them loaded so).
 * `RTLD_DEEPBIND` has the loader look in the library itself first. Windows and macOS do that by themselves, and have no such flag.
 *
 * **It is put where `require` looks before the binding asks for it**, so it is loaded once and set up once, and the binding's own JavaScript is as it
 * was. What that gives up is knowing where the binding keeps its file. One that keeps it elsewhere fails here by that file's name, which is better
 * than loading it the other way and finding out on a player's machine.
 *
 * Everything in this package takes Dawn from here. An `import` of the binding beside this one would load it first: a bundle puts what it leaves
 * outside at its top, before any line of its own.
 */
import { Module, createRequire } from 'node:module';
import { constants } from 'node:os';

import type gpu from '@kmamal/gpu';

type Dawn = typeof gpu;

const BINDING = '@kmamal/gpu';

function load(): Dawn {
  const require = createRequire(import.meta.url);
  const { RTLD_LAZY, RTLD_DEEPBIND } = constants.dlopen;
  if (process.platform === 'linux' && RTLD_DEEPBIND !== undefined) {
    const file = createRequire(require.resolve(BINDING)).resolve('../dist/dawn.node');
    if (require.cache[file] === undefined) {
      const library = new Module(file);
      library.filename = file;
      process.dlopen(library, file, RTLD_LAZY | RTLD_DEEPBIND);
      library.loaded = true;
      require.cache[file] = library;
    }
  }
  return require(BINDING) as Dawn;
}

export const dawn: Dawn = load();
