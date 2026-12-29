/**
 * Is a surface written once the surface that was written twice, and the same one on both backends?
 *
 * `demo/dev/surfaceCode.ts` draws one rust from two texts by hand and from its GLSL alone, and another surface that has in it
 * what the two languages say differently. On WebGPU the first two are one picture to the pixel, or the translation is not
 * the hand's. Across the backends the floor is what the rust written by hand differs by, which is the instrument and not the
 * translation: what the translated ones differ by has to be no more than that and a little. And the plate between the scales
 * is green on both, where it would be red on one if `dFdy` pointed the way it does there by itself.
 *
 * Not a `*.test.mjs`: it needs a dev server and a real GPU. `surfaceGlsl.test.mjs` compiles the same without either.
 *
 *     npx vite demo/dev --port 5202 &
 *     node scripts/surface-glsl-check.mjs --base=http://localhost:5202 [--out=<folder>]
 */
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { launch, requireHardwareGpu } from '../packages/core/scripts/browser.mjs';
import { connect, sleep } from '../packages/core/scripts/cdp.mjs';
import { compare } from '../packages/core/scripts/frames.mjs';
import { readPng, rgbaOf } from '../packages/core/scripts/png.mjs';

const argOf = (name, fallback) =>
  process.argv.find((entry) => entry.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const base = argOf('base', 'http://localhost:5202').replace(/\/$/, '');
const out = argOf('out', mkdtempSync(path.join(tmpdir(), 'surface-glsl-')));
/* The picture without the line of words in its corner, which says another thing on each. */
const REGION = { x0: 0, y0: 0, x1: 1280, y1: 660 };
/* Both round a colour to a byte their own way: a step or two of it is nobody's difference. */
const TOLERANCE = 4;

let failed = 0;
const check = (what, right, said) => {
  if (!right) failed += 1;
  console.log(`${right ? 'PASS' : 'FAIL'}  ${what}: ${said}`);
};

const browser = await launch({ headless: true });
const pictures = {};
try {
  const client = await connect(browser.port, { timeoutMs: 60_000 });
  console.log(`renderer: ${await requireHardwareGpu(client)}`);
  for (const backend of ['webgpu', 'webgl2'])
    for (const text of ['both', 'one', 'words', 'names', 'names&seconds=5']) {
      const asked = text === 'both' ? '' : `&text=${text}`;
      const page = await client.page(`${base}/surfaceCode.html?backend=${backend}${asked}`);
      /* A driver that has not seen these shaders yet takes its time over them, and longer on a busy machine. */
      for (let i = 0; i < 400; i += 1) {
        if (await page.eval("document.querySelector('#stats')?.textContent !== ''")) break;
        await sleep(100);
      }
      await sleep(1500);
      const drawn = await page.eval("document.querySelector('#stats').textContent");
      check(`${backend} drew ${text}`, drawn.startsWith(backend), drawn);
      const loud = page.logs.filter((line) => /^(error|warning|exception)/.test(line));
      check('and said nothing', loud.length === 0, loud.join(' | ').slice(0, 600) || 'nothing');
      const file = path.join(out, `${text}-${backend}.png`);
      await page.screenshot(file);
      pictures[`${text}-${backend}`] = readPng(file);
    }
} finally {
  await browser.close();
}

const between = (a, b) =>
  compare(pictures[a], pictures[b], { region: REGION, tolerance: TOLERANCE });
const whole = REGION.x1 * REGION.y1;
const same = compare(pictures['both-webgpu'], pictures['one-webgpu'], {
  region: REGION,
  tolerance: 0,
});
check(
  'from one text it is the picture of two, on WebGPU',
  same.changed === 0,
  `${same.changed} pixels differ`,
);
/* And the same measure tells two surfaces apart, or nought of it above says nothing. */
const apart = between('both-webgpu', 'words-webgpu');
check('and another surface is another picture', apart.changed > 50_000, `${apart.changed} pixels`);
const floor = between('both-webgl2', 'both-webgpu');
/* A picture that is not there differs from every other everywhere, and then any difference would be within it. */
check(
  'the two backends draw the one written by hand alike',
  floor.changed < whole * 0.01,
  `${floor.changed} pixels of ${whole}`,
);
for (const text of ['one', 'words', 'names']) {
  const across = between(`${text}-webgl2`, `${text}-webgpu`);
  check(
    `${text} is one surface on both backends`,
    across.changed <= floor.changed + whole * 0.002,
    `${across.changed} pixels of ${whole} by more than ${TOLERANCE}, where the hand's differ by ${floor.changed}`,
  );
}
/** Where the band is that moves: the middle of its orange pixels on the ball, from the top. */
const bandOf = (image) => {
  const { rgba, width } = { ...image, ...rgbaOf(image) };
  let [sum, count] = [0, 0];
  for (let i = 0; i < rgba.length; i += 4)
    if (rgba[i] > 90 && rgba[i] > 1.8 * rgba[i + 2] && (i / 4) % width < width / 2) {
      sum += Math.floor(i / 4 / width);
      count += 1;
    }
  return count < 200 ? Number.NaN : sum / count;
};
for (const backend of ['webgpu', 'webgl2']) {
  const [before, after] = ['names', 'names&seconds=5'].map((one) =>
    bandOf(pictures[`${one}-${backend}`]),
  );
  check(
    `a surface moves with the renderer's time on ${backend}`,
    before - after > 30,
    `its band is ${(before - after).toFixed(0)} pixels higher five seconds later`,
  );
}
for (const backend of ['webgpu', 'webgl2']) {
  const image = pictures[`words-${backend}`];
  const { rgba: pixels } = rgbaOf(image);
  let [green, red] = [0, 0];
  for (let i = 0; i < pixels.length; i += 4) {
    const [r, g, b] = [pixels[i], pixels[i + 1], pixels[i + 2]];
    if (g > 60 && g > 2 * r && g > 1.6 * b) green += 1;
    if (r > 60 && r > 2.2 * g && r > 2.2 * b) red += 1;
  }
  check(`up is up on ${backend}`, green > 2000 && red < green / 50, `${green} green, ${red} red`);
}
console.log(failed === 0 ? 'one text is both' : `${failed} failed; see ${out}`);
process.exit(failed === 0 ? 0 : 1);
