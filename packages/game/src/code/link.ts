/**
 * A game's own code made ready to run where there is no bundler: in the editor, and on a page that was delivered.
 *
 * `bundle.ts` turns the folder into one module. This loads it, with the packages of the engine it imports, which are fetched
 * only for a game that has code: a game without any pays nothing for this being possible.
 */
import { textUrl } from '../runtime/textUrl.ts';
import type { CodeBundle } from './made.ts';
import type { GameCode } from './contract.ts';

/** Where the packages are: each a module that is fetched when it is first asked for. */
export type EngineModules = Readonly<Record<string, () => Promise<unknown>>>;

/** Load a bundle. Throws, in words, where it needs a package that is not here or is not a game's code. */
export async function loadCode(bundle: CodeBundle, modules: EngineModules): Promise<GameCode> {
  const given = new Map<string, unknown>();
  await Promise.all(
    bundle.needs.map(async (name) => {
      const fetched = modules[name];
      if (fetched === undefined)
        throw new Error(
          `The code imports ${name}, which is not part of the engine here. There are ${Object.keys(modules).join(', ')}.`,
        );
      given.set(name, await fetched());
    }),
  );
  const url = textUrl(bundle.code);
  try {
    const module = (await import(/* @vite-ignore */ url)) as {
      default: (engine: ReadonlyMap<string, unknown>) => unknown;
    };
    return gameCodeOf(module.default(given));
  } finally {
    if (url.startsWith('blob:')) URL.revokeObjectURL(url);
  }
}

/** What a module exported, if that is a game's code. */
export function gameCodeOf(exported: unknown): GameCode {
  const made = (exported as { default?: unknown } | null)?.default ?? exported;
  if (typeof made !== 'object' || made === null)
    throw new Error('code/main.ts has to export defineCode({ … }) by default.');
  return made as GameCode;
}
