/** Dawn as the host loads it: it starts on whichever Node runs this, and takes nothing of Node's that it has itself. */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterAll, describe, expect, it } from 'vitest';

const dir = mkdtempSync(join(tmpdir(), 'drift-dawn-'));
afterAll(() => {
  rmSync(dir, { recursive: true, force: true });
});

/** A Node of its own that loads the module and makes an instance, since what goes wrong here ends the process. */
function starts(env: Record<string, string> = {}): string {
  const module = JSON.stringify(new URL('./dawn.ts', import.meta.url).href);
  const code =
    `const { dawn } = await import(${module});` +
    'console.log(`has ${[...dawn.create([]).wgslLanguageFeatures].length}`); process.exit(0);';
  return execFileSync(
    process.execPath,
    ['--import', 'tsx', '--input-type=module', '--eval', code],
    { encoding: 'utf8', env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] },
  );
}

describe('the graphics library, as the host loads it', () => {
  it('STARTS, on the Node that runs this', () => {
    expect(starts()).toMatch(/^has [1-9]/m);
  });

  /*
   * Node 24 is the one it dies on where it is not so, and this repository runs on another, so what is asked is the loader itself: whose every
   * symbol it was given. The two have hundreds of one library's in common, each its own version of it.
   */
  it.runIf(process.platform === 'linux')(
    'KEEPS TO ITS OWN COPY OF WHAT NODE HAS A COPY OF TOO',
    () => {
      starts({ LD_DEBUG: 'bindings', LD_DEBUG_OUTPUT: join(dir, 'bindings') });
      const given = readdirSync(dir).flatMap((file) =>
        readFileSync(join(dir, file), 'utf8')
          .split('\n')
          .filter((line) => /binding file \S*dawn\.node .* symbol `_ZN?K?\w*absl/.test(line)),
      );
      /* That it says anything at all of them is what the rest of this rests on. */
      expect(given.length).toBeGreaterThan(100);
      expect(given.filter((line) => !/ to \S*dawn\.node /.test(line))).toEqual([]);
    },
  );
});
