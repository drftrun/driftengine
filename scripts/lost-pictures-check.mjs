/**
 * Does a picture the graphics card lost come back?
 *
 * A phone takes back what lies on its card and says nothing. `demo/dev/lostPictures.ts` draws five boards and has the card lose all of their pictures at once; four of them say how to come by theirs
 * once more, a `.drft`'s loader by itself among them, and have to be as bright afterwards as they were. **The fifth says nothing and has to stay dark**: it is what tells that the garbage was
 * collected, without which every picture is put back out of memory and this passes with nothing to show for it.
 *
 *     npx vite demo/dev --port 5742 &
 *     node scripts/lost-pictures-check.mjs --base=http://localhost:5742
 */
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { launch, requireHardwareGpu } from '../packages/core/scripts/browser.mjs';
import { connect } from '../packages/core/scripts/cdp.mjs';
import { readPng, rgbaOf } from '../packages/core/scripts/png.mjs';

const argOf = (name, fallback) =>
  process.argv.find((one) => one.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const base = argOf('base', 'http://localhost:5742').replace(/\/$/, '');
const out = argOf('out', mkdtempSync(path.join(tmpdir(), 'lost-pictures-')));
const [WIDTH, HEIGHT] = [960, 480];
const BOARDS = ['light page of a file', 'picture of a file', 'array', 'blocks', 'nobody said how'];
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

const browser = await launch();
let failed = 0;
const says = (isFine, text) => {
  if (!isFine) failed += 1;
  console.log(`${isFine ? 'PASS' : 'FAIL'}  ${text}`);
};
try {
  const client = await connect(browser.port, { timeoutMs: 60_000 });
  console.log(await requireHardwareGpu(client));
  const page = await client.page(`${base}/lostPictures.html?backend=webgl2`, WIDTH, HEIGHT);
  await page.settled('globalThis.drawnFor', { settleMs: 300, timeoutMs: 30_000 });
  if ((await page.eval('globalThis.drawnFor')) !== 'webgl2') throw new Error('not drawn on WebGL2');
  /* Pixels a metre where the boards stand, nine metres off under forty degrees. */
  const metre = HEIGHT / 2 / Math.tan((20 * Math.PI) / 180) / 8.97;
  const bright = async (name) => {
    const file = path.join(out, `${name}.png`);
    await page.screenshot(file);
    const { rgba } = rgbaOf(readPng(file));
    return BOARDS.map((_, i) => {
      const [x, half] = [WIDTH / 2 + (i * 2 - 4) * metre, 0.5 * metre];
      let [sum, all] = [0, 0];
      for (let y = Math.round(HEIGHT / 2 - half); y < HEIGHT / 2 + half; y += 1)
        for (let u = Math.round(x - half); u < x + half; u += 1)
          for (let c = 0; c < 3; c += 1, all += 1) sum += rgba[(y * WIDTH + u) * 4 + c];
      return Math.round(sum / all);
    });
  };
  const before = await bright('before');
  for (let k = 0; k < 3; k += 1) {
    await page.call('HeapProfiler.collectGarbage');
    await wait(150);
  }
  const readBefore = await page.eval('lost.read()');
  const many = await page.eval('lost.lose()');
  await page.eval(
    'new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))',
  );
  const lost = await bright('lost');
  const found = await page.eval('lost.check()');
  await wait(500);
  const after = await bright('after');
  console.log('before', before.join(' '), '| lost', lost.join(' '), '| after', after.join(' '));
  console.log((await page.eval('lost.told')).join('; '));
  says(many === 5 && found === 5, `${found} of ${many} that were lost were found`);
  BOARDS.forEach((name, i) => {
    const wasLost = lost[i] < before[i] / 3;
    const isBack = Math.abs(after[i] - before[i]) <= 2;
    if (i < 4)
      says(before[i] > 60 && wasLost && isBack, `${name}: ${before[i]}, ${lost[i]}, ${after[i]}`);
    else
      says(
        before[i] > 60 && wasLost && after[i] === lost[i],
        `${name}, and it stays lost: ${before[i]}, ${lost[i]}, ${after[i]}`,
      );
  });
  says((await page.eval('lost.hasBlocks')) === true, 'the blocks were blocks');
  const [size, read] = [
    await page.eval('lost.size'),
    (await page.eval('lost.read()')) - readBefore,
  ];
  console.log(`      ${read} bytes were read again of a file of ${size}`);
  for (const line of page
    .complaints()
    .filter((one) => !/404|graphics card had other numbers/.test(one)))
    says(false, line);
} finally {
  browser.close();
}
console.log(`pictures in ${out}`);
process.exit(failed === 0 ? 0 : 1);
