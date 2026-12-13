/**
 * Does a known light reach the screen as the published curves say it should?
 *
 * `demo/dev/toneCurve.ts` draws sixteen patches of known light, unlit and unfogged. Each is read back
 * off the canvas and compared with the curve worked out here **from its publisher's own statement of
 * it**: AgX with its two matrices apart, neutral in the variables its authors used, ACES as its fit. The
 * shaders multiply some of that out, so agreeing is more than one expression typed twice.
 *
 * Both backends, and both places a frame is graded: every pass for itself (`hdr=0`) and the resolve
 * (`hdr=1`). The control is `srgb`, which has no curve in it and must come back as the encode alone.
 *
 * Not a `*.test.mjs`: it needs a dev server and a real GPU, like every device check here.
 *
 *     npx vite demo/dev --port 5202 &
 *     node scripts/tone-curve-check.mjs --base=http://localhost:5202
 */
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { launch, requireHardwareGpu } from '../packages/core/scripts/browser.mjs';
import { connect } from '../packages/core/scripts/cdp.mjs';
import { readPng } from '../packages/core/scripts/png.mjs';

const base = (
  process.argv.find((entry) => entry.startsWith('--base='))?.slice(7) ?? 'http://localhost:5202'
).replace(/\/$/, '');
const out = mkdtempSync(path.join(tmpdir(), 'tonecurve-'));

/** The page's patches, as it draws them: eight across, two down. */
const PATCHES = [
  ...[0.005, 0.02, 0.05, 0.18, 0.5, 1, 4, 16].map((grey) => [grey, grey, grey]),
  [4, 0.2, 0.1],
  [0.8, 0.05, 0.02],
  [0.1, 2, 0.1],
  [0.02, 0.1, 0.6],
  [3, 1.5, 0.1],
  [0.3, 0.05, 0.6],
  [0.1, 0.9, 0.9],
  [2, 2, 2],
];
/** Of 255: one for the canvas's rounding, and one for a half float's where the resolve grades. */
const MOST = 2;

const times = (rows, c) => rows.map((row) => row[0] * c[0] + row[1] * c[1] + row[2] * c[2]);
const held = (c) => c.map((v) => Math.min(Math.max(v, 0), 1));

const CURVES = {
  srgb: held,
  aces(c) {
    const fit = (v) =>
      (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.432951) + 0.238081);
    const inward = [
      [0.59719, 0.35458, 0.04823],
      [0.076, 0.90834, 0.01566],
      [0.0284, 0.13383, 0.83777],
    ];
    const outward = [
      [1.60475, -0.53108, -0.07367],
      [-0.10208, 1.10813, -0.00605],
      [-0.00327, -0.07276, 1.07602],
    ];
    return held(times(outward, times(inward, c).map(fit)));
  },
  agx(c) {
    const rec2020 = [
      [0.6274, 0.3293, 0.0433],
      [0.0691, 0.9195, 0.0113],
      [0.0164, 0.088, 0.8956],
    ];
    const inset = [
      [0.856627153315983, 0.0951212405381588, 0.0482516061458583],
      [0.137318972929847, 0.761241990602591, 0.101439036467562],
      [0.11189821299995, 0.0767994186031903, 0.811302368396859],
    ];
    const outset = [
      [1.1271005818144368, -0.11060664309660323, -0.016493938717834573],
      [-0.1413297634984383, 1.157823702216272, -0.016493938717834257],
      [-0.14132976349843826, -0.11060664309660294, 1.2519364065950405],
    ];
    const srgb = [
      [1.6605, -0.5876, -0.0728],
      [-0.1246, 1.1329, -0.0083],
      [-0.0182, -0.1006, 1.1187],
    ];
    const [least, most] = [Math.log2(0.18 * 2 ** -10), Math.log2(0.18 * 2 ** 6.5)];
    const x = times(inset, times(rec2020, c)).map((v) =>
      Math.min(Math.max((Math.log2(Math.max(v, 1e-10)) - least) / (most - least), 0), 1),
    );
    const coefficients = [-0.00232, 0.1191, 0.4298, -6.868, 31.96, -40.14, 15.5];
    const y = x.map((v) => coefficients.reduce((sum, each, power) => sum + each * v ** power, 0));
    return held(
      times(
        srgb,
        times(outset, y).map((v) => Math.max(v, 0) ** 2.2),
      ),
    );
  },
  neutral(c) {
    const startCompression = 0.8 - 0.04;
    const desaturation = 0.15;
    const x = Math.min(...c);
    const offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
    const colour = c.map((v) => v - offset);
    const peak = Math.max(...colour);
    if (peak < startCompression) return colour;
    const d = 1 - startCompression;
    const newPeak = 1 - (d * d) / (peak + d - startCompression);
    const g = 1 - 1 / (desaturation * (peak - newPeak) + 1);
    return colour.map((v) => ((v * newPeak) / peak) * (1 - g) + newPeak * g);
  },
};
const encode = (v) => 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);

const browser = await launch();
let failed = 0;
try {
  const client = await connect(browser.port);
  console.log(await requireHardwareGpu(client));
  for (const backend of ['webgpu', 'webgl2']) {
    for (const hdr of [0, 1]) {
      for (const [name, curve] of Object.entries(CURVES)) {
        const url = `${base}/toneCurve.html?backend=${backend}&transform=${name}&hdr=${hdr}`;
        const page = await client.page(url, 960, 540);
        await page.settled("document.getElementById('stats').textContent.includes('tone curve')");
        await page.frames(4);
        const file = path.join(out, `${backend}-${name}-${hdr}.png`);
        await page.screenshot(file);
        const said = await page.eval("document.getElementById('stats').textContent");
        await page.close();
        const { width, height, channels, pixels } = readPng(file);
        let worst = 0;
        let where = '';
        PATCHES.forEach((light, i) => {
          const x = Math.floor((((i % 8) + 0.5) / 8) * width);
          const y = Math.floor((i < 8 ? 0.4 : 0.75) * height);
          const at = (y * width + x) * channels;
          const wanted = curve(light).map((v) => encode(Math.min(Math.max(v, 0), 1)));
          for (let k = 0; k < 3; k++) {
            const off = Math.abs(pixels[at + k] - wanted[k]);
            if (off <= worst) continue;
            worst = off;
            where = `${light} is ${[...pixels.slice(at, at + 3)]}, not ${wanted.map(Math.round)}`;
          }
        });
        const ok = worst <= MOST && said.startsWith(backend);
        if (!ok) failed++;
        console.log(
          `${ok ? 'ok    ' : 'FAILED'} ${backend} ${hdr === 1 ? 'the resolve' : 'each pass  '} ` +
            `${name.padEnd(8)} ${worst.toFixed(1)} of 255 at most${ok ? '' : `: ${where}`}`,
        );
      }
    }
  }
  client.close();
} finally {
  await browser.close();
}
console.log(failed === 0 ? `every curve is the published one` : `${failed} differ; see ${out}`);
process.exitCode = failed === 0 ? 0 : 1;
