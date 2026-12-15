/**
 * How much of the suite a push has to run, for CI: the tests its changed files reach through their imports, or all of it.
 *
 *   node scripts/affected.mjs <base commit>     prints `run=changed` or `run=all`, and `base=<commit>`, for $GITHUB_OUTPUT
 *
 * **A game file cannot break core's tests**, since core imports nothing of the game: what a change can break is the tests
 * that reach it through their imports, which is what `vitest run --changed <base>` runs, from the module graph. So a push
 * that moved modules runs those tests, and not the nine thousand the suite has.
 *
 * **Everything, where a change can reach a test without an import.** A manifest or the lockfile changes what is installed;
 * a config changes how every test runs; a workflow changes CI itself; a fixture or any other file a test reads by its path
 * is no edge in the module graph, and nor is anything that is not a module. Markdown is no test's input (`docs.yml` reads
 * it). The suite of the tools, `npm run test:scripts`, is ten seconds and runs whole every time.
 *
 * What it gives up: a test that reads a module's own source as text, rather than importing it, is not found by a change
 * to that module. The full suite still runs on a push that touches anything above, and on a manual run.
 */
import { execFileSync } from 'node:child_process';

const MODULE = /\.(ts|tsx|mts|cts|js|mjs|cjs|css)$/;
const WHOLE = [
  /(^|\/)package(-lock)?\.json$/,
  /^vitest\.config\./,
  /^tsconfig[^/]*\.json$/,
  /^\.github\//,
  /^\.nvmrc$/,
  /(^|\/)fixtures\//,
];

/** `changed` where every file changed is a module only imports can reach; `all` otherwise, or with nothing to compare. */
export function scopeOf(files) {
  if (files === null || files.length === 0) return 'all';
  for (const file of files) {
    if (file.endsWith('.md')) continue;
    if (WHOLE.some((pattern) => pattern.test(file)) || !MODULE.test(file)) return 'all';
  }
  return 'changed';
}

/** The files changed between `base` and HEAD, fetching `base` if the checkout does not have it; null where it cannot be had. */
function changedSince(base) {
  if (base === undefined || base === '' || /^0+$/.test(base)) return null;
  const git = (...args) =>
    execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  try {
    git('cat-file', '-e', `${base}^{commit}`);
  } catch {
    try {
      git('fetch', '--no-tags', '--depth=1', 'origin', base);
    } catch {
      return null;
    }
  }
  try {
    return git('diff', '--name-only', base, 'HEAD')
      .split('\n')
      .filter((file) => file !== '');
  } catch {
    return null;
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const base = process.argv[2];
  const files = changedSince(base);
  const run = scopeOf(files);
  console.log(`run=${run}`);
  if (run === 'changed') console.log(`base=${base}`);
  console.error(
    files === null
      ? 'affected: nothing to compare with, so the whole suite'
      : `affected: ${files.length} file(s) changed, so ${run === 'changed' ? 'the tests they reach' : 'the whole suite'}`,
  );
}
