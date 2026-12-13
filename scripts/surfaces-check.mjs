/**
 * Does `look` find the surfaces that tie, on both backends, and nothing where a tie is settled?
 *
 * `demo/dev/surfaces.ts` draws a road and a kerb with equal tops, the same settled by a depth layer and
 * by a gap, a crate drawn twice in two colours, and two instances that overlap. This looks at each the way
 * a project's `npm run look` does, so it holds the whole path: the probe put into the page, the renderer
 * announced to it, a frame recorded, and the report read. `surfaces.test.mjs` holds the arithmetic.
 *
 * Not a `*.test.mjs`: it needs a dev server and a real GPU.
 *
 *     npx vite demo/dev --port 5202 &
 *     node scripts/surfaces-check.mjs --base=http://localhost:5202
 */
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { formatLook, look } from '../packages/core/scripts/look.mjs';

const argOf = (name, fallback) =>
  process.argv.find((entry) => entry.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const base = argOf('base', 'http://localhost:5202').replace(/\/$/, '');
const out = argOf('out', mkdtempSync(path.join(tmpdir(), 'surfaces-')));

/** Each case, and the two names a finding has to carry, or null for no finding at all. */
const CASES = {
  level: ['road', 'kerb'],
  layers: null,
  apart: null,
  twice: ['crate', 'crate'],
  batch: ['crate', 'crate'],
};

let failed = 0;
for (const [name, expected] of Object.entries(CASES)) {
  const report = await look({
    url: `${base}/surfaces.html?case=${name}`,
    out: path.join(out, name),
    surfaces: 'fail',
  });
  for (const { backend, surfaces, problems, drawnWith } of report.captures) {
    const found = surfaces?.found ?? null;
    const right =
      found !== null &&
      drawnWith === backend &&
      (expected === null
        ? found.length === 0 && problems.length === 0
        : found.length === 1 &&
          expected.every((label) => found[0].message.includes(`"${label}"`)) &&
          problems.length === 1);
    if (!right) failed += 1;
    const said = found === null ? 'not looked at' : (found[0]?.message ?? 'nothing found');
    console.log(`${right ? 'PASS' : 'FAIL'}  ${name}, ${backend}: ${said}`);
  }
  if (failed > 0 && expected !== null) console.log(formatLook(report));
}
console.log(failed === 0 ? 'every tie found, and nothing else' : `${failed} failed; see ${out}`);
process.exit(failed === 0 ? 0 : 1);
