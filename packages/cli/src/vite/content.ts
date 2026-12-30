/**
 * `import { chapter3 } from 'driftengine:content'`: whether a part of the game is in it, said once in `driftengine.json`.
 *
 *     { "content": { "chapter3": false } }
 *
 *     if (chapter3) void import('./chapters/three.ts');
 *
 * It is a plain `true` or `false` in the built code, so what stands behind a `false` is taken out, with its imports and every file only
 * those ask for. While the game is developed everything is there. What the file does not name is refused as it is imported.
 *
 * What a part has in `public/` nobody imports, so it is said there too, and is taken out of the build with the rest:
 *
 *     { "content": { "chapter3": { "in": false, "public": ["chapters/three"] } } }
 */
import { existsSync, rmSync } from 'node:fs';
import path from 'node:path';

/** Whether a part is in the build, and which files and folders of `public/` are its own. */
export type ContentSaid = boolean | { readonly in: boolean; readonly public?: readonly string[] };

const isIn = (said: ContentSaid): boolean => (typeof said === 'boolean' ? said : said.in);

/** Takes out of a build what the parts that are not in it have in `public/`. A name that is not there is refused: it would be a part that ships. */
export function leaveOut(
  content: Readonly<Record<string, ContentSaid>>,
  publicFolder: string,
  built: string,
): void {
  for (const [name, said] of Object.entries(content)) {
    if (typeof said === 'boolean' || said.in) continue;
    for (const one of said.public ?? []) {
      const from = path.resolve(publicFolder, one);
      if (path.relative(publicFolder, from).startsWith('..') || !existsSync(from))
        throw new Error(`driftengine.json: "${name}" has "${one}" in public/, and there is none`);
      rmSync(path.resolve(built, one), { recursive: true, force: true });
    }
  }
}

export function contentPlugin(
  content: Readonly<Record<string, ContentSaid>>,
  isDeveloped: boolean,
): object {
  const id = 'driftengine:content';
  return {
    name: 'driftengine-content',
    resolveId: (source: string) => (source === id ? `\0${id}` : null),
    load: (source: string) =>
      source === `\0${id}`
        ? Object.entries(content)
            .map(([name, on]) => `export const ${name} = ${isDeveloped || isIn(on)};`)
            .join('\n') || 'export {};'
        : null,
  };
}
