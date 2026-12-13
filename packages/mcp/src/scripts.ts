import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

import type { Project } from './project.ts';

/**
 * A project's DriftScript compiled as its own build compiles it, for what the compiler says.
 *
 * **Through the project's Vite config and not through the compiler**, because which modules a script may
 * import, and so half of what can be wrong with one, is what that config says. A type checker does not
 * read these files, so an error in one is otherwise met in the browser.
 */
export async function checkScripts(project: Project, file: string | undefined): Promise<string> {
  const files = file === undefined ? scriptsUnder(project.root) : [project.inside(file)];
  if (files.length === 0) return `there is no .drs file in ${project.root}`;
  const { resolveConfig } = await project.load<ViteModule>('vite', 'compiling a script');
  const { plugins } = await resolveConfig({ root: project.root, logLevel: 'silent' }, 'serve');
  const compiler = plugins.find(({ name }) => name === 'driftscript');
  if (compiler?.transform === undefined) {
    throw new Error(
      "the project's Vite config has no driftScript() plugin, so nothing compiles its .drs files. " +
        'The manual says how to add it: scripting/setting-up.',
    );
  }
  const said: string[] = [];
  let failed = 0;
  for (const full of files) {
    const name = path.relative(project.root, full).split(path.sep).join('/');
    const warned: string[] = [];
    const context = {
      addWatchFile: () => {},
      warn: (warning: unknown) => warned.push(textOf(warning)),
    };
    try {
      compiler.transform.call(context, readFileSync(full, 'utf8'), full);
      said.push(warned.length === 0 ? `ok  ${name}` : `ok  ${name}\n${warned.join('\n')}`);
    } catch (error) {
      failed += 1;
      said.push(`FAILED  ${name}\n${textOf(error)}`);
    }
  }
  said.push(
    failed === 0 ? `${files.length} compiled` : `${failed} of ${files.length} did not compile`,
  );
  return said.join('\n');
}

interface ViteModule {
  resolveConfig(
    options: object,
    command: string,
  ): Promise<{
    readonly plugins: readonly {
      readonly name: string;
      readonly transform?: (this: object, code: string, id: string) => unknown;
    }[];
  }>;
}

const textOf = (value: unknown): string =>
  typeof value === 'string'
    ? value
    : value instanceof Error
      ? value.message
      : JSON.stringify(value);

const ASIDE = new Set(['node_modules', 'dist', 'out', '.git']);

function scriptsUnder(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true })
    .flatMap((entry) => {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) return ASIDE.has(entry.name) ? [] : scriptsUnder(full);
      return entry.name.endsWith('.drs') ? [full] : [];
    })
    .sort();
}
