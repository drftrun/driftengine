/**
 * Is a liquid what it is said to be, from over it, from under it and on what it has left?
 *
 * - **under water** (`underwater.html`): both backends draw one picture, looking level, up, down and with the surface across the
 *   lens, and from over it, still and rough; a beam under it is seen from over it; an eye in a trough is in the air, and a post under a crest in the water; and what stands over the water hides the sun in
 *   it, which the same place shows where nothing stands there
 * - **what it leaves** (`waterline.html`, a pool that is drained): its walls are darker than those of a pool that dries at once and
 *   no brighter anywhere, and paint leaves red
 * - **from inside**: a wall is seen in water, and nothing at all in tar
 *
 * It needs a dev server and a real GPU, so it is run by hand:
 *
 *     npx vite demo/dev --port 5741 &
 *     node scripts/liquid-check.mjs --base=http://localhost:5741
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
const VIEWS = {
  level: '',
  up: 'pitch=55',
  down: 'pitch=-35',
  across: 'depth=0',
  'just over it': 'depth=-0.06',
  'a rough sea, one way': 'depth=-2.2&agitation=2.2&beam=0&turn=90',
  'a rough sea, the other': 'depth=-2.2&agitation=2.2&beam=0&turn=180',
};
const POOL =
  'waterline.html?scene=pond&ticks=420&warm=300&cam=2.6,1.7,4.6,-0.3,-0.4,-1.6&drain=0.35,1';
const IN = 'waterline.html?scene=pond&ticks=120&warm=60&cam=1.6,-0.7,3,0,-0.5,-1';
const water = (what) => `&water=${encodeURIComponent(JSON.stringify(what))}`;
const RED = { liquid: 'paint', clarity: 0.25, deep: '#c01818', shallow: '#e02020' };

const dir = mkdtempSync(path.join(tmpdir(), 'liquid-'));
const browser = await launch();
let failed = 0;
const say = (ok, what) => {
  if (!ok) failed += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${what}`);
};
try {
  const client = await connect(browser.port, { timeoutMs: 60_000 });
  console.log(await requireHardwareGpu(client));
  let count = 0;
  const picture = async (url, backend = 'webgpu') => {
    const page = await client.page(`${base}/${url}&backend=${backend}`, 960, 540);
    await page.settled('Boolean(globalThis.held)', { settleMs: 300 });
    const file = path.join(dir, `${(count += 1)}.png`);
    await page.screenshot(file);
    await page.close();
    return readPng(file);
  };
  /** The three colours of a pixel, by its number. */
  const at = (one, i) => [0, 1, 2].map((c) => one.pixels[i * one.channels + c]);
  const light = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const mean = (one) => {
    let sum = 0;
    const all = one.width * one.height;
    for (let i = 0; i < all; i += 1) sum += light(at(one, i));
    return sum / all;
  };
  /** The share of two pictures, in hundredths, where `is` says so of their two pixels. The page's own line of text is left out. */
  const share = (a, b, is) => {
    let found = 0;
    const all = a.width * (a.height - 40);
    for (let i = a.width * 40; i < all; i += 1) if (is(at(a, i), at(b, i))) found += 1;
    return (found / all) * 100;
  };
  const apart = (a, b) => Math.max(...a.map((value, c) => Math.abs(value - b[c]))) > 8;

  await Promise.all(
    Object.entries(VIEWS).map(async ([name, view]) => {
      const [one, other] = await Promise.all([
        picture(`underwater.html?${view}`),
        picture(`underwater.html?${view}`, 'webgl2'),
      ]);
      const differs = share(one, other, apart);
      say(differs < 0.5, `${name}: the backends differ in ${differs.toFixed(2)} %`);
    }),
  );
  /* By itself, because two pictures without it agree: the sheet once kept it from being drawn on WebGL2, and an allowance hid that. */
  for (const backend of ['webgpu', 'webgl2']) {
    const [lit, unlit] = await Promise.all([
      picture('underwater.html?depth=-0.06', backend),
      picture('underwater.html?depth=-0.06&beam=0', backend),
    ]);
    const beam = share(lit, unlit, apart);
    say(
      beam > 1,
      `a beam under the water is ${beam.toFixed(2)} % of the picture from over it, ${backend}`,
    );
  }
  /* A trough passes over an eye a hand under the still level: it is in the air, and the sky is as with no water said at all. */
  for (const backend of ['webgpu', 'webgl2']) {
    const [trough, dry, under] = await Promise.all([
      picture('underwater.html?depth=0.06&pier=0&beam=0', backend),
      picture('underwater.html?depth=0.06&pier=0&beam=0&w={"surfaceY":-50}', backend),
      picture('underwater.html?depth=0.6&pier=0&beam=0', backend),
    ]);
    /* The upper third, where there is nothing but sky. */
    const sky = (one) => {
      let sum = 0;
      const all = one.width * Math.floor(one.height / 3);
      for (let i = 0; i < all; i += 1) sum += at(one, i)[0];
      return sum / all;
    };
    say(
      Math.abs(sky(trough) - sky(dry)) < 3 && sky(dry) - sky(under) > 30,
      `red in the sky from a trough ${sky(trough).toFixed(0)}, with no water ${sky(dry).toFixed(0)}, under water ${sky(under).toFixed(0)}, ${backend}`,
    );
  }
  /*
   * A post goes up through the level of the water over the eye and is still under a wave: it is of one colour on both sides of that
   * level, which the sheet that covers its top is well above. In air over the line it was a third brighter, and redder.
   */
  for (const backend of ['webgpu', 'webgl2']) {
    const post = await picture('underwater.html?depth=0.35&pier=0&beam=0', backend);
    const row = (y) => {
      const sum = [0, 0, 0];
      for (let x = 135; x < 205; x += 1)
        at(post, Math.round(y * post.height) * post.width + x).forEach(
          (v, c) => (sum[c] += v / 70),
        );
      return sum;
    };
    /* The horizon is the middle of the picture. */
    const [over, under] = [row(0.46), row(0.54)];
    const most = Math.max(...over.map((v, c) => Math.abs(v - under[c])));
    say(most < 8, `a post under a wave is of one colour to ${most.toFixed(1)} of 255, ${backend}`);
  }
  const [open, boards] = await Promise.all([
    picture('underwater.html?pitch=55&pier=0'),
    picture('underwater.html?pitch=55'),
  ]);
  let sun = 0;
  for (let i = 0; i < open.width * open.height; i += 1)
    if (light(at(open, i)) > light(at(open, sun))) sun = i;
  const [bare, hidden] = [light(at(open, sun)), light(at(boards, sun))];
  say(
    bare > 200 && hidden < bare * 0.75,
    `the sun is ${bare.toFixed(0)}, behind a board ${hidden.toFixed(0)}`,
  );

  const [quick, wet, red] = await Promise.all([
    picture(`${POOL}${water({ dries: 0 })}`),
    picture(`${POOL}${water({ dries: 30 })}`),
    picture(`${POOL}${water(RED)}`),
  ]);
  /* Under the sky alone, which clouds that are still being made may change. */
  const lower = (test) => share(quick, wet, test);
  const darker = lower((a, b) => light(a) - light(b) > 10 && light(a) < 190);
  say(darker > 2, `a drained pool's walls are darker in ${darker.toFixed(2)} % of the picture`);
  const painted = share(red, red, ([r, g, b]) => r > 120 && r > 2.5 * g && r > 2.5 * b);
  say(painted > 25, `paint is red in ${painted.toFixed(1)} %, its walls among it`);

  const [clear, tar] = await Promise.all([
    picture(`${IN}${water({ liquid: 'water' })}`),
    picture(`${IN}${water({ liquid: 'tar' })}`),
  ]);
  say(
    mean(clear) > 30 && mean(tar) < 3,
    `from inside, water is ${mean(clear).toFixed(0)} bright and tar ${mean(tar).toFixed(1)}`,
  );
} finally {
  await browser.close();
  rmSync(dir, { recursive: true, force: true });
}
process.exit(failed === 0 ? 0 : 1);
