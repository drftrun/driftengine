/**
 * Is a run of draws gathered into one the same picture as the draws? And are casters?
 *
 * `demo/dev/runs.ts` draws 375 boxes and posts in runs, under every state a run can carry: tints, a
 * two-sided material, a cutout, a depth layer, and a floor between two of them. With `apart=1` it draws
 * a mesh of nothing between each two, so no run forms and every object is a draw. The two must agree,
 * pixel for pixel, on both backends, and the draws each came to are read as well: two pictures that
 * agree because neither gathered anything would prove nothing.
 *
 * `demo/dev/casters.ts` is the same question of the shadows: boxes, posts, holed cards, reeds and glass,
 * cast into the sun's two layers and a lamp's cube, gathered by kind and each on its own.
 *
 * Not a `*.test.mjs`: it needs a dev server and a real GPU.
 *
 *     npx vite demo/dev --port 5202 &
 *     node scripts/runs-check.mjs --base=http://localhost:5202
 */
import { mkdirSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { launch, requireHardwareGpu } from '../packages/core/scripts/browser.mjs';
import { connect } from '../packages/core/scripts/cdp.mjs';
import { readPng } from '../packages/core/scripts/png.mjs';

const argOf = (name, fallback) =>
  process.argv.find((entry) => entry.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const base = argOf('base', 'http://localhost:5202').replace(/\/$/, '');
const out = argOf('out', mkdtempSync(path.join(tmpdir(), 'runs-')));
mkdirSync(out, { recursive: true });

const WIDTH = 1280;
const HEIGHT = 720;
/**
 * What a gathered frame may come to, and the least one apart does. The draws are five runs, the floor
 * and the last five boxes on their own. The casters are two kinds in the sun's still layer and two in
 * its moving one, the sixty reeds that cannot be gathered, and as many of a lamp's faces as a frame
 * bakes; the glass is counted with them.
 */
const PAGES = {
  runs: { extras: ['samples=1', 'samples=4'], gathered: 14, apart: 700 },
  casters: { extras: ['x=0'], gathered: 650, apart: 1200 },
};

const SAID = `document.getElementById('stats').textContent`;
let failed = 0;
const browser = await launch();
try {
  const client = await connect(browser.port);
  console.log(await requireHardwareGpu(client));
  const shoot = async (name, query) => {
    const page = await client.page(`${base}/${name}.html?${query}`, WIDTH, HEIGHT);
    /* Long enough for the instanced program, which no frame waits for. */
    await page.settled(`/frame [2-9]\\d\\d|^failed/.test(${SAID})`, { settleMs: 300 });
    const state = await page.eval(SAID);
    if (state.startsWith('failed')) throw new Error(`${query}: ${state}`);
    /* A page that has been told its lamps do not cast agrees with itself about nothing. */
    const said = page.complaints().filter((line) => !line.includes('asked for through'));
    if (said.length > 0) throw new Error(`${name}?${query}: ${said[0]}`);
    await page.eval(`document.getElementById('stats').style.display = 'none'`);
    await page.frames(2);
    const file = path.join(out, `${name}-${query.replaceAll(/[&=]/g, '-')}.png`);
    await page.screenshot(file);
    await page.close();
    return { picture: readPng(file), draws: Number(/(\d+) draws/.exec(state)?.[1] ?? Number.NaN) };
  };
  const only = argOf('only', '');
  for (const [name, { extras, gathered, apart: least }] of Object.entries(PAGES)) {
    if (only !== '' && only !== name) continue;
    for (const backend of ['webgpu', 'webgl2']) {
      /* Not with temporal antialiasing, whose picture is a matter of which frame was photographed: one
         build against itself differs by eight thousand pixels of the first page. */
      for (const extra of extras) {
        const query = `backend=${backend}&${extra}`;
        const together = await shoot(name, query);
        const apart = await shoot(name, `${query}&apart=1`);
        let changed = 0;
        let most = 0;
        let lit = 0;
        const { pixels, channels } = together.picture;
        for (let i = 0; i < WIDTH * HEIGHT; i++) {
          let delta = 0;
          for (let c = 0; c < 3; c++) {
            delta = Math.max(
              delta,
              Math.abs(pixels[i * channels + c] - apart.picture.pixels[i * channels + c]),
            );
          }
          if (delta > 0) changed++;
          most = Math.max(most, delta);
          if (pixels[i * channels] > 40) lit++;
        }
        const ok =
          changed === 0 && together.draws <= gathered && apart.draws > least && lit > 100_000;
        if (!ok) failed++;
        console.log(
          `${ok ? 'PASS' : 'FAIL'}  ${name}, ${backend}, ${extra}: ${changed} pixels apart by ` +
            `at most ${most}; ${together.draws} draws gathered, ${apart.draws} apart`,
        );
      }
    }
  }
} finally {
  await browser.close();
}
console.log(failed === 0 ? 'a run is the draws it was made of' : `${failed} failed; see ${out}`);
process.exit(failed === 0 ? 0 : 1);
