/**
 * Are the pixels that hold no colour counted, all of them and no other, and is the frame the same for it?
 *
 * `demo/dev/badPixels.ts` lays five bands over two fifths of the frame's height: not a number, without end, 3 below nought, 0.0001 below nought, and 50. The first three are 24 in a hundred of the frame. `look` has to say so,
 * at places that are in those bands, on either backend; and to say nothing of a page where every pixel is a colour.
 *
 *     npx vite demo/dev --port 5741 &
 *     node scripts/bad-pixels-check.mjs --base=http://localhost:5741
 */
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { badPixelsSaid, look } from '../packages/core/scripts/look.mjs';

const argOf = (name, fallback) =>
  process.argv.find((one) => one.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const base = argOf('base', 'http://localhost:5741').replace(/\/$/, '');
const out = argOf('out', mkdtempSync(path.join(tmpdir(), 'bad-pixels-')));
let failed = 0;
const tell = (isRight, says) => {
  if (!isRight) failed += 1;
  console.log(`${isRight ? 'PASS' : 'FAIL'}  ${says}`);
};
const seen = async (page) =>
  (await look({ url: `${base}/${page}`, out, surfaces: 'off' })).captures;

for (const { backend, badPixels: found, problems } of await seen(
  'badPixels.html?transform=none&hdr=1&show=0',
)) {
  const share = found === null ? 0 : found.count / (found.width * found.height);
  const areInside =
    found?.at.every(
      ([x, y]) => x < found.width * 0.601 && Math.abs(y / found.height - 0.5) < 0.201,
    ) ?? false;
  tell(
    Math.abs(share - 0.24) < 0.002 && areInside && found.at.length === 8,
    `${backend}: ${(share * 100).toFixed(2)} in a hundred hold no colour, 24 do`,
  );
  tell(
    problems.includes(badPixelsSaid(found) ?? ''),
    `${backend}: and it is one of what is wrong: ${problems.join('; ').slice(0, 200)}`,
  );
}
for (const { backend, badPixels: found, problems } of await seen('closedPlaces.html?hdr=1'))
  tell(
    found?.count === 0 && found.isHdr && problems.length === 0,
    `${backend}: a page of colours has ${found?.count} of them${found?.isHdr ? ', in HDR' : ', and is not HDR'} ${problems.join('; ')}`,
  );
process.exit(failed === 0 ? 0 : 1);
