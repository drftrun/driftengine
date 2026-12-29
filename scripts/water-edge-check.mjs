/**
 * Does water's edge lie on things where they are, and nowhere else?
 *
 * Each claim is read off two held frames of one scene that differ in `edge` alone, at places of the world put on the screen by
 * the page's own camera, on both backends:
 *
 * - **A wall is wet by its height over the water and not by where it is on the screen**: the same four places of one wall, from
 *   an eye half a metre over the water and from one four metres over it, are darkened alike, and a metre up it is dry.
 * - **The edge is at the waterline**: on a shore seen from above, the water three metres out is as it was.
 * - **A thing under the water has no edge**: nothing changes over a slope that stops a hand under the surface, whose plane
 *   comes up through it if it is only followed on.
 * - **A bed in shallow water is as clear as it is shallow**: of slabs that each lean their own way, those at one depth show
 *   alike, whichever way they lean.
 * - **A hull is dry inside**: its floor and its planks from within, with the sea outside above them.
 * - **The two backends draw one edge**: as many pixels changed, within a tenth.
 * - **And nothing is refused**: the console of every page is quiet.
 *
 * Checked by breaking each: thinning the water by its depth however far off the edge is failed the shore, leaving out the
 * question whether a thing stands at its waterline failed the slope, and letting every face near a hull be wet failed the hull.
 *
 * It needs a dev server and a real GPU, so it is run by hand:
 *
 *     npx vite demo/dev --port 5741 &
 *     node scripts/water-edge-check.mjs --base=http://localhost:5741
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
const [WIDTH, HEIGHT] = [1280, 720];
const dir = mkdtempSync(path.join(tmpdir(), 'water-edge-'));

const browser = await launch();
const client = await connect(browser.port, { timeoutMs: 60_000 });
console.log(await requireHardwareGpu(client));

let failed = 0;
const said = [];
function check(name, ok, detail) {
  if (!ok) failed += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}: ${detail}`);
}

/**
 * One scene with and without its edge: how much light each of the `places` keeps, how many pixels changed in all, and how
 * many of them inside `within`, the box on the screen that two places of the world are the corners of.
 */
async function pair(backend, query, places = [], within = []) {
  const pictures = {};
  let at = [];
  for (const edge of ['off', 'full']) {
    const url = `${base}/waterline.html?backend=${backend}&${query}&edge=${edge}&q={"bloom":0}`;
    const page = await client.page(url, WIDTH, HEIGHT);
    await page.settled('globalThis.held', { settleMs: 300 });
    if ((await page.eval('held')) !== backend) throw new Error(`the page did not get ${backend}`);
    const file = path.join(dir, `${edge}.png`);
    await page.screenshot(file);
    pictures[edge] = readPng(file);
    const all = JSON.stringify([...places, ...within]);
    at = await page.eval(`(${all}).map(([x, y, z]) => view.project(x, y, z))`);
    said.push(...page.complaints());
    await page.close();
  }
  const light = (picture, x, y) => {
    let sum = 0;
    for (let j = -1; j <= 1; j += 1)
      for (let i = -1; i <= 1; i += 1) {
        const k = ((Math.round(y) + j) * picture.width + Math.round(x) + i) * picture.channels;
        sum += picture.pixels[k] + picture.pixels[k + 1] + picture.pixels[k + 2];
      }
    return sum;
  };
  /* How much of its light each place keeps, 1 where nothing happened to it. */
  const kept = at
    .slice(0, places.length)
    .map(([x, y]) => light(pictures.full, x, y) / light(pictures.off, x, y));
  const [a = [0, 0], b = [0, 0]] = at.slice(places.length);
  let changed = 0;
  /* Two levels a channel, which is nothing anybody sees and more than two frames of one state differ by. */
  let touched = 0;
  let inside = 0;
  let asked = 0;
  const { off, full } = pictures;
  for (let y = 0; y < off.height; y += 1)
    for (let x = 0; x < off.width; x += 1) {
      const k = (y * off.width + x) * off.channels;
      const boxed = (x - a[0]) * (x - b[0]) < 0 && (y - a[1]) * (y - b[1]) < 0;
      if (boxed) asked += 1;
      const moved =
        Math.abs(off.pixels[k] - full.pixels[k]) +
        Math.abs(off.pixels[k + 1] - full.pixels[k + 1]) +
        Math.abs(off.pixels[k + 2] - full.pixels[k + 2]);
      if (moved > 6) touched += 1;
      if (moved > 6 && boxed) inside += 1;
      if (moved > 24) changed += 1;
    }
  return { kept, changed, touched, inside, asked };
}

const say = (kept) => kept.map((one) => one.toFixed(2)).join(' ');
const along = (of) => [0.2, 0.6, 1, 1.4].map(of);
const counts = {};
for (const backend of ['webgpu', 'webgl2']) {
  counts[backend] = [];
  /* The back wall's face is at z = -5.7, over still water at 0. */
  const places = [...along((x) => [x, 0.04, -5.7]), ...along((x) => [x, 1, -5.7])];
  const low = await pair(backend, 'scene=pond&cam=0.8,0.5,-1,0.8,0.2,-5.7', places);
  const high = await pair(backend, 'scene=pond&cam=0.8,4,-2,0.8,0,-5.7', places);
  const [wet, again] = [low.kept.slice(0, 4), high.kept.slice(0, 4)];
  const apart = Math.max(...wet.map((one, i) => Math.abs(one - again[i])));
  check(
    `${backend}: the wall is wet at its foot, alike from low and from high`,
    Math.max(...wet, ...again) < 0.85 && apart < 0.12,
    `${say(wet)} and ${say(again)}`,
  );
  const dry = [...low.kept.slice(4), ...high.kept.slice(4)];
  check(
    `${backend}: and dry a metre up`,
    dry.every((one) => Math.abs(one - 1) < 0.02),
    say(dry),
  );

  const shore = await pair(
    backend,
    'scene=beach&cam=0,9,1,0,-0.4,-0.5',
    [],
    [
      [-1.8, -0.2, -1.4],
      [1.8, -0.2, -3],
    ],
  );
  check(
    `${backend}: the water three metres out from a shore is as it was`,
    shore.inside === 0 && shore.asked > 20_000 && shore.changed > 2000,
    `${shore.inside} of ${shore.asked} pixels of it changed, and ${shore.changed} in all`,
  );

  const sunk = await pair(backend, 'scene=sunk');
  check(
    `${backend}: a slope that stops short of the surface has no edge`,
    /* A few along its own top edge by two levels, on one backend: broken, it is twenty thousand. */
    sunk.touched < 60,
    `${sunk.touched} pixels changed`,
  );

  /* The middle of each slab the page lays under the water, and how deep it lies: `lumpy` in demo/dev/waterline.ts. */
  const slabs = Array.from({ length: 12 * 12 }, (_, i) => ({
    row: Math.floor(i / 12),
    x: ((i % 12) - 5.5) * 0.4,
    deep: 0.06 + 0.07 * (((i + 3) * 7 * 0.6180339887) % 1),
  })).filter(({ row }) => row > 3 && row < 10);
  const bed = await pair(
    backend,
    'scene=lumpy',
    slabs.map(({ row, x, deep }) => [x, -deep, (row - 5.5) * 0.4]),
  );
  const shown = slabs.map(({ deep }, i) => [deep, bed.kept[i]]).sort(([a], [b]) => a - b);
  /* Each against the middle one of the nine about its own depth, which one slab that differs does not move. */
  const odd = shown.slice(4, -4).map(([, one], i) => {
    const about = shown
      .slice(i, i + 9)
      .map(([, light]) => light)
      .sort((a, b) => a - b);
    return Math.abs(one - about[4]);
  });
  const [clear, dark] = [shown[4][1], shown.at(-5)[1]];
  check(
    `${backend}: a bed shows by how deep it lies and not by how it leans`,
    Math.max(...odd) < 0.12 && clear > dark + 0.1,
    `at most ${Math.max(...odd).toFixed(2)} from the others at its depth, from ${clear.toFixed(2)} at the shallowest to ${dark.toFixed(2)}`,
  );

  const hull = await pair(
    backend,
    'scene=moored',
    [],
    [
      [0.36, 0.2, -1.4],
      [-0.36, 0.2, 1.2],
    ],
  );
  check(
    `${backend}: a hull is dry inside, with the sea outside over its floor`,
    hull.inside === 0 && hull.asked > 20_000 && hull.changed > 300,
    `${hull.inside} of ${hull.asked} pixels in it changed, and ${hull.changed} in all`,
  );
  counts[backend].push(low.changed, high.changed, shore.changed);
}
const drift = counts.webgpu.map((one, i) => Math.abs(one - counts.webgl2[i]) / one);
check(
  'the two backends draw one edge',
  Math.max(...drift) < 0.1,
  `${counts.webgpu.join(' ')} and ${counts.webgl2.join(' ')} pixels`,
);
check('and nothing is refused', said.length === 0, said.slice(0, 3).join(' | ') || 'quiet');

client.close();
await browser.close();
rmSync(dir, { recursive: true, force: true });
process.exit(failed === 0 ? 0 : 1);
