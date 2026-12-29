/**
 * Do short shaders draw the whole ones' picture, and is none of them made once a game has waited?
 *
 * Each compile holds a picture, so what `ready({ leanShaders: true })` leaves to be made comes back in the middle of a game: 4.32.0 left twenty of a game's, and each held one for 38 to 69 ms. `demo/dev/leanStandIns.ts` draws
 * after that wait, and after the one for `'all'`, a line of light and a prepared mesh with its shadow among it, and counts what is compiled from then on. Both have to be the whole shaders' picture, on WebGPU and on WebGL2, under a lamp and under none, with nothing left to
 * make. A text made after the wait has to be counted, or the count sees nothing. On an Intel card some is left, which is meant there (`shaders/flat/standIns.ts`).
 *
 *     npx vite demo/dev --port 5741 &
 *     node scripts/lean-stand-ins-check.mjs --base=http://localhost:5741
 */
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { launch, requireHardwareGpu } from '../packages/core/scripts/browser.mjs';
import { connect } from '../packages/core/scripts/cdp.mjs';
import { readPng } from '../packages/core/scripts/png.mjs';

const base = (
  process.argv.find((one) => one.startsWith('--base='))?.slice(7) ?? 'http://localhost:5741'
).replace(/\/$/, '');
const dir = mkdtempSync(path.join(tmpdir(), 'lean-stand-ins-'));
const browser = await launch();
let failed = 0;
try {
  const client = await connect(browser.port, { timeoutMs: 60_000 });
  const gpu = await requireHardwareGpu(client);
  console.log(gpu);
  const isIntel = /intel/i.test(gpu);
  const open = async (backend, lamp, how) => {
    const page = await client.page(
      `${base}/leanStandIns.html?backend=${backend}&lamp=${lamp}&${how}=1`,
      960,
      540,
    );
    await page.settled('globalThis.drawnFor', { settleMs: 400 });
    if ((await page.eval('globalThis.drawnFor')) !== backend)
      throw new Error(`${backend}: drawn with another backend`);
    const late = await page.eval('globalThis.late');
    return { page, late };
  };
  const picture = async (backend, lamp, how) => {
    const { page, late } = await open(backend, lamp, how);
    const file = path.join(dir, `${backend}-${lamp}-${how}.png`);
    await page.screenshot(file);
    const said = page.complaints().filter((line) => !line.includes('404'));
    await page.close();
    return { ...readPng(file), late, said };
  };
  for (const backend of ['webgpu', 'webgl2']) {
    const { page, late } = await open(backend, 0, 'control');
    await page.close();
    const isSeen = late.some((one) => one === 'text');
    if (!isSeen) failed += 1;
    console.log(
      `${isSeen ? 'PASS' : 'FAIL'}  ${backend}: a text made too late is counted (${late.join(', ')})`,
    );
    for (const lamp of [0, 1]) {
      for (const how of ['hold', 'all']) {
        const [stands, whole] = await Promise.all([
          picture(backend, lamp, how),
          picture(backend, lamp, 'whole'),
        ]);
        let off = 0;
        let most = 0;
        const seen = new Set();
        for (let i = 0; i < whole.pixels.length; i += whole.channels) {
          const by = Math.max(
            ...[0, 1, 2].map((c) => Math.abs(whole.pixels[i + c] - stands.pixels[i + c])),
          );
          if (by > 1) off += 1;
          most = Math.max(most, by);
          seen.add((whole.pixels[i] << 16) | (whole.pixels[i + 1] << 8) | whole.pixels[i + 2]);
        }
        const said = [...stands.said, ...whole.said];
        const isRight =
          off < 40 && seen.size > 500 && (stands.late.length === 0 || isIntel) && said.length === 0;
        if (!isRight) failed += 1;
        console.log(
          `${isRight ? 'PASS' : 'FAIL'}  ${backend}, ${lamp ? 'a lamp that casts' : 'no lamp'}, ${how === 'all' ? 'all' : 'what is made anyway'}: ${off} pixels off by more than a step, ${most} at most, ${seen.size} colours, ${stands.late.length} left to make${stands.late.length > 0 ? ` (${stands.late.join(', ')})` : ''}${said.length > 0 ? ` | ${said.slice(0, 2).join(' | ')}` : ''}`,
        );
      }
    }
  }
} finally {
  await browser.close();
  rmSync(dir, { recursive: true, force: true });
}
console.log(failed === 0 ? 'all as they should be' : `${failed} wrong`);
process.exit(failed === 0 ? 0 : 1);
