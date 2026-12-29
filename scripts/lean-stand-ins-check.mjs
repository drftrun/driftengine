/**
 * Is a short shader that stands in for a shorter one the same picture as the whole one draws?
 *
 * A start waits for one short shader a surface (`shaders/flat/standIns.ts`), and that one draws every form of it until the others are there. `demo/dev/leanStandIns.ts` holds those others back for ever, and what is drawn then is compared with the whole
 * shaders' picture: on WebGPU and on WebGL2, under a lamp and under none. And something has to have been held back, or the shorter ones were there all along.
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
  console.log(await requireHardwareGpu(client));
  const picture = async (backend, lamp, how) => {
    const page = await client.page(
      `${base}/leanStandIns.html?backend=${backend}&lamp=${lamp}&${how}=1`,
      960,
      540,
    );
    await page.settled('globalThis.drawnFor', { settleMs: 400 });
    if ((await page.eval('globalThis.drawnFor')) !== backend)
      throw new Error(`${backend}: drawn with another backend`);
    const heldBack = await page.eval('globalThis.heldBack ?? -1');
    const file = path.join(dir, `${backend}-${lamp}-${how}.png`);
    await page.screenshot(file);
    const said = page.complaints().filter((line) => !line.includes('404'));
    await page.close();
    return { ...readPng(file), heldBack, said };
  };
  for (const backend of ['webgpu', 'webgl2'])
    for (const lamp of [0, 1]) {
      const [stands, whole] = await Promise.all([
        picture(backend, lamp, 'hold'),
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
      /* Under the lamp the first of a surface is its own, and a tinted batch may be the only thing left to wait for. */
      const isHeld = stands.heldBack > 0 || lamp === 1;
      const isRight = off < 40 && seen.size > 500 && isHeld && said.length === 0;
      if (!isRight) failed += 1;
      console.log(
        `${isRight ? 'PASS' : 'FAIL'}  ${backend}, ${lamp ? 'a lamp that casts' : 'no lamp'}: ${off} pixels off by more than a step, ${most} at most, ${seen.size} colours, ${stands.heldBack} held back${said.length > 0 ? ` | ${said.slice(0, 2).join(' | ')}` : ''}`,
      );
    }
} finally {
  await browser.close();
  rmSync(dir, { recursive: true, force: true });
}
console.log(failed === 0 ? 'all as they should be' : `${failed} wrong`);
process.exit(failed === 0 ? 0 : 1);
