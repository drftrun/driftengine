/**
 * Does a particle hide what it is asked to and add what it is asked to, in one draw?
 *
 * `particleCover.html` lays flat cards of one colour over a background of one colour, and every pixel read here is held to a sum done
 * by hand: what is added plus what is left of what is behind. An ordinary picture at a cover of 1 has to be the alpha blend, at 0 the
 * additive one, and between them a share; an image multiplied already has to glow where it has no alpha and hide where it is whole;
 * and in fog what covers has to take the haze's colour while what is added only fades. Three times over: as numbers, graded pass by
 * pass, and graded once at the end.
 *
 * **What is held to nothing outside itself** is a spark's own light, which has a flicker in it: at a cover of 0 it is held to the
 * additive spark beside it. What a spark hides is worked out, with a black one.
 *
 * It needs a dev server and a real GPU, so it is run by hand:
 *
 *     npx vite demo/dev --port 5751 &
 *     node scripts/particle-cover-check.mjs --base=http://localhost:5751
 */
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { launch, requireHardwareGpu } from '../packages/core/scripts/browser.mjs';
import { connect } from '../packages/core/scripts/cdp.mjs';
import { readPng } from '../packages/core/scripts/png.mjs';

const base = (
  process.argv.find((one) => one.startsWith('--base='))?.slice(7) ?? 'http://localhost:5751'
).replace(/\/$/, '');

const encode = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
const same = (v) => v;
/* What a pass writes, what is behind it as it was cleared, and what the frame does at the end. */
const MODES = [
  ['as numbers', 'transform=none', same, same],
  ['graded pass by pass', 'transform=srgb', encode, same],
  ['graded at the end', 'transform=srgb&hdr=1', same, encode],
];
const BEHIND = [0.2, 0.4, 0.6];
const HAZE = [0.5, 0.6, 0.7];
/* The pictures as they were uploaded, in 255ths. */
const PICTURE = [204, 102, 51].map((v) => v / 255);
const OPACITY = 128 / 255;
const EDGE = [102, 51, 26].map((v) => v / 255);
const COLOUR = [0.8, 0.4, 0.2];

/** Every card by name: what it adds, as the pass writes it, and how much of what is behind it hides. */
function cards(pass, fogOf) {
  const at = (colour, opacity) => colour.map((v) => pass(v) * opacity);
  /* A colour in the haze, which lends its own by as much as the thing hides. */
  const hazed = (name, colour, hides) =>
    colour.map((v, c) => v * (1 - fogOf(name)) + HAZE[c] * fogOf(name) * hides);
  const a = OPACITY;
  return {
    alpha: [at(PICTURE, a), a],
    'cover 1': [at(PICTURE, a), a],
    'cover 0': [at(PICTURE, a), 0],
    additive: [at(PICTURE, a), 0],
    'cover 0.5': [at(PICTURE, a * 0.5), a * 0.25],
    edge: [at(EDGE, 1), 0],
    core: [at(PICTURE, 1), 1],
    /* What an alpha blend draws of the same flame before it was multiplied. */
    half: [
      at(
        EDGE.map((v) => v / a),
        a,
      ),
      a,
    ],
    'a quarter old': [at(PICTURE, a), a * 0.25],
    'fog alpha': [at(hazed('fog alpha', PICTURE, 1), a), a],
    'fog cover 1': [at(hazed('fog cover 1', PICTURE, 1), a), a],
    'fog cover 0.5': [at(hazed('fog cover 0.5', PICTURE, 0.5), a), a * 0.5],
    'fog edge': [at(hazed('fog edge', EDGE, 0), 1), 0],
    'fog core': [at(hazed('fog core', PICTURE, 1), 1), 1],
    mote: [at(COLOUR, 0.5), 0.25],
    smoke: [at(COLOUR, 0.5), 0.25],
    'fog smoke': [at(hazed('fog smoke', COLOUR, 0.5), 0.5), 0.25],
    'dark spark': [[0, 0, 0], 0.5],
    /* A particle's own, in a batch that says otherwise; and one in a blend that has none. */
    'own 0': [at(PICTURE, a * 0.5), 0],
    'own 1': [at(hazed('own 1', PICTURE, 1), a), a],
    'own in alpha': [at(PICTURE, a), a],
  };
}

const dir = mkdtempSync(path.join(tmpdir(), 'particle-cover-'));
const browser = await launch();
let failed = 0;
let read = 0;
try {
  const client = await connect(browser.port, { timeoutMs: 60_000 });
  console.log(await requireHardwareGpu(client));
  const judge = async (backend, [mode, query, pass, end]) => {
    const page = await client.page(
      `${base}/particleCover.html?${query}&backend=${backend}`,
      1280,
      720,
    );
    await page.settled('globalThis.drawnFor', { settleMs: 300 });
    if ((await page.eval('globalThis.drawnFor')) !== backend)
      throw new Error(`${backend}: drawn with another backend`);
    const cells = JSON.parse(await page.eval('JSON.stringify(globalThis.cells)'));
    const file = path.join(dir, `${backend}-${mode}.png`.replaceAll(' ', '-'));
    await page.screenshot(file);
    const complaints = page.complaints().filter((line) => !line.includes('404'));
    await page.close();
    const { width, height, channels, pixels } = readPng(file);
    const pixel = (name) => {
      const [x, y] = cells[name];
      const from = (Math.floor(y * height) * width + Math.floor(x * width)) * channels;
      return [...pixels.slice(from, from + 3)];
    };
    const wrong = [...complaints.slice(0, 2)];
    const hold = (name, want, apart = 1) => {
      const got = pixel(name);
      read += 1;
      if (got.some((value, c) => Math.abs(value - want[c]) > apart + 0.5))
        wrong.push(`${name} ${got.join(',')} not ${want.map((v) => v.toFixed(1)).join(',')}`);
    };
    /* A tenth lost a metre, and the cards are on a plane five metres off. */
    const fogOf = (name) => Math.hypot(cells[name][2], cells[name][3], 5) / 10;
    const over = ([adds, hides], behind = BEHIND) =>
      behind.map((v, c) => 255 * Math.min(1, end(Math.min(1, adds[c] + pass(v) * (1 - hides)))));
    for (const [name, card] of Object.entries(cards(pass, fogOf))) hold(name, over(card));
    /* The haze before a dark spark, which hides half of what is behind it: half its colour, thinned as it is. */
    const dark = HAZE.map((v) => pass(v * fogOf('fog dark spark')) * 0.5);
    hold('fog dark spark', over([dark, 0.5]));
    /* A tenth of a metre before a wall, with an edge two tenths deep: half of it is there. */
    const wall = [0.3, 0.3, 0.3];
    hold('wall', over([[0, 0, 0], 0], wall));
    hold('soft', over([PICTURE.map((v) => pass(v) * 0.5), 0.5], wall));
    /* A spark that hides nothing is the additive one, to the level its own place among the pixels moves it. */
    hold('spark', pixel('spark additive'));
    hold('fog spark', pixel('fog spark additive'));
    if (pixel('spark').every((v, c) => Math.abs(v - over([[0, 0, 0], 0])[c]) < 3))
      wrong.push('the spark shows nothing, so nothing was compared');
    if (wrong.length > 0) failed += 1;
    console.log(`${wrong.length === 0 ? 'PASS' : 'FAIL'}  ${backend}, ${mode}`);
    for (const line of wrong) console.log(`      ${line}`);
  };
  for (const backend of ['webgpu', 'webgl2'])
    await Promise.all(MODES.map((mode) => judge(backend, mode)));
} finally {
  await browser.close();
  rmSync(dir, { recursive: true, force: true });
}
console.log(`${read} pixels read; ${failed === 0 ? 'all as they should be' : `${failed} wrong`}`);
process.exit(failed === 0 && read > 0 ? 0 : 1);
