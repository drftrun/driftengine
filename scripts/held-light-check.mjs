/**
 * Do a few texels that are not light stay a few texels?
 *
 * `demo/dev/heldLight.ts` writes four into a lit frame, two behind a frosted pane and two beside it,
 * and turns on one pass that averages at a time. Each capture is compared with the same frame without
 * them, and what is measured is **the widest run of changed pixels**: a texel and its halo, or the
 * blocks and squares a NaN becomes where nothing holds it.
 *
 * **The control is `bad=none` against itself**, which has to be zero or nothing below means anything.
 * Perturb it by making `heldLight` return `c`: every `nan` row fails, by hundreds of pixels.
 *
 * Not a `*.test.mjs`: it needs a dev server and a real GPU, like every device check here.
 *
 *     npx vite demo/dev --port 5202 &
 *     node scripts/held-light-check.mjs --base=http://localhost:5202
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
const out = argOf('out', mkdtempSync(path.join(tmpdir(), 'heldlight-')));

mkdirSync(out, { recursive: true });

/** How far a channel may move before a pixel counts, of 255: past it an eye can find the place. */
const DELTA = 12;
/**
 * The most pixels a bad texel may change, across or down. A texel held to the ceiling is a highlight,
 * and the bloom gives a highlight a halo: these two are the width of that halo, not of the texel.
 */
const WIDEST = { nan: 12, negative: 12, inf: 90, huge: 90 };

/** A history filled and an exposure settled, and the page stops there: an average is another picture a frame later. */
const FRAMES = 64;

const PASSES = {
  'bloom and a frosted pane': '',
  'temporal antialiasing': '&taa=1',
  'depth of field': '&dof=0.02',
  'auto exposure': '&expose=1',
  reconstruction: '&recon=1.5',
};

/** The widest horizontal or vertical extent of any one connected patch of changed pixels. */
function widest(a, b) {
  const { width, height, channels } = a;
  const changed = new Uint8Array(width * height);
  let count = 0;
  for (let i = 0; i < changed.length; i++) {
    for (let k = 0; k < 3; k++) {
      if (Math.abs(a.pixels[i * channels + k] - b.pixels[i * b.channels + k]) > DELTA) {
        changed[i] = 1;
        count++;
        break;
      }
    }
  }
  let most = 0;
  const stack = [];
  for (let i = 0; i < changed.length; i++) {
    if (changed[i] !== 1) continue;
    let [x0, x1, y0, y1] = [width, 0, height, 0];
    stack.push(i);
    changed[i] = 2;
    while (stack.length > 0) {
      const at = stack.pop();
      const x = at % width;
      const y = (at - x) / width;
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
        const next = ny * width + nx;
        if (changed[next] === 1) {
          changed[next] = 2;
          stack.push(next);
        }
      }
    }
    most = Math.max(most, x1 - x0 + 1, y1 - y0 + 1);
  }
  return { most, count };
}

/** The most the two backends' controls may differ at any pixel, of 255: what their rounding comes to. */
const BACKENDS_APART = 6;

/** The largest difference in any channel between two pictures, the page's own edge of a pane aside. */
function farthest(a, b) {
  const { width, height } = a;
  let most = 0;
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const at = y * width + x;
      for (let k = 0; k < 3; k++) {
        const here = a.pixels[at * a.channels + k];
        /* The nearest of the neighbours', so an edge half a pixel over is not a difference. */
        let near = 255;
        for (const step of [0, -1, 1, -width, width]) {
          near = Math.min(near, Math.abs(here - b.pixels[(at + step) * b.channels + k]));
        }
        most = Math.max(most, near);
      }
    }
  }
  return most;
}

const controls = {};
let failed = 0;
/* `--angle=gl` runs WebGL2 on the driver's own OpenGL, which is what a Linux desktop's Chrome does. */
const angle = argOf('angle', null);
const browser = await launch(angle === null ? {} : { flags: [`--use-angle=${angle}`] });
try {
  const client = await connect(browser.port);
  console.log(await requireHardwareGpu(client));
  const shoot = async (query, name) => {
    const page = await client.page(`${base}/heldLight.html?${query}&frames=${FRAMES}`, 960, 600);
    const said = `document.getElementById('stats').textContent`;
    await page.settled(`/frame ${FRAMES}$|^failed/.test(${said})`, { settleMs: 400 });
    const state = await page.eval(said);
    if (state.startsWith('failed')) throw new Error(`${query}: ${state}`);
    await page.eval(`document.getElementById('stats').style.display = 'none'`);
    await page.frames(2);
    const file = path.join(out, `${name}.png`);
    await page.screenshot(file);
    /* A draw the driver refused draws nothing, the same nothing every time: no two captures differ. */
    for (const line of page.complaints()) {
      if (!/GL_INVALID|GL ERROR|WebGL: |WebGPU|validation|Error:/i.test(line)) continue;
      failed++;
      console.log(`FAIL  ${query}: ${line.slice(0, 200)}`);
      break;
    }
    await page.close();
    return readPng(file);
  };
  for (const backend of ['webgpu', 'webgl2']) {
    for (const [pass, extra] of Object.entries(PASSES)) {
      if (backend === 'webgl2' && extra.includes('recon')) continue;
      const tag = `${backend}-${pass.replaceAll(' ', '-')}`;
      const query = (bad) => `backend=${backend}&bad=${bad}${extra}`;
      const control = await shoot(query('none'), `${tag}-none`);
      /* Against the other backend and not only against itself: a pane drawn wrong is drawn wrong alike
         with a bad texel and without, and a nearly black one passed every comparison below. */
      controls[pass] ??= control;
      const apart = farthest(controls[pass], control);
      if (apart > BACKENDS_APART) {
        failed++;
        console.log(
          `FAIL  ${backend}, ${pass}: the control is ${apart} of 255 from the other backend's`,
        );
      }
      const again = widest(control, await shoot(query('none'), `${tag}-again`));
      if (again.count > 0) {
        failed++;
        console.log(`FAIL  ${backend}, ${pass}: the control differs from itself by ${again.count}`);
      }
      for (const [bad, limit] of Object.entries(WIDEST)) {
        const { most, count } = widest(control, await shoot(query(bad), `${tag}-${bad}`));
        const ok = most <= limit;
        if (!ok) failed++;
        console.log(
          `${ok ? 'PASS' : 'FAIL'}  ${backend}, ${pass}, ${bad}: ${count} pixels, the widest patch ` +
            `${most} (limit ${limit})`,
        );
      }
    }
  }
} finally {
  await browser.close();
}
console.log(failed === 0 ? 'every bad texel stayed where it was' : `${failed} failed; see ${out}`);
process.exit(failed === 0 ? 0 : 1);
