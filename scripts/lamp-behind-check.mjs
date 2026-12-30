/**
 * Does a strong lamp shine through somebody it stands behind, and is the floor round them even all the same?
 *
 * `demo/dev/lampBehind.ts` stands somebody eleven metres before a lamp. The inside of the arm that the trunk shades has to be dark, the floor that nothing is over has to be what it is with a lamp
 * that casts no shadow at all, and so has a back with nothing between it and the lamp. A limit on how far off the map may be that is the same everywhere fails one or the other: twelve centimetres
 * draws a grid on the floor, and with none three quarters of the light on that arm is there still.
 * A fifth of it is there with the strictest limit there can be: the lamp does reach the arm's top and its hand.
 *
 *     npx vite demo/dev --port 5741 &
 *     node scripts/lamp-behind-check.mjs --base=http://localhost:5741
 */
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { launch, requireHardwareGpu } from '../packages/core/scripts/browser.mjs';
import { connect } from '../packages/core/scripts/cdp.mjs';
import { readPng, rgbaOf } from '../packages/core/scripts/png.mjs';

const argOf = (name, fallback) =>
  process.argv.find((one) => one.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const base = argOf('base', 'http://localhost:5741').replace(/\/$/, '');
const out = argOf('out', mkdtempSync(path.join(tmpdir(), 'lamp-behind-')));
const [WIDTH, HEIGHT] = [640, 480];
/** The arm in the shadow over the floor's end, the floor to the right of the shadow, and the back. */
const ARM = { x0: 380, x1: 425, y0: 100, y1: 180 };
const FLOOR = { x0: 330, x1: 640, y0: 180, y1: 480 };
const BACK = { x0: 270, x1: 375, y0: 60, y1: 330 };

const browser = await launch();
let failed = 0;
try {
  const client = await connect(browser.port, { timeoutMs: 60_000 });
  console.log(await requireHardwareGpu(client));
  const picture = async (backend, asked) => {
    const page = await client.page(
      `${base}/lampBehind.html?backend=${backend}&${asked}`,
      WIDTH,
      HEIGHT,
    );
    await page.settled('globalThis.drawnFor', { settleMs: 200 });
    const file = path.join(out, `${backend}-${asked.replace(/[&=]/g, '_')}.png`);
    await page.screenshot(file);
    const said = page.complaints();
    if (said.length > 0) throw new Error(said.join('\n'));
    const { rgba } = rgbaOf(readPng(file));
    return ({ x0, x1, y0, y1 }) => {
      const list = [];
      for (let y = y0; y < y1; y += 1)
        for (let x = x0; x < x1; x += 1) list.push(rgba[(y * WIDTH + x) * 4]);
      return list;
    };
  };
  const tell = (ok, says) => {
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${says}`);
    if (!ok) failed += 1;
  };
  for (const backend of ['webgl2', 'webgpu']) {
    /* What is over the little that comes from everywhere. */
    const lit = (list) => list.reduce((sum, one) => sum + Math.max(0, one - 14), 0);
    const [shaded, open] = [
      await picture(backend, 'eye=front'),
      await picture(backend, 'eye=front&shadow=0'),
    ];
    const share = lit(shaded(ARM)) / lit(open(ARM));
    tell(
      share < 0.45,
      `${backend}: ${(share * 100).toFixed(0)}% of the lamp's light is on the arm in the shadow, and may be 45%`,
    );
    for (const [name, eye, where] of [
      ['the floor with nothing over it', 'eye=floor', FLOOR],
      ['a back with the lamp right behind it', 'eye=lamp&side=0', BACK],
      ['the same of skin', 'eye=lamp&side=0&skin=1', BACK],
    ]) {
      const [with_, without] = [
        (await picture(backend, eye))(where),
        (await picture(backend, `${eye}&shadow=0`))(where),
      ];
      const darker = with_.filter((one, i) => without[i] - one > 6).length;
      tell(
        darker < with_.length / 500,
        `${backend}: ${darker} of ${with_.length} pixels of ${name} are darker than with no shadow at all`,
      );
    }
  }
} finally {
  await browser.close();
}
process.exit(failed === 0 ? 0 : 1);
