import { readFileSync } from 'node:fs';
import path from 'node:path';

import type { Project } from './project.ts';

interface Release {
  readonly version: string;
  readonly date: string;
  readonly entries: readonly {
    readonly kind: string;
    readonly short?: string;
    readonly text: string;
  }[];
}

/** Whether version `a` came after `b`. By number, since a date can be wrong and a version cannot. */
export function after(a: string, b: string): boolean {
  const [x, y] = [a, b].map((version) => version.split('.').map(Number)) as [number[], number[]];
  for (let i = 0; i < 3; i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) > (y[i] ?? 0);
  return false;
}

/**
 * What changed in the engine from a version up to the one installed: what an upgrade has to be read for.
 *
 * `search` keeps the entries that mention it, in full; without it each is its one sentence.
 */
export function releaseNotes(
  project: Project,
  since: string | undefined,
  search: string | undefined,
): string {
  const core = project.packageDir('@driftengine/core');
  if (core === null) throw new Error(`the engine is not installed in ${project.root}`);
  const releases = JSON.parse(readFileSync(path.join(core, 'CHANGELOG.json'), 'utf8')) as Release[];
  const wanted = search?.toLowerCase();
  const from = since ?? releases[1]?.version ?? '0.0.0';
  const out: string[] = [];
  for (const { version, date, entries } of releases) {
    if (!after(version, from) && !(wanted !== undefined && since === undefined)) continue;
    const said = entries
      .filter(
        ({ text, short }) =>
          wanted === undefined || `${text} ${short ?? ''}`.toLowerCase().includes(wanted),
      )
      .map(
        ({ kind, text, short }) => `- ${kind}: ${wanted === undefined ? (short ?? text) : text}`,
      );
    if (said.length > 0) out.push(`## ${version}, ${date}\n${said.join('\n')}`);
  }
  if (out.length > 0) return out.join('\n\n');
  return wanted === undefined
    ? `nothing after ${from}: ${releases[0]?.version ?? 'none'} is installed`
    : `no release mentions ${search ?? ''}`;
}
